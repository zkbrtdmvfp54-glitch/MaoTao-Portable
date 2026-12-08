#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[path = "../../src-tauri-shared/active_game_owner.rs"]
mod active_game_owner;
#[path = "../../src-tauri-shared/desktop_pet.rs"]
mod desktop_pet;
mod input_hook;

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::image::Image;
use tauri::menu::{MenuBuilder, MenuItemBuilder};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, Position as TauriPos,
    Size as TauriSize, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};

const PET_W: f64 = 620.0;
const PET_H: f64 = 403.0;
const SCENE_W: f64 = 800.0;
const SCENE_H: f64 = 520.0;
const MASK_W: usize = 80;
const MASK_H: usize = 52;
const RECIPES_JSON: &str = "{}";
const FULL_VIEWPORT: WindowViewport = WindowViewport { x: 0.0, y: 0.0, width: PET_W, height: PET_H };

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Position {
    pub x: i32,
    pub y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct PizzaPreferences {
    pub top: bool,
    pub coat: String,
    pub eye_color: String,
    pub accessory: String,
    pub neck_accessory: String,
    pub hide_on_close: bool,
    pub position: Option<Position>,
}

impl Default for PizzaPreferences {
    fn default() -> Self {
        Self {
            top: true,
            coat: "silvertabby".into(),
            eye_color: "auto".into(),
            accessory: "chefhat".into(),
            neck_accessory: "apron".into(),
            hide_on_close: true,
            position: None,
        }
    }
}

struct PrefStore {
    path: PathBuf,
    prefs: PizzaPreferences,
}

impl PrefStore {
    fn load(dir: &Path) -> Self {
        let _ = fs::create_dir_all(dir);
        let path = dir.join("pizza-preferences.json");
        let prefs = fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str::<PizzaPreferences>(&s).ok())
            .unwrap_or_default();
        Self { path, prefs }
    }

    fn save(&self) {
        if let Ok(json) = serde_json::to_string_pretty(&self.prefs) {
            let _ = fs::write(&self.path, json);
        }
    }
}

#[derive(Clone)]
struct PetDrag {
    cursor_x: f64,
    cursor_y: f64,
    win_x: i32,
    win_y: i32,
    win_w: u32,
    win_h: u32,
    from_edge_peek: bool,
}

#[derive(Clone)]
struct EdgePeek {
    side: String,
    restore: Position,
    work_area: (i32, i32, i32, i32),
}

struct InnerState {
    store: PrefStore,
    viewport: WindowViewport,
    mask: Option<Vec<u8>>,
    ignored: bool,
    drag: Option<PetDrag>,
    edge_peek: Option<EdgePeek>,
    edge_peek_press_held: bool,
    last_cursor: Option<(f64, f64)>,
    last_sent: Instant,
}

struct AppState(Mutex<InnerState>);

#[derive(Debug, Deserialize)]
struct PointArg {
    x: f64,
    y: f64,
}

#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "camelCase")]
struct WindowViewport {
    x: f64,
    y: f64,
    width: f64,
    height: f64,
}

impl WindowViewport {
    fn is_valid(self) -> bool {
        self.x.is_finite()
            && self.y.is_finite()
            && self.width.is_finite()
            && self.height.is_finite()
            && self.x >= 0.0
            && self.y >= 0.0
            && self.width > 0.0
            && self.height > 0.0
            && self.x + self.width <= PET_W
            && self.y + self.height <= PET_H
    }
}

fn scene_origin(pos: PhysicalPosition<i32>, size: PhysicalSize<u32>, viewport: WindowViewport) -> Position {
    Position {
        x: pos.x - (size.width as f64 * viewport.x / viewport.width).round() as i32,
        y: pos.y - (size.height as f64 * viewport.y / viewport.height).round() as i32,
    }
}

#[derive(Debug, Clone, Serialize)]
struct CursorPayload {
    x: f64,
    y: f64,
    inside: bool,
}

#[derive(Debug, Clone, Serialize)]
struct PizzaInputPayload {
    #[serde(rename = "type")]
    kind: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    side: Option<&'static str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    category: Option<&'static str>,
}

fn monitor_work_area(win: &WebviewWindow) -> (i32, i32, i32, i32) {
    let mon = win
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| win.primary_monitor().ok().flatten());
    if let Some(m) = mon {
        let wa = m.work_area();
        return (
            wa.position.x,
            wa.position.y,
            wa.size.width as i32,
            wa.size.height as i32,
        );
    }
    (0, 0, 1920, 1080)
}

fn monitor_work_area_at(win: &WebviewWindow, cx: f64, cy: f64) -> (i32, i32, i32, i32) {
    let (x, y, width, height, _) = desktop_pet::monitor_work_area_at(win, cx, cy);
    (x, y, width, height)
}

fn fit_position(x: i32, y: i32, w: i32, h: i32, wx: i32, wy: i32, ww: i32, wh: i32) -> (i32, i32) {
    let max_x = wx + (ww - w).max(0);
    let max_y = wy + (wh - h).max(0);
    (x.clamp(wx, max_x), y.clamp(wy, max_y))
}

fn place_pizza(app: &AppHandle, mode: &str) {
    if mode == "center" {
        restore_edge_peek(app);
    }
    let Some(win) = app.get_webview_window("pizza") else { return };
    let viewport = app.state::<AppState>().0.lock().ok().map(|g| g.viewport).unwrap_or(FULL_VIEWPORT);
    let size = win
        .outer_size()
        .unwrap_or(tauri::PhysicalSize::new(PET_W as u32, PET_H as u32));
    let w = size.width as i32;
    let h = size.height as i32;
    let saved_pos = if mode == "restore" {
        app.state::<AppState>()
            .0
            .lock()
            .ok()
            .and_then(|g| g.store.prefs.position.clone())
    } else {
        None
    };
    let (wx, wy, ww, wh) = if let Some(pos) = saved_pos.as_ref() {
        let area =
            desktop_pet::monitor_work_area_for_rect(&win, pos.x, pos.y, size.width, size.height);
        (area.0, area.1, area.2, area.3)
    } else {
        monitor_work_area(&win)
    };

    let (tx, ty) = if let Some(p) = saved_pos {
        (p.x, p.y)
    } else if mode == "center" {
        (wx + (ww - w) / 2, wy + (wh - h) / 2)
    } else {
        (wx + ww - w - 28, wy + wh - h - 18)
    };

    let (nx, ny) = fit_position(tx, ty, w, h, wx, wy, ww, wh);
    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(nx, ny)));
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.store.prefs.position = Some(scene_origin(PhysicalPosition::new(nx, ny), size, viewport));
        g.store.save();
    }
}

fn ensure_menu_window(app: &AppHandle) -> Option<WebviewWindow> {
    if let Some(win) = app.get_webview_window("menu") {
        return Some(win);
    }
    let win =
        WebviewWindowBuilder::new(app, "menu", WebviewUrl::App("/src/pizza/menu.html".into()))
            .title("毛桃猫猫烤披萨 · 控制面板")
            .inner_size(388.0, 626.0)
            .resizable(false)
            .decorations(false)
            .transparent(true)
            .always_on_top(true)
            .skip_taskbar(true)
            .shadow(false)
            .visible(false)
            .build()
            .ok()?;
    let win_clone = win.clone();
    win.on_window_event(move |event| {
        if let WindowEvent::CloseRequested { api, .. } = event {
            api.prevent_close();
            let _ = win_clone.hide();
        }
    });
    Some(win)
}

fn show_kitchen(app: &AppHandle) {
    active_game_owner::activate("pizza");
    restore_edge_peek(app);
    if let Some(win) = app.get_webview_window("pizza") {
        let _ = win.show();
    }
    if let Some(menu_win) = ensure_menu_window(app) {
        if !menu_win.is_visible().unwrap_or(false) {
            if let Some(pet_win) = app.get_webview_window("pizza") {
                if let (Ok(pos), Ok(size)) = (pet_win.outer_position(), pet_win.inner_size()) {
                    let (wx, wy, ww, wh) = monitor_work_area(&pet_win);
                    let mw = 388;
                    let mh = 626;
                    let tx = pos.x + (size.width as i32 - mw) / 2;
                    let ty = pos.y - 40;
                    let (nx, ny) = fit_position(tx, ty, mw, mh, wx, wy, ww, wh);
                    let _ =
                        menu_win.set_position(TauriPos::Physical(PhysicalPosition::new(nx, ny)));
                }
            }
        }
        let _ = menu_win.show();
        let _ = menu_win.set_focus();
        let _ = app.emit_to("menu", "pizza:menu-open", ());
    }
}

fn toggle_pizza_visible(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("pizza") {
        restore_edge_peek(app);
        if win.is_visible().unwrap_or(false) {
            let _ = win.hide();
            active_game_owner::deactivate("pizza");
        } else {
            active_game_owner::activate("pizza");
            let _ = win.show();
            let _ = win.set_focus();
        }
    }
}

fn build_context_menu(
    app: &AppHandle,
    visible: bool,
) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    let open_item = MenuItemBuilder::with_id("open_panel", "打开装扮与设置").build(app)?;
    let stow_item = MenuItemBuilder::with_id("stow_toggle", "收纳 / 恢复厨具").build(app)?;
    let center_item = MenuItemBuilder::with_id("center", "移动到屏幕中央").build(app)?;
    let vis_label = if visible {
        "隐藏毛桃"
    } else {
        "显示毛桃"
    };
    let vis_item = MenuItemBuilder::with_id("toggle_visible", vis_label).build(app)?;
    let quit_item = MenuItemBuilder::with_id("quit", "退出猫猫烤披萨").build(app)?;
    MenuBuilder::new(app)
        .item(&open_item)
        .item(&stow_item)
        .item(&center_item)
        .separator()
        .item(&vis_item)
        .item(&quit_item)
        .build()
}

fn handle_menu_action(app: &AppHandle, id: &str) {
    match id {
        "open_panel" => show_kitchen(app),
        "stow_toggle" => {
            let _ = app.emit_to("pizza", "pizza:stow-toggle", ());
        }
        "center" => place_pizza(app, "center"),
        "toggle_visible" => toggle_pizza_visible(app),
        "quit" => {
            active_game_owner::deactivate("pizza");
            if let Ok(g) = app.state::<AppState>().0.lock() {
                g.store.save();
            }
            app.exit(0);
        }
        _ => {}
    }
}

#[tauri::command]
fn pizza_get_preferences(app: AppHandle) -> PizzaPreferences {
    app.state::<AppState>()
        .0
        .lock()
        .unwrap()
        .store
        .prefs
        .clone()
}

#[tauri::command]
fn pizza_get_recipes() -> Value {
    serde_json::from_str(RECIPES_JSON).unwrap_or(Value::Null)
}

#[tauri::command]
fn pizza_set_mask(app: AppHandle, mask: Vec<u8>) {
    if mask.len() != MASK_W * MASK_H {
        return;
    }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.mask = Some(mask);
    }
}

fn pizza_cat_viewport() -> WindowViewport {
    WindowViewport {
        x: 205.0,
        y: 2.0,
        width: 210.0,
        height: 236.0,
    }
}

fn pizza_edge_peek_viewport(side: &str) -> WindowViewport {
    let half_w = 105.0;
    let center_x = PET_W * 0.5;
    WindowViewport {
        x: if side == "left" { center_x } else { center_x - half_w },
        y: 2.0,
        width: half_w,
        height: 236.0,
    }
}

fn snap_edge_peek_window(app: &AppHandle, side: &str, scene_y: i32, wx: i32, wy: i32, ww: i32, wh: i32) {
    apply_window_viewport(app, pizza_edge_peek_viewport(side));
    let Some(win) = app.get_webview_window("pizza") else { return };
    let Ok(size) = win.outer_size() else { return };
    let scale_y = size.height as f64 / 236.0;
    let w = size.width as i32;
    let h = size.height as i32;
    let x = if side == "left" { wx } else { wx + (ww - w).max(0) };
    let y = (scene_y + (2.0 * scale_y).round() as i32).clamp(wy, wy + (wh - h).max(0));
    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(x, y)));
}

fn apply_window_viewport(app: &AppHandle, viewport: WindowViewport) {
    if !viewport.is_valid() {
        return;
    }
    let Some(win) = app.get_webview_window("pizza") else { return };
    let current = app.state::<AppState>().0.lock().ok().map(|g| g.viewport).unwrap_or(FULL_VIEWPORT);
    if (current.x - viewport.x).abs() < 0.5
        && (current.y - viewport.y).abs() < 0.5
        && (current.width - viewport.width).abs() < 0.5
        && (current.height - viewport.height).abs() < 0.5
    {
        return;
    }
    let (Ok(pos), Ok(size)) = (win.outer_position(), win.outer_size()) else { return };
    let scale_x = size.width as f64 / current.width;
    let scale_y = size.height as f64 / current.height;
    let origin_x = pos.x - (current.x * scale_x).round() as i32;
    let origin_y = pos.y - (current.y * scale_y).round() as i32;
    let width = (viewport.width * scale_x).round().max(1.0) as u32;
    let height = (viewport.height * scale_y).round().max(1.0) as u32;
    let x = origin_x + (viewport.x * scale_x).round() as i32;
    let y = origin_y + (viewport.y * scale_y).round() as i32;
    if win.set_size(TauriSize::Physical(PhysicalSize::new(width, height))).is_err() {
        return;
    }
    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(x, y)));
    let has_drag = app.state::<AppState>().0.lock().ok().map(|g| g.drag.is_some()).unwrap_or(false);
    if !has_drag {
        let _ = win.set_ignore_cursor_events(true);
    }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.viewport = viewport;
        g.last_cursor = None;
        if g.drag.is_none() {
            g.ignored = true;
        }
    }
}

#[tauri::command]
async fn pizza_set_window_viewport(app: AppHandle, viewport: WindowViewport) {
    apply_window_viewport(&app, viewport);
}

#[tauri::command]
fn pizza_drag_start(app: AppHandle, point: PointArg) {
    let viewport = app.state::<AppState>().0.lock().ok().map(|g| g.viewport).unwrap_or(FULL_VIEWPORT);
    if !point.x.is_finite()
        || !point.y.is_finite()
        || point.x < 0.0
        || point.x > viewport.width
        || point.y < 0.0
        || point.y > viewport.height
    {
        return;
    }
    let Some(win) = app.get_webview_window("pizza") else {
        return;
    };
    if !win.is_visible().unwrap_or(false) {
        return;
    }
    let Ok(pos) = win.outer_position() else {
        return;
    };
    let Ok(size) = win.inner_size() else { return };
    let cursor_x = pos.x as f64 + point.x * size.width as f64 / viewport.width;
    let cursor_y = pos.y as f64 + point.y * size.height as f64 / viewport.height;
    let _ = win.set_ignore_cursor_events(false);
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.ignored = false;
        g.drag = Some(PetDrag {
            cursor_x,
            cursor_y,
            win_x: pos.x,
            win_y: pos.y,
            win_w: size.width,
            win_h: size.height,
            from_edge_peek: false,
        });
    }
}

#[tauri::command]
async fn pizza_drag_start_from_edge_peek(app: AppHandle) {
    let peek = app
        .state::<AppState>()
        .0
        .lock()
        .ok()
        .and_then(|mut g| g.edge_peek.take());
    let Some(peek) = peek else { return };
    let Some(win) = app.get_webview_window("pizza") else {
        return;
    };
    if !win.is_visible().unwrap_or(false) {
        return;
    }
    let Ok(cursor) = win.cursor_position() else {
        return;
    };
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.ignored = false;
        g.edge_peek_press_held = false;
        g.last_cursor = None;
        g.drag = Some(PetDrag {
            cursor_x: cursor.x,
            cursor_y: cursor.y,
            win_x: peek.restore.x,
            win_y: peek.restore.y,
            win_w: 210,
            win_h: 236,
            from_edge_peek: true,
        });
    }
    apply_window_viewport(&app, pizza_cat_viewport());
    let Ok(size) = win.inner_size() else { return };
    let (wx, wy, ww, wh) = (peek.work_area.0, peek.work_area.1, peek.work_area.2, peek.work_area.3);
    let target_x = (cursor.x - size.width as f64 * 0.5).round() as i32;
    let (x, y) = fit_position(target_x, peek.restore.y, size.width as i32, size.height as i32, wx, wy, ww, wh);
    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(x, y)));
    let _ = win.set_ignore_cursor_events(false);
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.ignored = false;
        g.edge_peek_press_held = false;
        g.last_cursor = None;
        g.drag = Some(PetDrag {
            cursor_x: cursor.x,
            cursor_y: cursor.y,
            win_x: x,
            win_y: y,
            win_w: size.width,
            win_h: size.height,
            from_edge_peek: true,
        });
    }
    let _ = app.emit_to("pizza", "pizza:edge-peek", Option::<String>::None);
}

#[tauri::command]
fn pizza_edge_peek_press(app: AppHandle, held: bool) {
    let Some(win) = app.get_webview_window("pizza") else {
        return;
    };
    let needs_unignore = {
        let state = app.state::<AppState>();
        let Ok(mut g) = state.0.lock() else {
            return;
        };
        if g.edge_peek.is_none() {
            return;
        }
        g.edge_peek_press_held = held;
        if !held {
            g.last_cursor = None;
        }
        let needs_unignore = held && g.ignored;
        if needs_unignore {
            g.ignored = false;
        }
        needs_unignore
    };
    if needs_unignore {
        let _ = win.set_ignore_cursor_events(false);
    }
}

#[tauri::command]
fn pizza_drag_end(app: AppHandle) -> Option<String> {
    let drag = app
        .state::<AppState>()
        .0
        .lock()
        .ok()
        .and_then(|mut g| g.drag.take());
    let Some(drag) = drag else {
        return None;
    };
    let Some(win) = app.get_webview_window("pizza") else {
        return None;
    };
    let (Ok(pos), Ok(size)) = (win.outer_position(), win.outer_size()) else {
        return None;
    };

    if drag.from_edge_peek {
        let cursor = win.cursor_position().ok();
        if cursor.map_or(true, |point| {
            (point.x - drag.cursor_x).hypot(point.y - drag.cursor_y) < 20.0
        }) {
            if let Ok(mut g) = app.state::<AppState>().0.lock() {
                g.store.prefs.position = Some(Position { x: pos.x, y: pos.y });
                g.store.save();
            }
            let _ = app.emit_to("pizza", "pizza:edge-peek", Option::<String>::None);
            return None;
        }
    }

    let (wx, wy, ww, wh, dpr) =
        desktop_pet::monitor_work_area_for_rect(&win, pos.x, pos.y, size.width, size.height);
    let threshold = (26.0 * dpr).round() as i32;
    let left_gap = (pos.x - wx).abs();
    let right_gap = (wx + ww - (pos.x + size.width as i32)).abs();
    let side = match (left_gap <= threshold, right_gap <= threshold) {
        (true, true) => Some(if left_gap <= right_gap {
            "left"
        } else {
            "right"
        }),
        (true, false) => Some("left"),
        (false, true) => Some("right"),
        (false, false) => None,
    };

    let restore = Position { x: pos.x, y: pos.y };
    if let Some(side) = side {
        let target_y = pos.y.clamp(wy, wy + (wh - size.height as i32).max(0));
        if let Ok(mut g) = app.state::<AppState>().0.lock() {
            g.edge_peek = Some(EdgePeek {
                side: side.to_string(),
                restore: restore.clone(),
                work_area: (wx, wy, ww, wh),
            });
            g.last_cursor = None;
            // Save the full-window position so the next launch never starts off-screen.
            g.store.prefs.position = Some(restore);
            g.store.save();
        }
        snap_edge_peek_window(&app, side, target_y, wx, wy, ww, wh);
        let _ = app.emit_to("pizza", "pizza:edge-peek", Some(side.to_string()));
        Some(side.to_string())
    } else {
        if let Ok(mut g) = app.state::<AppState>().0.lock() {
            g.edge_peek = None;
            g.edge_peek_press_held = false;
            g.last_cursor = None;
            g.store.prefs.position = Some(restore);
            g.store.save();
        }
        let _ = app.emit_to("pizza", "pizza:edge-peek", Option::<String>::None);
        None
    }
}

fn restore_edge_peek(app: &AppHandle) {
    let peek = app
        .state::<AppState>()
        .0
        .lock()
        .ok()
        .and_then(|mut g| g.edge_peek.take());
    let Some(peek) = peek else {
        return;
    };
    apply_window_viewport(app, FULL_VIEWPORT);
    if let Some(win) = app.get_webview_window("pizza") {
        let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(
            peek.restore.x,
            peek.restore.y,
        )));
        let _ = win.set_ignore_cursor_events(false);
    }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.ignored = false;
        g.edge_peek_press_held = false;
        g.last_cursor = None;
    }
    let _ = app.emit_to("pizza", "pizza:edge-peek", Option::<String>::None);
}

#[tauri::command]
fn pizza_open_menu(app: AppHandle) {
    restore_edge_peek(&app);
    active_game_owner::activate("pizza");
    if let Some(win) = app.get_webview_window("pizza") {
        let visible = win.is_visible().unwrap_or(true);
        if let Ok(menu) = build_context_menu(&app, visible) {
            let _ = win.popup_menu(&menu);
        }
    }
}

#[tauri::command]
fn pizza_toggle_kitchen(app: AppHandle) {
    active_game_owner::activate("pizza");
    let _ = app.emit_to("pizza", "pizza:panel-toggle", ());
}

#[tauri::command]
fn pizza_claim_input_owner() {
    active_game_owner::activate("pizza");
}

#[tauri::command]
fn pizza_menu_drag_start(app: AppHandle) {
    if let Some(win) = app.get_webview_window("menu") {
        let _ = win.start_dragging();
    }
}

#[tauri::command]
fn pizza_close_menu(app: AppHandle) {
    if let Some(win) = app.get_webview_window("menu") {
        let _ = win.hide();
    }
}

#[tauri::command]
fn pizza_sync_save(app: AppHandle, payload: Value) {
    let _ = app.emit_to("pizza", "pizza:save-sync", payload.clone());
    let _ = app.emit_to("menu", "pizza:save-sync", payload);
}

#[tauri::command]
fn pizza_toggle_stow(app: AppHandle) {
    let _ = app.emit_to("pizza", "pizza:stow-toggle", ());
}

#[tauri::command]
fn pizza_toggle_visible(app: AppHandle) {
    toggle_pizza_visible(&app);
}

#[tauri::command]
fn pizza_center(app: AppHandle) {
    place_pizza(&app, "center");
}

#[tauri::command]
fn pizza_quit(app: AppHandle) {
    handle_menu_action(&app, "quit");
}

fn start_poll_thread(app: AppHandle) {
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_millis(16));

        let Some(win) = app.get_webview_window("pizza") else {
            continue;
        };
        if !win.is_visible().unwrap_or(false) {
            continue;
        }
        let Ok(cursor) = win.cursor_position() else {
            continue;
        };

        let pet_drag = app
            .state::<AppState>()
            .0
            .lock()
            .ok()
            .and_then(|g| g.drag.clone());
        if let Some(d) = pet_drag {
            let (wx, wy, ww, wh) = monitor_work_area_at(&win, cursor.x, cursor.y);
            let target_x = (d.win_x as f64 + cursor.x - d.cursor_x).round() as i32;
            let target_y = (d.win_y as f64 + cursor.y - d.cursor_y).round() as i32;
            let (nx, ny) = fit_position(
                target_x,
                target_y,
                d.win_w as i32,
                d.win_h as i32,
                wx,
                wy,
                ww,
                wh,
            );
            if let Ok(cur) = win.outer_position() {
                if cur.x != nx || cur.y != ny {
                    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(nx, ny)));
                }
            }
            continue;
        }

        let press_held = app
            .state::<AppState>()
            .0
            .lock()
            .ok()
            .map(|g| g.edge_peek.is_some() && g.edge_peek_press_held)
            .unwrap_or(false);
        if press_held {
            continue;
        }

        let (Ok(pos), Ok(size)) = (win.outer_position(), win.inner_size()) else {
            continue;
        };
        if size.width == 0 || size.height == 0 {
            continue;
        }
        let viewport = app.state::<AppState>().0.lock().ok().map(|g| g.viewport).unwrap_or(FULL_VIEWPORT);
        let local_x = cursor.x - pos.x as f64;
        let local_y = cursor.y - pos.y as f64;
        let x = viewport.x + local_x * viewport.width / size.width as f64;
        let y = viewport.y + local_y * viewport.height / size.height as f64;
        let inside = local_x >= 0.0 && local_x < size.width as f64 && local_y >= 0.0 && local_y < size.height as f64;

        let (need_ignore_change, next_ignore, emit_cursor, inside_pet) = {
            let st = app.state::<AppState>();
            let Ok(mut g) = st.0.lock() else { continue };
            let hit = if inside {
                let col = ((x * MASK_W as f64 / PET_W).floor() as isize)
                    .clamp(0, (MASK_W - 1) as isize) as usize;
                let row = ((y * MASK_H as f64 / PET_H).floor() as isize)
                    .clamp(0, (MASK_H - 1) as isize) as usize;
                let idx = row * MASK_W + col;
                g.mask
                    .as_ref()
                    .and_then(|m| m.get(idx).copied())
                    .unwrap_or(0)
                    != 0
            } else {
                false
            };
            let on_occupied_display = g.edge_peek.as_ref().map_or(true, |peek| {
                let (wx, _, ww, _) = peek.work_area;
                let boundary = if peek.side == "right" {
                    wx + ww - pos.x
                } else {
                    wx - pos.x
                };
                let logical_boundary = boundary as f64 * PET_W / size.width as f64;
                if peek.side == "right" {
                    x < logical_boundary
                } else {
                    x >= logical_boundary
                }
            });
            let inside_pet = inside && on_occupied_display;
            let next_ignore = !inside_pet || !hit;
            let changed = g.ignored != next_ignore;
            if changed {
                g.ignored = next_ignore;
            }
            let moved = g.last_cursor.map_or(true, |(lx, ly)| {
                (lx - x).abs() > 0.25 || (ly - y).abs() > 0.25
            });
            let emit = if moved && g.last_sent.elapsed() >= Duration::from_millis(16) {
                g.last_cursor = Some((x, y));
                g.last_sent = Instant::now();
                true
            } else {
                false
            };
            (changed, next_ignore, emit, inside_pet)
        };

        if need_ignore_change {
            let _ = win.set_ignore_cursor_events(next_ignore);
        }
        if emit_cursor {
            let _ = app.emit_to("pizza", "pet:cursor", CursorPayload {
                x: x * SCENE_W / PET_W,
                y: y * SCENE_H / PET_H,
                inside: inside_pet,
            });
        }
    });
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_kitchen(app);
        }))
        .invoke_handler(tauri::generate_handler![
            pizza_get_preferences,
            pizza_get_recipes,
            pizza_set_mask,
            pizza_set_window_viewport,
            pizza_drag_start,
            pizza_drag_start_from_edge_peek,
            pizza_edge_peek_press,
            pizza_drag_end,
            pizza_open_menu,
            pizza_toggle_kitchen,
            pizza_claim_input_owner,
            pizza_menu_drag_start,
            pizza_close_menu,
            pizza_sync_save,
            pizza_toggle_stow,
            pizza_toggle_visible,
            pizza_center,
            pizza_quit,
        ])
        .setup(|app| {
            active_game_owner::activate("pizza");
            let data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("maotao-pizza"));
            let store = PrefStore::load(&data_dir);
            let initial_top = store.prefs.top;

            app.manage(AppState(Mutex::new(InnerState {
                store,
                viewport: FULL_VIEWPORT,
                mask: None,
                ignored: true,
                drag: None,
                edge_peek: None,
                edge_peek_press_held: false,
                last_cursor: None,
                last_sent: Instant::now(),
            })));

            let hook_app = app.handle().clone();
            input_hook::init_hook(move |payload| {
                if payload.kind != "key" || !active_game_owner::is_active("pizza") {
                    return;
                }
                let Some(win) = hook_app.get_webview_window("pizza") else {
                    return;
                };
                if !win.is_visible().unwrap_or(false) || win.is_focused().unwrap_or(false) {
                    return;
                }
                let _ = hook_app.emit_to(
                    "pizza",
                    "pizza:input",
                    PizzaInputPayload {
                        kind: "key",
                        side: payload.side,
                        category: payload.category,
                    },
                );
            });
            if input_hook::unavailable_reason().is_empty() {
                let _ = input_hook::set_active(true);
            }

            let handle = app.handle().clone();
            place_pizza(&handle, "restore");
            if let Some(win) = app.get_webview_window("pizza") {
                let _ = win.set_ignore_cursor_events(true);
                let _ = win.set_visible_on_all_workspaces(true);
                let _ = win.show();
                let _ = win.set_always_on_top(initial_top);
                let close_app = handle.clone();
                win.on_window_event(move |event| match event {
                    WindowEvent::CloseRequested { api, .. } => {
                        restore_edge_peek(&close_app);
                        let hide = close_app
                            .state::<AppState>()
                            .0
                            .lock()
                            .map(|g| g.store.prefs.hide_on_close)
                            .unwrap_or(true);
                        if hide {
                            api.prevent_close();
                            if let Some(w) = close_app.get_webview_window("pizza") {
                                let _ = w.hide();
                            }
                            active_game_owner::deactivate("pizza");
                        } else {
                            active_game_owner::deactivate("pizza");
                        }
                    }
                    WindowEvent::Focused(true) => active_game_owner::activate("pizza"),
                    WindowEvent::Focused(false) => {
                        if let Ok(mut g) = close_app.state::<AppState>().0.lock() {
                            g.drag = None;
                        }
                    }
                    _ => {}
                });
            }

            let tray_menu = build_context_menu(&handle, true)?;
            let tray_img = Image::from_bytes(include_bytes!("../icons/tray.png"))?;
            let _tray = TrayIconBuilder::with_id("pizza-tray")
                .icon(tray_img)
                .tooltip("猫猫烤披萨 · 毛桃大厨")
                .menu(&tray_menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| {
                    handle_menu_action(app, event.id().as_ref());
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_pizza_visible(tray.app_handle());
                    }
                })
                .build(app)?;

            start_poll_thread(handle);
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running MAOTAO Pizza");
}

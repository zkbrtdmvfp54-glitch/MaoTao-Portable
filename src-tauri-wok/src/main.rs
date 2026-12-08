#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod input_hook;
#[path = "../../src-tauri-shared/active_game_owner.rs"]
mod active_game_owner;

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
#[cfg(target_os = "windows")]
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_LBUTTON};

const PET_W: f64 = 620.0;
const PET_H: f64 = 403.0;
const MASK_W: usize = 80;
const MASK_H: usize = 52;
const RECIPES_JSON: &str = include_str!("../../src/wok/wok-recipes.json");
const FULL_VIEWPORT: WindowViewport = WindowViewport { x: 0.0, y: 0.0, width: PET_W, height: PET_H };

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Position {
    pub x: i32,
    pub y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct WokPreferences {
    pub top: bool,
    pub coat: String,
    pub eye_color: String,
    pub accessory: String,
    pub neck_accessory: String,
    pub hide_on_close: bool,
    pub position: Option<Position>,
    pub edge_peek_side: Option<String>,
}

impl Default for WokPreferences {
    fn default() -> Self {
        Self {
            top: true,
            coat: "silvertabby".into(),
            eye_color: "auto".into(),
            accessory: "chefhat".into(),
            neck_accessory: "apron".into(),
            hide_on_close: true,
            position: None,
            edge_peek_side: None,
        }
    }
}

struct PrefStore {
    path: PathBuf,
    prefs: WokPreferences,
}

impl PrefStore {
    fn load(dir: &Path) -> Self {
        let _ = fs::create_dir_all(dir);
        let path = dir.join("wok-preferences.json");
        let prefs = fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str::<WokPreferences>(&s).ok())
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
    started: bool,
    edge_peek_side: Option<String>,
    restore_position: Option<Position>,
}

struct InnerState {
    store: PrefStore,
    viewport: WindowViewport,
    mask: Option<Vec<u8>>,
    ignored: bool,
    drag: Option<PetDrag>,
    last_cursor: Option<(f64, f64)>,
    last_sent: Instant,
}

struct AppState(Mutex<InnerState>);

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

#[derive(Debug, Deserialize)]
struct PointArg {
    x: f64,
    y: f64,
}

#[derive(Debug, Clone, Serialize)]
struct CursorPayload {
    x: f64,
    y: f64,
    inside: bool,
}

#[derive(Debug, Clone, Serialize)]
struct WokInputPayload {
    #[serde(rename = "type")]
    kind: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    side: Option<&'static str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    category: Option<&'static str>,
}

#[derive(Debug, Clone, Serialize)]
struct DragEndedPayload {
    moved: bool,
}

fn monitor_work_area(win: &WebviewWindow) -> (i32, i32, i32, i32) {
    let mon = win
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| win.primary_monitor().ok().flatten());
    if let Some(m) = mon {
        let wa = m.work_area();
        return (wa.position.x, wa.position.y, wa.size.width as i32, wa.size.height as i32);
    }
    (0, 0, 1920, 1080)
}

fn monitor_work_area_at(win: &WebviewWindow, cx: f64, cy: f64) -> (i32, i32, i32, i32) {
    if let Ok(monitors) = win.available_monitors() {
        for m in monitors {
            let p = m.position();
            let s = m.size();
            let rx = p.x as f64;
            let ry = p.y as f64;
            if cx >= rx && cx < rx + s.width as f64 && cy >= ry && cy < ry + s.height as f64 {
                let wa = m.work_area();
                return (wa.position.x, wa.position.y, wa.size.width as i32, wa.size.height as i32);
            }
        }
    }
    monitor_work_area(win)
}

fn fit_pet_drag(x: i32, y: i32, w: i32, h: i32, wx: i32, wy: i32, ww: i32, wh: i32) -> (i32, i32) {
    let max_x = wx + (ww - w).max(0);
    let max_y = wy + (wh - h).max(0);
    (x.clamp(wx, max_x), y.clamp(wy, max_y))
}

fn fit_position(x: i32, y: i32, w: i32, h: i32, wx: i32, wy: i32, ww: i32, wh: i32) -> (i32, i32) {
    let max_x = wx + (ww - w).max(0);
    let max_y = wy + (wh - h).max(0);
    (x.clamp(wx, max_x), y.clamp(wy, max_y))
}

fn cat_viewport() -> WindowViewport {
    WindowViewport {
        x: 204.0,
        y: 40.0,
        width: 212.0,
        height: 278.0,
    }
}

fn edge_peek_viewport(side: &str) -> WindowViewport {
    let half_w = 106.0;
    let center_x = PET_W * 0.5;
    WindowViewport {
        x: if side == "left" { center_x } else { center_x - half_w },
        y: 40.0,
        width: half_w,
        height: 278.0,
    }
}

fn snap_edge_peek_window(app: &AppHandle, side: &str, scene_y: i32, wx: i32, wy: i32, ww: i32, wh: i32) {
    apply_window_viewport(app, edge_peek_viewport(side));
    let Some(win) = app.get_webview_window("wok") else { return };
    let Ok(size) = win.outer_size() else { return };
    let scale_y = size.height as f64 / 278.0;
    let w = size.width as i32;
    let h = size.height as i32;
    let x = if side == "left" { wx } else { wx + (ww - w).max(0) };
    let y = (scene_y + (40.0 * scale_y).round() as i32).clamp(wy, wy + (wh - h).max(0));
    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(x, y)));
}

fn drag_threshold(win: &WebviewWindow) -> f64 {
    5.0 * win.scale_factor().unwrap_or(1.0)
}

#[cfg(target_os = "windows")]
fn left_button_is_down() -> bool {
    unsafe { GetAsyncKeyState(VK_LBUTTON as i32) < 0 }
}

#[cfg(not(target_os = "windows"))]
fn left_button_is_down() -> bool {
    true
}

fn place_wok(app: &AppHandle, mode: &str) {
    apply_window_viewport(app, FULL_VIEWPORT);
    let Some(win) = app.get_webview_window("wok") else { return };
    let size = win
        .outer_size()
        .unwrap_or(tauri::PhysicalSize::new(PET_W as u32, PET_H as u32));
    let w = size.width as i32;
    let h = size.height as i32;
    let prefs = app.state::<AppState>().0.lock().ok().map(|g| g.store.prefs.clone()).unwrap_or_default();
    let saved_pos = if mode == "restore" { prefs.position.clone() } else { None };
    let (wx, wy, ww, wh) = saved_pos.as_ref().map_or_else(
        || monitor_work_area(&win),
        |p| monitor_work_area_at(&win, p.x as f64 + w as f64 * 0.5, p.y as f64 + h as f64 * 0.5),
    );

    let mut peek_side = if mode == "restore" { prefs.edge_peek_side.clone() } else { None };
    if peek_side.is_none() {
        if let Some(p) = saved_pos.as_ref() {
            // Upgrade old installs that saved the partially hidden x coordinate
            // instead of a separate peek-side preference.
            if p.x < wx { peek_side = Some("left".into()); }
            else if p.x + w > wx + ww { peek_side = Some("right".into()); }
        }
    }

    let restore_position = saved_pos.as_ref().map_or_else(
        || {
            let (x, y) = if mode == "center" {
                (wx + (ww - w) / 2, wy + (wh - h) / 2)
            } else {
                (wx + ww - w - 28, wy + wh - h - 18)
            };
            let (x, y) = fit_position(x, y, w, h, wx, wy, ww, wh);
            Position { x, y }
        },
        |p| {
            let (x, y) = fit_position(p.x, p.y, w, h, wx, wy, ww, wh);
            Position { x, y }
        },
    );
    if mode == "restore" {
        if let Some(side) = peek_side.as_deref() {
            snap_edge_peek_window(app, side, restore_position.y, wx, wy, ww, wh);
        } else {
            let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(restore_position.x, restore_position.y)));
        }
    } else {
        let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(restore_position.x, restore_position.y)));
    }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.store.prefs.position = Some(restore_position);
        g.store.prefs.edge_peek_side = if mode == "restore" { peek_side.clone() } else { None };
        g.store.save();
    }
    let _ = app.emit_to("wok", "wok:edge-peek", if mode == "restore" { peek_side } else { None });
}

fn ensure_menu_window(app: &AppHandle) -> Option<WebviewWindow> {
    if let Some(win) = app.get_webview_window("menu") {
        return Some(win);
    }
    let win = WebviewWindowBuilder::new(app, "menu", WebviewUrl::App("/src/wok/menu.html".into()))
        .title("毛桃猫猫炒菜 · 后厨")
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
    active_game_owner::activate("wok");
    if let Some(win) = app.get_webview_window("wok") {
        let _ = win.show();
    }
    if let Some(menu_win) = ensure_menu_window(app) {
        if !menu_win.is_visible().unwrap_or(false) {
            if let Some(pet_win) = app.get_webview_window("wok") {
                if let (Ok(pos), Ok(size)) = (pet_win.outer_position(), pet_win.inner_size()) {
                    let (wx, wy, ww, wh) = monitor_work_area(&pet_win);
                    let mw = 388;
                    let mh = 626;
                    let tx = pos.x + (size.width as i32 - mw) / 2;
                    let ty = pos.y - 40;
                    let (nx, ny) = fit_position(tx, ty, mw, mh, wx, wy, ww, wh);
                    let _ = menu_win.set_position(TauriPos::Physical(PhysicalPosition::new(nx, ny)));
                }
            }
        }
        let _ = menu_win.show();
        let _ = menu_win.set_focus();
        let _ = app.emit_to("menu", "wok:menu-open", ());
    }
}

fn toggle_wok_visible(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("wok") {
        if win.is_visible().unwrap_or(false) {
            let _ = win.hide();
            active_game_owner::deactivate("wok");
        } else {
            active_game_owner::activate("wok");
            let _ = win.show();
            let _ = win.set_focus();
        }
    }
}

fn build_context_menu(app: &AppHandle, visible: bool) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    let open_item = MenuItemBuilder::with_id("open_kitchen", "打开后厨").build(app)?;
    let stow_item = MenuItemBuilder::with_id("stow_toggle", "收纳 / 恢复厨具").build(app)?;
    let center_item = MenuItemBuilder::with_id("center", "移动到屏幕中央").build(app)?;
    let vis_label = if visible { "隐藏毛桃" } else { "显示毛桃" };
    let vis_item = MenuItemBuilder::with_id("toggle_visible", vis_label).build(app)?;
    let quit_item = MenuItemBuilder::with_id("quit", "退出猫猫炒菜").build(app)?;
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
        "open_kitchen" => show_kitchen(app),
        "stow_toggle" => { let _ = app.emit_to("wok", "wok:stow-toggle", ()); }
        "center" => place_wok(app, "center"),
        "toggle_visible" => toggle_wok_visible(app),
        "quit" => {
            active_game_owner::deactivate("wok");
            if let Ok(g) = app.state::<AppState>().0.lock() {
                g.store.save();
            }
            app.exit(0);
        }
        _ => {}
    }
}

#[tauri::command]
fn wok_get_preferences(app: AppHandle) -> WokPreferences {
    app.state::<AppState>().0.lock().unwrap().store.prefs.clone()
}

#[tauri::command]
fn wok_get_recipes() -> Value {
    serde_json::from_str(RECIPES_JSON).unwrap_or(Value::Null)
}

#[tauri::command]
fn wok_set_mask(app: AppHandle, mask: Vec<u8>) {
    if mask.len() != MASK_W * MASK_H {
        return;
    }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.mask = Some(mask);
    }
}

fn apply_window_viewport(app: &AppHandle, viewport: WindowViewport) {
    if !viewport.is_valid() {
        return;
    }
    let Some(win) = app.get_webview_window("wok") else { return };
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
    if !has_drag && !left_button_is_down() {
        let _ = win.set_ignore_cursor_events(true);
    }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.viewport = viewport;
        g.last_cursor = None;
        if g.drag.is_none() && !left_button_is_down() {
            g.ignored = true;
        }
    }
}

#[tauri::command]
async fn wok_set_window_viewport(app: AppHandle, viewport: WindowViewport) {
    apply_window_viewport(&app, viewport);
}

#[tauri::command]
fn wok_drag_start(app: AppHandle, point: PointArg) -> bool {
    let viewport = app.state::<AppState>().0.lock().ok().map(|g| g.viewport).unwrap_or(FULL_VIEWPORT);
    if !point.x.is_finite()
        || !point.y.is_finite()
        || point.x < 0.0
        || point.x > viewport.width
        || point.y < 0.0
        || point.y > viewport.height
    {
        return false;
    }
    let Some(win) = app.get_webview_window("wok") else { return false };
    if !win.is_visible().unwrap_or(false) {
        return false;
    }
    let Ok(pos) = win.outer_position() else { return false };
    let Ok(size) = win.inner_size() else { return false };
    let cursor_x = pos.x as f64 + point.x * size.width as f64 / viewport.width;
    let cursor_y = pos.y as f64 + point.y * size.height as f64 / viewport.height;
    let _ = win.set_ignore_cursor_events(false);
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.ignored = false;
        let edge_peek_side = g.store.prefs.edge_peek_side.clone();
        let restore_position = g.store.prefs.position.clone();
        g.drag = Some(PetDrag {
            cursor_x,
            cursor_y,
            win_x: pos.x,
            win_y: pos.y,
            win_w: size.width,
            win_h: size.height,
            started: false,
            edge_peek_side,
            restore_position,
        });
        true
    } else {
        false
    }
}

#[tauri::command]
fn wok_drag_start_from_edge_peek(app: AppHandle, delta: PointArg) -> bool {
    if !delta.x.is_finite() || !delta.y.is_finite() {
        return false;
    }
    let Some(win) = app.get_webview_window("wok") else { return false };
    if !win.is_visible().unwrap_or(false) { return false; }
    let (Ok(cursor), Ok(current), Ok(size)) = (win.cursor_position(), win.outer_position(), win.inner_size()) else { return false };
    let (side, saved_restore) = match app.state::<AppState>().0.lock() {
        Ok(g) => (g.store.prefs.edge_peek_side.clone(), g.store.prefs.position.clone()),
        Err(_) => return false,
    };
    let Some(side) = side else { return false };
    let _ = win.set_ignore_cursor_events(false);
    let restore_position = saved_restore.or(Some(Position { x: current.x, y: current.y }));
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.ignored = false;
        g.drag = Some(PetDrag {
            cursor_x: cursor.x - delta.x,
            cursor_y: cursor.y - delta.y,
            win_x: current.x,
            win_y: current.y,
            win_w: size.width,
            win_h: size.height,
            started: false,
            edge_peek_side: Some(side),
            restore_position,
        });
        true
    } else {
        false
    }
}

fn finish_wok_drag(app: &AppHandle) {
    let drag = {
        let st = app.state::<AppState>();
        let Ok(mut g) = st.0.lock() else { return };
        g.drag.take()
    };
    let Some(drag) = drag else { return };
    let Some(win) = app.get_webview_window("wok") else { return };
    if let Ok(cursor) = win.cursor_position() {
        let dx = cursor.x - drag.cursor_x;
        let dy = cursor.y - drag.cursor_y;
        if dx.hypot(dy) > drag_threshold(&win) {
            let (wx, wy, ww, wh) = monitor_work_area_at(&win, cursor.x, cursor.y);
            let target_x = (drag.win_x as f64 + dx).round() as i32;
            let target_y = (drag.win_y as f64 + dy).round() as i32;
            let (nx, ny) = fit_pet_drag(target_x, target_y, drag.win_w as i32, drag.win_h as i32, wx, wy, ww, wh);
            if let Ok(current) = win.outer_position() {
                if current.x != nx || current.y != ny {
                    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(nx, ny)));
                }
            }
        }
    }
    let (Ok(pos), Ok(size)) = (win.outer_position(), win.outer_size()) else { return };
    let moved = pos.x != drag.win_x || pos.y != drag.win_y;
    if !moved {
        let _ = app.emit_to("wok", "wok:drag-ended", DragEndedPayload { moved: false });
        return;
    }

    let cx = pos.x as f64 + size.width as f64 * 0.5;
    let cy = pos.y as f64 + size.height as f64 * 0.5;
    let (wx, wy, ww, wh) = monitor_work_area_at(&win, cx, cy);
    let w = size.width as i32;
    let mut peek_side: Option<String> = None;
    if (pos.x - wx).abs() <= 36 {
        peek_side = Some("left".into());
    } else if (pos.x + w - (wx + ww)).abs() <= 36 {
        peek_side = Some("right".into());
    }
    if let Some(side) = peek_side.as_deref() {
        snap_edge_peek_window(app, side, pos.y, wx, wy, ww, wh);
    }

    let restore_position = if drag.edge_peek_side.as_deref() == peek_side.as_deref() && peek_side.is_some() {
        drag.restore_position.unwrap_or(Position { x: pos.x, y: pos.y })
    } else {
        Position { x: pos.x, y: pos.y }
    };
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.store.prefs.position = Some(restore_position);
        g.store.prefs.edge_peek_side = peek_side.clone();
        g.store.save();
    }
    let _ = app.emit_to("wok", "wok:edge-peek", peek_side);
    let _ = app.emit_to("wok", "wok:drag-ended", DragEndedPayload { moved: true });
}

#[tauri::command]
fn wok_drag_end(app: AppHandle) {
    finish_wok_drag(&app);
}

fn toggle_menu_near(app: &AppHandle) {
    if let Some(menu_win) = app.get_webview_window("menu") {
        if menu_win.is_visible().unwrap_or(false) {
            let _ = menu_win.hide();
            return;
        }
    }
    show_kitchen(app);
}

#[tauri::command]
async fn wok_open_menu(app: AppHandle) {
    toggle_menu_near(&app);
}

#[tauri::command]
async fn wok_toggle_kitchen(app: AppHandle) {
    toggle_menu_near(&app);
}

#[tauri::command]
fn wok_claim_input_owner() {
    active_game_owner::activate("wok");
}

#[tauri::command]
fn wok_menu_drag_start(app: AppHandle) {
    if let Some(win) = app.get_webview_window("menu") {
        let _ = win.start_dragging();
    }
}

#[tauri::command]
fn wok_close_menu(app: AppHandle) {
    if let Some(win) = app.get_webview_window("menu") {
        let _ = win.hide();
    }
}

#[tauri::command]
fn wok_sync_save(app: AppHandle, payload: Value) {
    let _ = app.emit_to("wok", "wok:save-sync", payload.clone());
    let _ = app.emit_to("menu", "wok:save-sync", payload);
}

#[tauri::command]
fn wok_toggle_stow(app: AppHandle) {
    let _ = app.emit_to("wok", "wok:stow-toggle", ());
}

#[tauri::command]
async fn wok_stow_at_edge(app: AppHandle) {
    apply_window_viewport(&app, FULL_VIEWPORT);
    let Some(win) = app.get_webview_window("wok") else { return };
    let (Ok(pos), Ok(size)) = (win.outer_position(), win.outer_size()) else { return };
    let w = size.width as i32;
    let h = size.height as i32;
    let (wx, wy, ww, wh) = monitor_work_area_at(&win, pos.x as f64 + w as f64 * 0.5, pos.y as f64 + h as f64 * 0.5);
    let y = pos.y.clamp(wy, wy + (wh - h).max(0));
    let left_gap = (pos.x - wx).abs();
    let right_gap = (pos.x + w - (wx + ww)).abs();
    let side = if left_gap <= right_gap { "left" } else { "right" };

    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        if g.store.prefs.edge_peek_side.is_some() { return; }
        g.store.prefs.position = Some(Position { x: pos.x, y });
        g.store.prefs.edge_peek_side = Some(side.into());
        g.store.save();
    }
    snap_edge_peek_window(&app, side, y, wx, wy, ww, wh);
    let _ = app.emit_to("wok", "wok:edge-peek", Some(side));
}

#[tauri::command]
async fn wok_restore_from_edge(app: AppHandle) {
    let (saved, had_peek) = match app.state::<AppState>().0.lock() {
        Ok(g) => (g.store.prefs.position.clone(), g.store.prefs.edge_peek_side.is_some()),
        Err(_) => return,
    };
    if !had_peek { return; }
    apply_window_viewport(&app, FULL_VIEWPORT);
    let Some(win) = app.get_webview_window("wok") else { return };
    let (Ok(current), Ok(size)) = (win.outer_position(), win.outer_size()) else { return };
    let w = size.width as i32;
    let h = size.height as i32;
    let restore = saved.unwrap_or(Position { x: current.x, y: current.y });
    let (wx, wy, ww, wh) = monitor_work_area_at(&win, restore.x as f64 + w as f64 * 0.5, restore.y as f64 + h as f64 * 0.5);
    let (x, y) = fit_position(restore.x, restore.y, w, h, wx, wy, ww, wh);
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.store.prefs.position = Some(Position { x, y });
        g.store.prefs.edge_peek_side = None;
        g.store.save();
    }
    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(x, y)));
    let _ = app.emit_to("wok", "wok:edge-peek", Option::<String>::None);
}

#[tauri::command]
fn wok_toggle_visible(app: AppHandle) {
    toggle_wok_visible(&app);
}

#[tauri::command]
fn wok_center(app: AppHandle) {
    place_wok(&app, "center");
}

#[tauri::command]
fn wok_quit(app: AppHandle) {
    handle_menu_action(&app, "quit");
}

fn start_poll_thread(app: AppHandle) {
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_millis(16));

        let Some(win) = app.get_webview_window("wok") else {
            continue;
        };
        if !win.is_visible().unwrap_or(false) {
            continue;
        }
        let pet_drag = app.state::<AppState>().0.lock().ok().and_then(|g| g.drag.clone());
        if let Some(d) = pet_drag {
            if !left_button_is_down() {
                finish_wok_drag(&app);
                continue;
            }
            let Ok(cursor) = win.cursor_position() else {
                continue;
            };
            let (wx, wy, ww, wh) = monitor_work_area_at(&win, cursor.x, cursor.y);
            let dx = cursor.x - d.cursor_x;
            let dy = cursor.y - d.cursor_y;
            let moved_enough = dx.hypot(dy) > drag_threshold(&win);
            if !d.started && moved_enough && d.edge_peek_side.is_some() {
                let side = d.edge_peek_side.clone().unwrap_or_default();
                let saved_restore = d.restore_position.clone();
                apply_window_viewport(&app, cat_viewport());
                if let (Ok(current), Ok(size)) = (win.outer_position(), win.inner_size()) {
                    let w = size.width as i32;
                    let h = size.height as i32;
                    let clear_gap = (44.0 * win.scale_factor().unwrap_or(1.0)).round() as i32;
                    let target_x = if side == "left" {
                        (cursor.x - w as f64 * 0.5).round().max((wx + clear_gap) as f64) as i32
                    } else {
                        (cursor.x - w as f64 * 0.5).round().min((wx + ww - w - clear_gap) as f64) as i32
                    };
                    let target_y = saved_restore.as_ref().map_or(current.y, |p| p.y);
                    let (nx, ny) = fit_position(target_x, target_y, w, h, wx, wy, ww, wh);
                    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(nx, ny)));
                    let _ = win.set_ignore_cursor_events(false);
                    if let Ok(mut g) = app.state::<AppState>().0.lock() {
                        g.ignored = false;
                        g.store.prefs.edge_peek_side = None;
                        g.store.prefs.position = Some(Position { x: nx, y: ny });
                        g.store.save();
                        if let Some(drag) = g.drag.as_mut() {
                            drag.started = true;
                            drag.cursor_x = cursor.x;
                            drag.cursor_y = cursor.y;
                            drag.win_x = nx;
                            drag.win_y = ny;
                            drag.win_w = size.width;
                            drag.win_h = size.height;
                        }
                    }
                    let _ = app.emit_to("wok", "wok:edge-peek", Option::<String>::None);
                    let _ = app.emit_to("wok", "wok:drag-started", ());
                }
                continue;
            }
            let target_x = if moved_enough { (d.win_x as f64 + dx).round() as i32 } else { d.win_x };
            let target_y = if moved_enough { (d.win_y as f64 + dy).round() as i32 } else { d.win_y };
            let (nx, ny) = fit_pet_drag(target_x, target_y, d.win_w as i32, d.win_h as i32, wx, wy, ww, wh);
            let announce_drag = if !d.started && moved_enough {
                app.state::<AppState>().0.lock().ok().and_then(|mut g| {
                    let drag = g.drag.as_mut()?;
                    if drag.started { return None; }
                    drag.started = true;
                    Some(())
                }).is_some()
            } else { false };
            if let Ok(cur) = win.outer_position() {
                if cur.x != nx || cur.y != ny {
                    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(nx, ny)));
                }
            }
            if announce_drag {
                let _ = app.emit_to("wok", "wok:drag-started", ());
            }
            continue;
        }

        let Ok(cursor) = win.cursor_position() else {
            continue;
        };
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

        let (need_ignore_change, next_ignore, emit_cursor) = {
            let st = app.state::<AppState>();
            let Ok(mut g) = st.0.lock() else { continue };
            let hit = if inside {
                let col = ((x * MASK_W as f64 / PET_W).floor() as isize).clamp(0, (MASK_W - 1) as isize) as usize;
                let row = ((y * MASK_H as f64 / PET_H).floor() as isize).clamp(0, (MASK_H - 1) as isize) as usize;
                let idx = row * MASK_W + col;
                g.mask.as_ref().and_then(|m| m.get(idx).copied()).unwrap_or(0) != 0
            } else {
                false
            };
            let next_ignore = if !g.ignored && left_button_is_down() {
                false
            } else {
                !inside || !hit
            };
            let changed = g.ignored != next_ignore;
            if changed {
                g.ignored = next_ignore;
            }
            let moved = g
                .last_cursor
                .map_or(true, |(lx, ly)| (lx - x).abs() > 0.25 || (ly - y).abs() > 0.25);
            let emit = if moved && g.last_sent.elapsed() >= Duration::from_millis(16) {
                g.last_cursor = Some((x, y));
                g.last_sent = Instant::now();
                true
            } else {
                false
            };
            (changed, next_ignore, emit)
        };

        if need_ignore_change {
            let _ = win.set_ignore_cursor_events(next_ignore);
        }
        if emit_cursor {
            let _ = app.emit_to("wok", "pet:cursor", CursorPayload { x, y, inside });
        }
    });
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_kitchen(app);
        }))
        .invoke_handler(tauri::generate_handler![
            wok_get_preferences,
            wok_get_recipes,
            wok_set_mask,
            wok_set_window_viewport,
            wok_drag_start,
            wok_drag_start_from_edge_peek,
            wok_drag_end,
            wok_open_menu,
            wok_toggle_kitchen,
            wok_claim_input_owner,
            wok_menu_drag_start,
            wok_close_menu,
            wok_sync_save,
            wok_toggle_stow,
            wok_stow_at_edge,
            wok_restore_from_edge,
            wok_toggle_visible,
            wok_center,
            wok_quit,
        ])
        .setup(|app| {
            active_game_owner::activate("wok");
            let data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("maotao-wok"));
            let store = PrefStore::load(&data_dir);
            let initial_top = store.prefs.top;

            app.manage(AppState(Mutex::new(InnerState {
                store,
                viewport: FULL_VIEWPORT,
                mask: None,
                ignored: true,
                drag: None,
                last_cursor: None,
                last_sent: Instant::now(),
            })));

            let hook_app = app.handle().clone();
            input_hook::init_hook(move |payload| {
                if payload.kind != "key" || !active_game_owner::is_active("wok") {
                    return;
                }
                let Some(win) = hook_app.get_webview_window("wok") else {
                    return;
                };
                if !win.is_visible().unwrap_or(false) || win.is_focused().unwrap_or(false) {
                    return;
                }
                let _ = hook_app.emit_to(
                    "wok",
                    "wok:input",
                    WokInputPayload {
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
            place_wok(&handle, "restore");
            if let Some(win) = app.get_webview_window("wok") {
                let _ = win.set_ignore_cursor_events(true);
                let _ = win.set_visible_on_all_workspaces(true);
                let _ = win.show();
                let _ = win.set_always_on_top(initial_top);
                let close_app = handle.clone();
                win.on_window_event(move |event| match event {
                    WindowEvent::CloseRequested { api, .. } => {
                        let hide = close_app
                            .state::<AppState>()
                            .0
                            .lock()
                            .map(|g| g.store.prefs.hide_on_close)
                            .unwrap_or(true);
                        if hide {
                            api.prevent_close();
                            if let Some(w) = close_app.get_webview_window("wok") {
                                let _ = w.hide();
                            }
                            active_game_owner::deactivate("wok");
                        } else {
                            active_game_owner::deactivate("wok");
                        }
                    }
                    WindowEvent::Focused(true) => active_game_owner::activate("wok"),
                    WindowEvent::Focused(false) => {
                        if let Ok(mut g) = close_app.state::<AppState>().0.lock() {
                            g.drag = None;
                        }
                    }
                    _ => {}
                });
            }
            let _ = ensure_menu_window(&handle);

            let tray_menu = build_context_menu(&handle, true)?;
            let tray_img = Image::from_bytes(include_bytes!("../icons/tray.png"))?;
            let _tray = TrayIconBuilder::with_id("wok-tray")
                .icon(tray_img)
                .tooltip("猫猫炒菜 · 毛桃大厨")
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
                        toggle_wok_visible(tray.app_handle());
                    }
                })
                .build(app)?;

            start_poll_thread(handle);
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running MAOTAO Wok");
}

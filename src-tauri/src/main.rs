#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod activity;
mod review;
mod cannon;
mod cursor_skin;
mod follow;
mod fishing;
mod input_hook;
mod hunt;
mod kitchen;
mod settings;
mod locker;
mod updates;
mod closets;
mod looks;
mod snow;
mod tray;

use serde::{Deserialize, Serialize};
use serde_json::Value;
use settings::{
    resolve_wardrobe_preview, wardrobe_price, MenuStateSnapshot, PomodoroState, Position,
    PetPreferences, Preferences, SettingsStore, UpdateNoticeState, WardrobeTrial, CHROMATIC_KEYBOARD,
};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use std::process::Command;
use tauri::image::Image;
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, Position as TauriPos,
    Size as TauriSize, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt as AutostartManagerExt};

const PET_W: f64 = 420.0;
const PET_H: f64 = 340.0;
const KEYBOARD_WINDOW_SCALE: f64 = 1.28;
const MASK_W: usize = 105;
const MASK_H: usize = 85;
const MENU_W: f64 = 316.0;
const MENU_H: f64 = 656.0;

static REPORTED_VIEWPORT: Mutex<Option<(String, (f64, f64, f64, f64))>> = Mutex::new(None);

fn viewport_key(keyboard: bool, numpad: bool, companion: bool) -> String {
    format!(
        "{}{}{}",
        if keyboard { "k" } else { "-" },
        if numpad { "n" } else { "-" },
        if companion { "c" } else { "-" }
    )
}

fn clamp_viewport(viewport: (f64, f64, f64, f64)) -> (f64, f64, f64, f64) {
    let x = viewport.0.clamp(0.0, PET_W - 1.0);
    let y = viewport.1.clamp(0.0, PET_H - 1.0);
    let width = viewport.2.clamp(1.0, PET_W - x);
    let height = viewport.3.clamp(1.0, PET_H - y);
    (x, y, width, height)
}

fn reported_viewport(prefs: &Preferences) -> Option<(f64, f64, f64, f64)> {
    let guard = REPORTED_VIEWPORT.lock().ok()?;
    let (key, viewport) = guard.as_ref()?;
    if *key != viewport_key(prefs.keyboard, prefs.numpad, prefs.companion_enabled) {
        return None;
    }
    Some(*viewport)
}

fn base_viewport_for(prefs: &Preferences) -> (f64, f64, f64, f64) {
    if !prefs.keyboard {
        if prefs.companion_enabled {
            (144.0, 20.0, 208.0, 262.0)
        } else {
            (150.0, 20.0, 124.0, 262.0)
        }
    } else if prefs.numpad {
        (20.0, 18.0, 380.0, 294.0)
    } else {
        (40.0, 18.0, 340.0, 294.0)
    }
}

fn pet_viewport_for(prefs: &Preferences) -> (f64, f64, f64, f64) {
    reported_viewport(prefs).unwrap_or_else(|| base_viewport_for(prefs))
}

fn scene_origin_from_viewport(pos: Position, size: PhysicalSize<u32>, viewport: (f64, f64, f64, f64)) -> Position {
    Position {
        x: pos.x - (size.width as f64 * viewport.0 / viewport.2).round() as i32,
        y: pos.y - (size.height as f64 * viewport.1 / viewport.3).round() as i32,
    }
}

#[derive(Debug, Clone)]
struct PetDrag {
    cursor_x: f64,
    cursor_y: f64,
    win_x: i32,
    win_y: i32,
    win_w: u32,
    win_h: u32,
    from_edge_peek: bool,
}

#[derive(Debug, Clone)]
struct EdgePeek {
    side: String,
    restore: Position,
    work_area: (i32, i32, i32, i32),
}

#[derive(Debug, Clone)]
struct MenuDrag {
    dx: f64,
    dy: f64,
}

struct InnerState {
    store: SettingsStore,
    pet_layout: Option<PetLayout>,
    pomodoro: PomodoroState,
    wardrobe_trial: Option<WardrobeTrial>,
    outfit_revision: [u32; 2],
    island: Option<fishing::Island>,
    pending_scene: Option<&'static str>,
    tank: Option<fishing::Island>,
    mask: Option<Vec<u8>>,
    ignored: bool,
    drag: Option<PetDrag>,
    edge_peek: Option<EdgePeek>,
    edge_peek_press_held: bool,
    pointer_capture: Option<Instant>,
    hunt: Option<hunt::Anchor>,
    menu_drag: Option<MenuDrag>,
    studio_preview_payload: Value,
    studio_preview_hide_fur: bool,
    last_cursor: Option<(f64, f64)>,
    last_sent: Instant,
    confirming_input: bool,
    input_resume_requested: bool,
}

struct AppState(Mutex<InnerState>);

impl InnerState {
    fn pet_preferences(&self) -> PetPreferences {
        self.store.pet_preferences(self.wardrobe_trial.as_ref(), self.outfit_revision)
    }

    // Selecting the already saved item must also take a knitted item off.
    fn outfit_selected(&mut self, slot: &str) {
        let index = match slot {
            "head" | "accessory" | "accessoryColor" => 0,
            "neck" | "neckAccessory" | "neckColor" => 1,
            _ => return,
        };
        self.outfit_revision[index] = self.outfit_revision[index].wrapping_add(1);
    }
}

#[derive(Clone, Copy, Serialize)]
struct PetLayout {
    viewport: (f64, f64, f64, f64),
    scale: f64,
}

#[derive(Debug, Deserialize)]
struct PointArg {
    x: f64,
    y: f64,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct MenuCommand {
    #[serde(rename = "type")]
    cmd_type: String,
    key: Option<String>,
    value: Option<Value>,
    color_id: Option<String>,
}

#[derive(Debug, Deserialize)]
struct TryKeyArg {
    code: String,
    key: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct CursorPayload {
    x: f64,
    y: f64,
    inside: bool,
    screen_x: f64,
    screen_y: f64,
}

#[derive(Debug, Clone, Serialize)]
struct DragMovePayload {
    dx: i32,
    dy: i32,
}

#[derive(Debug, Clone, Serialize)]
struct LocalInputPayload {
    kind: &'static str,
    code: String,
    key: String,
}

fn fit_position(x: i32, y: i32, w: i32, h: i32, bx: i32, by: i32, bw: i32, bh: i32) -> (i32, i32) {
    // Allow dragging the pet to any position on the desktop (including taskbar,
    // top/bottom edges, corners and cross-monitor seams), keeping at least a
    // small grab margin inside the display bounds so it can never be lost offscreen.
    let keep_x = (w / 4).clamp(24, 48).min(w.max(1));
    let keep_y = (h / 4).clamp(24, 48).min(h.max(1));
    let nx = x.clamp(bx - w + keep_x, bx + bw - keep_x);
    let ny = y.clamp(by - h + keep_y, by + bh - keep_y);
    (nx, ny)
}

fn monitor_full_bounds_at(win: &WebviewWindow, cursor_x: f64, cursor_y: f64) -> (i32, i32, i32, i32, f64) {
    let monitors = win.available_monitors().unwrap_or_default();
    let cx = cursor_x.round() as i64;
    let cy = cursor_y.round() as i64;
    let monitor = monitors.into_iter().min_by_key(|m| {
        let p = m.position();
        let s = m.size();
        work_area_distance_squared(cx, cy, p.x, p.y, s.width, s.height)
    });
    if let Some(m) = monitor {
        let p = m.position();
        let s = m.size();
        (p.x, p.y, s.width as i32, s.height as i32, m.scale_factor())
    } else {
        (0, 0, 1920, 1080, 1.0)
    }
}

fn monitor_full_bounds_for_rect(win: &WebviewWindow, x: i32, y: i32, width: u32, height: u32) -> (i32, i32, i32, i32, f64) {
    let monitors = win.available_monitors().unwrap_or_default();
    let monitor = monitors.iter().max_by_key(|m| {
        let p = m.position();
        let s = m.size();
        rect_overlap_area(x, y, width, height, p.x, p.y, s.width, s.height)
    });
    if let Some(m) = monitor {
        let p = m.position();
        let s = m.size();
        if rect_overlap_area(x, y, width, height, p.x, p.y, s.width, s.height) > 0 {
            return (p.x, p.y, s.width as i32, s.height as i32, m.scale_factor());
        }
    }
    monitor_full_bounds_at(win, (x as f64) + width as f64 * 0.5, (y as f64) + height as f64 * 0.5)
}

fn monitor_work_area(win: &WebviewWindow, mode: &str, saved: Option<&Position>) -> (i32, i32, i32, i32, f64) {
    let monitors = win.available_monitors().unwrap_or_default();
    let chosen = if mode == "restore" {
        if let Some(pos) = saved {
            monitors
                .iter()
                .find(|m| {
                    let wa = m.work_area();
                    pos.x >= wa.position.x
                        && pos.x < wa.position.x + wa.size.width as i32
                        && pos.y >= wa.position.y
                        && pos.y < wa.position.y + wa.size.height as i32
                })
                .cloned()
        } else {
            None
        }
    } else {
        None
    };

    let monitor = chosen
        .or_else(|| {
            if mode == "primary" || mode == "restore" {
                win.primary_monitor().ok().flatten()
            } else {
                win.current_monitor().ok().flatten()
            }
        })
        .or_else(|| monitors.into_iter().next());

    if let Some(m) = monitor {
        let wa = m.work_area();
        (
            wa.position.x,
            wa.position.y,
            wa.size.width as i32,
            wa.size.height as i32,
            m.scale_factor(),
        )
    } else {
        (0, 0, 1920, 1080, 1.0)
    }
}

fn monitor_work_area_for_pet(
    win: &WebviewWindow,
    mode: &str,
    saved: Option<&Position>,
    viewport: (f64, f64, f64, f64),
    scale: f64,
) -> (i32, i32, i32, i32, f64) {
    let monitors = win.available_monitors().unwrap_or_default();
    let chosen = if mode == "restore" {
        saved.and_then(|origin| {
            monitors.iter().max_by_key(|monitor| {
                let dpr = monitor.scale_factor();
                let x = origin.x + (viewport.0 * scale * dpr).round() as i32;
                let y = origin.y + (viewport.1 * scale * dpr).round() as i32;
                let width = (viewport.2 * scale * dpr).round().max(1.0) as u32;
                let height = (viewport.3 * scale * dpr).round().max(1.0) as u32;
                let area = monitor.work_area();
                rect_overlap_area(
                    x, y, width, height,
                    area.position.x, area.position.y, area.size.width, area.size.height,
                )
            }).filter(|monitor| {
                let dpr = monitor.scale_factor();
                let x = origin.x + (viewport.0 * scale * dpr).round() as i32;
                let y = origin.y + (viewport.1 * scale * dpr).round() as i32;
                let width = (viewport.2 * scale * dpr).round().max(1.0) as u32;
                let height = (viewport.3 * scale * dpr).round().max(1.0) as u32;
                let area = monitor.work_area();
                rect_overlap_area(
                    x, y, width, height,
                    area.position.x, area.position.y, area.size.width, area.size.height,
                ) > 0
            }).cloned()
        })
    } else {
        None
    };
    let monitor = chosen
        .or_else(|| {
            if mode == "primary" || mode == "restore" {
                win.primary_monitor().ok().flatten()
            } else {
                win.current_monitor().ok().flatten()
            }
        })
        .or_else(|| monitors.into_iter().next());
    if let Some(monitor) = monitor {
        let area = monitor.work_area();
        (
            area.position.x,
            area.position.y,
            area.size.width as i32,
            area.size.height as i32,
            monitor.scale_factor(),
        )
    } else {
        (0, 0, 1920, 1080, 1.0)
    }
}

fn work_area_distance_squared(cursor_x: i64, cursor_y: i64, x: i32, y: i32, width: u32, height: u32) -> u128 {
    let left = x as i64;
    let top = y as i64;
    let right = left + width as i64;
    let bottom = top + height as i64;
    let dx = if cursor_x < left {
        left - cursor_x
    } else if cursor_x >= right {
        cursor_x - (right - 1)
    } else {
        0
    };
    let dy = if cursor_y < top {
        top - cursor_y
    } else if cursor_y >= bottom {
        cursor_y - (bottom - 1)
    } else {
        0
    };
    (dx as u128) * (dx as u128) + (dy as u128) * (dy as u128)
}

fn rect_overlap_area(ax: i32, ay: i32, aw: u32, ah: u32, bx: i32, by: i32, bw: u32, bh: u32) -> u128 {
    let left = (ax as i64).max(bx as i64);
    let top = (ay as i64).max(by as i64);
    let right = (ax as i64 + aw as i64).min(bx as i64 + bw as i64);
    let bottom = (ay as i64 + ah as i64).min(by as i64 + bh as i64);
    if right <= left || bottom <= top { return 0; }
    ((right - left) as u128) * ((bottom - top) as u128)
}

fn scaled_peek_visible_width(window_width: u32, side: &str, viewport: (f64, f64, f64, f64)) -> i32 {
    let visible_base = if side == "right" {
        (216.0 - viewport.0).max(1.0)
    } else {
        (viewport.0 + viewport.2 - 204.0).max(1.0)
    };
    ((visible_base * window_width as f64 / viewport.2).round() as i32).clamp(1, window_width as i32)
}

fn monitor_work_area_for_rect(win: &WebviewWindow, x: i32, y: i32, width: u32, height: u32) -> (i32, i32, i32, i32, f64) {
    let monitors = win.available_monitors().unwrap_or_default();
    let monitor = monitors.iter().max_by_key(|monitor| {
        let area = monitor.work_area();
        rect_overlap_area(x, y, width, height, area.position.x, area.position.y, area.size.width, area.size.height)
    });
    if let Some(monitor) = monitor {
        let area = monitor.work_area();
        if rect_overlap_area(x, y, width, height, area.position.x, area.position.y, area.size.width, area.size.height) > 0 {
            return (
                area.position.x,
                area.position.y,
                area.size.width as i32,
                area.size.height as i32,
                monitor.scale_factor(),
            );
        }
    }
    monitor_work_area_at(win, (x as f64) + width as f64 * 0.5, (y as f64) + height as f64 * 0.5)
}

fn monitor_work_area_at(win: &WebviewWindow, cursor_x: f64, cursor_y: f64) -> (i32, i32, i32, i32, f64) {
    let monitors = win.available_monitors().unwrap_or_default();
    let cursor_x = cursor_x.round() as i64;
    let cursor_y = cursor_y.round() as i64;
    let monitor = monitors.into_iter().min_by_key(|monitor| {
        let area = monitor.work_area();
        work_area_distance_squared(
            cursor_x,
            cursor_y,
            area.position.x,
            area.position.y,
            area.size.width,
            area.size.height,
        )
    });
    if let Some(monitor) = monitor {
        let area = monitor.work_area();
        (
            area.position.x,
            area.position.y,
            area.size.width as i32,
            area.size.height as i32,
            monitor.scale_factor(),
        )
    } else {
        monitor_work_area(win, "current", None)
    }
}

#[cfg(test)]
mod monitor_tests {
    use super::{base_viewport_for, menu_frame, rect_overlap_area, scaled_peek_visible_width, work_area_distance_squared, Preferences};

    #[test]
    fn menu_stays_in_the_selected_work_area_at_laptop_and_mixed_dpi_sizes() {
        for (wx, wy, w, h, dpi) in [
            (0, 0, 1366, 708, 1.25),
            (-1280, -40, 1280, 648, 1.5),
            (1920, 0, 3840, 2064, 2.0),
            (0, 0, 550, 400, 2.0),
        ] {
            for (cx, cy) in [(wx, wy), (wx + w - 1, wy + h - 1)] {
                for dragged in [None, Some((cx - w, cy + h))] {
                    let (x, y, mw, mh) = menu_frame((wx, wy, w, h, dpi), cx as f64, cy as f64, dragged);
                    assert!(mw > 0 && mh > 0);
                    assert!(x >= wx && x + mw <= wx + w && y >= wy && y + mh <= wy + h);
                }
            }
        }
    }

    #[test]
    fn cursor_prefers_the_portrait_display_and_supports_negative_coordinates() {
        let landscape = work_area_distance_squared(2100, 300, 0, 0, 1920, 1080);
        let portrait = work_area_distance_squared(2100, 300, 1920, -320, 1080, 1920);
        assert_eq!(portrait, 0);
        assert!(portrait < landscape);

        let negative_portrait = work_area_distance_squared(-700, 400, -1080, 0, 1080, 1920);
        let primary = work_area_distance_squared(-700, 400, 0, 0, 1920, 1080);
        assert_eq!(negative_portrait, 0);
        assert!(negative_portrait < primary);
    }

    #[test]
    fn tucked_width_tracks_window_scale_and_stays_clamped() {
        // The two head clipping planes stay 12 scene units apart at any scale.
        for (keyboard, numpad, companion_enabled) in [
            (true, false, false), (true, true, false), (false, false, false), (false, false, true),
        ] {
            let viewport = base_viewport_for(&Preferences {
                keyboard, numpad, companion_enabled, ..Preferences::default()
            });
            for width in [174, 620, 930] {
                let scale = width as f64 / viewport.2;
                let right = scaled_peek_visible_width(width, "right", viewport) as f64;
                let left = scaled_peek_visible_width(width, "left", viewport) as f64;
                assert!(((216.0 - viewport.0) * scale - right).abs() <= 0.50001);
                assert!(((viewport.0 + viewport.2 - 204.0) * scale - left).abs() <= 0.50001);
            }
        }
        // Legacy viewports and reported bounds extending to only one side of the head.
        let full = (10.0, 38.0, 400.0, 260.0);
        let pet = (126.0, 38.0, 174.0, 228.0);
        assert_eq!(scaled_peek_visible_width(620, "right", full), 319);
        assert_eq!(scaled_peek_visible_width(620, "left", full), 319);
        assert_eq!(scaled_peek_visible_width(930, "right", full), 479);
        assert_eq!(scaled_peek_visible_width(174, "right", pet), 90);
        assert_eq!(scaled_peek_visible_width(174, "left", pet), 96);
        assert_eq!(scaled_peek_visible_width(250, "right", (220.0, 0.0, 98.0, 200.0)), 3);
        assert_eq!(scaled_peek_visible_width(25, "right", (220.0, 0.0, 98.0, 200.0)), 1);
        assert_eq!(scaled_peek_visible_width(250, "left", (220.0, 0.0, 98.0, 200.0)), 250);
    }

    #[test]
    fn occupied_display_uses_the_largest_window_overlap() {
        let primary_overlap = rect_overlap_area(-220, 0, 420, 340, -100, 0, 100, 100);
        let secondary_overlap = rect_overlap_area(-220, 0, 420, 340, 0, 0, 1920, 1080);
        assert_eq!(primary_overlap, 10_000);
        assert_eq!(secondary_overlap, 68_000);
        assert!(secondary_overlap > primary_overlap);
    }
}

fn place_pet(app: &AppHandle, mode: &str) {
    hunt::cancel(app, true);
    restore_edge_peek(app);
    let Some(win) = app.get_webview_window("pet") else {
        return;
    };
    let (prefs, saved) = {
        let st = app.state::<AppState>();
        let guard = st.0.lock().unwrap();
        (guard.store.prefs.clone(), guard.store.prefs.position.clone())
    };
    let viewport = pet_viewport_for(&prefs);
    let raw_scale = if prefs.scale.is_finite() {
        prefs.scale
    } else {
        match prefs.size.as_str() {
            "small" => 0.76,
            "large" => 1.26,
            _ => 1.0,
        }
    };
    let requested_scale = raw_scale * if prefs.keyboard { KEYBOARD_WINDOW_SCALE } else { 1.0 };
    let (wx, wy, ww, wh, dpr) = monitor_work_area_for_pet(&win, mode, saved.as_ref(), viewport, requested_scale);
    let max_w = (ww as f64 / dpr) / PET_W;
    let max_h = (wh as f64 / dpr) / PET_H;
    let scale = requested_scale.min(max_w).min(max_h).max(0.5);
    let phys_w = (viewport.2 * scale * dpr).round() as u32;
    let phys_h = (viewport.3 * scale * dpr).round() as u32;

    let (x, y) = if mode == "center" {
        (
            wx + (ww - phys_w as i32) / 2,
            wy + (wh - phys_h as i32) / 2,
        )
    } else if mode == "restore" {
        if let Some(ref pos) = saved {
            (
                pos.x + (viewport.0 * scale * dpr).round() as i32,
                pos.y + (viewport.1 * scale * dpr).round() as i32,
            )
        } else {
            let pad_x = (2.0 * dpr).round() as i32;
            let x = if prefs.dock == "left" {
                wx + pad_x
            } else {
                wx + ww - phys_w as i32 - pad_x
            };
            let y = wy + wh - phys_h as i32;
            (x, y)
        }
    } else {
        let pad_x = (2.0 * dpr).round() as i32;
        let x = if prefs.dock == "left" {
            wx + pad_x
        } else {
            wx + ww - phys_w as i32 - pad_x
        };
        let y = wy + wh - phys_h as i32;
        (x, y)
    };

    let (fx, fy) = if mode == "restore" && saved.is_some() {
        let (bx, by, bw, bh, _) = monitor_full_bounds_for_rect(&win, x, y, phys_w, phys_h);
        fit_position(x, y, phys_w as i32, phys_h as i32, bx, by, bw, bh)
    } else {
        fit_position(x, y, phys_w as i32, phys_h as i32, wx, wy, ww, wh)
    };
    if win.set_size(TauriSize::Physical(PhysicalSize::new(phys_w, phys_h))).is_err() {
        return;
    }
    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(fx, fy)));
    publish_pet_layout(app, PetLayout { viewport, scale });
}

fn publish_pet_layout(app: &AppHandle, layout: PetLayout) {
    if let Ok(mut guard) = app.state::<AppState>().0.lock() {
        guard.pet_layout = Some(layout);
        guard.last_cursor = None;
    }
    let _ = app.emit_to("pet", "pet:layout", layout);
}

#[tauri::command]
fn pet_get_layout(app: AppHandle) -> Option<PetLayout> {
    app.state::<AppState>().0.lock().ok()?.pet_layout
}

fn apply_reported_viewport(
    win: &WebviewWindow,
    layout: PetLayout,
    next: (f64, f64, f64, f64),
) -> Option<()> {
    let pos = win.outer_position().ok()?;
    let unit = layout.scale * win.scale_factor().ok()?;
    let old = layout.viewport;
    let origin_x = pos.x as f64 - old.0 * unit;
    let origin_y = pos.y as f64 - old.1 * unit;
    let new_w = (next.2 * unit).round().max(1.0) as u32;
    let new_h = (next.3 * unit).round().max(1.0) as u32;
    let new_x = (origin_x + next.0 * unit).round() as i32;
    let new_y = (origin_y + next.1 * unit).round() as i32;
    let (bx, by, bw, bh, _) = monitor_full_bounds_for_rect(win, new_x, new_y, new_w, new_h);
    let (fx, fy) = fit_position(new_x, new_y, new_w as i32, new_h as i32, bx, by, bw, bh);
    win.set_size(TauriSize::Physical(PhysicalSize::new(new_w, new_h))).ok()?;
    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(fx, fy)));
    Some(())
}

#[tauri::command]
async fn pet_report_viewport(
    app: AppHandle,
    key: String,
    snow_enabled: bool,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
) -> Option<bool> {
    if !x.is_finite() || !y.is_finite() || !width.is_finite() || !height.is_finite() {
        return None;
    }
    if width < 1.0 || height < 1.0 || width > PET_W || height > PET_H {
        return None;
    }
    let next = clamp_viewport((x, y, width, height));
    let (sender, mut receiver) = tauri::async_runtime::channel(1);
    let handle = app.clone();
    app.run_on_main_thread(move || {
        let applied = report_pet_viewport(&handle, key, snow_enabled, next).is_some();
        let _ = sender.try_send(applied);
    }).ok()?;
    receiver.recv().await
}

fn report_pet_viewport(
    app: &AppHandle,
    key: String,
    snow_enabled: bool,
    next: (f64, f64, f64, f64),
) -> Option<()> {
    let layout = {
        let st = app.state::<AppState>();
        let g = st.0.lock().ok()?;
        let prefs = &g.store.prefs;
        if key != viewport_key(prefs.keyboard, prefs.numpad, prefs.companion_enabled)
            || snow_enabled != prefs.snow_enabled
            || g.drag.is_some()
            || g.edge_peek.is_some()
        {
            return None;
        }
        g.pet_layout?
    };
    if layout.viewport != next {
        let win = app.get_webview_window("pet")?;
        apply_reported_viewport(&win, layout, next)?;
    }
    *REPORTED_VIEWPORT.lock().ok()? = Some((key, next));
    if layout.viewport != next {
        publish_pet_layout(app, PetLayout { viewport: next, ..layout });
    }
    Some(())
}

fn build_menu_state(app: &AppHandle) -> MenuStateSnapshot {
    let visible = fishing::active(app) || app
        .get_webview_window("pet")
        .and_then(|w| w.is_visible().ok())
        .unwrap_or(false);
    let st = app.state::<AppState>();
    let mut guard = st.0.lock().unwrap();
    guard.store.rollover();
    if guard.pomodoro.phase == "idle" {
        guard.pomodoro.remaining_sec = guard.store.prefs.focus_minutes.max(1) * 60;
    }
    MenuStateSnapshot {
        cursor_status: cursor_skin::status(),
        resource_owner: guard.store.resource_owner().to_owned(),
        prefs: guard.store.prefs.clone(),
        stats: guard.store.stats.clone(),
        activity: guard.store.activity.clone(),
        wardrobe: guard.store.wardrobe.clone(),
        wardrobe_trial: guard.wardrobe_trial.clone(),
        pomodoro: guard.pomodoro.clone(),
        listening: input_hook::is_active(),
        visible,
        unavailable_reason: input_hook::unavailable_reason().to_string(),
        version: app.package_info().version.to_string(),
        wayland_session: input_hook::is_wayland_session(),
        update_notice: guard.store.update_notice.clone(),
    }
}

fn push_menu_state(app: &AppHandle) {
    let mut state = build_menu_state(app);
    for target in ["menu", "console", "wardrobe", "notes", "review"] {
        let _ = app.emit_to(target, "menu:state", &state);
    }
    if let Some(tray_icon) = app.tray_by_id("main-tray") {
        if let Ok(menu) = tray::build_tray_menu(
            app,
            &state.prefs,
            state.listening,
            state.visible,
            &state.unavailable_reason,
            state.wayland_session,
        ) {
            let _ = tray_icon.set_menu(Some(menu));
        }
    }
    if let Some(label) = fishing::current(app) {
        // The island, like the desktop, also shows temporary try-ons.
        if state.wardrobe_trial.is_some() {
            state.prefs = resolve_wardrobe_preview(&state.prefs, state.wardrobe_trial.as_ref());
        }
        let _ = app.emit_to(label, "menu:state", &state);
    }
}

fn send_prefs(app: &AppHandle) {
    let snapshot = {
        let st = app.state::<AppState>();
        let guard = st.0.lock().unwrap();
        guard.pet_preferences()
    };
    input_hook::set_privacy(snapshot.prefs.privacy_mode);
    follow::update();
    let _ = app.emit_to("pet", "pet:preferences", &snapshot);
    push_menu_state(app);
}

fn stop_input(app: &AppHandle, resume_when_ready: bool) {
    let was = input_hook::is_active();
    if let Ok(mut guard) = app.state::<AppState>().0.lock() {
        if !resume_when_ready {
            guard.input_resume_requested = false;
        } else if was {
            guard.input_resume_requested = true;
        }
    }
    let _ = input_hook::set_active(false);
    if was {
        let _ = app.emit_to("pet", "pet:action", "input-off");
    }
}

fn resume_input_if_ready(app: &AppHandle) {
    let resume_requested = {
        let st = app.state::<AppState>();
        st.0.lock()
            .map(|guard| guard.input_resume_requested && !guard.store.prefs.standby_mode)
            .unwrap_or(false)
    };
    let visible = fishing::active(app) || app.get_webview_window("pet")
        .and_then(|win| win.is_visible().ok())
        .unwrap_or(false);
    if !resume_requested || !visible || !input_hook::unavailable_reason().is_empty() {
        return;
    }
    if input_hook::set_active(true).is_ok() {
        if let Ok(mut guard) = app.state::<AppState>().0.lock() {
            guard.input_resume_requested = false;
        }
        let _ = app.emit_to("pet", "pet:action", "input-on");
    }
}

fn apply_set(app: &AppHandle, key: &str, value: Value) -> bool {
    if key == "launchAtStartup" {
        return value.as_bool().is_some_and(|enabled| set_launch_at_startup(app, enabled).is_ok());
    }
    let resume_input_after_standby = key == "standbyMode" && value.as_bool() == Some(false);
    let disable_auto_edge_snap = key == "autoEdgeSnap" && value.as_bool() == Some(false);
    if key == "standbyMode" && value.as_bool() == Some(true) {
        stop_input(app, true);
        let st = app.state::<AppState>();
        let mut guard = st.0.lock().unwrap();
        if guard.store.prefs.focus_mode {
            guard.store.set_value("focusMode", Value::Bool(false));
        }
    }
    if key == "keyboard" || key == "numpad" {
        hunt::cancel(app, true);
        let (keyboard_visible, numpad_enabled, has_position, old_viewport) = {
            let st = app.state::<AppState>();
            let guard = st.0.lock().unwrap();
            (
                guard.store.prefs.keyboard,
                guard.store.prefs.numpad,
                guard.store.prefs.position.is_some(),
                pet_viewport_for(&guard.store.prefs),
            )
        };
        let prev_val = if key == "keyboard" { keyboard_visible } else { numpad_enabled };
        if prev_val != value.as_bool().unwrap_or(prev_val) && !has_position {
            if let Some(win) = app.get_webview_window("pet") {
                if let (Ok(pos), Ok(size)) = (win.outer_position(), win.inner_size()) {
                    let origin = scene_origin_from_viewport(
                        Position { x: pos.x, y: pos.y },
                        size,
                        old_viewport,
                    );
                    if let Ok(mut guard) = app.state::<AppState>().0.lock() {
                        guard.store.set_value("position", serde_json::json!({ "x": origin.x, "y": origin.y }));
                    }
                }
            }
        }
    }
    let (changed, has_pos, top_val) = {
        let st = app.state::<AppState>();
        let mut guard = st.0.lock().unwrap();
        let changed = guard.store.set_value(key, value);
        if changed && key=="coat" { guard.wardrobe_trial=None; }
        if changed {
            guard.outfit_selected(key);
        }
        if key == "focusMinutes" && guard.pomodoro.phase == "idle" {
            guard.pomodoro.remaining_sec = guard.store.prefs.focus_minutes.max(1) * 60;
        }
        (changed, guard.store.prefs.position.is_some(), guard.store.prefs.top)
    };
    if !changed {
        return false;
    }
    if key == "top" {
        for label in ["fishing", "wok", "coffee", "piano", "ride", "bubbles", "desk-tank", "pet"] {
            if let Some(win) = app.get_webview_window(label) {
                let _ = win.set_always_on_top(top_val);
            }
        }
    }
    if disable_auto_edge_snap {
        restore_edge_peek(app);
    }
    if key == "size" || key == "scale" || key == "keyboard" || key == "numpad" || key == "companionEnabled" {
        place_pet(app, if has_pos { "restore" } else { "dock" });
    }
    if resume_input_after_standby {
        resume_input_if_ready(app);
    }
    send_prefs(app);
    true
}

fn set_launch_at_startup(app: &AppHandle, enabled: bool) -> Result<(), String> {
    if cfg!(feature="local-preview"){return Err("本机体验版不修改开机启动".into())}
    let manager = app.autolaunch();
    if enabled {
        manager.enable().map_err(|error| error.to_string())?;
    } else {
        manager.disable().map_err(|error| error.to_string())?;
    }
    {
        let st = app.state::<AppState>();
        let mut guard = st.0.lock().map_err(|error| error.to_string())?;
        guard.store.set_value("launchAtStartup", Value::Bool(enabled));
    }
    send_prefs(app);
    Ok(())
}

fn show_pet(app: &AppHandle) {
    fishing::leave(app);
    restore_edge_peek(app);
    if let Some(win) = app.get_webview_window("pet") {
        let top = app.state::<AppState>().0.lock().unwrap().store.prefs.top;
        let _ = win.unminimize();
        let _ = win.set_visible_on_all_workspaces(true);
        let _ = win.show();
        let _ = win.set_always_on_top(top);
    }
    resume_input_if_ready(app);
    push_menu_state(app);
}

fn hide_pet(app: &AppHandle) {
    cannon::cancel(app);
    hunt::cancel(app, true);
    fishing::leave(app);
    if let Some(win) = app.get_webview_window("snow") { let _ = win.hide(); }
    if let Some(win) = app.get_webview_window("snowball") { let _ = win.hide(); }
    restore_edge_peek(app);
    if let Some(win) = app.get_webview_window("pet") {
        let _ = win.hide();
        let _ = win.set_ignore_cursor_events(true);
    }
    if let Ok(mut guard) = app.state::<AppState>().0.lock() {
        guard.ignored = true;
        guard.drag = None;
    }
    stop_input(app, true);
    push_menu_state(app);
}

fn toggle_pet(app: &AppHandle) {
    let visible = fishing::active(app) || app
        .get_webview_window("pet")
        .and_then(|w| w.is_visible().ok())
        .unwrap_or(false);
    if visible {
        hide_pet(app);
    } else {
        show_pet(app);
    }
}

fn ensure_menu_window(app: &AppHandle) -> Option<WebviewWindow> {
    if let Some(win) = app.get_webview_window("menu") {
        return Some(win);
    }
    let win = WebviewWindowBuilder::new(app, "menu", WebviewUrl::App("/src/renderer/menu.html".into()))
        .title("毛桃桌面宠物 · 控制面板")
        .inner_size(MENU_W, MENU_H)
        .resizable(false)
        .decorations(false)
        .transparent(true)
        .always_on_top(true)
        .skip_taskbar(true)
        .shadow(false)
        .visible(false)
        .build()
        .ok()?;
    let app_clone = app.clone();
    win.on_window_event(move |event| {
        if let WindowEvent::Focused(false) | WindowEvent::CloseRequested { .. } = event {
            if let Ok(mut g) = app_clone.state::<AppState>().0.lock() {
                g.menu_drag = None;
            }
        }
    });
    Some(win)
}

fn menu_frame(
    (wx, wy, ww, wh, dpr): (i32, i32, i32, i32, f64),
    cx: f64,
    cy: f64,
    dragged: Option<(i32, i32)>,
) -> (i32, i32, i32, i32) {
    let pad = ((8.0 * dpr).round() as i32).min((ww.min(wh) - 1).max(0) / 2);
    let mw = ((MENU_W * dpr).round() as i32).min((ww - 2 * pad).max(1));
    let mh = ((MENU_H * dpr).round() as i32).min((wh - 2 * pad).max(1));
    let (x, y) = dragged.unwrap_or_else(|| {
        let top = (cy - mh as f64 + 30.0 * dpr).round() as i32;
        let y = if top < wy + pad { (cy + 14.0 * dpr).round() as i32 } else { top };
        ((cx - mw as f64 * 0.5).round() as i32, y)
    });
    (x.max(wx + pad).min(wx + ww - mw - pad),
     y.max(wy + pad).min(wy + wh - mh - pad), mw, mh)
}

fn position_menu_near_cursor(app: &AppHandle, win: &WebviewWindow, dragged: Option<(i32, i32)>) {
    let cursor = win
        .cursor_position()
        .or_else(|_| {
            app.get_webview_window("pet")
                .map(|p| p.cursor_position())
                .unwrap_or(Ok(PhysicalPosition::new(600.0, 400.0)))
        })
        .unwrap_or(PhysicalPosition::new(600.0, 400.0));
    // A hidden menu can still belong to the previous monitor. Always measure
    // against the desktop where it is being opened, including its taskbar.
    let area = monitor_work_area_at(win, cursor.x, cursor.y);
    let (x, y, mw, mh) = menu_frame(area, cursor.x, cursor.y, dragged);
    // Move first. A DPI change on the destination display may resize the window.
    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(x, y)));
    let size = tauri::PhysicalSize::new(mw as u32, mh as u32);
    if win.inner_size().ok() != Some(size) {
        let _ = win.set_size(size);
    }
}

fn show_menu_near(app: &AppHandle) {
    if let Some(win) = ensure_menu_window(app) {
        position_menu_near_cursor(app, &win, None);
        let _ = win.set_always_on_top(true);
        let _ = win.show();
        let _ = win.set_focus();
        push_menu_state(app);
    }
}

fn toggle_menu_near(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("menu") {
        if win.is_visible().unwrap_or(false) {
            if let Ok(mut g) = app.state::<AppState>().0.lock() {
                g.menu_drag = None;
            }
            let _ = win.hide();
            return;
        }
    }
    show_menu_near(app);
}

fn open_typing_window(app: &AppHandle) {
    show_pet(app);
    if let Some(win) = app.get_webview_window("typing") {
        let _ = win.show();
        let _ = win.set_focus();
        return;
    }
    let _ = WebviewWindowBuilder::new(app, "typing", WebviewUrl::App("/src/renderer/typing.html".into()))
        .title("毛桃 · 中英文试打")
        .inner_size(380.0, 178.0)
        .resizable(false)
        .maximizable(false)
        .minimizable(false)
        .build();
}

fn toggle_input(app: &AppHandle) -> bool {
    if !input_hook::unavailable_reason().is_empty() {
        return false;
    }
    let standby = app.state::<AppState>().0.lock().unwrap().store.prefs.standby_mode;
    if standby {
        return false;
    }
    if input_hook::is_active() {
        stop_input(app, false);
        push_menu_state(app);
        return true;
    }
    {
        let st = app.state::<AppState>();
        let mut g = st.0.lock().unwrap();
        if g.confirming_input {
            return false;
        }
        g.confirming_input = true;
    }
    let app_clone = app.clone();
    app.dialog()
        .message("毛桃只用键鼠方向与类别播放动画，不读取或保存输入文字。隐藏宠物或退出时自动暂停。")
        .title("开启本次跨应用输入联动？")
        .kind(MessageDialogKind::Info)
        .buttons(MessageDialogButtons::OkCancelCustom("开启联动".into(), "暂停".into()))
        .show(move |confirmed| {
            if let Ok(mut g) = app_clone.state::<AppState>().0.lock() {
                g.confirming_input = false;
            }
            if confirmed {
                let visible = fishing::active(&app_clone) || app_clone
                    .get_webview_window("pet")
                    .and_then(|w| w.is_visible().ok())
                    .unwrap_or(false);
                if visible {
                    if input_hook::set_active(true).is_ok() {
                        if let Ok(mut guard) = app_clone.state::<AppState>().0.lock() {
                            guard.input_resume_requested = true;
                        }
                        let _ = app_clone.emit_to("pet", "pet:action", "input-on");
                    } else {
                        app_clone
                            .dialog()
                            .message("全局输入监听启动失败，请检查系统权限后重启应用。应用内互动仍可使用。")
                            .title("联动暂不可用")
                            .kind(MessageDialogKind::Warning)
                            .show(|_| {});
                    }
                }
            }
            push_menu_state(&app_clone);
        });
    false
}

fn run_command(
    app: &AppHandle,
    cmd_type: &str,
    key: Option<&str>,
    value: Option<Value>,
    color_id: Option<&str>,
    owner: Option<&str>,
) -> bool {
    match cmd_type {
        "set" => {
            if let (Some(k), Some(v)) = (key, value) {
                return apply_set(app, k, v);
            }
        }
        "dock" => {
            if let Some(side) = value.and_then(|v| v.as_str().map(String::from)) {
                {
                    let st = app.state::<AppState>();
                    let mut g = st.0.lock().unwrap();
                    g.store.set_value("dock", Value::String(side));
                    g.store.set_value("position", Value::Null);
                }
                place_pet(app, "dock");
                send_prefs(app);
                return true;
            }
        }
        "center" => {
            place_pet(app, "center");
            if let Some(win) = app.get_webview_window("pet") {
                if let (Ok(pos), Ok(size)) = (win.outer_position(), win.inner_size()) {
                    let st = app.state::<AppState>();
                    let mut g = st.0.lock().unwrap();
                    let origin = scene_origin_from_viewport(
                        Position { x: pos.x, y: pos.y },
                        size,
                        pet_viewport_for(&g.store.prefs),
                    );
                    g.store.set_value("position", serde_json::json!({ "x": origin.x, "y": origin.y }));
                }
            }
            show_pet(app);
            return true;
        }
        "reset" => {
            {
                let st = app.state::<AppState>();
                let mut g = st.0.lock().unwrap();
                g.store.set_value("position", Value::Null);
            }
            place_pet(app, "primary");
            show_pet(app);
            return true;
        }
        "toggle" => {
            toggle_pet(app);
            return true;
        }
        "toggleInput" => return toggle_input(app),
        "perform" => {
            if let Some(action) = value.and_then(|v| v.as_str().map(String::from)) {
                // Showing the keyboard pet would destroy the active scene and its round.
                if action == "spin" {
                    if let Some(label) = fishing::current(app) {
                        let _ = app.emit_to(label, "pet:action", action);
                        if let Some(menu) = app.get_webview_window("menu") {
                            let _ = menu.hide();
                        }
                        return true;
                    }
                }
                show_pet(app);
                let _ = app.emit_to("pet", "pet:action", action);
                return true;
            }
        }
        "edgePeekToggle" => {
            hunt::cancel(app, true);
            if fishing::active(app) {
                show_pet(app);
            }
            let currently_peeking = app.state::<AppState>().0.lock().ok()
                .map(|g| g.edge_peek.is_some())
                .unwrap_or(false);
            if currently_peeking {
                restore_edge_peek(app);
            } else if let Some(win) = app.get_webview_window("pet") {
                if let (Ok(pos), Ok(size)) = (win.outer_position(), win.inner_size()) {
                    let (wx, wy, ww, wh, _) = monitor_work_area_for_rect(&win, pos.x, pos.y, size.width, size.height);
                    let actual = Position { x: pos.x, y: pos.y };
                    let side = if (pos.x + size.width as i32 / 2) < (wx + ww / 2) { "left" } else { "right" };
                    let viewport = {
                        let st = app.state::<AppState>();
                        let guard = st.0.lock().unwrap();
                        pet_viewport_for(&guard.store.prefs)
                    };
                    if let Ok(mut g) = app.state::<AppState>().0.lock() {
                        g.edge_peek = Some(EdgePeek {
                            side: side.to_string(),
                            restore: actual.clone(),
                            work_area: (wx, wy, ww, wh),
                        });
                        g.last_cursor = None;
                    }
                    let visible = scaled_peek_visible_width(size.width, side, viewport);
                    let target_x = if side == "left" { wx - size.width as i32 + visible } else { wx + ww - visible };
                    let target_y = actual.y.clamp(wy, wy + (wh - size.height as i32).max(0));
                    let _ = app.emit_to("pet", "pet:edge-peek", side);
                    animate_pet_position(app.clone(), actual, Position { x: target_x, y: target_y }, side.to_string());
                }
            }
        }
        "focusStart" => {
            {
                let st = app.state::<AppState>();
                let mut g = st.0.lock().unwrap();
                if g.pomodoro.phase == "idle" {
                    g.pomodoro.phase = "focus".into();
                    g.pomodoro.remaining_sec = g.store.prefs.focus_minutes.max(1) * 60;
                }
                g.pomodoro.paused = false;
                if g.store.prefs.standby_mode {
                    g.store.set_value("standbyMode", Value::Bool(false));
                }
                let is_focus = g.pomodoro.phase == "focus";
                g.store.set_value("focusMode", Value::Bool(is_focus));
            }
            send_prefs(app);
            return true;
        }
        "focusPause" => {
            {
                let st = app.state::<AppState>();
                let mut g = st.0.lock().unwrap();
                if g.pomodoro.phase != "idle" {
                    g.pomodoro.paused = !g.pomodoro.paused;
                }
            }
            push_menu_state(app);
            return true;
        }
        "focusSkip" => {
            let trigger_yarn = {
                let st = app.state::<AppState>();
                let mut g = st.0.lock().unwrap();
                if g.pomodoro.phase == "idle" {
                    false
                } else if g.pomodoro.phase == "focus" {
                    g.pomodoro.rounds += 1;
                    g.pomodoro.phase = "break".into();
                    g.pomodoro.remaining_sec = g.store.prefs.break_minutes.max(1) * 60;
                    g.pomodoro.paused = false;
                    g.store.set_value("focusMode", Value::Bool(false));
                    true
                } else {
                    g.pomodoro.phase = "focus".into();
                    g.pomodoro.remaining_sec = g.store.prefs.focus_minutes.max(1) * 60;
                    g.pomodoro.paused = false;
                    g.store.set_value("focusMode", Value::Bool(true));
                    false
                }
            };
            if trigger_yarn {
                let _ = app.emit_to("pet", "pet:action", "yarn");
            }
            send_prefs(app);
            return true;
        }
        "focusReset" => {
            {
                let st = app.state::<AppState>();
                let mut g = st.0.lock().unwrap();
                g.pomodoro.phase = "idle".into();
                g.pomodoro.paused = false;
                g.pomodoro.remaining_sec = g.store.prefs.focus_minutes.max(1) * 60;
                if g.store.prefs.focus_mode {
                    g.store.set_value("focusMode", Value::Bool(false));
                }
            }
            send_prefs(app);
            return true;
        }
        "wardrobePreview" => {
            let mut changed = false;
            {
                let st = app.state::<AppState>();
                let mut g = st.0.lock().unwrap();
                match value {
                    None | Some(Value::Null) => {
                        if g.wardrobe_trial.is_some() {
                            g.wardrobe_trial = None;
                            changed = true;
                        }
                    }
                    Some(Value::String(ref s)) if s == "cancel" => {
                        if g.wardrobe_trial.is_some() {
                            g.wardrobe_trial = None;
                            changed = true;
                        }
                    }
                    Some(Value::String(ref s)) => {
                        if wardrobe_price(s).is_some() && closets::item_fits(&g.store.prefs.coat,s) {
                            g.wardrobe_trial = Some(WardrobeTrial {
                                item_key: s.clone(),
                                color_id: "auto".into(),
                            });
                            changed = true;
                        }
                    }
                    Some(Value::Object(ref map)) => {
                        if let Some(item_key) = map.get("itemKey").and_then(|v| v.as_str()) {
                            if wardrobe_price(item_key).is_some() && closets::item_fits(&g.store.prefs.coat,item_key) {
                                let color_id = map
                                    .get("colorId")
                                    .and_then(|v| v.as_str())
                                    .unwrap_or("auto")
                                    .to_string();
                                g.wardrobe_trial = Some(WardrobeTrial {
                                    item_key: item_key.to_string(),
                                    color_id,
                                });
                                changed = true;
                            }
                        }
                    }
                    _ => {}
                }
            }
            if changed {
                send_prefs(app);
                return true;
            }
        }
        "wardrobeSelect" => {
            let item_key = value.as_ref().and_then(|v| v.as_str()).or(key);
            if let Some(item_key) = item_key {
                let ok = {
                    let st = app.state::<AppState>();
                    let mut g = st.0.lock().unwrap();
                    if owner.is_none_or(|id|g.store.guard_owner(id).is_err()) {return false;}
                    let unlocked = if item_key == CHROMATIC_KEYBOARD {
                        g.store.equip_chromatic_keyboard(value.as_ref())
                    } else {
                        g.store.unlock_or_equip(item_key)
                    };
                    if unlocked {
                        g.wardrobe_trial = None;
                        if let Some((slot, _)) = item_key.split_once(':') {
                            g.outfit_selected(slot);
                            if let Some(cid) = color_id {
                                match slot {
                                    "head" => {
                                        g.store
                                            .set_value("accessoryColor", Value::String(cid.into()));
                                    }
                                    "neck" => {
                                        g.store.set_value("neckColor", Value::String(cid.into()));
                                    }
                                    _ => {}
                                }
                            }
                        }
                    }
                    unlocked
                };
                if ok {
                    send_prefs(app);
                    return true;
                }
            }
        }
        "fishingAdjustFish" => {
            if let Some(delta) = value.as_ref().and_then(|v| v.as_i64()) {
                let st = app.state::<AppState>();
                let mut g = st.0.lock().unwrap();
                if delta > 0 {
                    g.store.earn_fish(delta.min(100_000) as u64);
                } else if delta < 0 {
                    let cost = delta.unsigned_abs().min(100_000);
                    if g.store.wardrobe.fish >= cost {
                        g.store.wardrobe.fish -= cost;
                        g.store.flush();
                    }
                }
                // Let menu_command publish the updated wallet after releasing the lock.
                return false;
            }
        }
        "typing" => open_typing_window(app),
        "quit" => {
            if let Some(win) = app.get_webview_window("snowball") { let _ = win.destroy(); }
            if let Some(snow) = app.get_webview_window("snow") {
                let _ = snow.destroy();
            }
            cursor_skin::restore_windows_cursors();
            if let Ok(g) = app.state::<AppState>().0.lock() {
                g.store.flush();
            }
            app.exit(0);
            return true;
        }
        _ => {}
    }
    false
}

static PET_INITIAL_SHOWN: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

fn show_pet_initial(app: &AppHandle) {
    if PET_INITIAL_SHOWN.swap(true, std::sync::atomic::Ordering::SeqCst) {
        return;
    }
    if let Some(menu_win) = app.get_webview_window("menu") {
        let _ = menu_win.hide();
    }
    if let Some(pet_win) = app.get_webview_window("pet") {
        let top = app.state::<AppState>().0.lock().map(|g| g.store.prefs.top).unwrap_or(true);
        let _ = pet_win.set_ignore_cursor_events(true);
        let _ = pet_win.set_visible_on_all_workspaces(true);
        let _ = pet_win.show();
        let _ = pet_win.set_always_on_top(top);
    }
}

#[tauri::command]
fn pet_ready(app: AppHandle) {
    show_pet_initial(&app);
}

#[tauri::command]
fn pet_get_preferences(app: AppHandle) -> PetPreferences {
    let st = app.state::<AppState>();
    let g = st.0.lock().unwrap();
    g.pet_preferences()
}

// Return the pet rectangle in CSS pixels relative to the display overlay.
// This command is async because creating a WebView2 window in a synchronous
// command can deadlock the Windows event loop.
#[tauri::command]
async fn pet_snow_screen(app: AppHandle, window: WebviewWindow, enabled: bool) -> Result<Option<Value>, String> {
    if window.label() != "pet" { return Err("Unexpected window".into()); }
    let existing = app.get_webview_window("snow");
    if !enabled {
        if let Some(win) = app.get_webview_window("snowball") { let _ = win.destroy(); }
        if let Some(snow) = existing { snow.destroy().map_err(|e| e.to_string())?; }
        return Ok(None);
    }
    if !window.is_visible().unwrap_or(false) || window.is_minimized().unwrap_or(false) {
        if let Some(win) = app.get_webview_window("snowball") { let _ = win.hide(); }
        if let Some(snow) = existing { let _ = snow.hide(); }
        return Ok(None);
    }
    let Some(monitor) = window.current_monitor().map_err(|e| e.to_string())? else {
        return Ok(None);
    };
    let origin = *monitor.position();
    let size = *monitor.size();
    let snow = match existing {
        Some(win) => win,
        None => WebviewWindowBuilder::new(&app, "snow", WebviewUrl::App("/src/renderer/snow.html".into()))
            .title("毛桃 · 飘雪").transparent(true).decorations(false)
            .visible(false).focused(false).focusable(false).shadow(false)
            .skip_taskbar(true).always_on_top(true).resizable(false)
            .build().map_err(|e| e.to_string())?,
    };
    if snow.outer_position().ok() != Some(origin) {
        snow.set_position(TauriPos::Physical(origin)).map_err(|e| e.to_string())?;
    }
    if snow.inner_size().ok() != Some(size) {
        snow.set_size(TauriSize::Physical(size)).map_err(|e| e.to_string())?;
    }
    if !snow.is_visible().unwrap_or(false) {
        snow.set_ignore_cursor_events(true).map_err(|e| e.to_string())?;
        if window.is_visible().unwrap_or(false) {
            snow.show().map_err(|e| e.to_string())?;
        }
    }
    let pos = window.inner_position().map_err(|e| e.to_string())?;
    let pet = window.inner_size().map_err(|e| e.to_string())?;
    let dpr = monitor.scale_factor();
    let work = monitor.work_area();
    let floor = (work.position.y - origin.y) as f64 + work.size.height as f64;
    Ok(Some(serde_json::json!({
        "bounds": [(pos.x - origin.x) as f64 / dpr, (pos.y - origin.y) as f64 / dpr,
                   pet.width as f64 / dpr, pet.height as f64 / dpr],
        "origin": [origin.x, origin.y], "scale": dpr,
        "area": [size.width as f64 / dpr, size.height as f64 / dpr],
        "floor": floor.min(size.height as f64) / dpr
    })))
}

#[tauri::command]
fn pet_set_mask(app: AppHandle, mask: Vec<u8>) {
    if mask.len() != MASK_W * MASK_H {
        return;
    }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.mask = Some(mask);
    }
}

#[tauri::command]
fn pet_drag_start(app: AppHandle, point: PointArg) {
    if !point.x.is_finite() || !point.y.is_finite() || point.x < 0.0 || point.x > PET_W || point.y < 0.0 || point.y > PET_H {
        return;
    }
    let Some(win) = app.get_webview_window("pet") else {
        return;
    };
    let viewport = {
        let st = app.state::<AppState>();
        let Ok(g) = st.0.lock() else { return };
        pet_viewport_for(&g.store.prefs)
    };
    if point.x < viewport.0 || point.x > viewport.0 + viewport.2
        || point.y < viewport.1 || point.y > viewport.1 + viewport.3 {
        return;
    }
    if !win.is_visible().unwrap_or(false) {
        return;
    }
    let Ok(pos) = win.outer_position() else { return };
    let Ok(size) = win.inner_size() else { return };
    let cursor_x = pos.x as f64 + (point.x - viewport.0) * size.width as f64 / viewport.2;
    let cursor_y = pos.y as f64 + (point.y - viewport.1) * size.height as f64 / viewport.3;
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
fn pet_drag_start_from_edge_peek(app: AppHandle) {
    let peek = {
        let st = app.state::<AppState>();
        st.0.lock().ok().and_then(|mut g| g.edge_peek.take())
    };
    let Some(peek) = peek else { return; };
    let Some(win) = app.get_webview_window("pet") else { return; };
    if !win.is_visible().unwrap_or(false) { return; }
    let (Ok(cursor), Ok(size)) = (win.cursor_position(), win.inner_size()) else { return; };
    let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(peek.restore.x, peek.restore.y)));
    let _ = win.set_ignore_cursor_events(false);
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.ignored = false;
        g.edge_peek_press_held = false;
        g.last_cursor = None;
        g.drag = Some(PetDrag {
            cursor_x: cursor.x,
            cursor_y: cursor.y,
            win_x: peek.restore.x,
            win_y: peek.restore.y,
            win_w: size.width,
            win_h: size.height,
            from_edge_peek: true,
        });
    }
    let _ = app.emit_to("pet", "pet:edge-peek", Value::Null);
}

#[tauri::command]
fn pet_hold(app: AppHandle, window: WebviewWindow, held: bool) {
    if window.label() != "pet" { return; }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.pointer_capture = held.then(Instant::now);
    }
}

#[tauri::command]
fn pet_edge_peek_press(app: AppHandle, held: bool) {
    let Some(win) = app.get_webview_window("pet") else { return; };
    let needs_unignore = {
        let st = app.state::<AppState>();
        let Ok(mut g) = st.0.lock() else { return; };
        if g.edge_peek.is_none() { return; }
        g.edge_peek_press_held = held;
        if !held { g.last_cursor = None; }
        let needs_unignore = held && g.ignored;
        if needs_unignore { g.ignored = false; }
        needs_unignore
    };
    if needs_unignore {
        let _ = win.set_ignore_cursor_events(false);
    }
}

#[tauri::command]
fn pet_drag_end(app: AppHandle, span: Option<[f64; 2]>) {
    let drag = {
        let st = app.state::<AppState>();
        let mut g = st.0.lock().unwrap();
        g.drag.take()
    };
    let Some(drag) = drag else { return; };
    let Some(win) = app.get_webview_window("pet") else { return; };
    let (Ok(pos), Ok(size)) = (win.outer_position(), win.inner_size()) else { return; };
    if drag.from_edge_peek {
        let cursor = win.cursor_position().ok();
        if cursor.map_or(true, |point| (point.x - drag.cursor_x).hypot(point.y - drag.cursor_y) < 20.0) {
            if let Ok(mut g) = app.state::<AppState>().0.lock() {
                let origin = scene_origin_from_viewport(
                    Position { x: pos.x, y: pos.y },
                    size,
                    pet_viewport_for(&g.store.prefs),
                );
                g.store.set_value("position", serde_json::json!({ "x": origin.x, "y": origin.y }));
            }
            return;
        }
    }
    let (viewport, auto_edge_snap) = {
        let st = app.state::<AppState>();
        let guard = st.0.lock().unwrap();
        (
            pet_viewport_for(&guard.store.prefs),
            guard.store.prefs.auto_edge_snap,
        )
    };
    let actual = Position { x: pos.x, y: pos.y };
    let restore = scene_origin_from_viewport(actual.clone(), size, viewport);
    if !auto_edge_snap {
        if let Ok(mut guard) = app.state::<AppState>().0.lock() {
            guard.store.set_value("position", serde_json::json!({ "x": restore.x, "y": restore.y }));
        }
        return;
    }
    let (wx, wy, ww, wh, dpr) = monitor_work_area_for_rect(&win, pos.x, pos.y, size.width, size.height);
    let threshold = (26.0 * dpr).round() as i32;
    // Use the projected head, excluding transparent margins and the keyboard.
    let [left, right] = span.filter(|[l, r]| *l >= 0.0 && *r <= 1.0 && l < r)
        .unwrap_or([0.0, 1.0]);
    let left_gap = pos.x + (left * size.width as f64).round() as i32 - wx;
    let right_gap = wx + ww - pos.x - (right * size.width as f64).round() as i32;
    let side = match (left_gap <= threshold, right_gap <= threshold) {
        (true, true) => Some(if left_gap <= right_gap { "left" } else { "right" }),
        (true, false) => Some("left"),
        (false, true) => Some("right"),
        (false, false) => None,
    };
    {
        let st = app.state::<AppState>();
        if let Ok(mut g) = st.0.lock() {
            g.store.set_value("position", serde_json::json!({ "x": restore.x, "y": restore.y }));
            if let Some(side) = side {
                g.edge_peek = Some(EdgePeek {
                    side: side.to_string(),
                    restore: actual.clone(),
                    work_area: (wx, wy, ww, wh),
                });
                g.last_cursor = None;
            }
        };
    }
    if let Some(side) = side {
        let visible = scaled_peek_visible_width(size.width, side, viewport);
        let target_x = if side == "left" { wx - size.width as i32 + visible } else { wx + ww - visible };
        let target_y = actual.y.clamp(wy, wy + (wh - size.height as i32).max(0));
        let target = Position { x: target_x, y: target_y };
        let _ = app.emit_to("pet", "pet:edge-peek", side);
        animate_pet_position(app, actual, target, side.to_string());
    }
}

fn animate_pet_position(app: AppHandle, from: Position, to: Position, side: String) {
    std::thread::spawn(move || {
        const STEPS: i32 = 15;
        for step in 1..=STEPS {
            std::thread::sleep(Duration::from_millis(16));
            let still_peeking = app.state::<AppState>().0.lock().ok()
                .and_then(|g| g.edge_peek.as_ref().map(|peek| peek.side == side))
                .unwrap_or(false);
            if !still_peeking { return; }
            let t = step as f64 / STEPS as f64;
            let eased = t * t * (3.0 - 2.0 * t);
            let x = (from.x as f64 + (to.x - from.x) as f64 * eased).round() as i32;
            let y = (from.y as f64 + (to.y - from.y) as f64 * eased).round() as i32;
            if let Some(win) = app.get_webview_window("pet") {
                let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(x, y)));
            }
        }
    });
}

fn restore_edge_peek(app: &AppHandle) {
    let peek = {
        let st = app.state::<AppState>();
        st.0.lock().ok().and_then(|mut g| g.edge_peek.take())
    };
    let Some(peek) = peek else { return; };
    if let Some(win) = app.get_webview_window("pet") {
        let _ = win.set_position(TauriPos::Physical(PhysicalPosition::new(peek.restore.x, peek.restore.y)));
        let _ = win.set_ignore_cursor_events(false);
    }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.ignored = false;
        g.edge_peek_press_held = false;
        g.last_cursor = None;
    }
    let _ = app.emit_to("pet", "pet:edge-peek", Value::Null);
}

#[tauri::command]
fn pet_exit_edge_peek(app: AppHandle) {
    restore_edge_peek(&app);
}

#[tauri::command]
async fn pet_open_menu(app: AppHandle) {
    toggle_menu_near(&app);
}

#[tauri::command]
fn pet_count(app: AppHandle, kind: String) {
    let fish_changed = if let Ok(mut g) = app.state::<AppState>().0.lock() {
        let before = g.store.wardrobe.fish;
        g.store.count(&kind);
        g.store.wardrobe.fish != before
    } else {
        false
    };
    if fish_changed
        && app
            .get_webview_window("menu")
            .and_then(|w| w.is_visible().ok())
            .unwrap_or(false)
    {
        push_menu_state(&app);
    }
}

#[tauri::command]
fn pet_finish_focus(app: AppHandle) {
    let changed = {
        let st = app.state::<AppState>();
        let mut g = st.0.lock().unwrap();
        if g.store.prefs.focus_mode {
            g.store.set_value("focusMode", Value::Bool(false));
            true
        } else {
            false
        }
    };
    if changed {
        send_prefs(&app);
    }
}

#[tauri::command]
fn try_key(app: AppHandle, input: TryKeyArg) {
    if input.code.len() > 32 || input.key.len() > 12 {
        return;
    }
    let (standby, fish_changed) = {
        let st = app.state::<AppState>();
        let mut g = st.0.lock().unwrap();
        if g.store.prefs.standby_mode {
            (true, false)
        } else {
            let before = g.store.wardrobe.fish;
            g.store.count("keys");
            (false, g.store.wardrobe.fish != before)
        }
    };
    if !standby {
        let _ = app.emit_to(
            "pet",
            "pet:input",
            LocalInputPayload {
                kind: "local",
                code: input.code,
                key: input.key,
            },
        );
        if fish_changed
            && app
                .get_webview_window("menu")
                .and_then(|w| w.is_visible().ok())
                .unwrap_or(false)
        {
            push_menu_state(&app);
        }
    }
}

#[tauri::command]
fn menu_get_state(app: AppHandle, window: WebviewWindow) -> MenuStateSnapshot {
    let mut state = build_menu_state(&app);
    if matches!(window.label(), "fishing" | "wok" | "coffee" | "piano" | "ride" | "bubbles") && state.wardrobe_trial.is_some() {
        state.prefs = resolve_wardrobe_preview(&state.prefs, state.wardrobe_trial.as_ref());
    }
    state
}

#[tauri::command]
async fn open_review_window(app: AppHandle, window: WebviewWindow) -> Result<(), String> {
    if !matches!(window.label(), "menu" | "wardrobe") { return Err("请从桌宠菜单打开复盘".into()); }
    let win = if let Some(win) = app.get_webview_window("review") { win } else {
        let mut size = (962.0_f64, 700.0_f64);
        if let Ok(Some(screen)) = window.current_monitor() {
            let work = screen.work_area().size;
            size.0 = size.0.min((work.width as f64 / screen.scale_factor() - 30.).max(320.));
            size.1 = size.1.min((work.height as f64 / screen.scale_factor() - 68.).max(350.));
        }
        WebviewWindowBuilder::new(&app, "review", WebviewUrl::App("/src/renderer/receipt/index.html".into()))
            .title("毛桃 · 陪伴手账")
            .inner_size(size.0, size.1)
            .min_inner_size(320.0, 350.0)
            .resizable(true).decorations(true).center()
            .build().map_err(|e|e.to_string())?
    };
    let _ = win.unminimize();
    win.show().map_err(|e| e.to_string())?;
    let _ = window.hide();
    let _ = win.set_focus();
    Ok(())
}

#[tauri::command]
fn review_history(app: AppHandle, window: WebviewWindow, owner: String) -> Result<Vec<review::Day>, String> {
    if window.label() != "review" {return Err("请从陪伴手账查看".into());}
    let st = app.state::<AppState>();
    let mut g = st.0.lock().unwrap();
    g.store.guard_owner(&owner)?;
    g.store.rollover();
    Ok(g.store.journal.entries.values().cloned().collect())
}

#[tauri::command]
fn account_resources(app: AppHandle, window: WebviewWindow, op: String, owner: String, data: Value) -> Result<Value,String>{
    if window.label()!="menu" {return Err("请从账号菜单同步".into())}
    let output={
        let state=app.state::<AppState>();
        let mut g=state.0.lock().map_err(|_|"本机存档忙")?;
        let output=g.store.resources(&op,&owner,data)?;
        if output["changed"]==true {
            g.wardrobe_trial=None;
            g.outfit_selected("head");
            g.outfit_selected("neck");
        }
        output
    };
    if output["changed"]==true {send_prefs(&app);}
    Ok(output)
}

#[tauri::command]
fn wardrobe_look(app: AppHandle, window: WebviewWindow, action: String, id: String, name: String, expected: u64, owner: String) -> Result<MenuStateSnapshot,String> {
    if window.label()!="wardrobe" { return Err("请从衣柜操作".into()); }
    {
        let state=app.state::<AppState>();
        let mut g=state.0.lock().unwrap();
        g.store.guard_owner(&owner)?;
        g.store.look_action(&action, &id, &name, expected)?;
        if matches!(action.as_str(),"wear"|"collect"){
            g.wardrobe_trial=None;
            g.outfit_selected("head");
            g.outfit_selected("neck");
        }
    }
    send_prefs(&app);
    Ok(build_menu_state(&app))
}

#[tauri::command]
fn review_outfit(app: AppHandle, window: WebviewWindow, tier: String, wear: bool, owner: String) -> Result<MenuStateSnapshot, String> {
    if window.label() != "review" {return Err("请从陪伴手账领取".into());}
    {
        let st = app.state::<AppState>();
        let mut g = st.0.lock().unwrap();
        g.store.guard_owner(&owner)?;
        g.store.rank_outfit(&tier, wear)?;
        if wear {
            g.wardrobe_trial = None;
            g.outfit_selected("head");
            g.outfit_selected("neck");
        }
    }
    send_prefs(&app);
    Ok(build_menu_state(&app))
}

#[tauri::command]
fn menu_check_in(app: AppHandle, window: WebviewWindow, date: String, level: u8, owner: String) -> Result<MenuStateSnapshot, String> {
    if !matches!(window.label(), "menu" | "review") {
        return Err("仅限今日复盘".into());
    }
    let paid = {
        let st = app.state::<AppState>();
        let mut g = st.0.lock().unwrap();
        g.store.guard_owner(&owner)?;
        g.store.check_in(&date, level)?
    };
    if paid {
        push_menu_state(&app);
    }
    Ok(build_menu_state(&app))
}

#[tauri::command]
fn menu_set_update_notice(app: AppHandle, state: UpdateNoticeState) {
    if let Ok(mut guard) = app.state::<AppState>().0.lock() {
        guard.store.set_update_notice(state);
    }
    push_menu_state(&app);
}

fn is_safe_https_url(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else {
        return false;
    };
    if rest.is_empty() || url.bytes().any(|byte| byte.is_ascii_whitespace() || byte.is_ascii_control()) {
        return false;
    }
    let authority = rest.split(|ch| ch == '/' || ch == '?' || ch == '#').next().unwrap_or_default();
    !authority.is_empty() && !authority.contains('@') && !authority.contains('\\')
}

// The side-by-side tester serves a bundled copy of the same website.
// The normal desktop package only navigates to this fixed HTTPS address.
#[tauri::command]
async fn open_skill_plaza(app: AppHandle, window: WebviewWindow) -> Result<(), String> {
    if window.label() != "menu" {
        return Err("请从技能栏打开技能广场".into());
    }
    if !cfg!(feature="local-preview") && app.config().identifier != "studio.maotao.desktop.pet.preview" {
        return open_external_url("https://maotao-desk.top/skills.html".into());
    }
    let site = match app.get_webview_window("skill-plaza") {
        Some(w) => w,
        None => WebviewWindowBuilder::new(
            &app,
            "skill-plaza",
            WebviewUrl::App("/skill-preview/skills.html".into()),
        )
        .title("毛桃 · 技能广场（本机体验）")
        .inner_size(1080.0, 760.0)
        .min_inner_size(360.0, 460.0)
        .center()
        .build()
        .map_err(|e| e.to_string())?,
    };
    window.hide().ok();
    site.unminimize().ok();
    site.show().map_err(|e| e.to_string())?;
    site.set_focus().map_err(|e| e.to_string())
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
    if cfg!(feature="local-preview") {return Err("本机体验版不打开外部链接".into())}
    if !is_safe_https_url(&url) {
        return Err("只允许打开 HTTPS 网页".into());
    }
    #[cfg(target_os = "windows")]
    let result = Command::new("rundll32.exe")
        .args(["url.dll,FileProtocolHandler", url.as_str()])
        .spawn();
    #[cfg(target_os = "macos")]
    let result = Command::new("open").arg(&url).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let result = Command::new("xdg-open").arg(&url).spawn();

    result.map(|_| ()).map_err(|_| "无法启动系统默认浏览器".into())
}

#[tauri::command]
async fn menu_command(app: AppHandle, cmd: MenuCommand, owner: Option<String>) {
    if !run_command(
        &app,
        &cmd.cmd_type,
        cmd.key.as_deref(),
        cmd.value,
        cmd.color_id.as_deref(),
        owner.as_deref(),
    ) {
        push_menu_state(&app);
    }
}

#[tauri::command]
fn menu_set_autostart(app: AppHandle, enabled: bool) -> Result<(), String> {
    set_launch_at_startup(&app, enabled)
}

#[tauri::command]
fn menu_drag_start(app: AppHandle) {
    let Some(win) = app.get_webview_window("menu") else {
        return;
    };
    let (Ok(cursor), Ok(pos)) = (win.cursor_position(), win.outer_position()) else {
        return;
    };
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.menu_drag = Some(MenuDrag {
            dx: pos.x as f64 - cursor.x,
            dy: pos.y as f64 - cursor.y,
        });
    }
}

#[tauri::command]
fn menu_drag_end(app: AppHandle) {
    let drag = app.state::<AppState>().0.lock().ok().and_then(|mut g| g.menu_drag.take());
    if drag.is_none() { return; }
    let Some(win) = app.get_webview_window("menu") else { return };
    if let Ok(pos) = win.outer_position() {
        position_menu_near_cursor(&app, &win, Some((pos.x, pos.y)));
    }
}

#[tauri::command]
fn menu_close(app: AppHandle) {
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        g.menu_drag = None;
    }
    if let Some(win) = app.get_webview_window("menu") {
        let _ = win.hide();
    }
}

#[tauri::command]
async fn open_console_window(app: AppHandle, tab: Option<String>) {
    if let Some(menu) = app.get_webview_window("menu") {
        let _ = menu.hide();
    }
    if let Some(win) = app.get_webview_window("console") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
        if let Some(t) = tab {
            let _ = app.emit_to("console", "console:tab", t);
        }
        push_menu_state(&app);
        return;
    }
    let url = match tab.as_deref() {
        Some(t) if !t.is_empty() => format!("/src/renderer/console.html?tab={t}"),
        _ => "/src/renderer/console.html".to_string(),
    };
    if let Ok(win) = WebviewWindowBuilder::new(&app, "console", WebviewUrl::App(url.into()))
        .title("毛桃 · 桌面控制台")
        .inner_size(680.0, 660.0)
        .min_inner_size(600.0, 560.0)
        .resizable(true)
        .decorations(true)
        .center()
        .build()
    {
        let _ = win.set_focus();
        push_menu_state(&app);
    }
}

#[tauri::command]
async fn open_wardrobe_window(app: AppHandle, target: Option<String>) {
    let target = target.filter(|key| matches!(key.as_str(), "sets" | "presets" | "mug" | "desk" | "rod" | CHROMATIC_KEYBOARD)
        || key.strip_prefix("sets:").is_some_and(|id|looks::collections().iter().any(|x|x.id==id))
        || (key.starts_with("desk:") || key.starts_with("rod:") || key.starts_with("mug:")) && wardrobe_price(key).is_some());
    // Return to the desktop before trying the keyboard. The transparent
    // island has no taskbar button to restore it from a minimized state.
    if target.as_deref() == Some(CHROMATIC_KEYBOARD) {
        if fishing::active(&app) {
            show_pet(&app);
        }
    }
    if let Some(menu) = app.get_webview_window("menu") {
        let _ = menu.hide();
    }
    if let Some(win) = app.get_webview_window("wardrobe") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
        if let Some(target) = target {
            let _ = app.emit_to("wardrobe", "wardrobe:target", target);
        }
        push_menu_state(&app);
        return;
    }
    let mut url = "/src/renderer/wardrobe.html".to_string();
    if let Some(target) = target {
        url.push_str("?target=");
        url.push_str(&target);
    }
    if let Ok(win) = WebviewWindowBuilder::new(
        &app,
        "wardrobe",
        WebviewUrl::App(url.into()),
    )
    .title("毛桃 · 小鱼干衣柜")
    .inner_size(900.0, 640.0)
    .min_inner_size(760.0, 540.0)
    .resizable(true)
    .decorations(true)
    .center()
    .build()
    {
        let _ = win.set_focus();
        push_menu_state(&app);
    }
}

#[tauri::command]
async fn open_notes_window(app: AppHandle) {
    if let Some(menu) = app.get_webview_window("menu") {
        let _ = menu.hide();
    }
    if let Some(win) = app.get_webview_window("notes") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
        let _ = win.emit("maotao:notes-focus", ());
        push_menu_state(&app);
        return;
    }
    if let Ok(win) = WebviewWindowBuilder::new(
        &app,
        "notes",
        WebviewUrl::App("/src/renderer/notes.html".into()),
    )
    .title("毛桃便签")
    .inner_size(340.0, 440.0)
    .min_inner_size(300.0, 360.0)
    .resizable(true)
    .decorations(true)
    .always_on_top(true)
    .center()
    .build()
    {
        let _ = win.set_focus();
        push_menu_state(&app);
    }
}

#[tauri::command]
async fn studio_preview_open(app: AppHandle, payload: Value) -> Result<(), String> {
    if let Ok(mut state) = app.state::<AppState>().0.lock() {
        state.studio_preview_payload = payload.clone();
    }

    let win = if let Some(win) = app.get_webview_window("studio-preview") {
        win
    } else {
        WebviewWindowBuilder::new(
            &app,
            "studio-preview",
            WebviewUrl::App("/src/renderer/studio-preview.html".into()),
        )
        .title("毛桃捏猫 · 3D 独立观察窗")
        .inner_size(430.0, 520.0)
        .min_inner_size(340.0, 390.0)
        .resizable(true)
        .decorations(true)
        .always_on_top(true)
        .center()
        .build()
        .map_err(|err| err.to_string())?
    };

    let _ = win.unminimize();
    let _ = win.show();
    let _ = win.set_focus();
    let hidden = app
        .state::<AppState>()
        .0
        .lock()
        .map(|state| state.studio_preview_hide_fur)
        .unwrap_or(false);
    let _ = app.emit_to("studio-preview", "studio-preview:update", payload);
    let _ = app.emit_to("studio-preview", "studio-preview:hide-fur", hidden);
    let _ = app.emit_to("studio-preview", "studio-preview:visible", true);
    Ok(())
}

#[tauri::command]
async fn studio_preview_close(app: AppHandle) {
    if let Some(win) = app.get_webview_window("studio-preview") {
        if win.hide().is_ok() {
            let _ = app.emit_to("studio-preview", "studio-preview:visible", false);
        }
    }
}

#[tauri::command]
async fn studio_preview_get_state(app: AppHandle) -> Value {
    let visible = app.get_webview_window("studio-preview")
        .and_then(|win| win.is_visible().ok())
        .unwrap_or(false);
    app.state::<AppState>()
        .0
        .lock()
        .map(|state| {
            serde_json::json!({
                "payload": state.studio_preview_payload.clone(),
                "hideFur": state.studio_preview_hide_fur,
                "visible": visible,
            })
        })
        .unwrap_or(Value::Null)
}

#[tauri::command]
async fn studio_preview_update(app: AppHandle, payload: Value) {
    if let Ok(mut state) = app.state::<AppState>().0.lock() {
        state.studio_preview_payload = payload.clone();
    }
    if app.get_webview_window("studio-preview").is_some() {
        let _ = app.emit_to("studio-preview", "studio-preview:update", payload);
    }
}

#[tauri::command]
async fn studio_preview_paint(app: AppHandle, slot: String, data_url: String) {
    if !matches!(slot.as_str(), "head" | "body" | "tail" | "armL" | "armR")
        || (!data_url.is_empty()
            && (!data_url.starts_with("data:image/png;base64,") || data_url.len() > 2_400_000))
    {
        return;
    }

    if let Ok(mut state) = app.state::<AppState>().0.lock() {
        let payload = &mut state.studio_preview_payload;
        if let Some(custom) = payload.get_mut("customCat").and_then(Value::as_object_mut) {
            let layers = custom
                .entry("paintLayers")
                .or_insert_with(|| Value::Object(Default::default()));
            if !layers.is_object() {
                *layers = Value::Object(Default::default());
            }
            if let Some(layers) = layers.as_object_mut() {
                layers.insert(slot.clone(), Value::String(data_url.clone()));
            }
        }
    }

    if app.get_webview_window("studio-preview").is_some() {
        let _ = app.emit_to(
            "studio-preview",
            "studio-preview:paint",
            serde_json::json!({ "slot": slot, "dataUrl": data_url }),
        );
    }
}

#[tauri::command]
async fn studio_preview_hide_fur(app: AppHandle, hidden: bool) {
    if let Ok(mut state) = app.state::<AppState>().0.lock() {
        state.studio_preview_hide_fur = hidden;
    }
    if app.get_webview_window("studio-preview").is_some() {
        let _ = app.emit_to("studio-preview", "studio-preview:hide-fur", hidden);
        let _ = app.emit_to("console", "studio-preview:hide-fur", hidden);
    }
}

#[tauri::command]
fn cursor_apply_pack(app:AppHandle,pack: std::collections::HashMap<u32, Vec<u8>>) -> Result<usize, String> {
    // An isolated test window must not claim a system change it skipped.
    let result=if cursor_skin::status()=="isolated" {
        Ok(0)
    } else {
        cursor_skin::apply_windows_cursors(&pack)
    };
    cursor_skin::record_result(&result,pack.len()==1 && pack.contains_key(&32512));
    let _=app.emit_to("console","cursor:status",cursor_skin::status());
    result
}

#[tauri::command]
fn cursor_restore(app:AppHandle) {
    cursor_skin::restore_windows_cursors();
    let _=app.emit_to("console","cursor:status",cursor_skin::status());
}

#[tauri::command]
fn settings_undo(app: AppHandle) -> bool {
    let changed = app
        .state::<AppState>()
        .0
        .lock()
        .map(|mut g| g.store.undo_prefs())
        .unwrap_or(false);
    if changed {
        send_prefs(&app);
        push_menu_state(&app);
    }
    changed
}

#[tauri::command]
fn settings_reset_key(app: AppHandle, key: String) -> bool {
    let changed = app
        .state::<AppState>()
        .0
        .lock()
        .map(|mut g| g.store.reset_key(&key))
        .unwrap_or(false);
    if changed {
        send_prefs(&app);
        push_menu_state(&app);
    }
    changed
}

#[tauri::command]
fn settings_reset_all(app: AppHandle) -> bool {
    let changed = app
        .state::<AppState>()
        .0
        .lock()
        .map(|mut g| g.store.reset_all_prefs())
        .unwrap_or(false);
    if changed {
        send_prefs(&app);
        push_menu_state(&app);
    }
    changed
}

#[tauri::command]
fn settings_export_backup(app: AppHandle) -> Result<String, String> {
    let st = app.state::<AppState>();
    let g = st.0.lock().map_err(|_| "设置状态锁定失败".to_string())?;
    g.store.export_backup_json()
}

#[tauri::command]
fn settings_import_backup(app: AppHandle, raw: String) -> Result<(), String> {
    {
        let st = app.state::<AppState>();
        let mut g = st.0.lock().map_err(|_| "设置状态锁定失败".to_string())?;
        g.store.import_backup_json(&raw)?;
    }
    send_prefs(&app);
    push_menu_state(&app);
    Ok(())
}

#[tauri::command]
fn system_is_elevated() -> bool {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        std::process::Command::new("net")
            .arg("session")
            .creation_flags(0x08000000)
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false)
    }
    #[cfg(not(target_os = "windows"))]
    {
        false
    }
}

#[tauri::command]
fn system_relaunch_as_admin(app: AppHandle) -> Result<(), String> {
    if cfg!(feature="local-preview") { return Err("本机体验版不会提权运行".into()); }
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        let exe = std::env::current_exe().map_err(|e| format!("获取程序路径失败: {e}"))?;
        let escaped = exe.to_string_lossy().replace('\'', "''");
        let status = std::process::Command::new("powershell")
            .args([
                "-NoProfile",
                "-Command",
                &format!("Start-Process -FilePath '{}' -Verb RunAs", escaped),
            ])
            .creation_flags(0x08000000)
            .status()
            .map_err(|e| format!("提权启动失败: {e}"))?;
        if status.success() {
            app.exit(0);
            Ok(())
        } else {
            Err("用户取消或拒绝了管理员提权请求".into())
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = app;
        Err("当前操作系统不支持 Windows UAC 提权重启".into())
    }
}

fn handle_tray_menu_click(app: &AppHandle, id: &str) {
    if let Some(rest) = id.strip_prefix("set:") {
        if let Some((key, val)) = rest.split_once(':') {
            apply_set(app, key, Value::String(val.to_string()));
        }
    } else if let Some(rest) = id.strip_prefix("setnum:") {
        if let Some((key, val)) = rest.split_once(':') {
            if let Ok(num) = val.parse::<f64>() {
                apply_set(app, key, Value::from(num));
            }
        }
    } else if let Some(rest) = id.strip_prefix("setu32:") {
        if let Some((key, val)) = rest.split_once(':') {
            if let Ok(num) = val.parse::<u32>() {
                apply_set(app, key, Value::from(num));
            }
        }
    } else if let Some(key) = id.strip_prefix("toggle:") {
        let next = {
            let st = app.state::<AppState>();
            let g = st.0.lock().unwrap();
            match key {
                "focusMode" => !g.store.prefs.focus_mode,
                "privacyMode" => !g.store.prefs.privacy_mode,
                "clickThrough" => !g.store.prefs.click_through,
                "keyboard" => !g.store.prefs.keyboard,
                "leftMouse" => !g.store.prefs.left_mouse,
                "numpad" => !g.store.prefs.numpad,
                "top" => !g.store.prefs.top,
                "hideOnClose" => !g.store.prefs.hide_on_close,
                "autoEdgeSnap" => !g.store.prefs.auto_edge_snap,
                "sound" => !g.store.prefs.sound,
                "keySound" => !g.store.prefs.key_sound,
                _ => return,
            }
        };
        apply_set(app, key, Value::Bool(next));
    } else if let Some(action) = id.strip_prefix("perform:") {
        run_command(app, "perform", None, Some(Value::String(action.to_string())), None, None);
    } else if let Some(side) = id.strip_prefix("dock:") {
        run_command(app, "dock", None, Some(Value::String(side.to_string())), None, None);
    } else if let Some(act) = id.strip_prefix("action:") {
        match act {
            "openMenu" => show_menu_near(app),
            "openConsole" => {
                let h = app.clone();
                tauri::async_runtime::spawn(async move { open_console_window(h, None).await; });
            }
            "openWardrobe" => {
                let h = app.clone();
                tauri::async_runtime::spawn(async move { open_wardrobe_window(h, None).await; });
            }
            "openNotes" => {
                let h = app.clone();
                tauri::async_runtime::spawn(async move { open_notes_window(h).await; });
            }
            "openFishing" => {
                let h = app.clone();
                tauri::async_runtime::spawn(async move { let _ = fishing::open_fishing_window(h).await; });
            }
            "wok" | "coffee" | "piano" | "ride" | "desk-tank" => {
                let h = app.clone();
                let mode = act.to_owned();
                tauri::async_runtime::spawn(async move { let _ = fishing::open_scene(h, mode).await; });
            }
            _ => {
                run_command(app, act, None, None, None, None);
            }
        }
    }
}

fn start_poll_thread(app: AppHandle) {
    let mut kitten=follow::Overlay::default();
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_millis(16));

        // 1. Handle menu window drag
        let (menu_drag, island, tank, following) = app.state::<AppState>().0.lock()
            .map(|g| (g.menu_drag.clone(), g.island.as_ref().map(|i| i.label), g.tank.is_some(), follow::requested(&g.store.prefs))).unwrap_or_default();
        kitten.poll(&app,following);
        if tank { fishing::poll(&app, "desk-tank"); }
        if let Some(md) = menu_drag {
            if let Some(mwin) = app.get_webview_window("menu") {
                if let Ok(cursor) = mwin.cursor_position() {
                    let nx = (cursor.x + md.dx).round() as i32;
                    let ny = (cursor.y + md.dy).round() as i32;
                    if let Ok(cur) = mwin.outer_position() {
                        if cur.x != nx || cur.y != ny {
                            let _ = mwin.set_position(TauriPos::Physical(PhysicalPosition::new(nx, ny)));
                        }
                    }
                }
            }
        }

        // 2. Handle pet window drag & pixel-accurate hit-mask click-through
        if let Some(label) = island {
            fishing::poll(&app, label);
            continue;
        }
        let Some(pet_win) = app.get_webview_window("pet") else {
            continue;
        };
        if !pet_win.is_visible().unwrap_or(false) {
            continue;
        }
        let Ok(cursor) = pet_win.cursor_position() else {
            continue;
        };

        let pet_drag = app.state::<AppState>().0.lock().ok().and_then(|g| g.drag.clone());
        if let Some(d) = pet_drag {
            // Use the full display bounds (including taskbar & edges) under the
            // global cursor so the pet can be dragged freely to any desktop spot.
            let (bx, by, bw, bh, _) = monitor_full_bounds_at(&pet_win, cursor.x, cursor.y);
            let target_x = (d.win_x as f64 + cursor.x - d.cursor_x).round() as i32;
            let target_y = (d.win_y as f64 + cursor.y - d.cursor_y).round() as i32;
            let (nx, ny) = fit_position(target_x, target_y, d.win_w as i32, d.win_h as i32, bx, by, bw, bh);
            if let Ok(cur) = pet_win.outer_position() {
                if cur.x != nx || cur.y != ny {
                    let _ = pet_win.set_position(TauriPos::Physical(PhysicalPosition::new(nx, ny)));
                    let _ = app.emit_to(
                        "pet",
                        "pet:drag-move",
                        DragMovePayload {
                            dx: nx - cur.x,
                            dy: ny - cur.y,
                        },
                    );
                }
            }
            continue;
        }

        let press_held = app.state::<AppState>().0.lock().ok()
            .map(|g| g.edge_peek.is_some() && g.edge_peek_press_held)
            .unwrap_or(false);
        if press_held {
            continue;
        }

        let (Ok(pos), Ok(size)) = (pet_win.outer_position(), pet_win.inner_size()) else {
            continue;
        };
        if size.width == 0 || size.height == 0 {
            continue;
        }
        let viewport = app.state::<AppState>().0.lock().ok()
            .map(|g| pet_viewport_for(&g.store.prefs))
            .unwrap_or((90.0, 38.0, 240.0, 252.0));
        let local_x = cursor.x - pos.x as f64;
        let local_y = cursor.y - pos.y as f64;
        let x = viewport.0 + local_x * viewport.2 / size.width as f64;
        let y = viewport.1 + local_y * viewport.3 / size.height as f64;
        let inside = local_x >= 0.0 && local_x < size.width as f64
            && local_y >= 0.0 && local_y < size.height as f64;

        let (need_ignore_change, next_ignore, emit_cursor, inside_pet) = {
            let st = app.state::<AppState>();
            let Ok(mut g) = st.0.lock() else { continue };
            let hit = if inside {
                let col = (x / 4.0).floor() as usize;
                let row = (y / 4.0).floor() as usize;
                let idx = row * MASK_W + col;
                g.mask.as_ref().and_then(|m| m.get(idx).copied()).unwrap_or(0) != 0
            } else {
                false
            };
            let on_occupied_display = g.edge_peek.as_ref().map_or(true, |peek| {
                let (wx, _, ww, _) = peek.work_area;
                let boundary = if peek.side == "right" { wx + ww - pos.x } else { wx - pos.x };
                let logical_boundary = viewport.0 + boundary as f64 * viewport.2 / size.width as f64;
                if peek.side == "right" { x < logical_boundary } else { x >= logical_boundary }
            });
            let inside_pet = inside && on_occupied_display;
            // A timeout also releases a capture if a WebView goes away mid-gesture.
            let captured = g.pointer_capture.is_some_and(|at| at.elapsed() < Duration::from_secs(45));
            let next_ignore = g.store.prefs.click_through || (!captured && (!inside_pet || !hit));
            let changed = g.ignored != next_ignore;
            if changed {
                g.ignored = next_ignore;
            }
            let moved = g.last_cursor.map_or(true, |(lx, ly)| (lx - x).abs() > 0.25 || (ly - y).abs() > 0.25);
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
            let _ = pet_win.set_ignore_cursor_events(next_ignore);
        }
        if emit_cursor {
            let _ = app.emit_to(
                "pet",
                "pet:cursor",
                CursorPayload {
                    x,
                    y,
                    inside: inside_pet,
                    screen_x: cursor.x,
                    screen_y: cursor.y,
                },
            );
        }
    });
}

fn start_pomodoro_thread(app: AppHandle) {
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_secs(1));
        let (ticked, phase_changed, trigger_yarn, prefs_snapshot) = {
            let st = app.state::<AppState>();
            let Ok(mut g) = st.0.lock() else { continue };
            g.store.rollover();
            let focusing = g.pomodoro.phase == "focus" && !g.pomodoro.paused;
            g.store.activity.tick(focusing);
            if g.store.activity.companion_sec % 60 == 0 {
                g.store.flush();
            }
            if g.pomodoro.phase == "idle" || g.pomodoro.paused {
                continue;
            }
            g.pomodoro.remaining_sec = g.pomodoro.remaining_sec.saturating_sub(1);
            if g.pomodoro.remaining_sec == 0 {
                if g.pomodoro.phase == "focus" {
                    g.pomodoro.rounds += 1;
                    g.store.activity.focus_sessions = g.store.activity.focus_sessions.saturating_add(1);
                    g.pomodoro.phase = "break".into();
                    g.pomodoro.remaining_sec = g.store.prefs.break_minutes.max(1) * 60;
                    g.store.set_value("focusMode", Value::Bool(false));
                    g.store.earn_fish(5);
                    (true, true, true, Some(g.pet_preferences()))
                } else {
                    g.pomodoro.phase = "focus".into();
                    g.pomodoro.remaining_sec = g.store.prefs.focus_minutes.max(1) * 60;
                    g.store.set_value("focusMode", Value::Bool(true));
                    (true, true, false, Some(g.pet_preferences()))
                }
            } else {
                (true, false, false, None)
            }
        };
        if phase_changed {
            if let Some(prefs) = prefs_snapshot {
                let _ = app.emit_to("pet", "pet:preferences", &prefs);
            }
            if trigger_yarn {
                let _ = app.emit_to("pet", "pet:action", "yarn");
            }
        }
        if ticked {
            push_menu_state(&app);
        }
    });
}

#[cfg(feature="local-preview")]
fn local_test_data()->std::path::PathBuf{
    std::env::current_exe().expect("test executable").parent().expect("test root").join("毛桃测试数据")
}
fn main() {
    #[cfg(feature="local-preview")]
    {
        let dir=local_test_data();
        std::fs::create_dir_all(&dir).expect("测试包应放在可写目录中");
        std::env::set_var("WEBVIEW2_USER_DATA_FOLDER",dir.join("WebView"));
    }
    tauri::Builder::default()
        .manage(updates::Upgrades::default())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec![])))
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if app.get_webview_window("pet").is_some() {
                show_pet(app);
            }
            if let Some(menu) = app.get_webview_window("menu") {
                if menu.is_visible().unwrap_or(false) {
                    let _ = menu.set_focus();
                } else {
                    toggle_menu_near(app);
                }
            } else {
                toggle_menu_near(app);
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() != ShortcutState::Pressed {
                        return;
                    }
                    let s = shortcut.to_string().to_lowercase();
                    if s.contains("keyp") || s.ends_with("+p") {
                        let next = !app.state::<AppState>().0.lock().unwrap().store.prefs.privacy_mode;
                        apply_set(app, "privacyMode", Value::Bool(next));
                    } else if s.contains("keyl") || s.ends_with("+l") {
                        let next = !app.state::<AppState>().0.lock().unwrap().store.prefs.click_through;
                        apply_set(app, "clickThrough", Value::Bool(next));
                    } else if s.contains("keyt") || s.ends_with("+t") {
                        let next = !app.state::<AppState>().0.lock().unwrap().store.prefs.top;
                        apply_set(app, "top", Value::Bool(next));
                    } else if s.contains("keym") || s.ends_with("+m") {
                        let next = !app.state::<AppState>().0.lock().unwrap().store.prefs.sound;
                        apply_set(app, "sound", Value::Bool(next));
                    } else if s.contains("keyk") || s.ends_with("+k") {
                        toggle_pet(app);
                    } else if s.contains("keyd") || s.ends_with("+d") {
                        restore_edge_peek(app);
                    }
                })
                .build(),
        )
        .invoke_handler(tauri::generate_handler![
            pet_ready,
            pet_get_preferences,
            pet_get_layout,
            hunt::pet_hunt,
            cannon::pet_cannon,
            fishing::bubble_round,
            pet_snow_screen,
            snow::pet_snow_windows,
            snow::pet_snow_ball,
            pet_set_mask,
            pet_report_viewport,
            pet_drag_start,
            pet_drag_start_from_edge_peek,
            pet_edge_peek_press,
            pet_hold,
            pet_drag_end,
            pet_exit_edge_peek,
            pet_open_menu,
            pet_count,
            pet_finish_focus,
            try_key,
            menu_get_state,
            account_resources,
            updates::desktop_update,
            menu_set_update_notice,
            menu_command,
            menu_check_in,
            open_review_window,
            review_history,
            review_outfit,
            wardrobe_look,
            open_external_url,
            open_skill_plaza,
            menu_set_autostart,
            menu_drag_start,
            menu_drag_end,
            menu_close,
            open_console_window,
            open_wardrobe_window,
            open_notes_window,
            fishing::open_fishing_window,
            fishing::open_scene,
            fishing::ride::ride_layout,
            fishing::ride::ride_cruise,
            fishing::ride::ride_present,
            fishing::fishing_mask,
            fishing::fishing_resize,
            fishing::fishing_trade,
            kitchen::kitchen_order,
            fishing::fishing_drag,
            fishing::fishing_hold,
            fishing::close_fishing,
            studio_preview_open,
            studio_preview_close,
            studio_preview_get_state,
            studio_preview_update,
            studio_preview_paint,
            studio_preview_hide_fur,
            follow::cursor_kitten_ready,
            cursor_apply_pack,
            cursor_restore,
            settings_undo,
            settings_reset_key,
            settings_reset_all,
            settings_export_backup,
            settings_import_backup,
            system_is_elevated,
            system_relaunch_as_admin,
        ])
        .manage(cannon::Cannon::default())
        .setup(|app| {
            #[cfg(not(feature="local-preview"))]
            let data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("maotao-desktop-pet"));
            #[cfg(feature="local-preview")]
            let data_dir=local_test_data();
            let mut store = SettingsStore::load(&data_dir);
            #[cfg(feature="local-preview")]
            {
                if app.config().identifier!="studio.maotao.desktop.pet.studio230"{
                    return Err("测试环境标识不匹配".into());
                }
                if !data_dir.join("preferences.json").exists(){
                    store.wardrobe.fish=88888;
                    store.prefs.cursor_pack="follow".into();
                    store.flush();
                }
                store.prefs.launch_at_startup=false;
                if std::env::var_os("MAOTAO_LOCAL_QA").is_some(){store.prefs.cursor_enabled=false;}
            }
            if !cfg!(feature="local-preview") && store.prefs.launch_at_startup && app.autolaunch().enable().is_err() {
                store.set_value("launchAtStartup", Value::Bool(false));
            }
            let focus_min = store.prefs.focus_minutes;
            let standby = store.prefs.standby_mode;
            let privacy = store.prefs.privacy_mode;
            let initial_prefs = store.prefs.clone();

            let restore_tank = store.tank_layout.as_ref().is_some_and(|p| p.pinned);
            app.manage(AppState(Mutex::new(InnerState {
                store,
                pet_layout: None,
                pomodoro: PomodoroState::new(focus_min),
                wardrobe_trial: None,
                outfit_revision: [0; 2],
                island: None,
                tank: None,
                pending_scene: None,
                mask: None,
                ignored: true,
                drag: None,
                edge_peek: None,
                edge_peek_press_held: false,
                pointer_capture: None,
                hunt: None,
                menu_drag: None,
                studio_preview_payload: Value::Null,
                studio_preview_hide_fur: false,
                last_cursor: None,
                last_sent: Instant::now(),
                confirming_input: false,
                input_resume_requested: false,
            })));

            input_hook::set_privacy(privacy);

            // WebView2 can invoke frontend commands while a window is being created.
            // Register AppState before creating either configured window.
            for config in &app.config().app.windows {
                WebviewWindowBuilder::from_config(app.handle(), config)?.build()?;
            }

            // Init global input hook
            let hook_app = app.handle().clone();
            input_hook::init_hook(move |payload| {
                let is_local = {
                    let pet_win = hook_app.get_webview_window("pet");
                    let typing_focused = hook_app
                        .get_webview_window("typing")
                        .and_then(|w| w.is_focused().ok())
                        .unwrap_or(false);
                    if payload.kind == "mouse" {
                        let ignored = hook_app
                            .state::<AppState>()
                            .0
                            .lock()
                            .map(|g| g.ignored)
                            .unwrap_or(true);
                        !ignored || typing_focused
                    } else {
                        let pet_focused = pet_win
                            .and_then(|w| w.is_focused().ok())
                            .unwrap_or(false);
                        pet_focused || typing_focused
                    }
                };
                if is_local {
                    return;
                }
                let (standby_now, fish_changed, on_island) = {
                    let st = hook_app.state::<AppState>();
                    let Ok(mut g) = st.0.lock() else { return };
                    if g.store.prefs.standby_mode {
                        (true, false, None)
                    } else {
                        let before = g.store.wardrobe.fish;
                        g.store.count(if payload.kind == "mouse" { "clicks" } else { "keys" });
                        (false, g.store.wardrobe.fish != before, g.island.as_ref().map(|i| i.label))
                    }
                };
                if !standby_now {
                    if let Some(label) = on_island {
                        if payload.kind != "mouse" {
                            let _ = hook_app.emit_to(label, "fishing:activity", ());
                        }
                    } else {
                        if payload.kind == "mouse" && payload.side == Some("left") {
                            cannon::point_shot(&hook_app, payload.point);
                        }
                        let _ = hook_app.emit_to("pet", "pet:input", &payload);
                    }
                    if fish_changed
                        && (on_island.is_some() || hook_app
                            .get_webview_window("menu")
                            .and_then(|w| w.is_visible().ok())
                            .unwrap_or(false))
                    {
                        push_menu_state(&hook_app);
                    }
                }
            });

            // Local cursor integration checks can verify the real Windows arrow
            // independently of global keyboard/mouse hooks.
            let skip_input=cfg!(feature="local-preview") && (std::env::var_os("MAOTAO_LOCAL_QA").is_some()
                || std::env::var_os("MAOTAO_LOCAL_NO_INPUT").is_some());
            if !standby && !skip_input && input_hook::unavailable_reason().is_empty() {
                if input_hook::set_active(true).is_ok() {
                    if let Ok(mut guard) = app.state::<AppState>().0.lock() {
                        guard.input_resume_requested = true;
                    }
                }
            }

            // Setup pet window placement & close behavior
            // Defer initial show() until frontend paints its first WebGL frame (pet_ready),
            // with a 1800ms fallback, preventing blank/flash windows at Windows startup.
            let handle = app.handle().clone();
            place_pet(&handle, "restore");
            if let Some(pet_win) = app.get_webview_window("pet") {
                let _ = pet_win.set_ignore_cursor_events(true);
                let _ = pet_win.set_visible_on_all_workspaces(true);
                let _ = pet_win.set_always_on_top(initial_prefs.top);
                let close_app = handle.clone();
                pet_win.on_window_event(move |event| match event {
                    WindowEvent::CloseRequested { api, .. } => {
                        let hide = close_app
                            .state::<AppState>()
                            .0
                            .lock()
                            .map(|g| g.store.prefs.hide_on_close)
                            .unwrap_or(true);
                        if hide {
                            api.prevent_close();
                            hide_pet(&close_app);
                        }
                    }
                    WindowEvent::Focused(false) => {
                        if let Ok(mut g) = close_app.state::<AppState>().0.lock() {
                            g.drag = None;
                            g.pointer_capture = None;
                        }
                    }
                    _ => {}
                });
                let fallback_app = handle.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_millis(1800));
                    show_pet_initial(&fallback_app);
                });
            }
            if let Some(menu_win) = app.get_webview_window("menu") {
                let _ = menu_win.hide();
                let m_app = handle.clone();
                menu_win.on_window_event(move |event| match event {
                    WindowEvent::CloseRequested { api, .. } => {
                        api.prevent_close();
                        if let Some(w) = m_app.get_webview_window("menu") {
                            let _ = w.hide();
                        }
                    }
                    WindowEvent::Focused(false) => {
                        if let Ok(mut g) = m_app.state::<AppState>().0.lock() {
                            g.menu_drag = None;
                        }
                    }
                    _ => {}
                });
            }

            // Setup native tray icon & menu
            let tray_menu = tray::build_tray_menu(
                &handle,
                &initial_prefs,
                input_hook::is_active(),
                true,
                input_hook::unavailable_reason(),
                input_hook::is_wayland_session(),
            )?;
            let tray_img = Image::from_bytes(include_bytes!("../icons/tray.png"))?;
            let _tray = TrayIconBuilder::with_id("main-tray")
                .icon(tray_img)
                .tooltip("毛桃桌面宠物")
                .menu(&tray_menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| {
                    handle_tray_menu_click(app, event.id().as_ref());
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_pet(tray.app_handle());
                    }
                })
                .build(app)?;

            // Register best-effort global shortcuts (Privacy, Click-Through, Top, Mute, Show/Hide, Edge-Peek)
            for combo in [
                "Alt+Shift+P",
                "Alt+Shift+L",
                "Alt+Shift+T",
                "Alt+Shift+M",
                "Alt+Shift+K",
                "Alt+Shift+D",
            ] {
                let _ = app.global_shortcut().register(combo);
            }

            // Start 60fps cursor/drag/hit-mask poller & 1Hz Pomodoro thread
            start_poll_thread(handle.clone());
            if restore_tank {
                let h = handle.clone();
                tauri::async_runtime::spawn(async move {
                    let _ = fishing::open_scene(h, "desk-tank".into()).await;
                });
            }
            start_pomodoro_thread(handle);

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building MAOTAO Desktop Pet")
        .run(|_app, event| {
            if matches!(event, tauri::RunEvent::Exit) {
                cursor_skin::restore_windows_cursors();
            }
        });
}

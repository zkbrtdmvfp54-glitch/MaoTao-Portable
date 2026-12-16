//! A transparent mode of the desktop pet. The ordinary pet window stays
//! alive, with its position and state intact, until the island is closed.
use super::{monitor_work_area_for_rect, push_menu_state, restore_edge_peek, show_pet, AppState};
use std::time::{Duration, Instant};
use tauri::{
    AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder, WindowEvent,
};

const COLS: usize = 80;
const ROWS: usize = 66;
const WIDTH: f64 = 536.0;
const HEIGHT: f64 = 446.0;
type Area = (i32, i32, i32, i32, f64);

pub(super) struct Island {
    mask: Vec<u8>,
    restore_pet: bool,
    ignored: bool,
    held: bool,
    percent: u16,
    moved: Option<Instant>,
}

pub(super) fn active(app: &AppHandle) -> bool {
    app.state::<AppState>().0.lock().is_ok_and(|g| g.fishing.is_some())
}

fn hit(mask: &[u8], x: f64, y: f64, w: u32, h: u32) -> bool {
    if !(0.0..w as f64).contains(&x) || !(0.0..h as f64).contains(&y) {
        return false;
    }
    let col = (x * COLS as f64 / w as f64) as usize;
    let row = (y * ROWS as f64 / h as f64) as usize;
    let bit = row * COLS + col;
    mask.get(bit / 8).is_some_and(|b| b & (1 << (bit % 8)) != 0)
}

// Work in physical pixels, including monitors with a negative desktop origin.
// Keep the whole scene on screen, even if the pet was peeking over the edge.
fn frame(area: Area, center_x: i32, bottom: i32, percent: u16) -> (PhysicalPosition<i32>, PhysicalSize<u32>) {
    let (x, y, w, h, dpr) = area;
    let factor = (dpr * f64::from(percent.clamp(60, 160)) / 100.0)
        .min(w as f64 / WIDTH).min(h as f64 / HEIGHT);
    let width = ((WIDTH * factor).round() as i32).clamp(1, w.max(1));
    let height = ((HEIGHT * factor).round() as i32).clamp(1, h.max(1));
    let left = (center_x - width / 2).clamp(x, x + (w - width).max(0));
    let top = (bottom - height).clamp(y, y + (h - height).max(0));
    (PhysicalPosition::new(left, top), PhysicalSize::new(width as u32, height as u32))
}

fn place(win: &WebviewWindow, anchor: &WebviewWindow, percent: u16) -> Result<u16, String> {
    let p = anchor.outer_position().map_err(|e| e.to_string())?;
    let s = anchor.inner_size().map_err(|e| e.to_string())?;
    let area = monitor_work_area_for_rect(anchor, p.x, p.y, s.width, s.height);
    let (pos, size) = frame(area, p.x + s.width as i32 / 2, p.y + s.height as i32, percent);
    if win.outer_position().ok() != Some(pos) {
        win.set_position(pos).map_err(|e| e.to_string())?;
    }
    if win.inner_size().ok() != Some(size) {
        win.set_size(size).map_err(|e| e.to_string())?;
    }
    Ok((size.width as f64 * 100.0 / (WIDTH * area.4)).round() as u16)
}

#[tauri::command]
pub(super) fn fishing_resize(app: AppHandle, window: WebviewWindow, percent: u16) -> Result<u16, String> {
    if window.label() != "fishing" || !(60..=160).contains(&percent) {
        return Err("无效的钓鱼岛尺寸".into());
    }
    // Never hold AppState across set_size/set_position: both may emit window events.
    let actual = place(&window, &window, percent)?;
    if let Some(i) = &mut app.state::<AppState>().0.lock().unwrap().fishing {
        i.percent = percent;
    }
    Ok(actual)
}

// Called by explicit Show / Hide commands. Take ownership of restoration away
// from the destroy callback so it cannot undo a user-requested hide.
pub(super) fn leave(app: &AppHandle) {
    let taken = app.state::<AppState>().0.lock().ok().and_then(|mut g| g.fishing.take());
    if taken.is_some() {
        if let Some(win) = app.get_webview_window("fishing") {
            let _ = win.close();
        }
    }
}

fn restore(app: &AppHandle) {
    let island = app.state::<AppState>().0.lock().ok().and_then(|mut g| g.fishing.take());
    if let Some(island) = island {
        if island.restore_pet {
            show_pet(app);
        } else {
            super::hide_pet(app);
        }
    }
}

#[tauri::command]
pub(super) async fn open_fishing_window(app: AppHandle) -> Result<(), String> {
    if let Some(menu) = app.get_webview_window("menu") {
        let _ = menu.hide();
    }
    if let Some(win) = app.get_webview_window("fishing") {
        let percent = app.state::<AppState>().0.lock().ok()
            .and_then(|g| g.fishing.as_ref().map(|i| i.percent)).unwrap_or(100);
        let _ = place(&win, &win, percent);
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
        push_menu_state(&app);
        return Ok(());
    }
    restore_edge_peek(&app);
    let top = app.state::<AppState>().0.lock().map(|g| g.store.prefs.top).unwrap_or(true);
    let win = WebviewWindowBuilder::new(
        &app, "fishing", WebviewUrl::App("/src/renderer/fishing.html".into()),
    )
    .title("毛桃 · 四季钓鱼岛")
    .inner_size(WIDTH, HEIGHT)
    .decorations(false)
    .transparent(true)
    .shadow(false)
    .skip_taskbar(true)
    .resizable(false)
    .minimizable(false)
    .maximizable(false)
    .always_on_top(top)
    .visible(false)
    .build()
    .map_err(|e| e.to_string())?;
    let handle = app.clone();
    win.on_window_event(move |event| match event {
        WindowEvent::Destroyed => restore(&handle),
        WindowEvent::Moved(_) | WindowEvent::ScaleFactorChanged { .. } => {
            if let Ok(mut g) = handle.state::<AppState>().0.lock() {
                if let Some(island) = &mut g.fishing {
                    island.moved = Some(Instant::now());
                }
            }
        }
        WindowEvent::Focused(false) => {
            if let Ok(mut g) = handle.state::<AppState>().0.lock() {
                if let Some(island) = &mut g.fishing {
                    island.held = false;
                }
            }
        }
        _ => {}
    });
    if let Some(pet) = app.get_webview_window("pet") {
        let _ = place(&win, &pet, 100);
    }
    // A hidden WebView can suspend RAF. Show a fully transparent surface until
    // the first valid hit mask arrives, then swap the two pets.
    let _ = win.set_ignore_cursor_events(true);
    let _ = win.set_visible_on_all_workspaces(true);
    win.show().map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub(super) fn fishing_mask(app: AppHandle, window: WebviewWindow, mask: Vec<u8>) -> Result<(), String> {
    if window.label() != "fishing" || mask.len() != COLS * ROWS / 8 || mask.iter().all(|b| *b == 0) {
        return Err("无效的钓鱼岛轮廓".into());
    }
    let st = app.state::<AppState>();
    {
        let mut g = st.0.lock().unwrap();
        if let Some(island) = &mut g.fishing {
            island.mask = mask;
            return Ok(());
        }
    }
    let pet = app.get_webview_window("pet").ok_or("桌宠窗口不可用")?;
    let visible = pet.is_visible().unwrap_or(false);
    if visible {
        pet.hide().map_err(|e| e.to_string())?;
        let _ = pet.set_ignore_cursor_events(true);
    }
    for label in ["snow", "snowball"] {
        if let Some(win) = app.get_webview_window(label) {
            let _ = win.hide();
        }
    }
    {
        let mut g = st.0.lock().unwrap();
        g.ignored = true;
        g.drag = None;
        g.fishing = Some(Island {
            mask, restore_pet: visible, ignored: true, held: false, percent: 100, moved: None,
        });
    }
    let _ = window.set_focus();
    push_menu_state(&app);
    Ok(())
}

#[tauri::command]
pub(super) fn fishing_trade(app: AppHandle, window: WebviewWindow, id: String, amount: i64)
    -> Result<(bool, u64), String>
{
    if window.label() != "fishing" {
        return Err("only the fishing window can trade".into());
    }
    let result = {
        let state = app.state::<AppState>();
        let mut g = state.0.lock().map_err(|_| "wallet unavailable")?;
        let accepted = g.store.fishing_trade(id, amount)?;
        (accepted, g.store.wardrobe.fish)
    };
    push_menu_state(&app);
    Ok(result)
}

#[tauri::command]
pub(super) fn fishing_hold(app: AppHandle, window: WebviewWindow, held: bool) {
    if window.label() != "fishing" { return; }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        if let Some(island) = &mut g.fishing {
            island.held = held;
        }
    }
}

#[tauri::command]
pub(super) fn fishing_drag(window: WebviewWindow) {
    if window.label() == "fishing" {
        let _ = window.start_dragging();
    }
}

#[tauri::command]
pub(super) fn close_fishing(window: WebviewWindow) {
    if window.label() == "fishing" {
        let _ = window.close();
    }
}

pub(super) fn poll(app: &AppHandle) {
    let Some(win) = app.get_webview_window("fishing") else { return };
    let (Ok(p), Ok(s), Ok(c)) = (win.outer_position(), win.inner_size(), win.cursor_position()) else {
        return;
    };
    let (changed, ignore, fit) = {
        let st = app.state::<AppState>();
        let Ok(mut g) = st.0.lock() else { return };
        let Some(i) = &mut g.fishing else { return };
        let fit = i.moved.is_some_and(|t| t.elapsed() >= Duration::from_millis(320));
        if fit { i.moved = None; }
        let ignore = !i.held && !hit(&i.mask, c.x-p.x as f64, c.y-p.y as f64, s.width, s.height);
        let changed = i.ignored != ignore;
        i.ignored = ignore;
        (changed, ignore, fit.then_some(i.percent))
    };
    if changed {
        let _ = win.set_ignore_cursor_events(ignore);
    }
    if let Some(percent) = fit {
        let _ = place(&win, &win, percent);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn mask_matches_fractional_dpi_and_negative_origins() {
        let mut mask = vec![0u8; COLS * ROWS / 8];
        mask[0] = 1;
        mask[COLS * ROWS / 8-1] = 128;
        for (w,h) in [(536,446), (670,558), (804,669), (340,283)] {
            assert!(hit(&mask, 0.0, 0.0, w,h));
            assert!(hit(&mask, w as f64 - 0.1, h as f64 - 0.1,w,h));
            assert!(!hit(&mask, w as f64, h as f64,w,h));
            assert!(!hit(&mask, -0.1, 0.1,w,h));
            assert!(!hit(&mask, w as f64 / 2.0, h as f64 / 2.0,w,h));
        }
    }
    #[test]
    fn island_fits_small_work_areas() {
        for area in [(0,0,1366,708,1.5),(-1280,-50,1280,650,2.0),(0,0,2560,1392,1.25),(20,4,420,520,1.0)] {
            for (cx,b) in [(-2000,-1000),(10,10),(500,450),(3000,1500)] {
                for percent in [60, 100, 125, 160] {
                    let (p,s) = frame(area,cx,b,percent);
                    assert!(p.x >= area.0 && p.y >= area.1);
                    assert!(p.x+s.width as i32 <= area.0+area.2 && p.y+s.height as i32 <= area.1+area.3);
                    assert!((s.width as f64/s.height as f64-WIDTH/HEIGHT).abs()<0.006);
                }
            }
        }
    }

    #[test]
    fn scaling_keeps_bottom_center_and_applies_dpi_only_once() {
        for percent in [60, 100, 125, 160] {
            let (p,s) = frame((-2560, 0, 2560, 1440, 1.5), -970, 1250, percent);
            assert_eq!(p.x + s.width as i32 / 2, -970);
            assert_eq!(p.y + s.height as i32, 1250);
            assert_eq!(s.width, (536.0 * 1.5 * f64::from(percent) / 100.0).round() as u32);
        }
    }
}

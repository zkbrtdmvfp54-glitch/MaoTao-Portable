//! A transparent mode of the desktop pet. The ordinary pet window stays
//! alive, with its position and state intact, until the island is closed.
use super::{monitor_work_area_for_rect, push_menu_state, restore_edge_peek, show_pet, AppState};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc,
};
use std::time::{Duration, Instant};
use tauri::{
    AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder, WindowEvent,
};

pub(super) mod ride;

const COLS: usize = 80;
const ROWS: usize = 66;
const WIDTH: f64 = 536.0;
const HEIGHT: f64 = 446.0;
type Area = (i32, i32, i32, i32, f64);

pub(super) struct Island {
    pub(super) label: &'static str,
    mask: Vec<u8>,
    restore_pet: bool,
    ignored: bool,
    held: bool,
    percent: u16,
    moved: Option<Instant>,
    ride: Option<ride::Motion>,
}

pub(super) fn active(app: &AppHandle) -> bool {
    app.state::<AppState>()
        .0
        .lock()
        .is_ok_and(|g| g.island.is_some())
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
fn frame(
    area: Area,
    center_x: i32,
    bottom: i32,
    percent: u16,
) -> (PhysicalPosition<i32>, PhysicalSize<u32>) {
    let (x, y, w, h, dpr) = area;
    let factor = (dpr * f64::from(percent.clamp(60, 160)) / 100.0)
        .min(w as f64 / WIDTH)
        .min(h as f64 / HEIGHT);
    let width = ((WIDTH * factor).round() as i32).clamp(1, w.max(1));
    let height = ((HEIGHT * factor).round() as i32).clamp(1, h.max(1));
    let left = (center_x - width / 2).clamp(x, x + (w - width).max(0));
    let top = (bottom - height).clamp(y, y + (h - height).max(0));
    (
        PhysicalPosition::new(left, top),
        PhysicalSize::new(width as u32, height as u32),
    )
}

fn place(win: &WebviewWindow, anchor: &WebviewWindow, percent: u16) -> Result<u16, String> {
    let p = anchor.outer_position().map_err(|e| e.to_string())?;
    let s = anchor.inner_size().map_err(|e| e.to_string())?;
    let area = monitor_work_area_for_rect(anchor, p.x, p.y, s.width, s.height);
    let (pos, size) = frame(
        area,
        p.x + s.width as i32 / 2,
        p.y + s.height as i32,
        percent,
    );
    if win.outer_position().ok() != Some(pos) {
        win.set_position(pos).map_err(|e| e.to_string())?;
    }
    if win.inner_size().ok() != Some(size) {
        win.set_size(size).map_err(|e| e.to_string())?;
    }
    Ok((size.width as f64 * 100.0 / (WIDTH * area.4)).round() as u16)
}

// Keep the barista and chef close to the size of the ordinary typing cat.
// The renderer restores an explicit per-scene preference after the first mask.
fn scene_percent(label: &str, pet_scale: f64) -> u16 {
    let base = match label {
        "coffee" => 74.,
        "piano" => 84.,
        "wok" => 68.,
        _ => return 100,
    };
    (base * pet_scale).round().clamp(60., 160.) as u16
}

fn scene(label: &str) -> Option<(&'static str, &'static str, &'static str)> {
    Some(match label {
        "ride" => ("ride", "毛桃兜风 · 晴海小镇", "/src/renderer/ride/index.html"),
        "fishing" => ("fishing", "毛桃 · 四季钓鱼岛", "/src/renderer/fishing.html"),
        "piano" => ("piano", "毛桃 · 猫爪钢琴", "/src/renderer/piano.html"),
        "bubbles" => ("bubbles", "毛桃 · 爪爪泡泡消", "/src/renderer/bubbles.html"),
        "wok" => (
            "wok",
            "毛桃夜市 · 猫猫小炒",
            "/src/renderer/kitchen.html?mode=wok",
        ),
        "coffee" => (
            "coffee",
            "毛桃 · 猫爪咖啡",
            "/src/renderer/kitchen.html?mode=coffee",
        ),
        "desk-tank" => (
            "desk-tank",
            "毛桃 · 桌面鱼缸",
            "/src/renderer/desk-tank.html",
        ),
        _ => return None,
    })
}

fn slot<'a>(g: &'a mut super::InnerState, label: &str) -> Option<&'a mut Island> {
    let state = if label == "desk-tank" {
        &mut g.tank
    } else {
        &mut g.island
    };
    state.as_mut().filter(|i| i.label == label)
}

pub(super) fn current(app: &AppHandle) -> Option<&'static str> {
    app.state::<AppState>()
        .0
        .lock()
        .ok()?
        .island
        .as_ref()
        .map(|i| i.label)
}

fn save_tank(app: &AppHandle, win: &WebviewWindow, pinned: bool) {
    let Ok(p) = win.outer_position() else { return };
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        let Some(tank) = &g.tank else { return };
        let layout = super::settings::TankLayout {
            pinned,
            x: p.x,
            y: p.y,
            percent: tank.percent,
        };
        if g.store.tank_layout.as_ref() != Some(&layout) {
            g.store.tank_layout = Some(layout);
            g.store.flush();
        }
    }
}

fn place_tank(
    win: &WebviewWindow,
    pet: &WebviewWindow,
    layout: Option<super::settings::TankLayout>,
) {
    let (Ok(anchor), Ok(size)) = (pet.outer_position(), pet.inner_size()) else {
        return;
    };
    let (x, y, percent) = if let Some(saved) = layout {
        (saved.x, saved.y, saved.percent.clamp(60, 160))
    } else {
        let area = monitor_work_area_for_rect(pet, anchor.x, anchor.y, size.width, size.height);
        let width = (WIDTH * area.4 * 0.8).round() as i32;
        let left = if anchor.x - area.0 >= width {
            anchor.x - width
        } else {
            anchor.x + size.width as i32
        };
        (
            left,
            anchor.y + size.height as i32 - (HEIGHT * area.4 * 0.8) as i32,
            80,
        )
    };
    let area = monitor_work_area_for_rect(win, x, y, WIDTH as u32, HEIGHT as u32);
    let scale = area.4 * f64::from(percent) / 100.0;
    let (pos, size) = frame(
        area,
        x.saturating_add((scale * WIDTH / 2.0) as i32),
        y.saturating_add((scale * HEIGHT) as i32),
        percent,
    );
    let _ = win.set_position(pos);
    let _ = win.set_size(size);
}

#[tauri::command]
pub(super) fn fishing_resize(
    app: AppHandle,
    window: WebviewWindow,
    percent: u16,
) -> Result<u16, String> {
    if window.label() == "ride" || scene(window.label()).is_none() || !(60..=160).contains(&percent) {
        return Err("无效的窗口尺寸".into());
    }
    let actual = place(&window, &window, percent)?;
    let st = app.state::<AppState>();
    let mut g = st.0.lock().unwrap();
    if let Some(i) = slot(&mut g, window.label()) {
        i.percent = percent;
        i.moved = Some(Instant::now());
    }
    Ok(actual)
}

// Drop ownership before close. A late Destroyed event from a previous
// scene must not bring back the pet underneath a newly opened scene.
pub(super) fn leave(app: &AppHandle) {
    let (active, pending) = app
        .state::<AppState>()
        .0
        .lock()
        .map(|mut g| (g.island.take().map(|i| i.label), g.pending_scene.take()))
        .unwrap_or_default();
    for label in [active, pending].into_iter().flatten() {
        if let Some(win) = app.get_webview_window(label) {
            let _ = win.close();
        }
    }
}

fn restore(app: &AppHandle, label: &str) {
    let previous = {
        let st = app.state::<AppState>();
        let Ok(mut g) = st.0.lock() else { return };
        if label == "desk-tank" {
            g.tank = None;
            return;
        }
        if g.pending_scene == Some(label) {
            g.pending_scene = None;
        }
        if g.island.as_ref().is_some_and(|i| i.label == label) {
            g.island.take()
        } else {
            None
        }
    };
    if let Some(island) = previous {
        if island.restore_pet {
            show_pet(app);
        } else {
            super::hide_pet(app);
        }
    }
}

#[tauri::command]
pub(super) async fn open_fishing_window(app: AppHandle) -> Result<(), String> {
    open_scene(app, "fishing".into()).await
}

#[tauri::command]
pub(super) async fn open_scene(app: AppHandle, mode: String) -> Result<(), String> {
    let (label, title, path) = scene(&mode).ok_or("未知场景")?;
    if label == "bubbles" {
        super::cannon::cancel(&app);
    }
    let tank = label == "desk-tank";
    if let Some(menu) = app.get_webview_window("menu") {
        let _ = menu.hide();
    }
    if let Some(win) = app.get_webview_window(label) {
        let percent = app
            .state::<AppState>()
            .0
            .lock()
            .ok()
            .and_then(|mut g| slot(&mut g, label).map(|i| i.percent));
        if let Some(p) = percent.filter(|_| label != "ride") {
            let _ = place(&win, &win, p);
        }
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
        push_menu_state(&app);
        return Ok(());
    }
    if !tank {
        restore_edge_peek(&app);
    }
    let (top, layout, percent) = {
        let st = app.state::<AppState>();
        let mut g = st.0.lock().map_err(|_| "场景不可用")?;
        if !tank {
            if g.pending_scene.is_some() {
                return Err("场景正在打开".into());
            }
            g.pending_scene = Some(label);
        }
        (
            g.store.prefs.top,
            g.store.tank_layout.clone(),
            scene_percent(label, g.store.prefs.scale),
        )
    };
    let win = match WebviewWindowBuilder::new(&app, label, WebviewUrl::App(path.into()))
        .title(title)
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
        .focused(false)
        .build()
    {
        Ok(w) => w,
        Err(e) => {
            if !tank {
                restore(&app, label);
            }
            return Err(e.to_string());
        }
    };
    let handle = app.clone();
    let closed = Arc::new(AtomicBool::new(false));
    let destroyed = Arc::clone(&closed);
    win.on_window_event(move |event| match event {
        WindowEvent::Destroyed => {
            destroyed.store(true, Ordering::Release);
            restore(&handle, label);
        }
        WindowEvent::CloseRequested { .. } if tank => {
            if let Some(win) = handle.get_webview_window(label) {
                save_tank(&handle, &win, false);
            }
        }
        WindowEvent::Moved(_) | WindowEvent::ScaleFactorChanged { .. } => {
            if let Ok(mut g) = handle.state::<AppState>().0.lock() {
                if let Some(i) = slot(&mut g, label) {
                    i.moved = Some(Instant::now());
                }
            }
        }
        WindowEvent::Focused(false) => {
            if let Ok(mut g) = handle.state::<AppState>().0.lock() {
                if let Some(i) = slot(&mut g, label) {
                    i.held = false;
                }
            }
        }
        _ => {}
    });
    if let Some(pet) = app.get_webview_window("pet") {
        if tank {
            place_tank(&win, &pet, layout);
        } else if label == "ride" {
            if let Err(err) = ride::place_initial(&win, &pet) {
                let _ = win.destroy();
                return Err(err);
            }
        } else {
            let _ = place(&win, &pet, percent);
        }
    }
    let _ = win.set_ignore_cursor_events(true);
    let _ = win.set_visible_on_all_workspaces(true);
    if let Err(error) = win.show() {
        let _ = win.destroy();
        return Err(error.to_string());
    }
    // A failed page load must not leave an invisible, unclickable window
    // permanently blocking scene changes. Keep the old pet until first mask.
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(20));
        let stale = app.state::<AppState>().0.lock().is_ok_and(|g| {
            if tank {
                g.tank.is_none()
            } else {
                g.pending_scene == Some(label)
            }
        });
        if stale && !closed.load(Ordering::Acquire) {
            let _ = win.close();
        }
    });
    Ok(())
}

#[tauri::command]
pub(super) fn fishing_mask(
    app: AppHandle,
    window: WebviewWindow,
    mask: Vec<u8>,
) -> Result<(), String> {
    let (label, _, _) = scene(window.label()).ok_or("无效场景")?;
    if mask.len() != COLS * ROWS / 8 || mask.iter().all(|b| *b == 0) {
        return Err("无效的窗口轮廓".into());
    }
    let st = app.state::<AppState>();
    let tank = label == "desk-tank";
    {
        let mut g = st.0.lock().unwrap();
        if let Some(i) = slot(&mut g, label) {
            i.mask = mask;
            return Ok(());
        }
        if !tank && g.pending_scene != Some(label) {
            return Err("场景已关闭".into());
        }
    }
    let pet = app.get_webview_window("pet").ok_or("桌宠窗口不可用")?;
    super::hunt::cancel(&app, true);
    let visible = pet.is_visible().unwrap_or(false);
    let previous = {
        let mut g = st.0.lock().unwrap();
        let mut island = Island {
            label,
            mask,
            restore_pet: visible,
            ignored: true,
            held: false,
            percent: scene_percent(label, g.store.prefs.scale),
            moved: Some(Instant::now()),
            ride: (label == "ride").then(ride::Motion::new),
        };
        if tank {
            island.percent = g
                .store
                .tank_layout
                .as_ref()
                .map_or(80, |p| p.percent.clamp(60, 160));
            g.tank = Some(island);
            return Ok(());
        }
        if g.pending_scene != Some(label) {
            return Err("场景已关闭".into());
        }
        g.pending_scene = None;
        if let Some(old) = &g.island {
            island.restore_pet = old.restore_pet;
        }
        g.ignored = true;
        g.drag = None;
        g.island.replace(island)
    };
    if let Some(win) = previous.and_then(|old| app.get_webview_window(old.label)) {
        let _ = win.close();
    }
    if visible {
        let _ = pet.hide();
        let _ = pet.set_ignore_cursor_events(true);
    }
    for key in ["snow", "snowball"] {
        if let Some(win) = app.get_webview_window(key) {
            let _ = win.hide();
        }
    }
    let _ = window.set_focus();
    push_menu_state(&app);
    Ok(())
}

#[tauri::command]
pub(super) fn bubble_round(
    app: AppHandle, window: WebviewWindow, result: String, shots: u32, owner: String,
) -> Result<serde_json::Value, String> {
    if window.label() != "bubbles" || current(&app) != Some("bubbles") {
        return Err("请在泡泡消窗口结算".into());
    }
    let state = app.state::<AppState>();
    let (award, claimed, fish) = {
        let mut g = state.0.lock().map_err(|_| "钱包暂不可用")?;
        g.store.guard_owner(&owner)?;
        g.store.bubble_round(&result, shots, &crate::settings::local_date())?
    };
    if award > 0 {
        push_menu_state(&app);
    }
    Ok(serde_json::json!({"award":award,"claimed":claimed,"fish":fish}))
}

#[tauri::command]
pub(super) fn fishing_trade(
    app: AppHandle,
    window: WebviewWindow,
    id: String,
    amount: i64,
    owner: String,
) -> Result<(bool, u64), String> {
    if window.label() != "fishing" {
        return Err("only the fishing window can trade".into());
    }
    let result = {
        let state = app.state::<AppState>();
        let mut g = state.0.lock().map_err(|_| "wallet unavailable")?;
        g.store.guard_owner(&owner)?;
        let accepted = g.store.fishing_trade(id, amount)?;
        (accepted, g.store.wardrobe.fish)
    };
    push_menu_state(&app);
    Ok(result)
}

#[tauri::command]
pub(super) fn fishing_hold(app: AppHandle, window: WebviewWindow, held: bool) {
    if scene(window.label()).is_none() {
        return;
    }
    if let Ok(mut g) = app.state::<AppState>().0.lock() {
        if let Some(island) = slot(&mut g, window.label()) {
            island.held = held;
        }
    }
}

#[tauri::command]
pub(super) fn fishing_drag(window: WebviewWindow) {
    if scene(window.label()).is_some() {
        let _ = window.start_dragging();
    }
}

#[tauri::command]
pub(super) fn close_fishing(window: WebviewWindow) {
    if scene(window.label()).is_some() {
        let _ = window.close();
    }
}

pub(super) fn poll(app: &AppHandle, label: &str) {
    let Some(win) = app.get_webview_window(label) else {
        return;
    };
    let (Ok(p), Ok(s), Ok(c)) = (
        win.outer_position(),
        win.inner_size(),
        win.cursor_position(),
    ) else {
        return;
    };
    let (changed, ignore, fit) = {
        let st = app.state::<AppState>();
        let Ok(mut g) = st.0.lock() else { return };
        let Some(i) = slot(&mut g, label) else { return };
        let fit = i
            .moved
            .is_some_and(|t| t.elapsed() >= Duration::from_millis(320));
        if fit {
            i.moved = None;
        }
        let ignore = !i.held
            && !hit(
                &i.mask,
                c.x - p.x as f64,
                c.y - p.y as f64,
                s.width,
                s.height,
            );
        let changed = i.ignored != ignore;
        i.ignored = ignore;
        (changed, ignore, fit.then_some(i.percent))
    };
    if changed {
        let _ = win.set_ignore_cursor_events(ignore);
    }
    // The rider has two viewports. The generic island fit would squash both.
    if let Some(percent) = fit.filter(|_| label != "ride") {
        let _ = place(&win, &win, percent);
        if label == "desk-tank" {
            save_tank(app, &win, true);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn counter_defaults_follow_pet_scale_but_keep_fishing_size() {
        assert_eq!(scene_percent("coffee", 1.), 74);
        assert_eq!(scene_percent("piano", 1.), 84);
        assert_eq!(scene_percent("piano", 3.), 160);
        assert_eq!(super::scene("piano").unwrap().2, "/src/renderer/piano.html");
        assert_eq!(scene_percent("wok", 1.), 68);
        assert_eq!(scene_percent("coffee", 0.5), 60);
        assert_eq!(scene_percent("wok", 1.5), 102);
        assert_eq!(scene_percent("coffee", 3.), 160);
        assert_eq!(scene_percent("fishing", 1.5), 100);
    }
    #[test]
    fn mask_matches_fractional_dpi_and_negative_origins() {
        let mut mask = vec![0u8; COLS * ROWS / 8];
        mask[0] = 1;
        mask[COLS * ROWS / 8 - 1] = 128;
        for (w, h) in [(536, 446), (670, 558), (804, 669), (340, 283)] {
            assert!(hit(&mask, 0.0, 0.0, w, h));
            assert!(hit(&mask, w as f64 - 0.1, h as f64 - 0.1, w, h));
            assert!(!hit(&mask, w as f64, h as f64, w, h));
            assert!(!hit(&mask, -0.1, 0.1, w, h));
            assert!(!hit(&mask, w as f64 / 2.0, h as f64 / 2.0, w, h));
        }
    }
    #[test]
    fn island_fits_small_work_areas() {
        for area in [
            (0, 0, 1366, 708, 1.5),
            (-1280, -50, 1280, 650, 2.0),
            (0, 0, 2560, 1392, 1.25),
            (20, 4, 420, 520, 1.0),
        ] {
            for (cx, b) in [(-2000, -1000), (10, 10), (500, 450), (3000, 1500)] {
                for percent in [60, 100, 125, 160] {
                    let (p, s) = frame(area, cx, b, percent);
                    assert!(p.x >= area.0 && p.y >= area.1);
                    assert!(
                        p.x + s.width as i32 <= area.0 + area.2
                            && p.y + s.height as i32 <= area.1 + area.3
                    );
                    assert!((s.width as f64 / s.height as f64 - WIDTH / HEIGHT).abs() < 0.006);
                }
            }
        }
    }

    #[test]
    fn scaling_keeps_bottom_center_and_applies_dpi_only_once() {
        for percent in [60, 100, 125, 160] {
            let (p, s) = frame((-2560, 0, 2560, 1440, 1.5), -970, 1250, percent);
            assert_eq!(p.x + s.width as i32 / 2, -970);
            assert_eq!(p.y + s.height as i32, 1250);
            assert_eq!(
                s.width,
                (536.0 * 1.5 * f64::from(percent) / 100.0).round() as u32
            );
        }
    }
}

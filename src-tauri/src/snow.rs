//! Only screen geometry is used for snow. No titles, process lists or screen images.
use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

type Rect = [f64; 4];

#[cfg(any(target_os = "windows", test))]
fn relative_frame(rect: [i32; 4], origin: [f64; 2], scale: f64) -> Rect {
    [
        (rect[0] as f64 - origin[0]) / scale, (rect[1] as f64 - origin[1]) / scale,
        (rect[2] as f64 - origin[0]) / scale, (rect[3] as f64 - origin[1]) / scale,
    ]
}

fn ball_bounds(
    origin: PhysicalPosition<i32>, size: PhysicalSize<u32>, scale: f64, [x,y,radius]: [f64; 3],
) -> Option<(PhysicalPosition<i32>, PhysicalSize<u32>)> {
    if ![x,y,radius,scale].iter().all(|n| n.is_finite()) || scale <= 0.0
        || !(5.0..=24.0).contains(&radius) || x < 0.0 || y < 0.0
        || x * scale > size.width as f64 || y * scale > size.height as f64 {
        return None;
    }
    let x = origin.x + ((x-radius)*scale).round() as i32;
    let y = origin.y + ((y-radius)*scale).round() as i32;
    let side = (radius*2.0*scale).round() as u32;
    Some((PhysicalPosition::new(x,y), PhysicalSize::new(side,side)))
}

#[cfg(target_os = "windows")]
fn window_edges(app: &AppHandle, origin: [f64; 2], scale: f64) -> Vec<Rect> {
    let omit = ["pet", "snow", "snowball"].iter().filter_map(|label| {
        app.get_webview_window(label)?.hwnd().ok().map(|h| h.0 as usize)
    }).collect();
    desktop_edges(omit, origin, scale)
}

#[cfg(target_os = "windows")]
fn desktop_edges(omit: Vec<usize>, origin: [f64; 2], scale: f64) -> Vec<Rect> {
    use windows_sys::Win32::{
        Foundation::{BOOL, HWND, LPARAM, RECT},
        Graphics::Dwm::{DwmGetWindowAttribute, DWMWA_CLOAKED, DWMWA_EXTENDED_FRAME_BOUNDS},
        UI::WindowsAndMessaging::{EnumWindows, GetWindowLongW, GetWindowRect, IsIconic,
            IsWindowVisible, GWL_EXSTYLE, WS_EX_TOOLWINDOW, WS_EX_TRANSPARENT},
    };

    struct Survey { omit: Vec<usize>, frames: Vec<RECT> }
    unsafe extern "system" fn collect(win: HWND, context: LPARAM) -> BOOL {
        let survey = &mut *(context as *mut Survey);
        if survey.omit.contains(&(win as usize)) || IsWindowVisible(win) == 0 || IsIconic(win) != 0 {
            return 1;
        }
        let styles = GetWindowLongW(win, GWL_EXSTYLE) as u32;
        if styles & (WS_EX_TOOLWINDOW | WS_EX_TRANSPARENT) != 0 { return 1; }
        let mut cloaked = 0u32;
        DwmGetWindowAttribute(win, DWMWA_CLOAKED as u32, (&mut cloaked as *mut u32).cast(), 4);
        if cloaked != 0 { return 1; }
        let mut r: RECT = std::mem::zeroed();
        if DwmGetWindowAttribute(win, DWMWA_EXTENDED_FRAME_BOUNDS as u32,
            (&mut r as *mut RECT).cast(), std::mem::size_of::<RECT>() as u32) < 0
            && GetWindowRect(win, &mut r) == 0 { return 1; }
        if r.right - r.left >= 64 && r.bottom - r.top >= 48 { survey.frames.push(r); }
        (survey.frames.len() < 96) as i32
    }

    let mut survey = Survey { omit, frames: Vec::new() };
    // EnumWindows is synchronous. The stack-allocated survey lives until it returns.
    unsafe { EnumWindows(Some(collect), (&mut survey as *mut Survey) as LPARAM); }
    survey.frames.into_iter()
        .map(|r| relative_frame([r.left,r.top,r.right,r.bottom],origin,scale))
        .collect()
}

#[cfg(target_os = "macos")]
fn window_edges(_: &AppHandle, origin: [f64; 2], scale: f64) -> Vec<Rect> {
    use std::ffi::c_void;
    type Ref = *const c_void;
    #[repr(C)]
    #[derive(Default)]
    struct Frame { x: f64, y: f64, w: f64, h: f64 }
    #[link(name = "CoreGraphics", kind = "framework")]
    extern "C" {
        static kCGWindowBounds: Ref;
        static kCGWindowLayer: Ref;
        fn CGWindowListCopyWindowInfo(options: u32, relative_to: u32) -> Ref;
        fn CGRectMakeWithDictionaryRepresentation(dict: Ref, out: *mut Frame) -> bool;
    }
    #[link(name = "CoreFoundation", kind = "framework")]
    extern "C" {
        fn CFArrayGetCount(list: Ref) -> isize;
        fn CFArrayGetValueAtIndex(list: Ref, index: isize) -> Ref;
        fn CFDictionaryGetValue(dict: Ref, key: Ref) -> Ref;
        fn CFNumberGetValue(number: Ref, kind: isize, out: *mut i32) -> i8;
        fn CFRelease(obj: Ref);
    }
    let mut result = Vec::new();
    unsafe {
        // On-screen windows, excluding desktop elements, in front-to-back order.
        let list = CGWindowListCopyWindowInfo(1 | 16, 0);
        if list.is_null() { return result; }
        for index in 0..CFArrayGetCount(list).min(128) {
            let info = CFArrayGetValueAtIndex(list, index);
            let layer = CFDictionaryGetValue(info, kCGWindowLayer);
            let mut level = 0;
            if layer.is_null() || CFNumberGetValue(layer, 3, &mut level) == 0 || level != 0 { continue; }
            let bounds = CFDictionaryGetValue(info, kCGWindowBounds);
            let mut f = Frame::default();
            if bounds.is_null() || !CGRectMakeWithDictionaryRepresentation(bounds, &mut f)
                || f.w < 64.0 || f.h < 48.0 { continue; }
            let x = f.x - origin[0] / scale;
            let y = f.y - origin[1] / scale;
            result.push([x, y, x + f.w, y + f.h]);
        }
        CFRelease(list);
    }
    result
}

#[cfg(target_os = "linux")]
fn window_edges(_: &AppHandle, origin: [f64; 2], scale: f64) -> Vec<Rect> {
    use x11rb::{connection::Connection, protocol::xproto::{AtomEnum, ConnectionExt, MapState}};
    let mut frames = Vec::new();
    let Ok((conn, index)) = x11rb::connect(None) else { return frames };
    let root = conn.setup().roots[index].root;
    let atom = |s: &[u8]| conn.intern_atom(true, s).ok()?.reply().ok().map(|r| r.atom);
    let Some(stacking) = atom(b"_NET_CLIENT_LIST_STACKING") else { return frames };
    let Ok(windows) = conn.get_property(false, root, stacking, AtomEnum::WINDOW, 0, 512) else { return frames };
    let Ok(list) = windows.reply() else { return frames };
    let Some(items) = list.value32() else { return frames };
    let extents = atom(b"_NET_FRAME_EXTENTS");
    for id in items.collect::<Vec<_>>().into_iter().rev().take(80) {
        let Ok(attr) = conn.get_window_attributes(id) else { continue };
        let Ok(geo) = conn.get_geometry(id) else { continue };
        let Ok(offset) = conn.translate_coordinates(id, root, 0, 0) else { continue };
        let (Ok(a), Ok(g), Ok(p)) = (attr.reply(), geo.reply(), offset.reply()) else { continue };
        if a.map_state != MapState::VIEWABLE || g.width < 64 || g.height < 48 || a.override_redirect { continue; }
        let border = extents.and_then(|key| conn.get_property(false, id, key, AtomEnum::CARDINAL, 0, 4)
            .ok()?.reply().ok()?.value32()?.nth(2)).unwrap_or(0);
        if border == 0 { continue; } // Ignore frameless tools and the snow overlay.
        let x = (p.dst_x as f64 - origin[0]) / scale;
        let y = (p.dst_y as f64 - origin[1]) / scale;
        frames.push([x, y - border as f64 / scale, x + g.width as f64 / scale, y + g.height as f64 / scale]);
    }
    frames
}

#[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
fn window_edges(_: &AppHandle, _: [f64; 2], _: f64) -> Vec<Rect> { Vec::new() }

#[tauri::command]
pub async fn pet_snow_windows(app: AppHandle, window: WebviewWindow) -> Vec<Rect> {
    if window.label() != "pet" { return Vec::new(); }
    let Some(layer) = app.get_webview_window("snow") else { return Vec::new() };
    if !layer.is_visible().unwrap_or(false) { return Vec::new(); }
    let (Ok(pos), Ok(dpr)) = (layer.inner_position(), layer.scale_factor()) else { return Vec::new() };
    window_edges(&app, [pos.x as f64, pos.y as f64], dpr)
}

// Transparent CSS corners still receive native clicks. Clip the actual HWND
// in physical pixels, including after a move to a monitor with different DPI.
#[cfg(target_os = "windows")]
fn clip_ball(handle: windows_sys::Win32::Foundation::HWND, extent: PhysicalSize<u32>) -> bool {
    use windows_sys::Win32::Graphics::Gdi::{CreateEllipticRgn, DeleteObject, SetWindowRgn};
    unsafe {
        let circle = CreateEllipticRgn(0, 0, extent.width as i32, extent.height as i32);
        if circle.is_null() { return false; }
        if SetWindowRgn(handle, circle, 1) == 0 {
            DeleteObject(circle);
            return false;
        }
        // SetWindowRgn takes ownership on success.
        true
    }
}

// The fullscreen layer ALWAYS ignores the cursor. A separate, non-activating
// target no bigger than the ball can capture a long press without blocking the desktop.
#[tauri::command]
pub async fn pet_snow_ball(app: AppHandle, window: WebviewWindow, ball: Option<[f64; 3]>) -> Result<(), String> {
    if window.label() != "pet" { return Err("Unexpected window".into()); }
    let old = app.get_webview_window("snowball");
    let layer = app.get_webview_window("snow").filter(|w| w.is_visible().unwrap_or(false));
    let (Some(layer), Some([x, y, radius])) = (layer, ball) else {
        if let Some(win) = old { let _ = win.hide(); }
        return Ok(());
    };
    let pos = layer.inner_position().map_err(|e| e.to_string())?;
    let size = layer.inner_size().map_err(|e| e.to_string())?;
    let scale = layer.scale_factor().map_err(|e| e.to_string())?;
    let Some((origin,extent)) = ball_bounds(pos,size,scale,[x,y,radius]) else {
        if let Some(win) = old { let _ = win.hide(); }
        return Err("Invalid snowball bounds".into());
    };
    let target = match old {
        Some(win) => win,
        None => WebviewWindowBuilder::new(&app, "snowball", WebviewUrl::App("/src/renderer/snowball.html".into()))
            .title("毛桃 · 雪球").transparent(true).decorations(false)
            .visible(false).focused(false).focusable(false).shadow(false)
            .inner_size(20.0, 20.0).skip_taskbar(true).always_on_top(true).resizable(false)
            .build().map_err(|e| e.to_string())?,
    };
    if target.outer_position().ok() != Some(origin) { target.set_position(origin).map_err(|e| e.to_string())?; }
    if target.inner_size().ok() != Some(extent) { target.set_size(extent).map_err(|e| e.to_string())?; }
    #[cfg(target_os = "windows")]
    if !target.hwnd().is_ok_and(|hwnd| clip_ball(hwnd.0, extent)) {
        let _ = target.hide();
        return Err("Could not clip snow input to the visible ball".into());
    }
    if !target.is_visible().unwrap_or(false) { target.show().map_err(|e| e.to_string())?; }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn window_and_ball_use_the_same_monitor_origin_and_dpi() {
        let rect = relative_frame([-1770,-30,-1290,450], [-1920.,-180.], 1.5);
        assert_eq!(rect, [100.,100.,420.,420.]);
        let pos = PhysicalPosition::new(-1920,-180);
        let display = PhysicalSize::new(1920,1080);
        let (target,size) = ball_bounds(pos,display,1.5,[100.,90.,10.]).unwrap();
        assert_eq!(target, PhysicalPosition::new(-1785,-60));
        assert_eq!(size, PhysicalSize::new(30,30));
        assert_eq!(target.y + size.height as i32, -30);
    }

    #[test]
    fn fractional_dpi_keeps_grabs_inside_one_pixel_of_the_rendered_center() {
        for dpi in [1., 1.25, 1.5, 1.75, 2., 2.5] {
            for radius in [6.4, 13.7, 21.] {
                let anchor = PhysicalPosition::new(-1920,-832);
                let display = PhysicalSize::new(1920,1080);
                let (p,s) = ball_bounds(anchor, display, dpi, [154.25,89.87,radius]).unwrap();
                assert!(((p.x-anchor.x) as f64 + s.width as f64 / 2. - dpi * 154.25).abs()<1.);
                assert!(((p.y-anchor.y) as f64 + s.height as f64 / 2. - dpi * 89.87).abs()<1.);
            }
        }
    }

    // This requires an interactive desktop, so opt in explicitly on a Windows host.
    #[cfg(target_os = "windows")]
    #[test]
    #[ignore = "requires an interactive Windows desktop"]
    fn real_window_edge_tracks_visibility_position_and_exclusions() {
        use std::ptr::null_mut;
        use windows_sys::Win32::UI::WindowsAndMessaging::{
            CreateWindowExW, DestroyWindow, SetWindowPos, ShowWindow, SWP_NOACTIVATE,
            SW_SHOWNOACTIVATE, SW_HIDE, WS_EX_NOACTIVATE, WS_POPUP,
        };
        let class: Vec<u16> = "STATIC\0".encode_utf16().collect();
        // A non-activating, off-screen window, without touching any user's window.
        let check = |omit, x:f64, y:f64| desktop_edges(omit, [0.,0.], 1.)
            .iter().any(|r| (r[0]-x).abs() < 2. && (r[1]-y).abs() < 2.);
        unsafe {
            let win = CreateWindowExW(WS_EX_NOACTIVATE, class.as_ptr(), std::ptr::null(),
                WS_POPUP, -14123, -14231, 216, 130, null_mut(), null_mut(), null_mut(), std::ptr::null());
            assert!(!win.is_null());
            ShowWindow(win, SW_SHOWNOACTIVATE);
            let shown = check(vec![], -14123., -14231.);
            let omitted = !check(vec![win as usize], -14123., -14231.);
            SetWindowPos(win, null_mut(), -14105, -14200, 220, 150, SWP_NOACTIVATE);
            let moved = check(vec![], -14105., -14200.) && !check(vec![], -14123., -14231.);
            use windows_sys::Win32::Graphics::Gdi::{CreateRectRgn, DeleteObject, GetWindowRgn, PtInRegion};
            let clipped = clip_ball(win, PhysicalSize::new(32,32));
            let region = CreateRectRgn(0,0,0,0);
            let hit = !region.is_null() && GetWindowRgn(win, region) > 0
                && PtInRegion(region, 16, 16) != 0 && PtInRegion(region, 1, 1) == 0
                && PtInRegion(region, 31, 31) == 0 && PtInRegion(region, 33, 16) == 0;
            DeleteObject(region);
            ShowWindow(win, SW_HIDE);
            let hidden = !check(vec![], -14105., -14200.);
            DestroyWindow(win);
            assert!(clipped && hit, "transparent corners must never receive a click");
            assert!(shown && omitted && moved && hidden,
                "shown={shown} omitted={omitted} moved={moved} hidden={hidden}");
        }
    }

    #[test]
    fn invalid_snowball_does_not_create_a_hit_window() {
        for ball in [[f64::NAN,1.,6.],[5.,1.,25.],[-10.,5.,12.],[1000.,600.,9.]] {
            assert!(ball_bounds(PhysicalPosition::new(0,0),PhysicalSize::new(1600,1200),2.,ball).is_none());
        }
    }
}

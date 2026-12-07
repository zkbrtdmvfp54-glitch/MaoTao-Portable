use tauri::WebviewWindow;

pub fn rect_overlap_area(
    ax: i32,
    ay: i32,
    aw: u32,
    ah: u32,
    bx: i32,
    by: i32,
    bw: u32,
    bh: u32,
) -> u128 {
    let left = (ax as i64).max(bx as i64);
    let top = (ay as i64).max(by as i64);
    let right = (ax as i64 + aw as i64).min(bx as i64 + bw as i64);
    let bottom = (ay as i64 + ah as i64).min(by as i64 + bh as i64);
    if right <= left || bottom <= top {
        return 0;
    }
    ((right - left) as u128) * ((bottom - top) as u128)
}

fn work_area_distance_squared(
    cursor_x: i64,
    cursor_y: i64,
    x: i32,
    y: i32,
    width: u32,
    height: u32,
) -> u128 {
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

pub fn monitor_work_area_at(win: &WebviewWindow, x: f64, y: f64) -> (i32, i32, i32, i32, f64) {
    let monitors = win.available_monitors().unwrap_or_default();
    let cursor_x = x.round() as i64;
    let cursor_y = y.round() as i64;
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
        (0, 0, 1920, 1080, 1.0)
    }
}

pub fn monitor_work_area_for_rect(
    win: &WebviewWindow,
    x: i32,
    y: i32,
    width: u32,
    height: u32,
) -> (i32, i32, i32, i32, f64) {
    let monitors = win.available_monitors().unwrap_or_default();
    let monitor = monitors.iter().max_by_key(|monitor| {
        let area = monitor.work_area();
        rect_overlap_area(
            x,
            y,
            width,
            height,
            area.position.x,
            area.position.y,
            area.size.width,
            area.size.height,
        )
    });
    if let Some(monitor) = monitor {
        let area = monitor.work_area();
        if rect_overlap_area(
            x,
            y,
            width,
            height,
            area.position.x,
            area.position.y,
            area.size.width,
            area.size.height,
        ) > 0
        {
            return (
                area.position.x,
                area.position.y,
                area.size.width as i32,
                area.size.height as i32,
                monitor.scale_factor(),
            );
        }
    }
    monitor_work_area_at(
        win,
        x as f64 + width as f64 * 0.5,
        y as f64 + height as f64 * 0.5,
    )
}

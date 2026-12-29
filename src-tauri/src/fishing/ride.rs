//! Riding is a pet scene with a moving, transparent viewport and a second
//! 16:9 viewport. The main scene owner still handles focus, masks and restore.
use super::{fishing_mask, monitor_work_area_for_rect, slot, AppState, Area, COLS, ROWS};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewWindow};

type Pos = PhysicalPosition<i32>;
type Size = PhysicalSize<u32>;

pub(super) struct Motion {
    origin: Option<Pos>,
    dir: i8,
    last: Instant,
    stopped_until: Instant,
    fraction: f64,
}

impl Motion {
    pub(super) fn new() -> Self {
        let now = Instant::now();
        Self {
            origin: None,
            dir: 1,
            last: now,
            stopped_until: now + Duration::from_millis(450),
            fraction: 0.,
        }
    }

    fn step(&mut self, now: Instant, held: bool, area: Area, p: Pos, size: Size) -> (Pos, i8, f64) {
        let dt = now
            .saturating_duration_since(self.last)
            .as_secs_f64()
            .min(0.08);
        self.last = now;
        if held {
            self.stopped_until = now + Duration::from_millis(570);
        }
        if now < self.stopped_until || self.origin.is_some() {
            return (p, self.dir, 0.);
        }
        let limit = (area.0 + area.2 - size.width as i32).max(area.0);
        let speed = 64.0 * area.4;
        let distance = self.fraction + dt * speed * self.dir as f64;
        self.fraction = distance - distance.round();
        let proposed = p.x + distance.round() as i32;
        let x = proposed.clamp(area.0, limit);
        if x != proposed {
            self.dir = if proposed < area.0 { 1 } else { -1 };
            self.stopped_until = now + Duration::from_millis(550);
            self.fraction = 0.;
        }
        let y =
            p.y.clamp(area.1, (area.1 + area.3 - size.height as i32).max(area.1));
        (Pos::new(x, y), self.dir, (x - p.x) as f64 / area.4)
    }
}

fn require_rider(win: &WebviewWindow) -> Result<(), String> {
    if win.label() == "ride" {
        Ok(())
    } else {
        Err("请在骑行窗口操作".into())
    }
}

fn current(win: &WebviewWindow) -> Result<(Pos, Size, Area), String> {
    let p = win.outer_position().map_err(|e| e.to_string())?;
    let size = win.inner_size().map_err(|e| e.to_string())?;
    let area = monitor_work_area_for_rect(win, p.x, p.y, size.width, size.height);
    Ok((p, size, area))
}

fn frame(a: Area, race: bool, saved: Option<Pos>, center: i32, bottom: i32) -> (Pos, Size) {
    let (left, top, w, h, dpi) = a;
    let (w, h) = (w.max(1), h.max(1));
    let (aw, ah, margin) = if race {
        (1088., 612., 0.93)
    } else {
        (244., 226., 1.)
    };
    let s = dpi.min(w as f64 * margin / aw).min(h as f64 * margin / ah);
    let mut x = ((aw * s).round() as i32).clamp(1, w);
    let mut y = ((ah * s).round() as i32).clamp(1, h);
    if race && x >= 16 && y >= 9 {
        let unit = (x / 16).min(y / 9);
        x = unit * 16;
        y = unit * 9;
    }
    let anchor = if race {
        Pos::new(left + (w - x) / 2, top + (h - y) / 2)
    } else {
        saved.unwrap_or_else(|| Pos::new(center - x / 2, bottom - y))
    };
    let pos = Pos::new(
        anchor.x.clamp(left, left + w - x),
        anchor.y.clamp(top, top + h - y),
    );
    (pos, Size::new(x as u32, y as u32))
}

fn apply(window: &WebviewWindow, (pos, size): (Pos, Size)) -> Result<(), String> {
    window.set_size(size).map_err(|e| e.to_string())?;
    window.set_position(pos).map_err(|e| e.to_string())
}

pub(super) fn place_initial(window: &WebviewWindow, pet: &WebviewWindow) -> Result<(), String> {
    let (p, size, area) = current(pet)?;
    apply(
        window,
        frame(
            area,
            false,
            None,
            p.x + size.width as i32 / 2,
            p.y + size.height as i32,
        ),
    )
}

// Do not hold AppState while calling a window API: a move can dispatch
// WindowEvent::Moved immediately and its callback also acquires AppState.
#[tauri::command]
pub(crate) fn ride_layout(
    app: AppHandle,
    window: WebviewWindow,
    racing: bool,
) -> Result<(), String> {
    require_rider(&window)?;
    let (p, size, area) = current(&window)?;
    let place = {
        let state = app.state::<AppState>();
        let mut g = state.0.lock().map_err(|_| "场景不可用")?;
        let scene = slot(&mut g, "ride").ok_or("骑行已经结束")?;
        let motion = scene.ride.as_mut().ok_or("骑行未就绪")?;
        if racing == motion.origin.is_some() {
            return Ok(());
        }
        let saved = motion.origin.take();
        if racing {
            motion.origin = Some(p);
            scene.mask.fill(255);
        } else {
            scene.mask.fill(0);
        }
        scene.held = false;
        motion.last = Instant::now();
        motion.stopped_until = motion.last + Duration::from_millis(420);
        motion.fraction = 0.;
        frame(
            area,
            racing,
            saved,
            p.x + size.width as i32 / 2,
            p.y + size.height as i32,
        )
    };
    window.hide().map_err(|e| e.to_string())?;
    apply(&window, place)
}

#[tauri::command]
pub(crate) fn ride_present(app: AppHandle, window: WebviewWindow) -> Result<(), String> {
    require_rider(&window)?;
    let racing = {
        let state = app.state::<AppState>();
        let mut g = state.0.lock().map_err(|_| "场景不可用")?;
        slot(&mut g, "ride")
            .and_then(|i| i.ride.as_ref())
            .ok_or("骑行未就绪")?
            .origin
            .is_some()
    };
    window.show().map_err(|e| e.to_string())?;
    if racing {
        window.set_focus().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub(crate) fn ride_cruise(
    app: AppHandle,
    window: WebviewWindow,
    mask: Vec<u8>,
    held: bool,
) -> Result<(i8, f64, bool), String> {
    require_rider(&window)?;
    if mask.len() != COLS * ROWS / 8 || mask.iter().all(|b| *b == 0) {
        return Err("骑行轮廓无效".into());
    }
    // Submit the real first silhouette to the shared scene lifecycle.
    // A late ride frame must never replace the race's full rectangular mask.
    let state = app.state::<AppState>();
    let pending = state.0.lock().map_err(|_| "场景不可用")?.pending_scene == Some("ride");
    if pending {
        fishing_mask(app.clone(), window.clone(), mask)?;
    } else {
        let mut g = state.0.lock().map_err(|_| "场景不可用")?;
        let scene = slot(&mut g, "ride").ok_or("骑行已经结束")?;
        if scene.ride.as_ref().is_some_and(|r| r.origin.is_some()) {
            return Ok((1, 0., false));
        }
        scene.mask = mask;
    }
    let (p, size, area) = current(&window)?;
    let c = window.cursor_position().map_err(|e| e.to_string())?;
    let over = (0.0..size.width as f64).contains(&(c.x - p.x as f64))
        && (0.0..size.height as f64).contains(&(c.y - p.y as f64));
    let (dest, dir, dist) = {
        let mut g = state.0.lock().map_err(|_| "场景不可用")?;
        let scene = slot(&mut g, "ride").ok_or("骑行已经结束")?;
        let motion = scene.ride.as_mut().ok_or("骑行未就绪")?;
        if motion.origin.is_some() {
            return Ok((motion.dir, 0., false));
        }
        scene.held = held;
        motion.step(Instant::now(), over || held, area, p, size)
    };
    if p != dest {
        window.set_position(dest).map_err(|e| e.to_string())?;
    }
    Ok((dir, dist, over || held))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn compact_ride_and_track_fit_the_monitor() {
        for dpi in [1., 1.25, 1.5, 2., 2.5] {
            for (w, h) in [(1366, 720), (640, 420), (2560, 1440)] {
                let a = (-w, -87, w, h, dpi);
                let (pos, dim) = frame(a, false, None, -w / 2, 499);
                assert!(pos.y >= -87 && pos.y + dim.height as i32 <= h - 87);
                let (back, _) = frame(a, false, Some(pos), 0, 0);
                assert_eq!(pos, back);
                let (x, z) = frame(a, true, Some(pos), 0, 0);
                assert!(
                    x.x >= -w
                        && x.x + z.width as i32 <= 0
                        && x.y >= -87
                        && x.y + z.height as i32 <= h - 87
                );
                assert_eq!(z.width * 9, z.height * 16);
            }
        }
    }
    #[test]
    fn desk_ride_stops_on_hover_turns_at_edge_and_parks_for_racing() {
        let mut r = Motion::new();
        let start = r.last;
        let a = (-1920, 0, 1920, 1000, 1.25);
        let pos = Pos::new(-305, 200);
        let size = Size::new(305, 283);
        let at = |ms| start + Duration::from_millis(ms);
        assert_eq!(r.step(at(500), true, a, pos, size), (pos, 1, 0.));
        assert_eq!(r.step(at(800), false, a, pos, size), (pos, 1, 0.));
        assert_eq!(r.step(at(1200), false, a, pos, size), (pos, -1, 0.));
        assert!(r.step(at(1800), false, a, pos, size).0.x < pos.x);
        r.origin = Some(pos);
        assert_eq!(r.step(at(2400), false, a, pos, size), (pos, -1, 0.));
    }
}

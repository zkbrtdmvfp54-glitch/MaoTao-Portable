//! Relay a mouse position only to the pet that explicitly armed fireworks.
use serde_json::{json, Value};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, WebviewWindow};

#[derive(Default)]
struct Round {
    session: u32,
    fireworks: bool,
}
impl Round {
    fn update(&mut self, op: &str, token: u32, flag: u32) -> Result<Value, String> {
        match op {
            "open" if token != 0 => {
                *self = Self { session: token, fireworks: false };
                Ok(json!({"status":"open"}))
            }
            _ if self.session != token || token == 0 => Err("爪炮已收起".into()),
            "close" => {
                *self = Self::default();
                Ok(Value::Null)
            }
            "fireworks" if flag <= 1 => {
                self.fireworks = flag == 1;
                Ok(json!({"status":"fireworks","enabled":self.fireworks,
                    "global":crate::input_hook::is_active()}))
            }
            _ => Err("无效的爪炮操作".into()),
        }
    }
}

#[derive(Default)]
pub(super) struct Cannon(Mutex<Round>);

pub(super) fn cancel(app: &AppHandle) {
    if let Ok(mut round) = app.state::<Cannon>().0.lock() {
        *round = Round::default();
    }
}

pub(super) fn point_shot(app: &AppHandle, point: Option<[f64; 2]>) {
    let token = match app.state::<Cannon>().0.lock() {
        Ok(r) if r.fireworks && r.session != 0 => r.session,
        _ => return,
    };
    let point = point.or_else(|| app.cursor_position().ok().map(|p| [p.x, p.y]));
    if let Some(point) = point {
        let _ = app.emit_to("pet", "pet:cannon-point", json!({"token":token,"point":point}));
    }
}

#[tauri::command]
pub(super) fn pet_cannon(
    app: AppHandle, window: WebviewWindow, op: String, token: u32, id: u32,
) -> Result<Value, String> {
    if window.label() != "pet" {
        return Err("请从桌宠打开爪炮".into());
    }
    app.state::<Cannon>().0.lock().map_err(|_| "爪炮暂不可用")?.update(&op, token, id)
}

#[cfg(test)]
mod tests {
    use super::Round;
    #[test]
    fn only_active_fireworks_may_receive_points() {
        let mut r = Round::default();
        assert!(r.update("fireworks", 0, 1).is_err());
        r.update("open", 12, 0).unwrap();
        for op in ["aim", "pick", "drop", "impact"] {
            assert!(r.update(op, 12, 1).is_err());
        }
        r.update("fireworks", 12, 1).unwrap();
        assert!(r.fireworks);
        r.update("open", 13, 0).unwrap();
        assert!(!r.fireworks);
        assert!(r.update("fireworks", 12, 1).is_err());
        r.update("fireworks", 13, 1).unwrap();
        assert!(r.update("close", 12, 0).is_err());
        r.update("close", 13, 0).unwrap();
        assert!(!r.fireworks);
    }
}

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize)]
struct OwnerState {
    active: String,
    stack: Vec<String>,
}

fn state_path() -> PathBuf {
    let root = if cfg!(target_os = "windows") {
        std::env::var_os("APPDATA")
            .map(PathBuf::from)
            .unwrap_or_else(|| {
                std::env::var_os("USERPROFILE")
                    .map(PathBuf::from)
                    .unwrap_or_else(std::env::temp_dir)
                    .join("AppData")
                    .join("Roaming")
            })
    } else if cfg!(target_os = "macos") {
        std::env::var_os("HOME")
            .map(PathBuf::from)
            .unwrap_or_else(std::env::temp_dir)
            .join("Library")
            .join("Application Support")
    } else {
        std::env::var_os("XDG_CONFIG_HOME")
            .map(PathBuf::from)
            .unwrap_or_else(|| {
                std::env::var_os("HOME")
                    .map(PathBuf::from)
                    .unwrap_or_else(std::env::temp_dir)
                    .join(".config")
            })
    };
    root.join("MAOTAO").join("active-game.json")
}

fn read_state() -> OwnerState {
    fs::read_to_string(state_path())
        .ok()
        .and_then(|data| serde_json::from_str::<OwnerState>(&data).ok())
        .unwrap_or_else(|| OwnerState {
            active: "keyboard".into(),
            stack: vec!["keyboard".into()],
        })
}

fn write_state(state: &OwnerState) {
    let path = state_path();
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(data) = serde_json::to_string(state) {
        let _ = fs::write(path, data);
    }
}

pub fn activate(id: &str) {
    if !matches!(id, "keyboard" | "wok" | "pizza") {
        return;
    }
    let mut state = read_state();
    state.stack.retain(|value| value != id);
    state.stack.push(id.to_owned());
    state.active = id.to_owned();
    write_state(&state);
}

pub fn deactivate(id: &str) {
    if !matches!(id, "keyboard" | "wok" | "pizza") {
        return;
    }
    let mut state = read_state();
    state.stack.retain(|value| value != id);
    if state.active == id {
        state.active = state
            .stack
            .last()
            .cloned()
            .unwrap_or_else(|| "keyboard".into());
    }
    if state.stack.is_empty() {
        state.stack.push("keyboard".into());
    }
    write_state(&state);
}

pub fn is_active(id: &str) -> bool {
    read_state().active == id
}

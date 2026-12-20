//! One deliberate shot, one desktop file. The WebView never supplies a path.
//! Paths enter via the native picker, a native drop, or Windows desktop hit
//! testing. Only the small, short-lived approval ID crosses the IPC boundary.
use serde_json::{json, Value};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
    time::{Duration, Instant, SystemTime},
};
use tauri::{AppHandle, Emitter, Manager, WebviewWindow};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};

#[cfg(windows)]
mod win;

const SINGLE: &str = "请选桌面上的单个文件";
const CHANGED: &str = "文件已变化，请重新选择";
const NOT_READY: &str = "这次发射已取消";
const FAILED: &str = "未确认回收成功，请检查文件和回收站";
const PERMIT_LIFE: Duration = Duration::from_secs(12);
type Reply<T> = Result<T, &'static str>;

#[derive(PartialEq, Debug, Clone)]
struct Target {
    path: PathBuf,
    len: u64,
    modified: SystemTime,
    key: (u64, u64),
}
impl Target {
    fn inspect(desktop: &Path, path: &Path) -> Reply<Self> {
        if !path.is_absolute()
            || path
                .components()
                .any(|c| matches!(c, std::path::Component::ParentDir))
        {
            return Err(SINGLE);
        }
        let name = path.file_name().and_then(|v| v.to_str()).ok_or(SINGLE)?;
        if name.starts_with('.')
            || name.eq_ignore_ascii_case("desktop.ini")
            || name.eq_ignore_ascii_case("thumbs.db")
            || name.contains(':')
            || name.chars().any(|c| {
                c.is_control() || matches!(c,'\u{202a}'..='\u{202e}'|'\u{2066}'..='\u{2069}')
            })
        {
            return Err("不能瞄准隐藏文件或系统文件");
        }
        let base = fs::canonicalize(desktop).map_err(|_| SINGLE)?;
        let parent = path.parent().ok_or(SINGLE)?;
        if fs::canonicalize(parent).map_err(|_| SINGLE)? != base {
            return Err(SINGLE);
        }
        // Rebuild from the OS-supplied desktop and the single final component.
        let path = desktop.join(name);
        let meta = fs::symlink_metadata(&path).map_err(|_| CHANGED)?;
        if !meta.file_type().is_file() || meta.file_type().is_symlink() {
            return Err(SINGLE);
        }
        #[cfg(windows)]
        let key = win::identity(&path, &meta)?;
        #[cfg(unix)]
        let key = {
            use std::os::unix::fs::MetadataExt;
            (meta.dev(), meta.ino())
        };
        Ok(Self {
            path,
            len: meta.len(),
            modified: meta.modified().map_err(|_| CHANGED)?,
            key,
        })
    }
    fn check(&self, desktop: &Path) -> Reply<()> {
        if Self::inspect(desktop, &self.path).as_ref() != Ok(self) {
            return Err(CHANGED);
        }
        Ok(())
    }
    fn recycle(self, desktop: &Path) -> Reply<()> {
        self.check(desktop)?;
        #[cfg(windows)]
        return win::recycle(&self, desktop);
        #[cfg(target_os = "macos")]
        {
            use objc2_foundation::{NSFileManager, NSString, NSURL};
            let url = NSURL::fileURLWithPath_isDirectory(
                &NSString::from_str(self.path.to_str().ok_or(SINGLE)?),
                false,
            );
            NSFileManager::defaultManager()
                .trashItemAtURL_resultingItemURL_error(&url, None)
                .map_err(|_| FAILED)
        }
        #[cfg(target_os = "linux")]
        {
            use gio::prelude::FileExt;
            gio::File::for_path(&self.path)
                .trash(None::<&gio::Cancellable>)
                .map_err(|_| FAILED)
        }
    }
}

struct Approval {
    id: u32,
    at: Instant,
    target: Target,
}
#[derive(Default)]
struct Round {
    session: u32,
    busy: bool,
    fireworks: bool,
    dropped: Option<(u32, PathBuf)>,
    approval: Option<Approval>,
}
impl Round {
    fn switch_fireworks(&mut self, enabled: bool) -> Reply<()> {
        if self.busy || self.approval.is_some() {
            return Err(NOT_READY);
        }
        self.dropped = None;
        self.fireworks = enabled;
        Ok(())
    }
    fn take(&mut self, session: u32, id: u32) -> Reply<Target> {
        if session != self.session
            || session == 0
            || self.fireworks
            || self.approval.as_ref().map(|a| a.id) != Some(id)
        {
            return Err(NOT_READY);
        }
        let approval = self.approval.take().ok_or(NOT_READY)?;
        if approval.at.elapsed() > PERMIT_LIFE {
            return Err("瞄准已超时，请重选");
        }
        Ok(approval.target)
    }
}
#[derive(Default)]
pub(super) struct Cannon(Mutex<Round>);
fn round(app: &AppHandle) -> Reply<std::sync::MutexGuard<'_, Round>> {
    app.state::<Cannon>()
        .inner()
        .0
        .lock()
        .map_err(|_| NOT_READY)
}
pub(super) fn cancel(app: &AppHandle) {
    if let Ok(mut r) = round(app) {
        *r = Round::default()
    }
}
// Only the active pet can opt into point shots. There is no file lookup,
// dialog, or recycle ticket on this path. Local clicks use DOM coordinates.
pub(super) fn point_shot(app: &AppHandle, point: Option<[f64; 2]>) {
    let token = match round(app) {
        Ok(r) if r.fireworks && r.session != 0 => r.session,
        _ => return,
    };
    let point = point.or_else(|| {
        app.cursor_position().ok().map(|p| [p.x, p.y])
    });
    if let Some(point) = point {
        let _ = app.emit_to("pet", "pet:cannon-point", json!({"token":token,"point":point}));
    }
}
pub(super) fn dropped(app: &AppHandle, paths: &[PathBuf]) {
    let Ok(mut r) = round(app) else { return };
    if r.session == 0 || r.fireworks || r.busy || r.approval.is_some() {
        return;
    }
    let token = r.session;
    let id = fastrand::u32(1..);
    r.dropped = match paths {
        [one] => Some((id, one.clone())),
        _ => None,
    };
    drop(r);
    let _ = app.emit_to("pet", "pet:cannon-drop", json!({"token":token,"id":id}));
}

fn prepare(
    app: &AppHandle,
    window: &WebviewWindow,
    desktop: &Path,
    token: u32,
    op: &str,
    dropped: Option<PathBuf>,
) -> Reply<Value> {
    let path = match op {
        "drop" => dropped.ok_or(SINGLE)?,
        "pick" => {
            let file = app
                .dialog()
                .file()
                .set_directory(desktop)
                .set_title("果冻爪炮 · 选一个桌面文件")
                .set_parent(window)
                .blocking_pick_file();
            let Some(file) = file else {
                return Ok(json!({"status":"cancel"}));
            };
            file.into_path().map_err(|_| SINGLE)?
        }
        "aim" => {
            #[cfg(windows)]
            {
                let pos = window.cursor_position().map_err(|_| NOT_READY)?;
                let Some(path) = win::hit([pos.x.round() as i32, pos.y.round() as i32]) else {
                    return Ok(json!({"status":"empty"}));
                };
                path
            }
            #[cfg(not(windows))]
            return Ok(json!({"status":"empty"}));
        }
        _ => return Err(NOT_READY),
    };
    let target = Target::inspect(desktop, &path)?;
    let current = round(app)?.session;
    if current != token
        || !window.is_visible().unwrap_or(false)
        || window.is_minimized().unwrap_or(true)
    {
        return Err(NOT_READY);
    }
    let name = target
        .path
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or(SINGLE)?
        .to_owned();
    let shortcut = if name.to_lowercase().ends_with(".lnk") {
        "\n只回收快捷方式。"
    } else {
        ""
    };
    let ok = app
        .dialog()
        .message(format!(
            "把这个桌面文件移入回收站？\n\n「{name}」\n\n爪弹命中时才会回收。{shortcut}"
        ))
        .title("毛桃 · 果冻爪炮")
        .parent(window)
        .kind(MessageDialogKind::Warning)
        .buttons(MessageDialogButtons::OkCancelCustom(
            "发射并回收".into(),
            "取消".into(),
        ))
        .blocking_show();
    if !ok {
        return Ok(json!({"status":"cancel"}));
    }
    target.check(desktop)?;
    #[cfg(windows)]
    let point = win::icon(&target.path);
    #[cfg(not(windows))]
    let point: Option<[i32; 2]> = None;
    let mut r = round(app)?;
    if r.session != token {
        return Err(NOT_READY);
    }
    let id = fastrand::u32(1..);
    r.approval = Some(Approval {
        id,
        at: Instant::now(),
        target,
    });
    Ok(json!({"status":"ready","id":id,"name":name,"point":point}))
}
fn command(app: &AppHandle, window: &WebviewWindow, op: &str, token: u32, id: u32) -> Reply<Value> {
    if token == 0 || window.label() != "pet" {
        return Err(NOT_READY);
    }
    let mut r = round(app)?;
    if op == "open" {
        *r = Round {
            session: token,
            ..Default::default()
        };
        return Ok(json!({"status":"open","aim":cfg!(windows)}));
    }
    if token != r.session {
        return Err(NOT_READY);
    }
    if op == "close" {
        *r = Round::default();
        return Ok(Value::Null);
    }
    if op == "disarm" {
        r.approval = None;
        r.dropped = None;
        return Ok(Value::Null);
    }
    if op == "fireworks" {
        r.switch_fireworks(id == 1)?;
        return Ok(json!({"status":"fireworks","enabled":r.fireworks,
            "global":crate::input_hook::is_active()}));
    }
    if r.fireworks {
        return Err(NOT_READY);
    }
    let desktop = app.path().desktop_dir().map_err(|_| SINGLE)?;
    if r.busy {
        return Err("请先完成这次发射");
    }
    if op == "impact" {
        drop(r);
        // Visibility queries may synchronously hop onto the window thread.
        // Leave the lock free so hide_pet can revoke a pending shot.
        let visible =
            window.is_visible().unwrap_or(false) && !window.is_minimized().unwrap_or(true);
        let target = round(app)?.take(token, id)?;
        if !visible {
            return Err(NOT_READY);
        }
        target.recycle(&desktop)?;
        return Ok(json!({"status":"recycled"}));
    }
    let dropped = r
        .dropped
        .take()
        .filter(|(n, _)| *n == id)
        .map(|(_, path)| path);
    r.busy = true;
    r.approval = None;
    drop(r);
    let result = prepare(app, window, &desktop, token, op, dropped);
    let mut r = round(app)?;
    if r.session == token {
        r.busy = false
    }
    result
}

#[tauri::command]
pub(super) async fn pet_cannon(
    app: AppHandle,
    window: WebviewWindow,
    op: String,
    token: u32,
    id: u32,
) -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(move || command(&app, &window, &op, token, id))
        .await
        .map_err(|_| NOT_READY.to_owned())?
        .map_err(str::to_owned)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn fixture() -> (PathBuf, PathBuf) {
        let desktop = std::env::temp_dir().join(format!("maotao-paw-{}", fastrand::u64(..)));
        fs::create_dir(&desktop).unwrap();
        let path = desktop.join("爪印 · sample.txt");
        fs::write(&path, b"jelly paw").unwrap();
        (desktop, path)
    }
    #[test]
    fn rejects_subfolders_ancestors_dotfiles_and_non_desktop_items() {
        let (desktop, path) = fixture();
        assert!(Target::inspect(&desktop, &path).is_ok());
        let dir = desktop.join("other");
        fs::create_dir(&dir).unwrap();
        let child = dir.join("copy.txt");
        fs::copy(&path, &child).unwrap();
        assert!(Target::inspect(&desktop, &dir).is_err());
        assert!(Target::inspect(&desktop, &child).is_err());
        assert!(Target::inspect(&dir, &path).is_err());
        assert!(
            Target::inspect(&desktop, &dir.join("..").join(path.file_name().unwrap())).is_err()
        );
        for name in [
            "desktop.ini",
            ".private",
            "thumbs.DB",
            "photo\u{202e}gpj.exe",
        ] {
            let hidden = desktop.join(name);
            fs::write(&hidden, b"stay").unwrap();
            assert!(Target::inspect(&desktop, &hidden).is_err());
        }
        #[cfg(unix)]
        {
            let link = desktop.join("link");
            std::os::unix::fs::symlink(&path, &link).unwrap();
            assert!(Target::inspect(&desktop, &link).is_err());
        }
    }
    #[test]
    fn point_fireworks_are_mutually_exclusive_with_file_shots() {
        let mut r = Round {
            session: 21,
            dropped: Some((8, PathBuf::from("unused"))),
            ..Default::default()
        };
        r.switch_fireworks(true).unwrap();
        assert!(r.fireworks && r.dropped.is_none());
        assert!(r.take(21, 8).is_err());
        r.switch_fireworks(false).unwrap();
        r.busy = true;
        assert!(r.switch_fireworks(true).is_err());
        assert!(!r.fireworks);
    }
    #[test]
    fn approval_is_bound_to_session_file_and_one_use() {
        let (desktop, path) = fixture();
        let target = Target::inspect(&desktop, &path).unwrap();
        let mut r = Round {
            session: 32,
            approval: Some(Approval {
                id: 81,
                at: Instant::now(),
                target,
            }),
            ..Default::default()
        };
        assert!(r.take(31, 81).is_err());
        assert!(r.take(32, 80).is_err());
        let pending = r.take(32, 81).unwrap();
        assert!(r.take(32, 81).is_err());
        fs::rename(&path, desktop.join("renamed.txt")).unwrap();
        assert!(pending.check(&desktop).is_err());
        fs::write(&path, b"jelly paw").unwrap();
        assert!(pending.check(&desktop).is_err());
        let current = Target::inspect(&desktop, &path).unwrap();
        fs::write(&path, b"changed").unwrap();
        assert!(current.check(&desktop).is_err());
        r.approval = Some(Approval {
            id: 82,
            at: Instant::now() - Duration::from_secs(20),
            target: current,
        });
        assert!(r.take(32, 82).is_err());
    }
    #[cfg(windows)]
    #[test]
    fn windows_recycle_only_created_fixture() {
        // Opt-in: never use a user's desktop. Create a brand new, uniquely
        // named sample in a test directory and refuse an existing path.
        let Some(root) = std::env::var_os("MAOTAO_CANNON_TEST_FOLDER") else {
            return;
        };
        let root = PathBuf::from(root);
        assert!(root.ends_with("artifacts/review/collectibles/cannon-qa"));
        let path = root.join(format!("maotao-paw-{:016x}.txt", fastrand::u64(..)));
        let mut file = fs::OpenOptions::new()
            .create_new(true)
            .write(true)
            .open(&path)
            .unwrap();
        std::io::Write::write_all(&mut file, b"MaoTao paw cannon recycle smoke\n").unwrap();
        drop(file);
        println!(
            "CANNON_SAMPLE={}",
            path.file_name().unwrap().to_str().unwrap()
        );
        let target = Target::inspect(&root, &path).unwrap();
        target.recycle(&root).unwrap();
        assert!(!path.try_exists().unwrap());
    }
}

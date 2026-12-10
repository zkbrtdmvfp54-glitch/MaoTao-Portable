use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;

#[cfg(target_os = "windows")]
pub fn apply_windows_cursors(pack: &HashMap<u32, Vec<u8>>) -> Result<usize, String> {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::WindowsAndMessaging::{LoadCursorFromFileW, SetSystemCursor};

    let dir: PathBuf = std::env::temp_dir().join("maotao_cursor_pack");
    fs::create_dir_all(&dir).map_err(|e| format!("创建指针缓存目录失败: {e}"))?;

    let mut applied = 0usize;
    for (ocr_id, bytes) in pack {
        let file_path = dir.join(format!("maotao_{ocr_id}.ani"));
        if fs::write(&file_path, bytes).is_err() {
            continue;
        }
        let wide: Vec<u16> = OsStr::new(&file_path)
            .encode_wide()
            .chain(std::iter::once(0))
            .collect();
        unsafe {
            let hcur = LoadCursorFromFileW(wide.as_ptr());
            if !hcur.is_null() && SetSystemCursor(hcur, *ocr_id) != 0 {
                applied += 1;
            }
        }
    }
    Ok(applied)
}

#[cfg(not(target_os = "windows"))]
pub fn apply_windows_cursors(_pack: &HashMap<u32, Vec<u8>>) -> Result<usize, String> {
    Ok(0)
}

#[cfg(target_os = "windows")]
pub fn restore_windows_cursors() {
    use windows_sys::Win32::UI::WindowsAndMessaging::{SystemParametersInfoW, SPI_SETCURSORS};
    unsafe {
        SystemParametersInfoW(SPI_SETCURSORS, 0, std::ptr::null_mut(), 0);
    }
}

#[cfg(not(target_os = "windows"))]
pub fn restore_windows_cursors() {}

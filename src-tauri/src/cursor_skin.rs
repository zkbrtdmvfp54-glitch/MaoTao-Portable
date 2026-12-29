use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU8, Ordering};

const OFF:u8=0;
const FOLLOW:u8=1;
const CLASSIC:u8=2;
const FAILED:u8=3;
static LAST_RESULT:AtomicU8=AtomicU8::new(OFF);

pub fn status()->&'static str {
    if cfg!(feature="local-preview")&&std::env::var_os("MAOTAO_LOCAL_QA").is_some(){return "isolated"}
    if !cfg!(target_os="windows"){return "unsupported"}
    match LAST_RESULT.load(Ordering::Acquire){
        FOLLOW=>"follow", CLASSIC=>"classic", FAILED=>"failed", _=>"off"
    }
}

pub fn record_result(result:&Result<usize,String>,follow:bool){
    LAST_RESULT.store(match result {
        Ok(count) if *count>0=>if follow{FOLLOW}else{CLASSIC},
        _=>FAILED
    },Ordering::Release);
}

// Check the cursor Windows actually installed, not just the generated .cur.
// Text input and resize cursors deliberately keep their native hotspots.
#[cfg(target_os="windows")]
fn centered_arrow()->bool{
    use windows_sys::Win32::Graphics::Gdi::{BITMAP,GetObjectW,DeleteObject};
    use windows_sys::Win32::UI::WindowsAndMessaging::{GetIconInfo,LoadCursorW,ICONINFO,IDC_ARROW};
    unsafe {
        let arrow=LoadCursorW(std::ptr::null_mut(),IDC_ARROW);
        let mut info:ICONINFO=std::mem::zeroed();
        if arrow.is_null()||GetIconInfo(arrow,&mut info)==0{return false}
        let mut image:BITMAP=std::mem::zeroed();
        let copied=GetObjectW(info.hbmColor,std::mem::size_of::<BITMAP>() as i32,
            &mut image as *mut BITMAP as *mut std::ffi::c_void);
        if !info.hbmMask.is_null(){DeleteObject(info.hbmMask);}
        if !info.hbmColor.is_null(){DeleteObject(info.hbmColor);}
        // Windows can resize the arrow on a high-DPI screen.
        copied>0 && image.bmWidth>0 && image.bmHeight!=0 &&
          (info.xHotspot as i32*2-image.bmWidth).abs()<=2 &&
          (info.yHotspot as i32*2-image.bmHeight.abs()).abs()<=2
    }
}

#[cfg(target_os="windows")]
static APPLIED: std::sync::atomic::AtomicBool=std::sync::atomic::AtomicBool::new(false);

#[cfg(target_os = "windows")]
pub fn apply_windows_cursors(pack: &HashMap<u32, Vec<u8>>) -> Result<usize, String> {
    use std::ffi::OsStr;
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::WindowsAndMessaging::{LoadCursorFromFileW, SetSystemCursor};

    let dir: PathBuf = std::env::temp_dir().join("maotao_cursor_pack");
    fs::create_dir_all(&dir).map_err(|e| format!("创建指针缓存目录失败: {e}"))?;

    // Restore the rest of the cursor family before replacing only the
    // arrow. Otherwise old text and resize art survives mode changes.
    let follow=pack.len()==1 && pack.contains_key(&32512);
    if follow && LAST_RESULT.load(Ordering::Acquire)!=FOLLOW {restore_windows_cursors();}
    let mut applied = 0usize;
    for (ocr_id, bytes) in pack {
        let kind=if bytes.starts_with(&[0,0,2,0]){"cur"}else{"ani"};
        let file_path = dir.join(format!("maotao_{ocr_id}.{kind}"));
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
                APPLIED.store(true,std::sync::atomic::Ordering::Release);
                applied += 1;
            }
        }
    }
    if applied==0{return Err("Windows 没有应用指针，请重新启用".into())}
    if follow&&!centered_arrow(){
        restore_windows_cursors();
        return Err("Windows 尚未切换到圆点".into())
    }
    Ok(applied)
}

#[cfg(not(target_os = "windows"))]
pub fn apply_windows_cursors(_pack: &HashMap<u32, Vec<u8>>) -> Result<usize, String> {
    Ok(0)
}

#[cfg(target_os = "windows")]
pub fn restore_windows_cursors() {
    LAST_RESULT.store(OFF,Ordering::Release);
    if !APPLIED.swap(false,std::sync::atomic::Ordering::AcqRel){return;}
    use windows_sys::Win32::UI::WindowsAndMessaging::{SystemParametersInfoW, SPI_SETCURSORS};
    unsafe {
        SystemParametersInfoW(SPI_SETCURSORS, 0, std::ptr::null_mut(), 0);
    }
}

#[cfg(not(target_os = "windows"))]
pub fn restore_windows_cursors() {}

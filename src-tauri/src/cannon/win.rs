//! Windows Shell desktop coordinates and recycle-only deletion. All COM
//! objects are confined to the same short-lived apartment.
use super::{Reply, Target, CHANGED, FAILED};
use std::{
    fs::{self, OpenOptions},
    os::windows::{
        fs::{MetadataExt, OpenOptionsExt},
        io::AsRawHandle,
    },
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc,
    },
};
use windows::{
    core::{implement, Interface, Ref, Result as ComResult, HRESULT, HSTRING, PCWSTR},
    Win32::{
        Foundation::{E_ABORT, HANDLE, POINT},
        Graphics::Gdi::ClientToScreen,
        Storage::FileSystem::{
            GetDriveTypeW, GetFileInformationByHandle, BY_HANDLE_FILE_INFORMATION,
            FILE_ATTRIBUTE_HIDDEN, FILE_ATTRIBUTE_REPARSE_POINT, FILE_ATTRIBUTE_SYSTEM,
            FILE_FLAG_OPEN_REPARSE_POINT,
        },
        System::{Com::*, Ole::IOleWindow, Variant::VARIANT},
        UI::{
            Shell::*,
            WindowsAndMessaging::{IsChild, IsWindowVisible, WindowFromPoint},
        },
    },
};

pub(super) fn identity(path: &Path, meta: &fs::Metadata) -> Reply<(u64, u64)> {
    let bad = FILE_ATTRIBUTE_HIDDEN.0 | FILE_ATTRIBUTE_SYSTEM.0 | FILE_ATTRIBUTE_REPARSE_POINT.0;
    if meta.file_attributes() & bad != 0 {
        return Err("不可回收隐藏、系统或链接文件");
    }
    // Local fixed drives only. Never offer deletion on network shares.
    let Some(disk) = path.ancestors().last() else {
        return Err(CHANGED);
    };
    let root = HSTRING::from(disk.as_os_str());
    if unsafe { GetDriveTypeW(&root) } != 3 {
        return Err("仅支持本地磁盘上的桌面文件");
    }
    let file = OpenOptions::new()
        .read(true)
        .access_mode(0)
        .custom_flags(FILE_FLAG_OPEN_REPARSE_POINT.0)
        .open(path)
        .map_err(|_| CHANGED)?;
    let mut info = BY_HANDLE_FILE_INFORMATION::default();
    unsafe { GetFileInformationByHandle(HANDLE(file.as_raw_handle()), &mut info) }
        .map_err(|_| CHANGED)?;
    if info.dwFileAttributes & bad != 0 {
        return Err(CHANGED);
    }
    Ok((
        u64::from(info.dwVolumeSerialNumber),
        (u64::from(info.nFileIndexHigh) << 32) | u64::from(info.nFileIndexLow),
    ))
}

struct Apartment;
impl Apartment {
    fn enter() -> ComResult<Self> {
        unsafe { CoInitializeEx(None, COINIT_APARTMENTTHREADED) }.ok()?;
        Ok(Self)
    }
}
impl Drop for Apartment {
    fn drop(&mut self) {
        unsafe { CoUninitialize() }
    }
}
fn item_path(item: &IShellItem) -> Option<PathBuf> {
    unsafe {
        let display = item.GetDisplayName(SIGDN_FILESYSPATH).ok()?;
        let name = display.to_string().ok();
        CoTaskMemFree(Some(display.0.cast()));
        name.map(PathBuf::from)
    }
}

// Ask the shell for positions. No Explorer process memory, desktop capture,
// or cached directory listing. Resolve a name only at a matching hit or
// while locating the file the user just confirmed.
fn desktop_icon(aim: Option<[i32; 2]>, wanted: Option<&Path>) -> Option<(PathBuf, [i32; 2])> {
    let _apt = Apartment::enter().ok()?;
    unsafe {
        let shells: IShellWindows = CoCreateInstance(&ShellWindows, None, CLSCTX_ALL).ok()?;
        let mut raw = 0;
        let dispatch = shells
            .FindWindowSW(
                &VARIANT::from(0i32),
                &VARIANT::default(),
                SWC_DESKTOP,
                &mut raw,
                SWFO_NEEDDISPATCH,
            )
            .ok()?;
        let sp: IServiceProvider = dispatch.cast().ok()?;
        let browser: IShellBrowser = sp.QueryService(&SID_STopLevelBrowser).ok()?;
        let shell = browser.QueryActiveShellView().ok()?;
        let hwnd = shell.cast::<IOleWindow>().ok()?.GetWindow().ok()?;
        if !IsWindowVisible(hwnd).as_bool() {
            return None;
        }
        let view: IFolderView2 = shell.cast().ok()?;
        let visible = |pt: POINT| {
            let front = WindowFromPoint(pt);
            front == hwnd || IsChild(hwnd, front).as_bool()
        };
        if let Some([x, y]) = aim {
            if !visible(POINT { x, y }) {
                return None;
            }
        }
        let (mut mode, mut size) = (FOLDERVIEWMODE::default(), 48i32);
        let _ = view.GetViewModeAndIconSize(&mut mode, &mut size);
        let radius = (size / 2).clamp(12, 144);
        let count = view.ItemCount(SVGIO_ALLVIEW).ok()?;
        for index in 0..count {
            let Ok(pidl) = view.Item(index) else { continue };
            if pidl.is_null() {
                continue;
            }
            let loc = view.GetItemPosition(pidl);
            CoTaskMemFree(Some(pidl.cast()));
            let Ok(mut pt) = loc else { continue };
            if !ClientToScreen(hwnd, &mut pt).as_bool() {
                continue;
            }
            pt.x = pt.x.saturating_add(radius);
            pt.y = pt.y.saturating_add(radius);
            if let Some([x, y]) = aim {
                if pt.x.abs_diff(x) > radius as u32 + 4 || pt.y.abs_diff(y) > radius as u32 + 4 {
                    continue;
                }
            }
            let Ok(item) = view.GetItem::<IShellItem>(index) else {
                continue;
            };
            let Some(path) = item_path(&item) else {
                continue;
            };
            if wanted.is_some_and(|p| p != path) {
                continue;
            }
            if !visible(pt) {
                return None;
            }
            return Some((path, [pt.x, pt.y]));
        }
    }
    None
}
pub(super) fn hit(cursor: [i32; 2]) -> Option<PathBuf> {
    desktop_icon(Some(cursor), None).map(|p| p.0)
}
pub(super) fn icon(path: &Path) -> Option<[i32; 2]> {
    desktop_icon(None, Some(path)).map(|p| p.1)
}

#[implement(IFileOperationProgressSink)]
struct RecycleOnly {
    target: Target,
    desktop: PathBuf,
    recycled: Arc<AtomicBool>,
}
#[allow(non_snake_case)]
impl IFileOperationProgressSink_Impl for RecycleOnly_Impl {
    fn PreDeleteItem(&self, flags: u32, item: Ref<IShellItem>) -> ComResult<()> {
        if (flags & TSF_DELETE_RECYCLE_IF_POSSIBLE.0 as u32) == 0
            || item_path(item.ok()?).as_deref() != Some(&self.target.path)
            || self.target.check(&self.desktop).is_err()
        {
            return Err(E_ABORT.into());
        }
        Ok(())
    }
    fn PostDeleteItem(
        &self,
        _: u32,
        _: Ref<IShellItem>,
        hr: HRESULT,
        created: Ref<IShellItem>,
    ) -> ComResult<()> {
        self.recycled
            .store(hr.is_ok() && !created.is_null(), Ordering::Release);
        Ok(())
    }
    fn StartOperations(&self) -> ComResult<()> {
        Ok(())
    }
    fn FinishOperations(&self, _: HRESULT) -> ComResult<()> {
        Ok(())
    }
    fn PreRenameItem(&self, _: u32, _: Ref<IShellItem>, _: &PCWSTR) -> ComResult<()> {
        Err(E_ABORT.into())
    }
    fn PostRenameItem(
        &self,
        _: u32,
        _: Ref<IShellItem>,
        _: &PCWSTR,
        _: HRESULT,
        _: Ref<IShellItem>,
    ) -> ComResult<()> {
        Ok(())
    }
    fn PreMoveItem(
        &self,
        _: u32,
        _: Ref<IShellItem>,
        _: Ref<IShellItem>,
        _: &PCWSTR,
    ) -> ComResult<()> {
        Err(E_ABORT.into())
    }
    fn PostMoveItem(
        &self,
        _: u32,
        _: Ref<IShellItem>,
        _: Ref<IShellItem>,
        _: &PCWSTR,
        _: HRESULT,
        _: Ref<IShellItem>,
    ) -> ComResult<()> {
        Ok(())
    }
    fn PreCopyItem(
        &self,
        _: u32,
        _: Ref<IShellItem>,
        _: Ref<IShellItem>,
        _: &PCWSTR,
    ) -> ComResult<()> {
        Err(E_ABORT.into())
    }
    fn PostCopyItem(
        &self,
        _: u32,
        _: Ref<IShellItem>,
        _: Ref<IShellItem>,
        _: &PCWSTR,
        _: HRESULT,
        _: Ref<IShellItem>,
    ) -> ComResult<()> {
        Ok(())
    }
    fn PreNewItem(&self, _: u32, _: Ref<IShellItem>, _: &PCWSTR) -> ComResult<()> {
        Err(E_ABORT.into())
    }
    fn PostNewItem(
        &self,
        _: u32,
        _: Ref<IShellItem>,
        _: &PCWSTR,
        _: &PCWSTR,
        _: u32,
        _: HRESULT,
        _: Ref<IShellItem>,
    ) -> ComResult<()> {
        Ok(())
    }
    fn UpdateProgress(&self, _: u32, _: u32) -> ComResult<()> {
        Ok(())
    }
    fn ResetTimer(&self) -> ComResult<()> {
        Ok(())
    }
    fn PauseTimer(&self) -> ComResult<()> {
        Ok(())
    }
    fn ResumeTimer(&self) -> ComResult<()> {
        Ok(())
    }
}

pub(super) fn recycle(target: &Target, desktop: &Path) -> Reply<()> {
    let _apt = Apartment::enter().map_err(|_| FAILED)?;
    let recycled = Arc::new(AtomicBool::new(false));
    let guard: IFileOperationProgressSink = RecycleOnly {
        target: target.clone(),
        desktop: desktop.into(),
        recycled: recycled.clone(),
    }
    .into();
    unsafe {
        let op: IFileOperation =
            CoCreateInstance(&FileOperation, None, CLSCTX_INPROC_SERVER).map_err(|_| FAILED)?;
        op.SetOperationFlags(
            FOFX_RECYCLEONDELETE
                | FOFX_ADDUNDORECORD
                | FOF_ALLOWUNDO
                | FOF_WANTNUKEWARNING
                | FOF_SILENT
                | FOF_NOERRORUI
                | FOF_NOCONFIRMATION
                | FOFX_EARLYFAILURE
                | FOF_NORECURSION,
        )
        .map_err(|_| FAILED)?;
        let path = HSTRING::from(target.path.as_os_str());
        let item: IShellItem = SHCreateItemFromParsingName(&path, None).map_err(|_| CHANGED)?;
        op.DeleteItem(&item, &guard).map_err(|_| FAILED)?;
        op.PerformOperations().map_err(|_| FAILED)?;
        if op.GetAnyOperationsAborted().map_err(|_| FAILED)?.as_bool()
            || !recycled.load(Ordering::Acquire)
        {
            return Err(FAILED);
        }
    }
    Ok(())
}

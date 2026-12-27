//! Transparent click-through companion. Only relative motion and edge room go to
//! the cursor window. No keyboard input, filesystem paths or network access.
use super::{AppHandle, AppState, Manager, Emitter, WebviewWindow, WebviewWindowBuilder, WebviewUrl, PhysicalPosition, Duration, Instant};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicI8, AtomicU8, AtomicU64, Ordering::Relaxed};

const LABEL: &str="cursor-kitten";
const EXTENT:f64=316.;
static ALIVE:AtomicBool=AtomicBool::new(false);
static READY:AtomicBool=AtomicBool::new(false);
static DOWN:AtomicU8=AtomicU8::new(0);
static TAPS:AtomicU8=AtomicU8::new(0);
static ROLL:AtomicI8=AtomicI8::new(0);
static REVISION:AtomicU64=AtomicU64::new(1);
pub fn update(){REVISION.fetch_add(1,Relaxed);}
fn enabled(p:&crate::settings::Preferences)->bool{
    p.cursor_enabled && p.cursor_pack=="follow" && !p.privacy_mode && !p.standby_mode
}
pub fn button(bit:u8,on:bool){
    if !ALIVE.load(Relaxed)||!crate::input_hook::is_active(){return;}
    if on {DOWN.fetch_or(bit,Relaxed);TAPS.fetch_or(bit,Relaxed);}
    else {DOWN.fetch_and(!bit,Relaxed);}
}
pub fn wheel(dir:i32){
    if ALIVE.load(Relaxed)&&crate::input_hook::is_active(){ROLL.store(dir.signum() as i8,Relaxed);}
}
fn reset(){
    ALIVE.store(false,Relaxed);READY.store(false,Relaxed);
    DOWN.store(0,Relaxed);TAPS.store(0,Relaxed);ROLL.store(0,Relaxed);
}
#[tauri::command]
pub fn cursor_kitten_ready(window:WebviewWindow)->Result<(),String>{
    if window.label()!=LABEL{return Err("指针窗口未就绪".into())}
    READY.store(true,Relaxed);Ok(())
}
#[derive(serde::Serialize,Clone,Copy)]
struct Motion{dx:f64,dy:f64,down:u8,taps:u8,wheel:i8,reset:bool,busy:bool,room:[f64;4]}
#[derive(Default)]
pub struct Overlay{
    drawing: Option<Arc<serde_json::Value>>,
    window:Option<WebviewWindow>,visible:bool,last:Option<(f64,f64)>,
    sent:u64,buttons:u8,loading:bool,last_check:Option<Instant>,retry_at:Option<Instant>,
    monitor:Option<(i32,i32,i32,i32,f64)>,new_since:Option<Instant>,
}
fn contains((x,y,w,h,_):(i32,i32,i32,i32,f64),cx:f64,cy:f64)->bool{
    cx>=x as f64 && cx<x as f64+w as f64 && cy>=y as f64 && cy<y as f64+h as f64
}
fn sample((x,y,w,h,f):(i32,i32,i32,i32,f64),cx:f64,cy:f64,last:Option<(f64,f64)>)->(f64,f64,[f64;4]){
    let (lx,ly)=last.unwrap_or((cx,cy));let f=f.clamp(0.5,8.);
    let dx=(cx-lx)/f;let dy=(cy-ly)/f;
    let room=[cx-x as f64,cy-y as f64,x as f64+w as f64-cx,y as f64+h as f64-cy].map(|n|(n/f).clamp(0.,EXTENT));
    (dx,dy,room)
}
#[cfg(target_os="windows")]
fn system_busy()->bool{
    use windows_sys::Win32::UI::WindowsAndMessaging::{CURSORINFO,GetCursorInfo,LoadCursorW,IDC_WAIT,IDC_APPSTARTING};
    unsafe{
        let mut info:CURSORINFO=std::mem::zeroed();info.cbSize=std::mem::size_of::<CURSORINFO>() as u32;
        GetCursorInfo(&mut info)!=0 && !info.hCursor.is_null() &&
        (info.hCursor==LoadCursorW(std::ptr::null_mut(),IDC_WAIT)||info.hCursor==LoadCursorW(std::ptr::null_mut(),IDC_APPSTARTING))
    }
}
#[cfg(not(target_os="windows"))]
fn system_busy()->bool{false}

impl Overlay{
    fn stop(&mut self){
        reset();
        if let Some(win)=self.window.take(){let _=win.hide();let _=win.destroy();}
        *self=Self::default();
    }
    fn open(&mut self,app:&AppHandle){
        let now=Instant::now();
        if self.retry_at.is_some_and(|t|now<t){return}
        self.retry_at=Some(now+Duration::from_secs(10));
        reset();
        let result=WebviewWindowBuilder::new(app,LABEL,WebviewUrl::App("/src/renderer/kitten/index.html".into()))
            .title("毛桃 · 随行小猫").inner_size(EXTENT,EXTENT)
            .visible(false).focused(false).focusable(false).always_on_top(true)
            .decorations(false).resizable(false).skip_taskbar(true).transparent(true).shadow(false).build();
        if let Ok(win)=result{
            if win.set_ignore_cursor_events(true).is_err(){
                let _=win.destroy();return;
            }
            self.new_since=Some(now);self.window=Some(win);
        }
    }
    pub fn poll(&mut self,app:&AppHandle,active:bool){
        if !active {
            if self.window.is_some(){self.stop();}
            return
        }
        if self.window.is_none(){self.open(app);return}
        if !READY.load(Relaxed) {
            if self.new_since.is_some_and(|at|at.elapsed()>Duration::from_secs(10)){
                self.stop();self.retry_at=Some(Instant::now()+Duration::from_secs(20));
            }
            return
        }
        let Some(win)=self.window.as_ref() else{return};
        let revision=REVISION.load(Relaxed);
        let changed=revision!=self.sent;
        if changed{
            let (mut prefs,drawing)={
                let state=app.state::<AppState>();
                let Ok(g)=state.0.lock() else{return};
                let p=&g.store.prefs;
                if !enabled(p){return}
                let mut settings=serde_json::json!({
                    "cursorFollowCoat":p.cursor_follow_coat, "cursorSize":p.cursor_size,
                    "cursorFollowSpeed":p.cursor_follow_speed, "cursorGap":p.cursor_gap,
                    "coat":p.coat,"powerSave":p.power_save,"furLength":p.fur_length,"eyeStyle":p.eye_style
                });
                let mut drawing=None;
                if p.cursor_follow_coat=="custom"||p.cursor_follow_coat=="current"&&p.coat=="custom" {
                    let mut look=p.custom_cat.clone();
                    drawing=look.paint_layers.take();
                    settings["customCat"]=serde_json::to_value(look).unwrap_or_default();
                }
                (settings,drawing)
            };
            // Paint can be larger than all the other settings. Release the
            // store lock first and only send a new painting once per window.
            if let Some(art)=drawing.as_ref() {
                if self.drawing.as_ref().is_some_and(|old|Arc::ptr_eq(old,art)) {
                    prefs["reusePaint"]=true.into();
                } else {
                    let mut layers=serde_json::Map::new();
                    for id in ["head","body","tail","armL","armR"] {
                        if let Some(src)=art.get(id).and_then(|v|v.as_str()) {
                            if src.len()<=2_100_000 && src.starts_with("data:image/png;base64,iVBORw0KGgo") {
                                layers.insert(id.to_owned(),src.into());
                            }
                        }
                    }
                    prefs["customCat"]["paintLayers"]=layers.into();
                }
            }
            self.drawing=drawing;
            if win.emit_to(LABEL,"cursor:prefs",prefs).is_err(){self.stop();return}
            self.sent=revision;self.monitor=None;
        }
        let Ok(pos)=win.cursor_position() else{self.stop();return};
        let (cx,cy)=(pos.x,pos.y);
        let (down,taps,wheel)=if crate::input_hook::is_active(){
            (DOWN.load(Relaxed),TAPS.swap(0,Relaxed),ROLL.swap(0,Relaxed))
        }else{DOWN.store(0,Relaxed);TAPS.store(0,Relaxed);ROLL.store(0,Relaxed);(0,0,0)};
        let mut busy=self.loading;
        if self.last_check.is_none_or(|at|at.elapsed()>=Duration::from_millis(150)){
            busy=system_busy();self.last_check=Some(Instant::now());
        }
        let relocated=self.last!=Some((cx,cy));
        if !changed&&!relocated&&self.visible&&self.buttons==down&&taps==0&&wheel==0&&busy==self.loading{return}
        self.loading=busy;self.buttons=down;
        if !self.monitor.is_some_and(|m|contains(m,cx,cy)){
            self.monitor=Some(super::monitor_full_bounds_at(win,cx,cy));
        }
        let mon=self.monitor.unwrap();
        let (dx,dy,room)=sample(mon,cx,cy,self.last);
        if relocated||changed {
            let r=EXTENT*mon.4*0.5;
            if win.set_position(PhysicalPosition::new((cx-r).round() as i32,(cy-r).round() as i32)).is_err(){
                self.stop();return
            }
        }
        let msg=Motion{dx,dy,room,down,taps,wheel,busy,reset:self.last.is_none()};
        self.last=Some((cx,cy));
        if win.emit_to(LABEL,"cursor:motion",msg).is_err(){self.stop();return}
        if !self.visible{
            if win.show().is_err(){self.stop();return}
            self.visible=true;ALIVE.store(true,Relaxed);
        }
    }
}
pub fn requested(p:&crate::settings::Preferences)->bool{enabled(p)}
#[cfg(test)]
mod tests{
    use super::*;
    #[test]
    fn only_when_enabled_and_not_private(){
        let mut p=crate::settings::Preferences::default();assert!(!requested(&p));
        p.cursor_pack="follow".into();p.cursor_enabled=true;assert!(requested(&p));
        p.privacy_mode=true;assert!(!requested(&p));
        p.privacy_mode=false;p.standby_mode=true;assert!(!requested(&p));
    }
    #[test]
    fn retina_negative_coordinates_and_edges(){
        let mon=(-2500,-200,2500,1650,1.25);
        let (x,y,room)=sample(mon,-5.,-190.,Some((-15.,-170.)));
        assert_eq!((x,y),(8.,-16.));assert_eq!(room,[316.,8.,4.,316.]);
        assert!(!contains(mon,0.,-190.));assert!(contains(mon,-2499.,-200.));
    }
}

// Temporary movement for a single play session. The origin is in physical
// screen pixels, displacements are in logical cat-scene units. Never persist
// an intermediate location, even if a layout report resizes the native window.
use super::{AppHandle, AppState, Emitter, Manager, PhysicalPosition, TauriPos, WebviewWindow};
use serde_json::{json,Value};

#[derive(Clone,Copy)]
pub(super) struct Anchor {
    token: u32,
    origin: [f64;2],
    unit: f64,
    limits: [f64;4],
}

impl Anchor {
    fn position(self, x: f64, y: f64, viewport:(f64,f64,f64,f64)) -> PhysicalPosition<i32> {
        PhysicalPosition::new(
            (self.origin[0]+(viewport.0+x)*self.unit).round() as i32,
            (self.origin[1]+(viewport.1+y)*self.unit).round() as i32
        )
    }
}

pub(super) fn cancel(app:&AppHandle, notify:bool) {
    let prev = if let Ok(mut g)=app.state::<AppState>().0.lock() {
        g.hunt.take().zip(g.pet_layout)
    } else {None};
    if let Some((anchor,layout))=prev {
        if let Some(win)=app.get_webview_window("pet") {
            let _=win.set_position(TauriPos::Physical(anchor.position(0.,0.,layout.viewport)));
        }
        if notify {let _=app.emit_to("pet","pet:action","wand-cancel");}
    }
}

fn update(app:&AppHandle, op:&str, token:u32, x:f64, y:f64)->Option<Value>{
    let win=app.get_webview_window("pet")?;
    let (anchor,layout)={
        let state=app.state::<AppState>();
        let g=state.0.lock().ok()?;
        if op!="end" && (g.drag.is_some()||g.edge_peek.is_some()||g.island.is_some()) {return None}
        (g.hunt,g.pet_layout?)
    };
    if op=="begin" {
        if !win.is_visible().ok()? {return None}
        if anchor.is_some(){cancel(app,false);}
        let pos=win.inner_position().ok()?;
        let monitor=win.current_monitor().ok()??;
        let work=monitor.work_area();
        let u=layout.scale*monitor.scale_factor();
        if !u.is_finite()||u<=0. {return None}
        let ox=pos.x as f64-layout.viewport.0*u;
        let oy=pos.y as f64-layout.viewport.1*u;
        let x0=(work.position.x as f64-ox)/u;
        let y0=(work.position.y as f64-oy)/u;
        let lim=[x0,y0,x0+work.size.width as f64/u,y0+work.size.height as f64/u];
        let anchor=Anchor{token,origin:[ox,oy],unit:u,limits:lim};
        let state=app.state::<AppState>();
        let mut g=state.0.lock().ok()?;
        g.hunt=Some(anchor);
        g.last_cursor=None;
        return Some(json!({"origin":anchor.origin,"unit":u,"work":lim}));
    }
    let a=anchor?;
    if token!=a.token{return None}
    if op=="end" {
        cancel(app,false);
        return Some(Value::Bool(true))
    }
    if op!="move"||!x.is_finite()||!y.is_finite(){return None}
    // The renderer reserves the animated silhouette inside the work area.
    // Also constrain all IPC requests natively to the current work area,
    // including the route to an originally edge-docked cat.
    let [l,t,r,b]=a.limits;
    let pos=a.position(x.clamp((l-210.).min(0.),(r-210.).max(0.)),
                       y.clamp((t-180.).min(0.),(b-180.).max(0.)),layout.viewport);
    win.set_position(TauriPos::Physical(pos)).ok()?;
    Some(Value::Bool(true))
}

#[tauri::command]
pub(super) async fn pet_hunt(app:AppHandle,window:WebviewWindow,op:String,token:u32,x:f64,y:f64)->Option<Value>{
    if window.label()!="pet"{return None}
    let (tx,mut rx)=tauri::async_runtime::channel(1);
    let handle=app.clone();
    app.run_on_main_thread(move||{
        let _=tx.try_send(update(&handle,&op,token,x,y));
    }).ok()?;
    rx.recv().await?
}

#[cfg(test)]
mod tests{
    use super::*;
    #[test]
    fn return_matches_original_scene_origin_after_resizing_and_negative_monitor(){
        let a=Anchor{origin:[-1550.25,128.5],token:7,unit:1.92,limits:[0.;4]};
        let old=(64.,42.,328.,265.);
        let expanded=(0.,0.,420.,340.);
        let start=a.position(0.,0.,old);
        assert_eq!(a.position(235.,-27.,expanded),PhysicalPosition::new(-1099,77));
        let back=a.position(0.,0.,expanded);
        assert_eq!(back,PhysicalPosition::new(-1550,129));
        assert_eq!(start,PhysicalPosition::new(-1427,209));
    }
}

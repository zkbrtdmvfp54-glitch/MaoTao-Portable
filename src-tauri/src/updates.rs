//! Downloads and installer bytes stay in the native process. The web view
//! can only request a newer version by number, never submit a URL or file.
use crate::AppState;
use reqwest::{Client,Url,redirect::Policy};
use serde::Serialize;
use serde_json::{Value,json};
use std::{sync::Mutex,time::{Duration,Instant}};
use tauri::{AppHandle,Emitter,Manager,WebviewWindow};
use tauri_plugin_updater::{Update,UpdaterExt};

const REPO:&str="https://github.com/zkbrtdmvfp54-glitch/MaoTao-Portable/releases/";
const MAX_SIZE:u64=320*1024*1024;
const VERIFY:&str="更新包版本或签名不匹配，已停止安装";
const CONNECT:&str="暂时连不上更新服务，请稍后重试";
const STALE:&str="更新信息已变更，请重新检查";
const SAVE:&str="本机进度尚未保存成功，请稍后再试";
const DEMO:bool=cfg!(feature="local-preview");

#[derive(Clone,Serialize,Default)]
struct Meter{
    phase:&'static str,
    version:String,
    received:u64,
    total:Option<u64>,
    message:String,
    demo:bool,
}
#[derive(Default)]
struct Job{
    generation:u64,
    meter:Meter,
    payload:Option<(Update,Vec<u8>)>,
}
#[derive(Default)]
pub struct Upgrades(Mutex<Job>);

fn pubkey()->Result<&'static str,String>{
    if DEMO{return Ok(include_str!("../fixtures/example.public").trim())}
    let key=option_env!("MAOTAO_UPDATER_PUBLIC_KEY").unwrap_or("").trim();
    if key.len()<64||key==include_str!("../fixtures/example.public").trim(){
        return Err("此构建未配置正式更新签名".into())
    }
    Ok(key)
}
fn trusted_url(u:&Url)->bool{
    u.scheme()=="https" && u.port().is_none() && u.username().is_empty() && u.password().is_none() &&
    matches!(u.host_str(),Some("github.com"|"objects.githubusercontent.com"|"release-assets.githubusercontent.com"|"github-releases.githubusercontent.com"))
}
fn source(version:&str,url:&Url)->bool{
    let folder=format!("{REPO}download/v{version}/");
    let Some(name)=url.as_str().strip_prefix(&folder) else{return false};
    trusted_url(url)&&name.starts_with("MAOTAO-")&&name.contains(&format!("-{version}-"))
        &&name.bytes().all(|b|b.is_ascii_alphanumeric()||matches!(b,b'.'|b'-'|b'_'))
        &&(name.ends_with(".exe")||name.ends_with(".app.tar.gz")||name.ends_with(".AppImage"))
}
fn newer(installed:&str,wanted:&str)->bool{
    fn number(v:&str)->Option<[u32;3]>{
        let mut n=[0;3];
        let mut it=v.split('.');
        for x in &mut n{
            let a=it.next()?;
            *x=a.parse().ok()?;
            if x.to_string()!=a{return None}
        }
        it.next().is_none().then_some(n)
    }
    matches!((number(installed),number(wanted)),(Some(old),Some(new)) if new>old)
}
fn client(timeout:u64)->Result<Client,String>{
    Client::builder().user_agent("MAOTAO-Desktop-Updater").https_only(true)
        .connect_timeout(Duration::from_secs(9)).timeout(Duration::from_secs(timeout))
        .redirect(Policy::custom(|step|{
            if step.previous().len()<5 && trusted_url(step.url()){step.follow()}
            else {step.error("Unexpected release redirect")}
        })).build().map_err(|_|CONNECT.into())
}
fn snapshot(app:&AppHandle)->Result<Meter,String>{
    let state=app.state::<Upgrades>();
    let mut report=state.0.lock().map_err(|_|STALE)?.meter.clone();
    report.demo=DEMO;
    Ok(report)
}
fn progress(app:&AppHandle,id:u64,phase:&'static str,bytes:u64,total:Option<u64>,message:&str)->Result<Meter,String>{
    let state=app.state::<Upgrades>();
    let mut job=state.0.lock().map_err(|_|STALE)?;
    if job.generation!=id{return Err("下载已取消".into())}
    let m=&mut job.meter;
    m.phase=phase;
    m.received=bytes;
    m.total=total;
    m.message=message.to_string();
    let result=m.clone();
    drop(job);
    let _=app.emit_to("menu","update:progress",&result);
    Ok(result)
}
fn manifest_url()->String{format!("{REPO}latest/download/latest.json")}

async fn latest(app:&AppHandle)->Result<Option<Update>,String>{
    let key=pubkey()?;
    let endpoint=manifest_url();
    let meta:Value=if DEMO {
        json!({"version":"2.3.1","notes":"仅演练签名校验与安装确认，不会改动当前程序。",
            "url":format!("{REPO}download/v2.3.1/MAOTAO-Lab-2.3.1-x64.exe"),
            "signature":include_str!("../fixtures/example.signature").trim()})
    }else{
        #[cfg(target_os="linux")]
        if app.env().appimage.is_none(){return Err("此安装由系统软件包管理器维护".into())}
        let mut response=client(16)?.get(&endpoint).send().await.map_err(|_|CONNECT)?
            .error_for_status().map_err(|_|CONNECT)?;
        let mut bytes=Vec::new();
        while let Some(part)=response.chunk().await.map_err(|_|CONNECT)?{
            if bytes.len()+part.len()>128*1024{return Err(STALE.into())}
            bytes.extend_from_slice(&part);
        }
        serde_json::from_slice(&bytes).map_err(|_|STALE)?
    };
    // restore_update uses Tauri's own target resolution and enforces a signed
    // version on every platform, also when a feed is served from a CDN cache.
    let updater=app.updater_builder().pubkey(key)
        .endpoints(vec![endpoint.parse().map_err(|_|STALE)?]).map_err(|_|STALE)?
        .build().map_err(|_|"当前安装类型不支持自动更新")?;
    let Some(u)=updater.restore_update(meta).map_err(|_|"此平台暂未提供签名更新包")? else{return Ok(None)};
    if !newer(&u.current_version,&u.version)|| !source(&u.version,&u.download_url) ||u.signature.len()<80{
        return Err(VERIFY.into())
    }
    Ok(Some(u))
}

async fn download(app:&AppHandle,id:u64,version:&str)->Result<(),String>{
    let update=latest(app).await?.filter(|u|u.version==version).ok_or(STALE)?;
    progress(app,id,"download",0,None,"")?;
    let mut bytes=Vec::new();
    if DEMO{
        let sample=include_bytes!("../fixtures/example.dat");
        for piece in sample.chunks(4){
            tauri::async_runtime::spawn_blocking(||std::thread::sleep(Duration::from_millis(86))).await.map_err(|_|STALE)?;
            bytes.extend_from_slice(piece);
            progress(app,id,"download",bytes.len() as u64,Some(sample.len() as u64),"")?;
        }
    }else{
        let mut response=client(720)?.get(update.download_url.clone()).send().await.map_err(|_|CONNECT)?
            .error_for_status().map_err(|_|CONNECT)?;
        let total=response.content_length();
        if total.is_some_and(|n|n>MAX_SIZE){return Err("更新包超出大小限制".into())}
        let mut last=Instant::now();
        let state=app.state::<Upgrades>();
        while let Some(chunk)=response.chunk().await.map_err(|_|CONNECT)?{
            if state.0.lock().map_err(|_|STALE)?.generation!=id{return Err("已取消".into())}
            if bytes.len()+chunk.len()>MAX_SIZE as usize{return Err("更新包超出大小限制".into())}
            bytes.try_reserve(chunk.len()).map_err(|_|"可用内存不足，请稍后重试")?;
            bytes.extend_from_slice(&chunk);
            if last.elapsed()>Duration::from_millis(120){
                progress(app,id,"download",bytes.len() as u64,total,"")?;
                last=Instant::now();
            }
        }
        if bytes.is_empty()||total.is_some_and(|n|n!=bytes.len() as u64){return Err("下载不完整，请重试".into())}
    }
    let size=bytes.len() as u64;
    progress(app,id,"verify",size,Some(size),"")?;
    update.verify(&bytes).map_err(|_|VERIFY)?;
    {
        let state=app.state::<Upgrades>();
        let mut job=state.0.lock().map_err(|_|STALE)?;
        if job.generation!=id{return Err(STALE.into())}
        job.payload=Some((update,bytes));
    }
    progress(app,id,"ready",size,Some(size),"")?;
    Ok(())
}

fn install(app:&AppHandle,update:Update,bytes:Vec<u8>)->Result<(),String>{
    update.verify(&bytes).map_err(|_|VERIFY)?;
    if DEMO{return Ok(())}
    {
        let state=app.state::<AppState>();
        let g=state.0.lock().map_err(|_|SAVE)?;
        g.store.try_flush().map_err(|_|SAVE)?;
    }
    crate::cursor_skin::restore_windows_cursors();
    update.install(bytes).map_err(|_|"系统未能完成安装，请关闭占用程序后重试")?;
    #[cfg(not(windows))]
    app.restart();
    #[cfg(windows)]
    Ok(())
}

#[tauri::command]
pub async fn desktop_update(app:AppHandle,window:WebviewWindow,op:String,version:String)->Result<Value,String>{
    let current=app.package_info().version.to_string();
    if op=="probe" && matches!(window.label(),"menu"|"pet"){
        let release=latest(&app).await?;
        return Ok(match release{
            Some(u)=>json!({"version":u.version,"demo":DEMO,"title":if DEMO{"本地签名演练"}else{"毛桃桌宠更新"},
                "releaseDate":u.date.map(|d|d.date().to_string()),"highlights":u.body.unwrap_or_default().lines()
                    .filter(|s|!s.is_empty()).take(6).map(|s|s.chars().take(140).collect::<String>()).collect::<Vec<_>>()}),
            None=>json!({"version":current,"demo":DEMO})
        })
    }
    // The pet schedules background probes, the menu owns all mutations.
    if op=="status" && matches!(window.label(),"menu"|"pet"){
        return Ok(json!(snapshot(&app)?))
    }
    if window.label()!="menu"{return Err("请从更新面板操作".into())}
    let state=app.state::<Upgrades>();
    if op=="cancel"{
        let mut job=state.0.lock().map_err(|_|STALE)?;
        if job.meter.phase=="install"{return Err("已开始安装".into())}
        job.generation=job.generation.wrapping_add(1);
        job.payload=None;
        job.meter=Meter{phase:"idle",demo:DEMO,..Default::default()};
        let next=job.meter.clone();
        drop(job);
        let _=app.emit_to("menu","update:progress",&next);
        return Ok(json!(next))
    }
    if !newer(&current,&version){return Err(STALE.into())}
    let (id,pkg)={
        let mut job=state.0.lock().map_err(|_|STALE)?;
        let pkg=match op.as_str(){
            "download" if matches!(job.meter.phase,""|"idle"|"error"|"practice")=>{
                job.meter=Meter{version:version.clone(),phase:"connect",demo:DEMO,..Default::default()};
                None
            },
            "install" if job.meter.phase=="ready"&&job.meter.version==version=>{
                let pair=job.payload.take().ok_or(STALE)?;
                job.meter.phase="install";
                Some(pair)
            },
            _=>return Err("已有更新操作，请稍候".into())
        };
        job.generation=job.generation.wrapping_add(1);
        (job.generation,pkg)
    };
    let outcome=if let Some((update,bytes))=pkg{
        progress(&app,id,"install",0,None,"")?;
        let runner=app.clone();
        let result=tauri::async_runtime::spawn_blocking(move||install(&runner,update,bytes)).await
            .map_err(|_|String::from("安装进程已中断")).and_then(|r|r);
        if DEMO&&result.is_ok(){progress(&app,id,"practice",0,None,"")?;}
        result
    }else{
        progress(&app,id,"connect",0,None,"")?;
        download(&app,id,&version).await
    };
    if let Err(e)=outcome{
        let _=progress(&app,id,"error",0,None,&e);
    }
    Ok(json!(snapshot(&app)?))
}

#[cfg(test)]
mod tests{
    use super::*;
    #[test]
    fn only_a_newer_release_for_the_pinned_repository(){
        assert!(newer("2.3.0","2.10.1"));
        for v in ["2.2.9","2.3.0","v3.0.0","02.4.0","3.0.0-dev","3.0.0.1","3.0.0/anything"]{
            assert!(!newer("2.3.0",v));
        }
        let url=format!("{REPO}download/v2.4.1/MAOTAO-Setup-2.4.1-x64.exe");
        assert!(source("2.4.1",&url.parse().unwrap()));
        for other in [url.replace("https","http"),url.replace("github.com","github.com.abc"),url.replace("MaoTao","Fork"),
            url.replace("v2.4.1","v2.4.2"),format!("{url}?query"),url.replace("x64.exe","x64.bat")]{
            assert!(!source("2.4.1",&other.parse().unwrap()));
        }
        assert!(!trusted_url(&"https://user@github.com/path".parse().unwrap()));
        assert!(!trusted_url(&"https://127.0.0.1/test".parse().unwrap()));
    }
}

//! Only the wardrobe, achievement IDs, unlock dates and challenge scores travel.
//! Per-account working files also contain local, private information. They are
//! never RPC payloads. All commits include the balance and its sync checkpoint.
use crate::{
    activity::Activity, kitchen::Book, looks::{self, Look}, review::Journal,
    settings::{local_date, sanitize_prefs, wardrobe_price, Preferences, SettingsStore, Stats, WardrobeState, CHROMATIC_KEYBOARD},
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{collections::{BTreeMap,BTreeSet}, fs, path::{Path,PathBuf}};

const DISK:&str="暂时无法写入本机存档，已保留原进度";
const INVALID:&str="账号存档版本或格式不匹配，已保留本机数据";
const CHANGED:&str="账号已切换，未写入其他账号";

fn owner_id(v:&str)->bool {
    v.len()==36 && v.bytes().enumerate().all(|(i,b)|if matches!(i,8|13|18|23){b==b'-'}else{b.is_ascii_hexdigit()})
}
fn nonce()->String {
    // An idempotence identifier only. The server authenticates every request.
    format!("{:032x}",fastrand::u128(..))
}

#[derive(Clone,Debug,Default,Serialize,Deserialize)]
#[serde(default)]
pub struct Cache {
    owner:String,
    device:String,
    version:u64,
    base:Option<Card>,
    pending:Option<Intent>,
    legacy:bool,
}
impl Cache {
    pub fn location(&self,dir:&Path)->PathBuf {
        if self.owner=="guest" || owner_id(&self.owner){
            dir.join("profiles-v1").join(&self.owner)
        }else{dir.into()}
    }
}
#[derive(Clone,Debug,Serialize,Deserialize)]
struct Intent {
    token:String,
    revision:u64,
    before:Card,
    value:Card,
}

// Local-only state. Do not use the account's settings to change the current
// device's autostart, display geometry, input, privacy or power preference.
#[derive(Serialize,Deserialize)]
struct Profile {
    locker:Cache,
    wardrobe:WardrobeState,
    config:Preferences,
    stats:Stats,
    activity:Activity,
    kitchen:[Book;2],
    fishing:Option<(String,i64)>,
    presets:Vec<Value>,
}

fn appearance(saved:&Preferences,device:&Preferences)->Result<Preferences,String>{
    let src=serde_json::to_value(saved).map_err(|_|INVALID)?;
    let mut dest=serde_json::to_value(device).map_err(|_|INVALID)?;
    for key in looks::FIELDS.iter().copied().chain([
        "customCat","keyboardCustom","petOutfits","companionCoat","companionFurLength","companionEnabled",
        "keyBubbleStyle","cursorFollowCoat","cursorLinkCoat","cursorColor","knitAutoWear","keyboardMaterial","keyboardRgbMode"
    ]){
        if let Some(v)=src.get(key){dest[key]=v.clone();}
    }
    Ok(sanitize_prefs(serde_json::from_value(dest).map_err(|_|INVALID)?))
}

impl Profile {
    fn take(s:&SettingsStore)->Self{
        Self {locker:s.locker.clone(),wardrobe:s.wardrobe.clone(),config:s.prefs.clone(),
            stats:s.stats.clone(),activity:s.activity.clone(),kitchen:s.kitchen.clone(),
            fishing:s.fishing_receipt.clone(),presets:s.presets.clone()}
    }
    fn install(self,s:&mut SettingsStore){
        s.locker=self.locker;
        s.prefs=self.config;
        s.wardrobe=self.wardrobe;
        s.stats=self.stats;
        s.activity=self.activity;
        s.kitchen=self.kitchen;
        s.fishing_receipt=self.fishing;
        s.presets=self.presets;
    }
    fn park(&self,root:&Path)->Result<(),String>{
        let dir=self.locker.location(root);
        fs::create_dir_all(&dir).map_err(|_|DISK)?;
        let tmp=dir.join("offline.tmp");
        fs::write(&tmp,serde_json::to_vec(self).map_err(|_|DISK)?).map_err(|_|DISK)?;
        fs::rename(tmp,dir.join("offline.json")).map_err(|_|DISK)?;
        Ok(())
    }
    fn load(root:&Path,who:&str,device:&Preferences)->Result<Self,String>{
        let locker=Cache{owner:who.into(),device:nonce(),..Default::default()};
        let path=locker.location(root).join("offline.json");
        match fs::read(path){
            Ok(b)=>{
                let mut saved:Self=serde_json::from_slice(&b).map_err(|_|INVALID)?;
                if saved.locker.owner!=who{return Err(INVALID.into())}
                saved.config=appearance(&saved.config,device)?;
                Ok(saved)
            },
            Err(e) if e.kind()==std::io::ErrorKind::NotFound=>{
                let mut activity=Activity::default();
                activity.date=local_date();
                let wardrobe=if cfg!(feature="local-preview") && who!="guest" {
                    WardrobeState {fish:66666,..Default::default()}
                } else { WardrobeState::default() };
                Ok(Self {locker,wardrobe,config:appearance(&Preferences::default(),device)?,
                  stats:Stats::today(),activity,kitchen:Default::default(),fishing:None,presets:Vec::new()})
            },
            _=>Err(DISK.into()),
        }
    }
}

#[derive(Clone,Debug,Default,PartialEq,Serialize,Deserialize)]
#[serde(rename_all="camelCase",default,deny_unknown_fields)]
struct Progress {
    pins:BTreeMap<String,String>,
    papers:BTreeMap<String,String>,
    ride:u32,
    bubble_best:u32,
    bubble_stars:Vec<u8>,
    piano_best:Vec<u32>,
    piano_stars:Vec<u8>,
}

fn valid_date(s:&str)->bool{s.len()==10&&s.parse::<chrono::NaiveDate>().is_ok()}
fn valid_map(m:&BTreeMap<String,String>)->bool{
    m.len()<=360 && m.iter().all(|(id,day)| !id.is_empty() && id.len()<=68 && id.bytes().all(|v|v.is_ascii_alphanumeric()||matches!(v,b'_'|b'-'|b':'|b'.')) && valid_date(day))
}
fn earliest(m:&mut BTreeMap<String,String>,other:&BTreeMap<String,String>){
    for (id,date) in other{
        let old=m.entry(id.clone()).or_insert_with(||date.clone());
        if date<old{*old=date.clone();}
    }
}
fn higher<T:Copy+Ord+Default>(v:&mut Vec<T>,other:&[T]){
    v.resize(v.len().max(other.len()),T::default());
    for (x,y) in v.iter_mut().zip(other){*x=(*x).max(*y);}
}
impl Progress{
    fn valid(&self)->bool{
        valid_map(&self.pins)&&valid_map(&self.papers)
        &&self.piano_best.len()<=30&&self.piano_stars.len()<=30&&self.bubble_stars.len()<=36
        &&self.piano_best.iter().all(|x|*x<=100000)
        &&self.piano_stars.iter().chain(self.bubble_stars.iter()).all(|x|*x<=3)
    }
    fn combine(&mut self,other:&Self){
        earliest(&mut self.pins,&other.pins);
        earliest(&mut self.papers,&other.papers);
        self.ride=self.ride.max(other.ride);
        self.bubble_best=self.bubble_best.max(other.bubble_best);
        higher(&mut self.bubble_stars,&other.bubble_stars);
        higher(&mut self.piano_stars,&other.piano_stars);
        higher(&mut self.piano_best,&other.piano_best);
    }
}

#[derive(Clone,Debug,PartialEq,Serialize,Deserialize)]
#[serde(rename_all="camelCase",deny_unknown_fields)]
struct Card{
    schema:u8,
    fish:u64,
    rod:String,
    items:BTreeSet<String>,
    slots:[Option<Look>;3],
    wearing:Look,
    collections:BTreeMap<String,String>,
    paid:BTreeMap<String,u64>,
    credits:BTreeSet<String>,
    progress:Progress,
}

fn reward(code:&str)->Option<u64>{
    let (key,day)=code.split_once(':')?;
    if !valid_date(day){return None}
    match key{"stamp"=>Some(10),"bubble"=>Some(200),"open"=>Some(5),_=>None}
}

impl Card{
    fn snapshot(s:&SettingsStore,mut progress:Progress)->Result<Self,String>{
        let w=&s.wardrobe;
        // If the web storage write was interrupted, recover its previous high
        // watermarks from the native checkpoint instead of uploading zeroes.
        if let Some(base)=s.locker.base.as_ref(){progress.combine(&base.progress)}
        let items=w.unlocked.iter().filter(|k|wardrobe_price(k).is_some()||k.as_str()==CHROMATIC_KEYBOARD).cloned().collect();
        let mut credits=w.credits.clone();
        if valid_date(&w.bubble_day){credits.insert(format!("bubble:{}",w.bubble_day));}
        if valid_date(&s.activity.last_check_in){credits.insert(format!("stamp:{}",s.activity.last_check_in));}
        let card=Self{schema:1,fish:w.fish,rod:w.rod.clone(),items,slots:w.looks.clone(),wearing:looks::capture(&s.prefs,"")?,
            collections:w.collected_sets.clone(),paid:w.paid.clone(),credits,progress};
        card.validate()?;
        Ok(card)
    }
    fn validate(&self)->Result<(),String>{
        if self.schema!=1||self.fish>9_000_000_000||!self.progress.valid()||!valid_map(&self.collections)
            ||self.items.len()>1600||!self.items.contains(&format!("rod:{}",self.rod))
            ||self.items.iter().any(|k|k!=CHROMATIC_KEYBOARD&&wardrobe_price(k).is_none())
            ||self.credits.len()>7200||self.credits.iter().any(|k|reward(k).is_none())
            ||self.paid.iter().any(|(k,n)|!self.items.contains(k)||*n>100_000)
            ||serde_json::to_vec(self).map_err(|_|INVALID)?.len()>190_000{
            return Err(INVALID.into());
        }
        let owned=WardrobeState{unlocked:self.items.iter().cloned().collect(),..Default::default()};
        for look in self.slots.iter().flatten().chain([&self.wearing]){
            if look.name.chars().count()>16||look.name.chars().any(char::is_control)
               ||look.outfit.keys().any(|k|!looks::FIELDS.contains(&k.as_str())){return Err(INVALID.into())}
            look.restore(Preferences::default(),&owned)?;
        }
        Ok(())
    }
    fn install(&self,s:&mut SettingsStore)->Result<(),String>{
        self.validate()?;
        let mut w=s.wardrobe.clone();
        w.fish=self.fish;
        w.unlocked=self.items.iter().cloned().collect();
        w.collected_sets=self.collections.clone();
        w.rod=self.rod.clone();
        w.looks=self.slots.clone();
        w.paid=self.paid.clone();
        w.credits=self.credits.clone();
        if let Some(last)=w.credits.iter().filter_map(|key|key.strip_prefix("bubble:")).max(){
            w.bubble_day=last.to_string();
        }
        looks::remember(&mut w);
        let mut wearing=self.wearing.clone();
        // A painted canvas is a private local draft. Do not replace another
        // computer's cat with its uninitialised custom palette.
        if wearing.outfit.get("coat").and_then(Value::as_str)==Some("custom")&&s.prefs.coat!="custom" {
            wearing.outfit.insert("coat".into(),json!(s.prefs.coat));
        }
        s.prefs=wearing.restore(s.prefs.clone(),&w)?;
        s.wardrobe=w;
        Ok(())
    }
}

// Merge signed balance deltas, never wallet totals. Duplicate purchases cost
// once and daily rewards count once even when two machines play offline.
fn merge(before:Option<&Card>,local:&Card,remote:&Card,legacy:bool)->Result<Card,String>{
    let mut out=remote.clone();
    let fresh=WardrobeState::default();
    let initial=before.map_or(fresh.fish,|base|base.fish);
    let mut balance=remote.fish as i128+local.fish as i128-initial as i128;
    for (key,paid) in &local.paid{
        if !before.is_some_and(|b|b.items.contains(key))&&remote.items.contains(key){
            balance+=*paid as i128;
        }
        out.paid.entry(key.clone()).or_insert(*paid);
    }
    for key in &local.credits{
        if !before.is_some_and(|b|b.credits.contains(key)) && !out.credits.insert(key.clone()){
            balance-=reward(key).ok_or(INVALID)? as i128;
        }
    }
    if before.is_none()&&legacy{
        // The old single-device version had no transaction IDs. Import only
        // the higher legacy balance, never add two potentially cloned saves.
        balance=remote.fish.max(local.fish) as i128;
    }
    if balance<0{return Err("两台设备同时消费，余额不足，已保留本机进度。补足后可继续同步".into())}
    out.fish=balance as u64;
    out.items.extend(local.items.iter().cloned());
    earliest(&mut out.collections,&local.collections);
    out.progress.combine(&local.progress);
    for (i,v) in local.slots.iter().enumerate(){
        if before.map_or(v.is_some()&&remote.slots[i].is_none(),|b|&b.slots[i]!=v){
            out.slots[i]=v.clone();
        }
    }
    if before.is_some_and(|b|b.rod!=local.rod){out.rod=local.rod.clone();}
    // Merge independent dressing changes. A saved three-piece outfit slot
    // above, in contrast, is one transaction and must not be spliced.
    for (key,v) in &local.wearing.outfit{
        if before.is_some_and(|b|b.wearing.outfit.get(key)!=Some(v)){
            out.wearing.outfit.insert(key.clone(),v.clone());
        }
    }
    out.validate()?;
    Ok(out)
}

impl SettingsStore{
    pub fn resource_owner(&self) -> &str {
        &self.locker.owner
    }
    // A stale WebView may finish a round after the signed-in account changes.
    // Always compare while holding the same lock as the wallet mutation.
    pub fn guard_owner(&self, owner: &str) -> Result<(), String> {
        if self.resource_owner() == owner { Ok(()) } else { Err(CHANGED.into()) }
    }

    fn switch_owner(&mut self,who:&str)->Result<Value,String>{
        if who!="guest"&&!owner_id(who){return Err(CHANGED.into())}
        let legacy=self.locker.owner.is_empty();
        if self.locker.owner==who||(legacy&&who=="guest"){
            return Ok(json!({"id":self.locker.owner,"device":self.locker.device,"progress":self.locker.base.as_ref().map(|c|&c.progress)}))
        }
        self.try_flush().map_err(|_|DISK)?;
        let root=self.file.parent().ok_or(DISK)?.to_path_buf();
        let old=Profile::take(self);
        // The first successful sign-in owns the pre-upgrade local save. A
        // subsequent sign-out creates a separate guest workspace.
        let (incoming,journal)=if legacy{
            let mut first=Profile::take(self);
            first.locker=Cache{owner:who.to_string(),device:nonce(),
                legacy:self.wardrobe.fish!=30||!self.wardrobe.paid.is_empty(),..Default::default()};
            let dir=first.locker.location(&root);
            (first,self.journal.copy_to(&dir))
        }else{
            let saved=Profile::load(&root,who,&self.prefs)?;
            let book=Journal::load(&saved.locker.location(&root));
            old.park(&root)?;
            (saved,book)
        };
        let previous=std::mem::replace(&mut self.journal,journal);
        incoming.install(self);
        self.rollover();
        let today=local_date();
        if self.wardrobe.last_daily_bonus!=today{
            if self.wardrobe.credits.insert(format!("open:{today}")){
                self.wardrobe.fish=self.wardrobe.fish.saturating_add(5);
            }
            self.wardrobe.last_daily_bonus=today;
        }
        if self.try_flush().is_err(){
            old.install(self);
            self.journal=previous;
            return Err(DISK.into());
        }
        self.history.clear();
        Ok(json!({"id":who,"device":self.locker.device,"adopt":legacy,"changed":true,
            "progress":self.locker.base.as_ref().map(|c|&c.progress)}))
    }

    fn settle(&mut self,before:&Card,remote:&Card,current:&Card,version:u64)->Result<Value,String>{
        let next=if before==current{remote.clone()}else{merge(Some(before),current,remote,false)?};
        let dirty=next!=*remote;
        let previous=Profile::take(self);
        next.install(self)?;
        self.locker.pending=None;
        self.locker.version=version;
        self.locker.base=Some(remote.clone());
        self.locker.legacy=false;
        if self.try_flush().is_err(){
            previous.install(self);
            return Err(DISK.into());
        }
        Ok(json!({"progress":next.progress,"dirty":dirty,"changed":next!=*current,"revision":version}))
    }

    pub fn resources(&mut self,op:&str,owner:&str,data:Value)->Result<Value,String>{
        if op=="scope"{return self.switch_owner(owner)}
        if !owner_id(owner)||self.locker.owner!=owner{return Err(CHANGED.into())}
        let progress:Progress=serde_json::from_value(data["progress"].clone()).map_err(|_|INVALID)?;
        let current=Card::snapshot(self,progress)?;
        let revision=data["revision"].as_u64().filter(|n|*n<9_000_000_000).ok_or(INVALID)?;
        if revision<self.locker.version{return Err("云端版本暂时落后，稍后自动重试".into())}
        let receipt=data["receipt"].as_str();
        let pending=self.locker.pending.clone();
        if op=="commit"{
            let intent=pending.as_ref().filter(|p|Some(p.token.as_str())==receipt&&p.revision+1==revision).ok_or(CHANGED)?;
            return self.settle(&intent.before,&intent.value,&current,revision)
        }
        if op!="merge"{return Err(INVALID.into())}
        let remote:Option<Card>=serde_json::from_value(data["value"].clone()).map_err(|_|INVALID)?;
        if (revision==0)!=remote.is_none(){return Err(INVALID.into())}
        if let Some(v)=remote.as_ref(){v.validate()?}
        if let Some(intent)=pending.as_ref(){
            if Some(intent.token.as_str())==receipt && revision>intent.revision {
                // Accepted but the app quit before receiving the reply. Even
                // if another device has written since, rebase only later play.
                return self.settle(&intent.before,remote.as_ref().ok_or(INVALID)?,&current,revision)
            }
            if intent.revision==revision{
                // A request in flight can still win. Retry exactly that body
                // and token. Later changes are rebased on acknowledgement.
                return Ok(json!({"write":intent.token,"value":intent.value,"revision":revision}))
            }
            if intent.revision>revision{return Err(INVALID.into())}
        }
        let value=if let Some(remote)=remote.as_ref(){
            if remote==&current && self.locker.base.as_ref()==Some(remote) && self.locker.version==revision&&pending.is_none(){
                return Ok(json!({"progress":current.progress,"revision":revision}))
            }
            let merged=merge(self.locker.base.as_ref(),&current,remote,self.locker.legacy)?;
            if &merged==remote{return self.settle(&current,remote,&current,revision)}
            merged
        }else{current.clone()};
        let token=nonce();
        self.locker.pending=Some(Intent{token:token.clone(),revision,before:current,value:value.clone()});
        if self.try_flush().is_err(){
            self.locker.pending=pending;
            return Err(DISK.into())
        }
        Ok(json!({"write":token,"value":value,"revision":revision}))
    }
}

#[cfg(test)]
mod tests{
    use super::*;
    const A:&str="1fca0744-9af7-49de-a16a-9d56bb783975";
    const B:&str="7d056602-07b0-45bf-b006-3fb064ca5103";
    fn open()->(SettingsStore,PathBuf){
        let dir=std::env::temp_dir().join(format!("locker-{}",nonce()));
        (SettingsStore::load(&dir),dir)
    }
    fn enter(s:&mut SettingsStore,who:&str){
        s.resources("scope",who,json!({})).unwrap();
    }
    fn put(s:&mut SettingsStore,packet:&Value)->Value{
        s.resources("merge",A,packet.clone()).unwrap()
    }
    fn init(s:&mut SettingsStore)->Value{
        enter(s,A);
        put(s,&json!({"revision":0,"progress":{}}))
    }
    fn ack(s:&mut SettingsStore,intent:&Value)->Value{
        s.resources("commit",A,json!({"revision":intent["revision"].as_u64().unwrap()+1,"receipt":intent["write"],"progress":{}})).unwrap()
    }
    fn read(intent:&Value)->Value{json!({"revision":intent["revision"].as_u64().unwrap()+1,"value":intent["value"],"progress":{}})}

    #[test]
    fn account_switch_recovers_local_closet_and_never_sends_text_or_input_history(){
        let (mut x,dir)=open();
        x.stats.keys=888888;
        x.wardrobe.fish=1477;
        x.prefs.custom_cat.name="local drawing".into();
        x.prefs.privacy_mode=true;
        x.look_action("save","1","预设",0).unwrap();
        let intent=init(&mut x);
        let transport=intent.to_string();
        for k in ["888888","lastCheckIn","local drawing","keys","privacyMode","paintLayers"]{
            assert!(!transport.contains(k),"private data: {k}");
        }
        assert!(x.resources("scope","../guest",Value::Null).is_err());
        enter(&mut x,"guest");
        assert_eq!(x.wardrobe.fish,30);
        x.wardrobe.fish=7;
        enter(&mut x,B);
        assert_eq!(x.wardrobe.fish,30);
        assert!(x.wardrobe.looks.iter().all(Option::is_none));
        assert_eq!(x.stats.keys,0);
        assert!(x.prefs.privacy_mode);
        assert!(x.resources("commit",A,Value::Null).is_err());
        assert!(x.guard_owner(A).is_err());
        assert!(x.guard_owner("").is_err());
        assert!(x.guard_owner(B).is_ok());
        x.wardrobe.fish=400;
        enter(&mut x,A);
        assert_eq!(x.stats.keys,888888);
        assert_eq!(x.wardrobe.looks[1].as_ref().unwrap().name,"预设");
        assert_eq!(x.wardrobe.fish,1477);
        let mut x=SettingsStore::load(&dir);
        assert_eq!(x.locker.owner,A);
        ack(&mut x,&intent);
        enter(&mut x,B);assert_eq!(x.wardrobe.fish,400);
        enter(&mut x,"guest");assert_eq!(x.wardrobe.fish,7);
    }
    #[test]
    fn two_machines_pay_for_one_hat_and_collect_the_daily_reward_only_once(){
        let (mut x,_)=open();let (mut y,_)=open();
        x.wardrobe.fish=15000;
        let first=init(&mut x);ack(&mut x,&first);
        enter(&mut y,A);
        let pulled=put(&mut y,&read(&first));
        assert!(pulled["write"].is_null());
        assert_eq!(y.wardrobe.fish,15000);
        let hat="head:knit-night";
        let price=wardrobe_price(hat).unwrap();
        assert!(price>0);
        for s in [&mut x,&mut y]{
            assert!(s.unlock_or_equip(hat));
            s.bubble_round("win",3,&local_date()).unwrap();
            s.check_in(&local_date(),1).unwrap();
        }
        x.look_action("save","0","X",0).unwrap();
        y.look_action("save","2","Y",0).unwrap();
        x.earn_fish(33);y.earn_fish(11);
        let mut a=read(&first);
        a["progress"]=json!({"ride":150,"pianoStars":[1,2],"pins":{"rose":"2026-11-30"}});
        let one=put(&mut x,&a);ack(&mut x,&one);
        let mut b=read(&one);
        b["progress"]=json!({"ride":110,"pianoStars":[3,1],"bubbleStars":[3],"pins":{"rose":"2026-12-01"}});
        let two=put(&mut y,&b);
        assert_eq!(two["value"]["fish"],15000-price+210+44);
        let p=&two["value"]["progress"];
        assert_eq!(p["ride"],150);
        assert_eq!(p["pianoStars"],json!([3,2]));
        assert_eq!(p["bubbleStars"],json!([3]));
        assert_eq!(p["pins"]["rose"],"2026-11-30");
        ack(&mut y,&two);
        put(&mut x,&read(&two));
        for s in [x,y]{
            assert_eq!(s.wardrobe.fish,15000-price+210+44);
            assert_eq!(s.wardrobe.looks[0].as_ref().unwrap().name,"X");
            assert_eq!(s.wardrobe.looks[2].as_ref().unwrap().name,"Y");
        }
    }
    #[test]
    fn dropped_reply_then_restart_rebases_only_unsent_progress(){
        let (mut x,dir)=open();
        let first=init(&mut x);
        let again=put(&mut x,&json!({"revision":0,"progress":{}}));
        assert_eq!(first,again);
        x.earn_fish(12);
        x.try_flush().unwrap();
        let mut x=SettingsStore::load(&dir);
        let mut latest=read(&first);
        latest["receipt"]=first["write"].clone();
        latest["revision"]=json!(2);
        latest["value"]["fish"]=json!(35); // Another device earned five more.
        let result=put(&mut x,&latest);
        assert_eq!(result["dirty"],true);
        assert_eq!(x.wardrobe.fish,47);
        let updated=put(&mut x,&latest);
        assert_eq!(updated["value"]["fish"],47);
        ack(&mut x,&updated);
        assert!(put(&mut x,&read(&updated))["write"].is_null());
        assert!(x.resources("merge",A,latest).is_err());
        assert_eq!(x.wardrobe.fish,47);
    }
    #[test]
    fn bad_cloud_data_does_not_replace_a_valid_local_inventory(){
        let (mut x,_)=open();
        let init=init(&mut x);
        ack(&mut x,&init);
        let mut bad=read(&init);
        bad["value"]["wearing"]["outfit"]["top"]=json!(true);
        assert!(x.resources("merge",A,bad).is_err());
        let mut bad=read(&init);bad["value"]["fish"]=json!(-10);
        assert!(x.resources("merge",A,bad).is_err());
        assert_eq!(x.wardrobe.fish,30);
        assert_eq!(x.locker.version,1);
    }
}

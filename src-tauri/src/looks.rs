//! One wardrobe transaction per set or favourite. The WebView only names a
//! collection or a numbered slot. Items, costs and saved settings come from disk.
use crate::settings::{sanitize_prefs, wardrobe_price, Preferences, SettingsStore, WardrobeState};
use crate::closets::{change,item_fits};
use serde::{Deserialize,Serialize};
use serde_json::{json,Value};
use std::collections::{BTreeMap,BTreeSet};
use std::sync::OnceLock;

#[derive(Clone,Debug,Serialize,Deserialize,PartialEq)]
pub struct Look {
    pub name:String,
    pub outfit:BTreeMap<String,Value>,
}

#[derive(Deserialize)]
pub struct Collection { pub id:String, pub parts:Vec<String> }
pub fn collections()-> &'static [Collection] {
    static SETS:OnceLock<Vec<Collection>>=OnceLock::new();
    SETS.get_or_init(||serde_json::from_str(include_str!("../../src/renderer/wardrobe-sets.json")).expect("outfit manifest"))
}
pub const FIELDS:&[&str]=&["coat","furLength","eyeColor","eyeHighlight","eyeStyle","showWhiskers","accessory","accessoryColor","neckAccessory","neckColor","mouthAccessory","faceAccessory","tailAccessory","wingAccessory","ambientEffect","mugStyle","mugColor","showMug","keyboardStyle","keyboardNeon","mouseStyle","gamepadStyle","pawGloves"];
const WEAR:&[(&str,&str)]=&[("head","accessory"),("neck","neckAccessory"),("mouth","mouthAccessory"),
    ("face","faceAccessory"),("wing","wingAccessory"),("tail","tailAccessory"),("aura","ambientEffect")];

pub fn owned(w:&WardrobeState,key:&str)->bool{
    wardrobe_price(key)==Some(0)||w.unlocked.iter().any(|k|k==key)
}
pub fn completed(w:&WardrobeState)->Vec<String>{
    collections().iter().filter(|c|c.parts.iter().all(|k|owned(w,k))).map(|c|c.id.clone()).collect()
}
// Award on the transaction date, even if the journal stays closed for weeks.
pub fn remember(w:&mut WardrobeState) {
    let owned_sets=completed(w);
    w.collected_sets.retain(|id,date|owned_sets.contains(id)
        &&chrono::NaiveDate::parse_from_str(date,"%Y-%m-%d").is_ok());
    for id in owned_sets {
        w.collected_sets.entry(id).or_insert_with(crate::settings::local_date);
    }
}
pub(crate) fn capture(p:&Preferences,name:&str)->Result<Look,String>{
    let data=serde_json::to_value(p).map_err(|_|"无法读取当前穿搭")?;
    let outfit=FIELDS.iter().filter_map(|k|data.get(*k).map(|v|((*k).to_string(),v.clone()))).collect();
    Ok(Look{name:name.trim().chars().filter(|c|!c.is_control()).take(16).collect(),outfit})
}
impl Look {
    pub(crate) fn restore(&self, mut p:Preferences,w:&WardrobeState)->Result<Preferences,String>{
        let coat=self.outfit.get("coat").and_then(Value::as_str).ok_or("未保存宠物")?;
        if !crate::settings::valid_coat(coat) {return Err("找不到这个伙伴".into())}
        change(&mut p,coat,&w.unlocked);
        let mut raw=serde_json::to_value(p).map_err(|_|"穿搭数据无效")?;
        for key in FIELDS{
            if let Some(value)=self.outfit.get(*key){
                if !(value.is_boolean() || value.as_str().is_some_and(|s|s.len()<=40)) {return Err("无效的搭配".into())}
                raw[*key]=value.clone();
            }
        }
        for (slot,key) in WEAR.iter().copied().chain([("mug","mugStyle"),("desk","keyboardStyle")]){
            let id=raw[key].as_str().ok_or("穿搭配置损坏")?;
            let item=format!("{slot}:{id}");
            if !item_fits(coat,&item)||!owned(w,&item){
                return Err("这套搭配包含未拥有或不适配的单品".into());
            }
        }
        if raw["keyboardNeon"]==true && !owned(w,"desk:neon"){return Err("尚未解锁幻彩键盘".into())}
        let rebuilt=serde_json::from_value(raw).map_err(|_|"搭配数据损坏")?;
        Ok(sanitize_prefs(rebuilt))
    }
}
impl SettingsStore {
    pub fn look_action(&mut self,action:&str,id:&str,name:&str,expected:u64)->Result<(),String>{
        let mut p=self.prefs.clone();
        let mut w=self.wardrobe.clone();
        if action=="collect" {
            let set=collections().iter().find(|x|x.id==id).ok_or("未找到套装")?;
            let mut outfit=BTreeMap::new();
            for (_,key) in WEAR{outfit.insert((*key).to_string(),json!("none"));}
            for key in ["accessoryColor","neckColor"] {outfit.insert(key.into(),json!("auto"));}
            outfit.insert("coat".into(),json!(p.coat));
            let mut due=0_u64;
            let mut seen=BTreeSet::new();
            for item in &set.parts{
                let (slot,id)=item.split_once(':').ok_or("无效单品")?;
                if !seen.insert(slot)||!item_fits(&p.coat,item){return Err("当前伙伴不适合这套穿搭".into())}
                let field=WEAR.iter().find(|(s,_)|*s==slot).ok_or("无效部位")?.1;
                outfit.insert(field.into(),json!(id));
                let price=wardrobe_price(item).ok_or("未找到价格")?;
                if !w.unlocked.contains(item) {
                    due=due.checked_add(price).ok_or("价格异常")?;
                    if price>0 { w.paid.insert(item.clone(),price); }
                    w.unlocked.push(item.clone());
                }
            }
            if due!=expected {return Err("已拥有的单品发生变化，请核对差价".into())}
            w.fish=w.fish.checked_sub(due).ok_or("小鱼干不足")?;
            p=Look{name:String::new(),outfit}.restore(p,&w)?;
        }else{
            let index=id.parse::<usize>().ok().filter(|i|*i<3).ok_or("请选择衣柜中的三个位置之一")?;
            match action{
                "save"=>w.looks[index]=Some(capture(&p,name)?),
                "clear"=>w.looks[index]=None,
                "wear"=>p=w.looks[index].as_ref().ok_or("这个位置还是空的")?.restore(p,&w)?,
                _=>return Err("不支持的衣柜操作".into())
            }
        }
        remember(&mut w);
        let old_p=std::mem::replace(&mut self.prefs,p);
        let old_w=std::mem::replace(&mut self.wardrobe,w);
        if self.try_flush().is_err(){
            self.prefs=old_p;
            self.wardrobe=old_w;
            return Err("保存失败，未消费小鱼干".into());
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests{
    use super::*;
    use std::sync::atomic::{AtomicUsize,Ordering};
    fn store()->SettingsStore{
        static COUNT:AtomicUsize=AtomicUsize::new(1);
        let dir=std::env::temp_dir().join(format!("mt-looks-{}-{}-{}",std::process::id(),COUNT.fetch_add(1,Ordering::SeqCst),std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos()));
        std::fs::create_dir_all(&dir).unwrap();
        let mut s=SettingsStore::load(&dir);
        s.wardrobe.fish=100_000;
        s
    }
    #[test] fn all_collections_redeem_once(){
        let mut s=store();
        let n=collections().len();
        assert!(n>=16);
        for c in collections(){
            let due=c.parts.iter().filter(|k|!owned(&s.wardrobe,k)).map(|k|wardrobe_price(k).unwrap()).sum::<u64>();
            let before=s.wardrobe.fish;
            assert!(s.look_action("collect",&c.id,"",due+1).is_err());
            assert_eq!(s.wardrobe.fish,before);
            s.look_action("collect",&c.id,"",due).unwrap();
            assert!(completed(&s.wardrobe).contains(&c.id));
            s.look_action("collect",&c.id,"",0).unwrap();
            assert_eq!(s.wardrobe.fish,before-due);
        }
        assert_eq!(completed(&s.wardrobe).len(),n);
        assert_eq!(s.wardrobe.collected_sets.len(),n);
        s.wardrobe.collected_sets.insert("block".into(),"2025-03-21".into());
        s.look_action("collect","block","",0).unwrap();
        assert_eq!(&s.wardrobe.collected_sets["block"],"2025-03-21");
    }
    #[test] fn atomic_if_incompatible_or_insufficient(){
        let mut s=store();
        s.wardrobe.fish=0;
        let before=s.wardrobe.unlocked.clone();
        assert!(s.look_action("collect","circus","",525).is_err());
        assert_eq!(s.wardrobe.unlocked,before);
        s.wardrobe.fish=9900;
        assert!(s.look_action("collect","idol","",0).is_err());
        assert_eq!(s.wardrobe.fish,9900);
        assert_eq!(s.wardrobe.unlocked,before);
        assert!(s.look_action("save","3","",0).is_err());
    }
    #[test] fn favourites_keep_identity_and_leave_device_switches_untouched(){
        let mut s=store();
        s.prefs.coat="custom".into();
        assert!(s.unlock_or_equip("neck:street-gold"));
        let first=s.wardrobe.fish;
        s.look_action("collect","block","",540+210+185).unwrap();
        assert_eq!(s.wardrobe.fish,first-935);
        s.look_action("save","0","音乐节",0).unwrap();
        assert!(!s.set_value("coat",json!("pug")));
        assert!(s.set_value("coat",json!("ragdoll")));
        s.prefs.knit_auto_wear=false;
        s.look_action("save","1","布偶",0).unwrap();
        s.look_action("wear","0","",0).unwrap();
        assert_eq!(s.prefs.coat,"custom");
        assert_eq!(s.prefs.neck_accessory,"street-gold");
        assert_eq!(s.prefs.accessory,"knit-night");
        assert_eq!(s.prefs.face_accessory,"face-club");
        assert!(!s.prefs.knit_auto_wear);
        s.look_action("wear","1","",0).unwrap();
        assert_eq!(s.prefs.coat,"ragdoll");
        s.look_action("clear","0","",0).unwrap();
        assert!(s.look_action("wear","0","",0).is_err());
    }
}

//! The archive is not part of menu broadcasts or the input hook's 5s save.
//! It is updated only when the local date changes. Never store keystrokes.
use crate::activity::Activity;
use crate::settings::{CustomCatConfig, Preferences, Stats};
use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, fs, io, path::{Path, PathBuf}, sync::OnceLock};

const MAX_DAYS: usize = 366;
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all="camelCase")]
pub struct Day {
    pub stats: Stats,
    pub activity: Activity,
    pub coat: String,
    #[serde(skip_serializing_if="Option::is_none")]
    pub custom_cat: Option<CustomCatConfig>,
    pub fish: u64,
}

pub struct Journal {
    path: PathBuf,
    pub entries: BTreeMap<String, Day>,
    pending: std::cell::Cell<bool>,
}

impl Journal {
    pub fn load(dir: &Path) -> Self {
        let path=dir.join("review-history.json");
        let entries=fs::read(&path).ok()
            .and_then(|bytes|serde_json::from_slice::<BTreeMap<String, serde_json::Value>>(&bytes).ok())
            .unwrap_or_default().into_iter().rev().filter_map(|(date,row)| {
                let day=serde_json::from_value::<Day>(row).ok()?;
                if date!=day.stats.date || date!=day.activity.date || date.parse::<chrono::NaiveDate>().is_err() { return None; }
                Some((date,day))
            }).take(MAX_DAYS).collect();
        Self {path,entries,pending:std::cell::Cell::new(false)}
    }
    pub fn archive(&mut self, stats:&Stats, activity:&Activity, prefs:&Preferences, fish:u64) {
        let date=&activity.date;
        if date!=&stats.date || date.parse::<chrono::NaiveDate>().is_err() {return;}
        // When a system clock moves backwards a second observation must
        // never erase a previous day's confirmed pull.
        if self.entries.get(date).is_some_and(|old|old.activity.last_check_in==*date && activity.last_check_in!=*date) {return;}
        let custom_cat=(prefs.coat=="custom").then(||{
            let mut pic=prefs.custom_cat.clone();
            pic.name.clear();
            pic
        });
        self.entries.insert(date.clone(),Day{stats:stats.clone(),activity:activity.clone(),coat:prefs.coat.clone(),custom_cat,fish});
        while self.entries.len()>MAX_DAYS {self.entries.pop_first();}
        self.pending.set(true);
    }
    pub fn copy_to(&self,dir:&Path) -> Self {
        Self {path:dir.join("review-history.json"),entries:self.entries.clone(),pending:std::cell::Cell::new(true)}
    }
    pub fn flush(&self) -> io::Result<()> {
        if !self.pending.get() {return Ok(());}
        let tmp=self.path.with_extension("json.tmp");
        if let Some(dir)=self.path.parent() {fs::create_dir_all(dir)?;}
        fs::write(&tmp,serde_json::to_vec(&self.entries)?)?;
        fs::rename(tmp,&self.path)?;
        self.pending.set(false);
        Ok(())
    }
}

// The renderer supplies only a tier ID. Both the milestone and its items
// always come from the shipped catalogue, never from client IPC parameters.
#[derive(Deserialize)]
struct Tier {
    id:String,
    at:[u64;3],
    gifts:[String;2],
}
pub fn reward(id:&str, keys:u64)->Option<&'static [String;2]> {
    static TIERS:OnceLock<Vec<Tier>>=OnceLock::new();
    TIERS.get_or_init(||serde_json::from_str(include_str!("../../src/renderer/receipt/ranks.json"))
        .expect("invalid rank definitions"))
        .iter().find(|t| t.id==id && keys>=t.at[0]).map(|t|&t.gifts)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn untrusted_reward_ids_cannot_choose_their_own_prize() {
        assert_eq!(reward("head:halo",u64::MAX),None);
        assert_eq!(reward("letter",35_999),None);
        assert_eq!(reward("letter",36_000).unwrap()[0],"head:knit-tide");
    }
}

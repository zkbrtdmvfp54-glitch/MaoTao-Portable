//! Daily counters for the receipt. No input text or individual event log.
use chrono::{NaiveDate, Timelike};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Draw {
    roll: u16,
    level: u8,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Activity {
    pub date: String,
    keys: [u64; 24],
    clicks: [u64; 24],
    pets: u64,
    pub companion_sec: u64,
    focus_sec: u64,
    pub focus_sessions: u64,
    peak: u64,
    minute: i64,
    minute_keys: u64,
    pub last_check_in: String,
    // Counters survive the 24 h grid and the rolling history window.
    pub total_keys: u64,
    pub total_clicks: u64,
    pub total_focus_sec: u64,
    pub total_pets: u64,
    draw: Option<Draw>,
    days: u64,
    streak: u64,
}

impl Activity {
    pub fn seed_counters(&mut self, keys: u64, clicks: u64) {
        self.total_keys = self.total_keys.max(keys).max(self.keys.iter().copied().fold(0, u64::saturating_add));
        self.total_clicks = self.total_clicks.max(clicks).max(self.clicks.iter().copied().fold(0, u64::saturating_add));
        self.total_focus_sec = self.total_focus_sec.max(self.focus_sec);
        self.total_pets = self.total_pets.max(self.pets);
    }

    pub fn rollover(&mut self, today: &str) {
        if self.date != today {
            *self = Self {
                date: today.into(),
                last_check_in: std::mem::take(&mut self.last_check_in),
                total_keys: self.total_keys,
                total_clicks: self.total_clicks,
                total_focus_sec: self.total_focus_sec,
                total_pets: self.total_pets,
                days: self.days,
                streak: self.streak,
                ..Self::default()
            };
        }
    }
    pub fn count(&mut self, kind: &str, time: chrono::DateTime<chrono::Local>) {
        let hour = time.hour() as usize;
        match kind {
            "keys" => {
                self.total_keys = self.total_keys.saturating_add(1);
                self.keys[hour] = self.keys[hour].saturating_add(1);
                let minute = time.timestamp().div_euclid(60);
                if self.minute != minute {
                    self.minute = minute;
                    self.minute_keys = 0;
                }
                self.minute_keys = self.minute_keys.saturating_add(1);
                self.peak = self.peak.max(self.minute_keys);
            }
            "clicks" => {
                self.total_clicks = self.total_clicks.saturating_add(1);
                self.clicks[hour] = self.clicks[hour].saturating_add(1);
            }
            "pets" => {
                self.total_pets = self.total_pets.saturating_add(1);
                self.pets = self.pets.saturating_add(1);
            }
            _ => {}
        }
    }
    pub fn tick(&mut self, focus: bool) {
        self.companion_sec = self.companion_sec.saturating_add(1);
        if focus {
            self.total_focus_sec = self.total_focus_sec.saturating_add(1);
            self.focus_sec = self.focus_sec.saturating_add(1);
        }
    }
    pub fn check_in(&mut self, level: u8) -> bool {
        if self.last_check_in >= self.date {
            return false;
        }
        let yesterday = self.date.parse::<NaiveDate>().ok().and_then(|d| d.pred_opt());
        self.streak = if yesterday.is_some() && yesterday == self.last_check_in.parse().ok() {
            self.streak.saturating_add(1)
        } else {
            1
        };
        self.days = self.days.saturating_add(1);
        self.last_check_in.clone_from(&self.date);
        // The draw and the daily reward are persisted in the same transaction.
        self.draw = Some(Draw { roll: fastrand::u16(0..3000), level: level.clamp(1, 5) });
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn hour_counts_peak_and_rollover() {
        let mut a = Activity::default();
        a.rollover("2026-12-31");
        let now = chrono::Local::now();
        a.count("keys",now);
        a.count("keys",now);
        a.count("clicks",now);
        a.count("keys",now + chrono::Duration::minutes(1));
        a.tick(true);
        a.tick(false);
        assert_eq!((a.peak,a.focus_sec,a.companion_sec), (2,1,2));
        assert_eq!(a.keys.iter().sum::<u64>(),3);
        assert_eq!(a.clicks.iter().sum::<u64>(),1);
        assert!(a.check_in(1));
        let roll = a.draw.as_ref().unwrap().roll;
        assert!(!a.check_in(5));
        let draw = a.draw.as_ref().unwrap();
        assert!(roll < 3000);
        assert_eq!((draw.roll,draw.level), (roll,1));
        a.rollover("2027-01-01");
        assert_eq!(a.keys,[0;24]);
        assert!(a.check_in(1));
        assert_eq!((a.days,a.streak),(2,2));
        a.rollover("2027-01-04");
        assert!(a.check_in(1));
        assert_eq!((a.days,a.streak),(3,1));
    }
}

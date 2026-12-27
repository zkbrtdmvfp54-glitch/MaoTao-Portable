use std::sync::Arc;
use chrono::Local;
use crate::activity::Activity;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};

fn deserialize_sock_height<'de, D>(deserializer: D) -> Result<f64, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let Some(value) = Option::<f64>::deserialize(deserializer)? else {
        return Ok(45.0);
    };
    Ok(if value > 0.0 && value <= 1.0 {
        value * 100.0
    } else {
        value
    })
}

fn deserialize_update_notice<'de, D>(deserializer: D) -> Result<UpdateNoticeState, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let value = Value::deserialize(deserializer)?;
    Ok(serde_json::from_value(value).unwrap_or_default())
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Position {
    pub x: i32,
    pub y: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct CustomCatConfig {
    pub name: String,
    pub pattern: String,
    pub fur: String,
    pub pattern_color: String,
    pub calico_color: String,
    pub chest_color: String,
    pub inner_color: String,
    pub nose_color: String,
    pub eye_left: String,
    pub eye_right: String,
    pub line_color: String,
    pub blush_enabled: bool,
    pub blush_color: String,
    pub blush_strength: f64,
    pub tabby: bool,
    pub spots: bool,
    pub van_cap: bool,
    pub light_muzzle: bool,
    pub light_bib: bool,
    pub tuxedo: bool,
    pub white_socks: bool,
    pub calico_patches: bool,
    pub points: bool,
    pub show_inner_ear: bool,
    pub show_nose_mouth: bool,
    pub shaded: bool,
    pub long_hair: bool,
    pub fur_scale: f64,
    pub fur_style: String,
    pub ear_tufts: bool,
    pub face_pattern: String,
    pub body_pattern: String,
    pub tail_pattern: String,
    pub face_spread: f64,
    pub head_size: f64,
    pub head_w: f64,
    pub body_w: f64,
    pub ear_size: f64,
    pub ear_spread: f64,
    pub eye_size: f64,
    pub eye_spread: f64,
    pub eye_tilt: f64,
    pub tail_thick: f64,
    pub muzzle_white: f64,
    #[serde(deserialize_with = "deserialize_sock_height")]
    pub sock_height: f64,
    pub pattern_strength: f64,
    pub pattern_intensity: f64,
    // Settings undo snapshots share unchanged hand-drawn textures.
    pub paint_layers: Option<Arc<Value>>,
}

impl Default for CustomCatConfig {
    fn default() -> Self {
        Self {
            name: "我的小猫".into(),
            pattern: "custom".into(),
            fur: "#ebb064".into(),
            pattern_color: "#c97b34".into(),
            calico_color: "#262426".into(),
            chest_color: "#fff8ec".into(),
            inner_color: "#efb09e".into(),
            nose_color: "#df918d".into(),
            eye_left: "#99b854".into(),
            eye_right: "#99b854".into(),
            line_color: "auto".into(),
            blush_enabled: true,
            blush_color: "#f38da1".into(),
            blush_strength: 0.45,
            tabby: true,
            spots: false,
            van_cap: false,
            light_muzzle: true,
            light_bib: true,
            tuxedo: false,
            white_socks: false,
            calico_patches: false,
            points: false,
            show_inner_ear: true,
            show_nose_mouth: true,
            shaded: false,
            long_hair: false,
            fur_scale: 0.0,
            fur_style: "fluffy".into(),
            ear_tufts: false,
            face_pattern: "auto".into(),
            body_pattern: "auto".into(),
            tail_pattern: "auto".into(),
            face_spread: 50.0,
            head_size: 1.0,
            head_w: 1.0,
            body_w: 1.0,
            ear_size: 1.0,
            ear_spread: 1.0,
            eye_size: 1.0,
            eye_spread: 1.0,
            eye_tilt: 0.11,
            tail_thick: 1.0,
            muzzle_white: 0.42,
            sock_height: 45.0,
            pattern_strength: 0.88,
            pattern_intensity: 88.0,
            paint_layers: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct KeyboardCustomConfig {
    pub case: String,
    pub plain: String,
    #[serde(rename = "mod")]
    pub mod_key: String,
    pub accent: String,
    pub mug: String,
}

impl Default for KeyboardCustomConfig {
    fn default() -> Self {
        Self {
            case: "#1c1d1a".into(),
            plain: "#fbfbf3".into(),
            mod_key: "#e3dfce".into(),
            accent: "#f2b25c".into(),
            mug: "#9ac3e0".into(),
        }
    }
}

fn mug_style(value: &str) -> bool {
    valid_item("mug", value)
}

fn accent_color(value: &str) -> bool {
    value == "auto" || (value.starts_with('#') && value.len() == 7 && value[1..].bytes().all(|c| c.is_ascii_hexdigit()))
}

fn mug_color(value: &str) -> bool {
    accent_color(value)
}

// A malformed or missing colour must not discard other preferences on upgrade.
fn cursor_saved_color<'de, D: serde::Deserializer<'de>>(d: D) -> Result<String, D::Error> {
    let value = Value::deserialize(d)?;
    Ok(value.as_str().filter(|s| accent_color(s)).unwrap_or("auto").to_ascii_lowercase())
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct Preferences {
    pub top: bool,
    pub keyboard: bool,
    pub sound: bool,
    pub key_sound: bool,
    pub focus_mode: bool,
    pub standby_mode: bool,
    pub volume: f64,
    pub size: String,
    pub scale: f64,
    pub dock: String,
    pub view: String,
    pub keyboard_style: String,
    pub keyboard_custom: KeyboardCustomConfig,
    pub keyboard_neon: bool,
    pub show_mug: bool,
    pub mug_style: String,
    pub mug_color: String,
    pub show_note_fab: bool,
    pub show_whiskers: bool,
    pub paw_gloves: String,
    pub theme: String,
    pub coat: String,
    pub pet_outfits: std::collections::BTreeMap<String, crate::closets::Outfit>,
    pub fur_length: String,
    pub eye_color: String,
    pub eye_highlight: String,
    pub eye_style: String,
    // Only present while trying on a hat. Never restore a trial from disk.
    #[serde(skip_deserializing, skip_serializing_if = "Option::is_none")]
    pub preview_head: Option<bool>,
    pub accessory: String,
    pub accessory_color: String,
    pub neck_accessory: String,
    pub mouth_accessory: String,
    pub tail_accessory: String,
    pub face_accessory: String,
    pub wing_accessory: String,
    pub knit_auto_wear: bool,
    pub ambient_effect: String,
    pub neck_color: String,
    pub mouse_style: String,
    pub companion_enabled: bool,
    pub companion_coat: String,
    pub companion_fur_length: String,
    pub custom_cat: CustomCatConfig,
    pub personality: String,
    pub sleep_minutes: u32,
    pub left_mouse: bool,
    pub numpad: bool,
    pub show_key_chips: bool,
    pub privacy_mode: bool,
    pub click_through: bool,
    pub pass_through_opacity: f64,
    pub power_save: bool,
    #[serde(default)]
    pub light_renderer: bool,
    pub easter_eggs_enabled: bool,
    pub idle_fps_throttle: bool,
    pub focus_minutes: u32,
    pub break_minutes: u32,
    pub hide_on_close: bool,
    pub auto_edge_snap: bool,
    pub launch_at_startup: bool,
    pub key_switch: String,
    pub key_pitch: f64,
    pub mouse_sound: String,
    pub purr_sound: bool,
    pub mirror_mouse: bool,
    pub fullscreen_hide: bool,
    pub sticker_outline: bool,
    pub sticker_outline_color: String,
    pub keyboard_material: String,
    pub keyboard_rgb_mode: String,
    pub gamepad_mode: String,
    pub gamepad_style: String,
    pub gamepad_deadzone: f64,
    pub snow_enabled: bool,
    pub snow_mode: String,
    pub snow_buddies: [u8; 6],
    pub snow_plow: String,
    pub snow_sleigh: bool,
    pub key_bubble_style: String,
    pub cursor_enabled: bool,
    #[serde(deserialize_with = "cursor_family")]
    pub cursor_pack: String,
    #[serde(deserialize_with = "cursor_saved_coat")]
    pub cursor_follow_coat: String,
    pub cursor_follow_speed: u32,
    pub cursor_gap: u32,
    #[serde(deserialize_with = "cursor_saved_color")]
    pub cursor_color: String,
    pub cursor_style: String,
    pub cursor_size: u32,
    pub cursor_link_coat: bool,
    pub position: Option<Position>,
}

fn cursor_coat_allowed(value: &str) -> bool {
    matches!(value, "current" | "solidblack" | "black" | "silvertabby" | "siamese" | "ragdoll" | "calico" | "custom")
}

fn cursor_saved_coat<'de, D: serde::Deserializer<'de>>(d: D) -> Result<String, D::Error> {
    let saved = String::deserialize(d)?;
    Ok(if cursor_coat_allowed(&saved) { saved } else { "solidblack".into() })
}

fn cursor_family<'de,D:serde::Deserializer<'de>>(d:D)->Result<String,D::Error>{
    let saved=String::deserialize(d)?;
    Ok(if saved=="follow" {saved} else {"classic".into()})
}

impl Default for Preferences {
    fn default() -> Self {
        Self {
            top: true,
            keyboard: true,
            sound: true,
            key_sound: true,
            focus_mode: false,
            standby_mode: false,
            volume: 0.7,
            size: "medium".into(),
            scale: 1.0,
            dock: "right".into(),
            view: "cat".into(),
            keyboard_style: "cream".into(),
            keyboard_custom: KeyboardCustomConfig::default(),
            keyboard_neon: false,
            show_mug: true,
            mug_style: "auto".into(),
            mug_color: "auto".into(),
            show_note_fab: true,
            show_whiskers: true,
            paw_gloves: "auto".into(),
            theme: "cream".into(),
            coat: "maotao".into(),
            pet_outfits: Default::default(),
            fur_length: "auto".into(),
            eye_color: "auto".into(),
            eye_highlight: "sparkle".into(),
            eye_style: "auto".into(),
            preview_head: None,
            accessory: "crown".into(),
            accessory_color: "auto".into(),
            neck_accessory: "none".into(),
            mouth_accessory: "none".into(),
            tail_accessory: "none".into(),
            face_accessory: "none".into(),
            wing_accessory: "none".into(),
            knit_auto_wear: true,
            ambient_effect: "none".into(),
            neck_color: "auto".into(),
            mouse_style: "classic".into(),
            companion_enabled: false,
            companion_coat: "calico".into(),
            companion_fur_length: "auto".into(),
            custom_cat: CustomCatConfig::default(),
            personality: "balanced".into(),
            sleep_minutes: 5,
            left_mouse: false,
            numpad: false,
            show_key_chips: true,
            privacy_mode: false,
            click_through: false,
            pass_through_opacity: 0.28,
            power_save: false,
            light_renderer: false,
            easter_eggs_enabled: true,
            idle_fps_throttle: true,
            focus_minutes: 25,
            break_minutes: 5,
            hide_on_close: true,
            auto_edge_snap: true,
            launch_at_startup: false,
            key_switch: "brown".into(),
            key_pitch: 0.0,
            mouse_sound: "crisp".into(),
            purr_sound: true,
            mirror_mouse: false,
            fullscreen_hide: false,
            sticker_outline: true,
            sticker_outline_color: "#EFE9DC".into(),
            keyboard_material: "matte".into(),
            keyboard_rgb_mode: "wave".into(),
            gamepad_mode: "auto".into(),
            gamepad_style: "cream".into(),
            gamepad_deadzone: 0.15,
            snow_enabled: false,
            snow_mode: "screen".into(),
            snow_buddies: [0, 1, 1, 0, 0, 0],
            snow_plow: "yellow".into(),
            snow_sleigh: true,
            key_bubble_style: "classic".into(),
            cursor_enabled: false,
            cursor_pack: "classic".into(),
            cursor_follow_coat: "solidblack".into(),
            cursor_follow_speed: 2000,
            cursor_gap: 15,
            cursor_color: "auto".into(),
            cursor_style: "mochi".into(),
            cursor_size: 48,
            cursor_link_coat: true,
            position: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Stats {
    pub date: String,
    pub keys: u64,
    pub clicks: u64,
}

impl Stats {
    pub fn today() -> Self {
        Self {
            date: local_date(),
            keys: 0,
            clicks: 0,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PomodoroState {
    pub phase: String,
    pub paused: bool,
    pub remaining_sec: u32,
    pub rounds: u32,
}

impl PomodoroState {
    pub fn new(focus_minutes: u32) -> Self {
        Self {
            phase: "idle".into(),
            paused: false,
            remaining_sec: focus_minutes.max(1) * 60,
            rounds: 0,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct WardrobeState {
    // Real debits and once-per-day credits allow a safe three-way merge.
    pub paid: std::collections::BTreeMap<String,u64>,
    pub credits: std::collections::BTreeSet<String>,
    pub looks: [Option<crate::looks::Look>;3],
    pub collected_sets: std::collections::BTreeMap<String,String>,
    pub fish: u64,
    pub rod: String,
    pub unlocked: Vec<String>,
    pub key_progress: u32,
    pub pet_progress: u32,
    pub last_daily_bonus: String,
    pub bubble_day: String,
}

const STARTER_UNLOCKED: &[&str] = &[
    "rod:sprout",
    "head:none",
    "head:crown",
    "head:headphones",
    "head:xmas",
    "head:antler",
    "head:birthday",
    "mouth:none",
    "mouth:lolly",
    "tail:none",
    "face:none", "wing:none",
    "face:face-bandage", "wing:wing-bud",
    "tail:tip-band",
    "neck:street-id",
    "aura:none",
    "aura:letters",
    "mug:auto",
    "mug:moonbun",
    "neck:bag-bear",
    "neck:none",
    "neck:bell",
    "neck:xmascape",
    "neck:xmasscarf",
    "desk:cream",
    "desk:matcha",
    "desk:custom",
];

// Achievement rewards cannot go through the generic zero-price purchase path.
pub const CHROMATIC_KEYBOARD: &str = "desk:neon";
const CHROMATIC_SPECIES: u64 = 126;

// Both desktop runtimes charge from the same table, including on an offline install.
pub fn wardrobe_price(item_key: &str) -> Option<u64> {
    static PRICES: std::sync::OnceLock<std::collections::HashMap<String, u64>> = std::sync::OnceLock::new();
    let prices = PRICES.get_or_init(|| {
        serde_json::from_str(include_str!("../../src/renderer/wardrobe-prices.json"))
            .expect("invalid bundled wardrobe prices")
    });
    prices.get(item_key).copied()
}

fn valid_item(slot: &str, id: &str) -> bool {
    id.len() <= 40 && wardrobe_price(&format!("{slot}:{id}")).is_some()
}

// The first release charged for the dried fish and rose in the head slot.
fn migrate_mouth_inventory(items: &mut Vec<String>) {
    for id in ["fish", "rose"] {
        let old = format!("head:{id}");
        let new = format!("mouth:{id}");
        if items.iter().any(|k| k == &old) {
            items.retain(|k| k != &old);
            if !items.contains(&new) { items.push(new); }
        }
    }
}

impl Default for WardrobeState {
    fn default() -> Self {
        Self {
            paid: Default::default(),
            credits: Default::default(),
            looks: Default::default(),
            collected_sets: Default::default(),
            fish: 30,
            rod: "sprout".into(),
            unlocked: STARTER_UNLOCKED.iter().map(|s| (*s).into()).collect(),
            key_progress: 0,
            pet_progress: 0,
            last_daily_bonus: local_date(),
            bubble_day: String::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WardrobeTrial {
    pub item_key: String,
    pub color_id: String,
}

// The live pet receives a read-only subset of the wardrobe. The outfit it
// chooses exists only in its renderer, outside saved settings and backups.
#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PetPreferences {
    #[serde(flatten)]
    pub prefs: Preferences,
    owned_wearables: Vec<String>,
    preview_slot: Option<String>,
    outfit_revision: [u32; 2],
}

pub fn resolve_wardrobe_preview(prefs: &Preferences, trial: Option<&WardrobeTrial>) -> Preferences {
    let mut out = prefs.clone();
    if let Some(t) = trial {
        if !crate::closets::item_fits(&prefs.coat, &t.item_key) { return out; }
        if let Some((slot, id)) = t.item_key.split_once(':') {
            let col = if t.color_id.is_empty() { "auto" } else { t.color_id.as_str() };
            match slot {
                "head" => {
                    out.preview_head = Some(true);
                    out.accessory = id.into();
                    out.accessory_color = col.into();
                }
                "neck" => {
                    out.neck_accessory = id.into();
                    out.neck_color = col.into();
                }
                "mouth" => out.mouth_accessory = id.into(),
                "tail" => out.tail_accessory = id.into(),
                "face" => out.face_accessory = id.into(),
                "wing" => out.wing_accessory = id.into(),
                "aura" => out.ambient_effect = id.into(),
                "mug" => {
                    out.mug_style = id.into();
                    out.show_mug = true;
                }
                "desk" => {
                    out.keyboard_style = id.into();
                }
                _ => {}
            }
        }
    }
    out
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MenuStateSnapshot {
    pub cursor_status: &'static str,
    pub resource_owner: String,
    pub prefs: Preferences,
    pub stats: Stats,
    pub activity: Activity,
    pub wardrobe: WardrobeState,
    pub wardrobe_trial: Option<WardrobeTrial>,
    pub pomodoro: PomodoroState,
    pub listening: bool,
    pub visible: bool,
    pub unavailable_reason: String,
    pub version: String,
    pub wayland_session: bool,
    pub update_notice: UpdateNoticeState,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateRelease {
    pub version: String,
    pub release_date: String,
    pub title: String,
    pub download_url: String,
    #[serde(default)]
    pub highlights: Vec<String>,
    #[serde(default)]
    pub force_notice: bool,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateNoticeState {
    #[serde(default)]
    pub ignored_version: Option<String>,
    #[serde(default)]
    pub last_checked_at: Option<String>,
    #[serde(default)]
    pub last_auto_check_at: Option<String>,
    #[serde(default)]
    pub latest: Option<UpdateRelease>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct TankLayout {
    pub pinned: bool,
    pub x: i32,
    pub y: i32,
    pub percent: u16,
}

#[derive(Debug, Serialize, Deserialize)]
struct PersistedFile {
    #[serde(default)]
    locker: crate::locker::Cache,
    #[serde(default)]
    tank_layout: Option<TankLayout>,
    #[serde(default)]
    kitchen: [crate::kitchen::Book; 2],
    #[serde(default)]
    fishing_receipt: Option<(String, i64)>,
    #[serde(default)]
    prefs: Preferences,
    stats: Option<Stats>,
    #[serde(default, deserialize_with = "deserialize_activity")]
    activity: Activity,
    wardrobe: Option<WardrobeState>,
    #[serde(default)]
    presets: Vec<Value>,
    #[serde(default, deserialize_with = "deserialize_update_notice")]
    update_notice: UpdateNoticeState,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupArchive {
    pub schema_version: u32,
    pub exported_at: String,
    pub config: Preferences,
    pub stats: Stats,
    pub inventory: WardrobeState,
    #[serde(default)]
    pub presets: Vec<Value>,
}

// A malformed optional receipt cannot invalidate the rest of preferences.json.
fn deserialize_activity<'de, D: serde::Deserializer<'de>>(d: D) -> Result<Activity, D::Error> {
    Ok(serde_json::from_value(Value::deserialize(d)?).unwrap_or_default())
}

pub fn local_date() -> String {
    Local::now().format("%Y-%m-%d").to_string()
}

pub struct SettingsStore {
    pub(crate) locker: crate::locker::Cache,
    pub journal: crate::review::Journal,
    pub tank_layout: Option<TankLayout>,
    pub(crate) kitchen: [crate::kitchen::Book; 2],
    pub(crate) file: PathBuf,
    pub(crate) fishing_receipt: Option<(String, i64)>,
    pub prefs: Preferences,
    pub stats: Stats,
    pub activity: Activity,
    pub wardrobe: WardrobeState,
    pub presets: Vec<Value>,
    pub update_notice: UpdateNoticeState,
    pub(crate) history: Vec<Preferences>,
}

impl SettingsStore {
    pub fn pet_preferences(&self, trial: Option<&WardrobeTrial>, outfit_revision: [u32; 2]) -> PetPreferences {
        let owned_wearables = self.wardrobe.unlocked.iter()
            .filter(|key| key.starts_with("head:") || key.starts_with("neck:"))
            .filter(|key| !key.ends_with(":none") && wardrobe_price(key).is_some())
            .cloned()
            .collect();
        PetPreferences {
            prefs: resolve_wardrobe_preview(&self.prefs, trial),
            owned_wearables,
            preview_slot: trial.and_then(|t| t.item_key.split_once(':')).map(|(slot, _)| slot.into()),
            outfit_revision,
        }
    }

    pub fn load(dir: &Path) -> Self {
        let mut locker=crate::locker::Cache::default();
        let file = dir.join("preferences.json");
        let mut prefs = Preferences::default();
        let mut stats = Stats::today();
        let mut activity = Activity::default();
        let mut wardrobe = WardrobeState::default();
        let mut presets = Vec::new();
        let mut update_notice = UpdateNoticeState::default();
        let mut had_wardrobe = false;
        let mut fishing_receipt = None;
        let mut kitchen = Default::default();
        let mut tank_layout = None;

        if let Ok(raw) = fs::read_to_string(&file) {
            if let Ok(parsed) = serde_json::from_str::<PersistedFile>(&raw) {
                prefs = sanitize_prefs(parsed.prefs);
                locker=parsed.locker;
                activity = parsed.activity;
                if let Some(s) = parsed.stats {
                    if s.date.parse::<chrono::NaiveDate>().is_ok() {
                        stats = s;
                    }
                }
                if let Some(w) = parsed.wardrobe {
                    had_wardrobe = true;
                    wardrobe = w;
                }
                presets = parsed.presets;
                update_notice = parsed.update_notice;
                fishing_receipt = parsed.fishing_receipt;
                kitchen = parsed.kitchen;
                tank_layout = parsed.tank_layout;
            }
        }

        let today = local_date();
        let daily_credit=format!("open:{today}");
        let got_bonus = had_wardrobe && !wardrobe.last_daily_bonus.is_empty() && wardrobe.last_daily_bonus != today && !wardrobe.credits.contains(&daily_credit);
        if got_bonus {
            wardrobe.fish = wardrobe.fish.saturating_add(5);
            wardrobe.credits.insert(daily_credit);
        }
        wardrobe.last_daily_bonus = today;
        wardrobe.key_progress %= 120;
        wardrobe.pet_progress %= 5;
        migrate_mouth_inventory(&mut wardrobe.unlocked);
        crate::looks::remember(&mut wardrobe);
        for key in &mut wardrobe.unlocked { *key = crate::closets::upgrade_key(key); }
        let mut clean_unlocked: Vec<String> = Vec::new();
        for k in STARTER_UNLOCKED {
            if !clean_unlocked.iter().any(|existing| existing == k) {
                clean_unlocked.push((*k).into());
            }
        }
        for k in &wardrobe.unlocked {
            if (k == CHROMATIC_KEYBOARD || wardrobe_price(k).is_some())
                && !clean_unlocked.iter().any(|existing| existing == k)
            {
                clean_unlocked.push(k.clone());
            }
        }
        if prefs.keyboard_neon && !clean_unlocked.iter().any(|key| key == CHROMATIC_KEYBOARD) {
            clean_unlocked.push(CHROMATIC_KEYBOARD.into());
        }
        for equipped in [
            format!("head:{}", prefs.accessory),
            format!("neck:{}", prefs.neck_accessory),
            format!("mouth:{}", prefs.mouth_accessory),
            format!("tail:{}", prefs.tail_accessory),
            format!("face:{}", prefs.face_accessory),
            format!("wing:{}", prefs.wing_accessory),
            format!("aura:{}", prefs.ambient_effect),
            format!("mug:{}", prefs.mug_style),
            format!("desk:{}", prefs.keyboard_style),
        ] {
            if wardrobe_price(&equipped).is_some() && !clean_unlocked.iter().any(|e| e == &equipped) {
                clean_unlocked.push(equipped);
            }
        }
        wardrobe.unlocked = clean_unlocked;
        if !wardrobe.unlocked.contains(&format!("rod:{}", wardrobe.rod)) {
            wardrobe.rod = "sprout".into();
        }

        // Older versions retained only the most recent date and counters.
        // Seed from that verifiable day exactly once. Never extrapolate.
        if activity.date.is_empty() {
            activity.date = stats.date.clone();
        }
        activity.seed_counters(stats.keys, stats.clicks);
        let mut store = Self {
            journal: crate::review::Journal::load(&locker.location(dir)),
            locker,
            file,
            fishing_receipt,
            kitchen,
            tank_layout,
            prefs,
            stats,
            activity,
            wardrobe,
            presets,
            update_notice,
            history: Vec::new(),
        };
        store.rollover();
        if got_bonus {
            store.flush();
        }
        store
    }

    pub fn rollover(&mut self) {
        self.rollover_at(local_date());
    }

    fn rollover_at(&mut self, today: String) {
        if self.activity.date != today {
            self.journal.archive(&self.stats, &self.activity, &self.prefs, self.wardrobe.fish);
            // Persist the outgoing draw even when no keys are pressed today.
            let _ = self.journal.flush();
        }
        self.activity.rollover(&today);
        if self.stats.date != today {
            self.stats = Stats {
                date: today,
                keys: 0,
                clicks: 0,
            };
        }
    }

    pub fn check_in(&mut self, date: &str, level: u8) -> Result<bool, String> {
        self.rollover();
        if self.activity.date != date {
            return Err("日期已更新，请重新打开小票".into());
        }
        let old = self.activity.clone();
        let balance = self.wardrobe.fish;
        if !self.activity.check_in(level) {
            return Ok(false);
        }
        let credit=format!("stamp:{date}");
        let paid=self.wardrobe.credits.insert(credit.clone());
        if paid {self.wardrobe.fish = balance.saturating_add(10);}
        if self.try_flush().is_err() {
            self.activity = old;
            if paid {self.wardrobe.credits.remove(&credit);}
            self.wardrobe.fish = balance;
            return Err("保存失败，请重试".into());
        }
        Ok(true)
    }

    pub fn count(&mut self, kind: &str) {
        let now = Local::now();
        self.rollover_at(now.format("%Y-%m-%d").to_string());
        self.activity.count(kind, now);
        match kind {
            "keys" => {
                self.stats.keys = self.stats.keys.saturating_add(1);
                self.wardrobe.key_progress += 1;
                if self.wardrobe.key_progress >= 120 {
                    let gained = (self.wardrobe.key_progress / 120) as u64;
                    self.wardrobe.key_progress %= 120;
                    self.wardrobe.fish = self.wardrobe.fish.saturating_add(gained);
                }
            }
            "clicks" => self.stats.clicks = self.stats.clicks.saturating_add(1),
            "pets" => {
                self.wardrobe.pet_progress += 1;
                if self.wardrobe.pet_progress >= 5 {
                    let gained = (self.wardrobe.pet_progress / 5) as u64;
                    self.wardrobe.pet_progress %= 5;
                    self.wardrobe.fish = self.wardrobe.fish.saturating_add(gained);
                }
            }
            _ => return,
        }
        // 计数只更新内存；落盘节流到最多每 5 秒一次。
        // 原来每次按键都在全局锁内、且在 Windows 低级键盘钩子回调线程上全量重写 preferences.json，
        // 会让主线程上的同步命令（包括退出）排队等待，表现为整机发飘和卡死。
        static LAST_COUNT_FLUSH_MS: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
        let now_ms = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);
        use std::sync::atomic::Ordering::Relaxed;
        let last = LAST_COUNT_FLUSH_MS.load(Relaxed);
        let should_flush = now_ms.saturating_sub(last) >= 5_000
            && LAST_COUNT_FLUSH_MS.compare_exchange(last, now_ms, Relaxed, Relaxed).is_ok();
        if should_flush {
            self.flush();
        }
    }

    // Settle the reward and claim date in the same preferences write.
    pub fn bubble_round(&mut self, result: &str, shots: u32, today: &str) -> Result<(u64, bool, u64), String> {
        if result != "status" && (!matches!(result, "win" | "out") || shots == 0) {
            return Err("请先完成一局".into());
        }
        let credit=format!("bubble:{today}");
        let claimed = self.wardrobe.bubble_day == today || self.wardrobe.credits.contains(&credit);
        let before = self.wardrobe.fish;
        if result == "status" || claimed {
            return Ok((0, claimed, before));
        }
        let previous = std::mem::replace(&mut self.wardrobe.bubble_day, today.into());
        self.wardrobe.credits.insert(credit.clone());
        self.wardrobe.fish = before.saturating_add(200);
        if self.try_flush().is_err() {
            self.wardrobe.fish = before;
            self.wardrobe.bubble_day = previous;
            self.wardrobe.credits.remove(&credit);
            return Err("小鱼干保存失败，请重试".into());
        }
        Ok((self.wardrobe.fish - before, true, self.wardrobe.fish))
    }

    pub fn earn_fish(&mut self, amount: u64) {
        if amount == 0 {
            return;
        }
        self.wardrobe.fish = self.wardrobe.fish.saturating_add(amount);
        self.flush();
    }

    pub fn equip_chromatic_keyboard(&mut self, claim: Option<&Value>) -> bool {
        if !self.wardrobe.unlocked.iter().any(|key| key == CHROMATIC_KEYBOARD) {
            // The aquarium owns the local collection and counts canonical species.
            // v2.1.20 stored its permanent reward in WebView storage only.
            let legacy = claim.and_then(|v| v.get("legacyClaimed")).and_then(Value::as_bool);
            let count = claim.and_then(|v| v.get("chromaticCount")).and_then(Value::as_u64);
            if !self.prefs.keyboard_neon && legacy != Some(true) && count != Some(CHROMATIC_SPECIES) {
                return false;
            }
            self.wardrobe.unlocked.push(CHROMATIC_KEYBOARD.into());
        }
        // This is a lighting mode on the player's current keyboard. Keep its
        // base style intact, and never debit the wallet for the achievement.
        self.prefs.keyboard_neon = true;
        self.flush();
        true
    }

    pub fn rank_outfit(&mut self, id: &str, wear: bool) -> Result<(), String> {
        let gifts = crate::review::reward(id, self.activity.total_keys).ok_or("段位尚未达到")?;
        let hat = gifts[0].strip_prefix("head:").ok_or("无效头饰")?;
        let neck = gifts[1].strip_prefix("neck:").ok_or("无效颈饰")?;
        if gifts.iter().any(|key| wardrobe_price(key).is_none()) {
            return Err("套装尚未开放".into());
        }
        if wear && !gifts.iter().all(|key| crate::closets::item_fits(&self.prefs.coat, key)) {
            return Err("请先领取，换回适合的伙伴后再穿戴".into());
        }
        let prior = self.wardrobe.clone();
        let prefs = self.prefs.clone();
        for item in gifts {
            if !self.wardrobe.unlocked.contains(item) {
                self.wardrobe.unlocked.push(item.clone());
            }
        }
        if wear {
            self.prefs.accessory = hat.into();
            self.prefs.neck_accessory = neck.into();
            self.prefs.accessory_color = "auto".into();
            self.prefs.neck_color = "auto".into();
        }
        crate::looks::remember(&mut self.wardrobe);
        if self.try_flush().is_err() {
            self.wardrobe = prior;
            self.prefs = prefs;
            return Err("套装保存失败，稍后再试".into());
        }
        Ok(())
    }

    pub fn unlock_or_equip(&mut self, item_key: &str) -> bool {
        if !crate::closets::item_fits(&self.prefs.coat, item_key) { return false; }
        let Some(price) = wardrobe_price(item_key) else {
            return false;
        };
        let before = self.wardrobe.clone();
        if !self.wardrobe.unlocked.iter().any(|k| k == item_key) {
            if self.wardrobe.fish < price {
                return false;
            }
            self.wardrobe.fish -= price;
            if price>0 { self.wardrobe.paid.insert(item_key.to_string(),price); }
            self.wardrobe.unlocked.push(item_key.to_string());
        }
        let prefs_before = self.prefs.clone();
        if let Some((slot, id)) = item_key.split_once(':') {
            match slot {
                "rod" => {
                    self.wardrobe.rod = id.into();
                }
                "head" => self.prefs.accessory = id.into(),
                "neck" => self.prefs.neck_accessory = id.into(),
                "mouth" => self.prefs.mouth_accessory = id.into(),
                "tail" => self.prefs.tail_accessory = id.into(),
                "face" => self.prefs.face_accessory = id.into(),
                "wing" => self.prefs.wing_accessory = id.into(),
                "aura" => self.prefs.ambient_effect = id.into(),
                "mug" => {
                    self.prefs.mug_style = id.into();
                    self.prefs.show_mug = true;
                }
                "desk" => {
                    self.prefs.keyboard_style = id.into();
                    self.prefs.keyboard_neon = false;
                }
                _ => { self.wardrobe = before; return false; }
            }
        }
        crate::looks::remember(&mut self.wardrobe);
        if self.try_flush().is_err() {
            self.wardrobe = before;
            self.prefs = prefs_before;
            return false;
        }
        true
    }

    fn push_undo_snapshot(&mut self, snapshot: Preferences) {
        if self.history.len() >= 20 {
            self.history.remove(0);
        }
        self.history.push(snapshot);
    }

    pub fn undo_prefs(&mut self) -> bool {
        if let Some(prev) = self.history.pop() {
            self.prefs = prev;
            self.flush();
            true
        } else {
            false
        }
    }

    pub fn reset_key(&mut self, key: &str) -> bool {
        if let Ok(Value::Object(map)) = serde_json::to_value(Preferences::default()) {
            if let Some(default_val) = map.get(key) {
                return self.set_value(key, default_val.clone());
            }
        }
        false
    }

    pub fn reset_all_prefs(&mut self) -> bool {
        let mut next = Preferences::default();
        next.position = self.prefs.position.clone();
        if next == self.prefs {
            return false;
        }
        let before = std::mem::replace(&mut self.prefs, next);
        self.push_undo_snapshot(before);
        self.flush();
        true
    }

    pub fn export_backup_json(&self) -> Result<String, String> {
        let mut cfg = self.prefs.clone();
        cfg.position = None;
        let archive = BackupArchive {
            schema_version: 1,
            exported_at: Local::now().to_rfc3339(),
            config: cfg,
            stats: self.stats.clone(),
            inventory: self.wardrobe.clone(),
            presets: self.presets.clone(),
        };
        serde_json::to_string_pretty(&archive).map_err(|e| format!("序列化备份失败: {e}"))
    }

    pub fn import_backup_json(&mut self, raw: &str) -> Result<(), String> {
        let parsed: BackupArchive =
            serde_json::from_str(raw).map_err(|e| format!("备份文件格式无效: {e}"))?;
        let mut next_prefs = sanitize_prefs(parsed.config);
        next_prefs.position = self.prefs.position.clone();
        let before = std::mem::replace(&mut self.prefs, next_prefs);
        self.push_undo_snapshot(before);
        self.stats = parsed.stats;
        let claimed = self.wardrobe.bubble_day == local_date();
        self.wardrobe = parsed.inventory;
        if claimed {
            self.wardrobe.bubble_day = local_date();
        }
        migrate_mouth_inventory(&mut self.wardrobe.unlocked);
        crate::looks::remember(&mut self.wardrobe);
        for key in [format!("mug:{}", self.prefs.mug_style), format!("aura:{}", self.prefs.ambient_effect)] {
            if !self.wardrobe.unlocked.contains(&key) { self.wardrobe.unlocked.push(key); }
        }
        if self.prefs.keyboard_neon && !self.wardrobe.unlocked.iter().any(|k| k == CHROMATIC_KEYBOARD) {
            self.wardrobe.unlocked.push(CHROMATIC_KEYBOARD.into());
        }
        self.presets = parsed.presets;
        self.rollover();
        self.flush();
        Ok(())
    }

    pub fn set_value(&mut self, key: &str, value: Value) -> bool {
        if let Some(id) = value.as_str() {
            let wearable = match key {
                "accessory" => Some("head"),
                "neckAccessory" => Some("neck"),
                "mouthAccessory" => Some("mouth"),
                "tailAccessory" => Some("tail"),
                "faceAccessory" => Some("face"),
                "wingAccessory" => Some("wing"),
                _ => None,
            };
            if let Some(slot) = wearable {
                if !crate::closets::fits(&self.prefs.coat, slot, id) { return false; }
                if (matches!(slot,"face"|"wing"|"tail") || id.starts_with("knit-") || id.starts_with("street-") || id.starts_with("parade-"))
                    && wardrobe_price(&format!("{slot}:{id}")) != Some(0)
                    && !self.wardrobe.unlocked.contains(&format!("{slot}:{id}")) {
                    return false;
                }
            }
            let slot = match key {
                "mugStyle" => Some("mug"),
                "ambientEffect" => Some("aura"),
                "neckAccessory" if id.starts_with("bag-") => Some("neck"),
                _ => None,
            };
            if let Some(slot) = slot {
                let item = format!("{slot}:{id}");
                if wardrobe_price(&item) != Some(0) && !self.wardrobe.unlocked.contains(&item) {
                    return false;
                }
            }
        }
        let before = self.prefs.clone();
        let updated = match key {
            "top" => value.as_bool().map(|v| self.prefs.top = v).is_some(),
            "keyboard" => value.as_bool().map(|v| self.prefs.keyboard = v).is_some(),
            "sound" => value.as_bool().map(|v| self.prefs.sound = v).is_some(),
            "keySound" => value.as_bool().map(|v| self.prefs.key_sound = v).is_some(),
            "focusMode" => value.as_bool().map(|v| self.prefs.focus_mode = v).is_some(),
            "standbyMode" => value.as_bool().map(|v| self.prefs.standby_mode = v).is_some(),
            "leftMouse" => value.as_bool().map(|v| self.prefs.left_mouse = v).is_some(),
            "numpad" => value.as_bool().map(|v| self.prefs.numpad = v).is_some(),
            "showKeyChips" => value.as_bool().map(|v| self.prefs.show_key_chips = v).is_some(),
            "privacyMode" => value.as_bool().map(|v| self.prefs.privacy_mode = v).is_some(),
            "clickThrough" => value.as_bool().map(|v| self.prefs.click_through = v).is_some(),
            "hideOnClose" => value.as_bool().map(|v| self.prefs.hide_on_close = v).is_some(),
            "autoEdgeSnap" => value.as_bool().map(|v| self.prefs.auto_edge_snap = v).is_some(),
            "launchAtStartup" => value.as_bool().map(|v| self.prefs.launch_at_startup = v).is_some(),
            "keySwitch" => value
                .as_str()
                .filter(|v| matches!(*v, "blue" | "brown" | "red" | "silentRed" | "silver" | "starPink" | "typewriter" | "paw" | "bubble" | "musicbox" | "mahjong" | "woodenfish" | "piano" | "meowKey"))
                .map(|v| self.prefs.key_switch = v.into())
                .is_some(),
            "showMug" => value.as_bool().map(|v| self.prefs.show_mug = v).is_some(),
            "mugColor" => value.as_str().filter(|s| mug_color(s))
                .map(|v| self.prefs.mug_color = v.into()).is_some(),
            "mugStyle" => value.as_str().filter(|s| mug_style(s))
                .map(|v| self.prefs.mug_style = v.into()).is_some(),
            "showNoteFab" => value.as_bool().map(|v| self.prefs.show_note_fab = v).is_some(),
            "keyboardNeon" => value.as_bool()
                .filter(|enabled| !*enabled || self.wardrobe.unlocked.iter().any(|k| k == CHROMATIC_KEYBOARD))
                .map(|enabled| self.prefs.keyboard_neon = enabled).is_some(),
            "showWhiskers" => value.as_bool().map(|v| self.prefs.show_whiskers = v).is_some(),
            "pawGloves" => value
                .as_str()
                .filter(|v| matches!(*v, "auto" | "white" | "black" | "pink"))
                .map(|v| self.prefs.paw_gloves = v.into())
                .is_some(),
            "powerSave" => value.as_bool().map(|v| self.prefs.power_save = v).is_some(),
            "lightRenderer" => value.as_bool().map(|v| self.prefs.light_renderer = v).is_some(),
            "knitAutoWear" => value.as_bool().map(|v| self.prefs.knit_auto_wear=v).is_some(),
            "easterEggsEnabled" => value.as_bool().map(|v| self.prefs.easter_eggs_enabled = v).is_some(),
            "idleFpsThrottle" => value.as_bool().map(|v| self.prefs.idle_fps_throttle = v).is_some(),
            "purrSound" => value.as_bool().map(|v| self.prefs.purr_sound = v).is_some(),
            "mirrorMouse" => value.as_bool().map(|v| self.prefs.mirror_mouse = v).is_some(),
            "fullscreenHide" => value.as_bool().map(|v| self.prefs.fullscreen_hide = v).is_some(),
            "stickerOutline" => value.as_bool().map(|v| self.prefs.sticker_outline = v).is_some(),
            "stickerOutlineColor" => value
                .as_str()
                .filter(|v| v.starts_with('#') && v.len() == 7)
                .map(|v| self.prefs.sticker_outline_color = v.into())
                .is_some(),
            "keyboardMaterial" => value
                .as_str()
                .filter(|v| matches!(*v, "matte" | "pudding" | "jelly"))
                .map(|v| self.prefs.keyboard_material = v.into())
                .is_some(),
            "keyboardRgbMode" => value
                .as_str()
                .filter(|v| matches!(*v, "wave" | "ripple" | "breathe" | "cyber"))
                .map(|v| self.prefs.keyboard_rgb_mode = v.into())
                .is_some(),
            "gamepadMode" => value
                .as_str()
                .filter(|v| matches!(*v, "auto" | "keyboard" | "gamepad"))
                .map(|v| self.prefs.gamepad_mode = v.into())
                .is_some(),
            "gamepadStyle" => value
                .as_str()
                .filter(|v| matches!(*v, "cream" | "obsidian" | "sakura" | "ocean" | "mint" | "taro"))
                .map(|v| self.prefs.gamepad_style = v.into())
                .is_some(),
            "gamepadDeadzone" => value
                .as_f64()
                .filter(|v| v.is_finite() && *v >= 0.05 && *v <= 0.45)
                .map(|v| self.prefs.gamepad_deadzone = v)
                .is_some(),
            "snowEnabled" => value.as_bool().map(|v| self.prefs.snow_enabled = v).is_some(),
            "snowBuddies" => serde_json::from_value::<[u8; 6]>(value.clone()).ok()
                .filter(|v| v.iter().all(|&n| n <= 3))
                .map(|v| self.prefs.snow_buddies = v).is_some(),
            "snowPlow" => value.as_str()
                .filter(|v| matches!(*v, "off" | "yellow" | "red" | "ginger" | "ice"))
                .map(|v| self.prefs.snow_plow = v.into()).is_some(),
            "snowSleigh" => value.as_bool().map(|v| self.prefs.snow_sleigh = v).is_some(),
            "snowMode" => value.as_str()
                .filter(|v| matches!(*v, "local" | "screen"))
                .map(|v| self.prefs.snow_mode = v.into()).is_some(),
            "keyBubbleStyle" => value
                .as_str()
                .filter(|v| matches!(*v, "classic" | "xmas" | "iridescent"))
                .map(|v| self.prefs.key_bubble_style = v.into())
                .is_some(),
            "cursorEnabled" => value.as_bool().map(|v| self.prefs.cursor_enabled = v).is_some(),
            "cursorPack" => value
                .as_str()
                .filter(|v| matches!(*v, "classic" | "follow"))
                .map(|v| self.prefs.cursor_pack = v.into())
                .is_some(),
            "cursorFollowSpeed" => value.as_u64().filter(|n|(300..=2500).contains(n))
                .map(|n| self.prefs.cursor_follow_speed=n as u32).is_some(),
            "cursorGap" => value.as_u64().filter(|n|*n<=60)
                .map(|n| self.prefs.cursor_gap=n as u32).is_some(),
            "cursorColor" => value.as_str()
                .filter(|v| accent_color(v))
                .map(|v| self.prefs.cursor_color = v.to_ascii_lowercase())
                .is_some(),
            "cursorFollowCoat" => value.as_str()
                .filter(|v| cursor_coat_allowed(v))
                .map(|v| self.prefs.cursor_follow_coat = v.into()).is_some(),
            "cursorStyle" => value
                .as_str()
                .filter(|v| matches!(*v, "mochi" | "doodle"))
                .map(|v| self.prefs.cursor_style = v.into())
                .is_some(),
            "cursorSize" => value
                .as_u64()
                .filter(|v| matches!(*v, 32 | 48 | 64 | 80 | 96))
                .map(|v| self.prefs.cursor_size = v as u32)
                .is_some(),
            "cursorLinkCoat" => value.as_bool().map(|v| self.prefs.cursor_link_coat = v).is_some(),
            "keyPitch" => value
                .as_f64()
                .filter(|v| v.is_finite() && *v >= -0.25 && *v <= 0.25)
                .map(|v| self.prefs.key_pitch = v)
                .is_some(),
            "mouseSound" => value
                .as_str()
                .filter(|v| matches!(*v, "off" | "crisp" | "silent" | "paw" | "bubble" | "musicbox"))
                .map(|v| self.prefs.mouse_sound = v.into())
                .is_some(),
            "companionEnabled" => value.as_bool().map(|v| self.prefs.companion_enabled = v).is_some(),
            "passThroughOpacity" => value
                .as_f64()
                .filter(|v| v.is_finite() && *v >= 0.0 && *v <= 1.0)
                .map(|v| self.prefs.pass_through_opacity = v)
                .is_some(),
            "furLength" => value
                .as_str()
                .filter(|v| matches!(*v, "auto" | "short" | "long"))
                .map(|v| self.prefs.fur_length = v.into())
                .is_some(),
            "eyeHighlight" => value
                .as_str()
                .filter(|v| matches!(*v, "none" | "classic" | "sparkle"))
                .map(|v| self.prefs.eye_highlight = v.into())
                .is_some(),
            "eyeStyle" => value
                .as_str()
                .filter(|v| matches!(*v, "auto" | "cat" | "ring" | "round" | "slit" | "sleepy" | "star"))
                .map(|v| self.prefs.eye_style = v.into())
                .is_some(),
            "mouseStyle" => value
                .as_str()
                .filter(|v| matches!(*v, "classic" | "cheese" | "ladybug" | "orange" | "bone" | "seed" | "gift"))
                .map(|v| self.prefs.mouse_style = v.into())
                .is_some(),
            "companionFurLength" => value
                .as_str()
                .filter(|v| matches!(*v, "auto" | "short" | "long"))
                .map(|v| self.prefs.companion_fur_length = v.into())
                .is_some(),
            "personality" => value
                .as_str()
                .filter(|v| matches!(*v, "balanced" | "aloof" | "clingy" | "feisty" | "timid"))
                .map(|v| self.prefs.personality = v.into())
                .is_some(),
            "companionCoat" => value
                .as_str()
                .filter(|v| valid_coat(v))
                .map(|v| self.prefs.companion_coat = v.into())
                .is_some(),
            "customCat" => serde_json::from_value::<CustomCatConfig>(value)
                .map(|mut cfg| {
                    if cfg.paint_layers == self.prefs.custom_cat.paint_layers {
                        cfg.paint_layers = self.prefs.custom_cat.paint_layers.clone();
                    }
                    self.prefs.custom_cat = cfg;
                })
                .is_ok(),
            "keyboardCustom" => serde_json::from_value::<KeyboardCustomConfig>(value)
                .map(|cfg| self.prefs.keyboard_custom = cfg)
                .is_ok(),
            "volume" => value
                .as_f64()
                .filter(|v| v.is_finite() && *v >= 0.0 && *v <= 1.0)
                .map(|v| self.prefs.volume = v)
                .is_some(),
            "scale" => value
                .as_f64()
                .filter(|v| v.is_finite() && *v >= 0.5 && *v <= 2.0)
                .map(|v| self.prefs.scale = v)
                .is_some(),
            "focusMinutes" => value
                .as_u64()
                .filter(|v| *v >= 1 && *v <= 120)
                .map(|v| self.prefs.focus_minutes = v as u32)
                .is_some(),
            "breakMinutes" => value
                .as_u64()
                .filter(|v| *v >= 1 && *v <= 60)
                .map(|v| self.prefs.break_minutes = v as u32)
                .is_some(),
            "sleepMinutes" => value
                .as_u64()
                .filter(|v| matches!(*v, 0 | 1 | 2 | 3 | 5 | 10))
                .map(|v| self.prefs.sleep_minutes = v as u32)
                .is_some(),
            "size" => value
                .as_str()
                .filter(|v| matches!(*v, "small" | "medium" | "large"))
                .map(|v| {
                    self.prefs.size = v.into();
                    self.prefs.scale = match v {
                        "small" => 0.76,
                        "large" => 1.26,
                        _ => 1.0,
                    };
                })
                .is_some(),
            "dock" => value
                .as_str()
                .filter(|v| matches!(*v, "left" | "right"))
                .map(|v| self.prefs.dock = v.into())
                .is_some(),
            "view" => value
                .as_str()
                .filter(|v| matches!(*v, "cat" | "mirror"))
                .map(|v| self.prefs.view = v.into())
                .is_some(),
            "keyboardStyle" => value
                .as_str()
                .filter(|v| matches!(*v, "cream" | "matcha" | "paw" | "strawberry" | "sakura" | "obsidian" | "ocean" | "xmas" | "custom"))
                .map(|v| self.prefs.keyboard_style = v.into())
                .is_some(),
            "theme" => value
                .as_str()
                .filter(|v| matches!(*v, "cream" | "mint" | "night" | "green"))
                .map(|v| self.prefs.theme = v.into())
                .is_some(),
            "coat" => value
                .as_str()
                .filter(|v| valid_coat(v))
                .map(|v| crate::closets::change(&mut self.prefs, v, &self.wardrobe.unlocked))
                .is_some(),
            "eyeColor" => value
                .as_str()
                .filter(|v| {
                    matches!(
                        *v,
                        "auto" | "gold" | "blue" | "amber" | "emerald" | "violet" | "rose" | "odd"
                    )
                })
                .map(|v| self.prefs.eye_color = v.into())
                .is_some(),
            "accessory" => value.as_str().filter(|v| valid_item("head", v))
                .map(|v| self.prefs.accessory = v.into()).is_some(),
            "accessoryColor" => value
                .as_str()
                .filter(|v| {
                    matches!(
                        *v,
                        "auto" | "crimson" | "sage" | "obsidian" | "cream" | "caramel" | "mist" | "sakura"
                    )
                })
                .map(|v| self.prefs.accessory_color = v.into())
                .is_some(),
            "neckAccessory" => value.as_str().filter(|v| valid_item("neck", v))
                .map(|v| self.prefs.neck_accessory = v.into()).is_some(),
            "mouthAccessory" => value.as_str().filter(|v| valid_item("mouth", v))
                .map(|v| self.prefs.mouth_accessory = v.into()).is_some(),
            "tailAccessory" => value.as_str().filter(|v| valid_item("tail", v))
                .map(|v| self.prefs.tail_accessory = v.into()).is_some(),
            "faceAccessory" => value.as_str().filter(|v| valid_item("face", v))
                .map(|v| self.prefs.face_accessory = v.into()).is_some(),
            "wingAccessory" => value.as_str().filter(|v| valid_item("wing", v))
                .map(|v| self.prefs.wing_accessory = v.into()).is_some(),
            "ambientEffect" => value.as_str().filter(|v| valid_item("aura", v))
                .map(|v| self.prefs.ambient_effect = v.into()).is_some(),
            "neckColor" => value
                .as_str()
                .filter(|v| {
                    matches!(
                        *v,
                        "auto" | "crimson" | "mist" | "sakura" | "sage" | "obsidian" | "cream" | "caramel"
                    )
                })
                .map(|v| self.prefs.neck_color = v.into())
                .is_some(),
            "position" => {
                if value.is_null() {
                    self.prefs.position = None;
                    true
                } else if let (Some(x), Some(y)) = (
                    value.get("x").and_then(|v| v.as_i64()),
                    value.get("y").and_then(|v| v.as_i64()),
                ) {
                    if x.abs() < 100_000 && y.abs() < 100_000 {
                        self.prefs.position = Some(Position {
                            x: x as i32,
                            y: y as i32,
                        });
                        true
                    } else {
                        false
                    }
                } else {
                    false
                }
            }
            _ => false,
        };
        if updated {
            if self.prefs != before {
                self.push_undo_snapshot(before);
            }
            self.flush();
        }
        updated
    }

    pub fn flush(&self) {
        let _ = self.try_flush();
    }

    // There is one fishing window and it serializes its transactions. The
    // receipt and wallet are replaced together so an interrupted WebView can
    // safely finish its last pending sale or reward after a restart.
    pub fn fishing_trade(&mut self, id: String, amount: i64) -> Result<bool, String> {
        if !(12..=64).contains(&id.len()) || !id.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-')
            || !(1..=5000).contains(&amount)
        {
            return Err("invalid fishing transaction".into());
        }
        if let Some((last, delta)) = &self.fishing_receipt {
            if *last == id {
                return if amount == *delta { Ok(true) } else { Err("transaction mismatch".into()) };
            }
        }
        let old_balance = self.wardrobe.fish;
        let Some(balance) = old_balance.checked_add_signed(amount) else { return Ok(false) };
        let receipt = self.fishing_receipt.replace((id, amount));
        self.wardrobe.fish = balance;
        if self.try_flush().is_err() {
            self.wardrobe.fish = old_balance;
            self.fishing_receipt = receipt;
            return Err("could not save fishing wallet".into());
        }
        Ok(true)
    }

    pub fn kitchen_order(
        &mut self,
        mode: usize,
        order: Option<crate::kitchen::Order>,
        today: &str,
    ) -> Result<(crate::kitchen::Statement, bool), String> {
        let mut book = self.kitchen.get(mode).ok_or("无效的厨房")?.today(today);
        let old = self.wardrobe.fish;
        let Some(order) = order else { return Ok((book.statement(old), false)) };
        let Some(paid) = book.apply(mode, order)? else { return Ok((book.statement(old), false)) };
        self.wardrobe.fish = old.checked_add(u64::from(paid)).ok_or("钱包已满")?;
        let previous = std::mem::replace(&mut self.kitchen[mode], book);
        if self.try_flush().is_err() {
            self.wardrobe.fish = old;
            self.kitchen[mode] = previous;
            return Err("未能保存成品和钱包，请重试".into());
        }
        Ok((self.kitchen[mode].clone().statement(self.wardrobe.fish), paid > 0))
    }

    pub(crate) fn try_flush(&self) -> std::io::Result<()> {
        self.journal.flush()?;
        if let Some(parent) = self.file.parent() {
            fs::create_dir_all(parent)?;
        }
        let payload = PersistedFile {
            locker: self.locker.clone(),
            tank_layout: self.tank_layout.clone(),
            kitchen: self.kitchen.clone(),
            fishing_receipt: self.fishing_receipt.clone(),
            prefs: self.prefs.clone(),
            stats: Some(self.stats.clone()),
            activity: self.activity.clone(),
            wardrobe: Some(self.wardrobe.clone()),
            presets: self.presets.clone(),
            update_notice: self.update_notice.clone(),
        };
        let json = serde_json::to_string_pretty(&payload)?;
        let tmp = self.file.with_extension("json.tmp");
        fs::write(&tmp, json)?;
        fs::rename(&tmp, &self.file)
    }

    pub fn set_update_notice(&mut self, mut state: UpdateNoticeState) {
        state.ignored_version = state.ignored_version.filter(|v| valid_semver_core(v));
        state.last_checked_at = state.last_checked_at.filter(|v| v.len() <= 40);
        state.last_auto_check_at = state.last_auto_check_at.filter(|v| v.len() <= 40);
        state.latest = state.latest.and_then(|release| {
            if !valid_semver_core(&release.version) || release.version.len() > 64 {
                return None;
            }
            let download_url = release.download_url.trim();
            let download_url = if download_url.starts_with("https://")
                && !download_url.bytes().any(|b| b.is_ascii_whitespace() || b.is_ascii_control())
                && download_url.len() <= 2048
            {
                download_url.to_string()
            } else {
                String::new()
            };
            Some(UpdateRelease {
                version: release.version,
                release_date: release.release_date.chars().take(32).collect(),
                title: release.title.chars().take(120).collect(),
                download_url,
                highlights: release.highlights.into_iter()
                    .take(8)
                    .map(|item| item.chars().take(200).collect())
                    .collect(),
                force_notice: release.force_notice,
            })
        });
        self.update_notice = state;
        self.flush();
    }
}

fn valid_semver_core(value: &str) -> bool {
    let core = value.split(|c| c == '-' || c == '+').next().unwrap_or_default();
    let parts: Vec<&str> = core.split('.').collect();
    parts.len() == 3 && parts.iter().all(|part| {
        !part.is_empty()
            && (part == &"0" || !part.starts_with('0'))
            && part.bytes().all(|byte| byte.is_ascii_digit())
    })
}

pub(crate) fn valid_coat(id: &str) -> bool {
    matches!(
        id,
        "maotao" | "silvertabby" | "solidblack" | "black" | "orange" | "bluegrey"
            | "white" | "calico" | "siamese" | "ragdoll" | "devon" | "lihua"
            | "goldenshaded" | "silvershaded" | "mainecoon" | "custom"
    ) || crate::closets::family(id) != "cat"
}

pub(crate) fn sanitize_prefs(mut p: Preferences) -> Preferences {
    let d = Preferences::default();
    if !matches!(p.snow_mode.as_str(), "local" | "screen") {
        p.snow_mode = d.snow_mode;
    }
    p.snow_buddies.iter_mut().for_each(|n| *n = (*n).min(3));
    if !matches!(p.snow_plow.as_str(), "off" | "yellow" | "red" | "ginger" | "ice") {
        p.snow_plow = d.snow_plow;
    }
    if !valid_coat(&p.coat) { p.coat = d.coat; }
    if !valid_coat(&p.companion_coat) {
        p.companion_coat = d.companion_coat;
    }
    if (p.accessory == "bell" || p.accessory == "scarf") && p.neck_accessory == "none" {
        p.neck_accessory = p.accessory.clone();
        p.accessory = "none".into();
    }
    if !p.volume.is_finite() || p.volume < 0.0 || p.volume > 1.0 {
        p.volume = d.volume;
    }
    if !p.scale.is_finite() || p.scale < 0.5 || p.scale > 2.0 {
        p.scale = d.scale;
    }
    if p.focus_minutes < 1 || p.focus_minutes > 120 {
        p.focus_minutes = d.focus_minutes;
    }
    if !matches!(p.key_switch.as_str(), "blue" | "brown" | "red" | "silentRed" | "silver" | "starPink" | "typewriter" | "paw" | "bubble" | "musicbox" | "mahjong" | "woodenfish" | "piano" | "meowKey") {
        p.key_switch = d.key_switch;
    }
    if !p.key_pitch.is_finite() || p.key_pitch < -0.25 || p.key_pitch > 0.25 {
        p.key_pitch = d.key_pitch;
    }
    if !matches!(p.mouse_sound.as_str(), "off" | "crisp" | "silent" | "paw" | "bubble" | "musicbox") {
        p.mouse_sound = d.mouse_sound;
    }
    if !p.pass_through_opacity.is_finite() || p.pass_through_opacity < 0.0 || p.pass_through_opacity > 1.0 {
        p.pass_through_opacity = d.pass_through_opacity;
    }
    if p.break_minutes < 1 || p.break_minutes > 60 {
        p.break_minutes = d.break_minutes;
    }
    if !matches!(p.sleep_minutes, 2 | 5 | 10) {
        p.sleep_minutes = d.sleep_minutes;
    }
    if matches!(p.accessory.as_str(), "fish" | "rose") {
        if p.mouth_accessory == "none" { p.mouth_accessory = p.accessory.clone(); }
        p.accessory = "none".into();
    }
    crate::closets::split_slots(&mut p.accessory, &mut p.neck_accessory, &mut p.face_accessory, &mut p.wing_accessory);
    if !valid_item("head", &p.accessory) { p.accessory = d.accessory; }
    if !valid_item("neck", &p.neck_accessory) { p.neck_accessory = d.neck_accessory; }
    if !valid_item("mouth", &p.mouth_accessory) { p.mouth_accessory = d.mouth_accessory; }
    if !valid_item("tail", &p.tail_accessory) { p.tail_accessory = d.tail_accessory; }
    if !valid_item("face", &p.face_accessory) { p.face_accessory = d.face_accessory; }
    if !valid_item("wing", &p.wing_accessory) { p.wing_accessory = d.wing_accessory; }
    if !valid_item("aura", &p.ambient_effect) { p.ambient_effect = d.ambient_effect; }
    if !matches!(p.eye_style.as_str(), "auto" | "cat" | "ring" | "round" | "slit" | "sleepy" | "star") {
        p.eye_style = d.eye_style;
    }
    if !mug_color(&p.mug_color) { p.mug_color = d.mug_color; }
    if !accent_color(&p.cursor_color) { p.cursor_color = d.cursor_color; }
    if !mug_style(&p.mug_style) { p.mug_style = d.mug_style; }
    if !matches!(p.mouse_style.as_str(), "classic" | "cheese" | "ladybug" | "orange" | "bone" | "seed" | "gift") {
        p.mouse_style = d.mouse_style;
    }
    if !matches!(p.companion_fur_length.as_str(), "auto" | "short" | "long") {
        p.companion_fur_length = d.companion_fur_length;
    }
    if !matches!(p.keyboard_style.as_str(), "cream" | "matcha" | "paw" | "strawberry" | "sakura" | "obsidian" | "ocean" | "xmas" | "custom") {
        p.keyboard_style = d.keyboard_style;
    }
    if !matches!(p.paw_gloves.as_str(), "auto" | "white" | "black" | "pink") {
        p.paw_gloves = d.paw_gloves;
    }
    crate::closets::clean(&mut p);
    p
}

#[cfg(test)]
mod desktop_style_tests {
    use super::*;
    #[test]
    fn pointer_tint_migrates_and_rejects_broken_colours_without_losing_the_coat() {
        let mut data = serde_json::json!({"cursorFollowCoat":"siamese","cursorSize":80});
        for (value, expected) in [
            (Value::Null,"auto"), (Value::from("#Fa0561"),"#fa0561"), (Value::from("red"),"auto"),
            (Value::from("#0777"),"auto"), (Value::from("#FEFEFE00"),"auto"),
            (Value::from("url(example)"),"auto"), (Value::from(2),"auto")
        ] {
            data["cursorColor"] = value;
            let p: Preferences = serde_json::from_value(data.clone()).unwrap();
            assert_eq!(p.cursor_color,expected);
            assert_eq!(p.cursor_follow_coat,"siamese");
            assert_eq!(p.cursor_size,80);
            assert_eq!(serde_json::to_value(p).unwrap()["cursorColor"],expected);
        }
        data.as_object_mut().unwrap().remove("cursorColor");
        assert_eq!(serde_json::from_value::<Preferences>(data).unwrap().cursor_color,"auto");
    }

    #[test]
    fn saved_cursor_family_is_migrated_without_losing_size_or_enabled() {
        let mut json=serde_json::to_value(Preferences::default()).unwrap();
        json.as_object_mut().unwrap().remove("cursorFollowCoat");
        json["cursorSize"]=serde_json::json!(80);
        json["cursorEnabled"]=serde_json::json!(true);
        for (key,expected) in [("blueberry","classic"),("other","classic"),("follow","follow")] {
            json["cursorPack"]=serde_json::json!(key);
            let old:Preferences=serde_json::from_value(json.clone()).unwrap();
            assert_eq!(old.cursor_pack,expected);
            assert_eq!(old.cursor_follow_coat,"solidblack");
            assert!(old.cursor_enabled);
            assert_eq!(old.cursor_size,80);
        }
        json["cursorFollowCoat"]=serde_json::json!("retired");
        json["coat"]=serde_json::json!("siamese");
        let legacy:Preferences=serde_json::from_value(json.clone()).unwrap();
        assert_eq!(legacy.coat,"siamese");
        assert_eq!(legacy.cursor_follow_coat,"solidblack");
        json["cursorFollowCoat"]=serde_json::json!("siamese");
        assert_eq!(serde_json::from_value::<Preferences>(json.clone()).unwrap().cursor_follow_coat,"siamese");
        json.as_object_mut().unwrap().remove("cursorPack");
        assert_eq!(serde_json::from_value::<Preferences>(json).unwrap().cursor_pack,"classic");
    }

    #[test]
    fn kitchen_rolls_back_failed_save_before_retry() {
        let dir = std::env::temp_dir().join(format!("maotao-cafe-{}", std::process::id()));
        let mut store = SettingsStore::load(&dir);
        let balance = store.wardrobe.fish;
        let finish = serde_json::from_str(r#"{"seq":1,"action":"finish","stars":2,"recipe":"latte"}"#).unwrap();
        let sell = || serde_json::from_str(r#"{"seq":2,"action":"sell","stars":2,"recipe":"latte"}"#).unwrap();
        store.kitchen_order(1, Some(finish), &local_date()).unwrap();
        let file = store.file.clone();
        store.file = file.join("bad.json");
        assert!(store.kitchen_order(1, Some(sell()), &local_date()).is_err());
        assert_eq!(store.wardrobe.fish, balance);
        store.file = file;
        assert!(store.kitchen_order(1, Some(sell()), &local_date()).unwrap().1);
        assert_eq!(store.wardrobe.fish, balance + 7);
        let _ = fs::remove_file(dir.join("preferences.json"));
        let _ = fs::remove_dir(dir);
    }
    #[test]
    fn fishing_persists_receipt_with_wallet_and_rolls_back_failed_saves() {
        let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let dir = std::env::temp_dir().join(format!("maotao-fish-{}-{stamp}", std::process::id()));
        let mut store = SettingsStore::load(&dir);
        let buy = "fish-buy-12345678";
        assert!(store.fishing_trade(buy.into(), -60).is_err());
        assert!(store.fishing_trade("x".into(), 50000).is_err());
        let jade = i64::try_from(wardrobe_price("rod:jade").unwrap()).unwrap();
        assert!(!store.unlock_or_equip("rod:jade"));
        assert_eq!(store.fishing_trade("fish-sale-12345678".into(), jade + 10), Ok(true));
        assert!(store.unlock_or_equip("rod:jade"));
        assert_eq!(store.fishing_trade(buy.into(), 10), Ok(true));
        let mut loaded = SettingsStore::load(&dir);
        assert_eq!(loaded.fishing_trade(buy.into(), 10), Ok(true));
        assert!(loaded.fishing_trade(buy.into(), -15).is_err());
        assert_eq!(loaded.wardrobe.fish, 50);
        assert_eq!(loaded.wardrobe.rod,"jade");
        assert!(!loaded.unlock_or_equip("rod:sol"));
        assert!(loaded.unlock_or_equip("rod:sprout"));
        assert!(loaded.unlock_or_equip("rod:jade"));
        loaded.file = loaded.file.join("invalid.json");
        assert!(loaded.fishing_trade("fish-sale-12345679".into(), 12).is_err());
        assert_eq!(loaded.wardrobe.fish, 50);
        assert_eq!(loaded.fishing_trade(buy.into(), 10), Ok(true));
        let _ = fs::remove_file(dir.join("preferences.json"));
        let _ = fs::remove_dir(dir);
    }

    #[test]
    fn snow_scope_is_independent_of_scale_and_defaults_to_the_previous_behavior() {
        let old: Preferences = serde_json::from_str(r#"{"snowEnabled":true,"scale":1.25}"#).unwrap();
        assert_eq!(old.snow_mode, "screen");
        let mut local = old.clone();
        local.snow_mode = "local".into();
        let persisted = serde_json::to_string(&local).unwrap();
        let restored = sanitize_prefs(serde_json::from_str(&persisted).unwrap());
        assert_eq!(restored, local);
        assert_eq!(restored.scale, old.scale);
        local.snow_mode = "unknown".into();
        assert_eq!(sanitize_prefs(local), old);
    }

    #[test]
    fn winter_cast_is_bounded_and_round_trips_separately_from_snow() {
        let mut prefs = Preferences::default();
        prefs.snow_buddies = [0, 3, 4, 1, 2, 0];
        prefs.snow_plow = "ice".into();
        prefs.snow_sleigh = false;
        let json = serde_json::to_string(&prefs).unwrap();
        let restored = sanitize_prefs(serde_json::from_str(&json).unwrap());
        assert_eq!(restored.snow_buddies, [0, 3, 3, 1, 2, 0]);
        assert_eq!(restored.snow_plow, "ice");
        assert!(!restored.snow_sleigh && !restored.snow_enabled);
    }

    #[test]
    fn chromatic_keyboard_is_free_only_after_earning_and_survives_restart() {
        let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let dir = std::env::temp_dir().join(format!("maotao-reward-{}-{stamp}",std::process::id()));
        let mut store = SettingsStore::load(&dir);
        store.wardrobe.fish = 17;
        store.prefs.keyboard_style = "matcha".into();
        assert!(!store.set_value("keyboardNeon",Value::Bool(true)));
        assert!(!store.equip_chromatic_keyboard(None));
        assert!(!store.equip_chromatic_keyboard(Some(&serde_json::json!({"chromaticCount":125}))));
        let mut legacy = SettingsStore::load(&dir);
        assert!(legacy.equip_chromatic_keyboard(Some(&serde_json::json!({"legacyClaimed":true}))));
        assert!(store.equip_chromatic_keyboard(Some(&serde_json::json!({"chromaticCount":126}))));
        assert!(store.set_value("keyboardNeon",Value::Bool(false)));
        let mut restored = SettingsStore::load(&dir);
        assert!(restored.equip_chromatic_keyboard(None));
        assert!(restored.prefs.keyboard_neon);
        assert_eq!(restored.prefs.keyboard_style,"matcha");
        assert_eq!(restored.wardrobe.fish,17);
        assert_eq!(restored.wardrobe.unlocked.iter().filter(|k| *k==CHROMATIC_KEYBOARD).count(),1);
        fs::remove_file(dir.join("preferences.json")).unwrap();
        fs::remove_dir(dir).unwrap();
    }

    #[test]
    fn companion_coat_survives_disabled_mode_and_reload() {
        let mut prefs: Preferences = serde_json::from_str(r#"{"coat":"orange"}"#).unwrap();
        assert_eq!(prefs.companion_coat, "calico");
        assert!(!prefs.companion_enabled);
        for id in ["maotao", "devon", "mainecoon", "custom"] {
            prefs.companion_coat = id.into();
            let json = serde_json::to_value(&prefs).unwrap();
            assert_eq!(json["companionCoat"], id);
            let saved = sanitize_prefs(serde_json::from_value(json).unwrap());
            assert_eq!(saved.coat, "orange");
            assert_eq!(saved.companion_coat, id);
            assert!(!saved.companion_enabled);
        }
        prefs.companion_coat = "invalid".into();
        assert_eq!(sanitize_prefs(prefs).companion_coat, "calico");
    }

    #[test]
    fn knitting_uses_owned_wearables_without_persisting_the_pet_view() {
        let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let dir = std::env::temp_dir().join(format!("maotao-knit-{}-{stamp}", std::process::id()));
        let mut store = SettingsStore::load(&dir);
        store.prefs.accessory = "crown".into();
        store.prefs.neck_accessory = "bell".into();
        store.wardrobe.fish = 137;
        store.wardrobe.unlocked.push("head:beret".into());
        store.wardrobe.unlocked.push("neck:invalid".into());
        let trial = WardrobeTrial { item_key: "neck:scarf".into(), color_id: "auto".into() };
        let view = serde_json::to_value(store.pet_preferences(Some(&trial), [4, 9])).unwrap();
        assert_eq!(view["accessory"], "crown");
        assert_eq!(view["neckAccessory"], "scarf");
        assert_eq!(view["previewSlot"], "neck");
        assert_eq!(view["outfitRevision"], serde_json::json!([4, 9]));
        let items = view["ownedWearables"].as_array().unwrap();
        for key in ["head:xmas", "head:beret", "neck:xmasscarf"] {
            assert!(items.iter().any(|v| v == key));
        }
        for key in ["head:none", "neck:none", "desk:cream", "rod:sprout", "neck:scarf", "neck:invalid"] {
            assert!(!items.iter().any(|v| v == key));
        }
        store.flush();
        let backup: Value = serde_json::from_str(&store.export_backup_json().unwrap()).unwrap();
        assert_eq!(backup["config"]["neckAccessory"], "bell");
        assert!(backup["config"].get("ownedWearables").is_none());
        let restored = SettingsStore::load(&dir);
        assert_eq!(restored.prefs, store.prefs);
        assert_eq!(restored.wardrobe.fish, 137);
        assert_eq!(restored.pet_preferences(None, [0, 0]).prefs.neck_accessory, "bell");
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn trial_hat_only_overrides_the_temporary_desktop_view() {
        let base = Preferences::default();
        let trial = WardrobeTrial { item_key: "head:antler".into(), color_id: "auto".into() };
        let preview = resolve_wardrobe_preview(&base, Some(&trial));
        assert_eq!(preview.preview_head, Some(true));
        assert_eq!(preview.accessory, "antler");
        assert_eq!(resolve_wardrobe_preview(&base, None), base);
        assert!(serde_json::to_value(&base).unwrap().get("previewHead").is_none());
        let copy: Preferences = serde_json::from_value(serde_json::to_value(preview).unwrap()).unwrap();
        assert_eq!(copy.preview_head, None);
    }

    #[test]
    fn old_preferences_and_custom_desk_colors_round_trip() {
        let mut old: Preferences = serde_json::from_str(r#"{"leftMouse":true,"numpad":true}"#).unwrap();
        assert_eq!((&old.mug_color[..], &old.mug_style[..]), ("auto", "auto"));
        assert!(old.left_mouse && old.numpad);
        old.mug_color = "#Be3284".into();
        old.mug_style = "night".into();
        let encoded = serde_json::to_value(&old).unwrap();
        assert_eq!(encoded["mugColor"], "#Be3284");
        assert_eq!(encoded["mugStyle"], "night");
        assert_eq!(old, serde_json::from_value(encoded).unwrap());
    }

    #[test]
    fn wardrobe_preserves_owned_mouth_items_and_shoulder_bags() {
        let mut old = Preferences::default();
        old.accessory = "rose".into();
        old.neck_accessory = "bag-teddy".into();
        old.ambient_effect = "letters".into();
        let saved = sanitize_prefs(old);
        assert_eq!(saved.accessory, "none");
        assert_eq!(saved.mouth_accessory, "rose");
        assert_eq!(saved.neck_accessory, "bag-teddy");
        assert_eq!(saved.ambient_effect, "letters");
        let mut owned = vec!["head:fish".into(), "mouth:fish".into(), "head:rose".into()];
        migrate_mouth_inventory(&mut owned);
        migrate_mouth_inventory(&mut owned);
        assert_eq!(owned, vec!["mouth:fish", "mouth:rose"]);
    }

    #[test]
    fn daily_receipt_is_persisted_once_and_failed_saves_are_reversible() {
        let dir = std::env::temp_dir().join(format!("maotao-receipt-{}-{}", std::process::id(), fastrand::u64(..)));
        let mut store = SettingsStore::load(&dir);
        let balance = store.wardrobe.fish;
        let file = store.file.clone();
        let date = local_date();
        store.try_flush().unwrap();
        store.file = file.join("bad.json");
        assert!(store.check_in(&date, 5).is_err());
        assert_eq!(store.wardrobe.fish, balance);
        assert!(serde_json::to_value(&store.activity).unwrap()["draw"].is_null());
        store.file = file;
        assert!(store.check_in(&date, 3).unwrap());
        let mut restored = SettingsStore::load(&dir);
        assert!(!restored.check_in(&date, 5).unwrap());
        assert_eq!(restored.wardrobe.fish, balance + 10);
        let saved = serde_json::to_value(&restored.activity).unwrap();
        assert_eq!(saved["days"], 1);
        assert_eq!(saved["draw"]["level"], 3);
        assert_eq!(saved["draw"], serde_json::to_value(&store.activity).unwrap()["draw"]);
    }

    #[test]
    fn bubble_rewards_settle_once_and_can_be_spent_on_desk_goods() {
        let dir = std::env::temp_dir().join(format!("paw-daily-{}-{}", std::process::id(), fastrand::u64(..)));
        let mut store = SettingsStore::load(&dir);
        store.wardrobe.fish = 0;
        let day = local_date();
        assert_eq!(store.bubble_round("status", 0, &day), Ok((0, false, 0)));
        assert!(store.bubble_round("restart", 11, &day).is_err());
        assert!(store.bubble_round("win", 0, &day).is_err());
        assert!(store.unlock_or_equip("mug:moonbun"));
        assert!(store.unlock_or_equip("aura:letters"));
        assert!(!store.unlock_or_equip("mug:paw"));
        assert!(!store.set_value("mugStyle", serde_json::json!("paw")));
        assert!(!store.set_value("ambientEffect", serde_json::json!("halloween")));
        assert!(!store.set_value("neckAccessory", serde_json::json!("bag-chefmouse")));
        let file = store.file.clone();
        store.file = file.join("invalid.json");
        assert!(store.bubble_round("win", 34, &day).is_err());
        assert_eq!(store.bubble_round("status", 0, &day), Ok((0, false, 0)));
        store.file = file;
        assert_eq!(store.bubble_round("out", 12, &day), Ok((200, true, 200)));
        assert_eq!(store.bubble_round("win", 20, &day), Ok((0, true, 200)));
        assert!(store.unlock_or_equip("mug:paw"));
        let mut loaded = SettingsStore::load(&dir);
        assert_eq!(loaded.bubble_round("win", 15, &day), Ok((0, true, 110)));
        assert!(loaded.unlock_or_equip("mug:paw"));
        assert_eq!(loaded.bubble_round("win", 21, "2035-04-03"), Ok((200, true, 310)));
        assert_eq!(loaded.bubble_round("out", 6, "2035-04-03"), Ok((0, true, 310)));
        let _ = fs::remove_file(dir.join("preferences.json"));
        let _ = fs::remove_dir(dir);
    }

    #[test]
    fn paid_cosmetics_keep_legacy_choices_and_rollback_failed_sales() {
        let dir = std::env::temp_dir().join(format!("paw-style-{}-{}", std::process::id(), fastrand::u64(..)));
        let mut old = SettingsStore::load(&dir);
        old.prefs.mug_style = "sail".into();
        old.prefs.ambient_effect = "rain".into();
        old.wardrobe.fish = 10000;
        old.try_flush().unwrap();
        let mut store = SettingsStore::load(&dir);
        assert!(store.unlock_or_equip("mug:sail"));
        assert!(store.unlock_or_equip("aura:rain"));
        assert_eq!(store.wardrobe.fish, 10000);
        let file = store.file.clone();
        for key in ["mug:macaron", "mug:pumpkin", "aura:christmas", "neck:bag-lamb", "neck:bag-chefmouse"] {
            let before = store.wardrobe.fish;
            let cost = wardrobe_price(key).unwrap() as u64;
            assert!(cost > 0);
            store.file = file.join("invalid.json");
            assert!(!store.unlock_or_equip(key));
            assert_eq!(store.wardrobe.fish, before);
            assert!(!store.wardrobe.unlocked.iter().any(|k| k == key));
            store.file = file.clone();
            assert!(store.unlock_or_equip(key));
            store = SettingsStore::load(&dir);
            assert!(store.unlock_or_equip(key));
            assert_eq!(store.wardrobe.fish, before-cost);
        }
        assert_eq!(store.prefs.mug_style, "pumpkin");
        assert_eq!(store.prefs.ambient_effect, "christmas");
        assert_eq!(store.prefs.neck_accessory, "bag-chefmouse");
        let _ = fs::remove_file(dir.join("preferences.json"));
        let _ = fs::remove_dir(dir);
    }

    #[test]
    fn seasonal_desk_items_survive_a_preferences_round_trip() {
        for (figure, effect) in [("wishpine", "christmas"), ("pumpkin", "halloween"), ("sail", "springfest")] {
            let settings = serde_json::json!({"mugStyle": figure, "ambientEffect": effect});
            let prefs = sanitize_prefs(serde_json::from_value(settings).unwrap());
            assert_eq!(prefs.mug_style, figure);
            assert_eq!(prefs.ambient_effect, effect);
        }
    }

    #[test]
    fn mug_styles_and_colors_are_limited_to_supported_values() {
        for style in ["auto","paw","matcha","ocean","berry","cocoa","night",
            "moonbun","puddingcat","berrycream","gelato","cloudcocoa","fairyhouse",
            "musicbox","sail","ghostlamp","wishpine","pumpkin",
            "macaron","pretzel","pinebun","flan","souffle","canele"] { assert!(mug_style(style)); }
        for color in ["auto","#261f12","#fFaa99"] { assert!(mug_color(color)); }
        for color in ["garbage","123456","#ffee33aa","#中文","#BB-444"] { assert!(!mug_color(color)); }
        assert!(!mug_style("unknown"));
    }
}

//! Species-specific wardrobes. A switch snapshots only the current pet's
//! fittings, never currency, ownership, the keyboard or the user's DIY cat.
use crate::settings::{wardrobe_price, Preferences};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::sync::OnceLock;

#[derive(Deserialize)]
struct Cuts {
    head: Vec<String>,
    neck: Vec<String>,
    mouth: Vec<String>,
    tail: Vec<String>,
    face: Vec<String>,
    wing: Vec<String>,
}

fn cuts() -> &'static BTreeMap<String, Cuts> {
    static BOOK: OnceLock<BTreeMap<String, Cuts>> = OnceLock::new();
    BOOK.get_or_init(|| {
        serde_json::from_str(include_str!("../../src/renderer/pet-closets.json"))
            .expect("invalid pet fitting chart")
    })
}

pub fn family(coat: &str) -> &str {
    if cuts().contains_key(coat) { coat } else { "cat" }
}

pub fn fits(coat: &str, slot: &str, id: &str) -> bool {
    if id == "none" || !matches!(slot, "head" | "neck" | "mouth" | "tail" | "face" | "wing") {
        return true;
    }
    let Some(book) = cuts().get(coat) else {
        return !id.starts_with("buddy-");
    };
    let list = match slot {
        "head" => &book.head,
        "neck" => &book.neck,
        "tail" => &book.tail,
        "face" => &book.face,
        "wing" => &book.wing,
        _ => &book.mouth,
    };
    list.iter().any(|s| s == id)
}

pub fn item_fits(coat: &str, key: &str) -> bool {
    key.split_once(':').is_some_and(|(slot, id)| fits(coat, slot, id))
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Outfit {
    head: String,
    neck: String,
    mouth: String,
    tail: String,
    face: String,
    wing: String,
    hat_dye: String,
    neck_dye: String,
    eye_color: String,
    eye_style: String,
    fur_length: String,
}

fn dye(s: &str) -> String {
    match s {
        "crimson" | "sage" | "obsidian" | "cream" | "caramel" | "mist" | "sakura" => s.into(),
        _ => "auto".into(),
    }
}

impl Outfit {
    fn from_pet(p: &Preferences) -> Self {
        Self {
            head: p.accessory.clone(),
            neck: p.neck_accessory.clone(),
            mouth: p.mouth_accessory.clone(),
            tail: p.tail_accessory.clone(),
            face: p.face_accessory.clone(),
            wing: p.wing_accessory.clone(),
            hat_dye: p.accessory_color.clone(),
            neck_dye: p.neck_color.clone(),
            eye_color: p.eye_color.clone(),
            eye_style: p.eye_style.clone(),
            fur_length: p.fur_length.clone(),
        }
    }

    fn sanitize(&mut self, coat: &str) {
        split_slots(&mut self.head, &mut self.neck, &mut self.face, &mut self.wing);
        for (slot, id) in [("head", &mut self.head), ("neck", &mut self.neck), ("mouth", &mut self.mouth), ("tail", &mut self.tail), ("face", &mut self.face), ("wing", &mut self.wing)] {
            if id.len() > 40 || !fits(coat, slot, id) || wardrobe_price(&format!("{slot}:{id}")).is_none() {
                *id = "none".into();
            }
        }
        self.hat_dye = dye(&self.hat_dye);
        self.neck_dye = dye(&self.neck_dye);
        if !matches!(self.eye_color.as_str(), "gold"|"amber"|"emerald"|"blue"|"rose"|"odd"|"violet") {
            self.eye_color = "auto".into();
        }
        if !matches!(self.eye_style.as_str(), "cat"|"ring"|"round"|"slit"|"sleepy"|"star") {
            self.eye_style = "auto".into();
        }
        if coat != "cat" || !matches!(self.fur_length.as_str(), "short"|"long") {
            self.fur_length = "auto".into();
        }
    }
}

pub fn upgrade_key(s: &str) -> String {
    match s.split_once(':') {
        Some(("head", id @ ("shades" | "glasses"))) => format!("face:{id}"),
        Some(("neck", id @ ("angelwings" | "butterflywings" | "snowwings"))) => format!("wing:{id}"),
        _ => s.to_string(),
    }
}

pub fn split_slots(head: &mut String, neck: &mut String, face: &mut String, wing: &mut String) {
    for (slot, src, dest) in [("head",head,face), ("neck",neck,wing)] {
        let key=format!("{slot}:{src}");
        if upgrade_key(&key) != key {
            if dest.is_empty() || dest == "none" { *dest=src.clone(); }
            *src="none".into();
        }
    }
}

pub fn clean(p: &mut Preferences) {
    p.pet_outfits.retain(|name, style| {
        if family(name) != name { return false; }
        style.sanitize(name);
        true
    });
    for (slot, id) in [("head", &mut p.accessory), ("neck", &mut p.neck_accessory), ("mouth", &mut p.mouth_accessory), ("tail", &mut p.tail_accessory), ("face", &mut p.face_accessory), ("wing", &mut p.wing_accessory)] {
        if !fits(&p.coat, slot, id) { *id = "none".into(); }
    }
}

pub fn change(p: &mut Preferences, coat: &str, owned: &[String]) {
    let previous = family(&p.coat);
    let next = family(coat);
    if previous != next {
        let current = Outfit::from_pet(p);
        p.pet_outfits.insert(previous.to_string(), current);
        let mut chosen = p.pet_outfits.remove(next).unwrap_or_default();
        chosen.sanitize(next);
        for (slot, id) in [("head", &mut chosen.head), ("neck", &mut chosen.neck), ("mouth", &mut chosen.mouth), ("tail", &mut chosen.tail), ("face", &mut chosen.face), ("wing", &mut chosen.wing)] {
            let key = format!("{slot}:{id}");
            if wardrobe_price(&key) != Some(0) && !owned.contains(&key) {
                *id = "none".into();
            }
        }
        p.accessory = chosen.head;
        p.neck_accessory = chosen.neck;
        p.mouth_accessory = chosen.mouth;
        p.tail_accessory = chosen.tail;
        p.face_accessory = chosen.face;
        p.wing_accessory = chosen.wing;
        p.accessory_color = chosen.hat_dye;
        p.neck_color = chosen.neck_dye;
        p.eye_color = chosen.eye_color;
        p.eye_style = chosen.eye_style;
        p.fur_length = chosen.fur_length;
    }
    p.coat = coat.into();
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn unavailable_species_stay_out_of_the_wardrobe() {
        assert!(cuts().is_empty());
        assert!(!fits("maotao","head","buddy-berry"));
        let mut p=Preferences::default();
        p.accessory="knit-tide".into();
        p.fur_length="long".into();
        change(&mut p,"custom",&["head:knit-tide".into()]);
        assert_eq!(p.accessory,"knit-tide");
        assert_eq!(p.fur_length,"long");
        p.neck_accessory="buddy-pilot-wrap".into();
        clean(&mut p);
        assert_eq!(p.neck_accessory,"none");
    }
    #[test]
    fn upgrade_separates_wings_and_glasses() {
        let mut p=Preferences::default();
        p.accessory="glasses".into();
        p.neck_accessory="snowwings".into();
        split_slots(&mut p.accessory,&mut p.neck_accessory,&mut p.face_accessory,&mut p.wing_accessory);
        assert_eq!(p.accessory,"none");
        assert_eq!(p.neck_accessory,"none");
        assert_eq!(p.face_accessory,"glasses");
        assert_eq!(p.wing_accessory,"snowwings");
    }
}

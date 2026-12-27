//! Wok and coffee each have one sequenced journal. Stock, receipts, the
//! local-day counter and the wardrobe wallet are committed in one save.
use crate::{push_menu_state, settings::local_date, AppState};
use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, sync::OnceLock};
use tauri::{AppHandle, Manager, WebviewWindow};

pub const LIMIT: u16 = 100;
const RATES: [u16; 3] = [4, 7, 10];

#[derive(Clone, Debug, Default, Serialize, Deserialize, PartialEq)]
#[serde(default)]
pub struct Dish {
    made: u32,
    best: u8,
    stock: [u32; 3],
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub struct Order {
    seq: u32,
    action: String,
    recipe: String,
    stars: u8,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Book {
    day: String,
    earned: u16,
    items: BTreeMap<String, Dish>,
    last: Option<Order>,
    paid: u16,
}

#[derive(Serialize)]
pub struct Statement {
    #[serde(flatten)]
    book: Book,
    balance: u64,
    limit: u16,
    rates: [u16; 3],
}

fn recipes(index: usize) -> &'static [String] {
    static IDS: OnceLock<[Vec<String>; 2]> = OnceLock::new();
    &IDS.get_or_init(|| {
        [
            include_str!("../../src/wok/wok-recipes.json"),
            include_str!("../../src/renderer/kitchen/coffee.json"),
        ]
        .map(|raw| {
            let menu: serde_json::Value = serde_json::from_str(raw).expect("bundled recipe data");
            menu["recipes"]
                .as_array()
                .unwrap()
                .iter()
                .map(|item| item["id"].as_str().unwrap().to_owned())
                .collect()
        })
    })[index]
}

impl Book {
    pub fn today(&self, date: &str) -> Self {
        let mut book = self.clone();
        // A clock change backwards must not create another allowance.
        if date > book.day.as_str() {
            book.day = date.to_owned();
            book.earned = 0;
        }
        book
    }

    pub fn statement(self, balance: u64) -> Statement {
        Statement {
            book: self,
            balance,
            limit: LIMIT,
            rates: RATES,
        }
    }

    // Returns None for a duplicate delivery after the WebView lost the reply.
    pub fn apply(&mut self, mode: usize, order: Order) -> Result<Option<u16>, String> {
        if self.last.as_ref() == Some(&order) {
            return Ok(None);
        }
        let seq = self.last.as_ref().map_or(0, |o| o.seq);
        if seq.checked_add(1) != Some(order.seq) {
            return Err("记录已更新，请刷新后重试".into());
        }
        if !(1..=3).contains(&order.stars) || !recipes(mode).contains(&order.recipe) {
            return Err("无效的食谱或星级".into());
        }
        let i = usize::from(order.stars - 1);
        let dish = self.items.entry(order.recipe.clone()).or_default();
        self.paid = match order.action.as_str() {
            "finish" => {
                dish.made = dish.made.saturating_add(1);
                dish.best = dish.best.max(order.stars);
                dish.stock[i] = dish.stock[i].saturating_add(1);
                0
            }
            "sell" if dish.stock[i] > 0 => {
                let paid = RATES[i].min(LIMIT.saturating_sub(self.earned));
                if paid == 0 {
                    return Err("今日已满 100 小鱼干，成品已保留".into());
                }
                dish.stock[i] -= 1;
                self.earned += paid;
                paid
            }
            _ => return Err("暂无此成品".into()),
        };
        self.last = Some(order);
        Ok(Some(self.paid))
    }
}

#[tauri::command]
pub(super) async fn kitchen_order(
    app: AppHandle,
    window: WebviewWindow,
    order: Option<Order>,
    owner: String,
) -> Result<Statement, String> {
    // Prices, date, quota and mode never come from the calling JavaScript.
    let mode = match window.label() {
        "wok" => 0,
        "coffee" => 1,
        _ => return Err("请在小炒或咖啡窗口操作".into()),
    };
    let (statement, changed) = {
        let st = app.state::<AppState>();
        let mut g = st.0.lock().map_err(|_| "钱包不可用")?;
        g.store.guard_owner(&owner)?;
        g.store.kitchen_order(mode, order, &local_date())?
    };
    if changed {
        push_menu_state(&app);
    }
    Ok(statement)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::settings::SettingsStore;

    fn order(mode: usize, seq: u32, action: &str, stars: u8) -> Order {
        Order {
            seq,
            action: action.to_owned(),
            recipe: recipes(mode)[0].clone(),
            stars,
        }
    }

    #[test]
    fn stock_and_two_daily_limits_survive_retries_restarts_and_rollover() {
        assert_eq!(recipes(0).len(), 140);
        assert_eq!(recipes(1).len(), 61);
        let dir = std::env::temp_dir().join(format!("maotao-kitchen-{}", std::process::id()));
        let date = "2026-12-17";
        let mut store = SettingsStore::load(&dir);
        let start = store.wardrobe.fish;
        assert!(store
            .kitchen_order(0, Some(order(0, 1, "sell", 3)), date)
            .is_err());
        assert!(store
            .kitchen_order(0, Some(order(1, 1, "finish", 3)), date)
            .is_err());
        assert!(store
            .kitchen_order(1, Some(order(1, 1, "finish", 4)), date)
            .is_err());
        for mode in 0..2 {
            for n in 0..11 {
                let quality = if n == 9 { 2 } else { 3 };
                let finish = order(mode, 2 * n + 1, "finish", quality);
                let sell = order(mode, 2 * n + 2, "sell", quality);
                store
                    .kitchen_order(mode, Some(finish.clone()), date)
                    .unwrap();
                store.kitchen_order(mode, Some(finish), date).unwrap();
                let (sale, changed) = store.kitchen_order(mode, Some(sell.clone()), date).unwrap();
                assert!(changed);
                assert_eq!(
                    sale.book.paid,
                    if n == 10 {
                        3
                    } else if n == 9 {
                        7
                    } else {
                        10
                    }
                );
                assert!(!store.kitchen_order(mode, Some(sell), date).unwrap().1);
            }
            let saved = store
                .kitchen_order(mode, Some(order(mode, 23, "finish", 3)), date)
                .unwrap()
                .0;
            assert_eq!(saved.book.earned, 100);
            assert_eq!(saved.book.items[&recipes(mode)[0]].stock, [0, 0, 1]);
            assert_eq!(saved.book.items[&recipes(mode)[0]].made, 12);
            assert!(store
                .kitchen_order(mode, Some(order(mode, 24, "sell", 3)), date)
                .is_err());
        }
        assert_eq!(store.wardrobe.fish, start + 200);
        store
            .fishing_trade("fish-independent-001".to_owned(), 9)
            .unwrap();
        let mut store = SettingsStore::load(&dir);
        assert_eq!(store.wardrobe.fish, start + 209);
        let sale = order(0, 24, "sell", 3);
        assert!(store.kitchen_order(0, Some(sale.clone()), date).is_err());
        let next_day = "2026-12-18";
        let next = store
            .kitchen_order(0, Some(sale.clone()), next_day)
            .unwrap()
            .0;
        assert_eq!(next.balance, start + 219);
        assert_eq!(next.book.earned, 10);
        assert_eq!(
            store
                .kitchen_order(1, None, next_day)
                .unwrap()
                .0
                .book
                .earned,
            0
        );
        assert_eq!(
            store.kitchen_order(0, None, date).unwrap().0.book.earned,
            10
        );
        assert!(store
            .kitchen_order(0, Some(order(0, 2, "sell", 3)), next_day)
            .is_err());
        let mut loaded = SettingsStore::load(&dir);
        assert!(!loaded.kitchen_order(0, Some(sale), next_day).unwrap().1);
        assert_eq!(loaded.wardrobe.fish, start + 219);
        let _ = std::fs::remove_file(dir.join("preferences.json"));
        let _ = std::fs::remove_dir(dir);
    }
}

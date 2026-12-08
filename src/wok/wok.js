import { appendDesktopHeadwear, configureDesktopCatHoods } from '../desktop-wardrobe.js';
import { FULL_GAME_VIEWPORT, wokCatViewport, wokEdgePeekViewport, wokSceneViewport } from '../game-window-viewport.mjs';
import { attachTransientTrial, confirmWardrobeTrial, createTrialBannerElement, extractTransientTrial, selectWardrobeItem, stripTransientTrial } from '../shared-wardrobe-trial.mjs';

configureDesktopCatHoods();
const api = window.maotao;
const WIDTH = 800;
const HEIGHT = 520;
const PET_WIDTH = 620;
const PET_HEIGHT = 403;
const MASK_WIDTH = 80;
const MASK_HEIGHT = 52;
const STORAGE_KEY = 'maotao_wok_save_v1';

const wardrobe = {
  coats: [
    { id: 'silvertabby', name: '银虎斑（毛桃）', cost: 0 },
    { id: 'solidblack', name: '黑猫', cost: 20 },
    { id: 'black', name: '奶牛猫', cost: 20 },
    { id: 'orange', name: '橘猫', cost: 25 },
    { id: 'bluegrey', name: '蓝灰猫', cost: 25 },
    { id: 'white', name: '白猫', cost: 25 },
    { id: 'calico', name: '三花猫', cost: 35 },
    { id: 'siamese', name: '暹罗猫', cost: 35 },
    { id: 'ragdoll', name: '布偶猫', cost: 40 },
    { id: 'lihua', name: '狸花猫', cost: 35 },
    { id: 'goldenshaded', name: '金渐层', cost: 45 },
    { id: 'silvershaded', name: '银渐层', cost: 45 }
  ],
  hats: [
    { id: 'none', name: '不戴', cost: 0 },
    { id: 'chef', name: '厨师帽', cost: 0 },
    { id: 'crown', name: '迷你皇冠', cost: 0 },
    { id: 'headphones', name: '经典头戴', cost: 0 },
    { id: 'xmas', name: '圣诞帽', cost: 0 },
    { id: 'birthday', name: '生日派对帽', cost: 0 },
    { id: 'sprout', name: '小嫩芽', cost: 10 },
    { id: 'flower', name: '小雏菊', cost: 10 },
    { id: 'beret', name: '画家贝雷帽', cost: 15 },
    { id: 'star', name: '伴星发卡', cost: 15 },
    { id: 'fish', name: '嘴叼鱼干', cost: 15 },
    { id: 'retro', name: '复古细梁', cost: 15 },
    { id: 'glasses', name: '金丝眼镜', cost: 15 },
    { id: 'shades', name: '酷盖墨镜', cost: 20 },
    { id: 'wizard', name: '巫师尖帽', cost: 20 },
    { id: 'dizzy', name: '眩晕星星', cost: 20 },
    { id: 'halo', name: '天使光环', cost: 25 },
    { id: 'shark', name: '小鲨鱼头套', cost: 20 },
    { id: 'bunny', name: '兔兔头套', cost: 20 },
    { id: 'bear', name: '小熊头套', cost: 20 },
    { id: 'egg', name: '荷包蛋头套', cost: 20 },
    { id: 'panda', name: '熊猫头套', cost: 20 },
    { id: 'chick', name: '小鸡头套', cost: 20 },
    { id: 'frog', name: '青蛙头套', cost: 20 },
    { id: 'puppy', name: '小狗头套', cost: 20 },
    { id: 'saltedfish', name: '咸鱼头套', cost: 20 },
    { id: 'crystalcrown', name: '雪花水晶冠', cost: 25 },
    { id: 'hollybow', name: '冬青蝴蝶结', cost: 15 },
    { id: 'heartarrow', name: '爱心箭穿头', cost: 20 },
    { id: 'rose', name: '嘴叼玫瑰', cost: 15 },
    { id: 'xmas_star', name: '圣诞星帽子', cost: 35 }
  ],
  necks: [
    { id: 'none', name: '不戴', cost: 0 },
    { id: 'apron', name: '厨师围裙', cost: 0 },
    { id: 'bell', name: '铃铛项圈', cost: 0 },
    { id: 'bowtie', name: '小领结', cost: 15 },
    { id: 'bib', name: '小鱼围兜', cost: 15 },
    { id: 'lace', name: '蕾丝领', cost: 15 },
    { id: 'pearl', name: '珍珠项链', cost: 15 },
    { id: 'scarf', name: '暖冬围巾', cost: 20 },
    { id: 'tie', name: '程序员领带', cost: 25 },
    { id: 'omamori', name: '招财御守', cost: 15 },
    { id: 'workbadge', name: '摸鱼工牌', cost: 15 },
    { id: 'camera', name: '复古相机', cost: 20 },
    { id: 'magiccape', name: '魔法披风', cost: 25 },
    { id: 'xmascape', name: '圣诞斗篷', cost: 0 },
    { id: 'butterflywings', name: '琉璃蝶翼', cost: 25 },
    { id: 'snowwings', name: '冰晶雪翼', cost: 25 },
    { id: 'angelwings', name: '天使羽翼', cost: 25 },
    { id: 'cone', name: '伊丽莎白圈', cost: 20 },
    { id: 'donut', name: '甜甜圈颈圈', cost: 25 },
    { id: 'xmas_tree', name: '圣诞树衣服', cost: 40 }
  ],
  woks: [
    { id: 'iron_wok', name: '铸铁炒锅', cost: 0 },
    { id: 'cream_wok', name: '奶油小锅', cost: 60 }
  ],
  spatulas: [
    { id: 'iron_spatula', name: '铁锅铲', cost: 0 },
    { id: 'wood_spatula', name: '榉木锅铲', cost: 40 }
  ]
};
appendDesktopHeadwear(wardrobe.hats);
const defaultSave = {
  coins: 50,
  catScale: 1,
  unlocked: {
    staples: ['rice', 'instant_noodle'],
    ingredients: ['egg', 'greens'],
    seasonings: ['scallion_garlic', 'dark_soy'],
    coats: ['silvertabby'],
    hats: ['none', 'chef', 'crown', 'headphones', 'xmas', 'birthday'],
    necks: ['none', 'apron', 'bell', 'xmascape'],
    woks: ['iron_wok'],
    spatulas: ['iron_spatula']
  },
  enabled: {
    staples: ['rice', 'instant_noodle'],
    ingredients: ['egg', 'greens'],
    seasonings: ['scallion_garlic', 'dark_soy']
  },
  equipped: { coat: 'silvertabby', hat: 'chef', neck: 'apron', wok: 'iron_wok', spatula: 'iron_spatula' },
  favoriteRecipeId: null,
  cookbook: {}
};

const els = {
  stage: document.getElementById('pet-scene'),
  catHost: document.getElementById('cat-host'),
  catFallback: document.getElementById('cat-fallback'),
  progressPill: document.getElementById('progress-pill'),
  progressLabel: document.getElementById('progress-label'),
  progressFill: document.getElementById('progress-fill'),
  stowToggle: document.getElementById('stow-toggle'),
  kitchenToggle: document.getElementById('kitchen-toggle'),
  kitchen: document.getElementById('kitchen-drawer'),
  kitchenClose: document.getElementById('kitchen-close'),
  drawerTabs: [...document.querySelectorAll('[data-tab]')],
  drawerContent: document.getElementById('drawer-content'),
  drawerNote: document.getElementById('drawer-note'),
  coinCount: document.getElementById('coin-count'),
  recipeCount: document.getElementById('recipe-count'),
  toast: document.getElementById('pet-toast')
};

let recipes = null;
let save = null;
let catApi = null;
let wokScene = null;
let currentTab = 'staples';
let gameState = 'COOKING';
let progress = 0;
let tosses = 0;
let stirCount = 0;
let batch = null;
let toastTimer = null;
let resetTimer = null;
let maskFrame = 0;
let activeTrial = null;
let dragStart = null;
let wokDrag = null;
let isStowed = false;
let edgePeekSide = null;
const MIN_STIRS = 3;   // 出锅前至少要翻炒几下

function copy(value) { return JSON.parse(JSON.stringify(value)); }
function choose(list) { return list[Math.floor(Math.random() * list.length)]; }
function normalizeCreativeRecipe(id, value) {
  if (!id.startsWith('mix_') || !value || value.id !== id || typeof value.name !== 'string') return null;
  const stapleIds = new Set((recipes.staples || []).map(item => item.id));
  const ingredientIds = new Set((recipes.ingredients || []).map(item => item.id));
  const seasoningIds = new Set((recipes.seasonings || []).map(item => item.id));
  if (!stapleIds.has(value.staple)) return null;
  const validIds = (values, allowed) => [...new Set((Array.isArray(values) ? values : []).filter(item => allowed.has(item)))];
  const color = typeof value.plateColor === 'string' && /^#[0-9a-f]{6}$/i.test(value.plateColor) ? value.plateColor : '#e6c79c';
  return {
    id,
    name: value.name.slice(0, 48),
    rarity: ['common', 'rare', 'epic'].includes(value.rarity) ? value.rarity : 'common',
    staple: value.staple,
    requiredIngredients: validIds(value.requiredIngredients, ingredientIds),
    requiredSeasonings: validIds(value.requiredSeasonings, seasoningIds),
    baseReward: Number.isSafeInteger(value.baseReward) ? Math.max(1, Math.min(99, value.baseReward)) : 16,
    plateColor: color,
    description: typeof value.description === 'string' ? value.description.slice(0, 120) : '毛桃大厨的随机创作。'
  };
}

function sample(list, count) {
  const pool = [...list];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}
function loadSave() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {}
  const result = copy(defaultSave);
  if (raw && typeof raw === 'object') {
    if (Number.isSafeInteger(raw.coins) && raw.coins >= 0) result.coins = raw.coins;
    if (Number.isFinite(raw.catScale)) result.catScale = Math.max(0.55, Math.min(1.45, raw.catScale));
    for (const group of ['staples', 'ingredients', 'seasonings', ...Object.keys(wardrobe)]) {
      const valid = group in wardrobe
        ? new Set(wardrobe[group].map(item => item.id))
        : new Set((recipes[group] || []).map(item => item.id));
      if (Array.isArray(raw.unlocked?.[group])) {
        result.unlocked[group] = [...new Set([
          ...result.unlocked[group],
          ...raw.unlocked[group].filter(id => valid.has(id))
        ])];
      }
      if (['staples', 'ingredients', 'seasonings'].includes(group) && Array.isArray(raw.enabled?.[group])) {
        result.enabled[group] = [...new Set(raw.enabled[group].filter(id => valid.has(id) && result.unlocked[group].includes(id)))];
        if (!result.enabled[group].length) {
          const fallback = result.unlocked[group][0] || defaultSave.enabled[group][0];
          result.enabled[group] = fallback ? [fallback] : [];
          if (fallback && !result.unlocked[group].includes(fallback)) result.unlocked[group].push(fallback);
        }
      }
    }
    const equipMap = { coats: 'coat', hats: 'hat', necks: 'neck', woks: 'wok', spatulas: 'spatula' };
    for (const [key, choices] of Object.entries(wardrobe)) {
      const slotKey = equipMap[key];
      const equipped = raw.equipped?.[slotKey];
      if (choices.some(item => item.id === equipped) && result.unlocked[key].includes(equipped)) {
        result.equipped[slotKey] = equipped;
      }
    }
    if (raw.cookbook && typeof raw.cookbook === 'object') {
      for (const recipe of recipes.recipes) {
        const count = raw.cookbook[recipe.id]?.count;
        if (Number.isSafeInteger(count) && count > 0) result.cookbook[recipe.id] = { count };
      }
      for (const [id, entry] of Object.entries(raw.cookbook)) {
        if (recipes.recipes.some(recipe => recipe.id === id)) continue;
        const count = entry?.count;
        const recipe = normalizeCreativeRecipe(id, entry?.recipe);
        if (recipe && Number.isSafeInteger(count) && count > 0) result.cookbook[id] = { count, recipe };
      }
    }
    if (recipes.recipes.some(recipe => recipe.id === raw.favoriteRecipeId)) result.favoriteRecipeId = raw.favoriteRecipeId;
  }
  return result;
}
function persist() {
  const cleanSave = stripTransientTrial(save);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanSave)); }
  catch (error) { console.warn('猫猫炒菜存档写入失败', error); }
  api?.syncSave?.(attachTransientTrial(cleanSave, activeTrial));
}
function showToast(message, duration = 1500, servingToast = false) {
  els.toast.textContent = message;
  els.toast.classList.toggle('is-serving-toast', Boolean(servingToast));
  if (servingToast) {
    const point = wokScene?.getServedLabelPosition?.();
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
      els.toast.style.left = `${Math.max(0.12, Math.min(0.88, point.x)) * 100}%`;
      els.toast.style.top = `${Math.max(0.08, Math.min(0.94, point.y)) * 100}%`;
      els.toast.style.right = 'auto';
      els.toast.style.bottom = 'auto';
    }
  } else {
    for (const property of ['left', 'top', 'right', 'bottom']) els.toast.style.removeProperty(property);
  }
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
    els.toast.classList.remove('is-serving-toast');
    for (const property of ['left', 'top', 'right', 'bottom']) els.toast.style.removeProperty(property);
  }, duration);
}
function updateCoinCount() {
  els.coinCount.textContent = String(save.coins);
  const known = recipes.recipes.filter(recipe => save.cookbook[recipe.id]).length;
  const creativeCount = Object.values(save.cookbook).filter(entry => entry?.recipe).length;
  els.recipeCount.textContent = `${known}/${recipes.recipes.length}${creativeCount ? `+${creativeCount}` : ''}`;
}

function trayDisplayItems(group, max) {
  const items = recipes[group] || [];
  const unlocked = new Set(save.unlocked[group] || []);
  const enabled = new Set(save.enabled[group] || []);
  return items
    .filter(item => unlocked.has(item.id) && enabled.has(item.id))
    .slice(0, max)
    .map(item => ({ item, category: group, enabled: true }));
}

function combinedTrayItems(max) {
  const ordered = group => {
    const enabled = new Set(save.enabled[group] || []);
    const unlocked = new Set(save.unlocked[group] || []);
    return (recipes[group] || [])
      .filter(item => unlocked.has(item.id) && enabled.has(item.id))
      .map(item => ({ item, category: group, enabled: true }));
  };
  const stapleList = ordered('staples');
  const ingredientList = ordered('ingredients');
  const stapleSlots = Math.min(stapleList.length, Math.max(1, Math.min(2, Math.ceil(max / 4))));
  const ingredientSlots = Math.max(0, max - stapleSlots);
  return [
    ...stapleList.slice(0, stapleSlots),
    ...ingredientList.slice(0, ingredientSlots)
  ];
}

function redrawTrays() {
  if (!wokScene) return;
  wokScene.setTrays({
    seasonings: trayDisplayItems('seasonings', 6),
    ingredients: combinedTrayItems(8)
  });
}

function setHat(id) {
  wokScene?.setHat(id);
}

function prepareBatch() {
  // Keep the meal genuinely random: the cat picks from the materials currently
  // enabled in the visible prep trays. Unmatched combinations become creative dishes.
  const visible = combinedTrayItems(8).filter(entry => entry.enabled);
  const staples = visible.filter(entry => entry.category === 'staples').map(entry => entry.item);
  const ingredients = visible.filter(entry => entry.category === 'ingredients').map(entry => entry.item);
  const seasonings = trayDisplayItems('seasonings', 6).filter(entry => entry.enabled).map(entry => entry.item);
  if (!staples.length || !ingredients.length || !seasonings.length) {
    showToast('先到后厨各勾选至少一项主食、食材和调味。');
    return null;
  }
  return {
    staple: choose(staples),
    ingredients: sample(ingredients, Math.min(ingredients.length, 2 + Math.floor(Math.random() * 2))),
    seasonings: sample(seasonings, Math.min(seasonings.length, 1 + Math.floor(Math.random() * 2)))
  };
}

function addIngredientDrop(item, side) {
  // item 为空表示食材都已下锅，这一下是纯翻炒：照样要让铲子划一遍、锅里的菜翻动起来
  return wokScene?.stir(item, side) || null;
}

function updateProgressLabel() {
  els.progressFill.style.width = `${progress}%`;
  els.progressPill.classList.toggle('is-tossing', gameState === 'TOSSING');
  if (gameState === 'COOKING') {
    els.progressLabel.textContent = progress === 0
      ? '敲键盘放菜 · 0/100'
      : `翻炒进度 · ${progress}/100 · 已炒 ${stirCount} 下${stirCount < MIN_STIRS ? `（至少 ${MIN_STIRS} 下）` : ''}`;
  } else if (gameState === 'TOSSING') els.progressLabel.textContent = `火候正好 · 再颠锅 ${Math.max(0, 4 - tosses)} 次`;
  else els.progressLabel.textContent = '出锅啦 · 下一锅马上开始';
}

function applyCatScale() {
  const scale = save?.catScale || 1;
  const context = catApi?.getWokContext?.();
  if (context?.camera) {
    context.camera.zoom = scale;
    context.camera.updateProjectionMatrix();
  } else {
    context?.cat?.scale.setScalar(scale);
  }
}

function effectiveEquipped() {
  const eq = { ...save.equipped };
  if (activeTrial?.slot) eq[activeTrial.slot] = activeTrial.id;
  return eq;
}

function updateCookVisuals() {
  if (!wokScene) return;
  const eq = effectiveEquipped();
  wokScene.setWok(eq.wok);
  wokScene.setSpatula(eq.spatula);
  setHat(eq.hat);
  catApi?.setOptions?.({
    neckAccessory: eq.neck || 'apron',
    eyeColor: save.eyeColor || 'auto',
    eyeHighlight: save.eyeHighlight || 'sparkle',
    eyeStyle: save.eyeStyle || 'auto'
  });
}

function getBatchRecipe() {
  if (!batch) return null;
  const favorite = recipes.recipes.find(recipe => recipe.id === save.favoriteRecipeId);
  const batchIngredients = new Set(batch.ingredients.map(item => item.id));
  const batchSeasonings = new Set(batch.seasonings.map(item => item.id));
  if (favorite && favorite.requiredIngredients.every(id => batchIngredients.has(id))
      && favorite.requiredSeasonings.every(id => batchSeasonings.has(id))
      && (!favorite.staple || batch.staple.id === favorite.staple)
      && Math.random() < .4) return favorite;

  const rank = { common: 1, rare: 2, epic: 3 };
  const ingredients = new Set(batch.ingredients.map(item => item.id));
  const seasonings = new Set(batch.seasonings.map(item => item.id));
  const matches = recipes.recipes.filter(recipe =>
    (!recipe.staple || recipe.staple === batch.staple.id)
      && recipe.requiredIngredients.every(id => ingredients.has(id))
      && recipe.requiredSeasonings.every(id => seasonings.has(id))
  ).sort((a, b) => rank[b.rarity] - rank[a.rarity]);
  return matches[0] || null;
}

function makeCreativeRecipe() {
  if (!batch?.staple) return null;
  const sortedIds = values => values.map(value => typeof value === 'string' ? value : value.id).sort();
  const sameIds = (left, right) => {
    const a = sortedIds(left), b = sortedIds(right);
    return a.length === b.length && a.every((id, index) => id === b[index]);
  };
  const ingredientIds = sortedIds(batch.ingredients);
  const seasoningIds = sortedIds(batch.seasonings);
  const exactKnownRecipe = recipes.recipes.some(recipe =>
    recipe.staple === batch.staple.id
      && sameIds(recipe.requiredIngredients, ingredientIds)
      && sameIds(recipe.requiredSeasonings, seasoningIds)
  );
  if (exactKnownRecipe) return null;

  const key = ids => ids.length ? ids.join('+') : 'none';
  const id = `mix_${batch.staple.id}__${key(ingredientIds)}__${key(seasoningIds)}`;
  const existing = save.cookbook[id]?.recipe;
  if (existing) return existing;

  const ingredientItems = [...batch.ingredients].sort((a, b) => a.id.localeCompare(b.id));
  const seasoningItems = [...batch.seasonings].sort((a, b) => a.id.localeCompare(b.id));
  const ingredientLabels = ingredientItems.map(item => item.name.replace(/(段|块|片|丁)$/u, ''));
  const stapleLabels = {
    rice: '米饭', instant_noodle: '泡面', rice_noodle: '米粉', hefen: '河粉', rice_cake: '年糕', huibing: '烩饼'
  };
  const seasoningStyles = {
    chili_oil: '香辣', cumin: '孜然', dark_soy: '酱香', oyster_sauce: '蚝香',
    scallion_garlic: '葱香', thirteen_spice: '十三香'
  };
  const seasoningStyle = seasoningItems.map(item => seasoningStyles[item.id]).find(Boolean) || '';
  const ingredientTitle = ingredientLabels.slice(0, 2).join('') + (ingredientLabels.length > 2 ? '什锦' : '');
  const stapleName = stapleLabels[batch.staple.id] || batch.staple.name;
  const name = `${seasoningStyle}${ingredientTitle}炒${stapleName}`;
  const costOf = item => item.unlockCost || 0;
  const costScore = [...ingredientItems, ...seasoningItems].reduce((sum, item) => sum + costOf(item), 0);
  const rarity = costScore >= 140 || ingredientItems.length + seasoningItems.length >= 6
    ? 'epic'
    : costScore >= 50 || ingredientItems.length + seasoningItems.length >= 4 ? 'rare' : 'common';
  return {
    id,
    name,
    rarity,
    staple: batch.staple.id,
    requiredIngredients: ingredientIds,
    requiredSeasonings: seasoningIds,
    baseReward: 12 + ingredientItems.length * 2 + seasoningItems.length * 2 + Math.floor(costScore / 30),
    plateColor: ingredientItems[0]?.color || batch.staple.color || '#e6c79c',
    description: `食材：${ingredientItems.map(item => item.name).join('、')}；调味：${seasoningItems.map(item => item.name).join('、')}`
  };
}

function showServedFood(recipe, reward, newlyDiscovered) {
  wokScene?.serve(recipe, batch);
  showToast(newlyDiscovered ? `${recipe.name} · 图鉴解锁` : recipe.name, 2000, true);
  els.progressLabel.textContent = `${recipe.name} · +${reward} 金币`;
}

function finishCook() {
  const matched = getBatchRecipe();
  const creative = makeCreativeRecipe();
  const recipe = creative || matched;
  if (!recipe) {
    showToast('这锅没有对应菜谱，请到后厨调整已启用的备菜。', 2200);
    resetCook();
    return;
  }
  const reward = recipe.baseReward;
  save.coins += reward;
  let newlyDiscovered = false;
  if (matched) {
    newlyDiscovered ||= !save.cookbook[matched.id];
    save.cookbook[matched.id] = { count: (save.cookbook[matched.id]?.count || 0) + 1 };
  }
  if (creative) {
    newlyDiscovered ||= !save.cookbook[creative.id];
    save.cookbook[creative.id] = { count: (save.cookbook[creative.id]?.count || 0) + 1, recipe: creative };
  }
  persist();
  updateCoinCount();
  gameState = 'SERVING';
  updateProgressLabel();
  showServedFood(recipe, reward, newlyDiscovered);
  resetTimer = setTimeout(resetCook, 2000);
}

function cookAction() {
  if (!save || isStowed || els.kitchen.hidden === false || gameState !== 'COOKING') return;
  api.claimInputOwner?.();
  if (gameState === 'COOKING') {
    if (!batch) {
      batch = prepareBatch();
      if (!batch) return;
      wokScene?.setBatch(batch);
    }
    progress = Math.min(100, progress + 7);
    stirCount += 1;
    updateProgressLabel();
    const side = stirCount % 2 ? 'left' : 'right';
    const batchOrder = [batch.staple, ...batch.ingredients, ...batch.seasonings];
    // 每样食材只下锅一次；之后的按键都是翻炒，两只爪子留在原位，铲子才能完整地划一遍
    const item = stirCount <= batchOrder.length ? batchOrder[stirCount - 1] : null;
    addIngredientDrop(item, side);
    wokScene?.setCookLevel(progress / 100);
    if (stirCount === batchOrder.length) showToast('食材都下锅了，接下来连按翻炒！', 1800);
    // 至少翻炒 MIN_STIRS 下才能进入颠锅出锅
    if (progress >= 100 && stirCount >= MIN_STIRS) {
      gameState = 'TOSSING';
      tosses = 0;
      lastShakeCursor = null;
      wokScene?.setSteam(true);
      updateProgressLabel();
      showToast('火候正好，点击或晃动鼠标颠锅 4 次！', 2200);
    } else if (progress >= 100) {
      showToast(`火候到了，再翻炒 ${MIN_STIRS - stirCount} 下才能颠锅`, 1800);
    }
    return;
  }

}

function completeToss() {
  if (gameState !== 'TOSSING') return false;
  tosses += 1;
  updateProgressLabel();
  catApi?.anger?.();
  if (tosses >= 4) finishCook();
  return true;
}

// Mouse clicks, mouse shakes and pan flicks are the only ways to advance the toss phase.
function tossAction(heavy = false) {
  if (!save || isStowed || els.kitchen.hidden === false || gameState !== 'TOSSING') return false;
  api.claimInputOwner?.();
  // The pan only flips while the left paw is on its handle; a refused toss does not count.
  if (wokScene?.toss(heavy ? 4 : 1) === false) return false;
  return completeToss();
}

function resetCook() {
  clearTimeout(resetTimer);
  resetTimer = null;
  gameState = 'COOKING';
  progress = 0;
  tosses = 0;
  stirCount = 0;
  batch = null;
  wokScene?.reset();
  updateProgressLabel();
}

function makeIcon(color) {
  const span = document.createElement('span');
  span.className = 'item-icon';
  span.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 7 12 12 3 7Z" fill="${color}" stroke="#1e1e22" stroke-width="1.4"/><path d="M3 7v8l9 6v-9Z" fill="#e8e4dc" stroke="#1e1e22" stroke-width="1.4"/><path d="m12 12 9-5v8l-9 6Z" fill="#d5cfc4" stroke="#1e1e22" stroke-width="1.4"/></svg>`;
  return span;
}

function makeItemCard(item, group) {
  const unlocked = save.unlocked[group].includes(item.id);
  const enabled = save.enabled[group].includes(item.id);
  const card = document.createElement('article');
  card.className = `item-card${enabled ? ' is-enabled' : ''}${unlocked ? '' : ' is-locked'}`;
  card.appendChild(makeIcon(item.color || '#ded5c5'));
  const copy = document.createElement('div');
  const name = document.createElement('div');
  name.className = 'item-name';
  name.textContent = item.name;
  const description = document.createElement('div');
  description.className = 'item-description';
  description.textContent = unlocked ? (enabled ? '已选入备菜盒' : '已拥有 · 当前未选') : `解锁后加入备菜盒 · ${item.unlockCost} 金币`;
  copy.append(name, description);
  card.appendChild(copy);
  const action = document.createElement('button');
  action.type = 'button';
  action.className = `item-action${unlocked ? ' is-check' : ''}`;
  action.dataset.action = 'item';
  action.dataset.group = group;
  action.dataset.id = item.id;
  if (unlocked) {
    action.setAttribute('aria-pressed', String(enabled));
    action.innerHTML = enabled ? '<span class="check-mark" aria-hidden="true"></span>' : '+';
    action.setAttribute('aria-label', `${enabled ? '取消选择' : '选择'}${item.name}`);
  } else {
    action.textContent = `${item.unlockCost}`;
    action.setAttribute('aria-label', `花费 ${item.unlockCost} 金币解锁${item.name}`);
    action.disabled = save.coins < item.unlockCost;
  }
  card.appendChild(action);
  return card;
}

function renderItems(group) {
  const grid = document.createElement('div');
  grid.className = 'item-grid';
  for (const item of recipes[group]) grid.appendChild(makeItemCard(item, group));
  els.drawerContent.replaceChildren(grid);
  els.drawerNote.textContent = group === 'staples'
    ? '至少保留一种主食；勾选内容会保存在本地。'
    : '勾选的项目会出现在桌宠两侧的备菜盒里。';
}

function applyTrialCoatPreview() {
  const coatId = activeTrial?.slot === 'coat' ? activeTrial.id : (save.equipped.coat || 'silvertabby');
  if (catApi) {
    if (catApi.switchCoatWithHandover) catApi.switchCoatWithHandover(coatId);
    else catApi.setOptions({ coat: coatId });
  }
}

function clearWokTrial({ restore = true } = {}) {
  if (!activeTrial) return;
  const prevSlot = activeTrial.slot;
  activeTrial = null;
  if (restore) {
    if (prevSlot === 'coat') applyTrialCoatPreview();
    updateCookVisuals();
    api?.syncSave?.(attachTransientTrial(save, null));
  }
}

function confirmWokTrialPurchase() {
  if (!activeTrial) return;
  const { group, slot, id, name } = activeTrial;
  const res = confirmWardrobeTrial({
    trial: activeTrial,
    coins: save.coins,
    unlockedList: save.unlocked[group]
  });
  if (!res.ok) {
    showToast('金币不够，再炒几锅攒一攒。');
    renderDrawer();
    return;
  }
  save.coins = res.coins;
  save.unlocked[group] = res.unlocked;
  save.equipped[slot] = id;
  activeTrial = null;
  persist();
  if (slot === 'coat') applyTrialCoatPreview();
  updateCookVisuals();
  renderDrawer();
  showToast(`已购买并穿戴${name}！`);
}

function renderWardrobe() {
  const frag = document.createDocumentFragment();
  if (activeTrial) {
    const banner = createTrialBannerElement({
      trial: activeTrial,
      coins: save.coins,
      onConfirm: confirmWokTrialPurchase,
      onCancel: () => {
        clearWokTrial({ restore: true });
        renderDrawer();
        showToast('已取消试穿，恢复原装扮。');
      }
    });
    if (banner) frag.appendChild(banner);
  }
  const grid = document.createElement('div');
  grid.className = 'wardrobe-grid';
  const keyMap = { coats: 'coat', hats: 'hat', necks: 'neck', woks: 'wok', spatulas: 'spatula' };
  const titles = { coats: '猫猫花色', hats: '头饰 / 头套', necks: '颈饰 / 衣服', woks: '炒锅', spatulas: '锅铲' };
  const eq = effectiveEquipped();
  for (const [group, choices] of Object.entries(wardrobe)) {
    const section = document.createElement('section');
    section.className = 'wardrobe-section';
    const heading = document.createElement('h2');
    heading.textContent = titles[group];
    const options = document.createElement('div');
    options.className = 'wardrobe-options';
    for (const choice of choices) {
      const unlocked = save.unlocked[group].includes(choice.id);
      const isTrial = activeTrial?.group === group && activeTrial?.id === choice.id;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'wardrobe-option';
      button.dataset.action = 'wardrobe';
      button.dataset.group = group;
      button.dataset.id = choice.id;
      button.textContent = unlocked ? choice.name : isTrial ? `${choice.name} · 试穿中` : `${choice.name} · 试穿 (${choice.cost})`;
      button.setAttribute('aria-pressed', String(eq[keyMap[group]] === choice.id));
      options.appendChild(button);
    }
    section.append(heading, options);
    grid.appendChild(section);
  }
  const sizeSection = document.createElement('section');
  sizeSection.className = 'wardrobe-section wardrobe-size';
  const sizeHeading = document.createElement('h2');
  sizeHeading.textContent = '小猫大小';
  const sizeRow = document.createElement('label');
  sizeRow.className = 'wardrobe-size-row';
  sizeRow.htmlFor = 'wok-cat-size';
  const sizeInput = document.createElement('input');
  sizeInput.id = 'wok-cat-size';
  sizeInput.type = 'range';
  sizeInput.min = '55';
  sizeInput.max = '145';
  sizeInput.step = '5';
  sizeInput.value = String(Math.round((save.catScale || 1) * 100));
  sizeInput.dataset.action = 'cat-scale';
  const sizeValue = document.createElement('output');
  sizeValue.id = 'wok-cat-size-value';
  sizeValue.textContent = sizeInput.value + '%';
  sizeRow.append(sizeInput, sizeValue);
  sizeSection.append(sizeHeading, sizeRow);
  grid.appendChild(sizeSection);
  frag.appendChild(grid);
  els.drawerContent.replaceChildren(frag);
  els.drawerNote.textContent = '未拥有装扮可先点击试穿预览，确认购买后才会扣金币；可拖动滑杆调整大小。';
}

function handleDrawerInput(event) {
  if (event.target?.dataset.action !== 'cat-scale') return;
  save.catScale = Math.max(0.55, Math.min(1.45, Number(event.target.value) / 100));
  const value = document.getElementById('wok-cat-size-value');
  if (value) value.textContent = Math.round(save.catScale * 100) + '%';
  applyCatScale();
  syncWindowViewport().catch(() => {});
  scheduleMask();
  persist();
}

function renderCookbook() {
  const grid = document.createElement('div');
  grid.className = 'recipe-grid';
  const appendRecipe = (recipe, creative = false) => {
    const entry = save.cookbook[recipe.id];
    const known = Boolean(entry);
    const card = document.createElement('article');
    card.className = `recipe-card${known ? ' is-known' : ''}${creative ? ' is-creative' : ''}`;
    const plate = document.createElement('span');
    plate.className = 'recipe-plate';
    if (recipe.plateColor) plate.style.backgroundColor = recipe.plateColor;
    const copy = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'recipe-name';
    name.textContent = known ? recipe.name : '尚未发现的菜谱';
    const meta = document.createElement('div');
    meta.className = 'recipe-meta';
    meta.textContent = creative
      ? `随机创作 · 出锅 ${entry.count} 次 · ${recipe.rarity}`
      : known ? `出锅 ${entry.count} 次 · ${recipe.rarity}` : `首次出锅可解锁 · ${recipe.rarity}`;
    copy.append(name, meta);
    const favorite = document.createElement('button');
    favorite.type = 'button';
    favorite.className = 'favorite-button';
    favorite.dataset.action = 'favorite';
    favorite.dataset.id = recipe.id;
    favorite.textContent = creative ? '创意菜' : save.favoriteRecipeId === recipe.id ? '偏爱中' : known ? '偏爱' : '未发现';
    favorite.disabled = creative || !known;
    favorite.setAttribute('aria-pressed', String(!creative && save.favoriteRecipeId === recipe.id));
    card.append(plate, copy, favorite);
    grid.appendChild(card);
  };
  for (const recipe of recipes.recipes) appendRecipe(recipe);
  const creativeRecipes = Object.values(save.cookbook).map(entry => entry?.recipe).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  if (creativeRecipes.length) {
    const heading = document.createElement('h2');
    heading.className = 'recipe-section-heading';
    heading.textContent = `随机创作 · ${creativeRecipes.length} 道`;
    grid.appendChild(heading);
    for (const recipe of creativeRecipes) appendRecipe(recipe, true);
  }
  els.drawerContent.replaceChildren(grid);
  const known = recipes.recipes.filter(recipe => save.cookbook[recipe.id]).length;
  els.drawerNote.textContent = `已发现 ${known}/${recipes.recipes.length} 道固定菜谱 · 收录 ${creativeRecipes.length} 道随机创作；重复组合会累计出锅次数。`;
}

function renderDrawer() {
  for (const button of els.drawerTabs) button.setAttribute('aria-selected', String(button.dataset.tab === currentTab));
  if (['staples', 'ingredients', 'seasonings'].includes(currentTab)) renderItems(currentTab);
  else if (currentTab === 'wardrobe') renderWardrobe();
  else renderCookbook();
  updateCoinCount();
  scheduleMask();
}

function setEnabled(group, id, enable) {
  const list = save.enabled[group];
  if (enable && !list.includes(id)) list.push(id);
  if (!enable) {
    if (list.length <= 1) { showToast('至少保留一项勾选内容。'); return false; }
    save.enabled[group] = list.filter(value => value !== id);
  }
  persist();
  redrawTrays();
  return true;
}

function handleDrawerAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const { action, group, id } = button.dataset;
  if (action === 'item') {
    const item = recipes[group].find(candidate => candidate.id === id);
    if (!item) return;
    if (!save.unlocked[group].includes(id)) {
      if (save.coins < item.unlockCost) return showToast('金币不够，再炒几锅攒一攒。');
      save.coins -= item.unlockCost;
      save.unlocked[group].push(id);
      save.enabled[group].push(id);
      showToast(`已解锁${item.name}，它会出现在备菜盒里。`);
    } else {
      const enabled = save.enabled[group].includes(id);
      if (!setEnabled(group, id, !enabled)) return;
    }
    persist();
    renderDrawer();
    redrawTrays();
    return;
  }
  if (action === 'wardrobe') {
    const item = wardrobe[group]?.find(candidate => candidate.id === id);
    const key = { coats: 'coat', hats: 'hat', necks: 'neck', woks: 'wok', spatulas: 'spatula' }[group];
    if (!item || !key) return;
    const owned = save.unlocked[group].includes(id);
    const sel = selectWardrobeItem({ item, group, slot: key, owned });
    if (sel.mode === 'equip') {
      if (activeTrial && activeTrial.slot === key) activeTrial = null;
      save.equipped[key] = id;
      persist();
      if (key === 'coat') applyTrialCoatPreview();
      updateCookVisuals();
      renderDrawer();
      showToast(`已穿戴${item.name}。`);
    } else if (sel.mode === 'trial') {
      const prevSlot = activeTrial?.slot;
      activeTrial = sel.trial;
      if (prevSlot === 'coat' || key === 'coat') applyTrialCoatPreview();
      updateCookVisuals();
      api?.syncSave?.(attachTransientTrial(save, activeTrial));
      renderDrawer();
      showToast(`正在试穿${item.name}（确认购买需 ${item.cost} 金币）。`);
    }
    return;
  }
  if (action === 'favorite') {
    save.favoriteRecipeId = save.favoriteRecipeId === id ? null : id;
    persist();
    renderDrawer();
  }
}

function applyWindowViewport(viewport) {
  const petControl = els.stage.querySelector('.pet-control');
  if (viewport === FULL_GAME_VIEWPORT) {
    els.stage.style.width = '';
    els.stage.style.height = '';
    els.stage.style.left = '';
    els.stage.style.top = '';
    els.stage.style.position = '';
    if (petControl) { petControl.style.top = ''; petControl.style.right = ''; }
    if (els.progressPill) els.progressPill.style.bottom = '';
  } else {
    els.stage.style.width = `${PET_WIDTH}px`;
    els.stage.style.height = `${PET_HEIGHT}px`;
    els.stage.style.left = `${-viewport.x}px`;
    els.stage.style.top = `${-viewport.y}px`;
    els.stage.style.position = 'absolute';
    const rightInset = Math.max(0, PET_WIDTH - (viewport.x + viewport.width));
    const bottomInset = Math.max(0, PET_HEIGHT - (viewport.y + viewport.height));
    if (petControl) {
      petControl.style.top = `${viewport.y + 8}px`;
      petControl.style.right = `${rightInset + 8}px`;
    }
    if (els.progressPill) {
      els.progressPill.style.bottom = `${bottomInset + 8}px`;
    }
  }
}

function activeViewportForWok() {
  if (edgePeekSide === 'left' || edgePeekSide === 'right') {
    return wokEdgePeekViewport(edgePeekSide, 1);
  }
  const scale = save?.catScale || 1;
  if (isStowed) return wokCatViewport(scale);
  return wokSceneViewport(scale);
}

function syncWindowViewport() {
  const viewport = activeViewportForWok();
  applyWindowViewport(viewport);
  if (!api?.setWindowViewport) return Promise.resolve();
  return Promise.resolve(api.setWindowViewport(viewport));
}

function toggleKitchen(force) {
  const open = typeof force === 'boolean' ? force : els.kitchen.hidden;
  if (open && isStowed) setStowed(false);
  if (!open && activeTrial) clearWokTrial({ restore: true });
  els.kitchen.hidden = !open;
  els.kitchenToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    renderDrawer();
    els.drawerContent.focus({ preventScroll: true });
  }
  syncWindowViewport().catch(() => {});
  scheduleMask();
}

function scheduleMask() {
  const revision = ++maskFrame;
  requestAnimationFrame(() => {
    if (revision !== maskFrame) return;
    const sc = save?.catScale || 1;
    const scaleZone = ([left, top, width, height]) => {
      const cx = 400, cy = 260;
      return [cx + (left - cx) * sc, cy + (top - cy) * sc, width * sc, height * sc];
    };
    const zones = isStowed
      ? [scaleZone([260, 25, 280, 370])]
      : [
        scaleZone([285, 90, 230, 260]),
        scaleZone([250, 280, 300, 145]),
        scaleZone([104, 260, 174, 172]),
        scaleZone([526, 254, 200, 180])
      ];
    if (!els.kitchen.hidden) {
      const kr = els.kitchen.getBoundingClientRect();
      const sr = els.stage.getBoundingClientRect();
      if (sr.width > 0 && sr.height > 0) {
        zones.push([
          (kr.left - sr.left) * WIDTH / sr.width,
          (kr.top - sr.top) * HEIGHT / sr.height,
          kr.width * WIDTH / sr.width,
          kr.height * HEIGHT / sr.height
        ]);
      } else {
        zones.push([5, 5, WIDTH - 10, HEIGHT - 10]);
      }
    }
    const mask = new Uint8Array(MASK_WIDTH * MASK_HEIGHT);
    for (let y = 0; y < MASK_HEIGHT; y++) {
      for (let x = 0; x < MASK_WIDTH; x++) {
        const px = (x + .5) * WIDTH / MASK_WIDTH;
        const py = (y + .5) * HEIGHT / MASK_HEIGHT;
        if (zones.some(([left, top, width, height]) => px >= left && px <= left + width && py >= top && py <= top + height)) {
          mask[y * MASK_WIDTH + x] = 1;
        }
      }
    }
    api.setHitMask(mask);
  });
}

function eventPoint(event) {
  const rect = els.stage.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * WIDTH / rect.width,
    y: (event.clientY - rect.top) * HEIGHT / rect.height
  };
}

function stageNdc(event) {
  const rect = els.stage.getBoundingClientRect();
  return { x: (event.clientX - rect.left) / rect.width * 2 - 1, y: 1 - (event.clientY - rect.top) / rect.height * 2 };
}

function dragScenePoint(event) {
  const w = window.innerWidth || PET_WIDTH;
  const h = window.innerHeight || PET_HEIGHT;
  return {
    x: Math.max(0, Math.min(w, event.clientX)),
    y: Math.max(0, Math.min(h, event.clientY))
  };
}
function requestWindowDrag(session) {
  const start = session?.tucked ? api?.dragStartFromEdgePeek : api?.dragStart;
  if (!session || session.nativeDragRequested || typeof start !== 'function') return;
  session.nativeDragRequested = true;
  session.nativeDragPromise = Promise.resolve(session.tucked ? start(session.edgeDelta || { x: 0, y: 0 }) : start(session.point))
    .then(started => {
      if (started === false) {
        console.warn('猫猫炒菜窗口拖动未启动');
        if (session.tucked) {
          edgePeekSide = session.tuckSide || null;
          catApi?.setEdgePeek?.(edgePeekSide);
          setStowed(Boolean(edgePeekSide), false);
          catApi?.setDragging?.(false);
          wokScene?.setDragging?.(false);
        }
      }
      return started;
    })
    .catch(error => {
      console.warn('猫猫炒菜窗口拖动启动失败', error);
      return false;
    });
}

function finishWindowDrag(session) {
  if (!session?.nativeDragRequested) return;
  const finish = () => api.dragEnd?.();
  if (session.nativeDragPromise) session.nativeDragPromise.then(finish);
  else finish();
}

function pointerScreenPoint(event) {
  return {
    x: Number.isFinite(event.screenX) ? event.screenX : event.clientX,
    y: Number.isFinite(event.screenY) ? event.screenY : event.clientY
  };
}

function beginCatDrag(event) {
  if (!dragStart || dragStart.moved) return;
  if (dragStart.tucked && event) {
    const point = pointerScreenPoint(event);
    const scale = window.devicePixelRatio || 1;
    dragStart.edgeDelta = { x: (point.x - dragStart.x) * scale, y: (point.y - dragStart.y) * scale };
  }
  dragStart.moved = true;
  document.body.classList.add('is-dragging-cat');
  catApi?.setDragging?.(true);
  wokScene?.setDragging?.(true);
  if (dragStart.tucked || edgePeekSide || isStowed) {
    const wasTucked = Boolean(dragStart.tucked || edgePeekSide);
    edgePeekSide = null;
    catApi?.setEdgePeek?.(null);
    setStowed(false, false);
    applyWindowViewport(wasTucked ? wokCatViewport(1) : activeViewportForWok());
  }
  requestWindowDrag(dragStart);
}
function pointerDown(event) {
  if (!els.kitchen.hidden || event.button !== 0 || event.target.closest('button, .kitchen-drawer')) return;
  const screenPoint = pointerScreenPoint(event);
  if (edgePeekSide) {
    dragStart = { ...screenPoint, point: dragScenePoint(event), moved: false, tucked: true, tuckSide: edgePeekSide, stowedBefore: isStowed, pointerId: event.pointerId };
    try { els.stage.setPointerCapture(event.pointerId); } catch {}
    requestWindowDrag(dragStart);
    return;
  }
  // Start native tracking on press so the transparent hit-mask cannot drop the drag;
  // stationary releases still trigger the same click or cooking action.
  const pointerType = event.pointerType || 'mouse';
  const touchLike = pointerType === 'touch' || pointerType === 'pen';
  const part = wokScene?.hitPart?.(event.clientX, event.clientY, els.catHost);
  const point = eventPoint(event);
  const sc = save?.catScale || 1;
  const inCatBody = Math.abs(point.x - 400) <= 130 * sc && point.y >= 260 - 210 * sc && point.y <= 260 + 95 * sc;
  if (part || inCatBody) {
    dragStart = { ...screenPoint, point: dragScenePoint(event), moved: false, tucked: false, stowedBefore: isStowed, part, pointerType, pointerId: event.pointerId };
    try { els.stage.setPointerCapture(event.pointerId); } catch {}
    requestWindowDrag(dragStart);
    return;
  }
  // A pan click/flick is a toss gesture only after the cooking stage is ready.
  if (wokScene?.hitWok?.(event.clientX, event.clientY, els.catHost)) {
    if (gameState !== 'TOSSING') {
      if (touchLike && gameState === 'COOKING') cookAction();
      return;
    }
    const ndc = stageNdc(event);
    wokDrag = { x: event.clientX, y: event.clientY, moved: false, pointerType };
    wokScene.wokDragStart?.(ndc.x, ndc.y);
    try { els.stage.setPointerCapture(event.pointerId); } catch {}
    return;
  }
  if (!isStowed && gameState === 'TOSSING') {
    tossAction(false);
  } else if (!isStowed && touchLike && gameState === 'COOKING') {
    cookAction();
  }
}

function setStowed(value, moveWindow = true) {
  const next = Boolean(value);
  const changed = next !== isStowed;
  isStowed = next;
  wokScene?.setStowed(isStowed);
  els.stage.classList.toggle('is-stowed', isStowed);
  els.stowToggle.setAttribute('aria-pressed', String(isStowed));
  els.stowToggle.textContent = isStowed ? '展开' : '收纳';
  els.stowToggle.setAttribute('aria-label', isStowed ? '展开炒菜工作台' : '收纳厨具，只显示小猫');
  scheduleMask();
  if (!moveWindow || !changed) return;
  if (isStowed) {
    applyWindowViewport(FULL_GAME_VIEWPORT);
    api.stowAtEdge?.();
  } else {
    edgePeekSide = null;
    catApi?.setEdgePeek?.(null);
    api.restoreFromEdge?.();
    syncWindowViewport().catch(() => {});
  }
}

function pointerMove(event) {
  if (wokDrag) {
    if (Math.hypot(event.clientX - wokDrag.x, event.clientY - wokDrag.y) > 4) wokDrag.moved = true;
    const ndc = stageNdc(event);
    wokScene?.wokDragMove?.(ndc.x, ndc.y);
    return;
  }
  if (!dragStart || dragStart.moved) return;
  const point = pointerScreenPoint(event);
  if (Math.hypot(point.x - dragStart.x, point.y - dragStart.y) > 5) beginCatDrag(event);
}

function pointerUp(event) {
  if (wokDrag) {
    const moved = wokDrag.moved;
    wokDrag = null;
    const tossed = wokScene?.wokDragEnd?.();
    if (gameState === 'TOSSING' && !isStowed) {
      if (tossed) completeToss();
      else tossAction(false);
    } else if (!moved && !isStowed && (event.pointerType === 'touch' || event.pointerType === 'pen')) {
      cookAction();
    }
    try { els.stage.releasePointerCapture(event.pointerId); } catch {}
    return;
  }
  if (!dragStart) return;
  const session = dragStart;
  const { moved, stowedBefore, tucked, part, pointerType } = session;
  if (event.type === 'pointercancel' && moved && session.nativeDragRequested) {
    return;
  }
  dragStart = null;
  finishWindowDrag(session);
  if (moved) {
    document.body.classList.remove('is-dragging-cat');
    catApi?.setDragging?.(false);
    wokScene?.setDragging?.(false);
    if (!edgePeekSide) syncWindowViewport().catch(() => {});
  } else if (tucked) {
    wokScene?.poke?.('head');
  } else if (part) {
    if (!stowedBefore) setStowed(false);
    if (gameState === 'TOSSING') tossAction(false);
    else if (pointerType === 'touch' || pointerType === 'pen') cookAction();
    else wokScene?.poke?.(part);
  } else {
    if (!stowedBefore) setStowed(false);
    if (gameState === 'TOSSING') tossAction(false);
    else if (pointerType === 'touch' || pointerType === 'pen') cookAction();
  }
  try { els.stage.releasePointerCapture(event.pointerId); } catch {}
}

let lastShakeCursor = null;
let shakeCooldownUntil = 0;

function trackCursor(point) {
  if (!catApi || !point || point.inside === false) return;
  const rect = els.stage.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = Math.max(-1.4, Math.min(1.4, point.x / PET_WIDTH * 2 - 1));
  const y = Math.max(-1.4, Math.min(1.4, 1 - point.y / PET_HEIGHT * 2));
  catApi.setPointerNdc(x, y);

  const now = performance.now();
  if (lastShakeCursor) {
    const dt = now - lastShakeCursor.t;
    const dx = point.x - lastShakeCursor.x;
    const dy = point.y - lastShakeCursor.y;
    const dist = Math.hypot(dx, dy);
    if (dt > 0 && dt < 220 && dist >= 36 && now > shakeCooldownUntil && gameState === 'TOSSING' && !isStowed && els.kitchen.hidden) {
      shakeCooldownUntil = now + 260;
      tossAction(false);
    }
  }
  lastShakeCursor = { x: point.x, y: point.y, t: now };
}

function keyboardAction(event) {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
  if (!els.kitchen.hidden) return;
  if (event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
  if (event.key === 'Escape') { toggleKitchen(false); return; }
  if (event.code === 'Space') event.preventDefault();
  cookAction();
}

function initModel(preferences) {
  try {
    if (typeof window.createCat !== 'function' || !window.THREE) throw new Error('本地 3D 猫模型未载入');
    catApi = window.createCat(els.catHost, {
      coat: save.equipped.coat === 'maotao' ? 'silvertabby' : (save.equipped.coat || 'silvertabby'),
      eyeColor: save.eyeColor || preferences?.eyeColor || 'auto',
      eyeHighlight: save.eyeHighlight || preferences?.eyeHighlight || 'sparkle',
      eyeStyle: save.eyeStyle || preferences?.eyeStyle || 'auto',
      accessory: 'chefhat',
      neckAccessory: save.equipped.neck || 'apron',
      keyboardStyle: 'cream',
      sleepMinutes: 0,
      focusMode: false
    });
    if (!catApi) throw new Error('WebGL 初始化失败');
    const handoverAudio = typeof Audio !== 'undefined' ? new Audio('../../assets/pet/audio/handover-laowu.mp3') : null;
    if (handoverAudio) handoverAudio.preload = 'auto';
    catApi.setOnHandoverStage?.(stage => {
      if (stage !== 'argue-in' || !handoverAudio) return;
      try {
        handoverAudio.pause();
        handoverAudio.currentTime = 0;
        handoverAudio.volume = 0.7;
        handoverAudio.play().catch(() => {});
      } catch {}
    });
    catApi.setOptions({
      showKeyboard: false,
      showMouse: false,
      showMug: false,
      followKeys: false,
      showKeyLabels: false,
      accessory: 'chefhat',
      neckAccessory: save.equipped.neck || 'apron',
      sleepMinutes: 0
    });
    applyCatScale();
  } catch (error) {
    console.error('猫猫炒菜的 3D 模型启动失败', error);
    els.catHost.querySelectorAll('canvas').forEach(canvas => canvas.remove());
    els.catFallback.hidden = false;
    showToast('3D 预览未能启动，毛桃会以静态形象继续炒菜。', 2800);
  }
  return catApi;
}

async function start() {
  const [preferences, data] = await Promise.all([api.getPreferences(), api.getRecipes()]);
  if (!data?.recipes?.length) throw new Error('菜谱数据没有载入');
  recipes = data;
  save = loadSave();
  initModel(preferences);
  edgePeekSide = preferences?.edgePeekSide === 'left' || preferences?.edgePeekSide === 'right'
    ? preferences.edgePeekSide
    : null;
  catApi?.setEdgePeek?.(edgePeekSide);
  if (catApi && typeof window.createDesktopWokScene === 'function') {
    await new Promise(resolve => requestAnimationFrame(resolve));
    try {
      wokScene = window.createDesktopWokScene(catApi);
    } catch (error) {
      console.error('猫猫炒菜的 3D 道具场景启动失败', error);
      showToast('3D 厨具载入失败，请重启炒菜版。', 2800);
    }
  }
  setStowed(Boolean(edgePeekSide), false);
  syncWindowViewport().catch(() => {});
  redrawTrays();
  updateCookVisuals();
  updateProgressLabel();
  updateCoinCount();
  scheduleMask();

  els.kitchenToggle.addEventListener('click', () => api.openMenu?.());
  els.kitchenClose.addEventListener('click', () => toggleKitchen(false));
  const drawerHeader = els.kitchen.querySelector('.drawer-header');
  let drawerOffset = { x: 0, y: 0 };
  let drawerDrag = null;
  drawerHeader?.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('button')) return;
    drawerDrag = { startX: event.clientX, startY: event.clientY, baseX: drawerOffset.x, baseY: drawerOffset.y };
    drawerHeader.classList.add('is-dragging');
    try { drawerHeader.setPointerCapture(event.pointerId); } catch {}
    event.preventDefault();
  });
  drawerHeader?.addEventListener('pointermove', event => {
    if (!drawerDrag) return;
    const sr = els.stage.getBoundingClientRect();
    const kr = els.kitchen.getBoundingClientRect();
    const maxX = Math.max(0, (sr.width - kr.width) / 2);
    const maxY = Math.max(0, sr.height - kr.height - 16);
    drawerOffset.x = Math.max(-maxX, Math.min(maxX, drawerDrag.baseX + event.clientX - drawerDrag.startX));
    drawerOffset.y = Math.max(0, Math.min(maxY, drawerDrag.baseY + event.clientY - drawerDrag.startY));
    els.kitchen.style.transform = `translate3d(${drawerOffset.x}px, ${drawerOffset.y}px, 0)`;
    scheduleMask();
  });
  const endDrawerDrag = event => {
    if (!drawerDrag) return;
    drawerDrag = null;
    drawerHeader?.classList.remove('is-dragging');
    try { drawerHeader?.releasePointerCapture(event.pointerId); } catch {}
    scheduleMask();
  };
  drawerHeader?.addEventListener('pointerup', endDrawerDrag);
  drawerHeader?.addEventListener('pointercancel', endDrawerDrag);
  els.stowToggle.addEventListener('click', () => setStowed(!isStowed));
  els.stage.addEventListener('pointerdown', () => api.claimInputOwner?.(), true);
  els.drawerTabs.forEach(button => button.addEventListener('click', () => {
    currentTab = button.dataset.tab;
    renderDrawer();
  }));
  els.drawerContent.addEventListener('click', handleDrawerAction);
  els.drawerContent.addEventListener('input', handleDrawerInput);
  els.stage.addEventListener('pointerdown', pointerDown);
  els.stage.addEventListener('pointermove', pointerMove);
  els.stage.addEventListener('pointerup', pointerUp);
  els.stage.addEventListener('pointercancel', pointerUp);
  els.stage.addEventListener('contextmenu', event => { event.preventDefault(); api.openMenu?.(); });
  window.addEventListener('keydown', keyboardAction);
  window.addEventListener('resize', scheduleMask, { passive: true });
  api.onCursor(trackCursor);
  api.onDragMove?.(delta => {
    if (delta && Number.isFinite(delta.dx)) catApi?.dragImpulse?.(delta.dx, delta.dy || 0);
  });
  api.onEdgePeek?.(side => {
    edgePeekSide = side === 'left' || side === 'right' ? side : null;
    catApi?.setEdgePeek?.(edgePeekSide);
    setStowed(Boolean(edgePeekSide), false);
    if (edgePeekSide) {
      document.body.classList.remove('is-dragging-cat');
      applyWindowViewport(activeViewportForWok());
    } else if (!dragStart) {
      syncWindowViewport().catch(() => {});
    } else {
      applyWindowViewport(wokCatViewport(1));
    }
  });
  api.onDragStarted?.(() => {
    if (dragStart && !dragStart.moved) beginCatDrag();
  });
  api.onDragEnded?.(payload => {
    const session = dragStart;
    if (payload?.moved && session) {
      session.moved = true;
      dragStart = null;
      try { els.stage.releasePointerCapture(session.pointerId); } catch {}
    }
    document.body.classList.remove('is-dragging-cat');
    catApi?.setDragging?.(false);
    wokScene?.setDragging?.(false);
    if (!edgePeekSide) syncWindowViewport().catch(() => {});
  });
  api.onInput(() => cookAction());
  api.onKitchenOpen(() => api.openMenu?.());
  api.onKitchenToggle(() => api.openMenu?.());
  api.onStowToggle?.(() => setStowed(!isStowed));
  api.onSaveSync?.(next => {
    if (!next || typeof next !== 'object') return;
    const prevCoat = activeTrial?.slot === 'coat' ? activeTrial.id : save.equipped.coat;
    activeTrial = extractTransientTrial(next);
    save = stripTransientTrial(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch {}
    const nextCoat = activeTrial?.slot === 'coat' ? activeTrial.id : save.equipped.coat;
    if (catApi && nextCoat !== prevCoat) {
      if (catApi.switchCoatWithHandover) catApi.switchCoatWithHandover(nextCoat);
      else catApi.setOptions({ coat: nextCoat });
    }
    redrawTrays();
    updateCookVisuals();
    applyCatScale();
    syncWindowViewport().catch(() => {});
    updateCoinCount();
    if (!els.kitchen.hidden) renderDrawer();
    scheduleMask();
  });
  window.addEventListener('beforeunload', () => {
    clearTimeout(toastTimer);
    clearTimeout(resetTimer);
    wokScene?.destroy();
    catApi?.destroy();
  }, { once: true });
}

start().catch(error => {
  console.error('猫猫炒菜启动失败', error);
  showToast('炒菜舞台载入失败，请检查本地安装文件。', 3500);
});

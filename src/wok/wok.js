import { FULL_GAME_VIEWPORT, GAME_WINDOW_HEIGHT, GAME_WINDOW_WIDTH, WOK_CAT_VIEWPORT } from '../game-window-viewport.mjs';

const api = window.maotao;
const WIDTH = 800;
const HEIGHT = 520;
const WINDOW_WIDTH = GAME_WINDOW_WIDTH;
const WINDOW_HEIGHT = GAME_WINDOW_HEIGHT;
const MASK_WIDTH = 80;
const MASK_HEIGHT = 52;
const STORAGE_KEY = 'maotao_wok_save_v1';

const wardrobe = {
  coats: [
    { id: 'silvertabby', name: '银虎斑（毛桃）', cost: 0 },
    { id: 'solidblack', name: '黑猫', cost: 20 },
    { id: 'orange', name: '橘猫', cost: 25 },
    { id: 'calico', name: '三花猫', cost: 35 }
  ],
  hats: [
    { id: 'none', name: '不戴', cost: 0 },
    { id: 'chef', name: '厨师帽', cost: 0 },
    { id: 'fish', name: '咸鱼头带', cost: 20 },
    { id: 'pumpkin', name: '南瓜头套', cost: 30 }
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
const defaultSave = {
  coins: 50,
  unlocked: {
    staples: ['rice', 'instant_noodle'],
    ingredients: ['egg', 'greens'],
    seasonings: ['scallion_garlic', 'dark_soy'],
    coats: ['silvertabby'],
    hats: ['none', 'chef'],
    woks: ['iron_wok'],
    spatulas: ['iron_spatula']
  },
  enabled: {
    staples: ['rice', 'instant_noodle'],
    ingredients: ['egg', 'greens'],
    seasonings: ['scallion_garlic', 'dark_soy']
  },
  equipped: { coat: 'silvertabby', hat: 'chef', wok: 'iron_wok', spatula: 'iron_spatula' },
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
  kitchenToggle: document.getElementById('kitchen-toggle'),
  stowToggle: document.getElementById('stow-toggle'),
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
let dragStart = null;
let isStowed = false;

function copy(value) { return JSON.parse(JSON.stringify(value)); }
function choose(list) { return list[Math.floor(Math.random() * list.length)]; }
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
    for (const [key, choices] of Object.entries(wardrobe)) {
      const equipped = raw.equipped?.[{ coats: 'coat', hats: 'hat', woks: 'wok', spatulas: 'spatula' }[key]];
      if (choices.some(item => item.id === equipped) && result.unlocked[key].includes(equipped)) {
        result.equipped[{ coats: 'coat', hats: 'hat', woks: 'wok', spatulas: 'spatula' }[key]] = equipped;
      }
    }
    if (recipes.recipes.some(recipe => recipe.id === raw.favoriteRecipeId)) result.favoriteRecipeId = raw.favoriteRecipeId;
    if (raw.cookbook && typeof raw.cookbook === 'object') {
      for (const recipe of recipes.recipes) {
        const count = raw.cookbook[recipe.id]?.count;
        if (Number.isSafeInteger(count) && count > 0) result.cookbook[recipe.id] = { count };
      }
    }
  }
  return result;
}
function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); }
  catch (error) { console.warn('猫猫炒菜存档写入失败', error); }
}
function showToast(message, duration = 1500) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, duration);
}
function updateCoinCount() {
  els.coinCount.textContent = String(save.coins);
  const known = Object.keys(save.cookbook).length;
  els.recipeCount.textContent = `${known}/${recipes.recipes.length}`;
}

function trayDisplayItems(group, max) {
  const items = recipes[group] || [];
  const unlocked = new Set(save.unlocked[group] || []);
  const enabled = new Set(save.enabled[group] || []);
  return [
    ...items.filter(item => enabled.has(item.id)),
    ...items.filter(item => unlocked.has(item.id) && !enabled.has(item.id)),
    ...items.filter(item => !unlocked.has(item.id))
  ].slice(0, max).map(item => ({ item, enabled: enabled.has(item.id) }));
}

function combinedTrayItems(max) {
  const items = [...recipes.staples, ...recipes.ingredients];
  const unlocked = new Set([...save.unlocked.staples, ...save.unlocked.ingredients]);
  const enabled = new Set([...save.enabled.staples, ...save.enabled.ingredients]);
  return [
    ...items.filter(item => enabled.has(item.id)),
    ...items.filter(item => unlocked.has(item.id) && !enabled.has(item.id)),
    ...items.filter(item => !unlocked.has(item.id))
  ].slice(0, max).map(item => ({ item, enabled: enabled.has(item.id) }));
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

function activeItems(group) {
  return (recipes[group] || []).filter(item => save.enabled[group]?.includes(item.id));
}

function isRecipeCraftable(recipe, enabledStaples, enabledIngredients, enabledSeasonings) {
  if (recipe.staple && !enabledStaples.has(recipe.staple)) return false;
  return recipe.requiredIngredients.every(id => enabledIngredients.has(id))
    && recipe.requiredSeasonings.every(id => enabledSeasonings.has(id));
}

function buildBatchForRecipe(recipe, staples, ingredients, seasonings) {
  const ingMap = new Map(ingredients.map(i => [i.id, i]));
  const seasMap = new Map(seasonings.map(s => [s.id, s]));
  const pickedIng = recipe.requiredIngredients.map(id => ingMap.get(id)).filter(Boolean);
  const pickedSeas = recipe.requiredSeasonings.map(id => seasMap.get(id)).filter(Boolean);
  // Optionally add 1 extra garnish so each pot still feels lively
  const extraIng = ingredients.filter(i => !recipe.requiredIngredients.includes(i.id));
  if (extraIng.length && Math.random() < 0.45) pickedIng.push(choose(extraIng));
  const extraSeas = seasonings.filter(s => !recipe.requiredSeasonings.includes(s.id));
  if (extraSeas.length && Math.random() < 0.35) pickedSeas.push(choose(extraSeas));
  return {
    staple: (recipe.staple && staples.find(s => s.id === recipe.staple)) || choose(staples),
    ingredients: pickedIng,
    seasonings: pickedSeas,
    guidedRecipeId: recipe.id
  };
}

function prepareBatch() {
  const staples = activeItems('staples');
  const ingredients = activeItems('ingredients');
  const seasonings = activeItems('seasonings');
  if (!staples.length || !ingredients.length || !seasonings.length) {
    showToast('先到后厨各勾选至少一项主食、食材和调味。');
    return null;
  }

  const enabledStaples = new Set(staples.map(s => s.id));
  const enabledIngredients = new Set(ingredients.map(i => i.id));
  const enabledSeasonings = new Set(seasonings.map(s => s.id));
  const craftable = (recipes?.recipes || []).filter(r =>
    isRecipeCraftable(r, enabledStaples, enabledIngredients, enabledSeasonings)
  );

  if (craftable.length) {
    const favorite = craftable.find(r => r.id === save.favoriteRecipeId);
    if (favorite && Math.random() < 0.65) {
      return buildBatchForRecipe(favorite, staples, ingredients, seasonings);
    }
    if (Math.random() < 0.78) {
      const weightByRarity = { common: 3, rare: 2, epic: 1 };
      const pool = [];
      for (const r of craftable) {
        const isNew = !save.cookbook?.[r.id];
        const w = (weightByRarity[r.rarity] || 2) + (isNew ? 2 : 0);
        for (let i = 0; i < w; i += 1) pool.push(r);
      }
      return buildBatchForRecipe(choose(pool), staples, ingredients, seasonings);
    }
  }

  return {
    staple: choose(staples),
    ingredients: sample(ingredients, Math.min(ingredients.length, 2 + Math.floor(Math.random() * 2))),
    seasonings: sample(seasonings, Math.min(seasonings.length, 1 + Math.floor(Math.random() * 2))),
    guidedRecipeId: null
  };
}

function addIngredientDrop(side) {
  if (!batch) return null;
  const item = choose([...batch.ingredients, ...batch.seasonings]);
  return wokScene?.stir(item, side) || null;
}

function updateProgressLabel() {
  els.progressFill.style.width = `${progress}%`;
  els.progressPill.classList.toggle('is-tossing', gameState === 'TOSSING');
  if (gameState === 'COOKING') els.progressLabel.textContent = progress === 0 ? '按键或点锅开火 · 0/100' : `翻炒进度 · ${progress}/100`;
  else if (gameState === 'TOSSING') els.progressLabel.textContent = `火候正好 · 再颠锅 ${Math.max(0, 4 - tosses)} 次`;
  else els.progressLabel.textContent = '出锅啦 · 下一锅马上开始';
}

function updateCookVisuals() {
  if (!wokScene) return;
  wokScene.setWok(save.equipped.wok);
  wokScene.setSpatula(save.equipped.spatula);
  setHat(save.equipped.hat);
}

function getBatchRecipe() {
  if (batch.guidedRecipeId) {
    const guided = recipes.recipes.find(recipe => recipe.id === batch.guidedRecipeId);
    if (guided) return guided;
  }
  const favorite = recipes.recipes.find(recipe => recipe.id === save.favoriteRecipeId);
  const batchIngredients = new Set(batch.ingredients.map(item => item.id));
  const batchSeasonings = new Set(batch.seasonings.map(item => item.id));
  if (favorite && favorite.requiredIngredients.every(id => batchIngredients.has(id))
      && favorite.requiredSeasonings.every(id => batchSeasonings.has(id))
      && (!favorite.staple || batch.staple.id === favorite.staple)) return favorite;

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

function showServedFood(recipe, reward) {
  wokScene?.serve(recipe, batch.ingredients);
  showToast(`${recipe.name} · 金币 +${reward}`, 1450);
  els.progressLabel.textContent = `${recipe.name} · +${reward} 金币`;
}

function finishCook() {
  const matched = getBatchRecipe();
  const recipe = matched || {
    id: null,
    name: `家常炒${batch.staple.name}`,
    baseReward: 10,
    description: '毛桃用手边的食材炒出了一锅热乎饭。'
  };
  const reward = matched ? recipe.baseReward : 10;
  save.coins += reward;
  if (matched) {
    save.cookbook[recipe.id] = { count: (save.cookbook[recipe.id]?.count || 0) + 1 };
  }
  persist();
  updateCoinCount();
  gameState = 'SERVING';
  updateProgressLabel();
  showServedFood(recipe, reward);
  resetTimer = setTimeout(resetCook, 1500);
}

function cookAction() {
  if (!save || els.kitchen.hidden === false) return;
  if (gameState === 'COOKING') {
    if (!batch) {
      batch = prepareBatch();
      if (!batch) return;
      wokScene?.addPanFood(batch.staple);
    }
    progress = Math.min(100, progress + 7);
    stirCount += 1;
    updateProgressLabel();
    const side = stirCount % 2 ? 'left' : 'right';
    const reachTarget = addIngredientDrop(side);
    if (reachTarget) catApi?.reachForWok?.(side, reachTarget, 760);
    catApi?.petHappy?.(530);
    if (progress >= 100) {
      gameState = 'TOSSING';
      tosses = 0;
      wokScene?.setSteam(true);
      updateProgressLabel();
      showToast('火候正好，连按 4 次颠锅出锅！', 2200);
    }
    return;
  }

  if (gameState === 'TOSSING') {
    tosses += 1;
    updateProgressLabel();
    catApi?.petHappy?.(620);
    wokScene?.toss(tosses);
    if (tosses >= 4) finishCook();
  }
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

function renderWardrobe() {
  const grid = document.createElement('div');
  grid.className = 'wardrobe-grid';
  const keyMap = { coats: 'coat', hats: 'hat', woks: 'wok', spatulas: 'spatula' };
  const titles = { coats: '猫猫花色', hats: '头套', woks: '炒锅', spatulas: '锅铲' };
  for (const [group, choices] of Object.entries(wardrobe)) {
    const section = document.createElement('section');
    section.className = 'wardrobe-section';
    const heading = document.createElement('h2');
    heading.textContent = titles[group];
    const options = document.createElement('div');
    options.className = 'wardrobe-options';
    for (const choice of choices) {
      const unlocked = save.unlocked[group].includes(choice.id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'wardrobe-option';
      button.dataset.action = 'wardrobe';
      button.dataset.group = group;
      button.dataset.id = choice.id;
      button.textContent = unlocked ? choice.name : `${choice.name} · ${choice.cost}`;
      button.setAttribute('aria-pressed', String(save.equipped[keyMap[group]] === choice.id));
      button.disabled = !unlocked && save.coins < choice.cost;
      options.appendChild(button);
    }
    section.append(heading, options);
    grid.appendChild(section);
  }
  els.drawerContent.replaceChildren(grid);
  els.drawerNote.textContent = '新花色、头套和厨具可用金币解锁，点击已拥有的装扮即可穿戴。';
}

function renderCookbook() {
  const grid = document.createElement('div');
  grid.className = 'recipe-grid';
  for (const recipe of recipes.recipes) {
    const known = Boolean(save.cookbook[recipe.id]);
    const card = document.createElement('article');
    card.className = `recipe-card${known ? ' is-known' : ''}`;
    const plate = document.createElement('span');
    plate.className = 'recipe-plate';
    const copy = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'recipe-name';
    name.textContent = known ? recipe.name : '尚未发现的菜谱';
    const meta = document.createElement('div');
    meta.className = 'recipe-meta';
    meta.textContent = known ? `出锅 ${save.cookbook[recipe.id].count} 次 · ${recipe.rarity}` : `首次出锅可解锁 · ${recipe.rarity}`;
    copy.append(name, meta);
    const favorite = document.createElement('button');
    favorite.type = 'button';
    favorite.className = 'favorite-button';
    favorite.dataset.action = 'favorite';
    favorite.dataset.id = recipe.id;
    favorite.textContent = save.favoriteRecipeId === recipe.id ? '偏爱中' : known ? '偏爱' : '未发现';
    favorite.disabled = !known;
    favorite.setAttribute('aria-pressed', String(save.favoriteRecipeId === recipe.id));
    card.append(plate, copy, favorite);
    grid.appendChild(card);
  }
  els.drawerContent.replaceChildren(grid);
  const known = Object.keys(save.cookbook).length;
  els.drawerNote.textContent = `已发现 ${known}/${recipes.recipes.length} 道菜；偏爱的菜谱在满足条件时更容易出锅。`;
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
    const key = { coats: 'coat', hats: 'hat', woks: 'wok', spatulas: 'spatula' }[group];
    if (!item || !key) return;
    if (!save.unlocked[group].includes(id)) {
      if (save.coins < item.cost) return showToast('金币不够，再炒几锅攒一攒。');
      save.coins -= item.cost;
      save.unlocked[group].push(id);
    }
    save.equipped[key] = id;
    persist();
    if (key === 'coat' && catApi) {
      if (catApi.switchCoatWithHandover) catApi.switchCoatWithHandover(id);
      else catApi.setOptions({ coat: id });
    }
    updateCookVisuals();
    renderDrawer();
    showToast(`已穿戴${item.name}。`);
    return;
  }
  if (action === 'favorite') {
    save.favoriteRecipeId = save.favoriteRecipeId === id ? null : id;
    persist();
    renderDrawer();
  }
}

function toggleKitchen(force) {
  const open = typeof force === 'boolean' ? force : els.kitchen.hidden;
  if (open && isStowed) setStowed(false);
  els.kitchen.hidden = !open;
  els.kitchenToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    renderDrawer();
    els.drawerContent.focus({ preventScroll: true });
  }
  scheduleMask();
}

function applyWindowViewport(viewport) {
  if (viewport === FULL_GAME_VIEWPORT) {
    els.stage.style.width = '';
    els.stage.style.height = '';
    els.stage.style.left = '';
    els.stage.style.top = '';
    els.stage.style.position = '';
  } else {
    els.stage.style.width = `${WINDOW_WIDTH}px`;
    els.stage.style.height = `${WINDOW_HEIGHT}px`;
    els.stage.style.left = `${-viewport.x}px`;
    els.stage.style.top = `${-viewport.y}px`;
    els.stage.style.position = 'absolute';
  }
}

function setStowed(value) {
  isStowed = Boolean(value);
  if (isStowed && !els.kitchen.hidden) toggleKitchen(false);
  wokScene?.setStowed?.(isStowed);
  document.body.classList.toggle('is-stowed', isStowed);
  els.stowToggle?.setAttribute('aria-pressed', String(isStowed));
  if (els.stowToggle) els.stowToggle.textContent = isStowed ? '展开' : '收纳';
  const viewport = isStowed ? WOK_CAT_VIEWPORT : FULL_GAME_VIEWPORT;
  api.setWindowViewport(viewport).then(() => applyWindowViewport(viewport)).catch(error => {
    console.warn('调整炒菜小猫透明窗口失败', error);
    isStowed = false;
    wokScene?.setStowed?.(false);
    document.body.classList.remove('is-stowed');
    els.stowToggle?.setAttribute('aria-pressed', 'false');
    if (els.stowToggle) els.stowToggle.textContent = '收纳';
    applyWindowViewport(FULL_GAME_VIEWPORT);
    scheduleMask();
  });
  scheduleMask();
}

function scheduleMask() {
  const revision = ++maskFrame;
  requestAnimationFrame(() => {
    if (revision !== maskFrame) return;
    const zones = isStowed ? [[285, 90, 230, 260]] : [
      [285, 90, 230, 260],
      [250, 280, 300, 145],
      [104, 260, 174, 172],
      [526, 254, 200, 180],
      [676, 0, 124, 65],
      [270, 428, 260, 54]
    ];
    if (!els.kitchen.hidden) zones.push([5, 5, WIDTH - 10, HEIGHT - 10]);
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

function pointerDown(event) {
  if (!els.kitchen.hidden || event.button !== 0 || event.target.closest('button, .kitchen-drawer')) return;
  const point = eventPoint(event);
  if (point.x >= 290 && point.x <= 510 && point.y >= 90 && point.y <= 330) {
    dragStart = { x: event.clientX, y: event.clientY, point, moved: false };
    api.dragStart({ x: event.clientX, y: event.clientY });
    try { els.stage.setPointerCapture(event.pointerId); } catch {}
  } else if (!isStowed) {
    cookAction();
  }
}

function pointerMove(event) {
  if (!dragStart) return;
  if (Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > 5) dragStart.moved = true;
}

function pointerUp(event) {
  if (!dragStart) return;
  const moved = dragStart.moved;
  dragStart = null;
  api.dragEnd();
  if (!moved && !isStowed) cookAction();
  try { els.stage.releasePointerCapture(event.pointerId); } catch {}
}

function trackCursor(point) {
  if (!catApi || !point || point.inside === false) return;
  const rect = els.stage.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = Math.max(-1.4, Math.min(1.4, point.x / WIDTH * 2 - 1));
  const y = Math.max(-1.4, Math.min(1.4, 1 - point.y / HEIGHT * 2));
  catApi.setPointerNdc(x, y);
}

function keyboardAction(event) {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
  if (!els.kitchen.hidden) return;
  if (event.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
  if (event.key === 'Escape') { toggleKitchen(false); return; }
  cookAction();
}

function initModel(preferences) {
  try {
    if (typeof window.createCat !== 'function' || !window.THREE) throw new Error('本地 3D 猫模型未载入');
    catApi = window.createCat(els.catHost, {
      coat: save.equipped.coat === 'maotao' ? 'silvertabby' : (save.equipped.coat || 'silvertabby'),
      eyeColor: preferences?.eyeColor || 'auto',
      accessory: 'chefhat',
      neckAccessory: 'apron',
      keyboardStyle: 'cream',
      sleepMinutes: 0,
      focusMode: false
    });
    if (!catApi) throw new Error('WebGL 初始化失败');
    catApi.setOptions({
      showKeyboard: false,
      showMouse: false,
      showMug: false,
      followKeys: false,
      showKeyLabels: false,
      accessory: 'chefhat',
      neckAccessory: 'apron',
      sleepMinutes: 0
    });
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
  if (catApi && typeof window.createDesktopWokScene === 'function') {
    await new Promise(resolve => requestAnimationFrame(resolve));
    try {
      wokScene = window.createDesktopWokScene(catApi);
    } catch (error) {
      console.error('猫猫炒菜的 3D 道具场景启动失败', error);
      showToast('3D 厨具载入失败，请重启炒菜版。', 2800);
    }
  }
  redrawTrays();
  updateCookVisuals();
  updateProgressLabel();
  updateCoinCount();
  scheduleMask();

  els.kitchenToggle.addEventListener('click', () => toggleKitchen());
  els.stowToggle.addEventListener('click', () => setStowed(!isStowed));
  els.kitchenClose.addEventListener('click', () => toggleKitchen(false));
  els.drawerTabs.forEach(button => button.addEventListener('click', () => {
    currentTab = button.dataset.tab;
    renderDrawer();
  }));
  els.drawerContent.addEventListener('click', handleDrawerAction);
  els.stage.addEventListener('pointerdown', pointerDown);
  els.stage.addEventListener('pointermove', pointerMove);
  els.stage.addEventListener('pointerup', pointerUp);
  els.stage.addEventListener('pointercancel', pointerUp);
  els.stage.addEventListener('contextmenu', event => { event.preventDefault(); api.openMenu(); });
  window.addEventListener('keydown', keyboardAction);
  window.addEventListener('resize', scheduleMask, { passive: true });
  api.onCursor(trackCursor);
  api.onInput(() => cookAction());
  api.onKitchenOpen(() => toggleKitchen(true));
  api.onKitchenToggle(() => toggleKitchen());
  api.onStowToggle?.(() => setStowed(!isStowed));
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

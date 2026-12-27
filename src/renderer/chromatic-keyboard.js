import { REWARD_SPECIES_IDS } from './fishing-catalog.js';

import {resourceKey,scopeKey} from './resource-key.js';
export const FISHING_KEY = resourceKey('maotao.fishing.v2');
export const NEON_UNLOCK_KEY = resourceKey('maotao.chromaticKeyboardUnlocked');

function readDex() {
  const found = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(resourceKey('maotao.fishing.v2')));
    if (Array.isArray(saved?.discovered)) for (const key of saved.discovered) found.add(key);
    // Older saves can contain fish that have not yet been copied into discovered.
    if (Array.isArray(saved?.inventory)) {
      for (const fish of saved.inventory) {
        if (fish?.variant === 'chromatic') found.add(fish.speciesId + ':chromatic');
      }
    }
  } catch { /* Keep an existing entitlement even if the fishing save is damaged. */ }
  return found;
}

export function keyboardReward(discovered = readDex()) {
  let count = 0;
  for (const id of REWARD_SPECIES_IDS) if (discovered.has(id + ':chromatic')) count++;
  let owned = false;
  try { owned = localStorage.getItem(resourceKey('maotao.chromaticKeyboardUnlocked')) === '1'; } catch {}
  const total = REWARD_SPECIES_IDS.length;
  return {count, total, remaining: total - count, complete: count === total, owned};
}

export function hasKeyboardReward(state) {
  return Boolean(state?.prefs?.keyboardNeon || state?.wardrobe?.unlocked?.includes('desk:neon'));
}

// Re-read the local dex just before confirming. Imported outfits may equip
// an existing reward, but only the market can redeem a completed collection.
export async function equipReward(api, state, allowClaim) {
  const reward = keyboardReward();
  let claim = null;
  if (!hasKeyboardReward(state)) {
    if (reward.owned) claim = {legacyClaimed:true};
    else if (allowClaim && reward.complete) claim = {chromaticCount:reward.count};
    else throw Error('尚未领取万象幻彩');
  }
  await api.menuCommand({type:'wardrobeSelect', key:'desk:neon', value:claim});
  const next = await api.getMenuState();
  if (!next?.prefs?.keyboardNeon || !next.wardrobe?.unlocked?.includes('desk:neon')) {
    throw Error('未能装备万象幻彩');
  }
  try { localStorage.setItem(resourceKey('maotao.chromaticKeyboardUnlocked'), '1'); } catch { /* Saved in the native wardrobe. */ }
}

export function watchKeyboardReward(refresh) {
  window.addEventListener('storage', event => {
    if (event.key === scopeKey || event.key === resourceKey('maotao.fishing.v2') || event.key === resourceKey('maotao.chromaticKeyboardUnlocked') || event.key === null) refresh();
  });
}

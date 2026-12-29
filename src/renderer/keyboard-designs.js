import { STUDIO_KEYBOARDS } from './wardrobe-catalog.js';
import { COATS } from './desk-ui.js';
import { equipReward } from './chromatic-keyboard.js';

const D = window.MaoDesign;
const coats = COATS.map(coat => coat.id);

// The market, turntable and thumbnail generator all use the editor's designs.
export function studioDesign(id, prefs) {
  const item = STUDIO_KEYBOARDS.find(board => board.id === id);
  if (!item) return null;
  return {
    ...D.theme(item.theme), strength: D.defaults().strength, boardOnly: true,
    layout: prefs.numpad ? '104' : '65', leftMouse: !!prefs.leftMouse,
    mugStyle: prefs.mugStyle || 'auto', mugColor: prefs.mugColor || 'auto'
  };
}

function equipStudioDesign(id, prefs) {
  const source = studioDesign(id, prefs);
  const previous = JSON.parse(localStorage.getItem(D.key));
  const next = D.withKeyboard(previous, source, coats);
  localStorage.setItem(D.key, JSON.stringify(D.encode(next)));
}

// Use the same path for the market, console and outfit import. Workshop
// designs live alongside the user's pet, while native styles use the wallet.
export async function equipKeyboard(item, state, api, setPref, allowClaim = false) {
  const prefs = state.prefs;
  if (item.theme != null) {
    if (prefs.keyboardNeon) await setPref('keyboardNeon', false);
    equipStudioDesign(item.id, prefs);
  } else {
    if (item.achievement === 'chromatic' && api) {
      await equipReward(api, state, allowClaim);
    } else if (api) {
      await api.menuCommand({type:'wardrobeSelect', value:'desk:'+item.id});
      const current = (await api.getMenuState())?.prefs;
      if (!current || current.keyboardNeon || current.keyboardStyle !== item.id) {
        throw Error('未能装备键盘');
      }
    } else if (item.achievement) {
      await setPref('keyboardNeon', true);
    } else {
      await setPref('keyboardStyle', item.id);
      if (prefs.keyboardNeon) await setPref('keyboardNeon', false);
    }
    D.useNativeBoard();
  }
  if (prefs.keyboard === false) await setPref('keyboard', true);
  if (prefs.gamepadMode === 'gamepad') await setPref('gamepadMode', 'keyboard');
}

// Match the whole preset, not just its starting palette. A recolored key,
// sticker or custom lighting should keep the user's DIY label.
export function studioId(design) {
  if (!design || design.nativeBoard) return null;
  const item = STUDIO_KEYBOARDS[design.theme];
  if (!item || design.strength !== D.defaults().strength) return null;
  const original = D.theme(item.theme);
  for (const [key,value] of Object.entries(original)) {
    if (key === 'keys' || key === 'icons') {
      if (Object.keys(design[key] || {}).length) return null;
    } else if (design[key] !== value) return null;
  }
  return item.id;
}

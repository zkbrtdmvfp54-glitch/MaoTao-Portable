import { CATALOG, canUseMug } from './wardrobe-catalog.js';
import { createTurntable } from './desk-preview.js';
import { equipKeyboard, studioId } from './keyboard-designs.js';
import { hasKeyboardReward, keyboardReward, watchKeyboardReward } from './chromatic-keyboard.js';

const $ = id => document.getElementById(id);
const palette = ['#82b9e2','#6cc7cd','#9ecb9e','#f4bd69','#c38c6d','#fa9bb2','#a99bd9','#565780'];
const themes = CATALOG.desk;
const D = window.MaoDesign;
const mugs = window.MaoMugs;

export function bindDesk({api, getState, setPref}) {
  const panel = document.querySelector('[data-panel="keyboard"]');
  const preview = createTurntable($('kb-desk-preview'));
  const menu = $('kb-mug-style'), picker = $('kb-mug-color'), grid = $('kb-theme-grid');
  const status = $('kb-status');
  const prefs = () => getState()?.prefs || {};
  let applied = null, presetId = null, colorDraft = null, colorFrame = 0;
  let reward = keyboardReward(), equipping = false;
  const neon = themes.find(item=>item.achievement==='chromatic');
  const allowed = item => {
    if (item.achievement) return reward.owned || hasKeyboardReward(getState());
    if (!api || item.id === prefs().keyboardStyle) return true;
    return (!item.price && !item.limitedUntil) || getState()?.wardrobe?.unlocked?.includes('desk:'+item.id);
  };

  const ornaments=$('kb-figures');
  for (const [id,mug] of Object.entries(mugs)) {
    menu.add(new Option(mug.name,id));
    if(!mug.figure) continue;
    const button=document.createElement('button');
    button.type='button';button.dataset.figure=id;
    button.title=mug.name;button.setAttribute('aria-label',mug.name);
    const picture=new Image(90,54);
    picture.alt='';picture.src='wardrobe-assets/mug-'+id+'.webp';
    button.appendChild(picture);
    ornaments.appendChild(button);
  }
  for (const color of palette) {
    const swatch = document.createElement('button');
    swatch.type='button';swatch.dataset.mugColor=color;
    swatch.style.backgroundColor=color;
    swatch.setAttribute('aria-label','杯身 '+color);
    $('kb-mug-swatches').append(swatch);
  }
  for (const item of themes) {
    const btn=document.createElement('button');
    btn.type='button';btn.className='kb-theme-card';btn.dataset.kbStyle=item.id;
    btn.innerHTML='<img width="146" height="86" alt=""><strong></strong><small></small>';
    btn.querySelector('strong').textContent=item.name;
    grid.append(btn);
  }

  function render() {
    if (!getState()) return;
    const p=prefs(), style=applied?presetId||'diy':p.keyboardNeon?'neon':p.keyboardStyle||'cream';
    $('chk-neon').checked=style==='neon';
    const requirements=allowed(neon)?'已拥有 · 可切换 4 种 RGB 灯效'
      : reward.complete?'图鉴已集齐 · 0 小鱼干领取':'炫彩鱼 '+reward.count+'/'+reward.total+' · 还差 '+reward.remaining+' 种，集齐后免费领取';
    if ($('kb-neon-hint').textContent!==requirements) {
      if (status.textContent && status.textContent===$('kb-neon-hint').textContent) status.textContent=requirements;
      $('kb-neon-hint').textContent=requirements;
    }
    if (!panel.classList.contains('active')) { preview.close(); return; }
    const mug=mugs[p.mugStyle]||mugs.auto;
    const color=colorDraft||p.mugColor||'auto';
    menu.value=p.mugStyle||'auto';
    $('kb-cup-colors').hidden=!!mug.figure;
    for(const [i,item] of CATALOG.mug.entries()){
      const locked=!!api && !canUseMug(getState(),item.id);
      const text=locked?item.name+' · '+item.price+' 小鱼干':item.name;
      if(menu.options[i].text!==text)menu.options[i].text=text;
      const b=ornaments.querySelector('[data-figure="'+item.id+'"]');
      if(!b)continue;
      b.title=text;b.setAttribute('aria-label',text);
      b.dataset.locked=String(locked);
      b.setAttribute('aria-pressed',String(p.showMug!==false && item.id===p.mugStyle));
    }
    picker.value=color==='auto'?mug.color:color;
    picker.parentElement.style.setProperty('--cup',picker.value);
    for (const b of panel.querySelectorAll('[data-mug-color]')) b.setAttribute('aria-pressed',String(b.dataset.mugColor===color));
    for (const [key,value] of Object.entries({layout2:p.numpad?'104':'65',hand2:String(!!p.leftMouse),mat2:p.keyboardMaterial||'matte'})) {
      for(const b of panel.querySelectorAll('[data-'+key+']')){
        const active=b.dataset[key]===value;
        b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
      }
    }
    for (const [i,b] of Array.from(grid.children).entries()) {
      const item=themes[i], active=style===item.id;
      b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
      const path='wardrobe-assets/desk-'+item.id+(p.numpad?'-104':'')+'.webp';
      if (b.firstChild.getAttribute('src')!==path)b.firstChild.src=path;
      const hint = item.achievement ? allowed(item)?'已拥有':reward.complete?'免费领取':'炫彩鱼 '+reward.count+'/'+reward.total
        : item.theme!=null?'免费':allowed(item)?'':item.limitedUntil?'领取':item.price+' 小鱼干';
      if(b.lastChild.textContent!==hint)b.lastChild.textContent=hint;
      if(item.achievement)b.title=requirements;
    }
    $('desk-publish').hidden=!applied;
    $('kb-setup-name').textContent=themes.find(t=>t.id===style)?.name||'我的 DIY';
    preview.open('setup','setup',colorDraft?{...p,mugColor:colorDraft,showMug:true}:p,applied);
  }
  function readApplied() {
    applied=null; presetId=null;
    try {
      const saved = JSON.parse(localStorage.getItem(D.key));
      if (saved?.data && !saved.data.nativeBoard) {
        const clean=D.decode(saved,[]);
        // Avoid retaining or comparing the pet's hand-painted images on every keystroke.
        applied=Object.fromEntries(D.keyboardFields.map(k=>[k,clean[k]]));
        presetId=studioId(applied);
      }
    } catch {}
    render();
  }
  async function selectTheme(item) {
    if (equipping) return false;
    if (!allowed(item)) {
      if (item.achievement) status.textContent=$('kb-neon-hint').textContent;
      api?.openWardrobe?.('desk:'+item.id);
      return false;
    }
    equipping=true;
    try {
      await equipKeyboard(item,getState(),api,setPref);
      status.textContent='已装备「'+item.name+'」';
      readApplied();
      return true;
    } catch {
      status.textContent='未能装备，请重试';
      return false;
    } finally { equipping=false; }
  }
  $('kb-market').hidden=!api?.openWardrobe;
  $('kb-market').onclick=()=>api.openWardrobe('desk');
  $('chk-neon').addEventListener('change', async e=>{
    if (!e.target.checked) return setPref('keyboardNeon',false);
    e.target.checked=false;
    await selectTheme(neon);
  });
  document.querySelectorAll('#seg-rgb-mode button').forEach(b=>b.addEventListener('click',async()=>{
    if (!$('chk-neon').checked && !await selectTheme(neon)) return;
    await setPref('keyboardRgbMode',b.dataset.rgb);
  }));
  watchKeyboardReward(()=>{reward=keyboardReward();render()});
  async function editCup(key,value) {
    if(key==='mugStyle' && api && !canUseMug(getState(),value)){
      menu.value=prefs().mugStyle||'auto';
      api.openWardrobe?.('mug:'+value);
      return;
    }
    colorDraft=null;
    if (key==='mugStyle' && !mugs[value]?.figure && !mugs[prefs().mugStyle]?.figure && prefs().mugColor && prefs().mugColor!=='auto') await setPref('mugColor','auto');
    await setPref(key,value);
    if(prefs().showMug===false) await setPref('showMug',true);
  }
  panel.addEventListener('click',e=>{
    const d=e.target.closest('button')?.dataset;
    if (!d) return;
    if (d.kbStyle) selectTheme(themes.find(x=>x.id===d.kbStyle));
    if (d.figure) editCup('mugStyle',d.figure);
    if (d.mugColor) editCup('mugColor',d.mugColor);
    if (d.mat2) setPref('keyboardMaterial',d.mat2);
    if (d.layout2) setPref('numpad',d.layout2==='104');
    if (d.hand2) setPref('leftMouse',d.hand2==='true');
  });
  menu.onchange=()=>editCup('mugStyle',menu.value);
  picker.oninput=()=>{
    colorDraft=picker.value;
    if (!colorFrame) colorFrame=requestAnimationFrame(()=>{colorFrame=0;render()});
  };
  picker.onchange=()=>editCup('mugColor',picker.value);
  picker.addEventListener('cancel',()=>{colorDraft=null;render()});
  readApplied();
  function workForPlaza() {
    if(!applied)return null;
    const p=prefs();
    const design={...applied,layout:p.numpad?'104':'65',leftMouse:!!p.leftMouse,
      mugStyle:p.mugStyle||'auto',mugColor:colorDraft||p.mugColor||'auto'};
    return {kind:'keyboard',name:D.themes[design.theme][0],data:window.MaoPlaza.part(design,'keyboard')};
  }
  return {render,readApplied,workForPlaza};
}

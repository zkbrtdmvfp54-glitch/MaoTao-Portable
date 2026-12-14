import { CATALOG } from './wardrobe-catalog.js';
import { createTurntable } from './desk-preview.js';

const $ = id => document.getElementById(id);
const palette = ['#82b9e2','#6cc7cd','#9ecb9e','#f4bd69','#c38c6d','#fa9bb2','#a99bd9','#565780'];
const themes = [...CATALOG.desk, { id:'neon',name:'万象幻彩' }];
const D = window.MaoDesign;
const mugs = window.MaoMugs;

export function isNeonUnlocked() {
  try {
    if (localStorage.getItem('maotao.chromaticKeyboardUnlocked') === '1') return true;
    const d = JSON.parse(localStorage.getItem('maotao.fishing.v2'));
    return new Set(d?.discovered?.filter(k=>String(k).endsWith(':chromatic'))).size >= 126;
  } catch { return false; }
}

export function bindDesk({api, getState, setPref}) {
  const panel = document.querySelector('[data-panel="keyboard"]');
  const preview = createTurntable($('kb-desk-preview'));
  const menu = $('kb-mug-style'), picker = $('kb-mug-color'), grid = $('kb-theme-grid');
  const status = $('kb-status');
  const prefs = () => getState()?.prefs || {};
  let applied = null, colorDraft = null, colorFrame = 0;
  const allowed = item => {
    if (!api || item.id === prefs().keyboardStyle) return true;
    return (!item.price && !item.limitedUntil) || getState()?.wardrobe?.unlocked?.includes('desk:'+item.id);
  };

  for (const [id,mug] of Object.entries(mugs)) menu.add(new Option(mug.name,id));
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
    if (!panel.classList.contains('active')) { preview.close(); return; }
    if (!getState()) return;
    const p=prefs(), style=applied?'diy':p.keyboardNeon?'neon':p.keyboardStyle||'cream';
    const mug=mugs[p.mugStyle]||mugs.auto;
    const color=colorDraft||p.mugColor||'auto';
    menu.value=p.mugStyle||'auto';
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
      const hint = allowed(item)?'':item.limitedUntil?'领取':'试用';
      if(b.lastChild.textContent!==hint)b.lastChild.textContent=hint;
    }
    $('desk-publish').hidden=!applied;
    $('kb-setup-name').textContent=themes.find(t=>t.id===style)?.name||'我的 DIY';
    preview.open('setup','setup',colorDraft?{...p,mugColor:colorDraft,showMug:true}:p,applied);
  }
  function readApplied() {
    applied=null;
    try {
      const saved = JSON.parse(localStorage.getItem(D.key));
      if (saved?.data && !saved.data.nativeBoard) {
        const clean=D.decode(saved,[]);
        // Avoid retaining or comparing the pet's hand-painted images on every keystroke.
        applied=Object.fromEntries(D.keyboardFields.map(k=>[k,clean[k]]));
      }
    } catch {}
    render();
  }
  async function selectTheme(item) {
    if (item.id==='neon'&&!isNeonUnlocked()) {
      status.textContent='集齐水族馆 126 种炫彩鱼后解锁';
      return;
    }
    if (!allowed(item)) {
      api.openWardrobe('desk:'+item.id);
      return;
    }
    status.textContent='已拥有的款式可直接切换';
    D.useNativeBoard();applied=null;
    if (item.id!=='neon') await setPref('keyboardStyle',item.id);
    if (!!prefs().keyboardNeon!==(item.id==='neon')) await setPref('keyboardNeon',item.id==='neon');
    if (prefs().keyboard===false) await setPref('keyboard',true);
    if (prefs().gamepadMode==='gamepad') await setPref('gamepadMode','keyboard');
    render();
  }
  async function editCup(key,value) {
    colorDraft=null;
    if (key==='mugStyle' && prefs().mugColor && prefs().mugColor!=='auto') await setPref('mugColor','auto');
    await setPref(key,value);
    if(prefs().showMug===false) await setPref('showMug',true);
  }
  panel.addEventListener('click',e=>{
    const d=e.target.closest('button')?.dataset;
    if (!d) return;
    if (d.kbStyle) selectTheme(themes.find(x=>x.id===d.kbStyle));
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

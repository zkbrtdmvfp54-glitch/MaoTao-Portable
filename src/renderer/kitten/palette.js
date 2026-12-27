import {pointerColor,pointerFill,pointerRim,pointerPresets} from './pointer.js';

// The web yard and the desktop panel use the same swatches and editor.
// Preview input immediately, then commit once so the Windows cursor is not
// reinstalled dozens of times while moving the native colour picker.
export function createPointerPalette(host,{preview,commit}) {
  const swatches=document.createElement('div');
  swatches.className='point-colors';
  host.innerHTML='<span class="point-label">指针颜色</span>';
  host.append(swatches);
  let saved='auto',pack='follow';
  const buttons=[];
  function button(label,code){
    const b=document.createElement('button');
    b.type='button';b.title=label;b.dataset.color=code;
    b.setAttribute('aria-label',label);b.onclick=()=>save(code);swatches.append(b);
    if(code==='auto')b.textContent='默认';
    else{
      b.style.setProperty('--swatch',code);b.style.setProperty('--on-color',pointerRim(code));
      b.className='point-swatch';buttons.push(b);
    }
    return b;
  }
  for(const [code,label] of pointerPresets)button(label,code);
  const edit=document.createElement('div');
  edit.className='point-select';
  edit.innerHTML='<label title="自选颜色"><input type="color" aria-label="自选指针颜色"></label>'+
    '<input type="text" inputmode="text" spellcheck="false" autocomplete="off" maxlength="7" aria-label="指针颜色 HEX" title="输入六位色值，回车确认">';
  const [picker,hex]=edit.querySelectorAll('input');
  swatches.append(edit);
  const reset=button('恢复默认指针颜色','auto');
  function display(code,editing=false){
    const fill=pointerFill(code,pack);
    for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.color===fill));
    reset.disabled=code==='auto';
    if(picker.value!==fill)picker.value=fill;
    if(!editing)hex.value=fill.toUpperCase();
    edit.style.setProperty('--chosen',fill);
    edit.style.setProperty('--on-color',pointerRim(fill));
    host.dataset.fill=fill;
    preview(code,pack);
  }
  function save(value){
    const code=pointerColor(value);
    const changed=code!==saved;
    saved=code;display(code);
    if(changed)commit(code);
  }
  picker.oninput=()=>display(picker.value);
  picker.onchange=()=>save(picker.value);
  const readHex=()=>pointerColor('#'+hex.value.trim().replace(/^#/,''));
  hex.onfocus=()=>hex.select();
  hex.oninput=()=>{
    const value=readHex();
    hex.setAttribute('aria-invalid',String(value==='auto'));
    if(value!=='auto')display(value,true);
  };
  hex.onkeydown=e=>{
    if(e.key==='Escape'){e.stopPropagation();display(saved);hex.blur()}
    if(e.key==='Enter'){e.preventDefault();hex.blur()}
  };
  hex.onblur=()=>{
    const value=readHex();
    hex.removeAttribute('aria-invalid');
    if(value==='auto'||value===pointerFill(saved,pack))display(saved);
    else save(value);
  };
  return function configure(value,style='follow'){
    const code=pointerColor(value);
    if(saved===code&&style===pack&&host.dataset.fill)return;
    saved=code;pack=style;
    display(saved);
  };
}

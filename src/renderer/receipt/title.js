import {resourceKey,scopeKey} from '../resource-key.js';
import { medal } from './enamel.js';

const key='maotao.receipt.title';
export function mountRank(scene,resize) {
  let ranks, serial=0;
  const chip=document.createElement('div');
  chip.id='desk-rank';chip.hidden=true;scene.append(chip);
  async function show() {
    const id=++serial;
    try{
      const [slug,phase]=String(localStorage.getItem(resourceKey(key))||'').split('.');
      if(!slug||slug==='off'||!['1','2','3'].includes(phase)){
        chip.hidden=true;chip.replaceChildren();resize();return;
      }
      ranks??=await (await fetch(new URL('./ranks.json',import.meta.url))).json();
      const rank=ranks.find(r=>r.id===slug);
      if(!rank||id!==serial)return;
      chip.innerHTML=medal(rank,Number(phase));
      const label=document.createElement('span');
      label.textContent=rank.name+' '+['Ⅰ','Ⅱ','Ⅲ'][Number(phase)-1];
      chip.append(label);chip.style.setProperty('--shade',rank.deep);
      resize();
    }catch{chip.hidden=true}
  }
  window.addEventListener('storage',e=>{if(e.key===scopeKey||e.key===resourceKey(key)||e.key===null)show()});
  show();
  return (bounds,hide)=>{
    chip.hidden=!chip.firstChild||hide;
    if(chip.hidden)return;
    const compact=(bounds?.bottom??280)>307;
    chip.style.top=compact?'4%':Math.min(90,(bounds?.bottom??280)*100/340+1)+'%';
    chip.style.left=compact?'18%':'50%';
  };
}

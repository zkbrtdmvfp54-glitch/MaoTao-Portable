// Copied into the isolated tester only. No network, authentication or personal data.
const previewKey='maotao.preview.skills.v1';
const profile=Object.freeze({publicId:'MT-PREVIEW',nickname:'体验版'});
let memory={};
function receipts(){
  try{
    const data=JSON.parse(localStorage.getItem(previewKey));
    if(data&&typeof data==='object')return data;
  }catch{}
  return memory;
}
export const skillAccount=Object.freeze({
  preview:previewKey,
  getUser:()=>profile,ready:Promise.resolve(profile),
  onChange:()=>()=>{},
  requireAuth:(_reason,next)=>next(profile),
  service:{
    deviceAccount:async()=>profile.publicId,
    mySkills:async()=>({publicId:profile.publicId,
      items:Object.entries(receipts()).map(([id,revision])=>({id,revision}))}),
    downloadSkill:async id=>{
      if(!['water','eyes','stretch','daily','breathe'].includes(id))throw Error('不支持的技能');
      const current=receipts();
      const revision=(Number.isSafeInteger(current[id])?current[id]:0)+1;
      memory={...current,[id]:revision};
      try{localStorage.setItem(previewKey,JSON.stringify(memory));}
      catch{if(window.__TAURI__)throw Error('设备无法保存');}
      return {id,revision};
    }
  }
});
export { skillAccount as MaoAuth };

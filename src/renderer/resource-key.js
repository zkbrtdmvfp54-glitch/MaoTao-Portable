// The original profile keeps its existing keys. No large fish tanks or
// awards have to be copied into a second localStorage slot on upgrade.
export const scopeKey='maotao.active-resource-owner.v1';
const firstKey='maotao.original-resource-owner.v1';
const ok=s=>s==='guest'||/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(s);
export function resourceKey(key,storage=globalThis.localStorage){
  try{
    const who=storage?.getItem(scopeKey);
    if(who&&ok(who)&&storage.getItem(firstKey)!==who)return key+'.profile.'+who;
  }catch{}
  return key;
}
export function setResourceOwner(owner,storage=globalThis.localStorage){
  if(!owner.id)return false;
  if(!ok(owner.id))throw Error('账号标识无效');
  const changed=storage.getItem(scopeKey)!==owner.id;
  if(owner.adopt&&!storage.getItem(firstKey))storage.setItem(firstKey,owner.id);
  if(changed)storage.setItem(scopeKey,owner.id);
  return changed;
}
// Every game opens with one profile. A switch must not let the old round
// credit the next player, even when a window was open in the background.
export function bindPlayer(storage=globalThis.localStorage) {
  const suffix=resourceKey('',storage);
  let owner;
  try{owner=storage?.getItem(scopeKey)||''}catch{owner=''}
  // Storage events are asynchronous. Never compute an old round's key using
  // whichever profile happens to be active when its last animation finishes.
  return Object.freeze({
    key:name=>name+suffix,
    active(state){
      try {
        return (storage?.getItem(scopeKey)||'')===owner
          && (state?.resourceOwner==null||state.resourceOwner===owner);
      }catch{return false}
    }
  });
}
export function watchPlayer(){
  const player=bindPlayer();
  globalThis.window?.addEventListener('storage',event=>{
    if((event.key===scopeKey||event.key===null)&&!player.active()){
      // Recreate the page so a hidden pane cannot retain the previous
      // profile's notes, medals, purchase confirmation or current match.
      if(globalThis.document?.body)document.body.hidden=true;
      window.location.reload();
    }
  });
  return player;
}

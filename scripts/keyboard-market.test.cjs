const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const storage = new Map();
const local = {
  getItem:key=>storage.get(key)??null, setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key)
};
Object.defineProperty(globalThis,'localStorage',{value:local,configurable:true});
globalThis.window={};
vm.runInNewContext(fs.readFileSync(require.resolve('../assets/pet/third-party/7paws/collectibles.js'),'utf8'),{window});
vm.runInNewContext(fs.readFileSync(require.resolve('../assets/pet/third-party/7paws/design-engine.js'),'utf8'),{window,localStorage:local});
vm.runInNewContext(fs.readFileSync(require.resolve('../assets/pet/third-party/7paws/7paws.js'),'utf8'),{window});

test('Eight free workshop schemes equip on either layout without repainting the cat',async()=>{
  const {STUDIO_KEYBOARDS,CATALOG}=await import('../src/renderer/wardrobe-catalog.js');
  const {equipKeyboard,studioId}=await import('../src/renderer/keyboard-designs.js');
  const D=window.MaoDesign;
  const pet={...D.defaults(),coat:'ragdoll',hat:'wizard',head:'data:image/png;base64,AAAA'};
  local.setItem(D.key,JSON.stringify(D.encode(pet)));
  assert.equal(STUDIO_KEYBOARDS.length,8);
  assert.equal(new Set(CATALOG.desk.map(item=>item.id)).size,CATALOG.desk.length);
  for (const numpad of [true,false]) for(const item of STUDIO_KEYBOARDS){
    const prefs={keyboard:true,numpad,leftMouse:true,mugStyle:'paw',mugColor:'#db6547'};
    await equipKeyboard(item,{prefs},null,()=>assert.fail('free schemes never use the wallet'));
    const saved=JSON.parse(local.getItem(D.key)).data;
    assert.equal(item.price,0);
    assert.equal(studioId(saved),item.id);
    assert.equal(saved.head,pet.head);
    assert.equal(saved.hat,pet.hat);
    assert.equal(saved.coat,pet.coat);
    assert.equal(saved.layout,numpad?'104':'65');
    assert.equal(saved.mugStyle,prefs.mugStyle);
    assert.equal(saved.mugColor,prefs.mugColor);
    assert.equal(studioId({...saved,keys:{KeyA:'#ff0000'}}),null);
  }
});

test('Chromatic eligibility counts unique recognized fish, requires confirmation and honors legacy users',async()=>{
  const {REWARD_SPECIES_IDS:SPECIES_IDS}=await import('../src/renderer/fishing-catalog.js');
  const {FISHING_KEY,NEON_UNLOCK_KEY,keyboardReward,equipReward}=await import('../src/renderer/chromatic-keyboard.js');
  const discovered=SPECIES_IDS.slice(0,-1).map(id=>id+':chromatic');
  assert.equal(SPECIES_IDS.length,126);
  discovered.push(discovered[0],'unknown:chromatic','whale_shark:chromatic',SPECIES_IDS.at(-1)+':normal');
  local.setItem(FISHING_KEY,JSON.stringify({discovered}));
  const state={prefs:{},wardrobe:{unlocked:[],fish:8}};
  const calls=[];
  const api={menuCommand:async command=>calls.push(command),
    getMenuState:async()=>({prefs:{keyboardNeon:true},wardrobe:{unlocked:['desk:neon']}})};
  assert.equal(keyboardReward().remaining,1);
  await assert.rejects(equipReward(api,state,true));
  const inventory=[{speciesId:SPECIES_IDS.at(-1),variant:'chromatic'}];
  local.setItem(FISHING_KEY,JSON.stringify({discovered,inventory}));
  assert.equal(keyboardReward().complete,true);
  await assert.rejects(equipReward(api,state,false));
  assert.equal(calls.length,0);
  await equipReward(api,state,true);
  assert.deepEqual(calls[0],{type:'wardrobeSelect',key:'desk:neon',value:{chromaticCount:126}});
  assert.equal(local.getItem(NEON_UNLOCK_KEY),'1');
  local.setItem(FISHING_KEY,'broken');
  await equipReward(api,state,false);
  assert.deepEqual(calls[1].value,{legacyClaimed:true});
  assert.equal(state.wardrobe.fish,8);
});

test('every native price matches checkout, freebies and collection rewards stay separate',async()=>{
  const { CATALOG }=await import('../src/renderer/wardrobe-catalog.js');
  const { WARDROBE_PRICES }=require('../src/main/settings.js');
  const prices={};
  for (const [slot,items] of Object.entries(CATALOG)) for (const item of items) {
    const key=slot+':'+item.id;
    if (item.theme!=null || item.achievement || ['gamepad','mouse'].includes(slot)) {
      assert.equal(item.price,0,key);
      continue;
    }
    assert.ok(Number.isSafeInteger(item.price)&&item.price>=0,key);
    prices[key]=item.price;
  }
  assert.deepEqual(prices,WARDROBE_PRICES);
  const seasonal=Object.entries(prices).filter(([key])=>key.includes(':knit-'));
  assert.equal(seasonal.length,8);
  assert.equal(seasonal.reduce((a,[,v])=>a+v,0),2420);
  const street=Object.entries(prices).filter(([key])=>/:(?:street|tip)-/.test(key));
  assert.equal(street.length,15);
  assert.equal(street.reduce((a,[,v])=>a+v,0),3780);
  const couture=Object.entries(prices).filter(([key])=>/:(?:face|wing|parade|glow)-/.test(key));
  assert.equal(couture.length,35);
  assert.equal(couture.reduce((a,[,v])=>a+v,0),8350);
  const paid=Object.entries(prices).filter(([key])=>! /:(?:knit|street|tip|face|wing|parade|glow)-/.test(key)).map(([,v])=>v).filter(Boolean);
  // The 2.2.4 catalog cost 91,580 in all, excluding freebies and achievement rewards.
  assert.equal(paid.length,108);
  assert.equal(Math.min(...paid),40);
  assert.equal(prices['rod:sol'],3940);
  assert.equal(paid.reduce((a,b)=>a+b,0),91580/2);
});

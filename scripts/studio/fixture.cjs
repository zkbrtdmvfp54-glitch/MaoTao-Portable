'use strict';
// In-memory sample ledger. No dashboard, account service, file or IPC access
// from the browser. The portable app exercises the actual Rust store.
const { SettingsStore,localDate,WARDROBE_PRICES }=require('../../src/main/settings.js');
const tiers=require('../../src/renderer/receipt/ranks.json');
const outfits=require('../../src/renderer/wardrobe-sets.json');
const path=require('node:path');
class Sample extends SettingsStore {
  constructor(){
    super(path.join(__dirname,'no-files'));
    this.wardrobe.fish=88888;
    this.wardrobe.looks=Array(3).fill(null);
    Object.assign(this.prefs,{coat:'silvertabby',accessory:'crown',neckAccessory:'none',showMug:true});
  }
  schedule(){}
  flush(){return true}
}
const stamp=(i=0)=>{
  const d=new Date();d.setDate(d.getDate()-i);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
};
function sampleDay(i){
  const date=stamp(i);
  const keys=Array.from({length:24},(_,h)=>h<8||h>20||h===12?0:Math.round((.52+.47*Math.sin(i*39+h*5))*(i%5+1)*590*(h===10?1.5:1)));
  const clicks=keys.map(n=>Math.round(n*.126)),done=i>0&&i%8!==0;
  const sum=row=>row.reduce((a,b)=>a+b,0);
  const draw=done?{roll:[4,950,15,116,713,122,317,18][i%8],level:3}:null;
  return {stats:{date,keys:sum(keys),clicks:sum(clicks)},activity:{date,keys,clicks,lastCheckIn:done?date:'',days:108-i,
    streak:i?8-(i%8):7,pets:i%6+4,peak:193,companionSec:17820,focusSec:3100,focusSessions:2,totalKeys:528962-i*4231,draw},
    coat:i%3===1?'ragdoll':'silvertabby',fish:88888};
}
function createSample(){
  const store=new Sample(),{stats,activity}=sampleDay(0);
  Object.assign(store.stats,stats);Object.assign(store.activity,activity);
  const earned={};
  function state(){
    const {prefs,wardrobe,stats,activity}=store;
    for(const s of outfits){
      if(s.parts.every(k=>!WARDROBE_PRICES[k]||wardrobe.unlocked.includes(k)))earned[s.id]??=stamp();
    }
    return {prefs,stats,activity,wardrobe:{...wardrobe,collectedSets:earned},version:'2.3.0'};
  }
  const keys=new Set(['coat','accessory','accessoryColor','neckColor','neckAccessory','mouthAccessory','faceAccessory','tailAccessory','wingAccessory','ambientEffect','gamepadMode','gamepadStyle','keyboardStyle','keyboard','showMug','mugStyle','mugColor','numpad','mouseStyle','keyboardMaterial','keyboardNeon','keyboardRgbMode','pawGloves','eyeColor','eyeStyle','eyeHighlight','showWhiskers','furLength']);
  function act(op,args=[]){
    const [a,b,c,d]=args;
    switch(op){
      case 'state':break;
      case 'menu':{
        if(a.type==='set'&&keys.has(a.key)&&['string','boolean'].includes(typeof a.value))store.set(a.key,a.value);
        if(a.type==='wardrobeSelect'&&typeof a.value==='string'){
          const got=a.value==='desk:neon'?store.equipChromatic(a.value):store.unlockOrEquip(a.value);
          if(!got?.ok)throw Error('未能穿戴此单品');
          if(a.colorId&&a.value.startsWith('head:'))store.set('accessoryColor',a.colorId);
          if(a.colorId&&a.value.startsWith('neck:'))store.set('neckColor',a.colorId);
        }
        break;
      }
      case 'look':{
        if(!['collect','save','wear','clear'].includes(a)||typeof b!=='string'||typeof c!=='string'||!Number.isSafeInteger(d))throw Error('请选择搭配');
        store.wardrobeLook(a,b,c,d);break;
      }
      case 'claim':store.checkIn(a,b);break;
      case 'rank':{
        const row=tiers.find(s=>s.id===a);
        if(!row||row.at[0]>store.activity.totalKeys)throw Error('未达到该段位');
        for(const key of row.gifts){
          if(!store.wardrobe.unlocked.includes(key))store.wardrobe.unlocked.push(key);
          if(b)store.unlockOrEquip(key);
        }
        break;
      }
      case 'history':return Array.from({length:100},(_,i)=>sampleDay(i+1)).filter((d,i)=>i%11!==8);
      default:throw Error('此功能请在桌面版体验');
    }
    return state();
  }
  return {act,day:localDate()};
}
module.exports={createSample};

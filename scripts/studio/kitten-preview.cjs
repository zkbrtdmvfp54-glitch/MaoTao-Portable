'use strict';
// Bundle the desktop cursor rig for double-clickable, network-free testing.
const fs=require('node:fs'),path=require('node:path');
const src=path.resolve(__dirname,'../../src/renderer/kitten');
let prefix='',n=0,built=new Map();
function moduleFor(name){
 const f=path.resolve(src,name);
 if(built.has(f))return built.get(f);
 let data=fs.readFileSync(f,'utf8');
 if(name.includes('portrait.js'))data=data.split('// A tiny die-cut')[0];
 const keys=[];
 data=data.replace(/^import\s*\{([^}]+)\}\s*from\s*'([^']+)';/gm,(_,ids,dep)=>'const {'+ids+'}='+moduleFor(path.resolve(path.dirname(f),dep))+';')
    .replace(/^export (class|const|function) (\w+)/gm,(_,type,id)=>{keys.push(id);return type+' '+id});
 const id='K'+(++n);
 prefix+='const '+id+'=(()=>{\n'+data+'\nreturn {'+keys.join(',')+'};})();\n';
 built.set(f,id);return id
}
const deps=['motion.js','ink.js','tracker.js','yarn.js','pointer.js','palette.js'].map(moduleFor);
const notice=fs.readFileSync(path.join(src,'siamese/LICENSE.txt'),'utf8');
const content=fs.readFileSync(path.join(__dirname,'kitten-template.html'),'utf8')
 .replace('/*palette*/',fs.readFileSync(path.join(src,'palette.css'),'utf8'))
 .replace('/*modules*/',
 '/*'+notice+'*/\n'+prefix+'const {KittenMotion,moves}='+deps[0]+',{drawKitten,drawPlaymate,kittenLook}='+deps[1]+',{Tracker}='+deps[2]+',{restYarn,yarnReplay}='+deps[3]+',{dotCSS,drawHotspot,pointerColor}='+deps[4]+',{createPointerPalette}='+deps[5]+';');
if(content.match(/^import /m))throw Error('missing module');
module.exports=content;
if(require.main===module){
  const delivery=path.resolve(__dirname,'../../../delivery');
  fs.mkdirSync(delivery,{recursive:true});
  fs.writeFileSync(path.join(delivery,'随行小猫试玩.html'),content);
}

// Run with Node.js. No packages, install step or web server required.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=file=>path.resolve(__dirname,file);
const read=file=>fs.readFileSync(source(file),'utf8').replace(/\r\n/g,'\n');
const once=(text,needle,value)=>{
  if(text.split(needle).length!==2)throw Error('缺少或重复的标记 '+needle);
  return text.replace(needle,()=>value);
};
const core=read('原版/动作.js');
const sheep=read('原版/黑脸小绵羊.js');
// 原件保持不变。生成离线版时，在额毛和对话气泡之间留出唯一的选装层。
const point='c.restore();s.bubble=speech(c,x,y,size,m,s,fit);return s;';
let body=once(sheep,point,'if(fit.wear)fit.wear(c,s);\n    '+point);
// Keep the same ear envelope and springs. The fabric ear openings sit lower
// and farther apart. Other outfits have exactly zero displacement.
body=once(body,'const x=sign*(13.81+', 'const x=sign*(13.81+(fit.earShift??0)*(1-.76*roll)+');
body=once(body,'const y=-10.72+', 'const y=-10.72+(fit.earDrop??0)*(1-.76*roll)+');
body=once(body,'const reach=.364*size+', 'if(fit.hood && Math.abs(s.nose[0])>4)side*=-1;\n    const reach=(fit.hood?.504:.364)*size+');
// 颈部俯仰、耳尖摆动、落蹄点和咀嚼独立于发声，未设参数时维持原造型。
body=once(body,'const bow=(', 'const bow=(m.bow||0)+(');
body=once(body,'const spring=q*(', 'const spring=(m.flick||0)+(m.earWave||0)*sign+q*(');
body=once(body,'const tailYaw=baseYaw+', 'const tailYaw=baseYaw+(m.wag||0)+');
body=once(body,'const call=m.bleat??m.meow??0;', 'const call=Math.max(m.nibble||0,m.bleat??m.meow??0);');
body=once(body,'z+dz+on*9.6);','z+dz+on*9.6+(front?1:-.46)*(m.reach||0));');
body=once(body,'const lift=bob+', 'const lift=(m.leap||0)+bob+');
// 从下方观察时，把近侧蹄底的厚度投影到竖直轴上。正视和原版动作为零偏移。
body=once(body,'function at(u,v){return [toe[0]+u*width*B-v*C,toe[1]+u*width*C+v*B]}',
  'const sole=max(0,-pitch)*(10.8+9.6*ease((toe[2]-21)/5))*ease((toe[2]-2)/9);\n        function at(u,v){v+=sole*ease(1+v/8);return [toe[0]+u*width*B-v*C,toe[1]+u*width*C+v*B]}');
// 绕本地脊柱侧翻。躯干、脸、配饰和四条腿共用旋转后的轴。
// 背部落地时后蹄向两边打开，前蹄留在中间。原版未传 tip/splay 时位移为零。
body=once(body,'const v=h*cg-z*sg,w=h*sg+z*cg;',
  'if(m.tip){const co=cos(m.tip),si=sin(m.tip),u=x*co-h*si;h=h*co+x*si;x=u}\n      const v=h*cg-z*sg,w=h*sg+z*cg;');
body=once(body,'const x=sign*(11.81+4.86*on)',
  'const spread=m.splay||0,kick=spread*sin(t*10.35+(front?0:1.94)+(sign<0?PI:0));\n        const x=sign*(11.81+4.86*on+spread*(front?-3.93:11.6)+.84*kick)');
body=once(body,'-26+on*6.25+','-26+spread*(front?-3.8:2.4)+1.52*kick+on*6.25+');
body=once(body,'-36.29+travel','-36.29+spread*(front?-10.67:2.41)+3.31*kick+travel');
body=once(body,'lean=clamp(A,-.53,.53)','lean=abs(m.tip||0)>.48?A:clamp(A,-.53,.53)');
// 微弱的冷色反光帮助识别球体转向，较远的蹄子略暗。轮廓仍用原稿的无描边色块。
body=once(body,'    feet.forEach(p=>fill(p,ink));',
  '    const footInk=s.feet.map(f=>{const light=c.createLinearGradient(f.knee[0],f.knee[1],f.toe[0],f.toe[1]);'+
  'light.addColorStop(0,"#252527");light.addColorStop(.68,f.toe[2]<0?"#302f31":"#444140");'+
  'light.addColorStop(1,f.toe[2]<0?"#29292b":"#373534");return light});\n    feet.forEach((p,i)=>fill(p,footInk[i]));');
body=once(body,'fill(feet[i],ink);','fill(feet[i],footInk[i]);');
body=once(body,'    if(s.tail[2]<0){',
  '    const volume=c.createRadialGradient(-11,-15,3,-6,-8,43);\n'+
  '    volume.addColorStop(0,"#fffefa00");volume.addColorStop(.40,"#fffffb00");\n'+
  '    volume.addColorStop(.72,"#c4dadd2c");volume.addColorStop(.92,"#c3d9d65b");volume.addColorStop(1,"#b6d2d07c");\n'+
  '    fill(outline,volume);\n    if(s.tail[2]<0){');
const parts=[core,'const {KittenMotion,moves}=K1;',body,read('原版/羊叫控制.js'),
  read('曲面.js'),read('投影.js'),read('新春饰品.js'),read('年画.js'),read('指针与随行.js'),
  read('牧场风景.js'),read('待机动作.js'),read('画圈与晕倒.js'),read('立体随行.js'),read('每日金币.js')];
// Optional isolated ES module for the standalone homepage preview.
// It has only the drawing/pose layers, no desktop bridge, save, audio or wallet.
const modelIndex=process.argv.indexOf('--web-model');
if(modelIndex!==-1){
  const dst=process.argv[modelIndex+1];
  if(!dst||!dst.endsWith('.mjs'))throw Error('请传入 .mjs 模型目标文件');
  const license=read('原版/来源与许可.txt').split('# Cursor integration')[0].split('MIT License').at(-1);
  // 指针试玩只取热点、定位和画布。网页不读写独立版偏好或金币。
  const pointer=read('指针与随行.js')
    .replace(/  try\{[\s\S]*?  function dot\(/,'  function dot(')
    .replace(/  function swatches\([\s\S]*?  \/\/ The body/,'  // The body')
    .split('  // A taskbar')[0]+'  return {colors,sizes,dot,png,cursor,anchor,Sprite};\n})();';
  if(/localStorage|sessionStorage|\.webview/.test(pointer)||!pointer.includes('class Sprite'))throw Error('检查网站指针模块');
  const preview=['/* Little Pasture · pointer & portrait renderer 0.3.2\nMIT License'+license.trimEnd()+'\n*/',
    core,'const {KittenMotion,moves}=K1;',body,read('曲面.js'),read('投影.js'),read('新春饰品.js'),
    read('年画.js'),read('牧场风景.js'),read('待机动作.js'),
    pointer,read('画圈与晕倒.js'),read('立体随行.js'),
    'export {SpringWear as wardrobe,LambLife as life,SpringPrint as art,LambPointer as pointer,KittenMotion as Kinetics,LambTumble as tumble,LambRun as run};'].join('\n');
  fs.writeFileSync(dst,preview+'\n','utf8');console.log('已生成独立展示模型 '+dst);
}
const script=[...parts,read('牧场.js'),read('金币与衣橱.js'),read('衣橱.js')].join('\n');
new vm.Script(script);
const wav=fs.readFileSync(source('原版/小羊咩叫.wav'));
if(wav.toString('ascii',0,4)!=='RIFF')throw Error('无效的羊叫音频');
const brand=fs.readFileSync(source('../应用图标/小牧场-128.png')).toString('base64');
const branded=filename=>read(filename).replaceAll('/* BRAND */',brand);
const template=once(branded('衣橱.html.in'),'/* PASTURE STYLE */',read('牧场.css')+'\n'+read('界面.css'));
const page=once(once(template,'/* CODE */',script),'/* SOUND */',wav.toString('base64'));
const menuScript=[...parts,read('系统指针.js'),read('桌面随行.js'),read('徽章记录.js'),read('珐琅徽章.js'),
  read('徽章铸造.js'),read('徽章展柜.js'),read('指针菜单.js')].join('\n');
new vm.Script(menuScript);
const menu=once(once(once(branded('指针菜单.html.in'),'/* MENU CSS */',read('指针菜单.css')+'\n'+read('徽章展柜.css')),
  '/* MENU SCRIPT */',menuScript),'/* AUDIO */',wav.toString('base64'));
const calendar=once(once(menu,'<body>','<body data-entry="calendar">'),'<title>小牧场 · 鼠标指针</title>','<title>小牧场 · 打卡日历</title>');
const album=once(once(menu,'<body>','<body data-entry="book">'),'<title>小牧场 · 鼠标指针</title>','<title>小牧场 · 徽章册</title>');
for(const [name,html] of [['小羊的新春衣橱',page],['小牧场',menu],['打卡日历',calendar],['徽章册',album]]){
  const target=source('../'+name+'.html');
  if(process.argv.includes('--check')){
    if(html!==fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n'))throw Error(name+'尚未同步');
    console.log('已核对 '+name);
  }else{
    fs.writeFileSync(target,html,'utf8');console.log('已生成 '+target);
  }
}

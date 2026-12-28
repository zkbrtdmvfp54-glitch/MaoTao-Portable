// 打包与官网相同的小羊展示区。双击输出的 HTML 即可试玩，无需启动服务器。
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const file=name=>path.join(__dirname,name);
const read=name=>fs.readFileSync(file(name),'utf8').replace(/\r\n/g,'\n');
const replace=(text,needle,value)=>{
  if(text.split(needle).length!==2)throw Error('未找到唯一的片段 '+needle);
  return text.replace(needle,()=>value);
};
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'little-pasture-web-'));
const target=path.join(scratch,'lamb-032.mjs');
let model;
try{
  execFileSync(process.execPath,[file('../造型/构建衣橱.cjs'),'--check','--web-model',target],{stdio:'inherit',windowsHide:true});
  model=fs.readFileSync(target,'utf8');
}finally{
  if(fs.existsSync(target))fs.unlinkSync(target);
  fs.rmdirSync(scratch);
}
// 三个模块在同一个模块作用域中连接，使 file: 地址可用，不需要放宽本机浏览器策略。
model=replace(model,'export {SpringWear as wardrobe,LambLife as life,SpringPrint as art,LambPointer as pointer,KittenMotion as Kinetics,LambTumble as tumble,LambRun as run};',
  'const localModel={wardrobe:SpringWear,life:LambLife,art:SpringPrint,pointer:LambPointer,Kinetics:KittenMotion,tumble:LambTumble,run:LambRun};');
const trial=replace(read('pointer-032.mjs'),'export function createTrial','function createTrial');
let main=read('pasture.js').replace(/^  const (?:url|trialUrl) = new URL\([^\n]+$/gm,'');
main=replace(main,'await import(url.href)','localModel');
main=replace(main,'import(trialUrl.href).then','Promise.resolve({createTrial}).then');
const code=[model,trial,main].join('\n');
if(/<\/script|document\.currentScript|\bimport\s*\(/i.test(code))throw Error('检查离线脚本');
let section=read('小牧场区块.html.in');
for(const [name,kind] of [['app-030.png','image/png'],['shishi-032.webp','image/webp'],['bleat.mp3','audio/mpeg']]){
  const data='data:'+kind+';base64,'+fs.readFileSync(file(name)).toString('base64');
  section=section.replaceAll('./assets/pasture/'+name,data);
}
section=section.replaceAll('./assets/pasture/LittlePasture-','https://maotao-desk.top/assets/pasture/LittlePasture-');
if(section.includes('./assets/'))throw Error('还有未内嵌的资源');
const head=`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>小牧场 · 指针试玩</title>
<style>
:root{color-scheme:light;--gutter:clamp(12px,5vw,88px);--ink:#183d31;--ink-muted:#395d52;--rule:#10382013}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100svh;background:#f7f6ef;color:var(--ink);font:16px/1.6 "MiSans","PingFang SC","Microsoft YaHei",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
main{min-height:inherit;display:grid;place-items:center;grid-template-columns:minmax(0,1fr)}
a{color:inherit;text-decoration:none}button{font:inherit;cursor:pointer}button,a{-webkit-tap-highlight-color:transparent}
h2,p{margin:0}
`;
const doc=head+read('pasture.css')+'\n</style>\n</head>\n<body>\n<main>\n'+section+'\n</main>\n<script type="module">\n'+code+'\n</script>\n</body>\n</html>\n';
const out='指针试玩.html';
if(process.argv.includes('--check')){
  if(read(out)!==doc)throw Error('离线试玩与源码不一致，请先运行 node 官网展示/构建试玩.cjs');
  console.log('已核对 '+out);
}else{
  fs.writeFileSync(file(out),doc,'utf8');console.log('已生成 '+out);
}

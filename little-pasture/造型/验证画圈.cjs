// node 造型/验证画圈.cjs — 无依赖、无网络，不改变桌面指针。
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const app=read('../小牧场.html');
const source=read('画圈与晕倒.js').trim();
assert.ok(app.includes(source),'请先运行构建衣橱.cjs');
const context=vm.createContext({});
const model=vm.runInContext(read('原版/动作.js')+'\n'+source+'\nLambTumble',context);
const {Tracker,duration}=model;
const {sin,cos,PI}=Math;
let cases=0;
function sample(path,seconds,steps,tracker=new Tracker(),begin=0){
  let fired=0;
  for(let i=0;i<=steps;i++){
    const [x,y]=path(i/steps);
    if(tracker.move(x,y,begin+i*seconds/steps))fired++;
  }
  cases++;
  return fired;
}
const ring=(x,y,turn=1,start=0,count=1)=>u=>[
  -970+x*cos(start+u*turn*count*2*PI),528+y*sin(start+u*turn*count*2*PI)
];
for(const dir of [-1,1])for(const start of [0,.77,3.3])for(const fps of [30,60,125,500])for(const sec of [.31,.58,.87]){
  for(const [w,h] of [[25,25],[60,40],[100,146],[260,240]]){
    const trace=ring(w,h,dir,start);
    assert.equal(sample(trace,sec,Math.round(fps*sec)),1,JSON.stringify({dir,start,fps,sec,w,h}));
  }
}
for(const dir of [-1,1]){
  for(const [x,y,s] of [[80,80,1.45],[140,111,3.2],[12,12,.36],[93,30,.66]]){
    assert.equal(sample(ring(x,y,dir),s,120),0);
  }
  // 写一个很快的“8”也包含两个相反方向的闭环，第一圈应触发，第二圈处于冷却中。
  assert.equal(sample(t=>[45*sin(4*PI*t),77*sin(2*PI*t)],.48,50),1);
  for(const trace of [
    t=>[5000*t,1000*t],t=>[500*t,4*cos(t*52)],
    t=>[60*cos(t*12*PI),80*t],t=>[150*cos(t*4*PI),0],
    t=>[70*cos(2*PI*t),35*cos(2*PI*t+.19)],
    t=>ring(70,70,dir,0,.7)(t),
    t=>[45*Math.round(8*t),55*Math.round(8*t+.3)]
  ])assert.equal(sample(trace,.48,50),0,'直线、慢圈或来回晃动');
  let test=new Tracker();
  assert.equal(sample(ring(78,85,dir,0,.6),.33,20,test),0);
  assert.equal(sample(ring(78,85,dir,dir*PI*1.2,.55),.28,22,test,.75),0);
  test=new Tracker();
  assert.equal(sample(ring(64,64,dir,0,6),2.6,238,test),1);
  assert.equal(sample(ring(64,64,dir),.45,32,test,3.28),0);
  assert.equal(sample(ring(64,64,dir),.45,32,test,5.2),1);
}
// 佩戴的头套、耳饰继续渲染；头顶物件只在翻身前后有透明过渡。
let last=1,partial=0;
for(let i=0;i<=340;i++){
  const t=i/100,a=model.topOpacity(t);
  assert.ok(a>=0&&a<=1);
  if(t<=.05||t>=3.34)assert.equal(a,1);
  if(t>=.44&&t<=2.98)assert.equal(a,0);
  if(t<1)assert.ok(a<=last);
  if(t>2)assert.ok(a>=last);
  if(a>0&&a<1)partial++;
  last=a;
}
assert.ok(partial>=70);
const ani=vm.runInContext(read('系统指针.js')+'\nNativeCursor',context);
assert.equal(ani.time.dizzy,60*duration);
assert.ok(ani.counts.dizzy>32&&ani.counts.dizzy<64);
console.log('画圈验证通过，共 '+cases+' 组。顺逆方向、负坐标、采样率、误触、连续画圈与恢复时间均已覆盖。');

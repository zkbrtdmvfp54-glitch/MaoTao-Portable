// 运行 node 造型/验证随行.cjs。离线检查跑动、关节、边界和事件顺序。
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replace(/\r\n/g,'\n');
const parts=['原版/动作.js','年画.js','牧场风景.js','待机动作.js','立体随行.js'].map(read);
const menu=read('../小牧场.html');
for(const source of parts)assert.ok(menu.includes(source.trim()),'请先运行构建衣橱.cjs');
parts.splice(1,0,'const {KittenMotion,moves}=K1;');
let clock=0;
const {Path,Rig}=vm.runInNewContext(parts.join('\n')+'\nLambRun',{performance:{now:()=>clock}});
const {PI,abs,sin,cos,hypot,atan2}=Math,arc=a=>atan2(sin(a),cos(a));
const standard=[0,0,1920,1032],sizes=[32,48,64,80,96];
let lines=0,frames=0,edge=0;
for(const z of sizes)for(const fps of [30,60,120])for(let i=0;i<48;i++){
  const a=i*PI/24,s=sin(a),c=cos(a);
  const p=new Path(),r=new Rig();
  let x=960,y=516,heading=-.28,pose;
  for(let k=0;k<=fps;k++){
    x=960+330*s*k/fps;y=516+330*c*k/fps;
    p.advance(x,y,z,k/fps,standard);
    pose=r.update(k/fps,p.bearing,p.activity,p.energy,p.step);
    assert.ok(Number.isFinite(p.x+p.y+pose.yaw+pose.m.head+pose.m.tip+pose.m.wag+pose.pitch));
    assert.ok(abs(arc(pose.yaw-heading))<=12.8/fps+1e-6,'转身不应跳帧');
    heading=pose.yaw;
    frames++;
  }
  assert.ok(abs(arc(a-p.bearing))<.024,'追赶方向偏离鼠标轨迹');
  assert.ok(abs(arc(a-pose.yaw))<.035,'羊身未对准移动方向');
  const gap=hypot(x-p.x,y-p.y);
  assert.ok(gap>z*.53+12&&gap<z*.53+19,'身距异常');
  assert.ok(p.activity>.97&&pose.m.pace>.68);
  // 停住后身体靠近热点，动作回归站立。
  for(let n=1;n<=fps;n++){
    p.advance(x,y,z,1+n/fps,standard);
    pose=r.update(1+n/fps,p.bearing,p.activity,p.energy,p.step);
  }
  assert.ok(hypot(x-p.x,y-p.y)<gap&&p.activity<.001);
  assert.equal(pose.m.name,'idle');
  lines++;
}
// 坐标越过 0、负坐标显示器、四角和贴边转向。只检查真实工作区。
for(const bounds of [standard,[-1920,-230,0,810],[51,0,1366,768],[0,44,1280,720]]){
  const [l,t,r,b]=bounds;
  for(const z of [...sizes,144,192]){
    const p=new Path();
    let time=0;
    for(let side=0;side<4;side++)for(let i=0;i<=128;i++){
      const u=[i/128,1,1-i/128,0][side],v=[0,i/128,1,1-i/128][side];
      const x=l+(r-l-1)*u,y=t+(b-t-1)*v;
      p.advance(x,y,z,time+=1/120,bounds);
      assert.ok(p.x>=l+.6*z&&p.x<=r-.6*z&&p.y>=t+.74*z&&p.y<=b-.53*z);
      assert.ok(hypot(x-p.x,y-p.y)>.5*z+5,'热点与羊身重合');
      edge++;
    }
  }
}
// 从正向背向连续转动一周，验证两种旋向、反应幅度和摆动。
for(const dir of [-1,1]){
  const r=new Rig();
  let total=0,prev=0,bank=0,head=0,wave=0;
  for(let n=0;n<=300;n++){
    const t=n/60,a=dir*Math.max(0,t-1)*PI/2;
    const {yaw,m}=r.update(t,arc(a),1,.81,t*14);
    if(t>1)total+=arc(yaw-prev);
    prev=yaw;
    bank=Math.max(bank,abs(m.tip));head=Math.max(head,abs(m.head));wave=Math.max(wave,abs(m.earWave));
  }
  assert.ok(abs(total-dir*PI*2)<.17&&bank>.027&&head>.23&&wave>.73);
  const calm=r.update(6,2.4,1,1,0,true).m;
  assert.equal(calm.name,'idle');
  for(const key of ['head','turn','tip','wag','flick','earWave','pace'])assert.equal(calm[key],0);
}
const p=new Path(),sprite={size:64,w:1600,h:900,place(x,y){this.x=x;this.y=y;}};
clock=150;
assert.equal(p.place(sprite,400,300,150),true);
clock+=8;
assert.equal(p.place(sprite,430,351,158),true);
const saved=[sprite.x,sprite.y,sprite.pointerX,sprite.pointerY];
assert.equal(p.place(sprite,10,10,156),false);
assert.deepEqual([sprite.x,sprite.y,sprite.pointerX,sprite.pointerY],saved);
assert.deepEqual(saved.slice(-2),[430,351]);
console.log('随行通过',lines,'条轨迹，',frames,'帧转向，',edge,'次边界采样，双向整圈、静止、减少动态效果和旧事件检查通过。');
// 近距离倒退和微抖不能把羊推出去。急转时每一步都朝当前目标，
// 晕倒时只更新真实热点，位置、蹄子步频和工作区不受输入干扰。
let freezes=0;
for(const z of sizes)for(const fps of [30,60,120,240]){
  const a=new Path();
  let t=0;
  const move=(x,y)=>a.advance(x,y,z,t+=1/fps,standard);
  for(let i=0;i<=fps;i++)move(450+i*390/fps,455);
  for(let i=0;i<fps;i++)move(840,455);
  const old=[a.x,a.y];
  for(let i=0;i<fps;i++)move(840+(i%4>1?2:-2),455);
  assert.ok(hypot(a.x-old[0],a.y-old[1])<.01,'小幅抖动推开小羊');
  for(let i=0;i<fps;i++){
    const x=840-i*420/fps,xx=a.x,yy=a.y;
    move(x,455);
    assert.ok((x-xx)*(a.x-xx)+(455-yy)*(a.y-yy)>=-.001,'朝远离目标的方向移动');
    assert.ok(abs(a.y-old[1])<.64,'反向绕行');
  }
  a.hold();
  const pin=[a.x,a.y,a.step,a.bearing];
  for(let i=0;i<3.4*fps;i++){
    a.advance(800+600*sin(i*.43),400+400*cos(i*.4),z,t+=1/fps,i%2?standard:[-1920,-230,0,810]);
    assert.deepEqual([a.x,a.y,a.step,a.bearing],pin);
    assert.equal(a.activity,0);freezes++;
  }
  move(1620,699);a.release(t);
  move(1620,699);
  assert.ok(hypot(pin[0]-a.x,pin[1]-a.y)<30,'醒来直接跳到光标');
  for(let i=0;i<fps;i++)move(1620,699);
  assert.ok(hypot(a.x-1620,a.y-699)<z*.53+10,'醒来未追上');
}
console.log('微抖、水平折返、跨屏晕倒锁定和醒来追赶通过。锁定采样',freezes);

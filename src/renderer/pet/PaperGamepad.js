// Match the physical Gamepad API layout to the *front* view (ABXY on
// screen left). The same anchors drive caps, stick axes and paw targets.
import {shape,oval,both,local,linear} from './PaperInk.js';
import {drawLightPaw} from './LightCat.js';
import {clamp} from '../geometry.js';
import {catLayer,paperPoint,sheets} from './PaperAssets.js';
const shell={
  cream:['#fffbea','#ded1bb','#6b584e'],
  obsidian:['#373b4a','#1c1e29','#0e1019'],
  sakura:['#ffeaf4','#fa9aba','#8e4366'],
  ocean:['#dbf8ff','#66a7d9','#385590'],
  mint:['#ecffea','#77d4b8','#316c6d'],
  taro:['#fcf1ff','#b488ec','#594d97']
};
const diamond=[[-65,2],[-78,-11],[-52,-11],[-65,-24]];
const directions=[[31,0],[31,22],[42,11],[20,11]];
const labels=['A','B','X','Y','LB','RB','LT','RT','−','+','L','R','↑','↓','←','→'];
const padKey={KeyW:12,KeyS:13,KeyA:14,KeyD:15,ArrowUp:12,ArrowDown:13,ArrowLeft:14,ArrowRight:15,Space:0,Enter:0,Escape:1};
const keys=['#39b982','#fa6e82','#4988de','#ebb439'];
const hull='M-92-14 C-89-39-73-42-49-36 Q0-32 49-36 C73-42 89-39 92-14 L106 28 C113 67 91 69 76 56 L52 31 Q48 26 38 26 H-38 Q-48 26-52 31 L-76 56 C-91 69-113 67-106 28Z';
const rim='#332c4090',stick='#433f55';
// Keep input and paws in the same coordinate system as the baked controller.
const localPoint=([x,y])=>{
  const p=paperPoint(x,y);
  return [p.x-210,p.y-255];
};
const anchors=sheets.controller.targets;
const projected={
  buttons:anchors.buttons.map(localPoint), directions:anchors.directions.map(localPoint),
  sticks:anchors.sticks.map(localPoint), left:localPoint(anchors.left)
};
const fallback={buttons:diamond,directions,sticks:[[65,-14],[-31,8]],left:[-64,-29]};
function stickPoint([x,y],axes,i){return [x-axes[i]*7,y-axes[i+1]*5]}
function draw(c,state,active,axes){
  const id=Object.hasOwn(shell,state.prefs.gamepadStyle)?state.prefs.gamepadStyle:'cream';
  c.save();
  c.translate(210,0);
  const drawn=catLayer(c,'controller',id);
  if(drawn){
    c.translate(0,255);
    for(const i of active){
      const target=i<4?projected.buttons[i]:projected.directions[i-12];
      if(!target)continue;
      const [x,y]=target;
      oval(c,x,y,9,6,'#ffdb6d66');
      oval(c,x,y,5.3,3.4,'#fff6c0');
    }
    for(const [index,point] of projected.sticks.entries()){
      const i=index*2;
      if(!axes[i]&&!axes[i+1])continue;
      const [dx,dy]=stickPoint(point,axes,i);
      oval(c,...point,15,10,'#292730');
      oval(c,dx,dy,14,8.7,'#ffdd90');
      oval(c,dx,dy,11.3,6.6,'#423e46');
    }
    c.restore();
    return projected;
  }
  c.restore();
  const [top,bottom,edge]=shell[state.prefs.gamepadStyle]||shell.cream;
  c.save();c.translate(210,255);c.lineJoin=c.lineCap='round';
  both(c,()=>shape(c,'M47-36 Q73-52 85-26',null,stick,8));
  local(c,0,4,0,()=>shape(c,hull,bottom,edge,1.4));
  shape(c,hull,linear(c,0,-40,0,57,top,top,bottom),edge,1.5);
  both(c,()=>{
    shape(c,'M53 31Q73 8 89 9L100 36Q102 61 83 52Z',bottom);
    shape(c,'M17-27L39-27',null,'#ffffffa5',1.7);
    oval(c,19,-7,4,2.5,edge);
  });
  oval(c,0,-5,11,10,bottom);
  oval(c,0,-5,8.8,8,'#fff6db');
  oval(c,0,-3,4,3,edge);
  for(const i of [-1,0,1])oval(c,i*3.6,i?-7:-8.8,1.45,1.9,edge);
  for(const [i,[x,y]] of diamond.entries()){
    const hit=active.has(i);
    oval(c,x,y,7.4,7.1,rim);oval(c,x,y-(hit?0:2),6.8,6.5,hit?'#fff4b4':keys[i]);
    c.fillStyle=hit?edge:'#fff';c.font='bold 8px sans-serif';c.textAlign='center';
    c.fillText(labels[i],x,y+(hit?2:1));
  }
  shape(c,'M31 1V21M21 11H41',null,stick,10);
  directions.forEach(([x,y],i)=>oval(c,x,y,2.2,2.2,active.has(i+12)?'#ffcb54':'#9790a3'));
  for(const [x,y,offset] of [[65,-11,0],[-31,11,2]]){
    const dx=x-axes[offset]*7,dy=y-axes[offset+1]*7;
    oval(c,x,y,15.2,14.6,rim);oval(c,x,y,13.7,13.4,stick);
    oval(c,dx,dy-2,11.6,11.4,'#282633');oval(c,dx,dy-3,10.8,9.8,'#575065');
    local(c,dx,dy-3,0,()=>shape(c,'M-7-4Q-3-10 4-7',null,'#88849a',1.8));
  }
  c.restore();
  return fallback;
}
export class PaperGamepad {
  constructor(state){
    this.state=state;this.blend=null;this.last=0;this.keysAt=0;this.liveAt=-Infinity;
    this.buttons=new Set();this.axes=[0,0,0,0];this.raw=Array(16).fill(false);
  }
  tick(now){
    const s=this.state,p=s.prefs;
    if(!p.keyboard||s.dragging)return;
    const active=this.buttons;active.clear();this.axes.fill(0);
    if(p.gamepadMode!=='keyboard'){
      let pad;
      try{pad=Array.from(navigator.getGamepads?.()||[]).find(g=>g?.connected)}catch{}
      if(pad){
        const dead=clamp(p.gamepadDeadzone??.15,.05,.45);
        for(let i=0;i<4;i++){
          const a=pad.axes?.[i]||0;
          if(Math.abs(a)>dead){this.axes[i]=clamp(a,-1,1);this.liveAt=now}
        }
        for(let i=0;i<16;i++){
          const down=!!pad.buttons?.[i]?.pressed;
          if(down){
            active.add(i);this.liveAt=now;
            if(!this.raw[i])s.onGamepadInput(labels[i]);
          }
          this.raw[i]=down;
        }
      }else this.raw.fill(false);
    }
    for(const k of s.keyboard.keys)if(k.press>0){
      this.keysAt=now;
      if(p.gamepadMode==='gamepad')active.add(padKey[k.id]??((k.id.charCodeAt(k.id.length-1)||0)%4));
    }
    const want=p.gamepadMode==='gamepad'||(p.gamepadMode!=='keyboard'&&this.liveAt>this.keysAt&&now-this.liveAt<25000);
    if(this.blend===null||now-this.last>900||p.reduceMotion)this.blend=Number(want);
    else this.blend=clamp(this.blend+(want?1:-1)*Math.max(0,now-this.last)/485,0,1);
    this.last=now;
    return this.blend>0;
  }
  masking(){return (this.blend??(this.state.prefs.gamepadMode==='gamepad'?1:0))>=.5}
  silhouette(c){draw(c,this.state,this.buttons,this.axes)}
  render(c,desk){
    const s=this.state,progress=this.blend,u=progress*progress*(3-2*progress);
    const lift=Math.sin(Math.PI*u);
    c.save();c.globalAlpha*=1-u;c.translate(0,u*52);if(u<1)desk();c.restore();
    c.save();c.globalAlpha*=u;c.translate(0,(1-u)*52);
    const pad=draw(c,s,this.buttons,this.axes);
    c.restore();
    const face=pad.buttons.find((_,i)=>this.buttons.has(i)),dpad=pad.directions.find((_,i)=>this.buttons.has(i+12));
    const left=face||(this.axes[2]||this.axes[3]?stickPoint(pad.sticks[1],this.axes,2):pad.left);
    const right=dpad||stickPoint(pad.sticks[0],this.axes,0);
    for(const [paw,side,target,press] of [[s.leftPaw,-1,left,face],[s.rightPaw,1,right,dpad]]){
      const x=paw.x*(1-u)+(210+target[0])*u,y=paw.y*(1-u)+(255+target[1]-(press?1:5))*u-37*lift;
      const stickIndex=side===-1?2:0;
      const hold=pad===projected && u===1 && !press && !this.axes[stickIndex] && !this.axes[stickIndex+1];
      drawLightPaw(c,s,{x,y,hold,squashX:press?1.09:1,squashY:press ? .85 : 1},side);
    }
  }
}

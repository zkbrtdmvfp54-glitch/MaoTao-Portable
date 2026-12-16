import { catchModel } from './catch.js';
import { disposeTree, TAU, point, piece, blend, clamp, mix, instances, randomSequence } from './shapes.js';
import { inWater } from './pond.js';

const wave=(t,d=1)=>.5+.5*Math.sin(t*d);
function smooth(a,b,x) {
  const q=clamp((x-a)/(b-a),0,1);
  return q*q*(3-2*q);
}

function makeFloat(s) {
  s.pole([0,-.083,0],[0,.081,0],.056,'#fa4b31',.116,12);
  s.pole([0,.079,0],[0,.133,0],.118,'#fffcef',.117,14);
  s.blob([0,.131,0],[.116,.076,.116],'#fffcef',-1,0,.34);
  s.pole([0,.19,0],[0,.277,0],.021,'#cb6136',.021,6);
  s.blob([0,.278,0],.043,'#ff7252',1);
}

// All water activity lives in island-local space. The rod, line and float
// therefore stay together as the island is rotated or resized.
export function waterLife(parent,mat,p) {
  const rnd=randomSequence(14929);
  const bobber=piece(parent,mat,makeFloat);
  // The short leader keeps the float clear of the fish's eyes, including jumbo catches.
  const leader=piece(bobber,mat,s=>s.pole([0,-.07,0],[0,-.219,0],.007,'#fffbe8',.007,5));
  let trophy, trophyFish;
  const hook=bobber.position, pointOfCast=point(-1.49,.021,1.71);
  const wakes=instances(parent,mat,4,s=>{
    for(let i=0;i<42;i++) {
      const a=i*TAU/42,b=(i+1)*TAU/42;
      const pt=(t,r)=>[r*Math.cos(t),0,r*Math.sin(t)];
      s.quad(pt(a,.932),pt(a,1),pt(b,1),pt(b,.932),i%17<9?p.glint:blend(p.glint,p.water,.36));
    }
  });
  const sparks=Array.from({length:26},()=>{
    let x,z;
    do { x=(rnd()-.5)*6.75;z=.91+(rnd()-.5)*3.56; } while(!inWater(x,z,.084));
    return {x,z,t:rnd()*TAU,width:.045+.111*rnd()};
  });
  const glints=instances(parent,mat,sparks.length,s=>{
    s.disc(0,0,0,1,.167,p.glint,.01,8);
    s.disc(.475,0,-.37,.236,.14,p.glint,.01,7);
  });
  const shadows=instances(parent,mat,6,s=>{
    const tone=blend(p.deep,'#081b58',.19);
    s.disc(0,0,0,.205,.073,tone,0,10);
    s.tri([-.097,0,0],[-.284,.002,.102],[-.284,.002,-.102],tone);
  });
  const spray=instances(parent,mat,11,s=>s.blob([0,0,0],[.052,.089,.052],p.glint,1,0,.42));
  const glitter=instances(parent,mat,6,s=>{
    s.blob([0,0,0],[.021,.075,.014],'#fffad3',0,0,0);
    s.blob([0,0,0],[.062,.02,.012],'#fffad3',0,0,0);
  });
  const lastTouch=point();
  let touchAt=-10,castAt=-8,biteAt=-8,prev;
  const shoalRing=piece(parent,mat,s=>{
    for(let i=0;i<40;i++) {
      if(i%10===0)continue;
      const a=i*TAU/40,b=(i+1)*TAU/40;
      const pt=(u,r)=>[r*Math.cos(u),0,r*Math.sin(u)];
      s.quad(pt(a,.404),pt(a,.47),pt(b,.47),pt(b,.404),i%10<=2?'#fffbd0':'#ffc23b');
    }
    s.disc(.0,.012,0,.148,.069,'#fff7aa');
    s.tri([-.08,.012,0],[-.222,.012,.1],[-.222,.012,-.1],'#ffe451');
  });
  function aim(engine,t) {
    const [x,z]=engine.shoal;
    pointOfCast.set(engine.precision?x:-1.43,.021,engine.precision?z:1.58);
    castAt=t;
  }
  function touch(x,z,t,engine) {
    if(!inWater(x,z,.112))return false;
    lastTouch.set(x,0,z);
    touchAt=t;
    const [u,v]=engine.shoal;
    if(engine.cast(Math.hypot(x-u,(z-v)*.77)<.55)) {
      if(engine.precision) aim(engine,t);
      else {
        pointOfCast.set(clamp(x,-2.32,-.535),.021,clamp(z,1.04,1.95));
        castAt=t;
      }
    }
    return true;
  }
  const result={hook,cast:0,lift:0};
  function tick(t,engine) {
    if(prev!==engine.state){
      if(engine.state==='BITE')biteAt=t;
      if(engine.state==='WAITING' && prev)castAt=t;
      prev=engine.state;
    }
    const [sx,sz]=engine.shoal;
    shoalRing.visible=engine.state==='WAITING'&&!engine.full&&!engine.casted;
    shoalRing.position.set(sx,.044,sz);
    shoalRing.rotation.y=-t*.55;
    shoalRing.scale.setScalar(.976+.091*Math.sin(4*t));
    const biting=engine.state==='BITE', caught=engine.state==='CAUGHT_SHOW';
    const since=caught ? 3.2-engine.caughtShowTimer:0;
    const lift=smooth(0,.46,since)*(1-smooth(2.52,3.17,since));
    const cast=1-smooth(0,.66,t-castAt);
    const wriggle=biting?Math.sin(t*24):0;
    const pull=biting ? (engine.reel.fishPos-50)*.0046 : 0;
    const dx=.041*Math.sin(t*1.7)+wriggle*.031+pull;
    const dz=.053*Math.cos(t*.9);
    hook.x=mix(pointOfCast.x+dx,-.81+.096*Math.cos(t*5),lift+cast);
    hook.z=mix(pointOfCast.z+dz,1.12,lift+cast);
    hook.y=.016+.016*Math.sin(3.66*t)+lift*1.26+cast*.57+.256*Math.sin(Math.PI*cast);
    if(biting)hook.y-=.077*wave(t,15);
    bobber.rotation.z=.108*Math.sin(t*2.03)+.32*wriggle;
    if (trophyFish !== engine.lastCaught) {
      if (trophy) disposeTree(trophy);
      trophyFish = engine.lastCaught;
      trophy = trophyFish ? catchModel(parent,mat,trophyFish) : null;
    }
    if (trophy) trophy.visible=caught && since<2.72;
    leader.visible=!!trophy?.visible;
    if(trophy?.visible) {
      trophy.position.copy(hook);
      const size=(trophyFish.jumbo?1.37:1)*smooth(0,.32,since)*(1-smooth(2.38,2.72,since));
      trophy.position.y-=.16+size*(trophy.userData.horizontal?.274:.245);
      trophy.userData.swim(t*1.6);
      trophy.rotation.z=(trophy.userData.horizontal?-1.2:0)+.27*Math.cos(t*12);
      trophy.rotation.x=-.43;
      trophy.rotation.y=.27*Math.sin(t*8);
      trophy.scale.setScalar(size);
    }
    wakes((o,i)=>{
      const hit=i>1, progress=hit?(t-touchAt)*1.3-(i-2)*.3:(t*(biting?1.93:.876)+.5*i)%1;
      const r=progress<0||progress>1 ? 0 : (.097+progress*.411)*(1-smooth(.82,1,progress));
      o.scale.setScalar(r*(hit?1.18:(1-lift)*(1-cast)));
      o.position.set(hit?lastTouch.x:hook.x,.025+i*.001,hit?lastTouch.z:hook.z);
    });
    shadows((o,i)=>{
      const a=t*(.396+i*.02)+i*1.131, z=i%2===1?.65:1.76;
      const b=biting&&i===0?1:0;
      o.position.set(mix(-.121+Math.sin(a)*(2.07+i*.091),hook.x-.15,b),.009+i*.001,mix(z+.36*Math.cos(a*1.28),hook.z-.05,b));
      o.rotation.y=Math.atan2(.46*Math.sin(a*1.28),Math.cos(a)*2)+.09*Math.sin(i+t*5);
      o.scale.setScalar(.62+.41*wave(i*2.64));
    });
    glints((o,i)=>{
      const v=sparks[i];
      o.position.set(v.x+Math.sin(t*.617+v.t)*.098,.023,v.z);
      o.scale.setScalar(v.width*Math.pow(wave(t*1.97+v.t),2));
    });
    const impulse=caught?since:Math.min(t-biteAt,t-castAt-.46);
    spray((o,i)=>{
      const phase=clamp(impulse*1.62-i*.009,0,1);
      const r=.074+(.38+.25*wave(i*2))*phase;
      const up=phase*(1-phase)*4;
      o.position.set(pointOfCast.x+r*Math.cos(i*2.36),.017+(.196+.385*wave(i*4))*up,pointOfCast.z+r*Math.sin(i*2.36));
      o.rotation.z=.66*Math.sin(i*7);
      o.scale.setScalar(.754*up);
    });
    glitter((o,i)=>{
      const a=i*TAU/6+t*.56;
      o.position.set(hook.x+.41*Math.cos(a),hook.y-.223+.46*Math.sin(a),hook.z+.14);
      o.scale.setScalar(lift*wave(t*5.32+i*3));
    });
    result.cast=cast; result.lift=lift;
    return result;
  }
  return {tick,touch,aim};
}

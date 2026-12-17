import { group, point, clamp, mix, disposeTree, instances } from '../fishing/fishing/shapes.js';
import { sceneCat } from '../scene-cat.js?v=226';
import { nightMarket } from './craft.js';
import { europeanCafe } from './bistro.js?v=226';
import { createWok } from './wok.js';
import { createCafe } from './cafe.js';

const T=window.THREE;

// Motion is computed before the same frame's arm solve, never one tick behind.
function guidePaws(service){
  const left=point(),right=point(),fromL=point(),fromR=point(),prevL=point(),prevR=point();
  function limit(to,prev,step){
    const d=to.distanceTo(prev);
    if(d>step)to.lerp(prev,1-step/d);
  }
  let order,phase,turn=0,target=0,source=0,reach=1,duration=0;
  function tick(round,t,rig,dt){
    prevL.copy(left);prevR.copy(right);
    const changed=round!==order;
    const switching=changed||round.phase!==phase;
    if(changed)turn=target=source=0; // Never spin backwards through the previous order.
    if(switching){
      fromL.copy(left);fromR.copy(right);
    }
    // Smooth discrete strokes into one continuous, speed-limited tool path.
    // Fold backlog into the phase, never coast for seconds after a burst.
    target=turn+clamp(target-turn+round.turn-source,-.92,.92);
    source=round.turn;
    const gap=target-turn;
    const step=clamp(gap*(1-Math.exp(-dt*23)),-dt*4.45,dt*4.45);
    turn+=step;

    const result=service.tick(round,t,left,right,rig,dt,turn);
    if(switching){
      const distance=Math.max(fromL.distanceTo(left),fromR.distanceTo(right));
      duration=clamp(.16+.2*distance,.18,.48);
      reach=order?0:1;
      order=round;phase=round.phase;
    }
    if(reach<1){
      reach=Math.min(1,reach+dt/duration);
      const remaining=1-reach*reach*(3-2*reach);
      left.lerp(fromL,remaining);
      right.lerp(fromR,remaining);
    }
    // Bound travel, not the number of input pulses. A new grip has further to travel.
    if(dt>0){
      const step=dt*(reach<1?5.65:1.88);
      limit(left,prevL,step);
      limit(right,prevR,step);
    }
    return result;
  }
  return {left,right,tick,grip:service.grip};
}

// Project visible accessory bounds in counter coordinates, once per outfit.
// Hidden wardrobe pieces share this rig and must not affect the framing.
function crownHeight(cat,head,seat,pitch) {
  cat.updateWorldMatrix(true,true);
  seat.updateMatrix();
  const local=new T.Matrix4().copy(cat.parent.matrixWorld).invert().premultiply(seat.matrix);
  const m=new T.Matrix4(),box=new T.Box3();
  let top=0;
  head.traverseVisible(node=>{
    const geo=node.geometry;
    if(!node.isMesh||!geo||node.material?.visible===false)return;
    if(!geo.boundingBox)geo.computeBoundingBox();
    if(!geo.boundingBox||geo.boundingBox.isEmpty())return;
    m.multiplyMatrices(local,node.matrixWorld);
    box.copy(geo.boundingBox).applyMatrix4(m);
    top=Math.max(top,box.max.y-Math.tan(pitch)*box.min.z);
  });
  return top;
}

// Four short-lived glints per beat, batched into a single draw call.
function accents(world,mat,coffee){
  const root=group(world);
  const burst=instances(root,mat,16,s=>{
    const color=coffee?'#fff3b8':'#ffbe38';
    s.blob([0,0,0],[.03,.084,.024],color);
    s.blob([0,0,0],[.066,.024,.024],'#fff8ca');
  });
  const slots=Array.from({length:4},()=>({at:point(),born:-1}));
  let current,seen=0;
  return (order,where,t,quiet)=>{
    if(current!==order){current=order;seen=0;for(const slot of slots)slot.born=-1;}
    if(seen!==order.beats){
      seen=order.beats;
      const slot=slots[seen%4];
      slot.at.copy(where.accent||where.at);
      if(!where.accent)slot.at.y+=where.y;
      slot.born=t;
    }
    root.visible=!quiet&&slots.some(s=>t-s.born<.265);
    if(!root.visible)return;
    burst((o,i)=>{
      const slot=slots[i>>2],j=i%4;
      const a=(j*.5+(i>>2)*.16)*Math.PI;
      const u=(t-slot.born)/.265,spread=.26+.417*u;
      o.scale.setScalar(u>=1?0:(1-u*u)*(j%2?.78:1.09));
      o.position.copy(slot.at);
      o.position.x+=Math.cos(a)*spread;
      o.position.y+=.09+.44*u+Math.sin(a)*spread*.4;
      o.position.z+=.19+.07*(j%2);
      o.rotation.z=.24*Math.sin(a)+u*.63;
    });
  };
}

function steam(parent) {
  const c=document.createElement('canvas');
  c.width=c.height=64;
  const ctx=c.getContext('2d'),glow=ctx.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,'#fffef1e8');glow.addColorStop(.544,'#fffdfa78');glow.addColorStop(1,'#ffffff00');
  ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
  const texture=new T.CanvasTexture(c);
  const wisps=Array.from({length:9},()=>{
    const p=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));
    p.material.userData.islandOwned=true;
    parent.add(p);return p;
  });
  return {
    tick(t,where,quiet,served){
      for(let i=0;i<wisps.length;i++){
        const p=wisps[i],u=(t*.637+i/9)%1;
        p.visible=!quiet&&where.steam;
        if(!p.visible)continue;
        p.position.copy(where.at);
        p.position.y+=u*1.064+where.y;
        p.position.x+=Math.sin(i*6.712+t+u*6)*.221;
        p.position.z+=.141*Math.sin(i*2.4);
        p.material.opacity=(served?.251:.438)*Math.sin(u*Math.PI);
        p.scale.set(.217+.261*u,.31+.427*u,1);
      }
    },dispose(){texture.dispose();}
  };
}

// Keep the reaction in the 3D render, so it follows the head during a turn
// and the desktop's transparent hit mask sees exactly the frame on screen.
function reactionMark(head){
  const maps=new Map();
  const mark=new T.Sprite(new T.SpriteMaterial({depthWrite:false,depthTest:false,transparent:true}));
  mark.visible=false;
  mark.renderOrder=1000;
  head.add(mark);
  let last='',since=0;
  function texture(kind){
    if(maps.has(kind))return maps.get(kind);
    const angry=kind==='angry',canvas=document.createElement('canvas');
    canvas.width=canvas.height=100;
    const ctx=canvas.getContext('2d');
    const path=new Path2D(angry?
      'M21 12C33 27 67 27 79 12M10 27C25 39 25 61 10 73M90 27C75 39 75 61 90 73M21 88C33 73 67 73 79 88':
      'M50 86C43 80 9 58 9 35C9 10 37 5 50 26C63 5 91 10 91 35C91 58 57 80 50 86Z');
    ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle='#fffbf3';ctx.lineWidth=angry?19:10;ctx.stroke(path);
    ctx.lineWidth=10;ctx.strokeStyle='#ed4932';
    if(angry)ctx.stroke(path);
    else{
      ctx.fillStyle='#ff6285';ctx.fill(path);
      ctx.strokeStyle='#ffcbd2';ctx.lineWidth=6;ctx.stroke(new Path2D('M21 35Q23 25 31 25'));
    }
    const map=new T.CanvasTexture(canvas);
    map.encoding=T.sRGBEncoding;maps.set(kind,map);return map;
  }
  return {
    tick(kind,t,quiet){
      if(kind!==last){
        last=kind;since=t;mark.visible=!!kind;
        if(kind)mark.material.map=texture(kind);
      }
      if(!kind)return;
      const a=t-since,angry=kind==='angry';
      const beat=quiet?0:angry?Math.sin(a*16):Math.sin(Math.min(1,a*3)*Math.PI);
      mark.scale.setScalar(.34+beat*.044);
      mark.material.rotation=(angry?.18:-.18)+beat*.08;
      mark.position.set(-.75,.55+(quiet||angry?0:Math.min(.26,a*.3)),.27);
    },
    dispose(){head.remove(mark);mark.material.dispose();maps.forEach(map=>map.dispose());}
  };
}

export function kitchenStage(host,initial,getRound,onFrame,mask){
  const scene=new T.Scene(),world=group(scene);
  const camera=new T.OrthographicCamera(-4,4,3,-3,.05,80);
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const sky=new T.HemisphereLight(0xfffaf3,0xe1e9ff,.891);
  const sun=new T.DirectionalLight(0xfff4e8,.594);
  sun.position.set(-4,6.5,3.7);
  scene.add(sky,sun);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const coffee=getRound().coffee;
  const seat=group(world,[0,.104,-.632]);
  seat.scale.setScalar(1.096);
  const facade=coffee?europeanCafe(world,mat):nightMarket(world,mat);
  const {sign,plate}=facade;
  const hands=guidePaws(coffee?createCafe(world,mat):createWok(world,mat));
  const wisps=steam(world),glints=accents(world,mat,coffee);
  const cursor=new T.Vector2(),aim=new T.Vector2(),gaze=new T.Vector2();
  const home=coffee?-.113:.092;
  const pitch=coffee?.196:.312;
  let refit=true,extra=0;
  let angle=home,w=0,h=0,t=0,settling=false,activeAt=0,rig,lookedAt=-4;
  const ray=new T.Raycaster();
  world.rotation.y=home;
  let result,visible=true,heartUntil=0;
  function prepare(dt){
    onFrame(dt);
    t+=Math.min(dt,.066);
    result=hands.tick(getRound(),t,rig,dt);
  }
  function frame(renderer,cat,ms,dt) {
    if(!rig)return;
    const c=renderer.domElement;
    const round=getRound();
    if(refit){
      const crown=crownHeight(cat,head,seat,pitch);
      extra=clamp(Math.ceil((crown-(coffee?3.248:3.57))*8)/8,0,1.24);
      const middle=coffee?1.824+extra*.5:1.178+Math.min(.27,extra);
      facade.raise?.(extra);
      // Present the dish by tipping it towards the viewer. The counter,
      // its hanging fixtures and the camera stay put between orders.
      camera.position.set(0,middle+16*Math.sin(pitch),16*Math.cos(pitch));
      camera.lookAt(0,middle,0);
      refit=false;
      mask.invalidate();
    }
    const quiet=reduced.matches;
    const angleGap=angle-world.rotation.y;
    const ease=quiet?1:1-Math.exp(-dt*12.8);
    world.rotation.y+=angleGap*ease;
    // The rear canopy finial and the feet trace different arcs in the
    // orthographic view. Keep both in frame, including at diagonal angles.
    const yaw=world.rotation.y,s=Math.abs(Math.sin(yaw)),v=Math.abs(Math.cos(yaw));
    const height=coffee?2*((2.271+extra*.5)*Math.cos(pitch)+(2.651*s+1.33*v)*Math.sin(pitch)+.13)
      :5.042+.526*s+2*Math.max(0,extra-.27);
    const span=Math.max(height,coffee?5.42:5.08,(5.887+.752*s*v*2)*c.height/Math.max(1,c.width));
    if(w!==c.width||h!==c.height||Math.abs(camera.top*2-span)>.004) {
      w=c.width;h=c.height;
      camera.top=span*.5;camera.bottom=-camera.top;
      camera.right=camera.top*w/Math.max(1,h);camera.left=-camera.right;
      camera.updateProjectionMatrix();
    }
    hands.grip?.(rig);
    // Ease both ends of a change of focus without nodding on each key.
    const taskX=coffee&&!round.done?(round.phase===0?.68:round.phase===1?-.448:.054):0;
    const watching=t-lookedAt<=1.6;
    const x=watching?cursor.x:taskX*.67;
    const y=watching?cursor.y:round.done?0:.67;
    const follow=1-Math.exp(-dt*10);
    aim.x=mix(aim.x,x*.33,follow);
    aim.y=mix(aim.y,y*.144+(quiet||watching?0:result.lookY),follow);
    gaze.lerp(aim,follow);
    glints(round,result,t,quiet);
    wisps.tick(t,result,quiet,round.done);
    const angry=S.anger>.16;
    if(angry)heartUntil=0;
    mark.tick(angry?'angry':ms<heartUntil?'happy':'',t,quiet);
    rig.draw(seat,renderer,scene,camera);
    const changing=Math.abs(angleGap)>.003||ms-activeAt<1050;
    if(!changing&&settling)mask.invalidate();
    mask.send(c,ms,changing);
    settling=changing;
  }
  rig=sceneCat(host,initial,frame,()=>performance.now()-activeAt<1560||getRound().brewing,coffee?'coffee':'wok');
  if(!rig){
    disposeTree(world);mat.dispose();wisps.dispose();facade.dispose();
    throw Error('设备未能启动 3D 加速');
  }
  const ctx=rig.api.getWokContext();
  const {cat,head,tail,paws,wokTargets,S}=ctx;
  const mark=reactionMark(head);
  rig.base=seat.position;
  rig.scale=seat.scale.x*cat.scale.x;
  rig.foot=(key,p)=>p.copy(paws[key].foot.position).multiply(cat.scale).applyQuaternion(cat.quaternion)
    .add(cat.position).multiplyScalar(seat.scale.x).add(seat.position);
  result=hands.tick(getRound(),0,rig,0);
  wokTargets.beforePaws=prepare;
  wokTargets.L=hands.left;wokTargets.R=hands.right;
  paws.L.pos.copy(hands.left);paws.R.pos.copy(hands.right);
  rig.api.setWokBridge(()=>{
    // Keep the desktop cat's occasional idle glances subtle at the counter.
    const idle=reduced.matches?0:.2;
    head.rotation.set(-.143+gaze.y+idle*head.rotation.x,
      gaze.x+idle*head.rotation.y,idle*head.rotation.z);
  });
  function wake(){activeAt=performance.now();rig.api.notifyActivity();}
  function pause(){
    if(!visible||document.hidden)S.rate=0;
    rig.api.setPreviewPaused(!visible||document.hidden);
  }
  function pickCat(x,y){
    // Use the same parent and orthographic camera as draw(). Only the front
    // surface counts: tapping a tool in front of the tail must still work.
    return rig.withCat(seat,()=>{
      seat.updateWorldMatrix(true,true);
      tail.geometry.computeBoundingSphere();
      const solids=[];
      world.traverseVisible(node=>{
        if(node.isMesh&&!node.isInstancedMesh&&node.material.visible&&node.material.opacity>.2)solids.push(node);
      });
      function surface(u,v){
        ray.setFromCamera({x:u,y:v},camera);
        const hit=ray.intersectObjects(solids,false)[0];
        for(let node=hit?.object;node&&node!==cat;node=node.parent){
          if(node===head)return 'head';
          if(node===tail)return 'tail';
        }
        return hit?'prop':null;
      }
      const part=surface(x,y);
      if(part)return part==='prop'?null:part;
      // Allow a few CSS pixels on the outline of a swinging tail. Never
      // reach through the grinder, a paw or the counter to do so.
      const dx=8/host.clientWidth,dy=8/host.clientHeight;
      if(dx>0&&dy>0&&(surface(x+dx,y)==='tail'||surface(x-dx,y)==='tail'||
         surface(x,y+dy)==='tail'||surface(x,y-dy)==='tail'))return 'tail';
      return null;
    });
  }
  document.addEventListener('visibilitychange',pause);
  return {
    wake,pickCat,
    keyPulse(){
      wake();
      ctx.wake(activeAt);
      ctx.noteTyping(activeAt);
    },
    react(part){
      if(part!=='head'&&part!=='tail')return;
      wake();
      lookedAt=-4;
      if(part==='tail'){
        heartUntil=0;
        rig.api.anger();
      }else{
        S.rate=0;
        heartUntil=activeAt+1250;
        rig.api.petHappy();
      }
    },
    setVisible(on){visible=!!on;pause();if(on)wake();},
    serve(){
      lookedAt=-4;
      if(!reduced.matches&&S.anger<=.16&&performance.now()>=heartUntil)rig.api.slowBlink();
      wake();
    },
    hitSign(x,y){
      ray.setFromCamera({x,y},camera);
      return Boolean(ray.intersectObject(plate,false).length||ray.intersectObject(sign,false).length);
    },
    move(x,y){lookedAt=t;cursor.set(clamp(x,-1,1),clamp(y,-1,1));},
    turn(dx){angle+=dx;wake();},
    reset(){angle=home;wake();},
    setCat(prefs){
      if(!rig.setCat(prefs))return;
      refit=true;
      wake();
    },
    dispose(){
      document.removeEventListener('visibilitychange',pause);
      delete wokTargets.beforePaws;
      mark.dispose();
      rig.api.destroy();disposeTree(world);mat.dispose();wisps.dispose();facade.dispose();
    }
  };
}

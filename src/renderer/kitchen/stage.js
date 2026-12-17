import { group, point, clamp, mix, disposeTree } from '../fishing/shapes.js';
import { sceneCat } from '../scene-cat.js';
import { nightMarket } from './craft.js';
import { europeanCafe, baristaApron } from './bistro.js';
import { createWok } from './wok.js';
import { createCafe } from './cafe.js';

const T=window.THREE;

// Input advances the recipe. The paws track tool grips, never the key edges.
function guidePaws(service){
  const left=point(),right=point(),fromL=point(),fromR=point();
  let order,phase,drive=0,turn=0,reach=1,duration=0;
  function tick(round,t,rig,dt){
    const changed=round!==order;
    const switching=changed||round.phase!==phase;
    if(changed)drive=turn=0; // Never spin backwards through the previous order.
    if(switching){
      fromL.copy(left);fromR.copy(right);
    }
    // Smooth discrete strokes into one continuous, speed-limited tool path.
    const ease=1-Math.exp(-dt*8);
    drive+=clamp((round.turn-drive)*ease,-dt*3.6,dt*3.6);
    turn=mix(turn,drive,ease);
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
    return result;
  }
  return {left,right,tick};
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
  const wisps=steam(world);
  const cursor=new T.Vector2(),aim=new T.Vector2(),gaze=new T.Vector2();
  const home=coffee?-.113:.092;
  const pitch=coffee?.196:.312;
  let refit=true,extra=0;
  let angle=home,w=0,h=0,t=0,settling=false,activeAt=0,rig,lookedAt=-4;
  const ray=new T.Raycaster();
  world.rotation.y=home;
  function frame(renderer,cat,ms,dt) {
    if(!rig)return;
    const c=renderer.domElement;
    onFrame(dt);
    const round=getRound();
    t+=Math.min(dt,.066);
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
    const result=hands.tick(round,t,rig,dt);
    // Ease both ends of a change of focus without nodding on each key.
    const taskX=coffee&&!round.done?(round.phase===0?.68:round.phase===1?-.448:.054):0;
    const watching=t-lookedAt<=1.6;
    const x=watching?cursor.x:taskX*.67;
    const y=watching?cursor.y:round.done?0:.67;
    const follow=1-Math.exp(-dt*10);
    aim.x=mix(aim.x,x*.33,follow);
    aim.y=mix(aim.y,y*.144+(quiet||watching?0:result.lookY),follow);
    gaze.lerp(aim,follow);
    wisps.tick(t,result,quiet,round.done);
    rig.draw(seat,renderer,scene,camera);
    const changing=Math.abs(angleGap)>.003||ms-activeAt<1050;
    if(!changing&&settling)mask.invalidate();
    mask.send(c,ms,changing);
    settling=changing;
  }
  rig=sceneCat(host,initial,frame,()=>performance.now()-activeAt<1560||getRound().brewing);
  if(!rig){
    disposeTree(world);mat.dispose();wisps.dispose();facade.dispose();
    throw Error('设备未能启动 3D 加速');
  }
  const apron=coffee?baristaApron(rig.api,mat):null;
  const {cat,head,paws,wokTargets}=rig.api.getWokContext();
  rig.base=seat.position;
  rig.scale=seat.scale.x*cat.scale.x;
  rig.foot=(key,p)=>p.copy(paws[key].foot.position).multiply(cat.scale).applyQuaternion(cat.quaternion)
    .add(cat.position).multiplyScalar(seat.scale.x).add(seat.position);
  hands.tick(getRound(),0,rig,0);
  wokTargets.L=hands.left;wokTargets.R=hands.right;
  paws.L.pos.copy(hands.left);paws.R.pos.copy(hands.right);
  rig.api.setWokBridge(()=>{
    // Keep the desktop cat's occasional idle glances subtle at the counter.
    const idle=reduced.matches?0:.2;
    head.rotation.set(-.143+gaze.y+idle*head.rotation.x,
      gaze.x+idle*head.rotation.y,idle*head.rotation.z);
  });
  function wake(){activeAt=performance.now();rig.api.notifyActivity();}
  function pause(){rig.api.setPreviewPaused(document.hidden);}
  document.addEventListener('visibilitychange',pause);
  return {
    wake,
    serve(){
      lookedAt=-4;
      if(!reduced.matches)rig.api.slowBlink();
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
      apron?.fit();
      refit=true;
      wake();
    },
    dispose(){
      document.removeEventListener('visibilitychange',pause);
      apron?.dispose();rig.api.destroy();disposeTree(world);mat.dispose();wisps.dispose();facade.dispose();
    }
  };
}

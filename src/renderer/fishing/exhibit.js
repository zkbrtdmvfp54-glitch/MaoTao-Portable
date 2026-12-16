import { buildTank } from './tank-art.js';
import { createSwimmer } from './catch.js';
import { clamp, mix, point, group, instances, disposeTree } from './shapes.js';

const T=window.THREE;
export function createExhibit(engine) {
  const scene=new T.Scene(),world=group(scene);
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const glass=mat.clone(),fishLight=new T.Color();
  const camera=new T.OrthographicCamera(-5,5,4,-4,.05,65);
  camera.position.set(0,3.4,18);
  camera.lookAt(0,0,0);
  const ray=new T.Raycaster(),plane=new T.Plane(),position=point();
  const shoal=new Map(),food=point();
  let theme,period,scenery,decorate,clock=0,feedAt=-30,turn=0,ready=false;
  const pellets=instances(world,mat,15,s=>{
    s.blob([0,0,0],.046,'#ffbc46',1);
    s.blob([-.012,.021,.03],.021,'#ffe9b6',0);
  });
  function feed(x=0) {
    if (clock-feedAt<.55) return;
    food.set(clamp(x,-2.51,2.51),1.77,0);
    feedAt=clock;
  }
  function tap(x,y) {
    if (!ready) return;
    ray.setFromCamera({x,y:-y},camera);
    const hits=ray.intersectObjects(Array.from(shoal.values(),r=>r.g),true);
    if (hits.length) {
      for(const item of shoal.values())if(hits[0].object.parent===item.g) return item.fish;
    }
    plane.normal.set(0,0,1).applyQuaternion(world.quaternion);
    plane.constant=-plane.normal.dot(world.position);
    if (!ray.ray.intersectPlane(plane,position)) return;
    world.worldToLocal(position);
    // Generous touch target for the smallest residents at fractional zoom.
    let closest, distance=.38;
    for(const r of shoal.values()) {
      const d=Math.hypot(position.x-r.g.position.x,position.y-r.g.position.y);
      if(d<distance) {distance=d;closest=r.fish;}
    }
    if (closest) return closest;
    if (Math.abs(position.x)<4 && Math.abs(position.y)<2.33) feed(position.x);
  }
  function residents() {
    for(const [id,r] of shoal) {
      if(!engine.aquarium.includes(r.fish)) {disposeTree(r.g);shoal.delete(id);}
    }
    for(const f of engine.aquarium) if(!shoal.has(f.uid))shoal.set(f.uid,createSwimmer(world,mat,f));
  }
  function render(renderer,dt,guide,pointer,reduced,zoom=1) {
    const c=renderer.domElement,ratio=c.width/Math.max(c.height,1);
    const span=Math.max(10.34,8.36*ratio);
    if(camera.right!==span/2) {
      camera.right=span/2;camera.left=-camera.right;
      camera.top=camera.right/ratio;camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
    }
    const changed=theme!==engine.tankTheme || period!==engine.tankClock;
    if (changed) {
      if(scenery) disposeTree(scenery);
      theme=engine.tankTheme;
      period=engine.tankClock;
      glass.color.set(['#b0bcff','#ffdfd2','#ffffff'][period]);
      fishLight.set(['#c5d9ff','#ffe6c5','#ffffff'][period]);
      scenery=group(world);
      decorate=buildTank(scenery,glass,theme,period);
    }
    const speed=reduced?1:1-Math.exp(-dt*16);
    mat.color.lerp(fishLight,speed);
    const scale=guide?zoom*Math.min(1,guide.space*span/9.85,guide.height*span/ratio/6.9):zoom;
    const shift=guide?span*(guide.center-.5):-.27;
    const angle=turn+(reduced?0:pointer.x*.065);
    world.position.x=mix(world.position.x,shift,speed);
    world.rotation.y=mix(world.rotation.y,angle,speed);
    world.scale.setScalar(mix(world.scale.x,scale,speed));
    residents();
    clock+=dt;
    const age=clock-feedAt,t=clock*(reduced?.27:1);
    if (!reduced || !ready || changed) decorate(t);
    pellets((o,i)=>{
      const u=clamp(age*.312-i*.018,0,1);
      o.position.set(food.x+Math.sin(i*2.4)*(.22+u*.57),1.91-3.34*u,.44*Math.cos(i*1.9));
      o.scale.setScalar(Math.min(1,u*18,(1-u)*9));
    });
    const eating=clamp(Math.min(age*1.34,4.62-age),0,1);
    let i=0;
    for (const {g,horizontal,arch,fish} of shoal.values()) {
      const star=fish.uid===engine.featured, n=shoal.size;
      const ground=arch==='crab', a=i*2.402+t*(.333+.027*(i%4));
      const lane=ground?-1.43:star?.27:fish.layer==='top'?.91:fish.layer==='bottom'?-.901:-.12;
      const pace=star?1.82:ground?1.46:2.34+.198*(i%4);
      const idleX=Math.sin(a+.59)*pace,idleY=lane+(ground?.044:.32)*Math.cos(a*1.83+i);
      const left=food.x+.85*Math.cos(i*2.42);
      const toFood=clamp(left,-2.88,2.88);
      const goalX=mix(idleX,toFood,eating);
      const goalY=mix(idleY,ground?-1.395:1.32-.612*Math.min(age,3.35)+.344*Math.cos(i*4),eating);
      const z=star?.937:(.39*Math.cos(i*3.82)+.314*Math.cos(a+2*i));
      const dx=goalX-g.position.x;
      g.position.lerp(position.set(goalX,goalY,z),g.visible && g.userData.placed ? 1-Math.exp(-dt*4.47):1);
      g.userData.placed=true;
      const turnRight=(horizontal || arch==='seahorse') && dx>.003;
      const size=(star?1.9:n<=4?1.59:n<10?1.37:1.12)*(fish.jumbo?1.15:1);
      const wiggle=Math.sin(t*6.91+2.53*i);
      if (turnRight || dx<-.003 || !g.userData.dir)g.userData.dir=turnRight?-1:1;
      g.scale.set(size*g.userData.dir,size*(horizontal?1:1+.043*wiggle),size);
      g.userData.swim(t+i*.37);
      g.rotation.set(.1*Math.sin(i+t*3),.133*wiggle,(ground?.036:.092)*Math.sin(i+t*2.56));
      i++;
    }
    renderer.render(scene,camera);
    ready=true;
    return Math.abs(scale-world.scale.x)>.004 || Math.abs(shift-world.position.x)>.017 || Math.abs(angle-world.rotation.y)>.006;
  }
  // Stop before the opaque background would hide the fish.
  return {render,feed,tap,rotate(d){turn=clamp(turn+d,-Math.PI/3,Math.PI/3);},reset(){turn=0;},
    dispose(){disposeTree(world);mat.dispose();glass.dispose();shoal.clear();}};
}

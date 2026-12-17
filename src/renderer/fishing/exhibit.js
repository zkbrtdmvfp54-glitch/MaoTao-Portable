import { buildTank } from './tank-art.js';
import { createSwimmer } from './catch.js';
import { fishMaterial } from './porcelain.js';
import { clamp, mix, point, group, instances, disposeTree } from './shapes.js';

const T=window.THREE;

// Fish occupy different depths. Resolve projected overlaps gently instead
// of forcing everyone into fixed lanes, especially with a full tank.
function spread(school,eating) {
  const spacing=1-.22*eating;
  for(let pass=0;pass<4;pass++){
    for(let i=0;i<school.length;i++){
      const a=school[i],p=a.position;
      for(let j=i+1;j<school.length;j++){
        const b=school[j],q=b.position;
        const w=(a.userData.radiusX+b.userData.radiusX)*spacing;
        const h=(a.userData.radiusY+b.userData.radiusY)*spacing;
        const x=(q.x-p.x)/w,y=(q.y-p.y-(q.z-p.z)*.189)/h;
        const d2=x*x+y*y;
        if(d2>=1)continue;
        const d=Math.sqrt(d2);
        const gap=.384*(1-d);
        const dx=(d>.001?x/d:1)*gap*w,dy=(d>.001?y/d:0)*gap*h;
        p.x-=dx;q.x+=dx;
        if(!a.userData.bottom)p.y-=b.userData.bottom?dy*2:dy;
        if(!b.userData.bottom)q.y+=a.userData.bottom?dy*2:dy;
      }
    }
    for(const g of school){
      const edge=3.52-g.userData.radiusX;
      g.position.x=clamp(g.position.x,-edge,edge);
      g.position.y=clamp(g.position.y,-1.54,1.55);
    }
  }
}

export function createExhibit(engine) {
  const scene=new T.Scene(),world=group(scene);
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const skin=fishMaterial();
  const glass=mat.clone(),fishLight=new T.Color();
  const camera=new T.OrthographicCamera(-5,5,4,-4,.05,65);
  camera.position.set(0,3.4,18);
  camera.lookAt(0,0,0);
  const ray=new T.Raycaster(),plane=new T.Plane(),position=point();
  const shoal=new Map(),school=[],food=point();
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
      for(let p=hits[0].object;p;p=p.parent)if(p.userData.resident)return p.userData.resident;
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
    for(const f of engine.aquarium)if(!shoal.has(f.uid)){
      const swimmer=createSwimmer(world,skin,f);
      swimmer.g.userData.resident=f;
      shoal.set(f.uid,swimmer);
    }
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
    skin.color.copy(mat.color);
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
    school.length=0;
    for (const {g,horizontal,arch,fish} of shoal.values()) {
      const star=fish.uid===engine.featured, n=shoal.size;
      const ground=arch==='crab',glider=arch==='turtle'||arch==='ray';
      const a=i*2.402+t*(glider?.245:.333+.027*(i%4));
      const lane=ground?-1.43:star?.27:fish.layer==='top'?.91:fish.layer==='bottom'?-.901:-.12;
      const pace=star?1.82:ground?1.46:2.34+.145*(i%4);
      const idleX=Math.asin(.961*Math.sin(a+.59))*.771*pace;
      const idleY=lane+(ground?.044:.377)*Math.cos(a*1.83+i);
      const left=food.x+(.686+n*.063)*Math.cos(i*2.42);
      const toFood=clamp(left,-2.88,2.88);
      const goalX=mix(idleX,toFood,eating);
      const goalY=mix(idleY,ground?-1.395:1.32-.612*Math.min(age,3.35)+.344*Math.cos(i*4),eating);
      const z=star?.937:(.39*Math.cos(i*3.82)+.314*Math.cos(a+2*i));
      const data=g.userData;
      const dx=goalX-(data.pathX??idleX);
      data.pathX=mix(data.pathX??idleX,goalX,1-Math.exp(-dt*4.47));
      g.position.lerp(position.set(goalX,goalY,z),g.visible && g.userData.placed ? 1-Math.exp(-dt*4.47):1);
      g.userData.placed=true;
      const size=(star?1.9:n<=4?1.59:n<10?1.37:1.12)*(fish.jumbo?1.15:1);
      const wiggle=Math.sin(t*6.91+2.53*i);
      // Turn through the water, never flip a model's scale in a single frame.
      const moving=horizontal||arch==='seahorse';
      school.push(g);
      data.bottom=ground;
      data.radiusX=(horizontal?.45:.333)*size;
      data.radiusY=(horizontal&&!glider?.255:.335)*size;
      if(moving && (Math.abs(dx)>.011 || data.right==null))data.right=dx>0;
      const target=data.right?Math.PI:0;
      data.yaw=mix(data.yaw??target,target,1-Math.exp(-dt*(glider?3.9:6.2)));
      const bank=data.bank||0;
      const roll=bank*Math.cos(data.yaw)+.087*Math.sin(i+t*(glider?1.69:3));
      g.scale.set(size,size*(moving||ground?1:1+.043*wiggle),size);
      g.userData.swim(t+i*.37);
      g.rotation.set(roll,data.yaw+(glider?.066:.133)*wiggle,(ground?.036:.092)*Math.sin(i+t*2.56),'YXZ');
      i++;
    }
    if(school.length>1)spread(school,eating);
    renderer.render(scene,camera);
    ready=true;
    return Math.abs(scale-world.scale.x)>.004 || Math.abs(shift-world.position.x)>.017 || Math.abs(angle-world.rotation.y)>.006;
  }
  // Stop before the opaque background would hide the fish.
  return {render,feed,tap,rotate(d){turn=clamp(turn+d,-Math.PI/3,Math.PI/3);},reset(){turn=0;},
    dispose(){disposeTree(world);skin.dispose();mat.dispose();glass.dispose();shoal.clear();}};
}

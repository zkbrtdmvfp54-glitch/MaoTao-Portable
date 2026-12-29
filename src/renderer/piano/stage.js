import { group, point, clamp, disposeTree } from '../fishing/shapes.js';
import { sceneCat, crownHeight } from '../scene-cat.js';
import { showcase } from '../scene-showcase.js';
import { grand } from './grand.js';
import { pianoWidthRatio } from './track.js';
import { Effects } from '../pet/Effects.js';

const T=window.THREE;
const home=-.24, pitch=.44, seatScale=1.078;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

// Use the keyboard renderer itself (420 logical units), not a second set
// of palettes. Keep this overlay out of the desktop hit-test mask.
export function notes(container,initial) {
  const effects=new Effects();
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  container.append(canvas);
  let style=initial.keyBubbleStyle, last=-Infinity, next=0, painted=false;
  const labels=['♪','♫','♪','♬'];
  return {
    setStyle(value){style=value;},
    clear(){
      effects.floatingLetters.length=0;
      effects.particles.length=0;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      last=-Infinity;
    },
    emit(at,origin,lead,concert) {
      if(reduced.matches || at-last<(concert?300:lead?155:260) || effects.floatingLetters.length>=(concert?3:6) || container.hidden)return;
      last=at;
      let x=(origin.x+1)*210;
      const y=(1-origin.y)*210*container.clientHeight/Math.max(1,container.clientWidth)/(concert?.60:1);
      // Keep the keyboard animation while staggering repeated notes.
      const positions=effects.floatingLetters.map(fl=>effects.evaluateLetterTransform(fl));
      const side=x<210?-1:1;
      if(concert)x=210+side*(next%2?133:98);
      for(const shift of [0,34,68,102]){
        const test=concert?210+side*(92+((Math.abs(x-210)+shift-92)%52)):clamp(x+side*shift,38,382);
        if(!positions.some(p=>Math.abs(p.x-test)<31 && Math.abs(y-p.y)<26)){x=test;break;}
      }
      effects.spawnFloatingLetter(labels[next++%labels.length],x,y,'note',style);
    },
    draw(dt,ms,concert) {
      if(!painted&&!effects.floatingLetters.length&&!effects.particles.length)return;
      effects.update(dt,ms);
      painted=!!(effects.floatingLetters.length||effects.particles.length);
      const ratio=Math.min(2,devicePixelRatio);
      const w=Math.round(container.clientWidth*ratio),h=Math.round(container.clientHeight*ratio);
      if(!w||!h)return;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,w,h);
      if(!painted||reduced.matches)return;
      const unit=(concert?.60:1)*w/420;
      ctx.setTransform(unit,0,0,unit,w/2-unit*210,0);
      effects.drawFloatingLetters(ctx);
      effects.drawParticles(ctx);
    }
  };
}
function hand(sign) {
  const pos=point(sign*.64,1.28,1.45);
  let target=pos.x, began=-1000;
  const goal=point(),previous=point();
  return {
    pos,
    press(x,ms){
      target=sign*clamp(Math.abs(x),.235,1.29);
      began=ms;
    },
    tick(ms,dt,seat,scale){
      const age=(ms-began)/1000, fall=clamp(age/.065,0,1);
      const press=Math.sin(fall*Math.PI/2)**2*Math.exp(-Math.max(0,age-.093)*10);
      const rest=clamp((age-.36)*2.4,0,1);
      goal.set((target*(1-rest)+sign*.65*rest)/scale,
        (1.237-press*.168-seat.y)/scale,(.46+.092*press-seat.z-.08*seatScale)/scale);
      previous.copy(pos);
      pos.lerp(goal,1-Math.exp(-dt*31));
      const distance=pos.distanceTo(previous);
      if(distance>dt*6.5) pos.lerp(previous,1-dt*6.5/distance);
    }
  };
}

export function pianoStage(host,initial,mask,container) {
  const scene=new T.Scene(),world=group(scene);
  const seat=group(world,[0,.19,-.832]);
  seat.scale.setScalar(seatScale);
  const camera=new T.OrthographicCamera(-3,3,3,-3,.02,90);
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  const sky=new T.HemisphereLight(0xfffaf4,0xdbe4ff,.9);
  const keyLight=new T.DirectionalLight(0xfff4df,.61);
  keyLight.position.set(-3,6,6);
  scene.add(sky,keyLight);
  const board=grand(world,material),ray=new T.Raycaster();
  const bubble=notes(container,initial), projected=point();
  const show=showcase(wake);
  const paws=[hand(-1),hand(1)];
  const game=document.getElementById('game');
  let concert=false,staff=false,stretch=1;
  const last=[-1000,-1000];
  let fit=true,span=5, w=0,h=0,rig,nowActive=0, looking=0,aim=0,dragYaw=home, facing=home,settling=false;
  world.rotation.y=home;
  function wake(){
    nowActive=performance.now();
    rig?.api.notifyActivity();
  }
  function frame(renderer,cat,ms,dt) {
    if(!rig)return;
    const c=renderer.domElement;
    // Keep the concert camera square to the rails, independently of the
    // free-view yaw. An explicit 360° showcase borrows the wide camera.
    const turn=show.angle(ms);
    const front=!game.hidden&&!show.active;
    const across=game.classList.contains('staff');
    if(fit||concert!==front||staff!==across||w!==c.width||h!==c.height) {
      if(concert!==front||staff!==across)bubble.clear();
      concert=front;staff=across;
      fit=false;w=c.width;h=c.height;
      const angle=concert?.375:pitch, cos=Math.cos(angle),sin=Math.sin(angle);
      const top=crownHeight(cat,head,seat,angle)*cos;
      const bottom=concert?.652*cos-1.216*sin:-1.54;
      const upper=concert?Math.max(3.04,top+.055):Math.max(3.42,top+.18);
      const middle=(upper+bottom)/2;
      span=upper-bottom+(concert?0:.19);
      camera.position.set(0,middle*cos+14*sin,-middle*sin+14*cos);
      camera.lookAt(0,middle*cos,-middle*sin);
      camera.top=(concert?span:Math.max(span,5.56*h/Math.max(1,w)))*.5;
      camera.bottom=-camera.top;
      camera.right=camera.top*w/Math.max(1,h);
      camera.left=-camera.right;
      stretch=board.frame(concert,2*camera.right*pianoWidthRatio(staff),staff);
      camera.updateProjectionMatrix();mask.invalidate();
    }
    facing+=(dragYaw-facing)*(1-Math.exp(-dt*13));
    world.rotation.y=concert?0:facing+turn;
    board.update(ms);
    bubble.draw(dt,ms,concert);
    rig.draw(seat,renderer,scene,camera);
    const changing=show.active || Math.abs(facing-dragYaw)>.002 || ms-nowActive<190;
    if(settling&&!changing)mask.invalidate();
    mask.send(c,ms,changing);
    settling=changing;
  }
  rig=sceneCat(host,initial,frame,()=>show.active||performance.now()-nowActive<640,'piano');
  if(!rig){disposeTree(world);material.dispose();throw Error('设备未能启动 3D 加速');}
  const ctx=rig.api.getWokContext();
  const {cat,head,wokTargets}=ctx;
  const scale=seat.scale.x*cat.scale.x;
  function prepare(dt){
    const ms=performance.now();
    paws.forEach(p=>p.tick(ms,dt,seat.position,scale));
    looking+=((ms-nowActive>960?0:aim)-looking)*(1-Math.exp(-dt*6));
  }
  prepare(.08);
  wokTargets.beforePaws=prepare;
  wokTargets.L=paws[0].pos;
  wokTargets.R=paws[1].pos;
  rig.api.setWokBridge(()=>{
    const idle=reduced.matches?0:.19;
    head.rotation.set(-.113+idle*head.rotation.x,looking*.154+idle*head.rotation.y,
      -looking*.067+idle*head.rotation.z);
  });
  function visibility(){rig.api.setPreviewPaused(document.hidden);if(!document.hidden)wake();}
  document.addEventListener('visibilitychange',visibility);
  wake();
  return {
    wake,showcase:show.start,
    strike(midi,lead=true,lanePosition) {
      const ms=performance.now();
      wake();
      const k=board.strike(midi,ms,concert?lanePosition:undefined);
      // Alternate near middle C; the bass and treble naturally split the paws.
      const i=lanePosition!=null?+(lanePosition>.5):Math.abs(k.x)<.29 ? (last[1]<last[0]?1:0) : +(k.x>0);
      if(!concert||lead||ms-last[i]>130){
        last[i]=ms;paws[i].press(k.x*stretch,ms);
      }
      if(lead)aim=clamp(k.x*stretch,-1,1);
      ctx.wake(ms);
      projected.set(k.x*stretch,k.y+.15,k.z).applyMatrix4(world.matrixWorld).project(camera);
      if(lead||!concert)bubble.emit(ms,projected,lead,concert);
    },
    pick(x,y){
      ray.setFromCamera({x,y},camera);
      return board.pick(ray);
    },
    move(dx){dragYaw+=dx;wake();},
    reset(){dragYaw=home;wake();},
    pet(){rig.api.petHappy();wake();},
    setCat(prefs){ bubble.setStyle(prefs.keyBubbleStyle);if(rig.setCat(prefs)){fit=true;wake();} },
    dispose(){
      delete wokTargets.beforePaws;
      document.removeEventListener('visibilitychange',visibility);
      rig.api.destroy();disposeTree(world);material.dispose();container.replaceChildren();
    }
  };
}

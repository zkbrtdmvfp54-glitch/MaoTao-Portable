import { showcase } from '../scene-showcase.js';
import { createAngler } from './angler.js';
import { addPond } from './pond.js';
import { landscape } from './scenery.js';
import { seasonFor } from './seasons.js';
import { group, clamp, disposeTree, instances, randomSequence, point } from './shapes.js';
import { createExhibit } from './exhibit.js';
import { waterLife } from './water.js';

const T = window.THREE;
function weather(parent, mat, season) {
  const rng = randomSequence(983);
  const snow = season.id === 'winter', maple = season.id === 'autumn';
  const particles = Array.from({length:snow ? 48 : maple ? 10 : 18}, () => ({
    x:(rng() - .5) * 7, y:rng(), z:(rng() - .5) * 5, size:.54 + rng() * .61, speed:rng() * .55 + .7
  }));
  const render = instances(parent, mat, particles.length, s => {
    if (maple) {
      for (let i = -1; i <= 1; ++i) {
        s.blob([i*.041,.008,0],[.031,.085,.015], i === 0 ? '#ff7135' : '#ff9935',0,[0,0,-i*.76]);
      }
      s.pole([0,-.116,0],[0,-.035,0],.007,'#b85532');
    } else {
      s.blob([0,0,0],snow?.038:.029,season.mote,0,0,0);
      if (season.id === 'summer') {
        s.blob([0,0,0],[.014,.079,.014],season.mote,0,0,0);
        s.blob([0,0,0],[.062,.014,.014],season.mote,0,0,0);
      }
    }
  });
  return t => render((o,i) => {
    const a = particles[i], phase = (a.y + t*a.speed*(maple ? .157 : .13))%1;
    const flicker = .51 + .49*Math.sin(t*2.81 + i*3.37);
    const h = snow || maple ? (.22 + (1-phase)*3.8) : .88 + .42*Math.sin(t*a.speed+i);
    o.position.set(a.x + .33*Math.sin(t * a.speed+i*2), h, a.z+.21*Math.sin(t*.94+i));
    o.rotation.set(maple ? t*.56 : 0,maple ? t*.96+i : 0,Math.sin(i+t)*1.4);
    o.scale.setScalar(a.size * (snow || maple ? Math.min(phase*6,(1-phase)*6,1) : flicker));
  });
}

// The 7paws animation clock owns both the skeleton and the island. No competing
// RAF, renderer or second cat. The HUD also uses this clock in aquarium mode.
export function createStage(host, prefs, engine, onFrame, afterDraw) {
  const scene = new T.Scene(), world = group(scene);
  const camera = new T.OrthographicCamera(-5,5,4,-4,.05,90);
  const angle = .535, center = .86;
  camera.position.set(0,center+18*Math.sin(angle),18*Math.cos(angle));
  camera.lookAt(0,center,0);
  const mat = new T.MeshBasicMaterial({ vertexColors:true, side:T.DoubleSide });
  const sky = new T.AmbientLight(0xffffff,.86);
  const sun = new T.DirectionalLight(0xfffaf4,.51);
  sun.position.set(-3.2,5.2,6.8);
  scene.add(sky,sun);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = {x:0,y:0}, pointerRay = new T.Raycaster(), pos = point();
  const surface = new T.Plane(point(0,1,0),0);
  let tank, land, water, air, landmarks, season, angler, width, height;
  const show = showcase(() => angler.api.notifyActivity());
  let facing = 0, rotation = 0, tick = 0, zoom = 1;
  let guide = null, settling = false, rise = 0;
  function rebuild() {
    if (land) disposeTree(land);
    season = seasonFor(engine.islandId);
    land = group(world);
    addPond(land,mat,season);
    landmarks = landscape(land,mat,season);
    water = waterLife(land,mat,season);
    air = weather(land,mat,season);
    air(0);
    landmarks.twinkle?.(0);
    rotation = 0;
    facing = world.rotation.y = 0;
  }
  function resize(w,h) {
    width = w;
    height = h;
    const aspect = w/Math.max(1,h);
    const u = Math.max(8.97,10.75/aspect);
    camera.top = u/2;
    camera.bottom = -u/2;
    camera.right = u*aspect/2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }
  function render(renderer,cat,ms,dt) {
    if (!angler) return;
    const t = tick = ms*.001;
    if (!onFrame(dt,ms)) return;
    const c = renderer.domElement;
    if (tank) {
      const moving=tank.render(renderer,dt,guide,pointer,reduced.matches,zoom);
      afterDraw(c,ms,moving,settling && !moving);
      settling=moving;
      return;
    }
    if (c.width !== width || c.height !== height) resize(c.width,c.height);
    if (season.id !== engine.islandId) rebuild();
    const goal = rotation + (reduced.matches ? 0 : pointer.x*.043);
    facing += (goal-facing) * (1-Math.exp(-dt*8));
    world.rotation.y = facing + show.angle(ms);
    world.position.y = reduced.matches ? 0 : .038 * Math.sin(t*1.44);
    const span = camera.right-camera.left;
    // At side angles tall trees and peaks move behind the pond. Keep some
    // headroom without shrinking the standard front view.
    const fit = zoom * (1-.065*(1-Math.cos(world.rotation.y))*.5);
    const scale = guide ? Math.min(fit, zoom*span*guide.space/10.05,
      zoom*(camera.top-camera.bottom)*guide.height/8.35) : fit;
    const offset = guide ? span*(guide.center-.5) : 0;
    const follow = reduced.matches ? 1 : 1-Math.exp(-dt*18);
    world.scale.setScalar(world.scale.x + (scale-world.scale.x)*follow);
    world.position.x += (offset-world.position.x)*follow;
    const liftView=(guide?.rise||0)*(camera.top-camera.bottom)/Math.cos(angle);
    rise += (liftView-rise)*follow;
    world.position.y += center * (1-world.scale.x) + rise;
    if (!reduced.matches) {
      landmarks.twinkle?.(t);
      air(t);
    }
    const {cast,lift,hook} = water.tick(t,engine);
    angler.tick(t,engine.state,cast,lift,engine.rodId,hook,pointer);
    angler.draw(renderer,scene,camera);
    const shifting = show.active || Math.abs(liftView-rise)>.018 || Math.abs(goal-world.rotation.y)>.009 ||
      Math.abs(scale-world.scale.x)>.006 || Math.abs(offset-world.position.x)>.032;
    afterDraw(c,ms,shifting,settling && !shifting);
    settling = shifting;
  }
  const active = () => show.active || !reduced.matches && !tank && guide?.rise>0 && !engine.autoMode &&
    (engine.state==='BITE' || (engine.state==='WAITING' && !engine.full && !engine.pending));
  angler = createAngler(host,world,mat,prefs,render,active);
  if (!angler) {
    mat.dispose();
    return null;
  }
  try { rebuild(); }
  catch (e) {
    angler.api.destroy();
    disposeTree(world);
    mat.dispose();
    throw e;
  }
  return {
    setCat:angler.setCat,
    pause(paused) { angler.api.setPreviewPaused(paused); },
    setScale(s) { zoom = clamp(s,.6,1); },
    setTank(visible) {
      if (visible && !tank) tank=createExhibit(engine);
      if (!visible && tank) {tank.dispose();tank=null;}
      settling=true;
    },
    feed() {tank?.feed();},
    cast() {
      if (engine.cast()) water.aim(engine,tick);
    },
    look(x,y) { pointer.x = clamp(x,-1,1); pointer.y = clamp(y,-1,1); },
    showcase() { if (!tank) show.start(); },
    rotate(delta) { if (tank) return tank.rotate(delta); rotation += delta; },
    reset() {
      if (tank) return tank.reset();
      const yaw=facing;
      facing=Math.atan2(Math.sin(yaw),Math.cos(yaw));
      rotation = 0;
    },
    guide(bounds) { guide = bounds; },
    pet() { angler.api.slowBlink(); },
    tap(x,y) {
      if(tank) return tank.tap(x,y);
      pointerRay.setFromCamera({x,y:-y},camera);
      surface.constant = -world.position.y;
      if (pointerRay.ray.intersectPlane(surface,pos)) {
        world.worldToLocal(pos);
        if (water.touch(pos.x,pos.z,tick,engine)) return;
      }
      angler.api.slowBlink();
    },
    dispose() {
      tank?.dispose();
      angler.api.destroy();
      disposeTree(world);
      mat.dispose();
    }
  };
}

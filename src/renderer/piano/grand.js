import { piece, group, clamp, blend, TAU } from '../fishing/shapes.js';
import { arc, block, brass, gold, turn, pawPrint } from '../kitchen/craft.js';

const T=window.THREE;
const ink='#181924', lacquer='#28283b', reflection='#464761', goldEdge='#f5cd81', bronze='#b47447';
const felt='#af3f49', ivory='#fff5de';
const keysWhite=21, step=.163, from=48;
const black=new Set([1,3,6,8,10]);

// A shallow grand. The curved bent side and the brass bead follow the
// same outline. Keep the keyboard exposed from the desktop camera angle.
function rim(y,scale) {
  const p=new T.Shape();
  p.moveTo(-1.93,.97);
  p.lineTo(1.93,.97);
  p.bezierCurveTo(1.98,1.51,1.70,1.66,1.29,1.67);
  p.bezierCurveTo(.42,1.67,.38,2.36,-.67,2.38);
  p.bezierCurveTo(-1.54,2.39,-1.98,2.01,-1.93,.97);
  return p.getPoints(20).slice(0,-1).map(v=>[v.x*scale,y,1.33+(v.y-1.33)*scale]);
}
function leg(s,x,z) {
  turn(s,x,z,[
    [-.35,0,brass],[-.35,.086,bronze],[-.32,.095,gold],[-.254,.077,brass,.56],
    [-.237,.069,bronze],[-.2,.069,gold],[.338,.123,lacquer,.26],
    [.361,.137,ink],[.398,.137,brass,.36],[.408,.125,gold],[.49,.129,ink],
    [.54,.155,lacquer,.17],[.562,.155,brass],[.58,.158,ink]
  ],22);
  s.blob([x,-.372,z],[.084,.063,.069],ink,-1);
}
function soundBoard(s) {
  const layers=[
    [.552,.972,ink],[.576,.997,bronze],[.617,.997,brass],[.629,.995,goldEdge],
    [.668,1,ink],[.92,1,lacquer],[.954,1,reflection],[.972,1,bronze],
    [.993,1,goldEdge],[1.006,1,ink],[1.03,1.01,reflection],[1.062,1.01,ink],
    [1.075,.986,lacquer],[1.078,.926,reflection],[1.079,.916,brass],[1.08,.90,ink]
  ];
  let prev;
  for(const [h,size,tint] of layers){
    const next=rim(h,size);
    if(!prev)s.fan([0,h,1.19],next,ink);
    else s.band(prev,next,tint,.19);
    prev=next;
  }
  s.fan([0,1.075,1.19],prev,ink);
  // Thin strings over amber spruce and a cast frame, under the open grille.
  const bridge=arc(45,t=>[-1.64+3.32*t,1.10,1.28+.80*Math.exp(-(((t-.305)*3.3)**2))]);
  s.tube(bridge,.024,bronze,8);
  for(let j=0;j<46;j++){
    const [x,,z]=bridge[j];
    s.pole([x,1.087,1.142],[x,1.088,z],.007,j%3?brass:goldEdge,.005,5);
    if(j%2===0)s.blob([x,1.096,z-.015],.019,gold,0);
    if([0,11,27,45].includes(j))s.pole([x,1.106,1.14],[x,1.118,z],.042,bronze,.027);
  }
  for(let k=0;k<3;k++) {
    const curve=bridge.map(([x,y,z])=>[x,y+.012,z-.08-k*.024]).slice(1,43);
    s.tube(curve,k===1?.013:.006,k===1?brass:bronze);
  }
  // Short inlaid flourishes and the paw crest on the front.
  for (const d of [-1,1]) {
    s.tube(arc(14,t=>[-.67+d*(.18+t*.26),.807,2.389-(t+.34)**2*.045]),.008,brass);
    s.blob([-.67+d*.207,.807,2.382],[.032,.032,.014],gold,1);
  }
  pawPrint(s,-.67,.802,2.39,.143,goldEdge);
}
function furniture(s) {
  // Stitched velvet stool and its rails are visible in the 360 degree view.
  for(const x of [-.56,.56])for(const z of [-1.19,-.39]){
    s.pole([x,-.391,z],[x,.023,z],.052,ink,.073);
    s.pole([x,-.402,z],[x,-.325,z],.059,brass,.059);
  }
  block(s,0,.008,-.77,1.56,.143,1.14,.16,ink);
  block(s,0,.073,-.77,1.52,.045,1.10,.135,brass);
  block(s,0,.144,-.77,1.56,.161,1.12,.175,'#8f3646',.068);
  for(const x of [-1.694,1.694])leg(s,x,.535);
  leg(s,-.70,1.996);
  soundBoard(s);
}
function cabinet(s) {
  block(s,0,.592,.676,3.858,.155,.937,.057,ink);
  block(s,0,.668,.681,3.87,.046,.949,.04,brass);
  block(s,0,.798,.677,3.85,.231,.946,.062,lacquer);
  block(s,0,.902,.69,3.444,.052,.876,.016,ink);
  for(const d of [-1,1]) {
    block(s,d*1.82,.99,.677,.213,.241,.951,.065,ink);
    block(s,d*1.82,1.106,.69,.215,.038,.939,.064,reflection);
    s.pole([d*1.814,1.129,.34],[d*1.814,1.129,.96],.012,brass);
    s.disc(d*1.815,1.131,.367,.032,.032,gold);
    s.pole([d*.193,.65,.71],[d*.174,-.18,.68],.028,bronze);
    s.pole([d*.36,.573,.922],[d*.174,-.139,.71],.017,ink);
  }
  block(s,0,-.184,.704,.547,.128,.185,.035,lacquer);
  for(const x of [-.148,0,.148]){
    s.pole([x,-.196,.758],[x,-.285,.362],.034,brass);
    s.blob([x,-.283,.362],[.056,.036,.107],goldEdge,-1);
  }
  block(s,0,1.034,1.038,3.449,.065,.071,.017,felt);
}

// A slim concert rail replaces the deep soundboard in a head-on close-up.
// The keys, their pivots, ray targets and press animation stay the same.
function footlight(s) {
  block(s,0,.989,.253,3.56,.147,.122,.031,ink);
  block(s,0,1.061,.287,3.57,.022,.097,.02,goldEdge);
  block(s,0,.797,1.136,3.87,.251,.154,.045,ink);
  block(s,0,.945,1.132,3.87,.066,.161,.046,reflection);
  block(s,0,.975,1.14,3.861,.019,.158,.034,goldEdge);
  block(s,0,.693,1.146,3.86,.021,.148,.036,brass);
  for(const side of [-1,1]){
    for(const y of [.793,.829]){
      s.pole([side*.198,y,1.217],[side*1.729,y,1.217],.008,brass);
    }
    s.blob([side*1.78,.808,1.217],[.027,.032,.017],goldEdge,1);
  }
  pawPrint(s,0,.819,1.222,.115,goldEdge);
}

// Two instanced meshes support independent presses, highlights and ray-picking.
function keyGroup(root,material,sharp,keys,unit) {
  const proto=piece(root,material,s=>{
    const size=sharp?unit*.56:unit-.009,len=sharp?.426:.751;
    block(s,0,0,0,size,sharp?.121:.095,len,.016,'#ffffff',.009);
    if(!sharp) s.box([0,.032,-.32],[size*.94,.019,.073],'#fffbef');
  });
  root.remove(proto);
  const mesh=new T.InstancedMesh(proto.geometry,material,keys.length);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  root.add(mesh);
  const anchor=new T.Object3D();
  const bright=new T.Color(sharp?'#f19152':'#ffcd64'),base=new T.Color(sharp?'#22212c':ivory);
  const tint=new T.Color();
  function push(k,i,depth){
    anchor.position.set(k.x,k.y-depth*.038,k.z);
    anchor.rotation.x=-depth*(sharp?.066:.052);
    anchor.updateMatrix();
    mesh.setMatrixAt(i,anchor.matrix);
    mesh.setColorAt(i,tint.copy(base).lerp(bright,depth));
  }
  keys.forEach((k,i)=>push(k,i,0));
  mesh.userData.keys=keys;
  return {
    mesh,
    update(ms){
      let dirty=false;
      keys.forEach((key,i)=>{
        const t=ms-key.when;
        const depth=t<0 ? 0 : clamp(Math.min(t/27,1-(t-88)/201),0,1);
        if(depth!==key.depth){key.depth=depth;push(key,i,depth);dirty=true;}
      });
      if(dirty){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}
    }
  };
}

export function grand(parent,mat) {
  const root=group(parent);
  const furnitureMesh=piece(root,mat,furniture);
  const railMesh=piece(root,mat,footlight);
  railMesh.visible=false;
  piece(root,mat,cabinet);
  function register(first,octaves){
    const white=octaves*7;
    const unit=step*keysWhite/white;
    const all=[],ivories=[];
    let w=0;
    for(let midi=first;midi<first+12*octaves;midi++){
      const sharp=black.has(midi%12);
      const key={midi,sharp,when:-1000,depth:0,
        x:(w-(white-1)/2-(sharp?.5:0))*unit,y:sharp?1.041:.953,z:sharp?.79:.634};
      all.push(key);
      if(!sharp){ivories.push(key);w++;}
    }
    const batches=[true,false].map(sharp=>keyGroup(root,mat,sharp,all.filter(k=>k.sharp===sharp),unit));
    const meshes=batches.map(g=>g.mesh);
    return {
      set(visible,concert){
        for(const m of meshes)m.visible=visible;
        for(const k of all) {
          if(k.sharp)k.z=concert?.554:.79;
          k.when=-1000;k.depth=-1;
        }
      },
      meshes,batches,
      strike(midi,ms,lanePosition){
        while(midi<first)midi+=12;
        while(midi>=first+12*octaves)midi-=12;
        // The extra octaves extend the case to the edges of the rail. Place
        // the lead on a reachable ivory so a paw strikes the lit key even
        // at the two outside lanes, without stretching the cat's arms.
        let key=all[midi-first];
        if(lanePosition!=null){
          const x=clamp((lanePosition-.5)*3.26,-1.29,1.29);
          const index=Math.round((white-1)*.5+x/(unit*root.scale.x));
          key=ivories[clamp(index,0,white-1)];
        }
        key.when=ms;
        return key;
      }
    };
  }
  const standard=register(from,3),wide=register(from-12,5);
  let active=standard;
  return {
    strike(midi,ms,lanePosition){return active.strike(midi,ms,lanePosition);},
    frame(concert,width,staff){
      active=concert&&staff?wide:standard;
      standard.set(standard===active,concert);wide.set(wide===active,concert);
      furnitureMesh.visible=!concert;
      railMesh.visible=concert;
      root.scale.x=concert?width/3.87:1;
      return root.scale.x;
    },
    update(ms){for(const batch of active.batches)batch.update(ms);},
    pick(ray){
      const h=ray.intersectObjects(active.meshes,false)[0];
      return h?.object.userData.keys[h.instanceId]?.midi;
    }
  };
}

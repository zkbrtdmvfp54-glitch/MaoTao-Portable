import { group, piece, point, clamp, disposeTree, TAU, randomSequence } from '../fishing/shapes.js';
import { brass, gold, cream, iron, teal, wood, block, turn, rim, arc, pawPrint, saucer, bowl } from './craft.js';

const {sin,cos}=Math;
const bean='#66341e',silver='#c3d6cf',mint='#7fc1ac',deep='#265451',choc='#432521';
function beans(s,x,y,z,spread,n) {
  const rnd=randomSequence(171);
  for(let i=0;i<n;i++) {
    const a=i*2.398,r=spread*Math.sqrt((i+.55)/n);
    const p=[x+r*cos(a),y+.078*(1-r/spread)+rnd()*.023,z+r*sin(a)];
    s.blob(p,[.061,.036,.042],i%2?bean:'#8f4930',1,a);
    s.tube([[-.041,.021],[0,.038],[.045,.021]].map(([u,v])=>[p[0]+u*cos(a),p[1]+v,p[2]-u*sin(a)]),.006,choc,4);
  }
}
function espresso(s) {
  const x=-1.413;
  block(s,x,.721,.711,1.57,.135,1.265,.176,deep);
  block(s,x,.878,.705,1.488,.218,1.235,.171,teal);
  block(s,x,.982,.889,1.489,.043,.906,.143,brass);
  block(s,x,1.339,.426,1.473,.875,.739,.185,deep);
  block(s,x,1.436,.822,1.248,.856,.059,.029,silver);
  for(let i=-6;i<=6;i++)block(s,x+.098*i,1.011,1.063,.048,.031,.472,.019,iron);
  // Pressed sheet-metal case with a thin gold pinstripe and cup rail.
  block(s,x,1.829,.618,1.657,.583,1.194,.232,teal,.093);
  block(s,x,1.606,.616,1.691,.061,1.203,.226,brass);
  block(s,x,2.143,.618,1.623,.117,1.172,.211,mint,.045);
  block(s,x,2.205,.604,1.516,.043,1.027,.182,iron);
  for(const k of [-1,1]){
    s.tube([[x+k*.712,2.204,.256],[x+k*.712,2.35,.256],[x+k*.712,2.35,.915],[x+k*.712,2.204,.915]],.022,brass,8);
    const u=x+k*.532;
    for(const [z,r,tone] of [[1.208,.119,brass],[1.242,.089,iron],[1.324,.079,wood]])
      s.pole([u,1.859,z],[u,1.859,z+.067],r,tone,r,20);
    s.box([u,1.889,1.395],[.013,.056,.009],cream,[0,0,-.416]);
  }
  for(const [z,r,tone] of [[1.211,.214,iron],[1.224,.197,brass],[1.247,.165,cream]])s.pole([x,1.866,z],[x,1.866,z+.034],r,tone,r,36);
  for(let i=0;i<11;i++){
    const a=-.364+3.871*i/10;
    s.pole([x+.118*cos(a),1.866+.118*sin(a),1.289],[x+.147*cos(a),1.866+.147*sin(a),1.289],.007,i<3?'#ae382d':iron,.007,5);
  }
  s.tube([[x+.527,1.573,1.123],[x+.656,1.307,1.225],[x+.841,1.309,1.315],[x+.883,1.172,1.357]],.031,silver,10);
  for(const k of [-1,1]){
    const u=x+k*.288;
    turn(s,u,1.059,[[1.346,0,iron],[1.346,.042,iron],[1.423,.048,brass],[1.434,.172,brass],[1.539,.191,silver,.42]],20);
    s.pole([u,1.482,1.102],[u+k*.122,1.437,1.485],.047,iron,.067,10);
    bowl(s,u,2.224,.565,.216,cream,'#dfc9a1');
    rim(s,u,2.365,.565,.218,.016,cream,18);
    s.tube(arc(15,t=>[u+k*(.174+.119*sin(t*Math.PI)),2.303+.053*cos(t*Math.PI),.565]),.019,cream,7);
  }
  // A swan-neck pipe carries the shot to the mug on the centre mat.
  s.tube([[-.68,1.753,.714],[-.334,1.753,.714],[-.187,1.753,.815],[-.135,1.753,.936],[-.135,1.648,1]],.057,brass,12);
  turn(s,-.135,1,[[1.554,0,iron],[1.554,.087,iron],[1.593,.142,brass],[1.681,.143,silver,.534],[1.693,.074,brass]],24);
  for(const i of [-1,1])s.pole([-.135+.059*i,1.585,1],[-.135+.059*i,1.505,1],.024,iron);
}
function grinder(s){
  const x=1.524,z=.613;
  block(s,x,.726,z,1.104,.143,1.021,.098,'#7e3d27');
  block(s,x,.992,z,1.02,.48,.974,.094,'#bb6b39');
  block(s,x,1.238,z,1.117,.108,1.079,.12,'#7a4226');
  block(s,x,.994,1.114,.844,.351,.066,.029,'#723c25');
  block(s,x,.991,1.161,.759,.279,.052,.019,'#db8e50');
  s.pole([x,1.009,1.143],[x,1.009,1.268],.059,brass,.053,14);
  s.blob([x,1.009,1.258],[.099,.097,.055],gold,2);
  turn(s,x,z,[[1.29,0,iron],[1.291,.368,iron],[1.383,.356,brass,.348],[1.427,.231,brass,.451],
    [1.493,.205,wood],[1.581,.302,brass,.482],[1.792,.461,brass,.483],[1.838,.475,gold],[1.87,.443,wood],[1.781,.352,choc],[1.739,0,choc]],36);
  beans(s,x,1.806,z,.397,58);
  s.pole([x,1.748,z],[x,2.022,z],.057,iron,.052,14);
  s.blob([x,2.04,z],[.092,.079,.091],gold,2);
  // Two buttery croissants and a saucer of freshly roasted beans.
  saucer(s,-1.85,1.01,1.32,.325,cream);
  for(let j=-1;j<=1;j+=2){
    for(let i=-3;i<=3;i++){
      const a=.471*i;
      s.blob([ -1.85+sin(a)*.178,1.133+.056*cos(a)+.042*j,1.304+j*.098+.063*(1-cos(a))],
        [.049,.088-.014*Math.abs(i),.081-.013*Math.abs(i)],i%2?'#df862a':'#f8ba5a',2,[.024,.116,-.412*i]);
    }
  }
  bowl(s,1.045,.654,1.326,.305,'#3f7b77',bean);
  beans(s,1.045,.859,1.326,.241,25);
  for(let i=0;i<3;i++)s.blob([1.649+i*.118,.7,1.408+.034*cos(i*4)],[.073,.052,.047],bean,2,i*.5);
}
function cup(s,hue) {
  saucer(s,0,0,0,.637,hue);
  turn(s,0,0,[[.068,0,hue],[.069,.249,hue],[.117,.255,hue],[.165,.342,hue],
    [.248,.414,hue,.116],[.364,.467,hue,.167],[.571,.474,hue,.211],
    [.589,.464,cream],[.589,.429,cream],[.327,.407,'#f0d8be'],[.164,.268,'#e0c8ac'],[.14,0,cream]],44);
  rim(s,0,.581,0,.458,.016,cream,40);
  pawPrint(s,0,.364,.469,.149,cream);
  s.tube(arc(24,u=>[.441+.223*sin(u*Math.PI),.374+.144*cos(u*Math.PI),0]),.053,hue,11);
}
function pitcher(s) {
  turn(s,0,0,[[0,0,silver],[.016,.231,deep],[.057,.248,teal,.179],[.42,.199,teal,.186],
    [.449,.221,silver,.7],[.452,.201,cream],[.417,.195,cream],[.413,0,cream]],32);
  const p=[-.319,.484,0];
  s.tri(p,[-.18,.448,.122],[-.18,.448,-.122],cream);
  for(const k of [-1,1])s.tri(p,[-.18,.448,.122*k],[-.205,.24,0],silver);
  s.tube(arc(14,u=>[.204+.173*sin(u*Math.PI),.236+.156*cos(u*Math.PI),0]),.029,brass,8);
  pawPrint(s,0,.224,.221,.094,cream);
}
function crema(s,art) {
  const milk='#fff1d2';
  if(art==='paw'){
    s.disc(0,.001,.071,.14,.105,milk);
    for(let j=-1;j<=1;j++)s.disc(j*.154,.003,-.139+.067*j*j,.057,.072,milk,j*.47);
  }else if(art==='heart'){
    const p=arc(64,u=>{
      const a=TAU*u;
      return [.258*sin(a)**3,.004,-.017*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))];
    });
    s.fan([0,.003,0],p,milk);
    s.tube(arc(24,u=>[.282*cos(u*TAU),.003,.281*sin(u*TAU)]),.008,milk,5);
  }else if(art==='leaf'){
    for(const k of [-1,1])for(let j=0;j<5;j++)s.disc(k*(.119-.018*j),.002,.138-.073*j,.121-j*.014,.029,milk,k*.39);
    s.tube([[0,.004,-.231],[0,.004,0],[0,.004,.261]],[.026,.016,.003],milk,7);
  }else if(art==='lattice'){
    s.disc(0,.004,0,.341,.341,milk,0,40);
    for(const k of [-1,1])for(let j=-2;j<=2;j++)s.tube([[-.204,.008,.085*j+k*.132],[.204,.008,.085*j-k*.132]],.012,'#a1542c',6);
  }else if(art==='ice'){
    for(let j=0;j<6;j++)block(s,.218*cos(j*1.047),.013,.213*sin(j*1.047),.143,.089,.139,.029,j%2?'#e6caa7':'#bfa483');
  }else s.tube(arc(96,u=>[.304*u*cos(u*TAU*3),.003,.304*u*sin(u*TAU*3)]),.016,milk,7);
}
// Share the handle, glaze, espresso and patterned foam with the recipe atlas.
export function drink(mug,mat,recipe) {
  const cupGroup=group(mug);
  piece(cupGroup,mat,s=>cup(s,recipe.cup));
  const water=piece(cupGroup,mat,s=>s.disc(0,0,0,.426,.426,'#633415',0,44));
  const foam=piece(cupGroup,mat,s=>{
    s.disc(0,0,0,.426,.426,recipe.cream,0,44);
    rim(s,0,.001,0,.408,.013,'#f2c88b',44);
    for(let i=0;i<12;i++)s.disc(.368*cos(i*2.4),.003,.368*sin(i*2.4),.005+i*.0007,.009,'#ffe2aa');
  });
  const art=piece(cupGroup,mat,s=>crema(s,recipe.art));
  return {cupGroup,foam,water,art};
}

export function createCafe(parent,mat) {
  const world=group(parent);
  piece(world,mat,s=>{espresso(s);grinder(s);});
  const crank=piece(world,mat,s=>{
    s.pole([0,0,0],[-.532,.04,0],.031,brass,.043,10);
    s.pole([-.532,.019,0],[-.532,.19,0],.033,iron);
    s.blob([-.532,.187,0],[.117,.089,.094],wood,-1);
  },[1.524,2.033,.613]);
  const dial=piece(world,mat,s=>{
    s.pole([0,0,0],[0,.118,0],.013,'#bf3827',.005,7);
    s.blob([0,0,.009],.021,iron,2);
  },[-1.413,1.866,1.299]);
  const jug=piece(world,mat,pitcher),mug=group(world,[-.117,.663,1.125]);
  const shot=piece(world,mat,s=>{
    for(const x of [-.056,.056])s.pole([x,0,0],[x,1,0],.019,'#7d391b',.013,8);
  },[-.135,1.525,1]);
  const stream=color=>piece(world,mat,s=>s.pole([0,0,0],[0,1,0],.029,color,.022,10));
  const milk=stream(cream),iced=stream('#bfe8ee');
  const origin=point(),tip=point(),end=point(),direction=point(),up=point(0,1,0);
  let recipe,cupGroup,foam,water,art,tilt=0;
  function tick(round,t,left,right,rig,dt,spin){
    if(recipe!==round.recipe.id) {
      if(cupGroup)disposeTree(cupGroup);
      recipe=round.recipe.id;
      ({cupGroup,foam,water,art}=drink(mug,mat,round.recipe));
    }
    const coffee=round.phase>1?1:round.brewing?round.marker:0;
    const pouring=round.phase===2,done=round.done;
    const fill=done?1:pouring?round.progress:0;
    // Rest the pitcher upright between bursts of typing. The milk level,
    // artwork and stream must all stop together when the user pauses.
    const target=round.finishing?1-clamp((round.clock-round.last)/.46,0,1):
      pouring&&fill>0?1-clamp((round.clock-round.lastStroke-.36)/.44,0,1):0;
    tilt+=(target-tilt)*(1-Math.exp(-dt*9));
    const pour=clamp((tilt-.45)/.55,0,1);
    const h=.214+.154*coffee+.193*fill;
    const handle=round.phase===0?.68*sin(spin*1.15):0;
    crank.rotation.y+=(handle-crank.rotation.y)*(1-Math.exp(-dt*(round.phase===0?12:3)));
    dial.rotation.z=1.702-3.07*coffee;
    const rise=done?clamp(round.age/.478,0,1):0;
    const lift=rise*rise*(3-2*rise);
    mug.position.set(-.117,.668+lift*(.54+.016*sin(t*2)),1.083+lift*.292);
    mug.rotation.x=.032+.635*lift;
    water.visible=coffee>0;water.position.y=h;
    foam.visible=coffee>.05;foam.position.y=h+.004;
    foam.scale.setScalar(.191+.799*Math.min(1,coffee+fill));
    art.position.y=h+.012;
    art.visible=fill>.015;art.scale.setScalar(Math.sqrt(fill));
    shot.visible=round.brewing;
    shot.scale.y=mug.position.y+h-1.532;
    jug.visible=pouring;
    const cold=round.recipe.art==='ice';
    milk.visible=pouring&&!cold&&pour>0;
    iced.visible=pouring&&cold&&pour>0;
    if(jug.visible){
      jug.rotation.z=.106+tilt*1.25;
      jug.position.set(.514+tilt*.118*sin(spin*2),1.674-(1-tilt)*.35,1.095);
      tip.set(-.314,.472,0).applyQuaternion(jug.quaternion).add(jug.position);
      const liquid=cold?iced:milk;
      liquid.position.copy(tip);
      end.set(-.113+.103*sin(spin*2),mug.position.y+h,1.091).sub(tip);
      liquid.quaternion.setFromUnitVectors(up,direction.copy(end).normalize());
      liquid.scale.set(pour,end.length(),pour);
      origin.set(.342,.233,0).applyQuaternion(jug.quaternion).add(jug.position);
    }else if(round.phase===0) {
      origin.set(-.532,.184,0).applyQuaternion(crank.quaternion).add(crank.position);
    }else if(done)origin.set(.655,.342,.121).applyQuaternion(mug.quaternion).add(mug.position);
    else origin.set(.561,1.232,.886);
    if(done){
      left.set(-.584,.116,0).applyQuaternion(mug.quaternion).add(mug.position)
        .sub(rig.base).multiplyScalar(1/rig.scale);
    }else left.set(-.685,1.281,1.536);
    right.copy(origin).sub(rig.base).multiplyScalar(1/rig.scale);
    if(!done)right.z-=.097;
    return {steam:coffee>.34&&round.recipe.art!=='ice',at:mug.position,y:h+.05,lookY:round.brewing?.041:0};
  }
  return {tick};
}

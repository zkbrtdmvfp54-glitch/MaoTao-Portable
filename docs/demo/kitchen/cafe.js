import { topping } from './toppings.js';
import { blend, group, piece, point, clamp, disposeTree, TAU, randomSequence } from '../fishing/fishing/shapes.js';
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
// Evaluate the cup profile at each point on the two handle sockets.
// A fixed-radius semicircle leaves its bottom end hanging off the tapered foot.
const porcelain=[[.068,0],[.069,.249],[.117,.255],[.165,.342],[.248,.414,.116],
  [.364,.467,.167],[.571,.474,.211]];
function cupRadius(y){
  for(let i=1;i<porcelain.length;i++){
    const [a,r0]=porcelain[i-1],[b,r1]=porcelain[i];
    if(y<=b)return r0+(r1-r0)*(y-a)/(b-a);
  }
  return porcelain.at(-1)[1];
}
function porcelainHandle(s,hue){
  let prev;
  for(let j=0;j<=32;j++){
    const t=j*Math.PI/32,c=cos(t),v=sin(t);
    const loop=Array.from({length:16},(_,k)=>{
      const a=k*TAU/16,r=.049+.011*c**8;
      const y=.37+(.131+r*cos(a))*c,z=r*sin(a);
      const joint=Math.sqrt(cupRadius(y)**2-z*z)-.009;
      // Sweep away from the curved wall, softening both roots at the joins.
      const x=joint*(1-v)+(.664+r*cos(a))*v;
      return [x,y,z];
    });
    if(prev)s.band(prev,loop,hue,.113);
    prev=loop;
  }
}
// Glaze the paw print onto the sloping wall. A flat badge would float
// away from the foot of the bowl at grazing viewing angles.
function glaze(s){
  function pad(x,y,w,h){
    const p=(u,v)=>{
      const r=cupRadius(v)+.0025;
      return [r*sin(u/.46),v,r*cos(u/.46)];
    };
    let inner;
    for(let j=1;j<=5;j++){
      const outer=Array.from({length:22},(_,k)=>{
        const t=k*TAU/22;
        return p(x+w*cos(t)*j/5,y+h*sin(t)*j/5);
      });
      if(inner)s.band(inner,outer,cream);
      else s.fan(p(x,y),outer,cream);
      inner=outer;
    }
  }
  pad(0,.339,.089,.061);
  for(let k=-1;k<=1;k++)pad(k*.091,.456-.028*k*k,.033,.037);
}
function cup(s,hue,gilt) {
  saucer(s,0,0,0,.637,hue);
  turn(s,0,0,[...porcelain.map(([y,r,shine])=>[y,r,hue,shine]),
    [.589,.464,cream],[.589,.429,cream],[.327,.407,'#f0d8be'],[.164,.268,'#e0c8ac'],[.14,0,cream]],44);
  rim(s,0,.581,0,.458,.016,gilt?gold:cream,44);
  if(gilt){
    rim(s,0,.539,0,cupRadius(.539),.007,brass,44);
    rim(s,0,.119,0,cupRadius(.119),.01,gold,44);
    rim(s,0,.073,0,.578,.008,gold,44);
  }
  glaze(s);
  porcelainHandle(s,hue);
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
// Low relief crema, built in cup space. The same mesh is used on the
// pitcher station, in the cat's paws and by the recipe atlas renderer.
function crema(s,art,base) {
  const milk='#fff6da',pink='#ea8c76',sides=[-1,1];
  const oval=(x,z,w,h,c=milk,a=0,y=.006)=>s.disc(x,y,z,w,h,c,a,26);
  const line=(coords,r=.013,c=milk,y=.009)=>s.tube(coords.map(([x,z])=>[x,y,z]),r,c,7);
  const polygon=(points,c=milk,y=.005)=>{
    const p=points.map(([x,z])=>[x,y,z]);
    s.fan([p.reduce((k,v)=>k+v[0],0)/p.length,y,p.reduce((k,v)=>k+v[2],0)/p.length],[...p,p[0]],c);
  };
  const radial=(n,f)=>{for(let i=0;i<n;i++)f(TAU*i/n);};
  const star=(x,z,r)=>polygon(Array.from({length:8},(_,j)=>{
    const a=j*TAU/8,d=j%2?r*.34:r;
    return [x+d*cos(a),z+d*sin(a)];
  }),milk,.018);
  if(art==='civet'){
    // Dark eye patches, a tapered blaze and a pale muzzle in the crema.
    const caramel='#db9b5f',ink='#37201b';
    for(const k of sides){
      oval(k*.176,-.147,.082,.099,milk,k*.49);
      oval(k*.176,-.147,.058,.072,choc,k*.49,.008);
      oval(k*.173,-.148,.032,.048,caramel,k*.49,.009);
    }
    oval(0,.02,.26,.201,milk,0,.011);
    oval(0,.008,.239,.179,caramel,0,.012);
    for(const k of sides){
      oval(k*.119,.02,.115,.076,choc,-k*.4,.014);
      oval(k*.118,-.069,.068,.023,milk,-k*.225,.015);
      oval(k*.099,.012,.032,.037,ink,0,.017);
      oval(k*.099-.009,.001,.012,.013,milk,0,.018);
      oval(k*.171,.106,.032,.014,pink,0,.016);
      star(k*.302,-.017,.039);
      oval(k*.275,.079,.012,.012,gold);
    }
    polygon([[0,-.154],[-.05,.086],[.05,.086]],milk,.019);
    oval(0,.119,.117,.092,milk,0,.02);
    oval(0,.091,.043,.028,ink,0,.021);
    for(const k of sides)line([[0,.107],[0,.134],[k*.029,.155],[k*.057,.141]],.006,choc,.023);
    for(let j=-2;j<=2;j++)oval(j*.069,.289-.01*j*j,.012,.012,gold);
  }else if(['kitten','bunny','bear','penguin'].includes(art)){
    const bunny=art==='bunny',penguin=art==='penguin';
    for(const k of sides){
      if(art==='kitten'){
        polygon([[k*.064,-.105],[k*.204,-.243],[k*.221,-.015]]);
        polygon([[k*.123,-.117],[k*.189,-.197],[k*.191,-.08]],pink,.008);
      }else if(art==='bear'){
        oval(k*.171,-.134,.092,.091);oval(k*.171,-.134,.049,.05,base,0,.008);
      }else if(bunny){
        oval(k*.087,-.147,.072,.174,milk,k*.195);
        oval(k*.087,-.162,.029,.102,pink,k*.195,.008);
      }
    }
    const z=bunny?.105:.041;
    if(penguin){
      oval(0,0,.274,.303,choc);
      for(const k of sides)oval(k*.078,.022,.119,.153,milk,0,.011);
      oval(0,.126,.194,.131,milk,0,.012);
    }else oval(0,z,.233,.175,milk,0,.011);
    for(const k of sides){
      oval(k*.09,z-.022,.024,.031,choc,0,.015);
      oval(k*.15,z+.035,.033,.018,pink,0,.015);
    }
    if(penguin)oval(0,z+.018,.054,.028,'#ed9b26',0,.016);
    else {
      oval(0,z+.02,.027,.019,bean,0,.016);
      for(const k of sides)line([[0,z+.023],[k*.025,z+.063],[k*.06,z+.05]],.008,bean,.016);
    }
  }else if(art==='rose'||art==='sakura'||art==='sunflower'){
    const rose=art==='rose',sakura=art==='sakura';
    radial(rose?7:sakura?5:12,a=>{
      const r=sakura?.17:.208;
      oval(r*sin(a),-r*cos(a),rose?.117:sakura?.092:.051,.132,milk,a+(rose?.7:0));
      if(sakura)oval(.124*sin(a),-.124*cos(a),.015,.058,pink,a,.009);
    });
    if(rose)line(arc(60,u=>[.169*u*cos(14*u),.169*u*sin(14*u)]),.019,base,.011);
    else oval(0,0,sakura?.056:.127,sakura?.056:.127,sakura?gold:bean,0,.014);
    if(!sakura&&!rose)radial(8,a=>oval(.088*sin(a),.088*cos(a),.014,.014,gold,0,.017));
  }else if(art==='moon'){
    oval(-.048,0,.246,.262);
    oval(.051,-.071,.221,.228,base,0,.012);
    star(.123,-.075,.097);star(.221,.103,.057);star(.034,-.205,.036);
  }else if(art==='swan'){
    for(let i=0;i<5;i++)oval(-.088,.122-i*.039,.183-.017*i,.047,milk,.23+i*.11);
    line([[.013,.151],[.146,.101],[.18,-.063],[.133,-.17],[.044,-.202],[-.029,-.16]],.025);
    oval(-.024,-.15,.053,.032);oval(-.079,-.146,.048,.012,gold);
    line([[-.19,.215],[0,.23],[.18,.213]],.009);
  }else if(art==='snow'||art==='comb'){
    radial(6,a=>{
      const xy=(d,w)=>[d*cos(a)-w*sin(a),d*sin(a)+w*cos(a)];
      if(art==='snow'){
        line([xy(0,0),xy(.318,0)],.016);
        for(const k of sides)for(const d of [.12,.208])line([xy(d,0),xy(d+.066,k*.064)],.012);
      }else{
        const hex=d=>line(arc(6,u=>xy(d+.098*cos(u*TAU+.524),.098*sin(u*TAU+.524))),.012);
        if(!a)hex(0);hex(.184);
      }
    });
  }else if(art==='fish'){
    oval(-.064,0,.21,.146);
    polygon([[.082,0],[.269,-.136],[.269,.136]]);
    oval(-.168,-.025,.034,.034,choc,0,.011);
    for(let j=0;j<2;j++)line([[-.061+j*.067,-.066],[-.019+j*.067,0],[-.061+j*.067,.066]],.014,base,.013);
    oval(-.281,-.133,.026,.026);oval(-.183,-.205,.042,.042);
  }else if(art==='bow'){
    for(const k of sides){
      oval(k*.148,-.058,.132,.099,milk,-k*.35);
      oval(k*.126,-.036,.067,.025,base,-k*.35,.009);
      line([[0,-.04],[k*.054,.073],[k*.155,.216]],[.017,.035,.055]);
    }
    oval(0,0,.076,.074,pink,0,.015);
  }else if(art==='palm'||art==='bamboo'||art==='fir'||art==='tulip'){
    if(art==='palm'){
      line([[-.06,.22],[0,.048],[.016,-.125]],[.041,.029,.017]);
      oval(0,.224,.19,.027);
      for(const k of sides)for(const f of [0,1])
        line([[.015,-.114],[k*.092,-.195+f*.085],[k*.179,-.211+f*.153],[k*.26,-.166+f*.2]],[.013,.038,.027,.002]);
    }else if(art==='bamboo'){
      line([[-.153,.245],[-.053,-.025],[.057,-.251]],.018);
      for(let j=0;j<4;j++)oval(-.109+j*.04+(j%2?-.067:.111),.15-j*.109,.127,.029,milk,j%2?.86:-.46);
    }else {
      line([[0,.266],[0,-.183]],.018);
      for(let j=0;j<3;j++)for(const k of sides)
        oval(k*(.09-.022*j),.093-.099*j,.144-.021*j,.042,milk,k*(art==='fir'?.48:-.51));
      if(art==='fir')star(0,-.234,.065);
      else oval(0,-.174,.063,.112);
    }
  }else if(art==='paw'){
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
  }else s.tube(arc(96,u=>[.304*u*cos(u*TAU*3),.003,.304*u*sin(u*TAU*3)]),.016,milk,7);
}
// Polished lip, foot and highlights stay visible even before the pour.
function glass(s,recipe){
  const hue=recipe.cup;
  saucer(s,0,0,0,.545,hue);
  turn(s,0,0,[[.062,0,hue],[.063,.311,hue],[.092,.323,cream],[.1,.32,hue]],32);
  rim(s,0,.59,0,.426,.018,'#fff8e6',44);
  for(const x of [-1,1]){
    s.pole([x*.306,.086,.061],[x*.419,.585,.062],.011,cream,.014,7);
    s.pole([x*.284,.21,.178],[x*.349,.512,.194],.012,'#fff9dd',.017,7);
  }
  if(['奶茶','冰茶','星冰乐'].includes(recipe.category)&&recipe.art!=='bamboo'){
    s.pole([.175,.218,-.15],[.37,.942,-.176],.026,hue,.026,9);
    s.pole([.323,.764,-.169],[.335,.812,-.171],.027,cream,.027,9);
  }
}
function layers(s,recipe){
  const c=recipe.cream,tea=recipe.category==='奶茶';
  turn(s,0,0,[[-.46,0,c],[-.46,.303,c],[-.34,.331,blend(c,bean,.39)],
    [-.321,.338,blend(c,cream,.21)],[-.136,.377,c],[-.111,.384,blend(c,cream,.24)],
    [-.012,.413,blend(c,cream,.1)],[0,.415,c]],42);
  if(tea)for(let i=0;i<16;i++){
    const a=i*TAU/16;
    s.blob([.289*sin(a),-.408+.039*(i%2),.289*cos(a)],.032,recipe.art==='taro'?'#92589b':'#522e27',1);
  }
}

// Share the handle, glaze, espresso and patterned foam with the recipe atlas.
export function drink(mug,mat,recipe) {
  const cupGroup=group(mug);
  const glassware=recipe.iced||recipe.category==='奶茶'&&recipe.art!=='bamboo';
  piece(cupGroup,mat,s=>glassware?glass(s,recipe):cup(s,recipe.cup,recipe.art==='civet'));
  if(glassware){
    const T=window.THREE;
    const wall=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.31,depthWrite:false});
    wall.userData.islandOwned=true;
    piece(cupGroup,wall,s=>turn(s,0,0,[[.091,.323,cream],[.589,.426,'#d4f4ff',.42]],42));
  }
  const water=piece(cupGroup,mat,s=>{
    if(glassware)layers(s,recipe);
    s.disc(0,0,0,.426,.426,glassware?recipe.cream:'#633415',0,44);
  });
  water.userData.glass=glassware;
  const foam=piece(cupGroup,mat,s=>{
    s.disc(0,0,0,.426,.426,recipe.cream,0,44);
    rim(s,0,.001,0,.408,.013,recipe.iced?'#f5e3c6':'#f2c88b',44);
    for(let i=0;i<12;i++)s.disc(.368*cos(i*2.4),.003,.368*sin(i*2.4),.005+i*.0007,.009,'#ffe2aa');
  });
  const drawn=['拿铁','特调咖啡'].includes(recipe.category)||recipe.art==='bamboo';
  const art=piece(cupGroup,mat,s=>drawn?crema(s,recipe.art,recipe.cream):topping(s,recipe));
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
    const tap=round.impact;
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
    const handle=round.phase===0?.82*sin(spin*1.33)+tap*.124:0;
    crank.rotation.y+=clamp((handle-crank.rotation.y)*(1-Math.exp(-dt*(round.phase===0?32:6))),-dt*3.53,dt*3.53);
    dial.rotation.z=1.702-3.07*coffee;
    const rise=done?clamp(round.age/.478,0,1):0;
    const lift=rise*rise*(3-2*rise)+.097*tap*rise;
    mug.position.set(-.117,.668+lift*(.54+.016*sin(t*2)),1.083+lift*.292);
    mug.rotation.x=.032+(water.userData.glass?.431:.715)*lift;
    water.visible=coffee>0;water.position.y=h;
    if(water.userData.glass){
      const f=clamp((h-.102)/.46,0,1);
      water.scale.set(.749+.251*f,f,.749+.251*f);
    }
    foam.visible=coffee>.05;foam.position.y=h+.004;
    foam.scale.setScalar(.191+.799*Math.min(1,coffee+fill));
    art.position.y=h+.012;
    art.visible=fill>.015;art.scale.setScalar(Math.sqrt(fill));
    shot.visible=round.brewing;
    shot.scale.x=shot.scale.z=1+tap*1.22;
    shot.scale.y=mug.position.y+h-1.532;
    jug.visible=pouring;
    const cold=round.americano||round.recipe.category==='冰茶';
    milk.visible=pouring&&!cold&&pour>0;
    iced.visible=pouring&&cold&&pour>0;
    if(jug.visible){
      jug.rotation.z=.106+tilt*1.25+tap*.173;
      jug.position.set(.514+tilt*.118*sin(spin*2),1.674-(1-tilt)*.35+.084*tap,1.095);
      tip.set(-.314,.472,0).applyQuaternion(jug.quaternion).add(jug.position);
      const liquid=cold?iced:milk;
      liquid.position.copy(tip);
      end.set(-.113+.103*sin(spin*2),mug.position.y+h,1.091).sub(tip);
      liquid.quaternion.setFromUnitVectors(up,direction.copy(end).normalize());
      liquid.scale.set(pour,end.length(),pour);
      origin.set(.342,.233,0).applyQuaternion(jug.quaternion).add(jug.position);
    }else if(round.phase===0) {
      origin.set(-.532,.184,0).applyQuaternion(crank.quaternion).add(crank.position);
    }else if(done)origin.set(water.userData.glass?.512:.655,.342,.121).applyQuaternion(mug.quaternion).add(mug.position);
    else origin.set(.561-.083*tap,1.232-.204*tap,.886+.071*tap);
    if(done){
      left.set(-.584,.116,0).applyQuaternion(mug.quaternion).add(mug.position)
        .sub(rig.base).multiplyScalar(1/rig.scale);
    }else left.set(-.685,1.281,1.536);
    right.copy(origin).sub(rig.base).multiplyScalar(1/rig.scale);
    if(!done)right.z-=.097;
    return {steam:coffee>.34&&!round.recipe.iced,at:mug.position,y:h+.05,accent:!done&&round.phase===0?origin:null,lookY:round.brewing?.041:0};
  }
  return {tick};
}

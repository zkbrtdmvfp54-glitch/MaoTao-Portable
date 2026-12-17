import { group, piece, point, clamp, disposeTree, TAU, instances } from '../fishing/fishing/shapes.js';
import { brass, gold, cream, iron, teal, wood, block, turn, rim, arc } from './craft.js';
import { food, groceries } from './food.js';

const {sin,cos}=Math;
const enamel='#b63723',copper='#ce6532',steel='#96b3bc';

function burner(s) {
  block(s,0,.718,.993,1.537,.147,1.21,.168,'#782819');
  block(s,0,.819,.993,1.604,.152,1.26,.188,enamel);
  block(s,0,.907,.993,1.499,.037,1.186,.179,iron);
  turn(s,0,.981,[[.911,.524,iron],[.959,.505,'#4f5255'],[.978,.416,'#80868b'],[.979,0,iron]]);
  rim(s,0,.973,.981,.412,.027,brass);
  for(let i=0;i<4;i++){
    const a=i*TAU/4+.776;
    s.box([.505*cos(a),1,.981+.505*sin(a)],[.306,.149,.082],'#39333b',-a);
  }
  for(const k of [-1,1]) {
    const x=.453*k;
    s.pole([x,.818,1.602],[x,.818,1.658],.098,brass,.098,20);
    s.pole([x,.818,1.658],[x,.818,1.709],.074,iron,.074,20);
    s.box([x,.849,1.712],[.018,.045,.012],cream,[0,0,k*.313]);
  }
  for(let j=-3;j<=3;j++)s.box([j*.061,.808,1.631],[.025,.094,.011],iron);
}
function ironPan(s){
  turn(s,0,0,[
    [0,0,iron],[0,.337,iron],[.067,.486,'#292933',.091],[.186,.616,'#32323d',.134],
    [.309,.726,'#1e2734',.125],[.418,.788,'#425365',.32],[.459,.809,copper,.53],
    [.47,.798,gold,.47],[.46,.769,steel,.459],[.409,.749,'#454455',.18],
    [.287,.661,'#3e3843',.181],[.162,.537,'#3e3941',.174],[.081,.334,'#302e34',.083],[.059,0,'#302b32']
  ],60);
  s.disc(0,.076,0,.319,.319,'#815326',0,32);
  rim(s,0,.423,0,.791,.014,brass,56);
  // Rear grip and a smaller loop handle on the opposite rim.
  const grip=[[.474,.323,-.493],[.584,.41,-.592],[.684,.457,-.709],[.889,.519,-.871]];
  s.tube(grip,[.058,.068,.063,.067],[steel,steel,brass,wood],14);
  s.blob(grip[3],.067,wood,2);
  const loop=arc(17,u=>[-.707-.268*sin(u*Math.PI),.382+.1*sin(u*Math.PI),.224-.448*u]);
  s.tube(loop,.043,steel,10);
  for(const k of [-1,1])s.blob([-.689,.387,k*.211],.049,brass,1);
  for(let j=0;j<12;j++){
    const a=j*TAU/12;
    s.blob([.753*cos(a),.424,.753*sin(a)],.019,'#dad4bf',1);
  }
}
function spatula(s) {
  s.pole([0,0,0],[0,.447,0],.047,'#804429',.05,12);
  s.pole([0,.379,0],[0,.447,0],.051,brass,.052,12);
  s.pole([0,.447,0],[0,.866,0],.024,steel,.037,10);
  s.blob([0,-.011,0],[.049,.054,.049],'#944c2e',2);
  s.blob([0,.923,0],[.142,.174,.034],'#9bb6be',-1,[.084,0,0]);
  s.blob([0,.961,-.013],[.122,.109,.028],'#dce5df',2);
  s.tube([[-.14,.958,0],[-.104,1.065,.008],[.093,1.065,.008],[.144,.949,0]],.013,cream,7);
}

export function createWok(parent,mat) {
  const world=group(parent);
  piece(world,mat,s=>{
    burner(s);groceries(s);
    // Glazed utensil pot with two pairs of chopsticks.
    turn(s,-1.951,-.702,[[.605,0,teal],[.605,.149,teal],[1.075,.208,teal,.121],[1.084,.208,cream],[1.079,0,'#3c463b']],24);
    for(let j=0;j<6;j++){
      const a=TAU*j/6;
      s.pole([-1.951,.756,-.702],[-1.951+.232*cos(a),1.598-.117*(j%2),-.702+.214*sin(a)],.012,wood,.023,8);
    }
  });
  const heat=group(world);
  const flames=instances(heat,mat,22,s=>{
    s.blob([0,.071,0],[.052,.127,.054],'#ff7f16',1);
    s.blob([.012,.065,.014],[.039,.105,.046],'#ffdb42',1);
    s.blob([0,0,0],[.049,.061,.054],'#72bdfb',1);
  });
  const pan=group(world,[0,.996,.957]);
  const pot=piece(pan,mat,ironPan),tool=piece(world,mat,spatula);
  const down=point(0,1,0),aim=point(),edge=point();
  let recipe,meal,serve,stir=0;
  function tick(round,t,left,right,rig,dt,turn) {
    if(recipe!==round.recipe.id) {
      if(meal)disposeTree(meal);
      recipe=round.recipe.id;
      meal=group(pan);
      serve=food(meal,mat,round.recipe);
    }
    const stirring=round.phase===1,done=round.done;
    const q=clamp((round.clock-round.toss)/.732,0,1);
    const flick=sin(q*Math.PI)*sin(q*TAU+.737);
    const rock=sin(q*Math.PI)*.282;
    const {scale,base}=rig;
    const tap=round.impact;
    stir+=((stirring?1:0)-stir)*(1-Math.exp(-dt*10));
    const x=-cos(turn+.35),z=-sin(turn+.35);
    left.set(-.83+stir*(.254*x-.047),1.91+.17*stir*z,1.259+.087*stir*x);
    // Lift the spatula for each stroke, even during the time between drops.
    left.x+=tap*(stirring?.067:.166);
    left.y-=tap*(stirring?.172:.245);
    left.z+=tap*.088;
    const rise=done?clamp(round.age/.405,0,1):0;
    const lift=rise*rise*(3-2*rise)+.116*tap*rise;
    if(done){
      left.set(-.946,1.217+.31*lift,1.408+.539*lift);
      right.set(.946,1.217+.31*lift,1.408+.539*lift);
    }
    pot.visible=tool.visible=!done;
    const height=done?1.081+lift*.313+.021*sin(t*2):1.015+rock*.343+.054*tap;
    pan.rotation.set(done?.309*lift:.07-flick*.327,0,done?0:.046*stir*x-.056*tap);
    pan.position.set(0,height,done?1.154:.954-.08*flick);
    serve(round,t,turn);
    if(!done) {
      edge.set(-.412+stir*(.389*x+.412)+.3*tap,.267-.186*rock-.091*tap,-.154+stir*(.252*z+.154));
      edge.applyQuaternion(pan.quaternion).add(pan.position);
      const hold=aim.set(.865,.512,-.851).applyQuaternion(pan.quaternion).add(pan.position);
      right.copy(hold).sub(base).multiplyScalar(1/scale);
      right.z-=.096;
    }
    heat.visible=!done;
    if(!done)flames((o,i)=>{
      const a=i*TAU/22;
      o.position.set(.485*cos(a),.983,.957+.485*sin(a));
      o.scale.set(1,(.96+rock+tap*.85+.284*sin(t*22+i*6.02))*(round.phase===0?.63:1),1);
      o.rotation.set(.23*sin(a),a,.18*cos(t*8+a));
    });
    // Look up with the food's arc, without copying the pan's rapid wrist flick.
    return {steam:round.phase>0||round.count>0,at:pan.position,y:.399,lookY:-rock*.14};
  }
  function grip(rig){
    if(!tool.visible)return;
    rig.foot('L',tool.position);
    aim.copy(edge).sub(tool.position);
    tool.scale.y=Math.max(.521,aim.length()/1.026);
    tool.quaternion.setFromUnitVectors(down,aim.normalize());
  }
  return {tick,grip};
}

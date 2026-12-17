import { piece, group, randomSequence, TAU, clamp, blend } from '../fishing/fishing/shapes.js';
import { arc, block, bowl, brass, cream, leaf, rim, saucer, turn } from './craft.js';
import { isMeat, meat } from './meat.js';
import { ingredients } from './round.js';

const {sin,cos}=Math;
const noodles={instant_noodle:'#ffcd70',rice_noodle:'#fff3cc',hefen:'#f4dcbd'};
const seasonings={sugar:'#ffe4ab',honey:'#eb9a37',curry:'#e8a130',sand_ginger:'#d58737',scallion_garlic:'#88bd44',chili_oil:'#d7461a',vinegar:'#8a4325',peppercorn:'#b93021',pixian:'#af3016',preserved:'#47271a',chopped:'#e83822',
  sweet_sour:'#ea6128',soy:'#884526',ginger:'#e6ad35',bean_paste:'#9f522b',salted_egg:'#ffb625',cumin:'#bb6433',dark_soy:'#774423',oyster_sauce:'#a26139',thirteen_spice:'#de9353'};
const colors={kale:'#3C9943',rabbit:'#b9542a',tripe:'#62412d',blood:'#772a21',giblet:'#86412b',
  pickled_beans:'#a4a239',taro:'#ebdac8',century:'#583424',lotus:'#f7d79e',sea_cucumber:'#583324',
  kidney:'#b46a64',octopus:'#d98679',yam:'#e89025',sugar_shard:'#ffea8b',lamb:'#b96e53',
  meatball:'#a45730',walnut:'#c58d43',clam:'#d1a473',bread:'#f7c860',char_siu:'#c23b26',
  crab:'#e54f24',melon:'#79b543',cashew:'#f7d882',fishball:'#ffc542',squash:'#99bd53',
  radish:'#f4e5ce',beancurd:'#f5dd94',sheet:'#f6ebcd',goose:'#b06937',snowball:'#fff8e6',
  pine_nut:'#ffecb8',peanut:'#bf5430',mince:'#ad4829',corn:'#ffd93c',ham:'#fa8376',sausage:'#c54631',tofu:'#e9ae65',pork:'#ce694c',beef:'#9f4d31',shrimp:'#f89964',
  huibing:'#e0a960',egg:'#ffca32',tomato:'#ee4225'};

// The first ingredient is also the base of a dish without rice or noodles.
// Shape the produce in the same flat-shaded palette as the night market.
const slices={
  belly:'#ee947d',smoked:'#af4227',chicken:'#e8964c',duck:'#99422b',saute_pork:'#e38b3e',
  aubergine:'#754063',potato:'#edbe58',pumpkin:'#f29d24',pineapple:'#ffca48',bamboo:'#f9e1a2',
  curd:'#ffeecc',ribs:'#9e3b29',fish:'#ffefdc',carrot:'#ed6521',pickle:'#bab34b'
};
const stems={
  pepper:'#68ab30',red_pepper:'#ef3824',dried_chili:'#b32918',beans:'#70a131',
  chive:'#4a9331',celery:'#83b94a',leek:'#cae48e',okra:'#6cb44a',shreds:'#fbd568'
};
function produce(s,id,x,y,z,a) {
  const offset=(d,h=0,w=0)=>[x+d*cos(a)-w*sin(a),y+h,z+d*sin(a)+w*cos(a)];
  const tone=colors[id];
  if(['meatball','fishball','snowball'].includes(id)){
    const r=id==='fishball'?.062:.078;
    s.blob([x,y,z],r,tone,2);
    if(id==='snowball')s.blob(offset(0,.068),[r*.62,.014,r*.52],cream,1);
  }else if(id==='lotus'||id==='melon'){
    s.disc(x,y,z,.086,.086,tone,a,14);
    for(let i=0;i<6;i++)s.disc(x+.056*cos(i*TAU/6),y+.004,z+.056*sin(i*TAU/6),.013,.015,'#b2834f');
  }else if(['tripe','kidney','sea_cucumber','giblet'].includes(id)){
    s.blob([x,y,z],[.102,.044,.058],tone,1,a);
    for(let j=-1;j<=1;j++)s.blob(offset(j*.04,.038),[.012,.014,.038],blend(tone,cream,.35),1,a);
  }else if(['sheet','beancurd','blood','yam','radish','taro','squash'].includes(id)){
    block(s,x,y,z,.13,.06,.096,.019,tone,.009);
  }else if(id==='crab'||id==='clam'){
    s.blob(offset(0,.025),[.085,.049,.062],tone,1,a);
    for(let j=-1;j<=1;j+=2)s.pole(offset(0,0,j*.034),offset(.079,.028,j*.079),.023,cream,.01,6);
  }else if(id==='cashew'||id==='octopus'){
    s.tube(arc(8,u=>[x+.05*cos(u*4+a),y+.013,z+.05*sin(u*4+a)]),.027,tone,7);
  }else if(slices[id]){
    const c=slices[id],cube=['curd','potato','pumpkin','pineapple'].includes(id);
    const r=cube?.067:.103,h=cube?.061:.039;
    s.blob([x,y,z],[r,h,.064],c,1,[.14,a,.14]);
    if(id==='aubergine')s.blob(offset(.006,.032),[r*.85,.013,.041],'#eed895',1,a);
    if(id==='curd')s.blob(offset(.006,.049),[.052,.012,.049],'#fff8d7',1,a);
  }else if(stems[id]){
    const w=id==='shreds'?.012:id==='leek'?.042:.023;
    s.tube([offset(-.093,0,.012),offset(0,.016),offset(.091,.022,.028)],[w,w*1.2,w*.76],stems[id],6);
    if(id==='dried_chili')s.blob(offset(-.082,.006,.012),.017,'#ffb458',0);
    if(id==='okra')for(let j=-1;j<2;j++)s.blob(offset(j*.052,.031,.008),.021,'#c0e375',0);
  }else if(['choy','kale','cabbage'].includes(id)){
    leaf(s,x,y,z,a,.191,.093,id==='cabbage'?'#c8dd81':'#388639',.32);
    if(id==='kale')leaf(s,x,y,z,a+.475,.179,.068,'#6ab833',.46);
    s.pole(offset(-.102),offset(.119,.043),.027,'#bfe27d',.012,7);
  }else if(id==='cucumber'||id==='onion'||id==='squid'){
    const squid=id==='squid',c=id==='cucumber'?'#498737':squid?'#fde7dc':'#c782ad';
    rim(s,x,y+.016,z,.057,squid?.023:.014,c,10);
    if(id==='cucumber')s.disc(x,y+.022,z,.052,.052,'#cbdf72',a,12);
  }else if(id==='cauliflower'){
    s.pole(offset(0,-.04),offset(.009,.019),.025,'#9cc057');
    for(let j=-1;j<2;j++)s.blob(offset(j*.044,.028+(j?0:.024)),.044,'#fff1c5',1);
  }else if(id==='mushroom'||id==='fungus'){
    s.blob([x,y,z],[.084,.046,.066],id==='mushroom'?'#944d25':'#4e2d27',1,a);
    if(id==='mushroom')for(let j of [-1,1])s.blob([x,y+.044,z],[.05,.01,.009],cream,0,j*.76);
  }else if(id==='vermicelli'){
    s.tube(arc(11,u=>[x+.094*sin(u*7+a),y+.014*cos(u*4),z+.076*cos(8*u+a)]),.013,'#dfa056',6);
  }else return false;
  return true;
}

function garnish(s,id,x,y,z,a,rnd) {
  if(isMeat(id))return meat(s,id,x,y,z,a,rnd);
  if(produce(s,id,x,y,z,a))return;
  if(id==='shrimp'){
    const v=arc(10,u=>[x+.076*cos(u*4.48+a),y+.024*sin(u*3.14),z+.076*sin(u*4.48+a)]);
    s.tube(v,v.map((_,i)=>.051-i*.003),['#fc8450','#ffb07a','#fff0c1'],9);
    s.blob(v.at(-1),[.038,.016,.042],'#f06735',1);
  }else if(id==='greens'){
    leaf(s,x,y,z,a,.174,.059,'#64ad41',.11);
    leaf(s,x,y+.006,z,a+.36,.128,.042,'#92ca46',.157);
    s.pole([x-.04*cos(a),y,z-.04*sin(a)],[x+.074*cos(a),y+.02,z+.074*sin(a)],.013,'#d3e882');
  }else if(id==='sprout'){
    s.tube([[x,y,z],[x+.071*cos(a),y+.058,z+.065*sin(a)],[x+.135*cos(a),y+.019,z+.124*sin(a)]],.011,cream,5);
    s.blob([x,y,z],[.026,.017,.014],'#efbc42',1);
  }else if(id==='sausage'||id==='rice_cake') {
    const c=colors[id]||cream;
    turn(s,x,z,[[y,0,c],[y,.072,c],[y+.035,.072,c],[y+.037,0,id==='sausage'?'#eb7655':cream]],12);
    if(id==='sausage')for(let j=0;j<3;j++)s.blob([x+rnd()*.05-.025,y+.041,z+rnd()*.05-.025],.01,'#ffcd96',0);
  }else if(seasonings[id]) {
    if(id==='scallion_garlic')rim(s,x,y+.008,z,.021,.009,seasonings[id],7);
    else s.blob([x,y,z],[.043,.016,.027],seasonings[id],1,a);
  }else {
    const length=id==='huibing'?.096:.056;
    const hue=colors[id]||'#f1b23c';
    s.blob([x,y,z],[length,.037+rnd()*.018,.054],hue,1,[rnd()*.4,a,.245]);
    if(id==='tomato'||id==='egg')
      s.blob([x,y+.032,z],[length*.84,.011,.033],id==='tomato'?'#fb8750':cream,1,a);
  }
}

function portion(s,id,rnd,tint) {
  if(id==='rice') {
    s.blob([0,0,0],[.124,.079,.117],tint,1);
    for(let j=0;j<16;j++){
      const a=j*2.395,r=.109*Math.sqrt(j/16);
      s.blob([r*cos(a),.068-r*r*2.5,r*sin(a)],[.043,.021,.019],j%4?blend(tint,cream,rnd()*.76):'#e9b860',1,a);
    }
  }else if(noodles[id]){
    for(let j=0;j<4;j++)s.tube(arc(14,u=>[.123*sin(u*6+j),.013*j+.019*cos(u*10),.098*cos(8*u+j)]),id==='hefen'?.026:.014,blend(tint,cream,j*.115),7);
  }else if(id==='huibing'){
    for(let j=-1;j<=1;j++)block(s,j*.056,j*.013,0,.078,.042,.178,.017,j?tint:'#f0be7d');
  }else if(id==='rice_cake'){
    for(let j=-1;j<=1;j++)garnish(s,id,j*.049,j*.024,j*.045,0,rnd);
  }else garnish(s,id,0,0,0,rnd()*TAU,rnd);
}

export function food(pan,mat,recipe) {
  const rnd=randomSequence(Array.from(recipe.id).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,712)),menu=ingredients(recipe);
  const staple=menu[0],sauce=recipe.requiredSeasonings.find(id=>id!=='scallion_garlic');
  const base=noodles[staple]||slices[staple]||stems[staple]||colors[staple]||(staple==='rice'?'#f8ce68':cream);
  const tint=sauce?blend(base,seasonings[sauce],.382):base;
  const pile=group(pan),portions=[];
  // Each batch has a centre of mass and a ballistic trajectory. Individual
  // rice grains/noodles ride with it instead of creating hundreds of objects.
  const steak=staple==='beef',fresh=!recipe.staple;
  const count=steak?12:isMeat(staple)?20:28;
  for(let j=0;j<count;j++){
    const u=(j+.326)/count,a=2.398*j;
    const r=Math.sqrt(u)*(steak?.451:.537);
    const mesh=piece(pile,mat,s=>portion(s,staple,rnd,tint));
    if(fresh)mesh.scale.setScalar(staple==='shrimp'?1.34:steak?1.58:1.68);
    const y=steak?.369-r*r*1.08:(fresh?.302:.264)-r*r*.36;
    portions.push({mesh,x:r*cos(a),z:r*sin(a),y,index:0,delay:rnd()*.094,spin:rnd()});
  }
  menu.slice(1).forEach((id,i)=>{
    const qty=seasonings[id]?(steak?6:10):8;
    for(let j=0;j<qty;j++){
      const a=TAU*(j/qty+i*.179),kale=id==='kale';
      const r=kale?.464:steak?.206+.31*rnd():.113+.361*rnd();
      const mesh=piece(pile,mat,s=>garnish(s,id,0,0,0,a,rnd));
      const y=kale?.185:steak?.381-r*r*.932+.01*i:.336-r*r*.333+.009*i;
      portions.push({mesh,x:r*cos(a),z:r*sin(a),y,index:i+1,delay:rnd()*.118,spin:kale?0:rnd()});
    }
  });
  const dish=piece(pan,mat,s=>{
    saucer(s,0,0,0,.882,recipe.plateColor||'#cf6c3c');
    // A warm contact shadow and a mound under the grains keep the food on the plate.
    s.disc(0,.056,.021,.649,.616,'#dfb67b',0,44);
    if(isMeat(staple)){
      turn(s,0,0,[[.058,.577,'#ea9035'],[.087,.57,'#a34015'],[.121,.415,'#803014'],
        [steak?.201:.175,.221,'#922818'],[.227,0,'#b53716']],36);
    }else turn(s,0,0,[[.058,.552,base],[.108,.586,blend(tint,'#8e4527',.4)],
      [.175,.512,tint],[.225,.394,tint],[.272,0,tint]],36);
    for(let j=0;j<24;j++){
      const a=TAU*j/24;
      s.disc(.697*cos(a),.079,.697*sin(a),.017,.029,j%3?cream:'#478361',a,8);
    }
    for(let j=0;j<3;j++)leaf(s,.382,.278,-.203,-1.294+j*.688,.292,.086,j%2?'#83ca52':'#44934a',.29);
  });
  return function update(round,t,turn=round.turn) {
    const added=round.phase?menu.length:round.count;
    dish.visible=round.done;
    pile.rotation.y=round.done?.17:turn*.19;
    for(const p of portions) {
      const {mesh,index,x,z,y,spin,delay}=p;
      mesh.visible=index<added;
      if(!mesh.visible)continue;
      const u=clamp((round.clock-round.toss-delay)/.573,0,1);
      const fall=!round.done?clamp((round.clock-(round.dropTimes[index]??-1)-delay)/.343,0,1):1;
      const height=4*u*(1-u)*(.457+.665*spin);
      const stir=round.phase===1?.046*sin(spin*17+turn*3)+.226*round.impact*(.3+.7*spin):0;
      mesh.position.set(x+(1-fall)*.66+height*(spin-.5)*.392,y+height+(1-fall*fall)*.94+stir,
        z-.27*height-.33*(1-fall));
      mesh.rotation.set(height*(spin-.5)*2,spin*TAU+height*3.81,height*2.03+(1-fall)*2.18);
    }
  };
}

export function groceries(s) {
  const rnd=randomSequence(315);
  // Bamboo market basket, fluffy rice, whole tomatoes and scallions.
  const x=-1.784,z=.886;
  turn(s,x,z,[[.662,0,'#976339'],[.662,.344,'#bd7940'],[.897,.406,'#bd813d'],[.924,.386,'#ffe1a1'],[.891,0,'#88512e']],22);
  for(let j=0;j<3;j++)rim(s,x,.714+j*.088,z,.358+.022*j,.013,'#f1b562',20);
  for(let j=0;j<19;j++) {
    const a=TAU*j/19;
    s.pole([x+.341*cos(a),.66,z+.341*sin(a)],[x+.403*cos(a),.921,z+.403*sin(a)],.016,'#e9a958');
  }
  for(let j=0;j<10;j++)leaf(s,x-.164,.921,z-.139,j*.71,.329,.097,j%2?'#65a03f':'#8fbd43',.91+.55*rnd());
  for(const [u,v] of [[-.17,.174],[.187,-.112],[.119,.146]]){
    s.blob([x+u,.983,z+v],.145,'#dc3f22',-1);
    for(let j=0;j<5;j++)leaf(s,x+u,1.123,z+v,j*1.257,.09,.026,'#4c923c',-.25);
    s.blob([x+u-.053,1.064,z+v+.109],[.034,.011,.021],'#ffb58b',1);
  }
  bowl(s,-1.221,.662,1.284,.304,'#527baf','#efd498');
  for(let j=0;j<61;j++) {
    const a=j*2.4,r=.239*Math.sqrt(j/61);
    s.blob([-1.221+r*cos(a),.978-1.69*r*r+rnd()*.025,1.284+r*sin(a)],[.053,.034,.028],cream,0,a);
  }
  block(s,1.612,.686,1.098,1.151,.07,.755,.108,'#b56f33');
  block(s,1.612,.733,1.098,1.102,.039,.72,.099,'#f6cd87');
  for(let j=0;j<3;j++)garnish(s,'tomato',1.334+j*.083,.803,1.158,.302,rnd);
  for(let j=0;j<5;j++){
    const x=1.694+j*.061;
    s.pole([x,.778,.842],[x-.214,.797,1.38],.024,j%2?'#5a9936':'#96bb44');
    s.pole([x-.214,.797,1.38],[x-.245,.8,1.462],.024,cream);
  }
  s.box([2.017,.884,1.236],[.024,.211,.331],'#c6d4d6',[.054,0,-.24]);
  s.pole([1.992,.944,1.114],[1.96,.973,.836],.047,'#874831');
  for(const [j,c] of ['#a3311b','#573529'].entries()) {
    const x=1.502+j*.365;
    turn(s,x,.56,[[.662,0,c],[.662,.124,c],[1.122,.129,c,.23],[1.179,.081,c,.28],[1.336,.064,c,.28],[1.343,.072,brass],[1.398,.072,woodColor(j)],[1.4,0,woodColor(j)]],18);
    turn(s,x,.56,[[.782,.132,cream],[1.035,.132,cream]],16);
    s.blob([x,.909,.695],[.077,.09,.014],j?'#374d56':'#c74e21',1);
    s.blob([x,.909,.707],[.052,.028,.009],brass,1);
  }
}
const woodColor=i=>i?'#37292c':'#c03625';

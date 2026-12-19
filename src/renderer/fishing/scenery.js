import { Shapes, TAU, ring, blend, piece, randomSequence } from './shapes.js';
import { starrySky, sugarStar } from './starlight.js';
import { iceRange } from './ice.js';
import { GROUND as Y, tuft, flower } from './pond.js';

const bark='#955037', honey='#ffcf67', bone='#fff4d4';

function shade(s,p,x,z,w,d=w*.76) {
  s.disc(x+.075,Y+.008,z+.016,w,d,p.shadow,.18);
}
function cliff(s,p,x,z,rx,h,rz,offset=.14) {
  shade(s,p,x,z,rx*1.08,rz*1.11);
  const dusk=p.id==='autumn';
  const colors=dusk?['#d38459','#eda776','#bd7653']:['#e6d7b8','#f8ebc5','#e3d3ae','#f9edcf'];
  const rotate=x*.33;
  const contour=(k,f,w=1)=>ring(x+offset*k,Y+h*k,z,rx*f,rz*f*w,7,rotate).map(([u,v,e],i)=>[u,v+Math.sin(i*4.36+x)*.067*h,e]);
  const a=contour(0,1), b=contour(.34,.94), c=contour(.89,.64), d=contour(1,.53);
  s.band(a,b,colors,.2);s.band(b,c,colors,.23);
  const moss=dusk?'#eea23c':'#acbe46';
  const edge=c.map(([u,v,e],i)=>[x+(u-x)*1.018,v-(i%3===0?.23:.025),z+(e-z)*1.018]);
  s.band(edge,d,moss,.16);
  s.fan([x+offset,Y+h+.025,z],d,dusk?'#ffbf56':'#cbd955',.07);
  for(let j=0;j<4;j++){
    const a=j*1.24+.05;
    s.blob([x+offset+Math.cos(a)*rx*.46,Y+h-.085,z+Math.sin(a)*rz*.48],[.15,.17,.14],moss,1,0,.32);
  }
  for(let j=0;j<3;j++){
    const a=j*2.2;
    s.blob([x+offset+Math.cos(a)*rx*.26,Y+h+.066,z+Math.sin(a)*rz*.28],[.075,.055,.071],j?bone:honey);
  }
  tuft(s,x+offset-.09,Y+h+.02,z+.05,.19,'#7a9d37');
}
function tree(s,p,x,z,h,scale=1,tint=0) {
  const warm=p.id==='autumn';
  const leaves=warm ? (tint?['#c35231','#f3842c','#ffb632','#ffcc56']:['#b23e32','#e65729','#f9782e','#ff9952'])
    : ['#448842','#6aab39','#86bd3b','#b4d949'];
  shade(s,p,x,z,h*.32*scale,h*.2*scale);
  const trunk=warm?'#874130':'#885037';
  s.pole([x,Y,z],[x+.035,Y+h*.8,z],.08*scale,trunk,.049*scale,8);
  for(let m=-1;m<2;m+=2)s.pole([x,Y+h*.34,z],[x+m*h*.19,Y+h*.61,z],.056*scale,trunk,.022*scale,7);
  if(warm){
    s.blob([x,Y+h*.68,z],[h*.316,h*.33,h*.27],leaves[1],1);
    s.blob([x-.18,Y+h*.85,z],[h*.22,h*.21,h*.2],leaves[2],1);
  } else {
    s.blob([x,Y+h*.68,z],[h*.22,h*.33,h*.2],leaves[1],1);
  }
  for(let j=0;j<9;j++) {
    const a=j*2.399;
    const tier=j%3, r=(.155-tier*.027)*h, y=Y+h*(.52+tier*.14);
    const radius=(warm?.196:.151)*scale*h;
    s.blob([x+Math.cos(a)*r,y,z+Math.sin(a)*r],[radius,radius*(warm?.96:1.3),radius*.92],leaves[(tier+(j<6?0:1))%4],1,[0,a,.26*Math.cos(a)]);
  }
  s.blob([x-.045,Y+h*.942,z],[h*.144*scale,h*.20,h*.13],leaves[2],1);
  for(let i=0;i<7;i++){
    const a=i*2.43;
    const u=x+Math.cos(a)*h*.183, v=Y+h*(.57+.048*i);
    s.blob([u,v,z+(.215+(warm?.056:0))*h],[.061*scale,.104*scale,.044],leaves[3],0,[0,0,Math.cos(a)],.52);
  }
}
function pine(s,p,x,z,h,snow=true) {
  shade(s,p,x,z,h*.28,h*.18);
  s.pole([x,Y,z],[x,Y+h*.76,z],.085,'#764533',.04,6);
  const colors=snow?['#27667b','#33828c','#4c9b9e']:['#294669','#43689a','#487fb2'];
  for(let i=0;i<3;i++){
    const y=Y+h*(.22+i*.211),w=h*(.255-i*.045),top=y+.43*h;
    s.pole([x,y,z],[x,top,z],w,colors[i],.002,8);
    if(snow){
      s.pole([x,y+.097*h,z],[x,top+.012*h,z],w*.94,'#fcfdff',.004,8);
      for(let k=0;k<5;k++){
        const a=k*TAU/5+i*.46;
        s.blob([x+w*.71*Math.cos(a),y+.11*h,z+w*.71*Math.sin(a)],[.123,.09,.122],'#effaff',0);
      }
    }
  }
}
function bush(s,p,x,z,size,tint=0) {
  shade(s,p,x,z,size*1.17);
  const c=p.id==='summer'?['#454a9a','#616ab6','#8594df']:
    p.id==='winter'?['#bfdced','#ddecf6','#fefeff']:
    p.id==='autumn'?tint?['#9f4928','#c95928','#ff922b']:['#db702a','#f3891f','#ffbc29']:
    tint?['#378b5d','#48a457','#6abe47']:['#559c38','#8ac342','#a5d842'];
  for(let j=0;j<6;j++){
    const a=j*2.46, r=size*(.51+.13*(j%3));
    s.blob([x+Math.cos(a)*size*.54,Y+size*(.19+(j%2)*.26),z+Math.sin(a)*size*.48],[r,r*.87,r],c[j%3],1,0,.72);
  }
  if(p.id!=='winter')for(let k=0;k<5;k++){
    s.blob([x-size*.68+k*size*.32,Y+(.36+.19*(k%3))*size,z+size*.68],size*.085,k%3===1?'#ff7760':bone);
  }
}
function flag(s,x,y,z,c,dir=1) {
  s.pole([x,y,z],[x,y+.66,z],.022,'#925840',.017,6);
  s.blob([x,y+.67,z],.045,honey);
  s.tri([x,y+.64,z],[x,y+.36,z],[x+.434*dir,y+.514,z+.035],c);
}
function paw(s,x,y,z,k,c) {
  s.blob([x,y,z],[.093*k,.07*k,.023],c,1,0,.26);
  for(const a of [-1,0,1])s.blob([x+a*.087*k,y+(.126-Math.abs(a)*.034)*k,z],[.037*k,.046*k,.02],c,1,0,.22);
}
function tent(s) {
  const roof='#ffb328',gold='#ffcc35',trim='#db741c';
  for(const a of [-1,1]) {
    s.quad([0,1.36,-.79],[0,1.36,.83],[a*.98,.04,.83],[a*.98,.04,-.79],a<0?gold:roof);
    s.quad([0,1.37,.77],[0,1.37,.87],[a,0,.87],[a,0,.77],trim);
    s.tri([0,1.35,.79],[a*.94,.033,.79],[0,.033,.79],a>0?'#ffdc58':'#ffe77c');
    s.pole([0,1.35,-.82],[a*1.18,0,-1.01],.012,bone,.012,4);
    s.pole([0,1.35,.83],[a*1.15,0,1.035],.013,bone,.013,4);
    s.pole([a*1.15,0,1.035],[a*1.18,.144,1.06],.042,bark);
  }
  s.tri([0,1.05,.812],[-.57,.04,.812],[.58,.04,.812],'#713c2a');
  s.tri([0,1.055,.817],[-.27,.05,.87],[-.82,.05,.842],roof);
  s.tri([0,1.055,.817],[.27,.05,.87],[.82,.05,.842],'#ffc13d');
  for(let side of [-1,1]) s.pole([0,1.06,.842],[side*.27,.04,.874],.021,'#fff0a5',.027,6);
  s.pole([0,1.37,-.9],[0,1.37,.93],.041,trim);
  s.box([0,.034,.91],[1.12,.045,.49],'#fc9535');
  s.box([0,.061,1.012],[1.12,.012,.053],bone);
  s.blob([0,1.078,.89],[.163,.159,.046],bone,2,0,.28);
  paw(s,0,1.057,.931,.79,'#eb7a24');
  flag(s,0,1.35,-.69,'#ff5947');
}
function mailbox(s) {
  s.pole([0,0,0],[0,.82,0],.065,bark,.068,7);
  s.box([0,.57,0],[.62,.063,.44],bark);
  s.box([0,.718,0],[.56,.26,.394],'#e94033');
  s.pole([-.28,.84,0],[.28,.84,0],.199,'#ff5441',.199,14);
  s.box([0,.739,.208],[.34,.205,.025],bone);
  s.pole([-.16,.82,.23],[0,.71,.23],.012,'#ee6152');
  s.pole([.16,.82,.23],[0,.71,.23],.012,'#ee6152');
  s.pole([-.19,.82,-.18],[-.19,1.205,-.18],.023,'#ffcf57');
  s.box([-.1,1.18,-.18],[.21,.15,.041],'#ffe25e');
}
function lantern(s,x,y,z) {
  s.pole([x,y,z],[x,y+.08,z],.162,'#2e3b52',.17,8);
  s.pole([x,y+.075,z],[x,y+.32,z],.12,'#fff18a',.122,8,0);
  s.pole([x,y+.32,z],[x,y+.428,z],.17,'#474053',.062,8);
  for(let a=0;a<4;a++){
    const u=x+Math.cos(a*TAU/4)*.127,w=z+Math.sin(a*TAU/4)*.127;
    s.pole([u,y+.04,w],[u,y+.339,w],.013,'#333755',.014,4);
  }
  s.blob([x,y+.44,z],.038,honey);
}
function spring(parent,s,p,mat) {
  cliff(s,p,.19,-2.52,1.63,2.94,1.06,-.12);
  cliff(s,p,-1.44,-2.57,.94,1.69,.73,.22);
  cliff(s,p,1.71,-2.23,.75,1.66,.76,-.06);
  cliff(s,p,3.68,-.73,.63,.92,.8,-.17);
  cliff(s,p,-3.66,-.97,.63,.8,.65,.13);
  tree(s,p,-2.42,-1.52,2.25,1.03);
  tree(s,p,-3.17,-1.78,1.49,.92);
  for(const a of [[-1.45,-1.44,.5],[-2.96,-.85,.51,1],[-3.5,-.54,.4],[3.38,-.24,.48,1],[.97,-1.75,.36],[2.9,-1.54,.48]])bush(s,p,...a);
  shade(s,p,2.16,-1.25,1.24,1.03);
  const camp=piece(parent,mat,tent,[2.12,Y,-1.27]);
  camp.rotation.y=-.51;
  shade(s,p,2.68,2.32,.39,.19);
  const post=piece(parent,mat,mailbox,[2.67,Y,2.31]);post.rotation.y=-.45;
  for(const a of [[2.41,2.46],[2.79,2.6],[3.01,2.19],[-1.35,3.23],[-3.92,.6]])flower(s,...a,.16,'#ff6852',p);
  return [post];
}

function gable(s,w,h,d,y,night) {
  const wood=night?'#42345e':'#793629';
  const tile=night?'#3551bf':'#ad3c29';
  const wall=night?'#fff2db':'#ffe0a1';
  s.box([0,y+h*.5,0],[w,h,d],wall);
  for(const side of [-1,1]){
    const front=d*.5*side;
    s.tri([-w/2,y+h,front],[0,y+h+w*.57,front],[w/2,y+h,front],wall);
    s.box([.282*w*side,y+h+.253*w,0],[.882*w,.127,d+.27],tile,[0,0,-.85*side]);
    for(let j=0;j<4;j++){
      s.box([(.087+.142*j)*w*side,y+h+w*(.562-.159*j),0],[.203*w,.059,d+.3],
        j%2?tile:blend(tile,'#ffdecc',.09),[0,0,-.84*side]);
    }
    s.pole([0,y+h+w*.613,d*.5+.17],[side*w*.59,y+h-w*.065,d*.5+.17],.057,wood,.057,5);
    s.box([w*.472*side,y+h*.5,d*.5],[.086,h,.09],wood);
    s.box([w*.472*side,y+h*.5,-d*.5],[.09,h,.09],wood);
    s.box([w*.5*side,y+h*.55,0],[.022,.45,d*.6],wood);
    s.box([(w*.5+.014)*side,y+h*.55,0],[.022,.35,d*.515],honey);
    s.box([(w*.5+.03)*side,y+h*.55,0],[.03,.35,.045],wood);
  }
  s.box([0,y+.04,0],[w+.16,.19,d+.2],wood);
  s.box([0,y+h*.47,d*.5+.02],[.35,h*.82,.067],wood);
  s.box([0,y+h*.59,d*.5+.061],[.23,h*.36,.038],honey);
  s.box([0,y+h*.596,d*.5+.084],[.038,h*.38,.017],wood);
  s.blob([0,y+h+w*.19,d*.5+.015],[.129,.129,.023],wood,1);
  s.blob([0,y+h+w*.19,d*.5+.036],[.096,.096,.02],'#ffd966',1,0,.1);
  s.box([0,y+.07,d*.5+.14],[.54,.133,.28],'#b27151');
}
function lightHouse(s) {
  s.pole([0,0,0],[0,1.96,0],.57,'#fff0e3',.392,10);
  s.pole([0,.78,0],[0,1.18,0],.504,'#767ed5',.468,10);
  s.pole([0,1.91,0],[0,2.04,0],.608,'#363466',.618,10);
  s.pole([0,2,0],[0,2.59,0],.398,'#ffe371',.38,10,0);
  for(let k=0;k<6;k++){
    const a=k*TAU/6,x=.391*Math.cos(a),z=.391*Math.sin(a);
    s.pole([x,2,z],[x,2.62,z],.039,'#302754',.042,7);
  }
  for(let j=0;j<3;j++)s.pole([0,2.565+j*.2,0],[0,2.808+j*.2,0],.625-j*.184,j%2?'#4361bf':'#34469e',.375-j*.172,10);
  s.blob([0,3.28,0],.079,'#ffe77a',1);
  s.pole([0,1.436,.438],[0,1.445,.484],.141,'#353463',.142,12);
  s.pole([0,1.441,.495],[0,1.442,.521],.09,'#ffdb60',.09,12);
}
function cloudBank(s,x,y,z,k) {
  s.blob([x,y,z],[k,.23*k,.42*k],'#a7b1ff',1,0,.32);
  for(let i=0;i<5;i++){
    const r=k*(.36+.14*Math.cos(2.5*i));
    s.blob([x+k*(i-2)*.402,y+r*.42,z+Math.sin(i*1.7)*.14],[r,r,r*.75],i%2?'#d2d7ff':'#bcc8ff',-1,0,.48);
  }
}
function summer(parent,s,p,mat) {
  cloudBank(s,.34,.427,-2.14,.89);
  cloudBank(s,2.51,.441,-1.331,.812);
  cloudBank(s,-3.18,.469,-1.12,.926);
  shade(s,p,-1.29,-2.18,.88);
  const house=piece(parent,mat,lightHouse,[-1.31,Y,-2.41]);
  house.rotation.y=.22;
  const cottage=piece(parent,mat,b=>gable(b,1.06,.77,.86,0,true),[-1.94,Y,-1.31]);
  cottage.rotation.y=.31;
  pine(s,p,-2.83,-1.57,1.49,false);
  pine(s,p,-3.53,-.61,1.10,false);
  const twinkle=starrySky(parent,mat);
  for(const v of [[-2.46,-.73,.37],[-.37,-1.85,.49],[3.39,-.53,.64],[2.56,-.63,.43]])bush(s,p,...v);

  for(const [x,z] of [[3.7,.19],[-3.65,1.5],[1.65,3.1],[-.86,3.31]])lantern(s,x,Y,z);
  for(const [x,z,h] of [[3.22,-.546,.769],[3.499,-.494,.59],[-2.88,-.39,.593]]) {
    s.pole([x,.206,z],[x,h,z],.026,'#b2c6ff',.024,7);
    sugarStar(s,x,h,z,.152,.203);
  }
  // Keep the outer puffs inside the viewing frustum even at maximum yaw.
  for(const side of [-1,1])cloudBank(s,side*3.71,-.35,1.64,.88);
  return {twinkle,house};
}
function pumpkin(s,x,z,r) {
  for(let j=0;j<7;j++){
    const a=j*TAU/7;
    s.blob([x+Math.sin(a)*r*.54,Y+r*.7,z+Math.cos(a)*r*.54],[r*.51,r*.76,r*.52],j%2?'#ff862b':'#ff9b2e',1);
  }
  s.pole([x,Y+r*1.29,z],[x+r*.19,Y+r*1.8,z],r*.14,'#806033',r*.114,6);
  s.blob([x+r*.33,Y+r*1.56,z],[r*.33,r*.14,r*.18],'#719644',0);
}
function autumn(parent,s,p,mat) {
  cliff(s,p,-.62,-2.57,1.14,1.48,.71);
  cliff(s,p,3.54,-1.15,.59,.72,.58);
  tree(s,p,-1.73,-1.82,2.86,1.13);
  tree(s,p,-3.17,-1.34,1.72,.92,1);
  tree(s,p,.24,-2.58,2.33,1.02,1);
  tree(s,p,2.86,-1.76,1.86,.97);
  for(const a of [[-3.54,-.62,.46,1],[-2.36,-.92,.39],[-.81,-1.51,.51,1],[.87,-1.41,.39],[3.31,-.4,.48]])bush(s,p,...a);
  shade(s,p,1.94,-1.42,1.22,.89);
  const hut=piece(parent,mat,b=>{
    gable(b,1.52,1.03,1.25,0,false);
    b.box([.43,1.57,-.28],[.226,.82,.25],'#99543e');
    b.box([.43,2.014,-.28],[.32,.116,.338],'#723330');
    b.box([.43,2.08,-.28],[.18,.014,.21],'#402939');
    lantern(b,-.48,.073,.789);
  },[1.897,Y,-1.558]);hut.rotation.y=-.475;
  for(const a of [[2.96,-.35,.26],[2.67,-.26,.183],[2.73,2.43,.32],[2.26,2.65,.24],[-3.19,2.4,.238],[-3.47,2.17,.18]])pumpkin(s,...a);
  for(let j=0;j<3;j++) {
    const x=-3.845+j*.257,z=.06+j*.048,h=.253+Math.sin(j*2.5)*.11;
    s.pole([x,Y,z],[x,Y+h,z],.069,bone,.056,6);
    s.pole([x,Y+h,z],[x,Y+h+.145,z],.185,'#d63727',.049,9);
    for(let i=0;i<4;i++){
      s.blob([x+Math.cos(i*1.5)*.103,Y+h+.086,z+Math.sin(i*1.5)*.103],.027,bone);
    }
  }
  return [hut];
}
function igloo(s) {
  const r=1.02;
  // Individual offset blocks follow the dome, with recessed blue mortar.
  s.blob([0,.014,0],[r*.956,r*.98,r*.956],'#90c5e7',-1);
  for(let j=0;j<5;j++) {
    const a=.297*j,b=a+.276,r0=r*Math.cos(a),r1=r*Math.cos(b), n=16-j*2;
    const y0=Math.sin(a)*r,y1=Math.sin(b)*r;
    for(let i=0;i<n;i++){
      const c=(i+.5*(j%2))*TAU/n, e=c+TAU/n-.032;
      const v=(angle,m,y)=>[Math.cos(angle)*m,y,Math.sin(angle)*m];
      const shade=.925-.065*Math.cos(c);
      const block=(i+j)%4?'#f2fcff':'#d9f2ff';
      s.quad(v(c,r0,y0),v(e,r0,y0),v(e,r1,y1),v(c,r1,y1),block,shade);
    }
  }
  s.pole([0,.3,.75],[0,.3,1.36],.462,'#daf4ff',.46,12);
  s.box([0,.15,1.05],[.92,.32,.62],'#def6ff');
  s.pole([0,.25,1.36],[0,.25,1.383],.309,'#285782',.306,14);
  s.box([0,.13,1.381],[.614,.26,.014],'#214774',0,0);
  for(let i=-2;i<3;i++){
    const a=i*.568;
    s.box([Math.sin(a)*.411,.318+Math.cos(a)*.4,1.388],[.214,.198,.107],i%2?'#c7eaff':'#f9feff',[0,0,-a]);
  }
}
function snowman(s) {
  const black='#273557';
  s.blob([0,.29,0],[.355,.378,.347],'#fff',-1);
  s.blob([0,.766,0],.291,'#fff',-1);
  for(const side of [-1,1]){
    s.blob([.108*side,.821,.261],.031,black,1);
    s.pole([side*.21,.32,0],[side*.55,.63,.12],.026,bark,.02,6);
  }
  for(let j=0;j<2;j++)s.blob([0,.237+j*.142,.354],.034,black);
  s.pole([0,.755,.227],[.026,.768,.51],.062,'#ff8635',.004,7);
  s.pole([0,.914,0],[0,.986,0],.35,black);
  s.pole([0,.96,0],[.014,1.251,0],.217,black,.23);
  s.pole([0,.485,0],[0,.59,0],.318,'#ff6842',.317,12);
  s.box([.154,.387,.305],[.12,.369,.066],'#ff5642',[0,0,.34]);
}
function penguin(s) {
  const ink='#233653';
  s.blob([0,.328,0],[.26,.33,.232],ink,-1);
  s.blob([0,.555,0],[.25,.235,.223],ink,-1);
  s.blob([0,.308,.101],[.203,.282,.167],bone,-1);
  for(const d of [-1,1]) {
    s.blob([d*.094,.543,.183],[.108,.11,.063],bone,1);
    s.blob([d*.088,.577,.245],.027,ink);
    s.blob([d*.122,.036,.096],[.109,.045,.15],'#ff9836',1);
    s.blob([d*.242,.356,.033],[.075,.20,.076],ink,1,[0,0,d*.46]);
  }
  s.pole([0,.515,.221],[0,.482,.355],.061,'#ffa839',.004);
  s.blob([0,.737,-.01],[.234,.09,.222],'#e94039',1);
  s.blob([0,.801,-.01],[.193,.143,.191],'#ff705a',1);
  s.blob([0,.943,-.01],.072,'#fff',1);
}
function winter(parent,s,p,mat) {
  iceRange(parent,s);
  pine(s,p,-2.888,-1,1.45);
  pine(s,p,2.924,-1.76,1.661);
  shade(s,p,2.227,-1.294,1.115,.99);
  const den=piece(parent,mat,igloo,[2.07,Y,-1.366]);den.rotation.y=-.408;
  const friend=piece(parent,mat,snowman,[-1.19,Y,-1.318]);friend.rotation.y=.19;
  shade(s,p,-1.18,-1.34,.43);
  const bird=piece(parent,mat,penguin,[-2.98,.06,.49]); bird.rotation.y=.51;
  lantern(s,2.91,Y,-.324);lantern(s,1.943,Y,2.961);
  bush(s,p,-3.87,-.311,.361);bush(s,p,3.41,-1.033,.336);
  for(let i=0;i<6;i++){
    const a=TAU*i/6;
    s.disc(1.66+Math.cos(a)*.41,.225,-.09+Math.sin(a)*.39,.052,.083,p.shadow,a*.45);
  }
  return [bird,friend,den];
}
export function landscape(parent,material,p) {
  const s=new Shapes();
  const landmarks={spring,summer,autumn,winter}[p.id](parent,s,p,material);
  s.build(parent,material);
  return landmarks;
}

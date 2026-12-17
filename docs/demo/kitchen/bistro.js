// A small freestanding espresso bar. The valance, enamel panels, mouldings,
// rails and the reverse of the sign are meshes, visible from either side.
import {group,piece,blend,disposeTree,randomSequence} from '../fishing/fishing/shapes.js';
import {turn,arc,block,leaf,pawPrint,counterSign} from './craft.js';

export const bottle='#075241',pine='#093c34',shade='#112c28',ivory='#fff1cb';
const gilt='#dba865',light='#f5d697',walnut='#673b2e',oak='#995939',copper='#b76b46';
const {sin,cos,PI}=Math;
const T=window.THREE;

function centreLine(s,x,y,z,len,r,tint){
  s.pole([x-len*.5,y,z],[x+len*.5,y,z],r,tint,r,12);
}
function coin(s,x,y,z,r,thick,tint,sides=36){
  s.pole([x,y,z],[x,y,z+thick],r,tint,r,sides);
}

function brackets(s,x,top,z) {
  // Turned brass columns and a curved iron brace under each end of the canopy.
  const levels=[
    [.51,.106,shade],[.74,.106,shade],[.76,.121,gilt],[.825,.121,light],[.89,.079,gilt],
    [.96,.072,pine],[1.033,.077,bottle],[1.069,.072,gilt],[1.126,.052,gilt],
    [top-.506,.052,pine,.22],[top-.411,.086,light],[top-.362,.083,gilt],
    [top-.251,.061,bottle],[top-.172,.11,pine],[top-.124,.113,gilt],[top,.115,pine]
  ];
  turn(s,x,z,levels,22);
  s.pole([x,top-.137,z-.086],[x,top-.316,z+1.071],.048,pine);
  s.tube(arc(24,t=>[x,top-.925+.663*sin(t*PI/2),z+.874*(1-cos(t*PI/2))]),.035,copper,9);
  s.tube(arc(34,t=>{
    const a=t*PI*2.28,b=.18*(1-.694*t);
    return [x,top-.461-b*cos(a),z+.214+b*sin(a)];
  }),.023,gilt,7);
}

function awning(s,y) {
  // Stretched gores with tiny rolled seams, piping and individual scallops.
  const z=-1.324,n=15,span=5.076,w=span/n;
  for(const k of [-1,1])brackets(s,2.229*k,y,z+.14);
  const thread=(x,u,f)=>[x,y+.134-u*u*.418+sin(PI*u)*.061+f,z+.057+u*1.264];
  for(let i=0;i<n;i++){
    const left=-span/2+w*i;
    const stripe=i%2===1?'#fff0ce':bottle;
    const cloth=(f,u)=>thread(left+w*f,u,.018*sin(PI*f)*sin(PI*u));
    const edge=f=>[left+w*f,y-.357-.133*Math.pow(Math.max(0,sin(f*PI)),.642),z+1.337];
    for(let j=0;j<10;j++){
      const a=j/10,b=(j+1)/10;
      for(let k=0;k<10;k++){
        const u=k/10,v=(k+1)/10;
        const tone=blend(stripe,k<3?pine:ivory,k<3?.1*(1-k/3):i%2?.012:.077*sin(u*PI));
        s.quad(cloth(a,u),cloth(b,u),cloth(b,v),cloth(a,v),tone,1-.057*Math.abs(1-a*2));
      }
      s.quad(cloth(a,1),cloth(b,1),edge(b),edge(a),blend(stripe,shade,.073));
    }
    s.tube(arc(16,edge),.0125,light,6);
    s.tube(arc(18,u=>cloth(0,u)),.008,'#dfc996',5);
  }
  centreLine(s,0,y+.14,z+.054,span+.105,.069,pine);
  centreLine(s,0,y-.284,z+1.329,span,.023,gilt);
  for(const k of [-1,1]){
    const x=span*k*.5;
    s.tube(arc(17,u=>thread(x,u,0)),.027,bottle,9);
    s.blob([x+k*.055,y+.139,z+.054],.084,gilt,2);
    s.blob([x+k*.067,y-.291,z+1.329],.046,light,2);
  }
}

// Globe light, porcelain collar and a small warm glass highlight.
function lamp(s,x,y,z){
  s.pole([x,y-.218,z],[x,y+.264,z],.021,walnut);
  s.blob([x,y-.402,z],[.143,.176,.144],'#ffde89',-1);
  s.blob([x-.041,y-.387,z+.103],[.074,.113,.051],'#fffae2',2);
  turn(s,x,z,[[y-.32,.199,gilt],[y-.289,.214,light],[y-.215,.104,pine],[y-.195,.064,gilt],[y-.179,0,walnut]],24);
  s.blob([x,y-.576,z],.036,gilt,2);
}

function planter(s,x,z,r){
  turn(s,x,z,[[.636,0,shade],[.651,r*.725,shade],[.95,r,bottle,.29],
    [1.004,1.11*r,light],[1.056,1.123*r,ivory],[1.065,0,walnut]],24);
  for(let i=0;i<16;i++){
    const a=2.398*i;
    leaf(s,x,1.05,z,a,r*(1.76-.047*i),.077,['#37855a','#70a449','#609153','#98bc54'][i%4],.38+(i%5)*.37);
    if(i%5===0){
      const v=x+cos(a)*r*.704,b=z+sin(a)*r*.74;
      s.blob([v,1.309,b],.052,'#d35434',2);
      s.blob([v-.043,1.249,b+.041],.049,'#ec7854',2);
    }
  }
}

function bar(s) {
  const rnd=randomSequence(548);
  for(const x of [-1.876,1.876])for(const z of [-1.051,1.088]){
    turn(s,x,z,[[-.396,.124,shade],[-.365,.179,gilt],[-.299,.178,gilt],
      [-.247,.131,walnut],[-.072,.2,oak],[-.03,.211,walnut]],20);
  }
  block(s,0,-.14,0,4.733,.144,3.054,.342,shade,.05);
  block(s,0,-.051,0,4.844,.065,3.168,.358,gilt,.019);
  block(s,0,.011,0,4.906,.119,3.195,.378,walnut,.044);
  block(s,0,.091,0,4.846,.086,3.097,.303,oak);
  // Raised panelled front, reeded corners and a brass foot rail.
  block(s,0,.26,.923,4.816,.596,1.412,.29,pine,.049);
  block(s,0,.013,.958,4.891,.118,1.433,.284,shade,.047);
  block(s,0,.089,.957,4.818,.045,1.393,.224,gilt);
  for(const k of [-1,1]) {
    block(s,k*1.665,.313,1.637,.916,.426,.054,.027,gilt);
    block(s,k*1.665,.31,1.671,.883,.397,.037,.016,bottle);
    for(let j=-3;j<=3;j++)s.pole([k*1.665+j*.107,.146,1.696],[k*1.665+j*.107,.475,1.696],.026,pine,.026,8);
    block(s,k*2.197,.317,1.543,.175,.522,.186,.053,oak);
    for(const y of [.138,.475])block(s,k*2.197,y,1.56,.196,.036,.197,.032,gilt);
    s.pole([k*1.974,-.031,1.574],[k*1.974,-.139,1.821],.041,gilt);
    s.blob([k*2.044,-.139,1.819],.062,light,2);
    block(s,k*2.024,.273,-.619,.692,.518,1.408,.143,pine);
    block(s,k*2.014,.532,-.605,.83,.146,1.573,.151,walnut);
    block(s,k*2.014,.613,-.605,.822,.063,1.539,.151,gilt);
    planter(s,k*2.014,-.638,.226);
  }
  centreLine(s,0,-.139,1.816,4.095,.036,gilt);
  // The warm marble top has a thin ogee edge and restrained vein lines.
  block(s,0,.503,.975,4.956,.135,1.528,.187,walnut,.048);
  block(s,0,.567,.982,5.008,.042,1.523,.21,gilt);
  block(s,0,.613,.968,5.035,.086,1.561,.226,'#efdcc1',.036);
  for(let i=0;i<13;i++){
    const x=(i%2?1:-1)*(.345+1.806*rnd()),z=.433+rnd();
    s.tube([[x-.079,.658,z-.102],[x,.658,z],[x-.019,.658,z+.048],[x+.134,.658,z+.216]],
      [.001,.006,.004,.001],'#dfc7a5',5);
  }
  s.disc(0,.136,-.62,1.01,.696,'#583127',0,32);
  // Inlaid dark enamel plaque and two gold stars.
  block(s,0,.306,1.661,2.301,.429,.114,.057,gilt,.029);
  block(s,0,.304,1.711,2.251,.393,.075,.037,shade,.022);
  for(const k of [-1,1]){
    const x=k*.983;
    const points=Array.from({length:8},(_,j)=>[x+sin(j*PI/4)*(j%2?.026:.081),.302+cos(j*PI/4)*(j%2?.026:.104),1.752]);
    s.fan([x,.302,1.754],points,light);
  }
}

function medallion(s) {
  for(const [z,r,d,tone] of [[-.07,.445,.132,walnut],[.048,.426,.041,gilt],
    [.085,.392,.032,bottle],[.115,.321,.009,ivory],[.126,.293,.008,pine]])coin(s,0,0,z,r,d,tone,52);
  pawPrint(s,0,.026,.148,.198,ivory);
  for(const k of [-1,1]) {
    for(let i=-2;i<=2;i++){
      const a=PI*.5+i*.389;
      s.blob([k*.356*sin(a),.356*cos(a),.125],.018,light,1);
    }
    s.tube(arc(12,t=>[k*t*.214,-.174+.062*t*t,.144]),.012,gilt,7);
  }
}
export function europeanCafe(parent,mat) {
  const facade=group(parent);
  piece(facade,mat,bar);
  const sign=piece(facade,mat,medallion,[1.848,2.825,-.267]);
  let roof,height;
  function raise(extra){
    if(height===extra)return;
    height=extra;
    const y=3.859+extra;
    if(roof)disposeTree(roof);
    roof=piece(facade,mat,s=>{
      awning(s,y);
      lamp(s,-1.866,y-.518,-.27);
      for(const k of [-1,1])s.pole([1.848+k*.162,y-.805,-.267],[1.848+k*.19,y-.216,-.267],.013,gilt,.014,7);
    });
    sign.position.y=y-1.034;
  }
  return {sign,raise,...counterSign(facade,true)};
}

// Fit a canvas apron to the same chest section that drives the live coat.
// It follows breathing and a custom cat's shoulder width. No wardrobe item
// is purchased or written to preferences by putting the apron on.
export function baristaApron(api,mat) {
  let apron,profile;
  function fit(){
    const {torso,bodySection,bodyProfile}=api.getWokContext();
    if(profile===bodyProfile&&apron)return;
    if(apron)disposeTree(apron);
    profile=bodyProfile;
    apron=piece(torso,mat,s=>{
      const at=(u,v,offset=0)=>{
        const f=2*u-1,y=.324+1.222*v+.079*v*f*f;
        const section=bodySection(y),a=f*(1.21-.67*Math.min(1,v*1.45));
        return [(section.x+.06)*sin(a),y,section.center+(section.z+.129+offset)*cos(a)];
      };
      for(let i=0;i<26;i++)for(let j=0;j<12;j++){
        const u=i/26,n=(i+1)/26,v=j/12,w=(j+1)/12;
        s.quad(at(u,v),at(n,v),at(n,w),at(u,w),blend(pine,'#218468',.748*Math.sin(u*PI)));
      }
      for(const u of [0,1]){
        s.tube(arc(16,t=>at(u,t,.008)),.018,ivory,7);
        const [x,y,z]=at(.087+.826*u,.953,.018),d=u?1:-1;
        s.tube([[x,y,z],[.516*d,1.663,.398],[.616*d,1.848,.179],[d*.511,1.878,-.314]],.055,walnut,9);
        s.blob([x,y,z+.048],[.046,.054,.024],light,2);
      }
      s.tube(arc(24,t=>at(t,1,.011)),.021,gilt,6);
      const [,y,z]=at(.5,.791,.019);
      pawPrint(s,0,y,z,.182,ivory);
      s.tube(arc(14,t=>at(.21+.58*t,.554,.04)),.029,light,8);
    });
    apron.visible=!torso.userData.treeMantle?.visible;
  }
  fit();
  return {fit,dispose(){if(apron)disposeTree(apron);}};
}

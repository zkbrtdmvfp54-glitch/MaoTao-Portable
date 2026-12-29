import {group, piece, TAU, randomSequence, blend} from '../fishing/shapes.js';
import {block, turn, rim, arc, pawPrint} from '../kitchen/craft.js';

const {sin,cos,PI}=Math;
const ink='#392835',white='#fffef5',gold='#ffbb52',pink='#ff8880';
function blackEye(s,x,y,z,r){
  s.blob([x,y,z],r,ink,2);
  s.blob([x-r*.22,y+r*.325,z+r*.876],r*.286,white,1);
}

function duckling(s){
  s.blob([0,0,0],[.22,.152,.151],'#ffb329',-1);
  s.blob([-.088,.152,0],.148,'#ffd335',-1);
  s.blob([.022,.041,.116],[.122,.074,.054],'#ffe05b',2,[0,0,.28]);
  s.blob([.176,.092,.008],[.094,.072,.114],'#ffc434',2,[0,0,.63]);
  s.blob([-.232,.121,.078],[.107,.043,.079],'#ff702f',2);
  blackEye(s,-.137,.183,.127,.026);
  s.blob([-.073,.117,.145],[.032,.017,.01],'#ff8d69',2);
}
function sponge(s){
  // A soft sponge with an inset grip and shallow pores.
  block(s,0,.003,0,.574,.301,.286,.129,'#ec9723',.086);
  block(s,0,.024,.081,.578,.313,.236,.116,'#ffce49',.078);
  const points=[[-.18,.034,.049],[-.066,-.054,.031],[.065,.063,.027],[.154,-.036,.057],[.208,.061,.014]];
  for(const [x,y,r] of points){
    s.blob([x,y,.198],[r,r,.008],'#ffe69a',2);
    s.blob([x,y+.008,.201],[r*.91,r*.88,.008],'#e69835',2);
  }
  for(let i=0;i<6;i++)s.blob([.182-.065*i,.157+sin(i*4)*.026,.094],.058+.021*cos(i*5),i%2?white:'#e3f9ff',2);
}
function tub(s){
  for(const k of [-1,1]){
    s.blob([k*.885,.006,.627],[.179,.104,.161],'#d28c54',2);
    s.blob([k*.885,.061,.627],[.183,.069,.166],gold,2);
  }
  turn(s,0,0,[
    [.036,0,'#366579'],[.039,1.04,'#366579'],[.056,1.181,'#428389'],
    [.128,1.273,'#4baaa2'],[.244,1.351,'#58b6b2',.165],[.621,1.458,'#6ecdc4',.221],
    [.687,1.461,'#328685'],[.692,1.376,white],[.178,1.224,'#66a8b0']
  ],60);
  rim(s,0,.678,0,1.444,.064,'#fff5e5',58);
  rim(s,0,.185,0,1.304,.018,'#f8da81',52);
  rim(s,0,.586,0,1.451,.013,'#fff4d8',54);
  s.disc(0,.652,0,1.397,1.397,'#adf0f7',0,60);
  s.blob([0,.407,1.432],[.339,.169,.035],'#3b938d',-1);
  s.blob([0,.423,1.447],[.325,.163,.034],'#ffda8e',-1);
  s.blob([0,.427,1.47],[.291,.139,.031],'#fffaeb',-1);
  pawPrint(s,0,.423,1.498,.126,'#ea8b52');
  for(const k of [-1,1])for(let j=0;j<4;j++){
    const a=k*(.368+j*.192),y=.386+.076*cos(j*2.96);
    s.blob([1.407*sin(a),y,1.407*cos(a)],j%2?.025:.043,white,2);
  }
}
function foam(s){
  const rnd=randomSequence(513);
  for(let i=0;i<83;i++){
    const a=TAU*i/83,r=.882+rnd()*.441;
    const size=.065+rnd()**2*.175;
    const x=cos(a)*r;
    const y=.677+Math.max(0,Math.abs(x)-.66)*(.478*rnd())+(sin(a)<0?.106:0);
    s.blob([x,y,sin(a)*r],[size*1.145,size,size],i%4===1?'#d9f7fc':white,2);
    if(i%3===2)s.blob([x-.03,y+.068,sin(a)*r+.094],size*.561,white,2);
  }
}
function bubble(s){
  // Silvery thin edges leave the desktop visible through the middle.
  const p=arc(26,u=>[cos(TAU*u),sin(TAU*u),0]);
  s.tube(p,.067,['#f7feff','#cfedff','#cbfbff'],6);
  s.tube(arc(12,u=>[.822*cos(1.85+.92*u),.822*sin(1.85+.92*u),.11]),.118,white,7);
  s.tube(arc(12,u=>[.832*cos(4.565+1.355*u),.832*sin(4.565+1.355*u),.1]),.102,'#ffcddd',7);
  s.blob([.377,.615,.11],.139,white,1);
}
export function makeBath(root,mat){
  const body=group(root,[0,-.021,.222]);
  body.scale.z=.776;
  piece(body,mat,tub);
  const suds=piece(body,mat,foam);
  const duck=piece(body,mat,duckling);
  const scrub=piece(root,mat,sponge);
  const froth=group(root);
  const seed=piece(froth,mat,bubble);
  const bubbles=[seed];
  for(let i=1;i<15;i++){
    const copy=seed.clone();froth.add(copy);bubbles.push(copy);
  }
  return {body,suds,duck,scrub,bubbles};
}

function packet(s){
  const red='#ed5441',dark='#a32936',yellow='#fff1c2';
  // Top seam is open. The packet crumples toward the bottom as it empties.
  const rows=[[.025,.125,.043],[-.096,.162,.058],[-.286,.182,.102],[-.905,.17,.075],[-1.08,.181,.018]];
  let previous;
  for(const [y,w,d] of rows) {
    const loop=Array.from({length:24},(_,i)=>[cos(i*TAU/24)*w,y,sin(i*TAU/24)*d]);
    if(previous)s.band(previous,loop,y>-.1?yellow:red,.203);
    previous=loop;
  }
  for(let i=0;i<9;i++)s.box([-.164+.041*i,-1.13,0],[.041,.106,.027],i%2?'#bf3630':dark);
  for(const y of [-.982,-.141])s.box([0,y,.064],[.32,.027,.023],'#ffd88c');
  s.blob([0,-.48,.092],[.149,.191,.018],yellow,-1);
  s.blob([-.019,-.48,.108],[.081,.053,.014],dark,2);
  s.tri([.031,-.477,.128],[.103,-.417,.128],[.103,-.543,.128],dark);
  s.blob([-.057,-.464,.121],.014,white,1);
  for(let i=0;i<2;i++)s.blob([0,-.783+i*.072,.097],[.098-i*.031,.02,.014],yellow,2);
}
export function makeTreat(root,mat){
  const tube=group(root);
  const sleeve=piece(tube,mat,packet);
  const tip=piece(tube,mat,s=>{
    s.blob([0,.015,0],[.119,.066,.062],'#ec8c64',-1);
    s.tube([[0,0,0],[0,.077,0],[-.038,.141,0],[-.023,.163,.021]],[.087,.074,.041,.007],'#ffb78a',13);
  });
  return {tube,sleeve,tip};
}

export function makeMouse(root,mat){
  const body=group(root);
  piece(body,mat,s=>{
    s.blob([.012,.205,0],[.35,.225,.194],'#948397',-1,[0,0,.054]);
    s.blob([-.203,.186,.018],[.234,.173,.191],'#c9b9b2',-1);
    for(const k of [-1,1]){
      s.blob([-.268,.154,.125*k],[.154,.093,.091],'#fff1d7',2);
      s.blob([-.081,.365,.106*k],[.144,.148,.06],'#8d788a',-1,[0,0,-.216*k]);
      s.blob([-.092,.369,.148*k],[.106,.104,.039],'#ffa8ac',-1);
      blackEye(s,-.261,.247,.159*k,.048);
    }
    s.blob([-.437,.149,0],.049,'#f2777e',2);
    for(const k of [-1,1])for(let j=0;j<2;j++)
      s.tube([[-.371,.15,.194*k],[-.26,.122+j*.041,.234*k],[-.121,.067+.107*j,.273*k]],.007,ink,5);
    // Little white stitches and a yellow thread collar on the toy mouse.
    for(let j=0;j<4;j++)s.blob([.017+j*.063,.265-j*.009,.183-j*.009],[.018,.008,.007],white,1);
    s.blob([-.028,.166,.207],.044,gold,2);
  });
  const feet=[];
  for(const k of [-1,1])for(const j of [-1,1]){
    feet.push(piece(body,mat,s=>s.blob([0,0,0],[.089,.045,.049],pink,1),[j*.186,.052,k*.106]));
  }
  const tail=group(body,[.298,.148,0]);
  piece(tail,mat,s=>s.tube(arc(21,u=>[u*.653,.072*sin(u*6.2)-.003*u,.071*sin(u*6.2)]),
    arc(21,u=>.033*(1-.72*u)),'#ff9890',9));
  return {body,feet,tail};
}

function wing(s,side){
  // Two lobes, scalloped dark rim and individually placed eyespots per wing.
  const palette=['#4c3258','#ed8365','#ffca69','#fff7be'];
  for(const upper of [true,false]){
    const v=upper?1:-1,w=upper?.448:.342,h=upper?.392:.232;
    function path(u,k,z){
      const a=u*TAU,bulge=1+.042*cos(a*6);
      const x=w*(.553+.481*k*cos(a)*bulge);
      const y=v*(h*(.466+.494*k*sin(a)*bulge)+x*.422-.074);
      return [side*x,y,z+.073*x];
    }
    for(let j=0;j<3;j++){
      const center=path(0,0,j*.008);
      const points=arc(42,u=>path(u,1-j*.214,j*.008));
      for(let k=0;k<42;k++){
        const b=points[k],c=points[k+1];
        const tint=j===0?palette[0]:blend(palette[j],palette[j+1],.45+.35*cos(k*TAU/42));
        s.gradient(center,b,c,palette[Math.max(0,j-1)],tint,tint);
      }
    }
    for(const i of [0,1,2])s.blob(path(.032+i*.082,.882,.024),.018,white,1);
    for(const i of [0,1,2])s.blob(path(.141,.325,.032+i*.01),[.049-i*.016,.051-i*.016,.012],['#5b354b','#ff9194',white][i],2);
    for(let i=0;i<3;i++)s.tube([[side*.021,0,.03],path(.004+i*.117,.753,.029)],.006,'#aa534a',5);
  }
}
export function makeButterfly(root,mat){
  const body=group(root);
  const wings=[-1,1].map(k=>piece(body,mat,s=>wing(s,k)));
  piece(body,mat,s=>{
    s.blob([0,.05,.033],[.039,.192,.048],ink,2);
    s.blob([0,.226,.04],.061,ink,2);
    for(const k of [-1,1]){
      s.tube([[k*.019,.241,.05],[k*.046,.318,.05],[k*.115,.365,.05]],.009,ink,5);
      s.blob([k*.116,.366,.05],.019,gold,1);
    }
  });
  return {body,wings};
}

import { group, piece, blend, starPoints, TAU } from './shapes.js';
import { styleFor } from './fish-style.js';

const sides=[-1,1];
const black='#192447',gold='#ffc746';
function spark(s,x,y,z,r,c) {
  const p=starPoints(x,y,z,r,4,.36);
  s.fan([x,y,z+.009],p,c);
  s.fan([x,y,z-.009],p,c);
}

// A wrap around the body, from nose to tail. Use curves on the actual
// ellipsoid for the markings, so that stripes stay attached as a fish turns.
function paintBody(s,c,w,h,d) {
  const {body,belly,white,ink,fin,pattern}=c;
  const ring=(u,r=1)=>Array.from({length:32},(_,j)=>{
    const a=TAU*j/32, t=Math.cos(u)*r;
    return [Math.sin(u)*w,h*t*Math.sin(a),d*t*Math.cos(a)];
  });
  let lower;
  for(let i=0;i<=34;i++) {
    const u=(i/34-.5)*Math.PI, upper=ring(u);
    if (i) for(let j=0;j<32;j++) {
      const k=(j+1)%32;
      const x=(lower[j][0]+upper[j][0])/(2*w);
      const y=(lower[j][1]+upper[k][1])/(2*h);
      const slope=y-.24*x;
      let tone=y<-.5?belly:body;
      if (pattern==='split' && x>.04+.24*y) tone=fin;
      if (pattern==='tang' && x>-.38 && x<.91 && y<.72-x*.26 &&
          y>-.44+.2*x && Math.pow(x-.25,2)+Math.pow(y-.086,2)>.112) tone=ink;
      s.quad(lower[j],lower[k],upper[k],upper[j],tone,slope<-.62?.83:slope<-.14?.94:1);
    }
    lower=upper;
  }
  // Parametric strips, outlined with a slightly wider layer beneath.
  const stripe=(x,width,tone,rise,bend,pitch=0)=>{
    const bands=Array.from({length:3},(_,n)=>Array.from({length:32},(_,j)=>{
      const a=TAU*j/32;
      const u=x+width*(n-1)+bend*Math.cos(a)**2+pitch*Math.sin(a);
      const radius=Math.cos(u)*rise;
      return [w*Math.sin(u)*rise,h*radius*Math.sin(a),d*radius*Math.cos(a)];
    }));
    for(let n=1;n<3;n++)s.band(bands[n-1],bands[n],tone,.08);
  };
  if (pattern==='bands') {
    for (const [x,r,b] of [[-.39,.118,.06],[.38,.147,-.14],[1,.074,-.07]]) {
      stripe(x,r+.048,ink,1.019,b);
      stripe(x,r,white,1.04,b);
    }
  }
  if (pattern==='bars'||pattern==='flame') {
    for (const x of [-.4,.19,.76]) stripe(x,.126,fin,1.018,-.063,pattern==='bars'?.14:-.16);
  }
  if (pattern==='rays') for(let i=0;i<5;i++)stripe(-.486+i*.352,.044,fin,1.016,-.055,.257);
  for(const side of sides) {
    const spot=(x,y,rx,ry,tone,a=0)=>{
      const z=d*Math.sqrt(Math.max(0,1-x*x-y*y));
      s.blob([x*w,y*h,z*side],[rx,ry,.029],tone,1,[-y*side*.7,x*side*.6,a],.22);
    };
    if (['koi','tricolor','goldfish','bloom','flame'].includes(pattern)) {
      spot(-.54,.63,.095,.058,fin,.18);
      spot(.19,.38,.088,.088,fin,-.5);
      spot(.54,.05,.051,.083,pattern==='tricolor'?black:fin,.41);
      spot(-.08,-.17,.055,.079,pattern==='tricolor'?black:fin,.24);
    }
    if (pattern==='stripe') {
      for(let i=0;i<3;i++)spot(-.22+.334*i,.34,.089,.022,fin,-.088);
    }
    if (pattern==='eclipse') {
      spot(.34,.28,.084,.091,fin);
      spot(.285,.25,.053,.064,ink);
    }
    if (pattern==='scales'||pattern==='spots'||pattern==='box'||pattern==='spikes'||pattern==='stars') {
      for(let j=0;j<10;j++) {
        const x=(j%4)*.28-.215-.095*(j>3?1:0),y=.625-.404*Math.floor(j/4);
        const r=pattern==='scales'?.03:j%2?.025:.016;
        if (pattern==='stars') spark(s,x*w,y*h,d*side,r*1.47,white);
        else spot(x,y,r,r*.89,j%3?fin:white);
      }
    }
    spot(-.33,.8,.047,.014,white,.3);
    spot(-.092,.858,.015,.012,white);
  }
}

// Static portions share one vertex-colour mesh per resident. Fins or
// tentacles turn on a second mesh, no per-frame geometry generation.
export function createSwimmer(parent,material,fish) {
  const c=styleFor(fish),{arch,pattern,body,fin,white,ink,shade,belly}=c;
  const g=group(parent);
  const horizontal=['tang','reef','koi','puffer'].includes(arch);
  const round=arch==='puffer',koi=arch==='koi',tang=arch==='tang';
  const w=round?.239:koi?.356:.299,h=round?.228:tang?.221:koi?.159:.18,d=round?.189:.139;
  let tail;
  piece(g,material,s=>{
    s.cel=true;
    const oval=(x,y,z,a,b,r,tone,angle=0,light=.86,detail=1)=>
      s.blob([x,y,z],[a,b,r],tone,detail,[0,0,angle],light);
    const eye=(x,y,z,r,side=1)=>{
      const dot=(dx,dy,dz,k,paint,ratio=1)=>oval(x+dx*r,y+dy*r,(z+dz*r)*side,r*k,r*k*ratio,r*k*.51,paint,0,0,2);
      dot(0,0,0,1.1,ink,1.07);
      dot(0,0,.1,1,white,1.07);
      dot(-.12,.02,.38,.81,black,1.05);
      dot(-.06,-.39,.676,.399,'#355686',.48);
      dot(-.33,.323,.746,.257,'#ffffff');
      dot(.19,-.269,.771,.127,'#ffffff');
    };
    const smile=(y,z,r=.035)=>s.tube([[-r,y,z],[0,y-.014,z+.005],[r,y,z]],.007,black,6);
    if (horizontal) {
      // Low contrast contour, thin dorsal and anal fins, a cheek and a curved mouth.
      oval(.016,h*.77,0,koi?.178:.138,tang?.136:.101,.043,ink,-.18);
      oval(.006,h*.77,0,koi?.164:.127,tang?.121:.088,.052,fin,-.18);
      oval(.107,-h*.78,0,.117,.066,.044,fin,-.28);
      if(pattern==='spikes')for(let j=0;j<12;j++) {
        const a=j*TAU/12;
        s.pole([.22*Math.cos(a),.194*Math.sin(a),0],[.281*Math.cos(a),.278*Math.sin(a),0],.041,fin,.002);
      }
      paintBody(s,c,w,h,d);
      for(const side of sides) {
        // A flatter, tinted contour hugs the silhouette from either profile.
        const outline=Array.from({length:44},(_,j)=>[Math.cos(j*TAU/44)*(w+.007),Math.sin(j*TAU/44)*(h+.007),0]);
        if(side===1)s.fan([0,0,0],outline,ink);
        const z=d*.765;
        eye(-.606*w,h*.13,z,round?.067:.059,side);
        oval(-.512*w,-h*.236,d*.849*side,.044,.021,.013,'#ff9088',.07,0);
        const arm=(a,b,r,tone,off)=>oval(.094,-.058,(d+off)*side,a,b,r,tone,-.43);
        arm(.108,.055,.015,ink,.009);
        arm(.099,.048,.026,fin,.019);
        oval(.069,-.035,(d+.042)*side,.052,.009,.006,white,-.38,0);
        s.tube([[-.968*w,-.154*h,.28*d*side],[-.911*w,-.253*h,.406*d*side],[-.854*w,-.182*h,.524*d*side]],.008,black,6);
      }
    } else if (arch==='crab') {
      for(const side of sides) {
        for(let i=0;i<3;i++) {
          const y=-i*.058,x=side*(.317-i*.022);
          s.tube([[side*.137,y,0],[x*.92,y+.003,0],[x,y-.063,0],[x*.973,y-.09,0]],[.038,.027,.016,.006],fin);
        }
        s.pole([side*.146,0,0],[side*.26,.155,.01],.043,shade);
        for (const p of [-1,1]) oval(side*.275+p*.04,.16,.024,.056,.095,.067,body,-p*.452);
        oval(side*.276,.117,.024,.098,.069,.064,fin);
        oval(side*.304,.188,.081,.03,.012,.013,white,.18,0);
      }
      oval(0,-.022,0,.233,.175,.165,body,0,1,-1);
      oval(0,-.094,.065,.196,.11,.119,belly,0,.61,2);
      for (const side of sides) {
        oval(.093*side,.083,.079,.084,.094,.067,body);
        eye(.095*side,.069,.144,.054);
        oval(.144*side,-.017,.133,.043,.019,.019,'#ff9883',0,0);
      }
      smile(-.025,.174);
    } else if (arch==='jelly'||arch==='octopus') {
      const jelly=arch==='jelly';
      const y=jelly?.075:.064;
      if(pattern==='ears'||pattern==='squid') for(const p of sides)oval(.205*p,.141,-.017,.126,.066,.051,fin,.538*p);
      if(pattern==='squid')s.pole([0,.159,0],[0,.367,0],.187,body,.039,16);
      oval(0,y,0,.237,jelly?.196:.227,.2,body,0,.79,-1);
      if (jelly) {
        oval(0,-.011,0,.249,.102,.211,body,0,.7,-1);
        for(let i=-2;i<=2;i++) oval(i*.087,-.05+.004*i*i,.149-.016*i*i,.074,.049,.058,belly);
      }
      if (pattern==='rings'||pattern==='spots'||pattern==='bubbles') for(let n=-2;n<=2;n++) {
        oval(n*.068,.206-Math.abs(n)*.01,.148,.024,.026,.02,fin);
        if(pattern==='rings')oval(n*.068,.206-Math.abs(n)*.01,.161,.015,.015,.012,body);
      }
      if (pattern==='moon'||pattern==='sun'||pattern==='diamond') spark(s,0,.21,.178,.047,c.spot);
      for(const side of sides) {
        eye(.09*side,y+.009,.181,.046);
        oval(.137*side,.032,.163,.036,.018,.018,'#ff999b',0,0);
      }
      if (jelly) smile(.033,.207,.028);
      else {
        oval(0,.016,.207,.046,.036,.039,fin);
        oval(0,.016,.242,.026,.018,.005,ink);
      }
      oval(-.128,.188,.121,.054,.018,.012,white,.56,0);
    } else {
      const curl=Array.from({length:20},(_,j)=>{
        const a=j*.295,r=.105-.004*j;
        return [.017+r*Math.cos(a),-.195-r*Math.sin(a),0];
      });
      s.tube([[.016,.129,0],[.076,.055,0],[.091,-.072,0],...curl],
        [.073,.107,.097,...curl.map((_,j)=>.051-.0021*j)],body,12);
      oval(.043,-.035,.02,.076,.118,.094,belly,.32);
      oval(-.029,.16,0,.158,.135,.129,body,0,.8,-1);
      s.pole([-.118,.152,0],[-.25,.076,0],.046,body,.054);
      oval(-.246,.078,0,.026,.058,.06,fin,.42);
      for(let i=0;i<3;i++)oval(.024+i*.04,.276-.015*i,0,.032,.06,.038,fin,-.16*i);
      for(const side of sides) {
        eye(-.073,.17,.114,.057,side);
        oval(-.019,.11,.123*side,.041,.015,.014,'#ffada1',.3,0);
        if (pattern==='spots') for(let i=0;i<3;i++)oval(.116,.081-.043*i,side*.086,.02,.02,.021,fin);
      }
    }
    if (pattern==='crown'||pattern==='stars') {
      const x=horizontal?-.1:0,y=horizontal?h+.01:.249;
      for(let i=-1;i<=1;i++)s.pole([x+i*.047,y,0],[x+i*.07,y+.08-.025*Math.abs(i),0],.043,gold,.012);
      oval(x,y,.01,.102,.025,.053,gold);
    }
    if (fish.variant!=='normal') {
      const chroma=fish.variant==='chromatic';
      const colors=chroma?['#ff89c6','#4cdffa','#ffda3c']:['#ffcd43','#fffbad'];
      colors.forEach((color,i)=>spark(s,-.271+.293*i,.229+.147*(i%2),.133,.049,color));
    }
  });
  if(horizontal) {
    tail=piece(g,material,s=>{
      s.cel=true;
      for(const side of sides) {
        const z=[0,0,-side*.76],size=round?.079:koi?.138:.116;
        const tip=[size*.866,size*.544*side,0];
        s.blob(tip,[size*.63,size*1.075,.035],ink,2,z);
        s.blob(tip,[size*.57,size,.044],fin,2,z);
        s.blob(tip,[.015,size*.667,.048],belly,1,z,.27);
      }
    },[w*.819,0,0]);
  } else if(arch==='jelly'||arch==='octopus') {
    tail=piece(g,material,s=>{
      const jelly=arch==='jelly';
      for(let i=-2;i<=2;i++) {
        const path=Array.from({length:11},(_,j)=>[i*.071*(1+j*.056)+.022*Math.sin(i+j*.72),
          -(1-.069*Math.abs(i))*j*.023,-.05+.048*Math.cos(j*.5+i)]);
        s.tube(path,path.map((p,j)=>jelly?.024-j*.001:.051-j*.00287),i%2?body:fin);
        s.blob(path[10],jelly?.017:.026,jelly?belly:fin,1);
      }
    },[0,-.063,0]);
  } else if(arch==='seahorse') {
    tail=piece(g,material,s=>{
      s.blob([.036,0,0],[.068,.118,.032],fin,2,[0,0,-.72]);
      s.blob([.091,.021,0],[.026,.069,.024],belly,1,[0,0,-.67]);
    },[.146,.011,0]);
  }
  g.userData.horizontal=horizontal;
  g.userData.swim=t=>{
    if(!tail)return;
    if(horizontal||arch==='seahorse') tail.rotation.y=.67*Math.sin(t*7);
    else tail.rotation.z=.183*Math.sin(t*4.8);
  };
  return {g,arch,horizontal,fish};
}

export const catchModel=(parent,mat,fish)=>createSwimmer(parent,mat,fish).g;

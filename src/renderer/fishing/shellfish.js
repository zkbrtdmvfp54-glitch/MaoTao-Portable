import { blend, piece, TAU } from './shapes.js';
import { cheek, eye, foil, sides } from './anatomy.js';

// A logarithmic whorl with a rolled lip. The mantle grows with the
// radius, so the opening and the inner coils meet even in side views.
export function whorl(s,x,y,z,size,base,stripe) {
  const path=[],radii=[],tones=[];
  for(let j=0;j<=100;j++){
    const u=j/100;
    const a=u*TAU*1.875+4.216;
    const r=.164*size*Math.exp((u-1)*2.49);
    path.push([x+Math.cos(a)*r,y+Math.sin(a)*r,z]);
    radii.push(r*(.613+.011*Math.cos(1.22*j)));
    tones.push(j>97?base:j%6<2?stripe:blend(base,stripe,j%6===2?.43:.083));
  }
  s.tube(path,radii,tones,24);
  const [u,v,w]=path.at(-1),r=radii.at(-1);
  const lip=Array.from({length:33},(_,i)=>{
    const a=i*TAU/32;
    return [u+Math.cos(a)*r*.646,v+Math.cos(a)*r*.747,w+Math.sin(a)*r];
  });
  s.fan([u,v,w],lip,blend(stripe,'#3e1c2c',.48));
  s.tube(lip,r*.131,base,8);
  for(const k of sides){
    const dot=path.map(([xx,yy],i)=>[xx,yy,z+radii[i]*k]);
    s.tube(dot,dot.map((_,i)=>radii[i]*.044),blend(base,'#fffcf1',.74),5);
  }
}

export function shellfish(g,mat,c,id) {
  const {body,fin,belly,white,shade,ink,pattern}=c;
  const hermit=pattern==='shell',king=pattern==='spikes'||pattern==='crown';
  const red=blend(body,fin,.22),punct=blend(fin,white,.45),limbs=[];
  const x=hermit?-.086:0;
  piece(g,mat,s=>{
    if(hermit)whorl(s,.061,.147,-.082,1.169,'#fff2d0',fin);
    s.blob([x,-.044,.003],[hermit?.17:.228,.13,.172],red,-1);
    s.blob([x,-.085,.062],[hermit?.147:.196,.083,.134],belly,-1);
    const bumps=king?13:7;
    for(let j=0;j<bumps;j++){
      const a=(j/(bumps-1)-.5)*Math.PI;
      const p=[x+Math.sin(a)*(hermit?.149:.208),-.049+Math.cos(a)*.133,.06];
      if(king)s.pole(p,[p[0]+Math.sin(a)*.052,p[1]+Math.cos(a)*.053,p[2]+.012],.024,punct,.001,9);
      else s.blob(p,.023,body,1);
    }
    for(const k of sides){
      const stalk=hermit?.127:.087;
      s.tube([[x+.061*k,.013,.115],[x+.074*k,stalk,.139]],[.023,.018],body,9);
      s.blob([x+.079*k,stalk,.149],.054,body,2);
      eye(s,[x+.079*k,stalk,.193],.045,1,fin);
      cheek(s,[x+.105*k,-.028,.165],.031,1);
      if(hermit)s.tube([[x+.102*k,.015,.153],[x+.144*k,.071,.19],[x+.219*k,.117,.189]],[.008,.004,.001],red);
      for(let j=0;j<3;j++){
        s.blob([x+(.128+.021*j)*k,.007-.021*j,.126-.017*j],[.009,.007,.007],punct,1);
      }
      // Four pairs of jointed walking legs curve around the carapace.
      for(let i=0;i<4;i++){
        const span=(king?.391:hermit?.26:.344)-.029*i,z=-.091+.068*i;
        const joint=[x+k*span,-.061-i*.023,z];
        const ankle=[x+k*(span-.013),-.162-i*.016,z+.016];
        s.tube([[x+.116*k,-.091,z],[x+.198*k,-.047-.024*i,z],joint,ankle,[ankle[0]-k*.049,ankle[1]-.04,z+.042]],
          [.021,.025,.019,.012,.002],[red,body,fin,red,punct],8);
        s.blob(joint,.024,fin,1);
        if(king)s.pole(joint,[joint[0]+k*.042,joint[1]+.009,z],.015,punct,.001);
      }
    }
    s.tube([[x-.025,-.047,.197],[x,-.058,.203],[x+.025,-.047,.197]],[.002,.005,.002],ink);
  });
  for(const k of sides){
    const claw=piece(g,mat,s=>{
      s.tube([[0,0,0],[.089*k,-.016,.025],[.146*k,.056,.047]],[.036,.034,.029],shade,10);
      s.blob([.154*k,.099,.051],[.082,.078,.069],body,-1);
      // Opposing fingers taper inward with lighter enamel at the tips.
      for(const j of sides){
        const u=k*(.165+.041*j);
        s.tube([[u,.103,.051],[u+.012*j*k,.156,.051],[u+.019*j*k,.204,.051],[u+.006*j*k,.251-.024*(j<0),.043],[u-.018*j*k,.259-.027*(j<0),.042]],
          [.038,.037,.027,.015,.002],[body,body,red,fin,punct],12);
      }
      s.blob([.173*k,.129,.115],[.026,.009,.007],white,2,[0,0,-.39*k]);
    },[x+k*(hermit?.074:.136),-.045,.14]);
    const scale=id==='sand_crab'?(k>0?1.23:.63):hermit?.73:1;
    claw.scale.setScalar(scale);
    limbs.push({claw,k});
  }
  return t=>{
    for(const {claw,k} of limbs) {
      claw.rotation.z=k*(.123*Math.sin(3.25*t+k)-.061);
      claw.rotation.x=-.091*Math.cos(3.25*t+k);
    }
  };
}

export function seahorse(g,mat,c) {
  const {body,fin,belly,ink,white,pattern}=c;
  const leafy=pattern==='leaf';
  const leaf=(s,x,y,a,len,k)=>{
    const p=(u,v)=>[x+Math.cos(a)*len*u-v*Math.sin(a),y+Math.sin(a)*len*u+v*Math.cos(a),k*.052*u];
    foil(s,[[p(0,0),p(0,.006)],[p(.34,-.026),p(.34,.02)],[p(.66,-.021),p(.66,.032)],[p(1,0),p(1,.003)]],fin,belly,.009);
    s.tube([p(.07,0),p(.67,0),p(1,0)],[.004,.003,.001],body,5);
  };
  piece(g,mat,s=>{
    const spine=[[.006,.224,0],[.067,.17,0],[.072,.101,0],[.039,.045,0],[.031,-.025,0],[.063,-.098,0],[.102,-.142,0]];
    const radii=[.069,.073,.066,.078,.091,.068,.049];
    for(let j=0;j<=37;j++){
      const a=j*.217-.382,r=.123*Math.exp(-j*.034);
      spine.push([.006+r*Math.cos(a),-.209-r*Math.sin(a),0]);
      radii.push(.041-.000987*j);
    }
    s.tube(spine,radii,spine.map((_,i)=>i%3===0?blend(body,fin,.26):body),16);
    s.blob([.002,-.018,.003],[.078,.11,.085],belly,-1,[0,0,.186]);
    for(const k of sides)for(let j=0;j<6;j++){
      const y=.066-.03*j;
      const z=.086*Math.sqrt(1-((y+.018)/.112)**2);
      s.tube([[-.065+.004*(j-2)**2,y,.009*k],[.003,y-.006,z*k],[.062,y+.007,.069*k]],[.001,.004,.002],blend(fin,body,.43),5);
    }
    for(let j=0;j<6;j++){
      const x=.111+.007*Math.cos(j),y=.167-.059*j;
      if(leafy)leaf(s,x,y,.743-j*.32,.138+.042*Math.sin(j),j%2?1:-1);
      else s.pole([x-.02,y,0],[x+.048,y+.033,0],.02,fin,.001,8);
    }
    s.blob([-.022,.206,0],[.129,.113,.103],body,-1,[0,0,-.194]);
    s.tube([[-.087,.174,0],[-.149,.16,0],[-.237,.105,0],[-.249,.102,0]],[.068,.046,.032,.046],body,16);
    s.blob([-.247,.097,0],[.02,.044,.045],fin,2,[0,0,.475]);
    s.blob([-.264,.09,0],[.008,.021,.029],ink,2,[0,0,.475]);
    for(let i=0;i<4;i++){
      const x=-.071+.043*i,y=.282-.01*(i-1)**2;
      if(leafy)leaf(s,x,y,1.926-.571*i,.094,i%2?1:-1);
      else {
        const tip=[x+.013*i,y+.059+.027*Math.cos(i-1.3),0];
        s.tube([[x,y,0],tip],[.032,.009],fin,10);
        s.blob(tip,.016,belly,1);
      }
    }
    for(const k of sides){
      eye(s,[-.068,.215,.095*k],.047,k,fin);
      cheek(s,[-.027,.163,.097*k],.026,k);
      for(let i=0;i<4;i++)s.blob([.035+.017*Math.sin(i),.261-.029*i,k*.086],.009,white,1);
    }
  });
  const dorsal=piece(g,mat,s=>{
    for(let j=0;j<10;j++){
      const a=.86-.176*j;
      const p=[.122*Math.cos(a),.139*Math.sin(a),0];
      const b=[.122*Math.cos(a-.184),.139*Math.sin(a-.184),0];
      s.tri([0,0,0],p,b,j%2?fin:blend(body,fin,.46));
      if(j%2)s.tube([[0,0,0],p],[.005,.002],belly,5);
    }
  },[.092,.026,0]);
  return t=>{dorsal.rotation.y=.735*Math.sin(12*t);};
}

import { blend, mix, piece, TAU } from './shapes.js';
import { bead, cheek, eye, foil, loft, sides } from './anatomy.js';

function turtle(g,mat,c) {
  const {body,fin,ink,belly,white,pattern}=c;
  const beak=pattern==='amber',big=pattern==='ochre';
  const rim=blend(body,'#fff1a1',.64), shell=blend(fin,body,.42);
  const flippers=[];
  piece(g,mat,s=>{
    s.cel=true;
    // A shallow yellow plastron surrounded by marginal scutes, two rows
    // of costal plates and a distinct vertebral row along the curved back.
    s.blob([.039,-.032,0],[.316,.111,.25],rim,-1);
    const dome=(u,v,step=0)=>{
      const a=u*1.566,b=v*1.566;
      const r=Math.cos(a);
      return [.039+.321*Math.sin(a),-.021+(.212+step)*r*Math.cos(b),
        (.257+step)*r*Math.sin(b)*(1-.091*Math.sin(a))];
    };
    const tile=(u1,u2,v1,v2,tone,scute)=>{
      const p=(u,v)=>dome(mix(u1,u2,u),mix(v1,v2,v),scute?.006:0);
      let prev;
      for(let i=0;i<=5;i++) {
        const row=[];
        for(let j=0;j<=6;j++){
          const a=i/5,b=j/6;
          const inset=scute?.04+.065*Math.abs(b*2-1)**4:0;
          row.push(p(mix(inset,1-inset,a),scute?.037+b*.926:b));
          if(i&&j)s.quad(prev[j-1],row[j-1],row[j],prev[j],tone,1-.127*a+.065*Math.sin(b*Math.PI));
        }
        prev=row;
      }
      if(scute){
        const line=[p(.28,.73),p(.23,.53),p(.32,.29),p(.52,.23)];
        s.tube(line,[.001,.004,.004,.001],blend(tone,rim,.46),4);
      }
    };
    for(const k of sides) {
      for(let i=0;i<14;i++){
        const u=i/7-1;
        tile(u,u+1/7,0,k,fin,false);
        const a=dome(u,k),b=dome(u+1/14,k),d=dome(u+1/7,k);
        b[1]-=.011;
        s.tube([a,b,d],[.009,.016,.009],i%2?rim:body,7);
      }
      for(let i=0;i<6;i++){
        const u=-.92+i*.31;
        tile(u,u+.31,.221*k,.866*k,i%2?shell:blend(shell,body,.31),true);
      }
    }
    for(let i=0;i<5;i++)tile(-.87+i*.35,-.52+i*.35,-.22,.22,i%2?body:shell,true);
    s.tube([[.286,-.052,0],[.354,-.057,0],[.415,-.039,0]],[.053,.027,.002],body);
    s.tube([[-.145,-.046,0],[-.29,-.019,0],[-.368,.043,0]],[.09,.076,.08],body,14);
    const r=big?1.084:1;
    s.blob([-.366,.081,0],[.166*r,.157*r,.163*r],body,-1);
    s.blob([-.409,.023,0],[.133,.084,.138],belly,-1);
    s.blob([-.493,.051,0],[beak?.078:.065,.051,.109],rim,-1);
    if(beak)s.tube([[-.508,.057,0],[-.557,.044,0],[-.559,.008,0]],[.043,.021,.003],rim,10);
    s.blob([-.412,.223*r,.039],[.039,.009,.02],white,2,[0,0,.34],0);
    for(const k of sides) {
      eye(s,[-.416,.101,.157*r*k],.059,k,rim);
      cheek(s,[-.35,.029,.157*r*k],.04,k);
      s.blob([-.541,.079,.038*k],.006,ink,1);
      s.tube([[-.543,.021,0],[-.532,.012,.069*k],[-.509,.016,.094*k],[-.488,.036,.112*k]],[.004,.006,.006,.002],fin,7);
      for(let i=0;i<3;i++)s.blob([-.319+i*.032,.152-(i%2)*.048,(.136-.009*i)*r*k],[.013,.014,.012],fin,1);
      // Short hind paddles steer while the broad front pair do the work.
      foil(s,[[[.158,-.06,k*.11],[.285,-.06,k*.081]],
        [[.202,-.111,k*.22],[.352,-.109,k*.178]],
        [[.267,-.121,k*.257],[.364,-.111,k*.24]],
        [[.321,-.101,k*.278],[.337,-.107,k*.275]]],body,rim,.025,1);
    }
  });
  for (const k of sides) {
    const paddle=piece(g,mat,s=>{
      foil(s,[
        [[-.052,0,0],[.07,0,0]],
        [[-.073,-.013,.096*k],[.083,-.019,.096*k]],
        [[-.056,-.039,.198*k],[.126,-.052,.191*k]],
        [[.012,-.075,.282*k],[.149,-.079,.269*k]],
        [[.115,-.094,.334*k],[.186,-.096,.312*k]],
        [[.205,-.087,.362*k],[.211,-.084,.348*k]]
      ],body,rim,.031,1);
      for(let j=0;j<4;j++){
        s.blob([-.032+j*j*.016,-.003-.021*j,(.108+.062*j)*k],[.026,.009,.018],fin,1);
      }
    },[-.174,-.036,k*.137]);
    flippers.push({paddle,k});
  }
  return t=>{
    const a=t*2.34;
    for(const {k,paddle} of flippers) {
      paddle.rotation.x=k*(.08+.51*Math.sin(a));
      paddle.rotation.y=k*(.023+.49*Math.cos(a));
      paddle.rotation.z=-.19*Math.cos(a);
    }
  };
}

function ray(g,mat,c) {
  const {body,fin,ink,white,belly,pattern}=c;
  const manta=pattern==='manta',round=pattern==='lagoon';
  const wings=[];
  piece(g,mat,s=>{
    s.cel=true;
    s.blob([-.122,-.022,0],[.249,.108,.191],belly,-1);
    s.blob([-.108,.02,0],[.266,.138,.206],body,-1);
    s.tube([[-.349,.023,-.094],[-.382,.012,-.05],[-.383,-.004,0],[-.382,.012,.05],[-.349,.023,.094]],.008,ink,7);
    for(const k of sides) {
      if(manta)s.tube([[-.28,.021,.119*k],[-.376,.047,.124*k],[-.429,.083,.091*k],[-.428,.117,.073*k]],[.05,.037,.026,.006],body,10);
      s.blob([-.242,.083,.131*k],[.087,.077,.075],body,-1);
      eye(s,[-.267,.098,.189*k],.049,k,fin);
      cheek(s,[-.202,.045,.196*k],.031,k);
      for(let i=0;i<4;i++)s.tube([[-.219+.036*i,-.091,.051*k],[-.2+.032*i,-.073,.113*k]],[.005,.002],ink,5);
      for(let j=0;j<4;j++)s.blob([-.164+j*.062,.151-.005*(j-1)**2,.047*k],[.016,.009,.015],fin,1);
    }
    s.tube([[.067,.014,0],[.227,.024,0],[.334,.008,0]],[.073,.032,.018],body);
    if(!round)foil(s,[[[.109,.048,0],[.218,.038,0]],[[.193,.125,0],[.208,.121,0]]],body,fin);
  });
  const tail=piece(g,mat,s=>{
    s.tube([[0,0,0],[.154,-.026,0],[.277,-.065,.038],[.359,-.056,.083]],[.02,.013,.007,.003],round?fin:ink);
  },[.299,.014,0]);
  for(const k of sides) {
    const wing=piece(g,mat,s=>{
      const sections=round?
        [[-.261,.242,0,0],[-.237,.214,.019,.091],[-.194,.178,.053,.181],[-.124,.122,.09,.249],[-.073,.07,.109,.27],[-.023,.018,.126,.28]]:
        [[-.241,.255,0,0],[-.184,.212,.016,.135],[-.116,.135,.047,.26],[.009,.107,.078,.39],[.141,.15,.144,.521]];
      const p=([a,b,y,z],u)=>[mix(a,b,u),y,(z+.003)*k];
      foil(s,sections.map(row=>[p(row,0),p(row,1)]),body,manta?white:belly,.029,1);
      if(!manta)for(let i=1;i<4;i++)for(let j=0;j<4-i;j++){
        const v=p(sections[i],.25+.23*j);
        v[1]+=.025;
        s.blob(v,[.018,.009,.018],fin,1);
      }
    },[-.067,.012,k*.096]);
    wings.push({wing,k});
  }
  return t=>{
    tail.rotation.y=.38*Math.cos(t*2);
    for(const {k,wing} of wings)wing.rotation.x=k*(.42*Math.cos(3.18*t)-.031);
  };
}

function oceanFish(g,mat,c) {
  const {body,fin,ink,white,belly,pattern,arch}=c;
  const shark=arch==='shark',hammer=pattern==='hammer',whale=pattern==='constellation';
  const sail=pattern==='sail',tuna=pattern==='tuna',blacktip=pattern==='blacktip';
  const bill=!shark&&!tuna,deep=whale||pattern==='white',nose=bill?-.405:-.469;
  const h=deep?.192:hammer?.135:shark?.16:tuna?.179:.133;
  const d=whale?.198:deep?.18:hammer?.114:.147;
  const tailAt=bill?.316:.329;
  const tip=shark?(blacktip?ink:fin):fin;
  const back=blend(body,ink,.39);
  const sideColor=blend(body,white,.36);
  const coat=(x,y)=> y>.55?blend(body,back,(y-.55)*2):y>.01?blend(sideColor,body,y*2.4):y>-.24?sideColor:y<-.84?belly:white;
  const stations=[
    [nose,whale?0:-.007,.001,.002],
    [nose+.009,.002,h*(whale?.39:.22),d*(whale?.74:.27)],
    [nose+.042,.004,h*(whale?.687:.481),d*(whale?.89:.62)],
    [-.34,.005,h*(bill?.62:.821),d*.864],[-.281,.005,h*.93,d*.959],[-.204,.002,h*.997,d*.997],
    [-.123,.004,h,d],[-.029,.005,h*.981,d*.96],[.049,.006,h*.869,d*.822],
    [.128,.005,h*.685,d*.665],[.197,.002,h*.49,d*.455],[.264,.005,h*.339,d*.314],
    [tailAt,.009,.025,.022],[tailAt+.026,.009,.019,.017]
  ];
  piece(g,mat,s=>{
    s.cel=true;
    const surface=loft(s,stations,coat,32);
    if(bill) {
      s.tube([[nose+.071,.012,0],[nose-.074,.022,0],[-.687,.038,0]],[.028,.017,.001],body,9);
      s.tube([[nose+.039,-.014,0],[nose-.036,-.017,0]],[.019,.002],belly,7);
    }
    if(whale)s.blob([nose+.008,-.012,0],[.017,.029,.119],ink,2);
    if(hammer)s.blob([-.383,.011,0],[.103,.069,.277],body,-1);
    for(const k of sides) {
      if(hammer) {
        s.blob([-.385,.008,.237*k],[.099,.089,.069],body,-1);
        eye(s,[-.4,.024,.297*k],.052,k,white);
        cheek(s,[-.351,-.033,.285*k],.026,k);
      } else {
        const u=bill?-.29:-.332;
        eye(s,surface(u,.145,k,.012),deep?.06:bill?.046:.055,k,tuna?fin:'#56cce7');
        cheek(s,surface(u+.062,-.222,k,.008),.037,k);
      }
      if(!whale)s.tube([surface(nose+.009,-.238,k,.004),surface(nose+.032,-.39,k,.006),surface(nose+.058,-.418,k,.006),surface(nose+.087,-.27,k,.006)],[.003,.006,.007,.003],ink,7);
      const x=shark?-.214:-.189;
      for(let j=0;j<(shark?5:1);j++){
        const u=x+j*.021;
        s.tube([surface(u,.304,k,.004),surface(u+.009,-.03,k,.004),surface(u,-.373,k,.004)],[.002,.005,.002],back,5);
      }
      if(whale)for(let i=0;i<12;i++)for(let j=0;j<4;j++) {
        const x=-.272+i*.05+.018*(j%2), y=.121+j*.252;
        bead(s,surface,x,y,k,.009,.059+.006*i,white);
      }
      if(bill||tuna)for(let i=0;i<9;i++)bead(s,surface,-.1+i*.04,.365,k,.006,.317,bill?body:fin,-.009);
      if(tuna) {
        const stripe=stations.slice(4,-1).map(([u])=>surface(u,-.136,k,.004));
        s.tube(stripe,.006,fin,5);
      }
      const reach=tuna?.187:shark?.197:.147;
      foil(s,[
        [[-.183,-h*.287,k*d*.79],[-.049,-h*.33,k*d*.81]],
        [[-.133,-h*.544,k*(d+.064)],[-.023,-h*.628,k*(d+.067)]],
        [[-.049,-h*.889,k*(d+reach*.68)],[.009,-h*.927,k*(d+reach*.68)]],
        [[.053,-h*1.14,k*(d+reach)],[.061,-h*1.129,k*(d+reach)]]
      ],body,tip,.015,1);
      foil(s,[[[.084,-.053,.015*k],[.169,-.045,.029*k]],[[.192,-.091,.104*k],[.204,-.087,.102*k]]],body,tip,.012,1);
    }
    if(sail) {
      const outline=[.248,.309,.322,.307,.281,.269,.245,.19,.158,.134,.096,.067];
      const edge=outline.map((y,i)=>[-.101+.036*i,y,0]);
      const root=edge.map(([x],i)=>[x-.069,.072-i*.005,0]);
      for(let j=1;j<edge.length;j++) {
        s.quad(root[j-1],root[j],edge[j],edge[j-1],fin);
        s.tube([root[j],edge[j]],[.005,.002],body,4);
        const [x,y]=edge[j];
        s.blob([x-.029,y*.81+.003,0],[.008,.012,.005],white,1);
      }
      s.tube(edge,.005,body,5);
    } else {
      const top=h+(tuna?.118:shark?.142:.104);
      foil(s,[
        [[-.117,h*.71,0],[.089,h*.64,0]],
        [[-.078,h+.038,0],[.051,h+.03,0]],
        [[-.013,top-.038,0],[.039,top-.037,0]],
        [[.041,top,0],[.05,top-.009,0]]
      ],shark?body:fin,tip,.022);
    }
    for(const k of sides) {
      if(shark)foil(s,[[[.201,.032*k,0],[.299,.026*k,0]],[[.277,.088*k,0],[.288,.089*k,0]]],body,tip);
      else for(let j=0;j<5;j++) {
        const x=.15+.031*j,y=(.59*h-j*.011)*k;
        s.tri([x,y*.439,0],[x+.045,y*.328,0],[x+.035,y+.026*k,0],tip);
      }
    }
  });
  const tail=piece(g,mat,s=>{
    for(const k of sides) {
      const length=shark&&k<0?.113:shark?.21:.169;
      const height=shark&&k<0?.127:deep?.205:.177;
      foil(s,[
        [[-.032,0,0],[.096,0,0]],
        [[.009,height*.33*k,0],[.103,height*.35*k,0]],
        [[length*.566,height*.73*k,0],[length*.782,height*.728*k,0]],
        [[length,height*k,0],[length+.007,height*.964*k,0]]
      ],shark?body:fin,tip,.021);
    }
  },[tailAt-.022,.008,0]);
  return t=>{tail.rotation.y=(whale?.423:.59)*Math.sin(t*(deep?3.77:5.46));};
}

export function oceanModel(g,mat,c) {
  if(c.arch==='turtle')return turtle(g,mat,c);
  if(c.arch==='ray')return ray(g,mat,c);
  return oceanFish(g,mat,c);
}

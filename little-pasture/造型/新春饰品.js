// 新春衣橱。每款有独立挂点、姿态响应和小尺寸细节。不会改写小羊原始几何。
const SpringWear=(()=>{
  const {Part,basis,join,point,paint,zero,clamp,spline,tau}=SoftMesh;
  const {sin,cos,sqrt,hypot,abs,PI,min,max,pow}=Math;
  const scarlet=paint('#f24439','#bd2030',.52),red=paint('#df292e','#a31530',.54),
    wine=paint('#ae2130','#761634'),coral=paint('#ff7861','#e74442',.6),rose=paint('#ffabb0','#ef687b'),
    shell=paint('#fff8e9','#e5d4c0',.2),white=paint('#fffefa','#e2e6e0'),gold=paint('#ffce4f','#ed8732',.72),
    sunny=paint('#ffe788','#f5ab36',.74),ochre=paint('#e99632','#c3642b'),honey=paint('#ffb533','#e77527'),
    leaf1=paint('#a6d850','#64ae49',.22),leaf2=paint('#6dbc55','#38804e',.2),leaf3=paint('#45965f','#206048'),
    teal=paint('#28aaa0','#197375',.45),
    ink=paint('#39312f','#211f22'),wood=paint('#8d5039','#643834'),cream=paint('#fff5c9','#ffdb77'),
    spark=paint('#fffdf3','#fff2d4'),blush=paint('#ff947d','#ed685d');
  const dot=(o,c,x,y,z,r)=>o.ball(c,[x,y,z],r);
  function feather(o,where,rotation,w,h,d,c,vein=null,bend=0){
    const p=o.part(where,rotation);
    const span=t=>pow(max(0,sin(PI*t)),.73)*(1.18-.36*t);
    p.patch(c,18,18,(u,t)=>[w*span(t)*sin(tau*u),h*t,d*span(t)*cos(tau*u)+bend*t*t],true);
    if(vein&&p.lod<2)p.tube(vein,[0,.19,.39,.59,.75].map(t=>[0,h*t,d*span(t)+bend*t*t,w*(.068-t*.063)]));
    return p;
  }
  function flower(o,pos,R,c,n=5,angle=0){
    const p=o.part(pos,[angle],null,R);
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      p.ball(c,[-sin(a)*.545,cos(a)*.545,0],[.406,.506,.266],[a,-.14],18);
    }
    dot(p,gold,0,0,.24,.272);
    if(p.lod===0)for(let i=0;i<n;i++){
      const a=i*tau/n;
      dot(p,sunny,sin(a)*.34,cos(a)*.34,.266,.068);
    }
    return p;
  }
  function apple(o){
    const p=o.part([-1.46,31.28,8.55],[.109,.134,-.09],k=>basis([0,-k.fold*2.1,0],[.047*k.gait+.045*k.call],1-.27*k.fold));
    const ruby=paint('#f73e38','#bf1934',.67),shine=paint('#ffedcf','#ffc2a5');
    // A continuous dimple follows the stem. Two high shoulders, one round belly.
    const fruit=(u,v)=>{
      const a=u*tau,t=(v-.5)*PI,q=cos(t),h=sin(t);
      const r=(10.83+1.76*h)*q*(1-.052*cos(2*a)*h*h);
      const y=10+10.7*h-(h>0?2.44*Math.exp(-q*q*11)+.52*cos(2*a)*Math.exp(-q*q*3)*sin(q*4.1):-1.2*Math.exp(-q*q*8));
      return [r*sin(a),y,r*cos(a)*.969];
    };
    p.patch(ruby,64,46,fruit,true);
    const gloss=(a,b,w,h,tilt)=>{
      p.patch(shine,25,4,(u,v)=>{
        const x=w*cos(u*tau)*v,y=h*sin(u*tau)*v;
        const pt=fruit(a+x+y*tilt,b+y-x*tilt);
        return [pt[0]*1.007,10+(pt[1]-10)*1.007,pt[2]*1.007];
      },true);
    };
    gloss(-.111,.707,.022,.078,.086);
    if(o.lod<2)gloss(-.071,.757,.0098,.016,0);
    p.tube(wood,[[0,17.65,0,1.12],[.59,20.13,0,.91],[2.33,23.61,-.26,.82],[3.17,24.39,-.31,.92]]);
    const twig=p.part([1.02,21.04,0],zero,k=>basis(zero,[.135*k.gait+.078*k.call]));
    feather(twig,zero,[1.075,-.05,-.24],3.69,10.66,1.45,leaf2,leaf1,1.12);
  }
  function coffee(o){
    const p=o.part([.58,30.43,7.93],[-.046,.205,-.047],k=>basis([0,-k.fold*2,0],[-.026*k.gait],1-.25*k.fold));
    const espresso=paint('#955439','#713824'),foam=paint('#cf8650','#a85a36');
    p.lathe(red,[[0,0],[7.41,0],[8.2,.95],[8.62,2.61],[10.62,3.86],[12.28,7.34],[12.88,12.9],[13.05,16.82],[12.68,17.59],[11.86,17.46],[11.55,16.62],[11.44,13.8],[0,13.6]],zero,1,60);
    p.ring(gold,[0,2.41,0],8.68,8.68,.7);
    p.ring(shell,[0,17.12,0],12.46,12.46,.89,58);
    if(o.lod<2)p.ring(honey,[0,15.22,0],13.02,13.02,.25);
    p.tube(scarlet,[[-11.3,13.12,0,2.01],[-15.68,13.58,0,1.92],[-18.97,11.96,0,1.85],[-19.52,8.44,0,1.74],[-17.36,5.62,0,1.78],[-14.23,4.91,0,1.86],[-10.53,5.75,0,1.9]],2,true,18);
    p.ball(espresso,[0,16.08,0],[11.92,.4,11.86]);
    p.ball(foam,[.08,16.32,.19],[10.62,.21,10.58]);
    if(o.lod<2){
      p.ring(shell,[0,16.49,0],8.81,8.81,.21);
      p.patch(shell,60,5,(u,v)=>{
        const a=tau*u;
        return [6.3*v*pow(sin(a),3),16.65,-.43*v*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))-.73];
      },true);
    }
    for(const a of [0,PI]){
      const face=p.part(zero,[0,0,a]);
      flower(face,[0,9.52,12.56],3.81,shell,5,.22);
      if(o.lod===0)for(const s of [-1,1]){
        dot(face,sunny,s*5.41,10.01,11.71,.48);
        dot(face,sunny,s*6.46,11.49,11.36,.32);
      }
    }
    if(o.lod<2)for(const s of [-1,1]){
      const steam=p.part([s*3.17,19.81,-3.26],zero,k=>basis([.58*sin(k.sec*2.72+s),.52*sin(k.sec*2.43+s),0],
        [.075*sin(2*k.sec+s)],[1,(1-k.fold*.9)*(.94+.091*sin(3.1*k.sec+s)),1]));
      steam.tube(white,[[.4,0,0,.27],[-.64,1.84,0,.61],[-.09,4.11,0,.69],[.72,5.88,0,.53],[.18,7.66+s*.91,0,.052]]);
    }
  }
  function sprout(o){
    const p=o.part([0,31.34,8.61],[-.071,.1],k=>basis([0,-k.fold*1.65,0],[.088*k.gait],1-.38*k.fold));
    const stem=paint('#86bb44','#4b853a');
    p.tube(stem,[[0,0,0,1.29],[-.65,4.93,.4,1.12],[-.28,8.46,.13,1],[1.33,12.6,0,.79]]);
    const big=p.part([.46,10.42,0],zero,k=>basis(zero,[.175*k.gait+.13*k.call,-.047*k.gait]));
    const small=p.part([.16,10.18,0],zero,k=>basis(zero,[.123*k.gait-.14*k.call,.052*k.gait]));
    feather(big,zero,[-.877,-.16,-.03],5.48,15.88,2.14,leaf2,leaf1,2.07);
    feather(small,zero,[1.191,.052,-.21],4.56,13.68,1.87,leaf1,sunny,1.66);
  }

  function ingot(o){
    const p=o.part([0,30.04,8.85],[.012,.145,-.072],k=>basis([0,-k.fold*1.66,0],[.052*k.gait],1-.24*k.fold));
    const shape=[[0,0,0],[7.4,4.86,.2],[10.3,6.86,1.5],[13.12,8.93,5.48],[16.36,9.74,8.56],[17.42,9.98,10.12],[16.12,9.01,10.06],[11.11,6.93,7.41],[6.57,3.53,6.97],[0,0,6.83]];
    const curve=(u,t)=>{
      const a=u*tau,[w,d,h]=spline(shape,t);
      const f=sin(a),R=Math.pow(f,4);
      return [w*f,h+5.87*R*(w/17.42)**1.58,d*cos(a)];
    };
    // Both ends of the boat rise above the solid gold centre.
    p.patch((u,v)=>v<=5/9?gold:ochre,64,36,curve,true);
    p.patch(sunny,64,10,(u,v)=>{
      const [x,y,z]=curve(u,5/9),a=u*tau,b=v*tau,r=1.06;
      return [x+r*sin(a)*cos(b),y+r*sin(b),z+r*cos(a)*cos(b)];
    },true);
    p.ball(gold,[0,9.57,0],[9.73,8.52,7.21]);
    p.ball(cream,[-3.48,15.65,3.87],[2.44,.49,.88],[.38,.63,.06]);
    p.ball(cream,[4.32,14.95,-4.52],[1.89,.53,.96],[-.41,-.66,.04]);
    if(o.lod<2){
      for(const a of [0,PI]){
        const knot=p.part(zero,[0,0,a]);
        knot.ball(honey,[0,6.3,9.18],[3.6,3.06,.7]);
        knot.ball(sunny,[0,6.3,9.59],[3.08,2.66,.64]);
        knot.patch(ochre,8,3,(u,v)=>[2.24*u-1.12,5.3+v*2.04,10.28]);
      }
    }
  }
  function plum(o){
    const p=o.part([-16.79,24.37,23.24],[.114,-.622,-.428],k=>basis([0,0,-1.8*k.fold],[.025*k.gait],1-.16*k.fold));
    feather(p,[-2.97,1.55,.25],[1.21,-.11,-.32],3.82,13.41,1.66,leaf3,leaf1,.43);
    feather(p,[1.31,2.6,-.4],[.195,.21,-.34],3.02,11.74,1.31,leaf2,leaf1,-.75);
    feather(p,[4.7,-.09,.04],[-1.934,-.076,.11],2.76,10.69,1.27,leaf3,leaf1,.64);
    p.tube(wood,[[-7,-3,0],[-8.63,2.52,0],[-8.78,6.14,0],[-10.47,9.32,0]],.67);
    dot(p,rose,-10.98,9.51,.21,2.16);dot(p,coral,-7.61,7.37,.42,1.37);
    const redBloom=p.part([-2.68,-.26,1.03],[.31,0,-.06],k=>basis(zero,[.036*k.gait]));
    flower(redBloom,zero,7.82,scarlet,5,.164);
    flower(p,[6.68,4.41,.66],5.57,rose,5,.39);
    const dangler=p.part([-5.01,-4.63,.68],[-.096,.03],k=>basis(zero,[.155*k.gait+.078*k.call],1-.27*k.fold));
    dangler.tube(red,[[0,.86,0],[0,-4.49,1.58],[.21,-8.32,3.28]],.42);
    dot(dangler,gold,.13,-4.54,1.66,1.28);
    dot(dangler,red,.23,-9.41,3.51,2.04);
    dot(dangler,gold,.23,-11.73,3.51,.88);
    dot(dangler,cream,-.53,-8.77,5.21,.47);
  }

  // Loops go through the actual tips of the two animated ears.
  function lantern(o){
    for(const s of [-1,1]){
      const base=o.part(zero,zero,k=>{
        const tip=k.tips?.[s]||[s*8.12,s*2.1,0];
        return basis(tip,[s*.147+.147*k.gait-.082*s*k.call,.038,0],1-.38*k.fold);
      });
      const loop=base.part([0,-1.24,.42],[0,0,.33*s]);
      loop.tube(gold,Array.from({length:17},(_,i)=>[1.44*sin(tau*i/16),2.11*cos(tau*i/16),1.68*sin(tau*i/16)]),.478,false,10,42);
      const p=base.part([0,-10.44,2.46]);
      const radius=(a,t)=>6.51*(1-.048*cos(10*a))*Math.pow(Math.max(.01,cos(t*1.358)),.53);
      p.patch(scarlet,80,21,(u,v)=>{
        const a=u*tau,t=2*v-1,R=radius(a,t);
        return [R*sin(a),5.24*t,R*cos(a)];
      },true);
      if(o.lod!==2)for(let j=0;j<10;j++){
        const a=(j+.0)*tau/10;
        const line=Array.from({length:11},(_,k)=>{
          const t=k/5-1,R=radius(a,t);
          return [R*sin(a),t*5.24,R*cos(a)];
        });
        p.tube(j%2?coral:gold,line,.194,false,7,20);
      }
      for(const d of [1,-1]){
        p.ball(wine,[0,d*5.09,0],[3.76,.74,3.76]);
        p.lathe(gold,[[0,-.81],[2.64,-.81],[3.15,-.68],[3.11,.68],[2.69,.81],[0,.81]],[0,d*5.78,0],1,22);
      }
      dot(p,teal,0,7.02,0,1.17);
      const pendant=p.part([0,-6.01,0],zero,k=>basis([0,0,0],[.196*k.gait+.083*s*sin(3.1*k.sec)]));
      dot(pendant,red,0,-1.5,0,1.4);
      pendant.lathe(honey,[[0,-7.66],[1.89,-7.65],[2.16,-7.4],[1.22,-3.18],[0,-2.61]],zero,1,22);
      pendant.ring(sunny,[0,-3.92,0],1.39,1.39,.41,19);
      if(!o.lod)for(const a of [-.84,.53,2.74,3.82]){
        pendant.tube(ochre,[[1.52*sin(a),-4.18,1.5*cos(a)],[2.07*sin(a),-7.42,2.05*cos(a)]],.12,false,6);
      }
    }
  }
  // Two opposite helical paddles on one vertical bamboo shaft.
  function rotor(o){
    const bamboo=paint('#f7c86f','#d78634',.36),twig=paint('#ffe6a3','#e8a348',.28);
    const p=o.part([.1,31.64,6.57],[.04,.115,-.047],k=>basis([0,-2.2*k.fold,0],[.057*k.gait],1-.29*k.fold));
    p.tube(bamboo,[[0,-3.65,0,1.14],[0,6.5,0,1.11],[0,14.47,0,1.06]],1,true,18);
    if(o.lod<2){
      p.tube(twig,[[-.52,.62,.86],[-.52,6.23,.94],[-.52,13.51,.9]],.19,true,7);
      p.ring(ochre,[0,7.25,0],1.09,1.09,.21,18);
      p.ring(sunny,[0,7.52,0],1.12,1.12,.18,18);
    }
    p.ball(teal,[0,2.97,0],[2.45,1.74,2.45]);
    p.ring(gold,[0,3.97,0],1.83,1.83,.45,23);
    p.ball(red,[0,12.94,0],[2.33,1.68,2.33]);
    p.ring(sunny,[0,13.84,0],2.26,2.26,.44,24);
    const spin=p.part([0,15.23,0],zero,k=>basis(zero,[0,0,k.rotor??-.22]));
    for(const s of [-1,1]){
      const blade=spin.part(zero,[0,.315,s>0?0:PI]);
      const paddle=(u,t,inflate=1)=>{
        const angle=u*tau;
        const [X,R,Z]=spline([[.48,1.08,.91],[3.8,1.91,.82],[7.5,2.85,.81],[12.8,3.66,.83],[16.89,3.62,.78],[19.89,2.59,.71],[20.71,0,0]],t);
        return [X,.92*t*t+Z*inflate*cos(angle),R*inflate*sin(angle)+1.14*t*t-.5];
      };
      blade.patch(bamboo,28,39,paddle,true);
      blade.patch(scarlet,28,17,(u,v)=>paddle(u,.675+.325*v,1.059),true);
      if(o.lod<2){
        blade.patch(spark,24,3,(u,v)=>paddle(u,.585+.045*v,1.071),true);
        for(const a of [-.62,.59]){
          const line=Array.from({length:9},(_,i)=>paddle(a/tau,.11+.406*i/8,1.05));
          blade.tube(twig,line,t=>.128*sin(PI*t),false,8,14);
        }
      }
    }
    spin.ball(gold,[0,.07,0],[2.83,1.95,2.83]);
    dot(spin,scarlet,0,1.49,0,1.59);
    dot(spin,spark,-.62,2.28,.99,.352);
  }
  function tangyuan(o){
    const p=o.part([0,30.24,8.07],[.046,.136,.012],k=>basis([0,-1.82*k.fold,0],[.041*k.gait],1-.305*k.fold));
    const glaze=paint('#389f99','#1b696e',.68), porcelain=paint('#fffbf4','#e4ddd7',.37);
    p.lathe(glaze,[[0,0],[6.13,0],[6.73,.59],[6.97,1.83],[11.72,4.14],[14.89,8.18],[15.82,11.5],[15.57,12.14],[14.57,12.17],[13.82,10.61],[0,9.24]],zero,1,54);
    p.ring(gold,[0,1.85,0],6.91,6.91,.59);
    p.ring(shell,[0,11.85,0],15.41,15.41,.79,58);
    p.ring(honey,[0,10.34,0],15.64,15.64,.394,58);
    p.ball(cream,[0,11.51,0],[14.73,.8,14.73]);
    if(o.lod!==2)for(let i=0;i<14;i++){
      const side=p.part(zero,[0,0,i*PI/7]);
      const line=Array.from({length:11},(_,i)=>{
        const a=.22*(i-5)/5,h=6.6+1.21*cos(14*a);
        const R=14.12+(h-6.6)*.698;
        return [R*sin(a),h,R*cos(a)];
      });
      side.tube(shell,line,.317,false,6,14);
    }
    const spoon=p.part([9.11,10.67,-1.66],[-.689,-.161],k=>basis(zero,[.047*k.gait]));
    spoon.tube(porcelain,[[0,-.66,0,2.83],[0,4.23,0,1.53],[.11,9.21,.11,1.55],[.36,14.31,0,2.11]]);
    dot(spoon,scarlet,.34,14.16,1.96,.81);
    const pink=paint('#ffc2b8','#e68f91'),rice=paint('#fffef6','#eaddc9'),custard=paint('#ffe393','#f4b55b');
    for(const [i,[x,h,z,R,c]] of [[-6.53,14.55,-3.39,6.17,pink],[5.35,15.02,-4.18,6.23,custard],[.06,14.82,5.53,6.34,rice]].entries()){
      const ball=p.part([x,h,z],[-.063+.086*i,-.18,(i-1)*.13],k=>basis([0,(.52*k.gait+.43*k.call)*(i===1?-.63:1),0]));
      dot(ball,c,0,0,0,R);
      if(i===2&&o.lod<2){
        for(const s of [-1,1]){
          ball.ball(ink,[s*2.21,.66,5.88],[.48,.71,.39]);
          ball.ball(blush,[s*3.17,-.18,5.46],[.87,.41,.39],[0,0,s*.44]);
        }
        ball.tube(wood,[[-.65,.27,6.33],[0,-.16,6.34],[.65,.27,6.33]],.214);
      }
    }
  }
  // One set of geometry, five dye recipes. Vertex materials retain these
  // small shared arrays, so switching dye never rebuilds the animated mesh.
  const recipes=[
    {name:'朱红',base:'#eb3d31',shadow:'#b4212c',inside:'#ba232c',rim:'#ff8e42',bridge:'#4cbfb0',trim:'#ffda80',panel:'#eb3d31',trimShade:'#e79b3c'},
    {name:'蓝白',base:'#fff9e8',shadow:'#c7cfdd',inside:'#315481',rim:'#5573a3',bridge:'#dc3e3c',trim:'#4775a8',panel:'#426da3',trimShade:'#243f6b'},
    {name:'青绿',base:'#7fc4aa',shadow:'#389683',inside:'#358379',rim:'#a7d9ad',bridge:'#ed4e42',trim:'#fff1ad',panel:'#62b499',trimShade:'#ddb14f'},
    {name:'桃粉',base:'#ff9eae',shadow:'#e3657b',inside:'#c5415d',rim:'#ffc3a1',bridge:'#de4944',trim:'#fff0b7',panel:'#fa8194',trimShade:'#d8994e'},
    {name:'杏黄',base:'#ffbf50',shadow:'#f08531',inside:'#cb532b',rim:'#ff8739',bridge:'#dd442c',trim:'#fff5c2',panel:'#f99a2d',trimShade:'#df872d'}
  ];
  const dye={cloth:[],lining:[],piping:[],bead:[],panel:[],stitch:[]};
  let selected=0;
  function recolor(i=0){
    if(!Number.isInteger(i)||!recipes[i])i=0;
    const d=recipes[i];selected=i;
    const blend=(key,a,b,shine)=>dye[key].splice(0,7,...paint(a,b,shine));
    blend('cloth',d.base,d.shadow,.34);
    blend('lining',d.inside,i===0?'#88192c':undefined,.1);
    blend('piping',d.rim,i===0?'#cf4128':undefined,.28);
    blend('bead',d.bridge,i===0?'#297e7d':'#b72c32',.46);
    blend('panel',d.panel,i===0?d.shadow:d.inside,.34);
    blend('stitch',d.trim,d.trimShade,.29);
  }
  recolor();
  // The lion is an open-faced hood. Its plush edge follows the whole head
  // circumference; the high part of the arch sits over the five forehead curls.
  function shishi(o){
    const {cloth,lining,piping,bead,panel,stitch}=dye;
    const plush=paint('#fff9ea','#e6d7c7',.19),velvet=paint('#fffdf4','#ede1ce',.1);
    const brocade=paint('#ffda80','#e79b3c',.31),turquoise=paint('#4cbfb0','#297e7d',.37);
    const iris=paint('#58342a','#311f25',.42),pupil=paint('#302328','#1f1c22',.21);
    const p=o.part(zero,zero,k=>basis([0,-.57*k.fold,0],[0,-.011*k.call],1-.012*k.fold));
    // A fitted shell with four different curvatures. Every rib begins at the
    // edge of the opening. No face plate or lower jaw is drawn over the sheep.
    function hem(a){
      const f=max(0,cos(a));
      return 5.44+9.37*pow(f,7.75)+2.86*(1-f)**2+16.46*pow(max(0,-cos(a)),2.38);
    }
    function hood(a,h,pad=0){
      const r=sqrt(max(0,1-(h/39.68)**2)),u=sin(a),w=cos(a);
      return [(34.69*r+pad)*u,h,(r*(35.78+4.79*max(0,w)**1.61)+pad)*w+1.03];
    }
    const skin=(u,t)=>{
      const a=u*tau,phi=Math.asin(hem(a)/39.68);
      return hood(a,39.68*sin(phi+(PI/2-phi)*t));
    };
    p.patch(cloth,108,28,skin,true);
    const ring=(mat,off,pad,w,fn=()=>0)=>{
      const path=Array.from({length:99},(_,i)=>{
        const a=tau*(i-1)/96-PI;return [...hood(a,hem(a)+off,pad),w+fn(a)];
      });
      p.tube(mat,path,w,false,o.lod===0?14:10,153);
    };

    ring(plush,.14,.1,3.48,a=>.21*cos(22*a)+.08*cos(a*38));
    if(o.lod<2)ring(stitch,4.21,-.22,.415);
    const cap=(a,h,bump)=>hood(a,h,bump);
    // The lion ears fold away from the central fabric button.
    for(const s of [-1,1]){
      const ear=p.part([s*21.85,31.18,12.16],[-s*.45,-.18,s*.35],k=>basis(zero,[-s*(k.gait*.048+k.call*.067)]));
      ear.ball(cloth,[0,1.8,0],[7.84,8.44,4.91]);
      ear.ball(piping,[0,2.54,2.24],[6.76,7.17,3.47]);
      ear.ball(velvet,[0,2.58,3.16],[5.9,6.24,3.17]);
      ear.ball(lining,[0,2.46,4.54],[4.14,4.45,2.13]);
      ear.ball(cloth,[-s*.4,1.54,5.46],[3.01,3.33,1.48]);
    }
    const finial=p.part([0,38.84,3.85],[0,.06]);
    finial.ball(plush,zero,[6.21,1.52,5.21]);
    finial.ball(brocade,[0,1.17,0],[4.55,1.23,4.42]);
    finial.ball(gold,[0,2.08,0],[3.06,2.89,2.95]);
    for(const s of [-1,1]){
      const eye=p.part([s*13.01,22.94,28.09],[s*.056,-.262,s*.36]);
      eye.ball(lining,[0,-.28,0],[11.78,10.46,5.86]);
      eye.ball(plush,[0,0,1.08],[11.05,10.41,6.22]);
      eye.ball(velvet,[0,-.18,2.65],[10.41,9.8,5.22]);
      const disc=eye.part([-s*.64,-.09,6.07],zero,k=>basis([-.11*s*k.gait,.3*k.call,0]));
      disc.ball(turquoise,zero,[7.98,7.69,2.58]);
      disc.ball(cream,[0,-.01,.46],[7.46,7.25,2.77]);
      disc.ball(honey,[-s*.14,-.01,1.12],[6.68,6.67,2.74]);
      disc.ball(iris,[-s*.36,.02,1.87],[5.76,5.88,2.69]);
      disc.ball(pupil,[-s*.55,.27,2.47],[4.99,5.03,2.56]);
      dot(disc,white,-1.67,2.05,4.64,1.38);
      if(o.lod<2)dot(disc,spark,1.86,-1.39,4.72,.57);
      // One swept fleece eyebrow per eye, tapering at both ends.
      const brow=eye.part(zero,zero,k=>basis([0,.71*k.call+.17*k.gait,0],[s*.039*k.call]));
      const arch=[[-8.42,2.87,6.59,2.37],[-6.14,5.83,6.47,3.31],[-2.38,7.86,5.47,3.87],[2.38,8.93,3.83,4.17],[7.61,7.58,2.41,3.86],[10.31,5.11,1.93,3.03],[11.39,2.83,1.02,1.61]];
      brow.tube(velvet,arch.map(([x,y,z,r])=>[s*x,y,z,r]),1,true,20,47);
      // Soft red side flaps leave the lamb's own ears and muzzle in view.
      const cheek=p.part([s*18.48,9.18,27.26],[s*.123,-.377,s*.17],k=>basis(zero,[.054*k.gait]));
      cheek.ball(lining,[0,-6,0],[5.27,10.94,3.87]);
      cheek.ball(panel,[s*.31,-5.42,.65],[5.14,10.36,3.9]);
      const cord=cheek.part([0,-15.42,.7],zero,k=>basis(zero,[.15*k.gait-.135*k.call*s],1-.38*k.fold));
      cord.tube(gold,[[0,2,0],[0,-5.89,.16]],.59);
      dot(cord,brocade,0,-6.54,.16,2.92);
      if(o.lod===0)dot(cord,spark,-.97,-5.42,2.51,.58);
    }
    // Three velvet beads sit just above the arched hem.
    for(const s of [-1,1]){
      p.ball(gold,[s*4.95,18.84,37.15],[2.98,3.24,3.08]);
    }
    p.ball(bead,[0,19.45,37.54],[3.95,3.79,3.78]);
    // Ruyi-shaped embroidery follows the sloped front of the crown.
    const crest=p.part([0,31.99,24.51],[0,-.815]);
    if(o.lod<2){
      const path=[[-2.12,-1.38,0],[-4.81,-.86,-.38],[-5.31,1.01,-.49],[-3.12,1.89,-.19],[-1.15,3.73,-.02],[1.46,3.71,-.02],[3.25,2.04,-.18],[5.28,1.46,-.52],[5.05,-.43,-.41],[2.51,-1.19,-.06],[1.36,-2.47,0],[-.5,-2.96,0],[-2.25,-1.33,0],[-2.18,.38,0],[-.61,1.51,.02],[1.48,1.12,.04],[1.45,-.14,.03],[.22,-.44,.05]];
      crest.tube(stitch,path,.576,true,9,84);
    }else crest.ball(gold,zero,[2.92,2.19,.87]);
    if(o.lod<2)for(const s of [-1,1]){
      const path=[];
      for(let i=0;i<=50;i++){
        const t=i/50,a=t*9.33,r=1.13+5.48*t;
        path.push(cap(s*(1.36+(r*.035)*cos(a)),21.86+r*sin(a),.25));
      }
      p.tube(stitch,path,.722,true,9,65);
      const band=[];
      for(let i=0;i<=22;i++){
        const t=i/22,a=1.293+.516*t;
        band.push(cap(s*a,16.62+.78*cos(PI*t*1.8),.23));
      }
      p.tube(stitch,band,t=>.19+.47*sin(PI*t),true,9,34);
    }
  }

  const items=[
    {"id":"shishi","name":"舞狮头套","note":"白绒帽沿绕过额头，两边垂下小金铃。咩一声，狮眉跟着轻轻一挑。","turn":0.025,"pitch":0.182,make:shishi},
    {"id":"apple","name":"红苹果","note":"一颗红苹果陷在白绒里。跑起来，果柄旁的小叶子就跟着摇。","turn":0.08,"iconScale":0.94,perched:true,make:apple},
    {"id":"coffee","name":"梅花咖啡杯","note":"红釉杯上开着白梅，杯沿里藏着爱心拉花。两缕热气会慢慢晃。","pitch":0.48,"turn":-0.18,perched:true,make:coffee},
    {"id":"sprout","name":"嫩芽","note":"一大一小两片新叶，刚从羊毛里冒出来。跑得越快，叶尖摇得越欢。","turn":0.06,"iconScale":0.93,perched:true,make:sprout},
    {"id":"ingot","name":"金元宝","note":"两头翘起的金元宝，正中鼓着圆肚子。小羊点头时，金边跟着一闪。","pitch":0.33,"turn":0.2,perched:true,make:ingot},
    {"id":"plum","name":"梅花发夹","note":"一朵朱红、一朵浅粉，别在耳边。下面串着两颗随脚步摇晃的小珠子。","turn":0.44,make:plum},
    {"id":"lantern","name":"双灯笼","note":"两盏小红灯笼系在耳尖。耳朵先动，金穗慢半拍摆回来。","turn":0.09,"iconScale":1.05,make:lantern},
    {"id":"rotor","name":"竹蜻蜓","note":"两片竹桨的尖儿蘸了朱红。站着时慢慢转，迈开小蹄子就越转越快。","turn":0.05,"pitch":0.4,perched:true,make:rotor},
    {"id":"tangyuan","name":"团圆汤圆碗","note":"青瓷碗里挤着三颗小汤圆，最前面那颗正冲你笑。","turn":0.18,"pitch":0.24,perched:true,make:tangyuan}
  ];
  // 头顶摆放的物品在仰倒时淡出，戴着或系着的配饰仍贴合关节。
  const perched=new Set(items.filter(piece=>piece.perched).map(piece=>piece.id));
  const cache=new Map();
  function get(id,lod){
    const key=id+lod;
    if(!cache.has(key)){
      const model=new Part(lod);
      const item=items.find(v=>v.id===id);
      if(!item)return null;
      item.make(model);cache.set(key,model.seal());
    }
    return cache.get(key);
  }
  function motion(m,s){
    const q=m.reduced?0:1;
    const call=q*(m.bleat??m.meow??0);
    const tips={};
    for(const ear of s.ears){
      const [u,v,w]=ear.tip;
      // Keep the exact projected ear tip. The short front loop has to clear
      // the fleece even when the roll tucks the 3D ear into the silhouette.
      const z=w+clamp((w-2)/11)*max(0,32.6-w);
      tips[ear.sign]=s.joints.axes.map(([a,b,c])=>a*u+b*v+c*z);
    }
    return {call,rotor:m.rotor??(-.25+q*m.time*.37),sec:q*m.time,phase:m.phase,pace:q*m.pace,tips,
      gait:q*(sin(m.phase-.37)*m.pace+.127*sin(2.42*m.time)),fold:s.roll||0,
      rest:m.lie||0,blink:m.blink||0};
  }
  function layer(c,s,m,opt){
    const {id,size,live}=opt;
    const opacity=perched.has(id)?(m.topOpacity??1):1;
    if(opacity<=0)return;
    const model=get(id,live===2||size<50?2:size<112||(live&&id==='shishi')?1:0);
    if(!model)return;
    const axes=[...s.joints.axes,zero];
    // Fade the composited mesh and its contact shadow together. Never
    // change the alpha of the lamb, the click point or individual triangles.
    if(opacity<1){c.save();c.globalAlpha*=opacity}
    const box=WearPaint.draw(c,model,axes,{...motion(m,s),live},s,true,id==='shishi');
    if(opacity<1)c.restore();
    if(!box)return;
    s.wearBox=box;
    s.bounds=[min(s.bounds[0],box[0]),min(s.bounds[1],box[1]),max(s.bounds[2],box[2]),max(s.bounds[3],box[3])];
  }
  const fitFor=id=>id==='shishi'?{ear:.98,earShift:7.93,earDrop:7.06,hood:true}:{ear:1};
  function draw(ctx,x,y,size,m,yaw,id,fit={},rim=false){
    return Sheep.draw(ctx,x,y,size,m,yaw,'ink',{...fit,...fitFor(id),wear:id&&id!=='none'?(c,s)=>layer(c,s,m,{id,size,live:fit.live}):null},rim);
  }
  function icon(c,id,w,h){
    const item=items.find(v=>v.id===id),model=get(id,w>195?0:1);
    if(!item||!model)return;
    const state={call:0,sec:0,phase:0,pace:0,gait:0,fold:0,rest:0,blink:0};
    const view=basis(zero,[0,item.pitch??.20,item.turn??.14]);
    const axes=view.map(([x,y,z])=>[x,-y,z]);
    const [l,t,r,b]=WearPaint.bounds(model,axes,state);
    const f=min(w*.89/(r-l),h*.87/(b-t))*(item.iconScale??1);
    c.save();c.translate(w*.5,h*.5);c.scale(f,f);c.translate(-(l+r)/2,-(t+b)/2);
    WearPaint.draw(c,model,axes,state);c.restore();
  }
  return {draw,icon,items,get,motion,fitFor,recipes,recolor,get tone(){return selected}};
})();

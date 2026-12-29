import { Shapes, TAU, blend, mix, randomSequence } from './shapes.js';
import { GROUND } from './pond.js';

// The sky is the user's desktop. Transmission through an empty WebGL framebuffer
// would sample black. Composite two coloured, faceted shells over the desktop.
function glass(opacity) {
  const mat=new THREE.MeshBasicMaterial({
    transparent:true, opacity, depthWrite:false, vertexColors:true, side:THREE.FrontSide
  });
  mat.userData.islandOwned=true;
  return mat;
}

function glaze(shell,core,rock,snow,x,z,rx,h,rz,lean,seed,needle) {
  const rnd=randomSequence(seed), sides=needle?6:8;
  const first=rnd()*.64, planes=[];
  function layer(t,r,thickness=1) {
    return planes.map(([c,d,lift])=>[
      x+lean*t+c*rx*r*thickness, GROUND+h*(t+t*lift), z+d*rz*r*thickness
    ]);
  }
  for(let i=0;i<sides;i++){
    const a=TAU*i/sides+first+(rnd()-.5)*.28;
    planes.push([Math.cos(a),Math.sin(a),.052*Math.sin(2*a+first)+(rnd()-.5)*.055]);
  }
  const topSize=needle?.19:.59;
  const base=layer(0,1),tip=layer(.895,topSize),crown=layer(1,topSize*.74);
  const innerBase=layer(0,.95),innerTop=layer(.92,topSize*.73);
  const at=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides, a=base[i],b=base[j],c=tip[i],d=tip[j];
    const shade=.5+.5*Math.cos((i+.5)*TAU/sides+first);
    const blue=blend('#35bbef','#2866c3',shade), pearl=blend('#cfffff','#62beff',shade);
    // Dark internal fracture planes and a fading, milky foot inside the clear shell.
    const u=innerBase[i],v=innerBase[j],w=innerTop[i],q=innerTop[j];
    const ice=blend('#7fe2ff','#366abe',shade), deeper=blend('#2796df','#284f9f',shade);
    core.gradient(u,w,v,'#aceeff',deeper,ice);
    core.gradient(w,q,v,deeper,ice,'#96edff');
    shell.gradient(a,c,b,blue,pearl,'#8fe9ff');
    shell.gradient(c,d,b,pearl,blend('#f2ffff',blue,.33),blue);

    // Thin glints follow the actual facets rather than a screen-space decal.
    const spot=(along,height)=>{
      const m=at(at(a,b,along),at(c,d,along),height);
      m[0]+=(m[0]-x-lean*height)*.006; m[2]+=(m[2]-z)*.006;
      return m;
    };
    const span=.22+rnd()*.36;
    const mark=(u,v,w,q,light,dark)=>{
      rock.gradient(u,v,w,light,light,dark);
      rock.gradient(w,q,u,dark,dark,light);
    };
    if(i%3!==0)mark(spot(.025,.99),spot(.10,.983),spot(.049,span+.12),spot(.026,span),
      '#e9ffff',blend(pearl,blue,.42));
    if(!needle&&i%2) {
      const t=.33+rnd()*.36;
      mark(spot(.3,t),spot(.69,t+.15),spot(.62,t+.10),spot(.31,t-.026),'#dfffff',pearl);
      mark(spot(.16,t-.066),spot(.35,t+.013),spot(.33,t-.022),spot(.16,t-.085),'#cefeff',pearl);
      const v=.06+rnd()*.19;
      mark(spot(.45,v+.09),spot(.93,v+.23),spot(.73,v+.111),spot(.33,v+.018),pearl,blue);
    }
    // Small asymmetric overhangs of opaque snow.
    const lip=(k,t)=>at(base[k],tip[k],t);
    const left=lip(i,.963-.063*Math.abs(Math.sin(i*5.4)));
    const right=lip(j,.963-.063*Math.abs(Math.sin(j*5.4)));
    const e=at(lip(i,.915),lip(j,.915),.47);
    e[1]-=h*.056*rnd();
    const cap=blend('#ffffff','#cbeaff',shade*.82);
    snow.quad(left,crown[i],crown[j],right,cap);
    snow.tri(left,e,right,cap);
    snow.tri(crown[i],crown[j],[x+lean,GROUND+1.026*h,z],shade<.45?'#ffffff':'#ebf9ff');
  }
}

export function iceRange(parent,snow) {
  const inner=glass(.84),outer=glass(.56),glint=glass(.74);
  glint.side=THREE.DoubleSide;
  const cliffs=[
    [-.88,-2.32,1.28,3.08,1.2,-.25],[-2.31,-2.08,.648,1.826,.826,.08],
    [.62,-2.64,.67,2.23,.716,.113],[2.16,-2.31,.79,1.606,.592,.08],
    [1.19,-2,.456,2.16,.36,.195],[.44,-1.79,.392,1.39,.366,.24],
    [-1.79,-1.37,.346,1,.23,-.19],[3.29,-1.28,.41,1.5,.37,.22]
  ];
  // Each mountain has a separate sort centre for correct alpha when orbiting.
  for (const [k,props] of cliffs.entries()) {
    const shell=new Shapes(),core=new Shapes(),streaks=new Shapes();
    glaze(shell,core,streaks,snow,...props,7621+k*193,k>=4);
    for(const [s,m] of [[core,inner],[shell,outer],[streaks,glint]]) {
      const node=s.build(parent,m);
      const [x,z,,h]=props;
      node.geometry.translate(-x,-h*.5,-z);
      node.position.set(x,h*.5,z);
    }
  }
}

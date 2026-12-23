import { TAU, blend, mix, piece, starPoints, group } from './shapes.js';

// Join closed, coloured rings. Colour varies continuously across a panel.
function sew(s,a,b) {
  for(let i=0;i<a.length;i++) {
    const j=(i+1)%a.length;
    const [p,c]=a[i], [q,d]=a[j], [r,e]=b[j], [u,f]=b[i];
    s.gradient(p,q,r,c,d,e);
    s.gradient(p,r,u,c,e,f);
  }
}

// Match corresponding arcs of two intersecting circles. Each cross section
// is an ellipse tapering right to both horns, including on the rear face.
function crescent(s) {
  const n=52,start=.859,shift=.59;
  const inner=Math.hypot(Math.cos(start)-shift,Math.sin(start));
  const innerStart=Math.atan2(Math.sin(start),Math.cos(start)-shift);
  let prev;
  for(let i=0;i<=n;i++) {
    const a=start+(TAU-2*start)*i/n,b=innerStart+(TAU-2*innerStart)*i/n;
    const x=Math.cos(a),y=Math.sin(a),u=shift+inner*Math.cos(b),v=inner*Math.sin(b);
    const section=[];
    for(let j=0;j<20;j++) {
      const phase=TAU*j/20;
      const q=(1-Math.cos(phase))*.5, h=Math.sin(phase);
      const thickness=Math.pow(Math.max(0,Math.sin(Math.PI*i/n)),.76)*.241;
      const t=mix(y,v,q);
      const sun=blend('#ffba3b','#ffef87',.5+t*.5);
      const tint=blend(sun,'#ff961c',.54*Math.pow(q,4));
      const outside=blend(tint,'#fffaac',Math.pow(1-q,4)*.83);
      const c=blend(outside,'#fffbd2',.13*Math.abs(h));
      section.push([[mix(x,u,q),t,thickness*h],c]);
    }
    if(prev)sew(s,prev,section);
    prev=section;
  }
  // Short, painted arc of starlight. No hard seam at the outer rim.
  for(let i=0;i<24;i++) {
    const angle=j=>1.73+j*.038, w=j=>Math.sin(Math.PI*j/24)*.015;
    const p=(k,f)=>[Math.cos(angle(k))*(.925+f*w(k)),Math.sin(angle(k))*(.925+f*w(k)),.145];
    s.quad(p(i,1),p(i,-1),p(i+1,-1),p(i+1,1),'#fffbc3');
  }
}

// Rounded concave corners and five pillowy lobes with a warm rolled edge.
// The rim, front and back are a single closed surface.
export function sugarStar(s,x,y,z,r,tilt=0) {
  const points=starPoints(0,0,0,1.16,5,.556);
  const border=[];
  for (let i=0;i<10;i++){
    const p=points[i],a=points[(i+9)%10],b=points[(i+1)%10];
    const cut=i%2?.344:.49;
    for(let j=0;j<6;j++){
      const t=j/6;
      border.push([0,1].map(k=>p[k]+cut*((1-t)**2*(a[k]-p[k])+t*t*(b[k]-p[k]))));
    }
  }
  const cs=Math.cos(tilt),sn=Math.sin(tilt);
  const at=(u,v,w)=>[x+r*(u*cs-v*sn),y+r*(u*sn+v*cs),z+r*w];
  let prev;
  for(const [scale,h,lower,upper] of [
    [0,-.37,'#ffbc37','#fff081'],[.83,-.21,'#ff9e26','#ffdb51'],
    [.976,-.115,'#f18a29','#ffc42f'],[1,.008,'#fab32e','#ffffa4'],
    [.944,.16,'#ffba28','#ffffb5'],[.793,.251,'#ffcd44','#ffed7a'],
    [.512,.341,'#ffdb50','#fff085'],[0,.392,'#ffe673','#fff08a']
  ]) {
    const edge=border.map(([u,v])=>{
      const a=u*scale,b=v*scale;
      return [at(a,b,h),blend(lower,upper,.49+b*.42-a*.092)];
    });
    if(prev) sew(s,prev,edge);
    prev=edge;
  }
  if(r>.14){
    s.blob(at(-.14,.513,.274),[r*.071,r*.151,r*.045],'#fffce8',1,[0,0,tilt-.36],0);
    s.blob(at(-.285,.317,.313),r*.05,'#fffce8',1,0,0);
  }
}

function halo(parent,x,y,z,r,opacity) {
  const count=26, vertices=[],alpha=[];
  const point=(a,d,t)=>{
    vertices.push(Math.cos(a)*d,Math.sin(a)*d,0);
    alpha.push(t);
  };
  for(let i=0;i<count;i++){
    const a=TAU*i/count,b=TAU*(i+1)/count;
    point(0,0,opacity);point(a,r,0);point(b,r,0);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('intensity',new THREE.Float32BufferAttribute(alpha,1));
  const m=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'attribute float intensity; varying float glow; void main(){glow=intensity; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float glow; void main(){gl_FragColor=vec4(1.,.83,.24,glow*glow);}'
  });
  m.userData.islandOwned=true;
  const node=new THREE.Mesh(g,m);
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}
export function starrySky(parent,mat) {
  const moon=piece(parent,mat,crescent,[1.507,2.284,-2.46]);
  moon.scale.setScalar(1.39);
  moon.rotation.set(-.41,-.056,.181);
  const shapes=[];
  const bulbs=group(parent);
  for(const [x,y,z,r,tilt] of [
    [-.456,2.57,-2.44,.178,.15],[3.15,1.8,-1.99,.341,-.14],
    [1.933,2.398,-2.16,.358,-.1],[-3.525,1.733,-.77,.335,.162],
    [.157,3.542,-2.41,.158,.19],[2.717,3.041,-1.92,.15,-.29]
  ]){
    const star=piece(bulbs,mat,s=>sugarStar(s,0,0,0,r,tilt),[x,y,z]);
    star.rotation.x=-.443;
    if(r>.25)halo(star,0,0,-r*.3,r*2.03,.67);
    shapes.push({star,y});
  }
  // Waterline stars, with tiny pools of reflected light below each one.
  for(const [x,z,r,tilt] of [[-2.42,1.735,.253,.14],[2.12,.718,.285,-.265],[.83,1.88,.193,-.1]]){
    const glint=piece(parent,mat,s=>{
      s.disc(0,0,0,r*1.52,r*.85,'#696ce1');
      s.disc(0,.002,.017,r*1.14,r*.57,'#ffcb55');
      s.disc(.017,.003,.23*r,r*.821,r*.295,'#ffe08b');
      s.disc(-.16*r,.004,1.08*r,r*.616,r*.108,'#a293ec');
    },[x,.013,z]);
    const star=piece(bulbs,mat,s=>sugarStar(s,0,0,0,r,tilt),[x,r*.628,z]);
    star.rotation.x=-.24;
    halo(star,0,0,-r*.4,r*1.95,.69);
    shapes.push({star,glint,y:r*.628});
  }
  return function twinkle(t) {
    for(let i=0;i<shapes.length;i++) {
      const {star,y,glint}=shapes[i];
      const a=t*(glint?2.01:1.55)+i*3.46;
      star.position.y=y+Math.sin(a)*(glint?.028:.066);
      star.rotation.z=.131*Math.sin(a*.68);
      star.rotation.y=.21*Math.cos(a*.71);
      if(glint)glint.scale.x=1+.11*Math.sin(a);
    }
  };
}

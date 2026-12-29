// Cut-local coordinates keep the grain attached to a piece as it rolls
// through the wok. Larger ivory seams are still legible at desktop scale.
const cuts={
  beef:['#b53229','#751e15','#ee6041'],lamb:['#b84b39','#783328','#dc8360'],
  pork:['#ba522d','#782415','#e99361'],belly:['#ce6948','#8a301e','#ffac76'],
  smoked:['#9f3820','#672416','#ce6037'],char_siu:['#cd392a','#871512','#f6936a'],
  saute_pork:['#da6227','#98411b','#ffb03e']
};
const diced={chicken:'#dc732b',duck:'#aa4223',goose:'#ac512c',rabbit:'#ba4a26',ribs:'#a4351c'};
const {sin,cos,PI}=Math;
export const isMeat=id=>!!(cuts[id]||diced[id]);

// Thin rounded slices have a dark bottom edge, a folded lip and a top
// surface on which the fat veins run in the same coordinates as the grain.
function slice(s,id,at,rnd){
  const [red,sear,lit]=cuts[id],wagyu=id==='beef';
  const fatty=['pork','belly','smoked'].includes(id);
  const length=(wagyu?.157:.124)*(.88+.26*rnd()),width=(wagyu?.097:.074)*(.91+.18*rnd());
  const phase=rnd()*PI*2,tip=(rnd()-.5)*.032,thickness=.04+.027*rnd();
  function surface(u,v,h=0){
    const span=1-.19*u**6+.044*sin(7*u+phase);
    const bend=.017*sin(3.65*u+phase)+.009*cos(5.12*v+phase)+.014*u*u;
    return at(length*(u+.064*sin(v*3+phase)),bend+tip*v+h,width*(span*v+.12*sin(3*u+phase)));
  }
  function fill(u,v){return surface(u,v,-thickness);}
  const tone=(u,v)=>Math.abs(v)>.99||Math.abs(u)>.99?sear:
    sin(5*u+phase)+cos(5*v+phase)>.45?lit:red;
  for(let j=0;j<12;j++){
    const u=j/6-1,b=u+1/6;
    for(let k=0;k<6;k++){
      const v=k/3-1,w=v+1/3;
      const a=surface(u,v),c=surface(b,w);
      s.gradient(a,surface(b,v),c,tone(u,v),tone(b,v),tone(b,w));
      s.gradient(a,c,surface(u,w),tone(u,v),tone(b,w),tone(u,w));
    }
    for(const v of [-1,1]){
      s.gradient(surface(u,v),surface(b,v),fill(b,v),red,red,sear);
      s.gradient(surface(u,v),fill(b,v),fill(u,v),red,sear,sear);
      if(fatty){
        const edge=v*1.007;
        s.quad(surface(u,edge,-.013),surface(b,edge,-.013),surface(b,edge,-.033),surface(u,edge,-.033),'#ffbf86');
      }
    }
    for(let k=0;k<6;k++){
      const v=k/3-1,w=v+1/3;
      s.quad(fill(u,v),fill(b,v),fill(b,w),fill(u,w),sear);
    }
  }
  for(const u of [-1,1])for(let j=0;j<6;j++){
    const v=j/3-1,w=v+1/3;
    s.quad(surface(u,v),surface(u,w),fill(u,w),fill(u,v),sear);
  }
  function vein(path,tone,h=.0026){
    let left,right;
    for(const [u,v,r] of path){
      const a=surface(u,Math.max(-.996,v-r),h),b=surface(u,Math.min(.996,v+r),h);
      if(left)s.quad(left,a,b,right,tone);
      left=a;right=b;
    }
  }
  function band(y,amp,w,c,h){
    vein(Array.from({length:17},(_,i)=>{
      const u=i/8-1;
      return [u,y+amp*sin(4*u+phase)+.03*cos(9*u+phase),w*(.87+.23*sin(7*u+phase))];
    }),c,h);
  }
  if(wagyu){
    const ivory='#ffebd0';
    band(-.78,.078,.119,ivory);
    // A wide central seam, then fine feathered branches. A seeded curve
    // makes each slice distinct and prevents shimmering on repeated frames.
    const seam=u=>-.068+.146*sin(3.82*u+phase)+.078*cos(8.6*u+phase);
    vein(Array.from({length:19},(_,i)=>{
      const u=i/9-1;
      return [u,seam(u),.064+.032*sin(8*u+phase)];
    }),ivory,.0032);
    for(const side of [-1,1]){
      for(let j=0;j<7;j++){
        const start=-.984+j*.271+.096*rnd(),slope=.24+.235*rnd(),swing=(rnd()-.5)*.31;
        const branch=t=>[start+slope*t+swing*.42*sin(t*5),
          seam(start)*(1-t)+t*(side<0?-.77:.912)+.105*sin(7*t+phase+j)*t];
        const path=[];
        for(let i=0;i<7;i++){
          const t=i/6,[u,v]=branch(t);
          if(u>.992)break;
          path.push([u,v,(1-t)*.06+.019+.016*sin(9*t+j)]);
        }
        vein(path,j%3?ivory:'#ffb791',.0038);
        const [u,v]=branch(.364+.218*rnd());
        if(u<.775)vein([[u,v,.014],[u+.083,v-side*.032,.043],[u+.206,v+side*.152,.003]],'#ffdbc4',.0041);
        const [x,y]=branch(.76);
        if(x>-.774&&x<.946)
          vein([[x,y,.025],[x-.098,y+side*.052,.034],[x-.187,y+side*.04,.006]],'#ffbc9f',.0043);
      }
    }
    band(.816,.108,.032,'#ffb385',.0044);
    for(let n=0;n<14;n++){
      const x=rnd()*1.72-.88,z=rnd()*1.36-.601;
      vein([[x-.073,z-.028,.006],[x,z,.025],[x+.053,z-.022,.003]],'#ffc09d',.0047);
    }
  }else if(fatty){
    band(-.694,.112,.204,'#ffe1af');
    band(.153,.123,.138,'#ffd29a');
    band(.721,.059,.06,'#ffbf78');
  }else{
    band(-.526,.079,.071,lit);
    band(.204,.1,.043,'#ffbd74');
    band(.511,.07,.042,lit);
    for(let k=-1;k<=1;k++){
      const x=k*.41;
      vein([[x-.18,-.75,.012],[x,-.03,.104],[x+.19,.85,.016]],sear,.0038);
    }
  }
  vein([[-.81,.56,.014],[-.61,.54,.069],[-.34,.46,.008]],'#fff1bb',.0048);
}

function cube(s,id,at,rnd){
  const c=diced[id],ribs=id==='ribs',w=(ribs?.095:.065)*(.89+.21*rnd()),d=.061;
  const shape=[[-.74,-1],[.68,-.98],[1,-.62],[.99,.65],[.66,1],[-.71,.96],[-1,.51],[-.93,-.66]];
  const ring=(height,r)=>shape.map(([x,z])=>at(x*w*r,height+.009*sin(z*2),d*z*r));
  const foot=ring(-.05,.81),side=ring(-.024,1),edge=ring(.038,.94),top=ring(.062,.779);
  s.fan(at(0,-.052,0),foot,'#70311c');
  s.band(foot,side,'#81311a',.17);s.band(side,edge,c,.28);s.band(edge,top,'#ffae4b',.28);
  s.fan(at(0,.067,0),top,c,.082);
  if(ribs)s.pole(at(-.13,-.006,0),at(.13,-.006,0),.024,'#ffdda0',.028,9);
  for(let k=-1;k<=1;k+=2){
    const x=k*.018;
    s.quad(at(x-.008,.072,-.032),at(x+.008,.072,-.032),at(x+.018,.072,.034),at(x+.007,.072,.033),'#a53718');
  }
  s.blob(at(-.032,.062,-.024),[.018,.005,.011],'#fff2ae',1);
}

export function meat(s,id,x,y,z,a,rnd){
  const cs=cos(a),sn=sin(a);
  const at=(u,h,v)=>[x+u*cs-v*sn,y+h,z+u*sn+v*cs];
  if(cuts[id])slice(s,id,at,rnd);
  else cube(s,id,at,rnd);
}

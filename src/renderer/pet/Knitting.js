import {piece, group, point, mix, blend} from '../fishing/shapes.js';
import {smooth, knitDuration} from './PlaySession.js';

const {sin, cos, PI} = Math;
const cream = '#fff1cb', pine = '#258280';

// Two belts of yarn cross a third winding on the back of the ball.
function yarn(s, wool) {
  const shade=blend(wool,'#40182b',.28), light=blend(wool,'#fff4df',.27);
  s.blob([0,0,0], .341, shade, -1);
  for (const [tilt, first, last, radius] of [[-.64,-5,5,.335],[.81,-4,1,.35],[-.64,1,4,.36]]) {
    for (let i=first;i<=last;i++) {
      const y=i*.054, r=Math.sqrt(radius*radius-y*y);
      const path=Array.from({length:27},(_,k)=>{
        const a=k*PI/13, x=r*cos(a);
        return [x*cos(tilt)-y*sin(tilt), x*sin(tilt)+y*cos(tilt), r*sin(a)];
      });
      s.tube(path,.028,i%2?light:wool,6);
    }
  }
}

function needle(s) {
  s.pole([-.357,0,0],[.768,0,0],.039,'#975027',.032,10);
  s.pole([-.349,.011,.008],[.77,.011,.008],.031,'#ffcf7e',.025,10);
  s.pole([.769,0,0],[.925,0,0],.033,'#ffe29b',.004,10);
  s.pole([-.36,0,0],[-.26,0,0],.049,'#ffbd48',.049,10);
  s.blob([-.371,0,0],.081,pine,2);
  s.blob([-.392,.036,.055],.018,cream,1);
}

// Bake the selected wearable once, in its own coordinate space. Hidden
// wardrobe meshes may already have a custom tint from another worn item.
// Reverse the outline faces to keep both the ink and the fill in one draw.
function workpiece(root, mat, THREE, {model,tints}) {
  const colors=new Map(tints.map(({mat,defaultHex})=>[mat,defaultHex]));
  const cut={value:0};
  const cloth=mat.clone();
  cloth.side=THREE.FrontSide;
  cloth.userData.islandOwned=true;
  cloth.onBeforeCompile=shader=>{
    shader.uniforms.knitCut=cut;
    shader.vertexShader='varying float stitchY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n stitchY = position.y;');
    shader.fragmentShader='varying float stitchY; uniform float knitCut;\n'+shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (stitchY>knitCut) discard;');
  };
  const item=piece(root,cloth,s=>{
    function visit(node, parent) {
      const local=new THREE.Matrix4().compose(node===model?point():node.position,node.quaternion,node.scale);
      if(parent)local.premultiply(parent);
      if(node.isMesh){
        const {index,attributes:{position}}=node.geometry;
        const tone=colors.get(node.material)||node.material.color;
        const back=node.material.side===THREE.BackSide;
        const n=index?.count||position.count;
        const count=node.material.side===THREE.DoubleSide?n*2:n;
        for(let i=0;i<count;i++){
          const j=back||i>=n?i%n+2-2*(i%3):i;
          const p=s.v.fromBufferAttribute(position,index?index.getX(j):j).applyMatrix4(local);
          s.vertices.push(p.x,p.y,p.z);
          s.tint(tone,1);
        }
      }
      for(const child of node.children)visit(child,local);
    }
    visit(model,null);
  });
  const g=item.geometry;
  g.computeBoundingBox();
  const extent=g.boundingBox.getSize(point()), mid=g.boundingBox.getCenter(point());
  const k=Math.min(1.03/extent.x,.85/extent.y,.86/extent.z);
  g.translate(-mid.x,-g.boundingBox.min.y,-mid.z);
  g.scale(k,k,k);
  item.name='knit-workpiece';
  return {item,cut,fullHeight:extent.y*k};
}

export function makeKnit(root,mat,session,context) {
  const {slot,id}=session.garment;
  const pattern=(slot==='head'&&window.CatHoods?.knitPattern(id,context.THREE))||context.knitPattern(session.garment);
  const wool=pattern.tints[0]?.defaultHex||pattern.model.children[0].material.color;
  const tools=group(root);
  const work=workpiece(tools,mat,context.THREE,pattern);
  pattern.dispose?.();
  const stitches=piece(tools,mat,s=>{
    for(let j=-3;j<=3;j++) {
      const x=j*.084;
      s.tube([[x-.036,.021,0],[x,-.022,.018],[x+.036,.021,0]],.019,blend(wool,cream,.18),5);
    }
  });
  const strand=piece(tools,mat,s=>{
    s.tube(Array.from({length:17},(_,i)=>{
      const u=i/16;
      return [u,-.15*sin(PI*u),.036*sin(PI*u)];
    }),.023,wool,6);
  });
  return {
    ball:piece(root,mat,s=>yarn(s,wool)),tools,strand,stitches,
    needles:[piece(tools,mat,needle),piece(tools,mat,needle)],
    ...work,
    axis:point(1,0,0),delta:point()
  };
}

export function knit(props,pose,session,motion) {
  const {ball,tools,needles,item,cut,fullHeight,stitches,strand,axis,delta}=props;
  const {age:t,strength:s,endAge:end}=session;
  const cradle=smooth(.08,.71,t), roll=smooth(.77,1.58,t);
  const reach=smooth(1.14,1.84,t), work=reach*(1-smooth(5.82,6.39,t));
  const lift=smooth(6.02,6.77,t)*(1-smooth(6.99,knitDuration+.26,t));
  const away=smooth(knitDuration-.2,knitDuration+.045,t);
  const release=smooth(knitDuration-.09,knitDuration+.48,t);
  // A longer draw and shorter return, with the other paw following.
  const phase=(t-1.79)*7.36;
  const beat=sin(phase-.26*sin(phase))*work*motion;
  const pull=cos(phase)*work*motion;
  const scale=1-.36*smooth(1.8,6.2,t);
  ball.scale.setScalar(s*scale*(1-smooth(6.55,7.17,t)));
  ball.position.set(-.075-1.02*roll+.03*pull,
    mix(.675+.658*cradle,.328+.373*scale,roll)+.012*pull,1.08+.087*sin(roll*PI));
  ball.rotation.z=-.15+2.5*roll+beat*.24+.73*reach;
  pose.turn=-.219*roll*(1-reach)+.078*beat;
  pose.nod=s*(.215+.069*roll-.33*lift-.265*release+.023*pull);
  pose.tilt=.113*(1-roll)-.092*lift+.039*pull;
  pose.lean=-.039*(1-roll)*motion;
  pose.content=t>5.87;
  pose.blink=t>.7&&t<.88||t>6.67&&end<.43;
  pose.hop=.084*sin(PI*release)*motion;

  const size=smooth(1.44,1.88,t)*(1-away);
  tools.visible=size>.002;
  const center=.034*beat;
  const height=1.36+.045*pull+.223*lift;
  for(let i=0;i<2;i++){
    const sign=i?1:-1, hand=i?pose.R:pose.L, stick=needles[i];
    const x=mix(-.075-(i?.029:.81)*roll+sign*.324,sign*(.534+.05*pull)+center,reach);
    const y=mix(mix(.495,1.216,cradle)-.54*roll,height-.211+sign*beat*.096,reach);
    hand.set(mix(x,sign*.371,release),mix(y,.218,release),mix(1.085,.698,release));
    stick.position.copy(hand);
    stick.position.z+=i?.061:-.015;
    const angle=.54-.203*sign*beat-.104*lift;
    stick.rotation.z=i?PI-angle:angle;
    stick.scale.setScalar(size);
  }
  if(!tools.visible)return;
  // The working edge stays between the needle tips as the fabric descends.
  // Uncover the whole piece before the cat lifts it to show the result.
  const knitted=smooth(1.83,5.88,t);
  cut.value=(.05+.95*knitted)*fullHeight+.001;
  item.position.set(center,height-cut.value*size,1.335);
  item.rotation.set(.12*lift,.13*beat,.064*beat);
  item.scale.setScalar(size);
  stitches.position.set(center,height,1.32);
  stitches.scale.setScalar(size*(1-smooth(5.35,5.94,t)));
  strand.position.copy(ball.position);
  delta.set(center-.224,height-.02,1.226).sub(strand.position);
  strand.scale.set(delta.length(),size,size);
  strand.quaternion.setFromUnitVectors(axis,delta.normalize());
  strand.visible=t<6.65;
}

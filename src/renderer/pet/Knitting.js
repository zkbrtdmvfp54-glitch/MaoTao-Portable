import {piece, group, point, mix} from '../fishing/shapes.js';
import {pawPrint} from '../kitchen/craft.js';
import {smooth, knitDuration} from './PlaySession.js';

const {sin, cos, PI} = Math;
const wool = '#e45660', cream = '#fff1cb', pine = '#258280';
const rowHeight = .074, rowCount = 11;

// Two belts of yarn cross a third winding on the back of the ball.
function yarn(s) {
  s.blob([0,0,0], .341, '#ba3852', -1);
  for (const [tilt, first, last, radius] of [[-.64,-5,5,.335],[.81,-4,1,.35],[-.64,1,4,.36]]) {
    for (let i=first;i<=last;i++) {
      const y=i*.054, r=Math.sqrt(radius*radius-y*y);
      const path=Array.from({length:27},(_,k)=>{
        const a=k*PI/13, x=r*cos(a);
        return [x*cos(tilt)-y*sin(tilt), x*sin(tilt)+y*cos(tilt), r*sin(a)];
      });
      s.tube(path,.028,i%2?'#ff8580':'#f9696d',6);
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

// Build the stitches bottom up in a single batch. Revealing more rows moves
// the hem down without stretching the yarn or rebuilding the mesh per frame.
function makeScarf(root,mat) {
  const counts=[];
  const scarf=piece(root,mat,s=>{
    for(let j=-3;j<=3;j++){
      const x=j*.092;
      s.pole([x,0,0],[x*1.08,-.117+.016*(j%2),.024],.028,cream,.042,7);
    }
    for(let i=0;i<rowCount;i++){
      const y=(i+.5)*rowHeight;
      const color=i===1||i===9?cream:i===0||i===10?pine:wool;
      s.box([0,y,0],[.627,rowHeight+.003,.066],color);
      for(let j=-3;j<=3;j++){
        const x=j*.094;
        s.tube([[x-.039,y+.031,.033],[x,y-.016,.047],[x+.039,y+.031,.033]],
          .022,color===wool?'#fb7670':color,5);
      }
      if(i===7)pawPrint(s,0,.405,.075,.192,cream);
      counts.push(s.vertices.length/3);
    }
  });
  return {scarf,counts};
}

export function makeKnit(root,mat) {
  const tools=group(root);
  const strand=piece(tools,mat,s=>{
    s.tube(Array.from({length:17},(_,i)=>{
      const u=i/16;
      return [u,-.15*sin(PI*u),.036*sin(PI*u)];
    }),.023,'#ed6065',6);
  });
  return {
    ball:piece(root,mat,yarn),tools,strand,
    needles:[piece(tools,mat,needle),piece(tools,mat,needle)],
    ...makeScarf(tools,mat),
    axis:point(1,0,0),delta:point()
  };
}

export function knit(props,pose,session,motion) {
  const {ball,tools,needles,scarf,counts,strand,axis,delta}=props;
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
  const rows=1+(rowCount-1)*smooth(1.83,6.08,t);
  scarf.geometry.setDrawRange(0,counts[Math.ceil(rows)-1]);
  scarf.position.set(center,height-rowHeight*rows*size,1.207);
  scarf.rotation.z=.064*beat;
  scarf.scale.setScalar(size);

  strand.position.copy(ball.position);
  delta.set(center-.224,height-.02,1.226).sub(strand.position);
  strand.scale.set(delta.length(),size,size);
  strand.quaternion.setFromUnitVectors(axis,delta.normalize());
  strand.visible=t<6.65;
}

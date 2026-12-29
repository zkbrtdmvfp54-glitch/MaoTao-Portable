import { group, piece } from '../fishing/shapes.js';
import { arc, turn, pawPrint, rim } from '../kitchen/craft.js';
import { smooth } from '../pet/PlaySession.js';

const aqua='#54bdbc',white='#fffaf0',gold='#ffdb90';
export function makeCup(parent,mat){
  const cup=group(parent);
  // The origin is the point on the lip that touches the cat's mouth.
  piece(cup,mat,s=>{
    turn(s,0,.29,[
      [-.554,0,aqua],[-.554,.19,aqua],[-.539,.218,white],
      [-.49,.231,white],[-.475,.251,'#3b969e'],[-.44,.266,aqua,.4],
      [-.255,.292,aqua,.46],[-.082,.303,aqua,.46],[-.046,.301,gold],
      [-.038,.301,white],[-.012,.302,white],[.001,.286,white],
      [.001,.267,'#ffedbf'],[-.094,.261,'#f5e6da'],[-.135,.253,'#c5e8ed'],
      [-.135,0,'#77cff4']
    ],40);
    s.tube(arc(24,t=>[.253+.204*Math.sin(Math.PI*t),-.26+.169*Math.cos(Math.PI*t),.29]),.04,'#238d91',12);
    rim(s,0,-.094,.29,.303,.009,white);
    rim(s,0,-.453,.29,.265,.009,gold);
    pawPrint(s,0,-.267,.579,.137,white);
    s.blob([-.147,-.198,.547],[.019,.049,.014],white,1);
    s.blob([-.158,-.278,.533],.015,gold,1);
  });
  return cup;
}

export function drink(cup,pose,session,aim,motion){
  aim.mouth();
  const t=session.age, lift=smooth(.43,1.34,t)*(1-smooth(3.22,4.06,t));
  const take=smooth(1.26,1.63,t)*(1-smooth(3.04,3.33,t));
  const swallow=take*Math.sin((t-1.52)*7.18)*motion;
  const hold=smooth(.09,.5,t)*(1-smooth(3.84,4.46,t));
  pose.turn=-.047*lift;
  pose.tilt=.092*(1-lift)*hold;
  pose.nod=.16*hold-.216*take-.033*swallow;
  pose.blink=take>.52||session.finished&&session.endAge<.61;
  pose.content=take>.22||session.finished;
  cup.scale.setScalar(hold);
  cup.position.set(-.083,.818+.247*hold,1.09);
  cup.position.lerp(aim.lips,lift);
  cup.position.y-=lift*.042;
  cup.rotation.x=-.075*hold-.327*take-.062*swallow;
  cup.rotation.y=-.168+.084*lift;
  for(const d of [-1,1]){
    const paw=d<0?pose.L:pose.R;
    const grip=aim.temp.set(d<0?-.302:.354,-.315,.351).applyQuaternion(cup.quaternion).add(cup.position);
    paw.set(d*.395,.212,.777).lerp(grip,hold);
  }
}

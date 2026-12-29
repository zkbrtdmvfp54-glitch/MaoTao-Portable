import { point, group, piece, instances, starPoints, TAU, blend } from './shapes.js';
import { rodById } from './rods.js';

const T=window.THREE;
const palettes={
  sprout:['#95592a','#5c3920','#ffb343','#9ac738','#fff1a6'],
  jade:['#0f9587','#07516a','#ffbf55','#4debc9','#c5ffed'],
  luna:['#53429b','#241e5a','#ffd47c','#bc83ff','#ebddff'],
  sol:['#bb4024','#65243e','#ffba32','#00d2ce','#fff5a8']
};
export const ROD_TIP=[-1.574,1.107,.624];
function star(s,x,y,z,r,light,ridge) {
  const edge=starPoints(x,y,z,r,4,.43);
  s.fan([x,y,z+r*.45],edge,light,.16);
  s.fan([x,y,z-r*.45],edge,ridge,.14);
}
function wing(s,x,y,z,angle,r,fill,edge) {
  const a=Math.sin(angle)*r,b=Math.cos(angle)*r;
  const path=[[x,y,z],[x+b*.33,y+a*.33,z+.025],[x+b*.83,y+a*.83,z],[x+b,y+a,z]];
  s.tube(path,[.026,r*.196,r*.083,.004],edge);
  s.tube(path.map(v=>[v[0],v[1],v[2]+.012]),[.021,r*.166,r*.066,.003],fill);
  s.tube([path[0],[x+b*.74,y+a*.74,z+.052]],.007,'#fffbc5',5);
}
function crest(s,id,p) {
  const [,rim,gold,gem,light]=p;
  const [x,y,z]=ROD_TIP;
  if(id==='sprout') {
    wing(s,x+.04,y,z,.86,.249,gem,'#638d31');
    wing(s,x+.03,y,z,2.32,.194,'#d7ee52','#719435');
    s.blob([x,y,z],.059,'#ed6540',1);
  } else if(id==='jade') {
    // A tiny leaping koi with paired translucent-colour wave fins.
    const arc=Array.from({length:17},(_,i)=>[x+.151*Math.cos(i*.31),y+.114+.146*Math.sin(i*.31),z]);
    s.tube(arc,.028,gold);
    s.tube([[x-.053,y+.073,z],[x-.014,y+.167,z],[x+.138,y+.255,z],[x+.234,y+.254,z]],
      [.068,.073,.045,.016],[gem,'#ffeade','#ff8557']);
    wing(s,x+.198,y+.244,z,.874,.172,gem,rim);
    wing(s,x+.198,y+.244,z,-.137,.207,light,rim);
    s.blob([x-.056,y+.089,z+.058],.019,rim,1);
    s.blob([x,y,z],.047,light,1);
  } else if(id==='luna') {
    const moon=Array.from({length:30},(_,i)=>{
      const a=.914+i*4.65/29;
      return [x+.158*Math.cos(a),y+.152+.158*Math.sin(a),z];
    });
    s.tube(moon,moon.map((_,i)=>.005+.051*Math.sin(i*Math.PI/29)),gold,10);
    star(s,x+.029,y+.159,z+.019,.114,light,gem);
    for(let i=0;i<3;i++)s.blob([x+.15+i*.087,y+.091+i*.022,z],.032-i*.004,gem,0);
  } else {
    for(const side of [-1,1]) {
      for(let i=0;i<3;i++) {
        const a=.164+i*.31;
        wing(s,x+side*.027,y+.071,z,side===1?a:Math.PI-a,.206+i*.062,i===1?light:gold,'#d95329');
      }
    }
    for(let i=0;i<8;i++) {
      const a=i*TAU/8;
      s.blob([x+.141*Math.cos(a),y+.166+.141*Math.sin(a),z],[.076,.024,.024],gold,1,[0,0,a]);
    }
    s.blob([x,y+.165,z],[.119,.137,.092],gold,1);
    for(const side of [-1,1]) {
      s.blob([x,y+.165,z+.066*side],.082,gem,0);
      star(s,x,y+.165,z+.149*side,.055,'#fffde4',light);
    }
    s.blob([x,y,z],.05,'#f45825',1);
  }
}

// The same pivot, tip and reel are used on the wardrobe turntable and in
// the cat's paws. All decorations turn with the rod during a strike.
export function createRod(parent,material,rodId) {
  const id=rodById(rodId).id;
  const p=palettes[id],[body,rim,gold,gem,light]=p;
  const root=group(parent);
  const c=new T.QuadraticBezierCurve3(point(-.25,.25,.11),point(-.91,1.174,.37),point(...ROD_TIP));
  const at=u=>c.getPoint(u).toArray();
  const start=point(.162,-.14,-.061),end=point(-.293,.299,.131);
  const grip=t=>start.clone().lerp(end,t).toArray();
  piece(root,material,s=>{
    s.pole(grip(0),grip(1),.065,rim,.052,12);
    s.pole(grip(.01),grip(.39),.074,body,.069,12);
    for(let i=0;i<6;i++)s.pole(grip(.022+i*.062),grip(.046+i*.062),.075,i%3?rim:gold,.075,12);
    s.blob(grip(.008),.077,gold,1);
    s.blob(grip(-.041),.054,gem,1);
    s.pole(grip(.83),grip(1.045),.062,gold,.05,12);
    const path=c.getPoints(30).map(v=>v.toArray());
    s.tube(path,path.map((_,i)=>.049-.026*i/30),body,12);
    for(const u of [.12,.36,.61,.82,.97]) {
      const r=.055-.026*u;
      s.pole(at(u-.012),at(u+.012),r,gold,r,10);
      s.pole(at(u-.035),at(u-.021),r,light,r,10);
      const [x,y,z]=at(u);
      s.pole([x,y,z],[x-.008,y-.061,z],.018,rim);
      const loop=Array.from({length:13},(_,i)=>[x-.018,y-.085+.033*Math.sin(i*TAU/12),z+.033*Math.cos(i*TAU/12)]);
      s.tube(loop,.009,gold,5);
    }
    if(id!=='sprout') {
      for (let i=0;i<3;i++) {
        const a=i*TAU/3;
        const cord=Array.from({length:39},(_,j)=>{
          const [x,y,z]=at(.365+.445*j/38);
          return [x,y+.039*Math.cos(a+j*.508),z+.039*Math.sin(a+j*.508)];
        });
        s.tube(cord,.008,i===1?gold:gem,5);
      }
    }
    // Clicker, handle, winding spool and visible line guides.
    s.pole([-.119,.115,.03],[-.134,.025,.124],.039,rim);
    s.pole([-.134,.025,.02],[-.134,.025,.175],.112,rim,.112,16);
    for(const z of [.026,.167])s.pole([-.134,.025,z],[-.134,.025,z+.026],.123,gold,.119,20);
    s.pole([-.134,.025,.191],[-.134,.025,.218],.093,body,.093,20);
    s.blob([-.134,.025,.22],.056,gem,1);
    s.pole([-.134,.025,.241],[-.231,-.03,.267],.017,gold);
    s.pole([-.231,-.03,.267],[-.231,-.03,.337],.027,rim,.035);
    if(id==='sol')for(let i=0;i<3;i++)wing(s,-.339,.334,.14,.76+.356*i,.284-i*.033,gold,body);
    if(id==='jade')for(let i=0;i<2;i++)wing(s,-.358,.363,.16,1.66+i*.4,.176,gem,rim);
    if(id==='luna')star(s,-.427,.472,.246,.092,light,gold);
    crest(s,id,p);
  });
  const count={sprout:3,jade:6,luna:8,sol:12}[id];
  const sparkle=instances(root,material,count,s=>{
    if(id==='jade') {
      s.blob([0,0,0],[.027,.038,.027],gem,1);
      s.blob([.005,.016,.018],.011,light);
    } else if(id==='sprout')s.blob([0,0,0],[.014,.037,.014],gem,1);
    else star(s,0,0,0,.046,light,gold);
  });
  root.userData.tick=(t,bite=false)=>{
    sparkle((o,i)=>{
      const u=(t*(bite?1.32:.55)+i/count)%1, a=i*2.36+t*1.472;
      const r=(.096+.183*u)*(id==='sol'?1.24:1);
      const edge=id==='sol'&&i<5;
      if(edge) {
        c.getPoint(u,o.position);
        o.position.y+=.064*Math.sin(a);
        o.position.z+=.054;
      } else o.position.set(ROD_TIP[0]+r*Math.cos(a),ROD_TIP[1]+.194+u*.149+r*Math.sin(a),ROD_TIP[2]+.136*Math.cos(a*.94));
      o.scale.setScalar(Math.sin(u*Math.PI)*(bite?1.43:1));
      o.rotation.z=a;
    });
  };
  root.userData.tick(0);
  return root;
}

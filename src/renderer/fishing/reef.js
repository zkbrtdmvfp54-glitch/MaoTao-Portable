import { blend, mix, piece, TAU, clamp } from './shapes.js';
import { bead, cheek, eye, loft, ribbon, sides } from './anatomy.js';

// A fan-shaped membrane with a folded edge. Each ray follows the curve
// all the way to the rim, including the split, flowing tails of the koi.
function finFan(s,point,base,rim,strand,count=20) {
  const middle=blend(base,'#fffde6',.27);
  let prev;
  for(let j=0;j<=count;j++){
    const u=j/count;
    const row=[0,.45,.825,.9,1].map(v=>point(u,v));
    const colors=[base,middle,base,rim,rim];
    if(j)for(let i=1;i<row.length;i++){
      const a=prev[i-1],b=prev[i],d=row[i-1],e=row[i];
      const l=colors[i-1],h=colors[i];
      s.gradient(a,b,e,l,h,h);
      s.gradient(a,e,d,l,h,l);
    }
    if(j%3===1)s.tube([row[0],row[1],row[2]],[.003,.002,.0008],strand,4);
    prev=row;
  }
  s.tube(Array.from({length:count+1},(_,i)=>point(i/count,1)),.003,rim,5);
}

function pigment(s,at,c,id) {
  const {pattern,body,fin,ink,white}=c;
  const clown=pattern==='bands',goby=id==='coral_goby',mandarin=id==='mandarin_fish';
  for(const k of sides) {
    const blot=(x,y,rx,ry,tone=fin,lean=0)=>bead(s,at,x,y,k,rx,ry,tone,lean);
    if(clown||pattern==='bars'||pattern==='rays') {
      const stripes=clown?[[-.103,.034,.018],[.087,.034,-.041],[.229,.015,-.019]]:
        pattern==='bars'?[[-.139,.027,.039],[.021,.049,.017],[.179,.021,.037]]:
          Array.from({length:6},(_,i)=>[-.139+.063*i,.009,-.027]);
      for(const [x,w,bend] of stripes){
        if(clown)ribbon(s,at,x,w+.011,ink,k,bend);
        ribbon(s,at,x,w,clown?white:fin,k,bend,clown?.006:.004);
      }
    }
    if(pattern==='tang'||pattern==='split'||pattern==='stripe'||goby||mandarin) {
      const split=pattern==='split';
      let prev;
      for(let j=0;j<=36;j++){
        const a=j/36,x=mix(split?0:-.138,.274,a);
        const y=.51-.47*a+.24*Math.sin(a*Math.PI);
        const w=.096+.099*Math.sin(Math.PI*a);
        const u=at(x,split?1:y+w,k,.004);
        const v=at(x,split?-1:y-w,k,.004);
        if(j)s.quad(prev[0],u,v,prev[1],pattern==='tang'?ink:fin);
        if(pattern==='tang'){
          const edge=at(x,y-w-.66*Math.sin(a*Math.PI),k,.003);
          if(j&&a>.62)s.quad(prev[1],v,edge,prev[2],ink);
          prev=[u,v,edge];
        }else prev=[u,v];
      }
      if(pattern==='tang'){
        blot(.064,.091,.115,.437,ink);
        bead(s,at,.037,.099,k,.068,.254,body,0,.009);
      }
    }
    if(['koi','tricolor','goldfish','bloom','flame'].includes(pattern)) {
      const red=pattern==='goldfish'?'#fc553d':fin;
      for(const [x,y,r,h] of [[-.192,.78,.043,.142],[-.084,.51,.081,.394],[-.047,.193,.047,.386],
          [.074,.827,.062,.159],[.137,.007,.072,.594],[.188,.458,.028,.37],[.216,-.294,.034,.284]]) {
        blot(x,y,r,h,red,.009);
      }
      if(pattern==='tricolor'){
        blot(.043,.457,.042,.283,ink);
        blot(.156,-.206,.027,.17,ink);
      }
    }
    if(pattern==='scales'||pattern==='koi'||pattern==='tricolor'){
      for(let i=0;i<4;i++)for(let j=0;j<8;j++){
        const x=-.107+j*.049+(i%2)*.023,y=.546-i*.279;
        const points=[[x-.013,y+.151],[x+.008,y+.083],[x+.013,y],[x+.009,y-.069],[x-.013,y-.151]];
        s.tube(points.map(([a,b])=>at(a,b,k,.005)),[.0005,.0011,.0016,.0011,.0005],blend(body,white,.43),4);
      }
    }
    if(pattern==='eclipse'){
      blot(.084,.38,.084,.4,fin);
      blot(.064,.384,.048,.29,ink);
    }
    if(['spots','spikes','box','stars','bubbles'].includes(pattern)) {
      for(let i=0;i<3;i++)for(let j=0;j<5;j++){
        const x=-.109+j*.071+.024*(i%2),y=.719-.435*i+.049*Math.cos(j*3);
        const r=mandarin?.025:goby?.014:.012+.007*(.5+.5*Math.sin(i*7+j*4));
        blot(x,y,r,r*5.3,(i+j)%4||mandarin?fin:white);
        if(mandarin)bead(s,at,x,y,k,r*.56,r*3.1,ink,0,.006);
      }
    }
    blot(-.135,.783,.029,.039,blend(white,body,.19),.011);
    blot(-.083,.838,.009,.038,white);
  }
}

export function reefFish(g,mat,c,id) {
  const {body,fin,belly,shade,white,ink,pattern,arch}=c;
  const koi=arch==='koi',tang=arch==='tang',round=arch==='puffer',box=pattern==='box';
  const goldfish=pattern==='goldfish'||id==='calico_ryukin';
  const goby=id==='coral_goby'||id==='mint_wrasse'||id==='cinnamon_cory'||id==='rainbow_trout';
  const long=id==='golden_arowana'||goby;
  const idol=id==='moorish_idol'||id==='banggai_card';
  const clown=pattern==='bands',spiky=pattern==='spikes';
  const h=long?.116:box?.141:round?.219:tang?.212:goldfish?.18:koi?.135:.162;
  const d=round?.191:tang?.099:long?.102:koi?.139:.123;
  const nose=long?-.429:koi&&!goldfish?-.386:round?-.296:idol?-.354:-.322;
  const shape=box?
    [[0,.26,.16,.129],[.047,.21,.28,.372],[.146,.03,.773,.773],[.217,0,.961,.935],
      [.332,0,1,1],[.633,0,.977,.98],[.694,0,.947,.954],[.793,.043,.702,.722],[.86,.082,.433,.438]]:
    round?
    [[0,.058,.09,.08],[.067,.077,.44,.448],[.154,.077,.721,.727],[.276,.042,.91,.94],
      [.38,.018,.984,.996],[.448,.013,1,1],[.522,0,.979,.962],[.632,-.017,.89,.87],[.764,.007,.684,.673],[.867,.026,.373,.34]]:
    [[0,long?.215:-.029,.087,.073],[.035,long?.16:.011,tang?.148:.296,.333],[.112,0,tang?.39:.612,.626],
      [.176,0,tang?.626:.788,.83],[.264,.021,.895,.961],[.346,.024,.971,1],
      [.417,.022,1,.984],[.498,.011,.987,.93],[.59,0,.912,.841],[.711,0,.748,.66],[.831,.012,.503,.433]];
  const stations=shape.concat([[.927,.027,round?.161:.292,.207],[1,.033,round?.128:.222,.127]])
    .map(([u,y,a,b])=>[mix(nose,.292,u),y*h,a*h,b*d]);
  const top=blend(body,ink,.153),satin=blend(body,white,.119);
  const coat=(x,y)=>{
    if(y<-.31)return blend(body,belly,Math.min(1,(-.31-y)*1.82));
    if(y<.47)return blend(body,satin,.54+y);
    return blend(satin,top,clamp((y-.47)*1.91,0,1));
  };
  const rim=clown||pattern==='tang'?ink:blend(fin,white,.42);
  const rib=blend(fin,ink,.23);
  const eyeX=nose+(round?.122:tang?.153:long?.143:.125);
  const eyeY=round?.309:tang?.143:.176;
  const finBase=pattern==='koi'?blend(body,fin,.26):fin;
  const arms=[];
  piece(g,mat,s=>{
    const at=loft(s,stations,coat,40);
    s.blob([nose,h*shape[0][1],0],[.018,.021,.025],blend(body,belly,.38),2);
    pigment(s,at,c,id);
    if(spiky) for(let j=0;j<6;j++)for(let i=0;i<10;i++){
      const x=-.155+j*.067;
      const a=TAU*(i+.5*(j%2))/10;
      if(j===0 && Math.abs(Math.sin(a))<.81)continue;
      const p=at(x,Math.sin(a),Math.sign(Math.cos(a))||1);
      s.pole(p,[p[0]+x*.174,p[1]+.06*Math.sin(a),p[2]+.055*Math.cos(a)],.018,blend(fin,white,.34),.001,8);
    }
    for(const k of sides) {
      eye(s,at(eyeX,eyeY,k,.011),round?.051:long?.039:.046,k,clown?'#ffbd42':fin);
      cheek(s,at(eyeX+.034,eyeY-(round?.401:.593),k,.011),.032,k);
      const y=round?.139:long?.147:-.141;
      const line=[[.003,y-.031],[.022,y-.149],[.042,y-.16],[.058,y+.044]];
      s.tube(line.map(([dx,b])=>at(nose+dx,b,k,.005)),[.002,.004,.006,.002],ink,6);
      if(koi&&!goldfish||goby){
        const p=at(nose+.025,-.282,k);
        s.tube([p,[p[0]-.014,p[1]-.029,k*.09],[p[0]-.04,p[1]-.043,k*.116]],[.004,.003,.0007],shade,5);
      }
      if(!round){
        const x=eyeX+.104;
        s.tube([[x,.38],[x+.018,.15],[x+.017,-.13],[x,-.461],[x-.019,-.58]]
          .map(([a,y])=>at(a,y,k,.006)),[.001,.003,.004,.003,.001],shade,5);
      }
      const high=k>0;
      const start=round?.114:high?(long?-.019:-.147):.023;
      const r=round?.052:tang?.078:high?.066:.041;
      const length=.264-start;
      finFan(s,(u,v)=>{
        const bulge=Math.sin(u*Math.PI)**.66;
        const x=start+u*length;
        const y=at(x,k*.786,k)[1];
        const end=high&&idol?.43*Math.pow(Math.sin(Math.pow(u,.476)*Math.PI),4):r*bulge;
        const sweep=idol&&high?.457*end:.038;
        const scallop=clown&&high?.037*Math.exp(-Math.pow((u-.51)*11,2)):0;
        return [x+v*sweep,y+k*v*(end-scallop+bulge*.035),.013*v*Math.cos(5*u)];
      },idol&&high?white:finBase,rim,rib);
    }
  });
  for(const k of sides){
    const arm=piece(g,mat,s=>{
      finFan(s,(u,v)=>{
        const a=(u-.5)*1.58-.32;
        const len=(round?.091:koi?.161:.124)*(1-.21*Math.pow(2*u-1,2));
        return [Math.cos(a)*len*v,Math.sin(a)*len*v,.056*v*k];
      },finBase,rim,blend(fin,white,.523),15);
    },[round?-.076:koi?-.09:-.065,-.034,(d-.013)*k]);
    arms.push({arm,k});
  }
  const tail=piece(g,mat,s=>{
    const length=round?.119:koi?.24:.175;
    const split=koi||idol||goby||tang;
    const depth=goldfish?.197:round?.092:koi?.149:.129;
    const lobes=goldfish?sides:[0];
    for(const lobe of lobes)finFan(s,(u,v)=>{
      const a=2*u-1;
      const outer=split?.526+.49*Math.abs(Math.sin(a*1.847)):.994-.364*a*a;
      const len=length*(outer+.016*Math.cos(19*a));
      return [len*v,a*(.025+v*depth*(split?.958:1)-v*.029)*Math.sqrt(1-a*a*.124),
        .024*Math.sin(u*5)*v+lobe*.064*v];
    },finBase,rim,blend(fin,white,.56),26);
  },[.256,.006,0]);
  return t=>{
    tail.rotation.y=(koi?.691:.532)*Math.sin(t*(koi?4.68:6.23));
    tail.rotation.z=.078*Math.sin(t*3.4);
    for(const {arm,k} of arms){
      arm.rotation.y=-k*(.229+.174*Math.sin(t*(round?9.68:4.59)));
      arm.rotation.z=.138*Math.cos(t*4.63);
    }
  };
}

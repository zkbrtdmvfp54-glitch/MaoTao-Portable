// A ball is drawn in two passes. Only the turns of wool rotate. Light and
// soft contact shadow stay fixed in the room. Cache both levels of detail
// so that a 32px pointer does not pay for the fibres every animation frame.
const tau=2*Math.PI;
const windings=new Map();
function threadRandom(){
  let seed=314195;
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function weave(fine){
  if(windings.has(fine))return windings.get(fine);
  const tile=document.createElement('canvas');
  tile.width=tile.height=fine?320:112;
  const g=tile.getContext('2d');
  const u=tile.width/200;
  const sample=threadRandom();
  g.setTransform(u,0,0,u,100*u,100*u);
  g.fillStyle='#ca6c20';g.fillRect(-100,-100,200,200);
  g.lineCap='round';
  // Each bundle bows around the sphere. The next one covers the previous
  // row, with an occlusion line and a softer reflection on the top ply.
  function wind(angle,bend,start,count,step,phase){
    g.save();g.rotate(angle);
    for(let i=0;i<count;i++){
      const turn=phase+i*2.36,h=start+i*step+1.4*Math.sin(turn);
      function arc(offset,width,ink,from=-128,to=128){
        const center=h+offset;
        const Y=x=>center+bend*x*x*.0001 + 1.46*Math.sin(x*.038+turn)+.032*x*Math.cos(turn);
        g.beginPath();g.moveTo(from,Y(from));
        for(let x=from+4;x<to;x+=4)g.lineTo(x,Y(x));
        g.lineTo(to,Y(to));g.lineWidth=width;g.strokeStyle=ink;g.stroke();
      }
      arc(step*.045,step*1.47,i===0?'#65260d62':'#90411c36');
      arc(step*.04,step*1.16,'#ad5519');
      arc(0,step*1.035,'#e88421');
      arc(-step*.046,step*.874,i%2?'#f6a328':'#ffb236');
      arc(-step*.103,step*.614,i%2?'#ffcb55':'#ffcd61');
      arc(-step*.195,step*.29,'#ffdf819c');
      if(fine){
        // Helical plies fade towards the edges of each turn.
        for(let j=-9;j<9;j++){
          const x=j*14+2.3*Math.sin(j*3+turn);
          const y=h+bend*x*x*.0001;
          g.save();g.translate(x,y);g.rotate(Math.atan(2*bend*x*.0001));
          g.beginPath();g.moveTo(-5,step*.45);g.quadraticCurveTo(-1,-step*.02,6,-step*.39);
          g.strokeStyle='#ba620e48';g.lineWidth=3.4;g.stroke();
          g.translate(3.8,-.9);g.strokeStyle='#fff7bd7f';g.lineWidth=3.3;g.stroke();
          g.restore();
        }
        // Tufts drift along the twist, never across the entire ball.
        for(let j=0;j<136;j++){
          const x=sample()*232-116,d=sample()*step-step*.51;
          const y=h+d+bend*x*x*.0001;
          const l=3.3+sample()*13,k=l*(2*bend*x*.0001-.43+sample()*.47);
          g.beginPath();g.moveTo(x,y);
          g.quadraticCurveTo(x+l*.46,y+k*.5+sample()*4-2,x+l,y+k);
          g.lineWidth=.49+sample()*1.44;
          g.strokeStyle=sample()>.42?'#ffffd166':'#85370025';
          g.stroke();
        }
      }
    }
    g.restore();
  }
  // A foundation layer, a fan wound over the shoulder, then the top wraps.
  wind(.67,29,-140,11,26,2);
  wind(-1.01,-32,-23,4,24,1);
  wind(.44,34,10,3,27,3);
  windings.set(fine,tile);
  return tile;
}

function thread(c,r,end,slide,angle,rim,fine){
  // The free end trails behind the ball. The tip follows with less
  // amplitude than the first loop, and tucks in near a window edge.
  const stretch=end*(1-.2*slide*end),kink=slide*3+1.45*Math.sin(angle*.63);
  c.save();c.scale(r/20,r/20);
  c.lineCap='round';c.lineJoin='round';
  const path=(off,w,color)=>{
    c.beginPath();c.moveTo(6*stretch,12+off);
    c.bezierCurveTo(17*stretch,25+off,21*stretch,9+kink+off,32*stretch,15+off);
    c.bezierCurveTo(37*stretch,18+off,41*stretch,23-kink*.5+off,48*stretch,18+off);
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  };
  const width=clampStroke(2.55,25/r,4.4);
  path(.98,width+1.4,'#723c231b');
  path(0,width+rim*28/r,'#fffdfa');
  path(0,width,'#bd641f');
  path(-.26,width*.73,'#fcb336');
  if(fine)path(-.66,width*.25,'#ffe59a');
  c.restore();
}
function clampStroke(low,value,high){return Math.min(high,Math.max(low,value))}

export function paintWool(c,x,y,{r,angle=0,alpha=1,slide=0,end=1}){
  if(!(r>0&&alpha>0))return;
  c.save();c.translate(x,y);c.globalAlpha*=alpha;
  const fine=r>=13.5, rim=clampStroke(.94,r*.097,3.4), radius=r-rim;
  const shadow=c.createRadialGradient(0,0,.02,0,0,1);
  shadow.addColorStop(0,'#5828164a');shadow.addColorStop(.48,'#75331425');shadow.addColorStop(1,'#75331400');
  c.save();c.translate(r*.05,r*.886);c.scale(r*1.22,r*.26);
  c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore();
  thread(c,r,end,slide,angle,rim,fine);
  c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle='#fffdfa';c.fill();
  c.beginPath();c.arc(0,0,radius,0,tau);c.clip();
  c.save();c.rotate(angle);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(weave(fine),-radius,-radius,radius*2,radius*2);
  c.restore();
  c.scale(radius,radius);
  const falloff=c.createRadialGradient(-.36,-.49,.03,-.15,-.16,1.22);
  falloff.addColorStop(0,'#fff5c29a');falloff.addColorStop(.33,'#ffefac37');
  falloff.addColorStop(.48,'#ffcd4d00');falloff.addColorStop(.81,'#ad390850');
  falloff.addColorStop(.924,'#82240989');falloff.addColorStop(1,'#fa9b379a');
  c.fillStyle=falloff;c.fillRect(-1,-1,2,2);
  c.strokeStyle='#97361254';c.lineWidth=.048;
  c.beginPath();c.arc(0,0,.988,0,tau);c.stroke();
  c.restore();
}

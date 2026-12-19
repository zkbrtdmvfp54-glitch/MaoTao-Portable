// Soft moulded jelly. The shell and the embedded pads have separate
// thickness and normals, so the rim can stay translucent over any desktop.
const {abs,min,max,sqrt,pow,exp,sin,cos}=Math;
const clamp=t=>min(1,max(0,t));
const smooth=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
const blend=(a,b,t)=>a+(b-a)*t;
const join=(a,b,r)=>min(a,b)-pow(max(0,r-abs(a-b)),2)/(4*r);
const egg=(x,y,a,b)=>min(a,b)*(sqrt(x*x/(a*a)+y*y/(b*b))-1);

function mould(x,y){
  x=abs(x);
  const center=egg(x,y-.21,.608,.673);
  const palm=egg(x-.305,y-.416,.51,.496);
  const heel=join(center,palm,.186);
  const top=egg(x,y+.559,.35,.439);
  const u=x-.618,v=y+.269;
  const side=egg(.899*u+.438*v,.899*v-.438*u,.317,.421);
  return join(heel,join(side,top,.107),.174);
}
function pads(x,y){
  x=abs(x);
  const mid=egg(x,y-.287,.383,.373);
  const base=egg(x-.27,y-.477,.295,.242);
  const u=x-.565,v=y+.262;
  const side=egg(u*.906+.423*v,.906*v-.423*u,.173,.24);
  const top=egg(x,y+.493,.19,.264);
  return min(join(mid,base,.136),side,top);
}

let jelly;
function makeJelly(){
  const n=224,half=n*.5;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(n,n);
  const step=1.09/half,shell=new Float32Array(n*n),inside=new Float32Array(n*n);
  for(let row=0;row<n;row++)for(let col=0;col<n;col++){
    const x=(col-half)*step,y=(row-half)*step;
    const i=row*n+col;
    shell[i]=mould(x,y);
    inside[i]=pads(x,y);
  }
  for(let i=n;i<n*(n-1);i++){
    const d=-shell[i];
    if(d<0)continue;
    const x=(i%n-half)*step,y=(Math.floor(i/n)-half)*step;
    const u=(shell[i+1]-shell[i-1])/(step*2),v=(shell[i+n]-shell[i-n])/(step*2);
    const slope=1-smooth(0,.345,d);
    const a=u*(.917*slope+.05)+x*.18,b=v*(.92*slope+.072)+y*.16;
    const m=1/sqrt(max(1,a*a+b*b+.004));
    const nx=a*m,ny=b*m,nz=sqrt(max(0,1-nx*nx-ny*ny));
    const light=-.497*nx-.671*ny+.55*nz;
    const rim=1-smooth(.004,.046,d);
    const edge=1-smooth(.016,.146,d);
    const internal=smooth(.044,.095,d)*(1-smooth(.096,.134,d));
    const lower=clamp(ny*.8+nx*.17);
    const thickness=clamp(d*3.4);
    const caustic=clamp(internal*(.287+lower*.717)+.55*lower);
    let r=255-12*rim-6*edge,g=194-44*edge-38*rim+34*thickness+28*caustic,b0=214-26*edge-22*rim+17*thickness-9*lower;
    let alpha=.54+.26*edge+.12*thickness+.162*rim;
    // Soft shadow inside the clear shell, below each pink pad.
    const s=inside[i];
    const behind=inside[i-4*n-3];
    const shadow=1-smooth(-.011,.102,behind);
    g-=35*shadow;b0-=16*shadow;
    const coverage=1-smooth(-.021,.016,s);
    if(coverage>0){
      const px=(inside[i+1]-inside[i-1])/(step*2),py=(inside[i+n]-inside[i-n])/(step*2);
      const angle=clamp(.523-.266*px-.436*py);
      const soft=1-smooth(.015,.141,-s);
      const pearly=pow(clamp(.4*px+.74*py),3)*soft;
      r=blend(r,255-6*soft,coverage);
      g=blend(g,106+54*angle+29*(1-soft)+73*pearly,coverage);
      b0=blend(b0,144+41*angle+17*(1-soft)+18*pearly,coverage);
      alpha=blend(alpha,.864,coverage);
    }
    const spec=pow(clamp(light),18)*.75+smooth(.983,.996,light)*.44;
    const sheen=clamp(max(spec,internal*.556,caustic*.68,.37*pow(nz,6)*clamp(.4-y)));
    r=blend(r,255,sheen);g=blend(g,255,sheen);b0=blend(b0,244,sheen);
    const j=4*i;
    pixels.data[j]=r;pixels.data[j+1]=g;pixels.data[j+2]=b0;
    pixels.data[j+3]=255*smooth(0,.014,d)*max(alpha,sheen);
  }
  ctx.putImageData(pixels,0,0);
  return canvas;
}
function highlight(c,x,y,w,h,tilt,opacity){
  c.globalAlpha=opacity;
  c.beginPath();c.ellipse(x,y,w,h,tilt,0,Math.PI*2);
  c.fillStyle='#fffefa';c.fill();
}
export function drawJelly(c,x,y,t,turn,bounce,size){
  jelly??=makeJelly();
  c.save();c.translate(x,y);c.rotate(turn);
  c.scale(size*bounce,size/bounce);
  c.drawImage(jelly,-30,-30,60,60);
  const drift=sin(t*7)*.79;
  // Reflected light slides a little later than the wobble of the mould.
  highlight(c,-4.62+drift,-21.27,1.69,3.96,.611,.95);
  highlight(c,-.05+drift,-24.58,1.06,.986,.12,.979);
  highlight(c,-21.1+drift*.53,-9.85,1.49,3.59,.283,.904);
  highlight(c,15.61+drift,-14.26,1.3,2.87,.78,.92);
  highlight(c,-11.84+drift,4.74,2.82,1.51,-.6,.89);
  highlight(c,-7.29+drift,2.39,.86,.9,0,.89);
  highlight(c,12.05+drift,19.02,3.51,1.28,-.64,.56);
  for(const [a,b,s] of [[-16.9,15,1.04],[-13.4,17.2,.521],[8.1,-3,.71],[14.9,-1.31,1.03],[18.2,-3.02,.461],[-5.9,-5.621,.73],[3.26,21.16,.87]]){
    const by=b+.858*cos(5*t+a);
    c.strokeStyle='#fff8e9';c.globalAlpha=.76;c.lineWidth=.49;
    c.beginPath();c.arc(a,by,s,0,Math.PI*2);c.stroke();
    highlight(c,a-s*.339,by-s*.49,s*.432,s*.355,.061,.94);
  }
  c.restore();
}

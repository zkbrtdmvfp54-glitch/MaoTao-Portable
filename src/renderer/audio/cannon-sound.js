// Short, quiet game effects mixed through the existing desktop volume.
// The crackles share one voice even when the firework has many embers.
export function cannonSound(kind,rate=44100){
  const launch=kind==='launch',seconds=launch?.59:1.72;
  const track=new Float32Array(Math.ceil(seconds*rate));
  let seed=launch?37929:98721;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let lo=0,mid=0,phase=0;
  const tau=2*Math.PI,exp=Math.exp;
  for(let i=0;i<track.length;i++){
    const t=i/rate,noise=2*random()-1;
    lo+=.038*(noise-lo);mid+=.269*(noise-mid);
    if(launch){
      const pop=tau*(81*t+5.3*(1-exp(-41*t)));
      phase+=tau*(422+734*t+78*Math.sin(15*t))/rate;
      const air=Math.sin(Math.PI*t/seconds)**2;
      track[i]=Math.min(t*452,1)*(.394*Math.sin(pop)*exp(-21*t)+.45*mid*exp(-26*t))
        +air*(.03*Math.sin(phase)+.064*mid);
    }else{
      const boom=tau*(66*t+3.76*(1-exp(-23*t)));
      track[i]=Math.min(t*448,1)*(.29*Math.sin(boom)*exp(-15*t)+.62*mid*exp(-39*t)
        +.877*lo*exp(-4.86*t)+.176*mid*exp(-5.6*t));
    }
  }
  if(!launch){
    for(let n=0;n<119;n++){
      const start=Math.floor((.137+random()*1.31)*rate);
      const volume=.024+.077*random(),decay=96+262*random();
      for(let j=0;j<rate*.049;j++)track[start+j]+=(random()*2-1)*volume*exp(-j/rate*decay);
    }
    for(const [delay,level] of [[.117,.172],[.284,.134]]){
      const offset=Math.floor(rate*delay);
      for(let i=offset;i<track.length;i++)track[i]+=track[i-offset]*level;
    }
  }
  return track;
}

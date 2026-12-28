// Real Windows cursor resources. Every animation frame has the same click
// point. The .cur images carry 32-bit BGRA plus a padded 1-bit AND mask.
const NativeCursor=(()=>{
  const {ceil,round,cos,sin,PI,min,max}=Math;
  const {clamp,ease}=K1;
  const toBytes=u=>new Uint8Array(u);
  const put=(a,i,v)=>new DataView(a.buffer,a.byteOffset,a.byteLength).setUint32(i,v,true);
  const word=(a,i,v)=>new DataView(a.buffer,a.byteOffset,a.byteLength).setUint16(i,v,true);
  const tag=(a,i,t)=>{for(let j=0;j<t.length;j++)a[i+j]=t.charCodeAt(j)};
  function cur(cv,hx,hy,png=true){
    const w=cv.width,h=cv.height,mask=((w+31)>>5)<<2;
    const str=png?atob(cv.toDataURL('image/png').split(',')[1]):'';
    const data=toBytes(22+(png?str.length:40+h*(w*4+mask)));
    word(data,2,2);word(data,4,1);
    data[6]=w%256;data[7]=h%256;
    word(data,10,hx);word(data,12,hy);put(data,14,data.length-22);put(data,18,22);
    if(png){for(let i=0;i<str.length;i++)data[i+22]=str.charCodeAt(i);return data}
    const rgba=cv.getContext('2d').getImageData(0,0,w,h).data;
    put(data,22,40);put(data,26,w);put(data,30,2*h);word(data,34,1);word(data,36,32);
    put(data,42,w*h*4);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const q=4*((h-j-1)*w+i),p=62+4*(j*w+i);
      data[p]=rgba[q+2];data[p+1]=rgba[q+1];data[p+2]=rgba[q];data[p+3]=rgba[q+3];
      if(!rgba[q+3])data[62+w*h*4+j*mask+(i>>3)]|=128>>(i%8);
    }
    return data;
  }
  function ani(images,rates){
    const n=images.length,bytes=images.reduce((a,b)=>a+8+b.length+(b.length&1),0);
    const buf=toBytes(12+44+8+4*n+12+bytes);
    tag(buf,0,'RIFF');put(buf,4,buf.length-8);tag(buf,8,'ACON');
    tag(buf,12,'anih');put(buf,16,36);put(buf,20,36);put(buf,24,n);put(buf,28,n);
    put(buf,48,rates[0]);put(buf,52,1);
    tag(buf,56,'rate');put(buf,60,4*n);let off=64;
    for(const r of rates){put(buf,off,r);off+=4}
    tag(buf,off,'LIST');put(buf,off+4,bytes+4);tag(buf,off+8,'fram');off+=12;
    for(const img of images){
      tag(buf,off,'icon');put(buf,off+4,img.length);buf.set(img,off+8);off+=8+img.length+(img.length&1);
    }
    return buf;
  }
  function b64(bytes){
    let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(s);
  }
  function geometry(z,below=false,dot=false){
    if(dot)return {d:32,x:16,y:16,hx:16,hy:16};
    const d=2*ceil(z*.725+10),hx=d/2,hy=below?7:d-8;
    return {d,x:hx,y:below?hy+ceil(.747*z+7):hy-round(.49*z+8),hx,hy};
  }
  const time={dizzy:Math.round(60*LambTumble.duration),below:240,plus1:44,plus2:44,plus3:44,plus4:44,plus5:44,idle:240,left:28,right:28,dot:1,still:1,click:22,graze:249,nap:337,stretch:187,chase:262,fluff:118,cuddle:147,jump:88,baa:66,patrol:28};
  const counts={dizzy:60,below:20,plus1:7,plus2:7,plus3:7,plus4:7,plus5:7,idle:24,left:10,right:10,dot:1,still:1,click:6,graze:48,nap:40,stretch:32,chase:46,fluff:26,cuddle:27,jump:21,baa:16,patrol:10};
  function frame(c,g,options,id,progress){
    const {size:z,color,item}=options,{x,y,hx,hy,d}=g;
    const t=time[id]*progress/60;
    c.clearRect(0,0,d,d);
    if(id!=='dot'){
      const fit={live:1,viewport:[3,2,d-3,d-2]};
      if(id==='dizzy'){
        LambTumble.render(c,x,y,z,t,item,fit.viewport,{below:hy<y});
      }else if(id==='left'||id==='right'||id==='patrol'){
        const m=LambLife.state('idle',0,t).m;
        m.phase=progress*PI*2;m.pace=1.16;m.rotor=m.phase;m.run=true;m.name='run';
        SpringWear.draw(c,x,y,z,m,id==='left'?-1.255:1.255,item,fit,true);
      }else if(id.startsWith('plus')){
        const a=LambLife.state('idle',0,t);a.m.purr=sin(PI*progress);
        SpringWear.draw(c,x,y,z,a.m,-.15,item,fit,true);
        const r=max(14,min(22,z*.31)),px=min(d-r*.91,x+.41*z),py=max(.62*r,y-.29*z-progress*.166*z);
        c.save();c.translate(px,py);c.fillStyle='#ffd25d';c.strokeStyle='#fffbec';c.lineWidth=1.5;
        c.beginPath();c.roundRect(-r*.81,-r*.5,r*1.62,r,r*.5);c.fill();c.stroke();
        c.textAlign='center';c.textBaseline='middle';c.font='bold '+round(r*.742)+'px Arial';c.fillStyle='#77430a';c.fillText('+'+id.slice(-1),0,1);c.restore();
      }else if(id==='click'){
        const a=LambLife.state('idle',0,t);
        a.m.swatL=sin(progress*PI);a.m.purr=.8*sin(progress*PI);
        SpringWear.draw(c,x,y,z,a.m,.13,item,fit,true);
      }else{
        const a=LambLife.state(id==='still'||id==='below'?'idle':id,t,t,[0,0],id==='still');
        if(id==='idle'||id==='below'){
          a.m.flick=1.8*K1.inOut(t,2.31,2.44,2.51,2.74);
          a.yaw=.087*sin(progress*PI*2);a.m.rotor=2*PI*progress;
        }
        LambLife.render(c,x,y,z,a,item,fit.viewport,{rim:true,live:1});
      }
    }
    if(id!=='patrol'&&!options.layer)LambPointer.dot(c,hx,hy,color,z);
  }
  function make(options,type,below=false){
    const id=type==='dot'||options.skin==='dot'?'dot':type;
    const g=geometry(options.size,below,id==='dot'),cv=document.createElement('canvas');
    cv.width=cv.height=g.d;
    const c=cv.getContext('2d',{willReadFrequently:true}),images=[],rates=[],n=counts[id],ticks=time[id];
    let ix=0;
    function next(){
      frame(c,g,options,id,ix/n);
      images.push(cur(cv,g.hx,g.hy,n>1));
      rates.push(max(1,round((ix+1)*ticks/n)-round(ix*ticks/n)));
      return ++ix>=n;
    }
    function finish(){return {id,width:g.d,x:g.hx,y:g.hy,ticks,bytes:n>1?ani(images,rates):images[0],ext:n>1?'ani':'cur'}}
    return {next,finish};
  }
  function encode(options,id,below=false){
    const job=make(options,id,below);
    while(!job.next()){}
    return job.finish();
  }
  const schedule=()=>new Promise(resolve=>{
    const ch=new MessageChannel();
    ch.port1.onmessage=()=>{ch.port1.close();ch.port2.close();resolve()};
    ch.port2.postMessage(0);
  });
  async function generate(options,id,below=false,alive=()=>true){
    const job=make(options,id,below);
    for(;;){
      if(!alive())return null;
      const limit=performance.now()+11;
      do{if(job.next())return job.finish()}while(performance.now()<limit);
      await schedule();
    }
  }
  return {encode,generate,frame,geometry,b64,counts,time,cur,ani};
})();

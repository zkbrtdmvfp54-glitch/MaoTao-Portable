// Render an isolated, transparent body for the desktop. Windows alone
// moves the native hit point. The render request contains no screen coordinates.
const LiveSheep=(()=>{
  function create(){
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const rig=new LambRun.Rig();
    let store=null,token='',scratch;
    function attach(e,host){
      if(e.additionalData?.mode!=='sheep')return;
      if(store)host.releaseBuffer(store.buffer);
      store=new Uint8Array(e.getBuffer());token=e.additionalData.token;
    }
    function draw(frame,item){
      const {d,z,t,id,age,bearing,activity,energy,phase}=frame;
      if(canvas.width!==d||canvas.height!==d)canvas.width=canvas.height=d;
      const s=frame.quality||1,x=d/2/s,y=x;
      ctx.setTransform(s,0,0,s,0,0);ctx.clearRect(0,0,2*x,2*y);
      const view=[1,1,2*x-1,2*y-1];
      const quiet=id==='still';
      const pose=rig.update(t,bearing,activity,energy,phase,quiet);
      if(id==='dizzy'){
        LambTumble.render(ctx,x,y,z,age,item,view,{centered:true,facing:pose.yaw});
      }else if(LambLife.ids.includes(id)){
        const a=LambLife.state(id,age,t);
        const duration=LambLife.actions[id][1];
        a.yaw+=(1-K1.inOut(age,0,.19,duration-.24,duration))*pose.yaw;
        LambLife.render(ctx,x,y,z,a,item,view,{rim:true,live:1});
      }else if(id.startsWith('plus')){
        NativeCursor.frame(ctx,{x,y,d:2*x,hx:-64,hy:-64},{size:z,item,color:0,layer:true},id,Math.min(1,age*60/NativeCursor.time[id]));
      }else{
        if(id==='click'){
          const hit=Math.sin(Math.PI*K1.clamp(age/.365));
          pose.m.swatL=hit;pose.m.purr=.79*hit;
        }
        SpringWear.draw(ctx,x,y,z,pose.m,pose.yaw,item,{viewport:view,live:1,pitch:pose.pitch},true);
      }
      return pose;
    }
    function present(message,spec,version,send){
      const [,v,seq,side,size,seconds,id,elapsed,angle,strength,speed,phase,key]=message.split('|');
      if(+v!==version)return;
      const d=+side,z=+size;
      if(!Number.isInteger(d)||d<32||d>384||!(z>0&&z<=225))return;
      draw({d,z,t:+seconds,id,age:+elapsed,bearing:+angle,activity:+strength,energy:+speed,phase:+phase},spec.item);
      const rgba=ctx.getImageData(0,0,d,d).data;
      const shared=store&&key===token&&store.length>=rgba.length;
      if(!shared&&scratch?.length!==rgba.length)scratch=new Uint8Array(rgba.length);
      const bgra=shared?store:scratch;
      // A top-down, premultiplied Win32 DIB. Alpha is preserved even on
      // antialiased ears and during the accessory fade.
      for(let i=0;i<rgba.length;i+=4){
        const a=rgba[i+3];
        bgra[i+3]=a;
        if(a===255){
          bgra[i]=rgba[i+2];bgra[i+1]=rgba[i+1];bgra[i+2]=rgba[i];
        }else if(a){
          bgra[i]=(rgba[i+2]*a+127)/255;
          bgra[i+1]=(rgba[i+1]*a+127)/255;
          bgra[i+2]=(rgba[i]*a+127)/255;
        }else bgra[i]=bgra[i+1]=bgra[i+2]=0;
      }
      send(['frame',v,seq,d,shared?token:'raw',shared?'':NativeCursor.b64(bgra)].join('|'));
    }
    return {draw,attach,present,canvas};
  }
  return {create};
})();

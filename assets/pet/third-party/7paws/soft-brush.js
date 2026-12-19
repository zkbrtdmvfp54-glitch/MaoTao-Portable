// A stroke composites once against the original pixels. The strongest dab wins,
// including at mirror overlaps and UV seams, independent of pointer frequency.
window.createMaoStroke = function(canvas, {color,width,hardness=28,opacity=88,eraser=false}) {
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const w=canvas.width,h=canvas.height;
  const original=ctx.getImageData(0,0,w,h);
  const result=new ImageData(new Uint8ClampedArray(original.data),w,h);
  const mask=new Uint8Array(w*h);
  const ink=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const outer=width/2+.5,feather=Math.max(1,outer*(1-hardness/100));
  function segment(ax,ay,bx,by,aspect){
    const rx=outer*aspect;
    const left=Math.max(0,Math.floor(Math.min(ax,bx)-rx)),right=Math.min(w,Math.ceil(Math.max(ax,bx)+rx));
    const top=Math.max(0,Math.floor(Math.min(ay,by)-outer)),bottom=Math.min(h,Math.ceil(Math.max(ay,by)+outer));
    if(left>=right||top>=bottom)return;
    const dx=(bx-ax)/aspect,dy=by-ay,len=dx*dx+dy*dy;
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const u=(x+.5-ax)/aspect,v=y+.5-ay;
      const t=len?Math.min(1,Math.max(0,(u*dx+v*dy)/len)):0;
      const dist=Math.sqrt((u-dx*t)**2+(v-dy*t)**2);
      if(dist>=outer)continue;
      const a=Math.min(1,(outer-dist)/feather);
      const coverage=Math.round(255*a*a*(3-2*a)*opacity/100);
      const i=y*w+x,j=i*4;
      if(coverage<=mask[i])continue;
      mask[i]=coverage;
      const amount=coverage/255,retained=original.data[j+3]/255*(1-amount);
      const alpha=eraser?retained:amount+retained;
      if(!eraser)for(let k=0;k<3;k++){
        result.data[j+k]=(ink[k]*amount+original.data[j+k]*retained)/alpha;
      }
      result.data[j+3]=255*alpha;
    }
    ctx.putImageData(result,0,0,left,top,right-left,bottom-top);
  }
  return (ax,ay,bx,by,aspect=1)=>{
    ax-=Math.round((ax-bx)/w)*w;
    segment(ax,ay,bx,by,aspect);
    if(Math.min(ax,bx)<outer*aspect)segment(ax+w,ay,bx+w,by,aspect);
    if(Math.max(ax,bx)>w-outer*aspect)segment(ax-w,ay,bx-w,by,aspect);
  };
};

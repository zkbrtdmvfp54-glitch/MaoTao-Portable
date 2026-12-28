// 无需 WebGL 或外部贴图。屏幕空间按实际饰品的外接矩形分配深度缓冲。
const WearPaint=(()=>{
  const {join,point,mul,zero,clamp,basis}=SoftMesh;
  const {abs,min,max,sqrt,ceil,floor,hypot,round}=Math;
  const tile=document.createElement('canvas'),ctx=tile.getContext('2d',{willReadFrequently:true});
  let width=0,height=0,img,pixels,depth,ox,oy,scale,cols,rows;
  function allocate(w,h){
    if(w>width||h>height||width*height>8e5&&w*h<1e5){
      width=tile.width=ceil(w/96)*96;height=tile.height=ceil(h/96)*96;
      img=ctx.createImageData(width,height);pixels=new Uint32Array(img.data.buffer);
      depth=new Float32Array(width*height);
    }
    cols=w;rows=h;
    for(let y=0;y<h;y++){
      const i=y*width;depth.fill(-1e5,i,i+w);pixels.fill(0,i,i+w);
    }
  }
  // Orthographic positions, screen-relative light, soft two-tone colour and a
  // short reflected edge. Compile each item's geometry once per level of detail.
  function project(obj,parent,state,parts,box){
    let M=join(parent,obj.frame);
    if(obj.move)M=join(M,obj.move(state));
    const [a,b,c,o]=M;
    if(obj.coords.length){
      const p=obj.coords,v=obj.screen,colors=obj.colors;
      const na=1/(a[0]**2+a[1]**2+a[2]**2),nb=1/(b[0]**2+b[1]**2+b[2]**2),nc=1/(c[0]**2+c[1]**2+c[2]**2);
      for(let i=0,k=0;i<p.length;i+=6,k++){
        const x=p[i],y=p[i+1],z=p[i+2];
        const X=v[i]=a[0]*x+b[0]*y+c[0]*z+o[0],Y=v[i+1]=a[1]*x+b[1]*y+c[1]*z+o[1];
        v[i+2]=a[2]*x+b[2]*y+c[2]*z+o[2];
        box[0]=min(box[0],X);box[1]=min(box[1],Y);box[2]=max(box[2],X);box[3]=max(box[3],Y);
        const u=p[i+3]*na,r=p[i+4]*nb,t=p[i+5]*nc;
        const A=a[0]*u+b[0]*r+c[0]*t,B=a[1]*u+b[1]*r+c[1]*t,C=a[2]*u+b[2]*r+c[2]*t;
        const inv=(C<0?-1:1)/sqrt(A*A+B*B+C*C+1e-12);
        const light=(-.41*A-.75*B+.53*C)*inv;
        const band=clamp((.135-light)*2.28);
        const shadow=band*band*(3-2*band)*.63+.29*clamp(1-light)+.065;
        const mat=colors[k];
        const glint=max(0,(-.36*A-.515*B+.78*C)*inv-.82);
        const shine=glint*glint*mat[6]*5.5;
        for(let j=0;j<3;j++){
          const main=mat[j]+shadow*(mat[j+3]-mat[j]);
          v[i+3+j]=main+(255-main)*shine;
        }
      }
      parts.push(obj);
    }
    for(const child of obj.children)project(child,M,state,parts,box);
  }
  // Triangle scan-conversion. Interpolate depth and colour over each covered run.
  function raster(part){
    const v=part.screen,f=part.faces;
    for(let i=0;i<v.length;i+=6){v[i]=v[i]*scale-ox;v[i+1]=v[i+1]*scale-oy}
    for(let k=0;k<f.length;k+=3){
      let i=f[k]*6,j=f[k+1]*6,l=f[k+2]*6,tmp;
      if(v[i+1]>v[j+1]){tmp=i;i=j;j=tmp}
      if(v[j+1]>v[l+1]){tmp=j;j=l;l=tmp}
      if(v[i+1]>v[j+1]){tmp=i;i=j;j=tmp}
      const x=v[i],y=v[i+1],xa=v[j]-x,ya=v[j+1]-y,xb=v[l]-x,yb=v[l+1]-y;
      const y0=ceil(y),y2=ceil(v[l+1]);
      if(y0>=y2)continue;
      const D=xa*yb-ya*xb;
      if(abs(D)<1e-7)continue;
      const beta=xb/yb,s1=ya===0?0:xa/ya,s2=yb===ya?0:(xb-xa)/(yb-ya);
      const h=yb/D,u=-ya/D,g=-xb/D,m=xa/D;
      const z=v[i+2],z1=v[j+2]-z,z2=v[l+2]-z;
      const dx=h*z1+u*z2,dy=g*z1+m*z2;
      const r=v[i+3],G=v[i+4],b=v[i+5],r1=v[j+3]-r,r2=v[l+3]-r;
      const g1=v[j+4]-G,g2=v[l+4]-G,b1=v[j+5]-b,b2=v[l+5]-b;
      for(let yy=y0;yy<y2;yy++){
        const dist=yy-y;
        const L=x+beta*dist,R=dist<ya?x+s1*dist:v[j]+s2*(dist-ya);
        const first=ceil(min(L,R)),last=ceil(max(L,R));
        let zz=z+dy*dist+dx*(first-x),a=h*(first-x)+g*dist,d=u*(first-x)+m*dist;
        let off=yy*width+first;
        for(let xx=first;xx<last;xx++,zz+=dx,off++,a+=h,d+=u){
          if(zz<=depth[off])continue;
          depth[off]=zz;
          pixels[off]=0xff000000|((r+a*r1+d*r2+.5)|0)|(((G+a*g1+d*g2+.5)|0)<<8)|(((b+a*b1+d*b2+.5)|0)<<16);
        }
      }
    }
  }
  // Near fleece, forehead and ears hide an accessory when the attachment
  // rotates away. Small indents create a seated contact rather than a flat decal.
  function occlude([x,y,z,r],sy=1){
    const R=r*scale,U=x*scale-ox,V=y*scale-oy;
    if(U+R<0||U-R>=cols||V+R*sy<0||V-R*sy>=rows)return;
    const end=min(rows-1,floor(V+R*sy));
    for(let j=max(0,ceil(V-R*sy));j<=end;j++){
      const span=R*R-((j-V)/sy)**2;if(span<0)continue;
      const w=sqrt(span),right=min(cols-1,floor(U+w));
      let i=max(0,ceil(U-w)),addr=j*width+i;
      for(;i<=right;i++,addr++){
        const Z=z+sqrt(max(0,span-(i-U)*(i-U)))/scale;
        if(Z>depth[addr])depth[addr]=Z;
      }
    }
  }
  // The cheeks are superellipsoids and the silhouette is a smoothed envelope.
  // Block the complete projected contours for parts behind their centres.
  function mask(points,z){
    const edges=[];
    let top=rows,bot=-1,a=points[points.length-1];
    for(const b of points){
      const y1=scale*a[1]-oy,y2=scale*b[1]-oy;
      if(y1!==y2&&max(y1,y2)>0&&min(y1,y2)<rows){
        const low=ceil(min(y1,y2)),high=ceil(max(y1,y2));
        if(high>low){
          const slope=(b[0]-a[0])/(b[1]-a[1]);
          edges.push([low,high,slope,scale*a[0]-ox-y1*slope]);
          top=min(top,low);bot=max(bot,high);
        }
      }
      a=b;
    }
    for(let y=max(0,top);y<min(rows,bot);y++){
      let L=cols,R=-1;
      for(const e of edges)if(y>=e[0]&&y<e[1]){
        const x=e[2]*y+e[3];L=min(L,x);R=max(R,x);
      }
      const right=min(cols,ceil(R)),p=y*width;
      for(let x=max(0,ceil(L));x<right;x++)if(depth[p+x]<z)depth[p+x]=z;
    }
  }
  function cover(s,axes,hood){
    mask(s.outline,0);
    mask(s.facePoints,s.faceCenter[2]+2.49);
    if(hood){
      // The continuous padded shell covers stray surface tufts, including
      // when the body and the head point in different directions in a roll.
      occlude([0,0,0,29.28]);
      return;
    }
    occlude([0,0,0,30.5]);
    for(const p of s.cloud)occlude(p);
    for(const [x,h,z,r] of [[0,8.42,22.85,14.2],[9.48,10.47,18.45,11.55],[-9.48,10.47,18.45,11.55]]){
      occlude([...point(axes,[x,h,z]),r]);
    }
    for(const e of s.locks)if(e.p[2]>0)occlude([...e.p,e.r-.25]);
    occlude([...s.faceCenter,10.45],1.12);
    for(const e of s.ears){
      occlude([...e.base,3.1]);occlude([...e.bend,3.44]);occlude([...e.tip,2.38]);
    }
  }
  function draw(c,mesh,axes,state,s=null,shadow=true,hood=false){
    const parts=[],box=[Infinity,Infinity,-Infinity,-Infinity];
    project(mesh,axes,state,parts,box);
    const M=c.getTransform(),unit=hypot(M.a,M.b);
    const span=max(box[2]-box[0],box[3]-box[1]);
    if(span<.001)return;
    // Keep a bounded screen-space buffer while orbiting. Static views and
    // image exports keep the full supersampling and original topology.
    scale=state.live?min((state.live===2?380:575)/span,max(2.7,unit*(unit<2?2.6:1.33)))
      :min(1950/span,max(3.3,unit*(unit<3?3.4:unit<9?2.15:1.5)));
    ox=floor(box[0]*scale)-2.5;oy=floor(box[1]*scale)-2.5;
    const w=ceil(box[2]*scale-ox)+4,h=ceil(box[3]*scale-oy)+4;
    allocate(w,h);
    if(s)cover(s,axes,hood);
    for(const mesh of parts)raster(mesh);
    // Downsampling taps outside the source rectangle in some browsers.
    // Clear an apron so no previous pose bleeds across a shrinking frame.
    const pad=ceil(5*scale/unit)+3;
    ctx.clearRect(w,0,pad,h+pad);ctx.clearRect(0,h,w,pad);
    ctx.putImageData(img,0,0,0,0,w,h);
    const X=(ox-.5)/scale,Y=(oy-.5)/scale;
    c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    if(s&&shadow&&Math.abs(s.joints.axes[1][2])<.85){
      const p=new Path2D();for(const [x,y] of s.outline)p.lineTo(x,y);p.closePath();
      c.save();c.clip(p);c.globalAlpha*=.115;
      c.drawImage(tile,0,0,w,h,X+.28,Y+1.08,w/scale,h/scale);c.restore();
    }
    c.drawImage(tile,0,0,w,h,X,Y,w/scale,h/scale);c.restore();
    return box;
  }
  function bounds(mesh,axes,state){
    const box=[Infinity,Infinity,-Infinity,-Infinity];
    project(mesh,axes,state,[],box);return box;
  }
  return {draw,bounds};
})();

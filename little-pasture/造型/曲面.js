// 模型和小羊共用右手坐标。+Y 朝上，+Z 朝鼻尖。所有部件以各自的连接点为原点。
const SoftMesh=(()=>{
  const {sin,cos,PI,hypot,min,max,abs,round,floor,ceil,sqrt}=Math, tau=2*PI;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const norm=a=>mul(a,1/(hypot(...a)||1));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const zero=[0,0,0],xs=[1,0,0],ys=[0,1,0],zs=[0,0,1];
  const identity=[xs,ys,zs,zero];
  const dir=([a,b,c],[x,y,z])=>[a[0]*x+b[0]*y+c[0]*z,a[1]*x+b[1]*y+c[1]*z,a[2]*x+b[2]*y+c[2]*z];
  const point=(m,p)=>add(dir(m,p),m[3]);
  const join=(a,b)=>[dir(a,b[0]),dir(a,b[1]),dir(a,b[2]),point(a,b[3])];
  // Angles are in radians. Z is the tilt seen from the front.
  function basis(o=zero,[z=0,x=0,y=0]=zero,scale=1){
    const a=cos(z),b=sin(z),c=cos(x),d=sin(x),e=cos(y),f=sin(y);
    const s=typeof scale==='number'?[scale,scale,scale]:scale;
    return [mul([a*e-b*d*f,b*e+a*d*f,-c*f],s[0]),mul([-b*c,a*c,d],s[1]),
      mul([a*f+b*d*e,b*f-a*d*e,c*e],s[2]),o];
  }
  const clamp=x=>min(1,max(0,x));
  function spline(values,t){
    const u=clamp(t)*(values.length-1),i=min(values.length-2,floor(u)),f=u-i;
    const a=values[max(i-1,0)],b=values[i],c=values[i+1],d=values[min(i+2,values.length-1)];
    return b.map((v,k)=>v+.5*f*(c[k]-a[k]+f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*(v-c[k])+d[k]-a[k]))));
  }
  const channels=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
  function paint(color,shade,shine=0){
    const c=channels(color);
    return [...c,...(shade?channels(shade):c.map(x=>round(x*.81))),shine];
  }
  class Part {
    constructor(lod=0,frame=identity,move=null){
      this.lod=lod;this.frame=frame;this.move=move;
      this.children=[];this.coords=[];this.colors=[];this.faces=[];
    }
    part(o=zero,angles=zero,move=null,scale=1){
      const p=new Part(this.lod,basis(o,angles,scale),move);
      this.children.push(p);return p;
    }
    // Sample once. Analytic or smoothed vertex normals keep the cel shading
    // continuous along the seam of a closed surface.
    patch(color,w,h,fn,wrap=false,normal=null){
      const verts=this.coords,links=this.faces,start=verts.length/6;
      const W=max(4,round(w*[1,.74,.47][this.lod])),H=max(1,round(h*[1,.74,.5][this.lod]));
      const n=wrap?W:W+1,samples=[];
      for(let y=0;y<=H;y++)for(let x=0;x<n;x++)samples.push(fn(x/W,y/H));
      for(let y=0;y<=H;y++)for(let x=0;x<n;x++){
        const k=y*n+x,p=samples[k];
        let N;
        if(normal)N=normal(x/W,y/H,p);
        else {
          const i=y===0?1:y===H?H-1:y;
          const u=j=>sub(samples[j*n+(wrap?(x+1)%n:min(W,x+1))],samples[j*n+(wrap?(x+n-1)%n:max(x-1,0))]);
          let du=u(y);if(hypot(...du)<1e-6)du=u(i);
          N=cross(du,sub(samples[min(y+1,H)*n+x],samples[max(y-1,0)*n+x]));
        }
        verts.push(...p,...norm(N));
        this.colors.push(typeof color==='function'?color(x/W,y/H,p):color);
        if(y<H&&x<W){
          const a=start+k,b=start+y*n+(x+1)%n;
          links.push(a,b,a+n,b,b+n,a+n);
        }
      }
    }
    ball(c,o,r,ang=zero,n=0){
      const R=typeof r==='number'?[r,r,r]:r;
      n=n||max(12,min(36,ceil(9*sqrt(max(...R)))));
      const mat=basis(o,ang),xyz=(u,v)=>[sin(tau*u)*sin(PI*v),-cos(PI*v),cos(tau*u)*sin(PI*v)];
      this.patch(c,n,ceil(n*.56),(u,v)=>point(mat,xyz(u,v).map((x,i)=>x*R[i])),true,
        (u,v)=>dir(mat,xyz(u,v).map((x,i)=>x/R[i])));
    }
    lathe(c,profile,o=zero,stretch=1,n=40){
      this.patch(c,n,max(7,(profile.length-1)*4),(a,t)=>{
        const [r,h]=spline(profile,t);
        return add(o,[r*sin(a*tau),h,r*stretch*cos(a*tau)]);
      },true);
    }
    ring(c,o,rx,rz,r,n=44){
      this.patch(c,n,10,(u,v)=>{
        const a=tau*u,b=tau*v;
        return add(o,[(rx+r*cos(b))*sin(a),r*sin(b),(rz+r*cos(b))*cos(a)]);
      },true);
    }
    // Rotation-minimising cross sections for stems, handles, cords and tassels.
    tube(c,path,r=1,caps=true,n=10,steps=0){
      const at=t=>spline(path,t);
      const radius=(t,p)=>typeof r==='function'?r(t):p[3]??r;
      const t0=norm(sub(at(.01),at(0)));
      let guide=abs(t0[2])>.82?xs:zs,last=-1,p,X,Y;
      this.patch(c,n,steps||max(5,(path.length-1)*5),(u,t)=>{
        if(t!==last){
          p=at(t);const T=norm(sub(at(t+.002),at(t-.002)));
          X=norm(cross(T,guide));Y=norm(cross(X,T));guide=Y;last=t;
        }
        const a=u*tau;
        return add(p,mul(add(mul(X,sin(a)),mul(Y,cos(a))),radius(t,p)));
      },true);
      if(caps)for(const t of [0,1]){const p=at(t),R=radius(t,p);if(R>.04)this.ball(c,p.slice(0,3),R,zero,max(9,n))}
    }
    seal(){
      this.coords=new Float32Array(this.coords);this.faces=new Uint32Array(this.faces);
      this.screen=new Float32Array(this.coords.length);
      for(const c of this.children)c.seal();
      return this;
    }
  }
  return {Part,basis,dir,join,point,paint,identity,zero,clamp,spline,add,sub,mul,norm,cross,tau};
})();

/* Black-faced lamb: a true spherical volume, 3D joints and projected ink.
 * Model units: positive Y is up; nose points along positive Z. Output Y is down.
 * The pose clock comes from the v2.3.1 kitten, dimensions and landmarks are lamb-specific. */
const Sheep=(()=>{
  const {sin,cos,hypot,abs,sqrt,min,max,PI,atan2,pow}=Math,tau=2*PI;
  const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(x,y,t)=>x+(y-x)*t;
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const ink='#373634',milk='#ffffff',cool='#e2e9e2';
  const profile={ear:1};
  const rect=(pts)=>{const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]);return [min(...x),min(...y),max(...x),max(...y)]};
  const mid=(a,b)=>a.map((x,i)=>(x+b[i])*.5);
  // Closed, tangent-continuous paths. There is no per-pixel choice of material.
  function smooth(points){
    const p=new Path2D(),N=points.length;if(!N)return p;
    const v=mid(points[N-1],points[0]);p.moveTo(v[0],v[1]);
    for(let j=0;j<N;j++){
      const a=points[j],b=mid(a,points[(j+1)%N]);
      p.quadraticCurveTo(a[0],a[1],b[0],b[1]);
    }
    p.closePath();return p;
  }
  function circle(x,y,r){
    const p=new Path2D();p.arc(x,y,r,0,tau);return p;
  }
  function curve(map,segments,density=14){
    let [X,Y]=segments[0],points=[];
    for(let j=1;j<segments.length;j++){
      const [a,b,c,d,x,y]=segments[j];
      for(let k=0;k<density;k++){
        const u=k/density,v=1-u,m=v*v*v,n=3*u*v*v,h=3*u*u*v,r=u*u*u;
        points.push(map(m*X+n*a+h*c+r*x,m*Y+n*b+h*d+r*y));
      }
      X=x;Y=y;
    }
    return points;
  }
  const fleece=[];
  // Even, staggered latitude rings in local space. No longitudinal extension.
  for(const [lat,count,offset] of [[-90,1,0],[-59,6,.24],[-30,9,-.18],[0,11,.122],[29,10,-.09],[58,6,.35],[90,1,0]]){
    for(let i=0;i<count;i++){
      const a=tau*i/count+offset,b=lat*PI/180;
      const d=23.61+.28*sin(i*5.15+lat),r=10.49+.48*cos(2.1*i+lat);
      fleece.push([d*cos(b)*sin(a),d*sin(b),d*cos(b)*cos(a),r]);
    }
  }
  // A smooth radial envelope of the projected 3D wool tufts.
  const samples=Array.from({length:216},(_,i)=>[cos(i*tau/216),sin(i*tau/216)]);
  function envelope(cloud){
    const edge=cloud.filter(([x,y,z,r])=>x*x+y*y>(29.04-r)**2);
    return samples.map(([x,y])=>{
      let radius=30.55;
      for(const p of edge){
        const h=p[0]*y-p[1]*x, dis=p[3]*p[3]-h*h;if(dis<=0)continue;
        const r=x*p[0]+y*p[1]+sqrt(dis);
        const k=max(0,1.43-abs(radius-r));
        radius=max(radius,r)+k*k/5.72;
      }
      return [x*radius,y*radius];
    });
  }
  // The brow grows from the same volume as the fleece. The small tufts
  // draw only the fringe at the face. A much wider arc joins crown to nape.
  function crown(body,cap){
    const radii=body.map(([bx,by],i)=>{
      const [u,v]=samples[i];
      let r=hypot(bx,by);
      for(const [x,y,z,R] of cap){
        const e=x*v-y*u,d=R*R-e*e;
        if(d<0)continue;
        const t=x*u+y*v+sqrt(d),k=max(0,4.2-abs(t-r));
        r=max(r,t)+k*k/16.8;
      }
      return r;
    });
    return samples.map(([x,y],i)=>{
      let r=0;
      for(let j=-4;j<=4;j++)r+=radii[(i+j+radii.length)%radii.length]*(5-abs(j))/25;
      const base=hypot(body[i][0],body[i][1]);
      const v=mix(base,r,.20+.80*ease((radii[i]-base)/1.10));
      return [x*v,y*v];
    });
  }
  function rig(m,yaw,fit=profile){
    const t=m.time,f=m.phase,q=m.reduced?.1:1,nap=m.lie,gait=m.pace*(1-nap),dash=clamp((m.pace-.84)/.32);
    const roll=m.tuck||0,angle=m.roll||0,sg=sin(angle),cg=cos(angle);
    const hit=max(m.swatL,m.swatR),jump=m.name==='both'?hit:0,breath=sin(t*2.7)*q;
    const bob=(.73*(1-cos(2*f))+.16+max(0,sin(f+.44))*dash*2.8)*gait*q;
    const bleat=m.bleat??m.meow??0;
    const lift=bob+.82*bleat*q+.43*breath+6.8*jump-4.38*nap-4.4*roll;
    const pitch=sin(.2055+(fit.pitch??0)),D=sqrt(1-pitch*pitch),baseYaw=yaw+m.turn*.026;
    const yawH=baseYaw-.295*sin(baseYaw)+.035*sin(2*baseYaw)+m.head*.52+.035*m.gx;
    const tilt=(sin(t*1.57)*.029+gait*sin(f-.6)*.042+.135*m.purr-.053*hit)*q-.192*nap-.078*sin(2*yaw);
    const bow=(-.092*bleat*q+m.stretch*.15+nap*.28+.063*hit-.039*jump+.05*m.gy);
    function project(x,h,z,a=baseYaw){
      const v=h*cg-z*sg,w=h*sg+z*cg;
      const xx=x*cos(a)+w*sin(a),dd=w*cos(a)-x*sin(a);
      return [xx,-v*D+pitch*dd,dd*D+pitch*v];
    }
    function head(x,h,z){
      const u=x*cos(tilt)-h*sin(tilt),v=x*sin(tilt)+h*cos(tilt);
      return project(u,v*cos(bow)-z*sin(bow),v*sin(bow)+z*cos(bow),yawH);
    }
    const cloud=fleece.map(([x,h,z,r],i)=>[...project(x,h,z),r+.092*sin(2.7*t+.57*i)*q]);
    const body=envelope(cloud);
        // Local axes after posture, roll, head lead and camera pitch.
    // All facial dimensions are local. Depth is positive towards the viewer.
    const X=head(1,0,0),Y=head(0,-1,0),Z=head(0,0,1);
    const local=(x,y,z)=>[X[0]*x+Y[0]*y+Z[0]*z,X[1]*x+Y[1]*y+Z[1]*z,X[2]*x+Y[2]*y+Z[2]*z];
    const cap=[[...local(0,-8.42,22.85),14.49],...[1,-1].map(k=>[...local(k*9.48,-10.47,18.45),11.77])];
    // During an oblique roll the near temple opens out, exposing the wool
    // over the ear. At rest the brow flows into one continuous crown.
    const reveal=roll*ease((abs(sin(yawH))-.36)/.48)*ease(-sg/.355)*ease((cg+.61)/.50);
    const outline=crown(body,cap).map(([x,y],i)=>[mix(x,body[i][0],reveal),mix(y,body[i][1],reveal)]);
    const dot2=(v,n)=>v[0]*n[0]+v[1]*n[1];
    const dirs=Array.from({length:96},(_,i)=>[cos(i*tau/96),sin(i*tau/96)]);
    const signedPow=(x,e)=>Math.sign(x)*abs(x)**e;
    // A plump, forward-projecting superellipsoid. A slight shear offsets
    // the lower jaw. Its silhouette is the analytic support in the image plane.
    const rx=12.44,ry=12.32,rz=9.17,P=2.61,cy=1.51,cz=28.83;
    const A=1/(P-1),skew=.115;
    const faceLocal=(u,v,w)=>local(u,v+cy,w+cz+skew*v);
    const faceAt=(u,v)=>faceLocal(u,v,rz*max(0,1-abs(u/rx)**P-abs(v/ry)**P)**(1/P));
    function nzAt(u,v){
      const i=u/rx,j=v/ry,w=max(0,1-abs(i)**P-abs(j)**P)**(1/P);
      const dz=w**(P-1)/rz,dx=signedPow(i,P-1)/rx,dy=signedPow(j,P-1)/ry-skew*dz;
      return (X[2]*dx+Y[2]*dy+Z[2]*dz)/max(.0001,hypot(dx,dy,dz));
    }
    const faceCenter=faceLocal(0,0,0);
    const facePoints=dirs.map(n=>{
      const a=dot2(X,n)*rx,b=(dot2(Y,n)+skew*dot2(Z,n))*ry,d=dot2(Z,n)*rz;
      const L=(abs(a)**(1+A)+abs(b)**(1+A)+abs(d)**(1+A))**(-1/P);
      return faceLocal(rx*signedPow(a,A)*L,ry*signedPow(b,A)*L,rz*signedPow(d,A)*L);
    });
    // Eyelids and lips live on the visible surface. No billboarded eye sprites.
    const eyes=[];
    const du=-2.11*sin(yawH)*ease((abs(sin(yawH))-.45)/.42),dv=1.34*ease((Y[2]-.15)/.58);
    for(const sign of [-1,1]){
      const u=sign*5.0+.22*sin(yawH)+du,v=.37+.36*m.gy+dv;
      const p=faceAt(u,v),up=faceAt(u,v-1);
      eyes.push({u,v,p,sign,nz:nzAt(u,v),th:atan2(up[0]-p[0],p[1]-up[1])});
    }
    const lipX=du*.82,lipY=2.76+dv+.22*m.gy,nose=faceAt(lipX,lipY),noseNZ=nzAt(lipX,lipY);
    // Fleece around the skull sits at different depths from the nose and ears.
    const locks=[],cheeks=[],ears=[];
    for(const [x,y,z,r] of [[-14.73,-15.15,27.58,5.95],[-8.01,-12.81,30.8,5.62],[-.15,-12.37,32.3,6.0],[7.84,-12.96,30.52,5.88],[14.57,-15.13,27.54,6.11]]){
      const p=local(x,y,z);
      locks.push({p,r,x,crest:[p[0]*(.66+.34*reveal),p[1]*(.66+.34*reveal)]});
    }
    for(const sign of [-1,1]){
      for(const [x,y,z,r] of [[17.82,-5.19,26.71,6.25],[17.86,.24,26.35,6.11],[18.31,6.03,25.69,6.62]]){
        cheeks.push({p:local(sign*x,y,z),r,sign});
      }
      // The ear is swept from root to tip with nonzero depth at every section.
      // Along the bend it rotates backwards, folds inward and follows the gait.
      const spring=q*(1.36*bleat+.63*sin(t*3.74+sign)+1.27*gait*sin(f-.5*sign)+1.86*hit+1.51*m.purr)-1.93*nap;
      const length=(fit.ear??1)*(1-.46*roll);
      const lobes=[];
      for(let i=0;i<=14;i++){
        const a=i/14,b=sin(a*PI),root=mix(.68+.32*ease(a/.44),1,reveal),r=(.58+.42*(1-a)+.179*b)*root;
        const x=sign*(13.81+.81*reveal+(12.09*a-.48*b-reveal*(.81*a+.14*b))*length);
        const y=-10.72+7.66*a+1.26*b+reveal*(-.95+.89*a+.15*b)-spring*a-.94*sign*sin(yawH)*a+.95*roll*a*cg;
        const z=mix(26.54-4.09*a+.58*b-roll*(1.83+1.46*a)+.70*roll*sg*a,
          28.31-5.47*a+.94*b-2.35*roll*a+.94*roll*sg*a,reveal)+1.16*a*cos(f)*gait;
        const p=local(x,y,z),h=1.01-1.03*a,ca=cos(h),sa=sin(h);
        const w=3.52*r,d=3.47*r;
        const V=local(-sign*sa*w,ca*w,0),U=local(sign*ca*2.81*root,sa*2.81*root,0),T=local(0,0,d);
        const aa=U[0]*U[0]+V[0]*V[0]+T[0]*T[0],bb=U[1]*U[1]+V[1]*V[1]+T[1]*T[1];
        const ab=U[0]*U[1]+V[0]*V[1]+T[0]*T[1],det=aa*bb-ab*ab;
        lobes.push({p,xx:bb/det,yy:aa/det,xy:-ab/det});
      }
      const base=lobes[0].p,bend=lobes[7].p,tip=lobes[14].p;
      // Project the swept ellipsoids, then solve each radial intersection.
      // This retains the concavity on the upper edge as the ear turns over.
      const path=dirs.map(([u,v])=>{
        let extent=0;
        for(const l of lobes){
          const x=l.p[0]-bend[0],y=l.p[1]-bend[1];
          const H=l.xx*u+l.xy*v,K=l.xy*u+l.yy*v;
          const aa=H*u+K*v,bb=x*H+y*K,cc=l.xx*x*x+2*l.xy*x*y+l.yy*y*y-1;
          const D=bb*bb-aa*cc;if(D<0)continue;
          const d=(bb+sqrt(D))/aa;
          const k=max(0,.38-abs(extent-d));
          extent=max(extent,d)+k*k/1.52;
        }
        return [bend[0]+u*extent,bend[1]+v*extent];
      });

      ears.push({points:path,base,bend,tip,sign});
    }

    const tailYaw=baseYaw+.58*sin(baseYaw*2)+.052*sin(4.16*t)*q;
    const tail=project(0,11.99+q*1.06*sin(t*4.36+f),-31.58+3.78*roll,tailYaw);
    const pom=Array.from({length:90},(_,i)=>{
      const a=i*tau/90,r=6.84+.393*cos(7*a+t*.3)+.12*cos(a*3);
      return [tail[0]+cos(a)*r,tail[1]+sin(a)*r];
    });
        const feet=[];
    for(const sign of [-1,1]){
      for(const front of [true,false]){
        const on=front?(sign>0?m.swatL:m.swatR):0;
        const cycle=f/tau+(sign<0?.5:0)+(front?0:.29+.11*dash);
        const a=cycle-Math.floor(cycle),stance=.635-.18*dash;
        const sweep=a<stance?a/stance:1-(a-stance)/(1-stance);
        const travel=sin(PI*clamp((a-stance)/(1-stance)))**1.68;
        const x=sign*(11.81+4.86*on)*(1-.27*nap-.25*roll),z=(front?12.93:-14.13)*(1-.43*nap-.26*roll);
        const dz=(1-2*sweep)*(6.18+dash*2.42)*gait*(1-roll);
        const knee=project(x*.86,-17.75,z*.77);
        const ankle=project(x,-26+on*6.25+7.54*roll,z+dz*.42+on*4.5);
        const toe=project(x+on*sign*3.14,-36.29+travel*gait*6.18+nap*11.47+roll*15.06+on*11.65+jump*2.2,
          z+dz+on*9.6);
        const vx=toe[0]-ankle[0],vy=toe[1]-ankle[1],L=max(1,hypot(vx,vy));
        const A=atan2(-vx,vy),lean=clamp(A,-.53,.53)*(1-roll)+roll*A;
        const B=cos(lean),C=sin(lean),width=1+.038*gait;
        function at(u,v){return [toe[0]+u*width*B-v*C,toe[1]+u*width*C+v*B]}
        const l=clamp(9.23+.58*L,11.12,17.9);
        const points=curve(at,[
          [-4.4,-l],[-5.05,-l*.7,-5.71,-4.6,-4.93,-2.31],
          [-4.19,.05,-1.86,.05,.55,0],
          [4.86,-.12,5.54,-.94,5.28,-4.49],
          [5.03,-8.11,4.69,-l+.3,4.23,-l],
          [2.18,-l-1.6,-1.8,-l-1.6,-4.4,-l]
        ],10);
        feet.push({knee,ankle,toe,points,front,sign,on});
      }
    }
    feet.sort((a,b)=>a.toe[2]-b.toe[2]);
    const bounds=rect(outline.concat(pom,facePoints,...locks.map(({crest:p,r})=>[[p[0]-r,p[1]-r],[p[0]+r,p[1]+r]]),...feet.map(x=>x.points),...ears.map(x=>x.points)));
    const yShift=-lift;
    const joints={feet,ears,tail,head:faceAt(0,-10),face:faceAt(0,0),
       chest:project(0,0,12.2),back:project(0,0,-13.2),tufts:cloud,axes:[head(1,0,0),head(0,1,0),head(0,0,1)]};
    return {outline,reveal,cloud,eyes,facePoints,faceAt,faceCenter,nzAt,lipX,lipY,noseNZ,locks,cheeks,nose,pom,tail,feet,ears,joints,
        yaw,yShift,lift,roll,nap,bounds,bodyBounds:rect(body),woolBounds:rect(outline)};

  }
    // Hand-lettered 咩~ in strokes, including the two soft horns of 羊.
  // No font installation or OS fallback, also usable on a transparent export.
  function bleatLetters(c,font,age=0,reduced=false){
    c.save();
    const k=font/32,jig=reduced?0:sin(age*17);
    c.scale(k,k);
    c.rotate(-.062+.016*jig);
    c.lineCap='round';c.lineJoin='round';c.strokeStyle=ink;
    const brush=(width,plot)=>{c.lineWidth=width;c.beginPath();plot();c.stroke()};
    c.save();c.translate(-13.5,.2);
    brush(3.76,()=>{
      c.moveTo(-16.76,-4.58);c.quadraticCurveTo(-17.1,-6.58,-15.05,-6.73);
      c.lineTo(-11.97,-7.11);c.quadraticCurveTo(-9.37,-7.41,-9.52,-4.81);
      c.lineTo(-9.76,5.04);c.quadraticCurveTo(-9.8,7.19,-11.86,7.06);
      c.lineTo(-14.66,7.08);c.quadraticCurveTo(-16.63,7.19,-16.62,4.96);c.closePath();
    });
    brush(4.12,()=>{
      c.moveTo(-1.16,-14.92);c.quadraticCurveTo(-.15,-14.13,.63,-12.32);
      c.moveTo(10.14,-15.61);c.quadraticCurveTo(9.68,-14.1,7.95,-12.28);
    });
    brush(3.76,()=>{
      c.moveTo(-5.46,-7.36);c.quadraticCurveTo(3.9,-8.1,13.65,-7.36);
      c.moveTo(-3.84,-1.24);c.quadraticCurveTo(4.11,-1.98,12.09,-1.47);
      c.moveTo(-5.9,5.19);c.quadraticCurveTo(4.68,4.27,14.42,5.03);
    });
    brush(4.26,()=>{
      c.moveTo(4.35,-7.01);c.quadraticCurveTo(4.01,3.48,4.59,14.46);
    });
    c.restore();
    c.translate(0,1.3*jig);
    brush(4.08,()=>{
      c.moveTo(7.1,2.78);c.bezierCurveTo(9.44,-2.99,14.42,-3.12,18.11,.37);
      c.bezierCurveTo(22.88,4.81,27.75,3.51,30.75,-2.96);
    });
    c.restore();
  }

  // One vocal gesture drives breathing, the mouth and the speech balloon.
  // The audio player belongs to the host, so scrubbing or exporting a frame is silent.
  function speech(c,x,y,size,m,s,fit){
    const open=m.bleat??m.meow??0;
    if(open<=.001)return null;
    const tx=c.getTransform();
    const bounds=fit.viewport||[3,3,c.canvas.width/tx.a-3,c.canvas.height/tx.d-3];
    const [left,top,right,bottom]=bounds;
    const font=clamp(.074*size,14,86);
    const w=font*3.29,h=font*1.91,r=h*.49;
    const z=size/90,centre=y+s.yShift*z;
    let side=s.nose[0]<-1?-1:1;
    const reach=.364*size+.23*w+.145*max(0,100-size);
    if(side>0&&x+reach+w*.5>right&&x-left>right-x)side=-1;
    else if(side<0&&x-reach-w*.5<left&&right-x>x-left)side=1;
    const vertical=centre-.124*size-h<top&&bottom-centre>centre-top?1:-1;
    const u=clamp(x+side*reach,left+w*.51,right-w*.51);
    const v=clamp(centre+vertical*(.286*size+.36*h+.133*max(0,120-size)),top+h*.53,bottom-h*.53);
    const strength=ease(open*2.5);
    const pop=.82+.18*strength+(m.reduced?0:.034*sin(PI*strength));
    const path=new Path2D(),L=-w/2,R=w/2,T=-h/2,B=h/2;
    path.moveTo(L+r,T);path.lineTo(R-r,T);
    path.arcTo(R,T,R,T+r,r);path.lineTo(R,B-r);path.arcTo(R,B,R-r,B,r);
    path.lineTo(-.045*w,B);
    path.bezierCurveTo(-.105*w,B+.13*h,-.19*w,B+.23*h,-.305*w,B+.25*h);
    path.quadraticCurveTo(-.32*w,B+.25*h,-.30*w,B+.21*h);
    path.quadraticCurveTo(-.235*w,B+.13*h,-.227*w,B);
    path.lineTo(L+r,B);path.arcTo(L,B,L,B-r,r);
    path.lineTo(L,T+r);path.arcTo(L,T,L+r,T,r);path.closePath();
    c.save();c.globalAlpha*=strength;c.translate(u,v);c.scale(pop,pop);
    c.save();c.scale(side,-vertical);
    c.lineJoin='round';c.lineWidth=clamp(size*.0042,1,5.5);
    c.fillStyle=milk;c.strokeStyle='#b5c3c6';
    c.fill(path);c.stroke(path);c.restore();
    bleatLetters(c,font,m.time,m.reduced);
    c.restore();
    return {text:'咩~',x:u,y:v,width:w*pop,height:h*pop,side,vertical};
  }

    function draw(c,x,y,size,m,yaw=m.yaw,mode='ink',fit=profile,rim=false){
    const s=rig(m,yaw,fit),z=size/90,small=1-ease((size-38)/64);
    c.save();c.translate(x,y);c.scale(z,z);c.lineCap='round';c.lineJoin='round';
    const fill=(p,color)=>{c.fillStyle=color;c.fill(p)};
    const stroke=(p,col,w)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke(p)};
    if(rim){
      c.save();c.translate(0,35.1);c.scale(30.27,6.71);
      const shadow=c.createRadialGradient(0,0,.06,0,0,1);
      shadow.addColorStop(0,'rgba(28,29,36,.17)');shadow.addColorStop(1,'rgba(28,29,36,0)');
      fill(circle(0,0,1),shadow);c.restore();
    }
    c.translate(0,s.yShift);
    const outline=smooth(s.outline),tail=smooth(s.pom),feet=s.feet.map(f=>smooth(f.points)),ears=s.ears.map(e=>smooth(e.points));
    const mask=smooth(s.facePoints),locks=s.locks.map(({p,r})=>circle(...p.slice(0,2),r));
    const crests=s.reveal>0?s.locks.map(({crest:p,r})=>circle(p[0],p[1],r)):[];
    const wool=new Path2D(outline);
    for(const crest of crests)wool.addPath(crest);
    const outer=[tail,...feet,...ears,outline,mask,...crests];
    if(rim){
      for(const path of outer)stroke(path,milk,2*clamp(1.36/z,1.79,3.7));
    }
    if(mode==='silhouette'){
      for(const path of outer)fill(path,ink);
      c.restore();return s;
    }
    if(mode==='rig'){
      for(const [u,v,d,r] of s.cloud){
        if(d<-3)continue;
        const path=circle(u,v,r);fill(path,'rgba(251,209,110,.115)');stroke(path,'rgba(122,69,16,.3)',.23);
      }
      const guide=(pts,col)=>{
        const path=new Path2D();for(const a of pts)path.lineTo(...a.slice(0,2));
        stroke(path,col,.7);
        for(const a of pts)fill(circle(a[0],a[1],1.15),col);
      };
      const {joints:j}=s;
      stroke(outline,'#9b6232',.6);
      guide([j.tail,j.back,j.chest,j.head,j.face],'#8b6439');
      for(const a of j.feet)guide([a.front?j.chest:j.back,a.knee,a.ankle,a.toe],a.front?'#1e7667':'#bc664f');
      for(const a of j.ears)guide([j.head,a.base,a.bend,a.tip],'#57508c');
      stroke(smooth(s.facePoints),'#906127',.46);for(const a of s.eyes)fill(circle(a.p[0],a.p[1],1.35),'#613c1a');
      c.restore();return s;
    }
    const mint=rim?'#dce5e6':cool;
    const pom=()=>{
      c.save();c.clip(tail);fill(tail,mint);c.translate(-.36,-1.38);fill(tail,milk);c.restore();
      if(rim)stroke(tail,'#c5d2db',clamp(.86/z,.32,1.75));
    };
    pom();
    feet.forEach(p=>fill(p,ink));
    ears.forEach(p=>fill(p,ink));
    fill(mask,ink);crests.forEach(p=>fill(p,milk));
    // A single white fleece, with one cool reflected edge under the belly.
    fill(outline,mint);
    c.save();c.clip(outline);
    c.save();c.translate(-.47,-1.72);fill(outline,milk);c.restore();
    c.restore();
    if(s.tail[2]<0){
      c.save();c.clip(tail);stroke(outline,mint,1.03);c.restore();
    }
    if(rim)stroke(outline,'#c7d4dd',clamp(.84/z,.26,1.84));
    if(s.tail[2]>=0){
      stroke(tail,mint,1.31);pom();
    }
    // Only the visible part of a moving hoof crosses the wool contour.
    s.feet.forEach((f,i)=>{
      const h=ease((f.toe[2]+2)/18)*(1-ease(s.roll/.79));
      if(h<=0)return;
      const path=new Path2D();path.rect(-55,-55,110,110);
      const shrink=1-h*(.096+.31*f.on);
      path.addPath(smooth(s.outline.map(([x,y])=>[x*shrink,y*shrink])));
      c.save();c.clip(path,'evenodd');fill(feet[i],ink);c.restore();
    });
        // Contact shadows stay on the fleece. The exposed edge of an ear or
    // muzzle still has its own silhouette when it crosses the body contour.
    const nz=s.joints.axes[2][2];
    const front=(e)=>e.bend[2]>0&&e.bend[2]>s.faceCenter[2]+.65;
    const shade=(path,color,dx,dy)=>{
      c.save();c.clip(outline);c.translate(dx,dy);fill(path,color);c.restore();
    };
    const fillEar=(ear,i)=>{
      const p=ears[i];
      c.save();if(ear.bend[2]<10){
        const trim=new Path2D();trim.rect(-60,-60,120,120);
        const k=1-ease(ear.bend[2]/10);
        trim.addPath(smooth(s.outline.map(([x,y])=>[x*k,y*k])));
        c.clip(trim,'evenodd');
      }
      if(ear.bend[2]>0)shade(p,'#e2e9e3',.25,.83);
      fill(p,'#292827');
      c.save();c.clip(p);
      const grad=c.createLinearGradient(ear.base[0],ear.base[1],ear.tip[0],ear.tip[1]);
      grad.addColorStop(0,'#302f2d');grad.addColorStop(.64,'#3f3e3c');grad.addColorStop(1,ink);
      c.translate(-.27,-.72-.85*abs(s.joints.axes[1][2]));
      fill(p,grad);c.restore();
      const l=s.locks[i===0?0:4];
      c.clip(wool);c.clip(p);fill(circle(l.p[0],l.p[1],l.r+.27),milk);c.restore();
    };
    s.ears.forEach((e,i)=>{if(e.bend[2]>0&&!front(e))fillEar(e,i)});
    const tuft=(path,bright=mint,d=1.15)=>{
      fill(path,bright);c.save();c.clip(path);c.translate(-.31,-d);fill(path,milk);c.restore();
    };
    // Depth order when the forehead goes behind the muzzle in a somersault.
    for(let i=0;i<s.locks.length;i++){
      const l=s.locks[i];
      if(l.p[2]>0&&l.p[2]<s.faceCenter[2]-3.4){c.save();c.clip(wool);tuft(locks[i],milk);c.restore();}
    }
    if(nz>0){
      c.save();
      if(nz<.68){
        const cut=new Path2D();cut.rect(-68,-68,136,136);
        const q=1-ease(nz/.68);cut.addPath(smooth(s.outline.map(([x,y])=>[x*q,y*q])));
        c.clip(cut,'evenodd');
      }
      for(const {p,r} of s.cheeks){
        if(p[2]>0&&p[2]>s.faceCenter[2]-1.9){
          const omit=new Path2D();omit.rect(-66,-66,132,132);omit.addPath(circle(p[0],p[1],r));c.clip(omit,'evenodd');
        }
      }
      shade(mask,'#dfe7e1',.25,1.02);
      const [X,Y]=s.faceCenter;
      const [U,V]=s.nose;
      const light=c.createRadialGradient(X-1,Y-3,.4,X-.31,Y-1.7,14.1);
      light.addColorStop(0,'#3e3d3b');light.addColorStop(.55,ink);light.addColorStop(1,'#302f2e');
      fill(mask,'#2a2928');
      c.save();c.clip(mask);
      const depth=max(0,s.joints.axes[1][2]);
      c.translate(.23*(U-X)-.17,.18*(V-Y)-1.04-depth*2.36);
      fill(mask,light);
      c.restore();
      c.clip(mask);
      const blink=max(m.blink,m.purr*.98),thick=clamp(.67/z,.60,1.4);
      for(const a of s.eyes){
        const alpha=ease((a.nz-(a.sign*s.joints.axes[0][2]<-.25?.40:.12))/.153)*mix(ease((nz-.175)/.093),1,s.reveal);
        if(!alpha)continue;
        c.save();c.globalAlpha*=alpha;
        const rx=2.53+.44*small,ry=2.14+.54*small;
        const at=(u,v)=>s.faceAt(u+a.u+.24*m.gx,v+a.v+.11*m.gy);
        const path=new Path2D();
        if(m.dizzy>.36){
          for(let k=0;k<=46;k++){
            const a=k/46,A=a*13.6-m.time*5.34;
            path.lineTo(...at(cos(A)*a*rx,sin(A)*a*ry).slice(0,2));
          }
          stroke(path,milk,thick);
        }else if(blink>.77){
          path.moveTo(...at(-rx*.94,0).slice(0,2));
          path.quadraticCurveTo(...at(0,m.purr>.2?-2.02:2.38).slice(0,2),...at(rx*.94,0).slice(0,2));
          stroke(path,milk,thick);
        }else{
          for(let k=0;k<36;k++){
            const a=tau*k/36;
            path.lineTo(...at(rx*cos(a),ry*sin(a)*(1-blink)).slice(0,2));
          }
          path.closePath();stroke(path,milk,thick);
        }
        c.restore();
      }
      // A lamb's inverted triangular nose and short split upper lip. Keep
      // their junction fixed on the muzzle. Only the lower jaw moves.
      const call=m.bleat??m.meow??0;
      if(s.noseNZ>.36){
        c.save();c.globalAlpha*=ease((s.noseNZ-.36)/.19);
        // At pointer sizes give the nose and lips enough coverage for a
        // single antialiased pixel without touching either eye ring.
        const mini=1-ease((size-36)/135),K=1+.71*mini;
        const offset=mini*(1.02+.38*mini);
        const at=(u,v)=>s.faceAt(s.lipX+u*K,s.lipY+v*K+offset).slice(0,2);
        const weight=clamp(.52/z,.32,1.18);
        const lip='#f9ede6',split=.75,corner=1.48;
        const open=call*(1+.075*sin(34*m.time));
        if(open>.02){
          const jaw=new Path2D(),d=1.36+1.04*open;
          jaw.moveTo(...at(-1.00,1.45));
          jaw.quadraticCurveTo(...at(-.28,1.22),...at(0,split));
          jaw.quadraticCurveTo(...at(.39,1.36),...at(1.00,1.46));
          jaw.bezierCurveTo(...at(.71,d),...at(.34,d+.035),...at(0,d+.035));
          jaw.bezierCurveTo(...at(-.52,d),...at(-.76,d-.05),...at(-1.00,1.45));
          jaw.closePath();
          c.save();c.globalAlpha*=ease(open*2.5);
          fill(jaw,'#231e1c');
          if(size>=110){
            c.save();c.clip(jaw);
            const tint=new Path2D();
            tint.moveTo(...at(-.84,d-.10));tint.quadraticCurveTo(...at(0,d-.74*open),...at(.84,d-.11));
            tint.lineTo(...at(.61,d+.1));tint.lineTo(...at(-.6,d+.1));tint.closePath();
            fill(tint,'#d99a92');c.restore();
          }
          stroke(jaw,lip,weight*.87);c.restore();
        }
        const lips=new Path2D();
        lips.moveTo(...at(0,-.08));
        lips.quadraticCurveTo(...at(-.02,.27),...at(0,split));
        lips.bezierCurveTo(...at(-.18,1.16),...at(-.75,corner-.01),...at(-1.34,corner));
        lips.moveTo(...at(0,split));
        lips.bezierCurveTo(...at(.20,1.14),...at(.72,corner+.01),...at(1.32,corner+.035));
        stroke(lips,lip,weight);
        const nose=new Path2D();
        nose.moveTo(...at(-.89,-.76));
        nose.bezierCurveTo(...at(-.69,-.99),...at(.61,-.98),...at(.86,-.78));
        nose.bezierCurveTo(...at(1.07,-.59),...at(.42,.005),...at(.12,.12));
        nose.quadraticCurveTo(...at(.02,.17),...at(-.12,.12));
        nose.bezierCurveTo(...at(-.55,-.10),...at(-1.04,-.54),...at(-.89,-.76));
        nose.closePath();fill(nose,'#efb4a8');
        if(size<96)stroke(nose,'#efb4a8',clamp(.27/z,.14,.65));
        c.restore();
      }
      c.restore();
    }
    s.ears.forEach((e,i)=>{if(front(e))fillEar(e,i)});
    const fringe=new Path2D();
    for(let i=0;i<s.locks.length;i++){
      const l=s.locks[i];
      if(l.p[2]>0&&l.p[2]>=s.faceCenter[2]-3.4)fringe.addPath(locks[i]);
    }
    c.save();c.clip(mask);c.translate(.24,1.13);fill(fringe,mint);c.restore();
    if(s.joints.axes[1][2]>.34&&nz>0){
      c.save();c.clip(mask);c.clip(outline);
      const H=s.joints.axes[1],d=9*ease((H[2]-.34)/.46);
      c.translate(-s.joints.axes[2][0]*d,-s.joints.axes[2][1]*d);fill(fringe,milk);c.restore();
    }
    c.save();c.clip(wool);fill(fringe,milk);c.restore();

    c.restore();s.bubble=speech(c,x,y,size,m,s,fit);return s;
  }

  return {draw,rig,profile};
})();

// Studio paint lives on the skin, not in a screen-space decal. Sample the
// local head, trunk and swept limbs even when the kitten turns or rolls.
import {region} from './rig.js';
import {clamp} from './motion.js';

const resolution=128;
const slots=['head','body','armL','armR','tail'];
const cache=new Map();
const tau=Math.PI*2;

// The editor exports PNG canvases. Never resolve a path, SVG, or remote URL
// supplied by an imported cat. A damaged layer must not hide the pet.
export function localPng(src){
  if(typeof src!=='string'||src.length>2100000||!src.startsWith('data:image/png;base64,iVBORw0KGgo'))return false;
  try{
    const bytes=atob(src.slice(22,54));
    const size=i=>bytes.charCodeAt(i)*16777216+bytes.charCodeAt(i+1)*65536+bytes.charCodeAt(i+2)*256+bytes.charCodeAt(i+3);
    return bytes.slice(12,16)==='IHDR'&&size(16)>0&&size(16)<=1024&&size(20)>0&&size(20)<=1024;
  }catch{return false}
}

export function studioPaint(sources){
  if(!sources||typeof Image==='undefined')return null;
  let result=null;
  for(const slot of slots){
    const src=sources[slot];
    if(!localPng(src))continue;
    let layer=cache.get(slot);
    if(layer?.src!==src){
      const image=new Image();
      layer={src,pixels:null};
      cache.set(slot,layer);
      // A late decode writes only into its original layer, never the
      // currently active kitten if the user changes profiles meanwhile.
      const target=layer;
      image.onload=()=>{
        const cv=document.createElement('canvas');
        cv.width=cv.height=resolution;
        const c=cv.getContext('2d',{willReadFrequently:true});
        if(!c)return;
        c.imageSmoothingQuality='high';
        c.drawImage(image,0,0,resolution,resolution);
        target.pixels=c.getImageData(0,0,resolution,resolution).data;
      };
      image.src=src;
    }
    result??={};result[slot]=layer;
  }
  return result;
}

// Interpolate across the longitude seam in premultiplied colour. Transparent
// brush edges retain their own colour even at a 32 px cursor size.
export function coatSample(out,layer,u,v){
  const data=layer?.pixels;
  if(!data)return;
  const x=(u-Math.floor(u))*resolution-.5,y=clamp(v*resolution-.5,0,resolution-1);
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
  const left=(i+resolution)%resolution,right=(i+1)%resolution;
  const top=j*resolution,bottom=Math.min(j+1,resolution-1)*resolution;
  const v0=(top+left)*4,v1=(top+right)*4,v2=(bottom+left)*4,v3=(bottom+right)*4;
  const k0=(1-a)*(1-b)*data[v0+3]/255,k1=a*(1-b)*data[v1+3]/255;
  const k2=(1-a)*b*data[v2+3]/255,k3=a*b*data[v3+3]/255;
  const remain=1-k0-k1-k2-k3;
  if(remain===1)return;
  for(let c=0;c<3;c++)out[c]=out[c]*remain+k0*data[v0+c]+k1*data[v1+c]+k2*data[v2+c]+k3*data[v3+c];
}

function tubeBasis(line,axis){
  const {a,b}=line;
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const len=Math.max(.001,Math.hypot(dx,dy,dz));
  const x=dx/len,y=dy/len,z=dz/len;
  const t=x*axis[0]+y*axis[1]+z*axis[2];
  let u=axis[0]-t*x,v=axis[1]-t*y,w=axis[2]-t*z;
  const radius=Math.max(.001,Math.hypot(u,v,w));
  u/=radius;v/=radius;w/=radius;
  // Screen Y points down, so cross products have the opposite sign.
  const q=v*z-w*y,r=w*x-u*z,s=u*y-v*x;
  return (px,py,pz)=>{
    const X=px-a[0],Y=py-a[1],Z=pz-a[2];
    return Math.atan2(X*q+Y*r+Z*s,X*u+Y*v+Z*w)/tau;
  };
}

export function posePaint(s,art){
  if(!art)return null;
  const arm=[],tail=[];
  for(const line of s.lines){
    if(line.part===region.TAIL && art.tail){
      tail[Math.round(line.flag*14)-1]=tubeBasis(line,s.joints.forwardVector);
    }else if((line.part===region.ARM||line.part===region.PAD)&&(art.armL||art.armR)){
      arm[(line.flag<0?0:2)+(line.part===region.PAD?1:0)]=tubeBasis(line,s.joints.sideVector);
    }
  }
  return (out,part,flag,t,x,y,z,u,v,f,side,dorsal,length)=>{
    // The ear roots meet the forehead inside the head sphere. Let the
    // original head painting pass underneath up to the top of the skull.
    if(part===region.FACE||(part===region.EAR&&u*u+v*v+f*f<1.043)){
      if(art.head)coatSample(out,art.head,Math.atan2(f,-u)/tau,Math.acos(clamp(v,-1,1))/Math.PI);
    }else if(part===region.TAIL){
      const basis=tail[clamp(Math.floor(flag*14),0,13)];
      if(basis)coatSample(out,art.tail,basis(x,y,z),1-flag);
    }else if(part===region.ARM||part===region.PAD){
      const half=part===region.PAD?1:0,basis=arm[(flag<0?0:2)+half];
      if(basis)coatSample(out,flag<0?art.armL:art.armR,basis(x,y,z),1-(half+t)*.5);
    }else if(part>=region.FLANK&&part!==region.EAR&&art.body){
      // Shoulder and haunch anchor the top and bottom thirds of the body.
      coatSample(out,art.body,Math.atan2(-dorsal,-side)/tau,.71-.413*length);
    }
  };
}

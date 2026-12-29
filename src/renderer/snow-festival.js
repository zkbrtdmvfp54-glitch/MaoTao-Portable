// SnowTale, SnowScene+Festive.swift. Ported to the visible ledges and
// depth bins of the existing desktop overlay. See SnowTale-LICENSE.txt.
import {drawGift,drawPlow,drawPrize,drawSleigh} from './snowtale-art.js';

export const plowIds=['yellow','red','ginger','ice'];
export const defaultCrew=[0,1,1,0,0,0];
export function snowOptions(prefs){
  return {
    buddies: prefs.snowBuddies??defaultCrew,
    plow: prefs.snowPlow??'yellow',
    sleigh: prefs.snowSleigh!==false
  };
}

export class SnowFestival {
  constructor(field){
    this.field=field;
    this.reset();
  }

  reset(){
    this.enabled=false;
    this.crewKey=null;
    this.flight=null;
    this.cars=[];
    this.gifts=[];
    this.prizes=[];
    this.wait=0;
    this.nextFlight=8;
  }

  configure(options){
    const floor=this.field.rows[0];
    if(!floor||!options)return;
    const {buddies,plow,sleigh}=options;
    if(!Array.isArray(buddies)||buddies.length!==6)return;
    const key=[floor.width,floor.top,...buddies].join('/');
    if(this.crewKey!==key){
      this.field.friends.configure(buddies);
      this.crewKey=key;
    }
    const style=plowIds.indexOf(plow);
    if(this.style!==style){
      this.style=style;
      if(style<0)this.cars=[];
      else this.cars.forEach(car=>{car.style=style;});
    }
    this.enabled=true;
    this.sleigh=sleigh;
    if(!sleigh){this.flight=null;this.gifts=[];this.prizes=[];}
  }

  launch(kind){
    const floor=this.field.rows[0];
    if(!floor||!this.enabled)return;
    const f=this.field,width=floor.width;
    if(kind==='sleigh'&&this.sleigh&&!this.flight){
      const scale=.76*Math.min(1,width/520);
      const y=Math.max(62*scale,floor.top*(.10+f.random()*.12));
      this.flight={scale,y,x:-210*scale,dir:f.random()<.5?1:-1,age:0,nextDrop:0};
      this.nextFlight=80+f.random()*50;
    }
    if(kind!=='plow'||this.style<0||this.cars.length)return;
    this.wait=60;
    for(const row of f.rows){
      const scale=row.floor?Math.min(1,row.width/380+.18):.65;
      if(!row.floor&&(row.width<115||row.top<42||!row.depth.some(v=>v>=1)))continue;
      const x=row.right+(row.floor?78:-18)*scale;
      this.cars.push({row,x,age:0,scale,style:this.style,wave:0,front:row.right,
        speed:(row.width+2*78*scale)/Math.max(1.8,7*row.width/width)});
      if(this.cars.length>=6)break;
    }
  }

  sweep(dt){
    const f=this.field;
    for(let i=this.cars.length-1;i>=0;i--){
      const car=this.cars[i],{row,scale:k}=car;
      if(!f.rows.includes(row)){this.cars.splice(i,1);continue;}
      car.age+=dt;
      if(car.drop!=null){
        car.drop+=dt;
        if(car.drop>=.72)this.cars.splice(i,1);
        continue;
      }
      car.x-=dt*car.speed;
      const front=car.x-42*k;
      let gathered=0;
      const hi=Math.min(row.depth.length,Math.ceil((car.front-row.left)/row.step));
      const lo=Math.max(0,Math.floor((front-row.left)/row.step));
      for(let n=lo;n<hi;n++){
        gathered+=row.depth[n];
        row.depth[n]=0;
        row.dirty=row.rolled=true;
      }
      for(const m of f.friends.cast){
        if(m.x>=front&&m.x<car.front&&row.top===m.top&&!m.action&&!m.falling&&m!==f.friends.drag?.target.m){
          m.action='cheer';m.time=0;
        }
      }
      car.front=front;
      car.wave=Math.min(32,Math.max(0,car.wave*(1-1.4*dt)+.28*gathered));
      if(gathered>1&&!f.reduced)f.burst(front,row.top-4*k,Math.min(4,Math.ceil(gathered*.1)),46*k);
      if(!row.floor&&car.x<row.left+4*k){
        car.drop=0;
        if(!f.reduced)f.burst(row.left,row.top-4,12,55);
      }else if(car.x<row.left-78*k)this.cars.splice(i,1);
    }
  }

  // A buddy can only reach gifts on its present, uninterrupted ledge.
  // Choose one pursuer so a full crew doesn't collapse into a single sprite.
  findGift(m,row){
    for(const g of this.gifts){
      if(g.y!==row.top||g.x<row.left||g.x>row.right)continue;
      if(g.buddy&&(!this.field.friends.cast.includes(g.buddy)||g.buddy.falling||
        g.buddy.top!==row.top||g.buddy.x<row.left||g.buddy.x>row.right))g.buddy=null;
      if(!g.buddy){
        let nearest=360;
        for(const b of this.field.friends.buddies){
          const d=Math.abs(g.x-b.x);
          if(d>=nearest||b.falling||b.top!==row.top||b.x<row.left||b.x>row.right||
            b===this.field.friends.drag?.target.m||this.gifts.some(other=>other.buddy===b))continue;
          g.buddy=b;
          nearest=d;
        }
      }
      if(g.buddy===m)return g.x;
    }
  }

  fly(dt,width){
    const f=this.field,ride=this.flight;
    if(ride){
      const t=(ride.age+=dt);
      const p=Math.min(1,t/9), margin=210*ride.scale;
      const x=(width+2*margin)*p*p*(3-2*p)-margin;
      ride.x=ride.dir>0?x:width-x;
      if(!f.reduced&&x>width*.03&&x<width*.97&&t>=ride.nextDrop&&this.gifts.length<5){
        this.gifts.push({x:ride.x,y:ride.y,scale:Math.min(1,ride.scale*1.35),style:Math.floor(f.random()*4),vy:0,age:0});
        ride.nextDrop=t+.97;
      }
      if(p>=1)this.flight=null;
    }
    for(let i=this.prizes.length-1;i>=0;i--){
      if((this.prizes[i].age+=dt)>2.34)this.prizes.splice(i,1);
    }
    for(let i=this.gifts.length-1;i>=0;i--){
      const g=this.gifts[i];
      g.age+=dt;
      const top=f.friends.support({r:0,x:g.x},g.y);
      g.vy+=330*dt;
      g.y=Math.min(top,g.y+dt*g.vy);
      if(g.y>=top){
        g.vy=0;
        const buddy=f.friends.cast.find(m=>!m.falling&&m!==f.friends.drag?.target.m&&
          Math.abs(m.x-g.x)<m.r*2.12&&Math.abs(g.y-m.y)<5&&(!m.action||m.action==='wave'));
        if(buddy){
          buddy.action='unwrap';buddy.time=0;f.friends.burst(buddy,9);
          this.prizes.push({x:g.x,y:g.y,age:0,scale:g.scale,style:g.style,kind:Math.floor(f.random()*4)});
          this.gifts.splice(i,1);continue;
        }
      }
      if(g.age>14||g.x>width)this.gifts.splice(i,1);
    }
  }

  step(dt,width){
    if(!this.enabled)return;
    const f=this.field;
    dt=Math.min(dt,.16);
    if(!f.reduced){
      if(this.style>=0&&this.cars.length===0&&(this.wait-=dt)<=0){
        // Only send a truck when the banks are actually full.
        this.wait=2;
        const {depth,cap}=f.rows[0];
        let full=0;
        for(let j=0;j<depth.length;j++)if(depth[j]>=cap[j]*.9)full++;
        if(full>=depth.length*.9)this.launch('plow');
      }
      if(this.sleigh&&!this.flight&&(this.nextFlight-=dt)<=0)this.launch('sleigh');
    }
    if(this.cars.length)this.sweep(dt);
    if(this.flight||this.gifts.length||this.prizes.length)this.fly(dt,width);
  }

  paint(c){
    for(const a of this.cars){
      const d=(a.drop||0)/.72;
      c.save();
      c.translate(a.x-54*d*a.scale,a.row.top+d*d*210*a.scale);
      c.rotate(-d*1.63);
      c.scale(-a.scale,-a.scale);
      if(d)c.globalAlpha*=1-d*d;
      drawPlow(c,a.style,a.age,a.wave*(1-d));c.restore();
    }
    for(const g of this.gifts){
      c.save();c.translate(g.x,g.y);c.scale(g.scale,-g.scale);
      c.globalAlpha*=Math.min(1,14-g.age);
      if(g.vy)c.rotate(Math.sin(g.age*5)*.26);
      drawGift(c,g.style);c.restore();
    }
    const a=this.flight;
    if(!a)return;
    c.save();c.translate(a.x,a.y+3*Math.cos(a.age*Math.PI/.75));c.scale(a.scale*a.dir,-a.scale);
    for(let i=0;i<6;i++){
      const p=((a.age/.09)%1+i)/6;
      c.globalAlpha=1-p;c.fillStyle=i%2?'#fff4bf':'#caf1ff';
      c.beginPath();c.arc(-127-68*p,4+15*Math.sin(i*7.7),2.8-2*p,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1;drawSleigh(c,a.age);c.restore();
  }

  // Upstream unwrapGift timing. Prizes appear in front of their recipient.
  paintPrizes(c){
    for(const p of this.prizes){
      const {x,y,age:t,scale:k}=p;
      if(t<.22){
        const zoom=k*(1+.45*Math.min(1,t/.14));
        c.save();c.translate(x,y);c.scale(zoom,-zoom);c.globalAlpha*=1-t/.22;
        drawGift(c,p.style);c.restore();
      }
      const rise=1-Math.max(0,1-t/.55)**2;
      const size=k*(.2+.95*Math.min(1,t/.25));
      c.save();c.translate(x,y-(10+38*rise)*k);c.scale(size,-size);
      c.rotate(.16*Math.sin(Math.max(0,t-.55)*Math.PI/.18));
      c.globalAlpha*=Math.min(1,(2.34-t)/.35);
      drawPrize(c,p.kind);c.restore();
    }
  }
}

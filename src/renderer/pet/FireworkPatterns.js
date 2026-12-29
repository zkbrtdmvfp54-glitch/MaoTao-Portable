// A shell is picked once, on the pet side. The monitor overlay and a
// local fallback receive the same small descriptor and replay the same stars.
export const patterns=Object.freeze({
  chrysanthemum:1.84, peony:1.51, willow:2.52, palm:2.09,
  rings:1.68, crossette:1.92, saturn:1.93, bouquet:2.15
});
export const colors=Object.freeze([
  ['#ffc565','#ff973a','#fff1ba','#ffd494'], // champagne gold
  ['#ff4564','#ff8e96','#ffddad','#ff5150'],
  ['#6cb0ff','#7ed5ff','#ffe7b2','#9eacff'],
  ['#29ebac','#74ffe2','#ffda80','#a7f8ad'],
  ['#d487ff','#9260ff','#ffc2e1','#cbb6ff'],
  ['#ff8bc6','#ff69a8','#fff0de','#ffaaa3'],
  ['#f2f9ff','#bad9ff','#fff5dc','#b5f8ff'],
  ['#fe813e','#ff8052','#fff68e','#ffbf76'],
  ['#2dd1ee','#6bf8f6','#d0fbff','#61b4ff'],
  ['#ff617e','#fc917a','#6edfff','#fff5bf'],
  ['#bee652','#ecff85','#ffbd48','#91ed75'],
  ['#7e8bff','#b89aff','#87eacd','#f9b5ff']
]);

// Draw without replacement, with a different first pick on each refill.
// A pair of independent bags stops colour getting tied to a particular shape.
function drawBag(source){
  let bag=[],last;
  return rng=>{
    if(!bag.length)bag=source.slice();
    let n=Math.floor(rng()*bag.length);
    if(bag[n]===last&&bag.length>1)n=(n+1+Math.floor(rng()*(bag.length-1)))%bag.length;
    last=bag[n];
    bag[n]=bag[bag.length-1];bag.pop();
    return last;
  };
}
export function fireworksPicker(random=Math.random){
  const shape=drawBag(Object.keys(patterns)),palette=drawBag(colors.map((_,i)=>i));
  return ()=>({kind:shape(random),color:palette(random),seed:Math.floor(random()*4294967296)});
}
export const pickFirework=fireworksPicker();
export const duration=(reduced,show)=>reduced?.61:patterns[show.kind];

const {cos,sin,sqrt,PI,exp}=Math,tau=2*PI;
export function createShell({kind,color,seed}){
  const id=seed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const between=(a,b)=>a+(b-a)*rand();
  const sparks=[],embers=[],flashes=[],scheme=colors[color];
  const [primary,second,accent]=scheme;
  const tint=i=>scheme[i%4];
  const gold='#ffc574',silver='#fff3cd';
  function add(vx,vy,c,options={}){
    const {x=0,y=0,speed=2.67,size=1,tail=.29,life=1.16,delay=0,fall=28,grain=7,plain=false}=options;
    const dust=[];
    for(let i=0;i<grain;i++)dust.push([rand()-.5,rand()-.5,rand(),rand()]);
    sparks.push({x,y,vx,vy,drift:between(-4,4),fall,speed,tint:c,dust,plain,
      life,delay:delay+rand()*.019,flicker:rand()*tau,size,tail});
  }
  function sphere(n,fn){
    const phase=rand()*tau;
    for(let i=0;i<n;i++){
      const z=(i+.5)*2/n-1,r=sqrt(1-z*z),a=i*2.399963+phase+between(-.055,.055);
      fn(r*cos(a),r*sin(a),z,i);
    }
  }
  function centre(n=30){
    sphere(n,(x,y,z,i)=>{
      const r=between(31,69);
      add(x*r,y*r,i%2?accent:gold,{speed:6.3,life:between(.22,.47),tail:.15,grain:3,size:.71});
    });
  }
  function scatter(x,y,start,count=11){
    const phase=rand()*tau;
    for(let j=0;j<count;j++){
      const a=tau*j/count+phase+rand()*.18,speed=between(11,36);
      embers.push({x,y,dx:speed*cos(a),dy:speed*sin(a),a:start+rand()*.04,life:between(.37,.75),noise:rand()*tau});
    }
  }
  function ring(n,r,angle,depth,c,delay,speed,life,plain=false){
    const phase=rand()*tau;
    for(let i=0;i<n;i++){
      const u=phase+tau*(i+between(-.19,.19))/n,d=r*between(.969,1.032);
      const x=d*cos(u),y=d*depth*sin(u),z=sin(u)*sqrt(1-depth*depth);
      add(x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),c,{
        speed:speed*between(.957,1.048),life:life*between(.875,1.138),tail:plain?.045:.247,fall:between(16,21),size:between(.826,1.188)+z*.34,
        delay,plain,grain:plain?0:4
      });
    }
  }
  switch(kind){
    case 'chrysanthemum': {
      // A dense three-dimensional bloom with radiating, tapering tails.
      sphere(137,(x,y,z,i)=>{
        const r=between(137,161)*(1+.079*z);
        add(x*r,y*r,tint(i),{life:between(1.08,1.67),tail:between(.342,.524),
          speed:between(2.3,2.76),size:between(.72,1.09)+z*.142,fall:between(24,35),grain:11});
      });
      sphere(66,(x,y,z,i)=>add(x*92,y*92,i%2?accent:second,{
        delay:.066,life:between(.62,1.06),size:.873,tail:.209,grain:6
      }));
      centre();
      for(let i=0;i<12;i++){
        const a=i*tau/12+rand()*.16,r=between(65,122),t=between(.487,.868);
        scatter(r*cos(a),r*sin(a)+20*t*t,t);
      }
      break;
    }
    case 'peony': {
      // A peony's individual coloured points burn without comet tails.
      sphere(234,(x,y,z,i)=>{
        const r=between(128,153);
        add(x*r,y*r,i%3?primary:second,{speed:3.39,life:between(.86,1.44),fall:23,
          tail:0,grain:0,plain:true,size:between(1.17,1.56)+z*.268});
      });
      sphere(83,(x,y,z,i)=>add(x*78,y*78,i%2?accent:silver,{
        speed:3.53,delay:.119,life:between(.57,.98),tail:0,grain:0,plain:true,size:1.015
      }));
      break;
    }
    case 'willow': {
      // Long, fine curtains of sparks bend down as the stars lose speed.
      const angle=rand()*tau;
      for(let i=0;i<86;i++){
        const a=i*2.399963+angle,r=between(118,176);
        const dx=cos(a)*r,dy=-sqrt(Math.max(0,1-(dx/179)**2))*between(119,185)+21*sin(a);
        add(dx,dy,i%4===1?accent:i%3===1?second:primary,{size:between(.6,1.022),
          fall:between(29,37),speed:between(1.51,1.99),tail:between(.74,1.23),
          delay:rand()*.08,grain:23,life:between(1.84,2.38)});
      }
      centre();
      break;
    }
    case 'palm': {
      // A few thick branching plumes, each made of fine drifting grains.
      const arms=8+Math.floor(rand()*3),phase=between(-.09,.09);
      for(let i=0;i<arms;i++){
        const a=PI*(1.07+.86*i/(arms-1))+phase,r=between(143,182);
        for(let j=0;j<12;j++){
          const v=a+between(-.074,.074),d=r*between(.783,1.074);
          add(cos(v)*d,sin(v)*d,j<2?accent:i%2?primary:second,{
            size:j===0?1.7:between(.44,.87),tail:between(.68,1.072),fall:between(33,41),
            speed:between(1.84,2.04),life:between(1.35,1.96),grain:13
          });
        }
        scatter(r*cos(a)*.88,r*sin(a)*.89+37,1.045,8);
      }
      centre(38);break;
    }
    case 'rings': {
      // Two expanding, tilted rings and a later bead of light in the middle.
      const tilt=between(-.87,.87);
      ring(86,159,tilt,between(.75,.93),primary,.01,3.24,1.38,true);
      ring(58,108,tilt,between(.76,.93),second,.128,3.54,1.26,true);
      sphere(25,(x,y,z)=>add(x*39,y*39,accent,{life:between(.452,.78),delay:.213,size:1,tail:.22}));
      centre(17);break;
    }
    case 'crossette': {
      // The parent stars extinguish at a split. Four new comets depart
      // from each original position, never from the centre of the shell.
      const phase=rand()*tau;
      for(let i=0;i<12;i++){
        const a=phase+i*tau/12,r=i%2?between(134,153):between(68,93);
        const vx=cos(a)*r,vy=sin(a)*r,t=between(.37,.525),angle=rand()*tau;
        const x=vx*(1-exp(-3.7*t)),y=vy*(1-exp(-3.7*t))+18*t*t;
        add(vx,vy,primary,{speed:3.7,life:t,fall:18,size:1.95,tail:.23});
        flashes.push({x,y,t});
        for(let j=0;j<4;j++){
          const s=j*PI*.5+angle,d=between(32,51);
          add(cos(s)*d,sin(s)*d,j%2?second:accent,{x,y,delay:t,life:between(.86,1.29),
            tail:.565,fall:21,speed:2.976,grain:14,size:1.461});
        }
      }
      centre(19);break;
    }
    case 'saturn': {
      const tilt=between(.16,.58)*(rand()<.5?-1:1);
      sphere(108,(x,y,z,i)=>add(77*x,77*y,i%3?primary:second,{
        speed:2.884,life:between(1.23,1.7),size:.96+.23*z,tail:.283,grain:5
      }));
      ring(99,171,tilt,.329,accent,.077,3.039,1.53,true);
      ring(74,156,tilt,.312,second,.08,3.039,1.39,true);
      centre();break;
    }
    case 'bouquet': {
      const phase=rand()*tau;
      // Several small independent heads open in succession.
      for(let i=0;i<6;i++){
        const a=phase+i*tau/5,r=i===5?0:between(76,105),t=i*.141;
        const x=r*cos(a),y=r*sin(a),size=between(54,83);
        if(r)add(x*1.15,y*1.15,accent,{speed:8,life:.261,delay:t,fall:8,size:.78,tail:.096});
        flashes.push({x,y,t:t+.216});
        sphere(49,(u,v,z,j)=>add(u*size,v*size,j%5?tint(i):silver,{
          x,y,delay:t+.216,life:between(.681,1.125),tail:.217,fall:19,speed:3.89,
          size:between(.77,1.09),grain:4
        }));
        scatter(x,y,t+.486,10);
      }
      break;
    }
  }
  return {sparks,embers,flashes,scheme,id};
}

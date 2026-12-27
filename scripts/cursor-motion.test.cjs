const test=require('node:test'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const mod=n=>import(pathToFileURL(path.join(__dirname,'../src/renderer/kitten/'+n+'.js')));
const load=Promise.all(['motion','tracker','rig','ink','bicolor','yarn','paint','patterns'].map(mod)).then(rows=>Object.assign({},...rows));
const frames=(t,n,p)=>{let a;for(let i=0;i<n;i++)a=t.advance(1/60,p);return a};
test('cursor modes retain the customized coat, do not offer orange and map the fallback',async()=>{
 const {kittenLook}=await load;
 assert.equal(kittenLook({cursorFollowCoat:'current',coat:'orange'}).coat,'solidblack');
 assert.equal(kittenLook({cursorFollowCoat:'unknown'}).coat,'solidblack');
 const customCat={fur:'#ddeeff',earSize:1.2,eyeLeft:'#1111ee',eyeRight:'#110011',tabby:true};
 const o=kittenLook({cursorFollowCoat:'current',coat:'custom',customCat});
 assert.equal(o.fur,customCat.fur);assert.equal(o.right,customCat.eyeRight);assert.equal(o.earSize,customCat.earSize);
});
test('every animation has finite joints, a bounded neck and a round head through turns and wheel rolls',async()=>{
 const {KittenMotion,moves,rig,kittenLook}=await load;
 const look=kittenLook();
 for(const [key,[,duration]] of Object.entries(moves)){
   const mo=new KittenMotion();mo.use(key,true);
   for(let i=0;i<=100;i++){
     mo.facing=3.141*Math.sin(i/16);
     const state=mo.step(duration/100);const s=rig(state,look);
     const d=s.faceYaw-s.yaw;
     assert.ok(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))<=1.118,key+' neck');
     const [X,Y,Z]=s.joints.axes;
     for(const v of [X,Y,Z])assert.ok(Math.abs(Math.hypot(...v)-1)<1e-5,key+' rigid '+v);
     for(const bone of s.lines)for(let a=0;a<3;a++){
        assert.ok(Number.isFinite(bone.a[a])&&Number.isFinite(bone.b[a]),key+' finite');
        if(a!==2)assert.ok(Math.max(Math.abs(bone.a[a])+bone.r,Math.abs(bone.b[a])+bone.s)<60,key+' frame '+i+' clipping');
     }
     for(const eye of s.eyes)assert.ok(Math.hypot(eye.p[0]-s.N[0],eye.p[1]-s.N[1])<s.radius,key+' iris');
   }
 }
});
test('the Siamese has one soft bridge and both bicolour coats have a clean nape',async()=>{
 const {KittenMotion,kittenLook,rig,bicolor}=await load;
 for(const id of ['siamese','ragdoll','black']){
   const o=kittenLook({cursorFollowCoat:id}),mo=new KittenMotion({stationary:true});mo.use('sit',true);
   const raw=mo.step(.016);raw.time=Math.PI/2.7;
   const sample=(turn)=>{
     const s=rig({...raw,yaw:turn},o),{N,radius}=s;
     const {paint}=bicolor(s,o,{fur:[255,255,255],mark:[0,0,0]});
     return Array.from({length:17},(_,i)=>{const h=(i-8)*.075,k=.215;
       return paint(N[0]+h*radius,N[1]+k*radius,N[2]+radius*Math.sqrt(1-h*h-k*k),9)});
   };
   const back=sample(Math.PI);
   // A seated cat looks slightly to one side. Sample along the projected
   // eye line so a dot fixed to the screen instead of the skull fails.
   for(const head of [-.27,0,.27]){
     const s=rig({...raw,head,yaw:0},o),{N,radius,eyes}=s;
     const {paint}=bicolor(s,o,{fur:[255,255,255],mark:[0,0,0]});
     assert.equal(eyes.length,2);
     const front=Array.from({length:17},(_,i)=>{
       const f=(i-8)/12+.5;
       const [x,y]=[0,1].map(j=>eyes[0].p[j]*(1-f)+eyes[1].p[j]*f);
       const z=N[2]+Math.sqrt(Math.max(0,radius**2-(x-N[0])**2-(y-N[1])**2));
       return paint(x,y,z,9);
     });
     if(id==='siamese'){
       const peak=front.indexOf(Math.max(...front));
       assert.ok(Math.abs(peak-8)<=1&&front[8]>.74,'focus centred between eyes');
       for(let i=1;i<front.length;i++){
         const diff=front[i]-front[i-1];
         assert.ok(i<=peak?diff>0:diff<0,'no secondary eye spot');
       }
     }else assert.ok(front[8]<.19,'white blaze');
   }
   assert.ok(Math.max(...back)-Math.min(...back)<.08,'no eyes projected through nape');
 }
});
test('buttons survive coalescing, rolls complete before reversing, hard shakes recover',async()=>{
 const {Tracker}=await load;
 for(const [taps,action] of [[1,'left'],[2,'right'],[4,'both']]){
   const a=new Tracker();a.sample({taps});assert.equal(frames(a,1).name,action);assert.notEqual(frames(a,55).name,action);
 }
 const a=new Tracker();a.sample({wheel:1});frames(a,9);a.sample({wheel:-1});
 assert.ok(frames(a,10).roll<0);assert.ok(frames(a,47).roll>0);assert.equal(frames(a,45).roll,0);
 for(let i=0;i<10;i++){a.sample({dx:i%2?30:-30});frames(a,1)}
 assert.equal(a.motion.mode,'dizzy');assert.ok(frames(a,142).dizzy>.95);assert.equal(frames(a,120).dizzy,0);
});
test('holding or dragging the desktop pointer never creates a ball, even after a reset',async()=>{
 const {Tracker}=await load;
 for(const [cursorSize,cursorGap,reduced] of [[32,0,true],[48,15,false],[96,60,false]]){
   for(const [step,hz] of [[0,30],[1,60],[16,120]]){
     const a=new Tracker(reduced),p={cursorSize,cursorGap};
     const tick=()=>{
       const pose=a.advance(1/hz,p);
       assert.equal(pose.ball,null);
       assert.equal(a.chase,null);
       assert.notEqual(pose.name,'yarn');
       assert.equal(pose.canTouch,false);
       return pose;
     };
     a.sample({down:1});
     assert.equal(tick().name,'left');
     for(let i=0;i<3*hz;i++){
       // Static holds, selection drags, and crossing into a new display while held.
       if(step||i===hz)a.sample({down:1,dx:step,reset:i===hz});
       tick();
     }
     a.sample({down:0});
     for(let i=0;i<hz;i++)tick();
     a.sample({taps:1});
     assert.equal(tick().name,'left');
   }
 }
});
test('a distant click, drag or held press cannot reserve a later push',async()=>{
 const {Tracker}=await load;
 for(const size of [32,48,96,156,228])for(const type of ['click','drag','held','cross']){
   const p={keepYarn:true,yardSize:size},a=new Tracker(),x=type==='cross'?size:0;
   const room=[size*3,size*2,size*3,size*2];
   a.enter(-size*1.57,-.31*size,x,0,size);
   a.sample({down:1,room});
   if(type==='click')a.sample({down:0});
   if(type==='drag'||type==='cross')a.sample({dx:type==='drag'?-size:size,down:1});
   for(let j=0;j<90;j++){
      const pose=frames(a,1,p);
      assert.equal(pose.toyPhase,undefined,type);
      assert.equal(pose.ball.x+a.mouse.x,x);
      assert.equal(a.chase,null);
      assert.notEqual(pose.name,'yarn');
   }
   a.sample({down:0});frames(a,25,p);
   assert.equal(a.toy.ball.x+a.mouse.x,x);
   if(type==='drag')assert.ok(a.ax+a.mouse.x<-.89*size);
 }
 const a=new Tracker();a.sample({down:1});frames(a,2);a.sample({down:0});assert.equal(frames(a,2).ball,null);
});
test('only a fresh press within paw reach starts a roll, including coalesced input',async()=>{
 const {Tracker}=await load;
 for(const size of [32,48,72,96,180,228])for(const dir of [-1,1]){
   const a=new Tracker(),p={keepYarn:true,yardSize:size};
   a.enter(-size*1.61*dir,-.31*size,0,0,size);
   a.sample({room:[5*size,2*size,5*size,2*size]});
   const ready=frames(a,72,p);
   assert.equal(ready.canTouch,true);
   assert.equal(ready.ball.x,0);
   assert.ok(Math.abs(ready.ball.r-size/6)<1e-7);
   a.sample({taps:1});a.leave();
   let m=frames(a,1,p);
   assert.equal(m.toyPhase,'reach');assert.equal(m.ball.x,0);
   for(let j=0;j<7;j++)assert.equal(frames(a,1,p).ball.x,0,'swing precedes impulse');
   m=frames(a,16,p);assert.ok(m.ball.x*dir>.25*size);
   const end=frames(a,162,p);assert.equal(a.chase,null);assert.ok(end.ball.x*dir>size);
   const at=end.ball.x;a.sample({dx:26});
   assert.ok(Math.abs(frames(a,2,p).ball.x+26-at)<.05);
 }
});
test('drag keeps rolling contact, wheel or pointer cancellation disengages it',async()=>{
 const {Tracker}=await load;
 for(const cancel of ['release','wheel','cancel']){
    const p={keepYarn:true,yardSize:96},a=new Tracker();
    a.enter(-61,-27,0,0,96);
    a.sample({room:[280,173,520,202]});frames(a,30,p);
    a.sample({down:1});frames(a,14,p);
    let x=0;
    for(let i=0;i<28;i++){
       a.sample({dx:4,down:1,room:[280+i*4,173,520-i*4,202]});
       const m=frames(a,1,p),world=m.ball.x+a.mouse.x;
       assert.equal(m.toyPhase,'push');assert.ok(world>=x&&world-x<7);
       assert.ok(Math.hypot(m.x-m.ball.x,m.y-m.ball.y)<.82*96);
       x=world;
    }
    assert.ok(x>80);
    if(cancel==='release'){
       a.sample({down:0});frames(a,24,p);
       assert.ok(a.toy.ball.x+a.mouse.x>x+10);
    }else if(cancel==='wheel'){
       a.sample({wheel:1,down:1});assert.equal(frames(a,3,p).name,'roll');
    }else a.leave(true);
    assert.equal(a.chase,null);
 }
});
test('a ball that rebounds against the edge is still reachable on the next turn',async()=>{
 const {Tracker}=await load,{playBounds}=await mod('yarn');
 for(const size of [48,120,204])for(const hx of [-1,1])for(const hy of [-1,1]){
    const p={keepYarn:true,yardSize:size},a=new Tracker();
    const w=size*3.39,h=size*1.31,bounds=playBounds([0,0,w,h],size,true);
    const x=hx<0?bounds[0]:bounds[2],y=hy<0?bounds[1]:bounds[3];
    a.enter(w*.5-x,h*.5-y,0,0,size);
    a.sample({room:[x,y,w-x,h-y]});
    assert.ok(frames(a,95,p).canTouch,'near a corner '+[hx,hy,size]);
    a.sample({taps:1});frames(a,48,p);
    assert.ok(Math.abs(a.toy.ball.x)>.16*size);
 }
});
test('normalised colour, dot contrast, and radius are independent of the display size',async()=>{
 const {pointerColor,pointerFill,pointerRim,dotCSS}=await mod('pointer');
 const {yarnRadius,yarnReplay,restYarn}=await mod('yarn');
 assert.equal(pointerColor('#29AbC4'),'#29abc4');
 for(const invalid of ['#333','red','ab1234',null,17,'url(x)'])assert.equal(pointerColor(invalid),'auto');
 assert.equal(pointerFill('auto'),'#18181b');assert.notEqual(pointerFill('auto','classic'),'#18181b');
 assert.notEqual(pointerRim('#f2f2f2'),pointerRim('#090912'));
 assert.match(dotCSS('#aabbcc',48),/%23aabbcc/);
 for(const size of [32,48,96,132,225])for(const width of [390,782,1800]){
    const toy=restYarn(width,400,size),r=yarnRadius(size);
    assert.equal(toy.r,r);assert.ok(Math.abs(r*6-size)<1e-6);
    for(const age of [.15,.6,1.07,1.59,3.37,4.44]){
       const pose=yarnReplay(age,width,400,size);
       assert.equal(pose.ball.r,r);
       if(age<1.14)assert.equal(pose.x,width*.5);
    }
 }
});
test('display edges, teleport, idle and wake keep the pointer precise',async()=>{
 const {Tracker}=await load;
 for(const cursorSize of [32,48,64,80,96])for(const room of [[0,0,316,316],[0,316,316,0],[316,0,0,316],[316,316,0,0]]){
   const t=new Tracker();t.sample({room,dx:4100,dy:-300});
   const m=frames(t,9,{cursorSize});assert.ok(m.x>=-room[0]&&m.x<=room[2]&&m.y>=-room[1]&&m.y<=room[3]);
   assert.ok(Math.max(Math.abs(m.x),Math.abs(m.y))+.58*cursorSize<=155);
 }
 const a=new Tracker();assert.equal(frames(a,960).name,'sleep');a.sample({dx:2});assert.equal(frames(a,2).name,'wake');
});
test('queued wheel rolls stay tucked through reversal and land upright',async()=>{
 const {KittenMotion}=await load;
 const cat=new KittenMotion(),timeline=[];
 cat.wheel(1);
 for(let i=0;i<270;i++){
   if(i===65)cat.wheel(-1);
   timeline.push(cat.step(1/120));
 }
 assert.ok(timeline.slice(16,147).every(m=>m.tuck>.98));
 assert.ok(timeline.at(-1).tuck<.01);
});
test('the raised tail fans away from the shoulders in both rear views',async()=>{
 const {KittenMotion,rig,kittenLook}=await load;
 for(const sign of [-1,1]){
   const cat=new KittenMotion();
   cat.use('walk',true);cat.yaw=cat.facing=sign*3.08;cat.stand=1;cat.pace=.72;
   const s=rig(cat.step(.01),kittenLook());
   assert.ok(Math.abs(s.joints.tail.at(-1)[0]-s.N[0])>16);
 }
});
test('the toy scales down and a released ball never occupies the pointer hotspot by accident',async()=>{
 const {Yarn}=await load;
 for(const size of [32,48,72,96]){
   const toy=new Yarn();toy.place(0,0,size);
   assert.ok(toy.hit());assert.ok(toy.ball.r/size<=.21);
   toy.move(size,0);assert.equal(toy.hit(),false);
 }
});
test('walking towards the viewer never projects the tail as a third ear',async()=>{
 const {KittenMotion,rig,kittenLook}=await load;
 for(const name of ['walk','run','idle'])for(const coat of ['solidblack','ragdoll']){
   const look=kittenLook({cursorFollowCoat:coat});
   const cat=new KittenMotion();cat.use(name,true);
   for(let k=0;k<241;k++){
     const yaw=.8*Math.sin(k*.047);
     cat.facing=cat.yaw=yaw;cat.stand=1;
     const m=cat.step(1/60);
     const s=rig({...m,time:k*.215,head:.64*Math.sin(k*.37),turn:Math.cos(k*.71),tail:Math.sin(k*.45)},look);
     const horn=s.joints.tail.some(([x,y])=>Math.abs(x-s.N[0])<s.radius*.9&&y<s.N[1]-1.14*s.radius);
     assert.ok(!horn,name+' '+coat+' frame '+k);
   }
 }
});
test('editor ink wraps at the longitude seam and follows both paws independently',async()=>{
 const {coatSample,posePaint,region,KittenMotion,kittenLook,rig,localPng}=await load;
 for(const bad of ['https://example.invalid/cat.png','data:image/svg+xml,no','file:///cat.png','data:image/png;base64,iVBORw0KGgo'])assert.equal(localPng(bad),false);
 const pixels=new Uint8ClampedArray(128*128*4);
 pixels.set([242,20,10,255],127*4);pixels.set([0,0,0,0],0);
 const color=[0,0,0];coatSample(color,{pixels},0,0);assert.deepEqual(color,[121,10,5]);
 const layer=index=>{const px=new Uint8ClampedArray(pixels.length);for(let i=0;i<px.length;i+=4)px[i+index]=px[i+3]=255;return {pixels:px}};
 const ink={armL:layer(0),armR:layer(1),tail:layer(2)};
 const motion=new KittenMotion(),look=kittenLook({cursorFollowCoat:'custom'});
 for(const id of ['walk','roll','left','sleep']){
   motion.use(id,true);const shape=rig(motion.step(.07),look),paint=posePaint(shape,ink);
   for(const [part,sign,axis] of [[region.ARM,-1,0],[region.PAD,1,1],[region.TAIL,.385,2]]){
     const out=[0,0,0];
     paint(out,part,sign,.58,1,1,1,0,0,0,0,0,0);
     assert.ok(out[axis]>254.99&&out[(axis+1)%3]===0);
   }
 }
});
test('the custom cursor honours each editor pattern family and hue strength',async()=>{
 const {studioMarks}=await load;
 for(const [key,choices] of [
   ['face',['none','bicolor_v','colorpoint','bangs_center','bangs_side','calico_face','cow_patch','tabby_mask']],
   ['body',['none','saddle','shaded_back','tuxedo_bib','tabby_mackerel','calico','tortie']],
   ['tail',['none','tip','rings','bicolor']]
 ]){
   for(const choice of choices){
     const fn=studioMarks({[key+'Pattern']:choice,patternIntensity:64})[key+'Ink'];
     const grid=Array.from({length:32},(_,i)=>[...fn((i%9-4)/4,(i%7-3)/3,i/32)]).flat();
     assert.ok(grid.every(x=>Number.isFinite(x)&&x>=0&&x<=.64));
     assert.equal(grid.some(x=>x>.12),choice!=='none',choice);
   }
 }
});
test('isolated pointer window can decode local drawings, never remote assets',()=>{
 const html=require('node:fs').readFileSync(path.resolve(__dirname,'../src/renderer/kitten/index.html'),'utf8');
 assert.match(html,/default-src 'none';/);
 assert.match(html,/img-src data:;/);
 assert.match(html,/script-src 'self';/);
});

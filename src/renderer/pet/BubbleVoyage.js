// A six-island atlas. Keep pressure, the initial lattice and the cannon's
// random stream in one ticket. No animation timing can change a retry.
export const islands=[
 ['柠檬浅滩','同色三连，清空泡泡','#ffb94a'],
 ['星贝港','救出金星。打掉支点也算','#f88c78'],
 ['冰晶湾','冰壳被击中一次后才会破裂','#66bcdf'],
 ['焰火岛','消除焰心，带走相邻泡泡','#e7799e'],
 ['风铃礁','救出冰壳里的星星，善用两侧反弹','#48b3ac'],
 ['流光深海','六色终章，冰壳、金星和连锁焰心','#9679cc']
];
export const stageCount=islands.length*6;
const forms=['月牙','双塔','长桥','贝壳','鱼骨','皇冠'];
const pressure=[6,5,5,5,4,4];
const depth=[4,5,6,6,7,7];
const count=[3,4,4,5,5,6];
// Profiles are half-cell depths removed from the lower boundary. Using
// symmetric offsets allows every odd row to remain a nine-ball hex row.
const trim=[
 [0,0,1,1,2,2,1,1,0,0],
 [2,0,0,1,3,3,1,0,0,2],
 [0,0,0,0,1,1,0,0,0,0],
 [3,2,1,0,0,0,0,1,2,3],
 [2,1,0,2,0,0,2,0,1,2],
 [0,1,2,1,0,0,1,2,1,0]
];
export function stageSpec(n){
 if(!Number.isInteger(n)||n<1||n>stageCount)return null;
 const part=(n-1)%6,chapter=Math.floor((n-1)/6),rows=depth[chapter]+(part>1)+(part>4);
 const rescue=chapter===1||chapter===4||chapter===5&&part%2===0;
 return {n,part,chapter,rows,colors:count[chapter],pressure:pressure[chapter],rescue,
  frost:chapter===2||chapter>=4,flare:chapter===3||chapter===5,
  name:forms[part],map:islands[chapter][0],hint:islands[chapter][1],tone:islands[chapter][2]};
}
function randomStream(state){
 return ()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296};
}
export function ticket(n){
 const stage=stageSpec(n);
 if(!stage)return null;
 const {part,chapter,rows,colors:count}=stage;
 const seed=(0x491dad15^Math.imul(n,0x9e3779b1))>>>0;
 const rnd=randomStream(seed),grid=new Map(),stars=new Set(),ice=new Set(),flares=new Set();
 // The top rung is unbroken. Starting on row two, archways open channels
 // for ricochets; isolated lower islands are pruned before assigning goals.
 for(let y=0;y<rows;y++){
   let prev=-1,run=0;
   for(let x=0;x<10-y%2;x++){
     const mid=x+.5*(y%2),d=Math.abs(mid-4.5);
     if(y>1){
       if(y>=rows-trim[part][Math.round(mid)])continue;
       if(part===2&&y>=rows-2&&d<2.2)continue;
       if(part===4&&y%3===2&&d>=1.5&&d<3)continue;
       if(part===5&&y>=2&&y<rows-3&&(d===2||d===2.5))continue;
       if(chapter>=2&&part===1&&y<rows-2&&d<1.5)continue;
       const left=x+(y%2)-1;
       if(!(left>=0&&grid.has(10*(y-1)+left))&&!grid.has(10*(y-1)+left+1))continue;
     }
     if(run--<=0){
       prev=(prev+1+Math.floor(rnd()*(count-(prev<0?0:1))))%count;
       run=rnd()<(chapter<2?.54:.22)?2:1;
     }
     grid.set(y*10+x,prev);
   }
 }
 // Protect the bottom two rows from frost so a new puzzle always offers
 // an exposed shot. Goals sit just above and between the open channels.
 function pick(set,num,low,high,predicate){
   const ids=[...grid.keys()].filter(i=>i>=low*10&&i<(high+1)*10&&predicate(i));
   while(ids.length&&set.size<num)set.add(ids.splice(Math.floor(rnd()*ids.length),1)[0]);
 }
 if(stage.rescue){
   // Stars at opposite edges of the ceiling reward two deliberate routes.
   stars.add(1+Math.floor(rnd()*2));
   if(part||chapter>1)stars.add(7+Math.floor(rnd()*2));
   pick(stars,3+Math.floor(part/2)+(chapter>1),1,rows-3,()=>true);
 }
 if(stage.frost){
   if(chapter===4)for(const i of stars)ice.add(i);
   pick(ice,3+part+(chapter>=4?3:0),0,rows-3,()=>true);
 }
 if(stage.flare)pick(flares,3+(part>1)+(chapter===5),1,rows-1,i=>!stars.has(i)&&!ice.has(i));
 // Par is set per puzzle using full legal traces, including pressure and
 // swapping. Two boards of the same size can take very different routes.
 const gold=[
   7,6,8,7,6,10, 6,8,8,11,6,6, 11,12,15,12,22,20,
   12,9,18,15,8,13, 20,14,24,19,24,23, 20,19,15,27,14,22
 ][n-1];
 Object.assign(stage,{seed,gold,limit:Math.ceil(gold*1.65)+Math.max(2,5-chapter)});
 return {stage,grid,stars,ice,flares,random:randomStream(seed^0x786321)};
}
export function medals(board){
 if(!board.stage||board.result!=='win')return 0;
 return board.shots<=board.stage.gold?3:board.shots<=Math.ceil(board.stage.gold*1.44)?2:1;
}
export const voyageKey='maotao.bubbles.voyage.v1';
export function book(source={}){
 const stars=Array.from({length:stageCount},(_,i)=>{
   const x=source?.stars?.[i];return Number.isInteger(x)&&x>0&&x<=3?x:0;
 });
 const lockedAt=stars.indexOf(0);
 const open=lockedAt<0?stageCount:lockedAt+1;
 return {stars,open,selected:Number.isInteger(source?.selected)&&source.selected>=0?Math.min(source.selected,open):open};
}
export function finishStage(progress,board){
 const n=board.stage?.n;
 if(!n||!medals(board)||n>progress.open)return progress;
 const stars=[...progress.stars];
 stars[n-1]=Math.max(medals(board),stars[n-1]);
 return book({stars,selected:Math.max(progress.open,Math.min(stageCount,n+1))});
}

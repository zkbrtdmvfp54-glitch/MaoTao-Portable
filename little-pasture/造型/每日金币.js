// Shared by the native menu and the offline wardrobe study. Rewards are
// credited only after a completed action, never on a click or preview.
const MeadowGold=(()=>{
  const costs=Object.freeze({sprout:3,apple:12,plum:12,coffee:24,ingot:24,tangyuan:24,lantern:36,rotor:36,shishi:60});
  const active=[5,20,45,90].map(n=>60*n);
  const manual=['graze','chase','stretch','fluff','nap','cuddle','jump','baa'];
  const quiet=['chase','stretch','fluff','nap','cuddle','jump'];
  const labels={chase:'追蝴蝶',stretch:'伸懒腰',fluff:'抖抖毛',nap:'打个盹',cuddle:'摸摸头',jump:'蹦一下'};
  const today=(date=new Date())=>[date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
  const integer=(n,limit)=>Number.isInteger(n)&&n>=0?Math.min(n,limit):0;
  const empty=day=>({day,seconds:0,tried:[],idle:0,bar:0,claimed:0,paid:0});
  const fullSet=Object.values(costs).reduce((a,b)=>a+b,0),reserve=Math.max(...Object.values(costs));
  const limit=s=>fullSet+reserve-s.items.reduce((a,k)=>a+costs[k],0);
  const room=s=>Math.max(0,limit(s)-s.gold);
  const pick=day=>quiet[Math.floor(Date.parse(day+'T00:00:00Z')/86400000)%quiet.length]||quiet[0];
  const validDate=k=>typeof k==='string'&&/^\d{4}-\d\d-\d\d$/.test(k)&&Number.isFinite(Date.parse(k))&&new Date(k+'T00:00:00Z').toISOString().slice(0,10)===k;
  const shift=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+86400000*n).toISOString().slice(0,10);
  function monthView(s,month=today().slice(0,7),day=today()){
    const [year,m]=month.split('-').map(Number);
    const start=new Date(Date.UTC(year,m-1,1));
    const offset=(start.getUTCDay()+6)%7,days=new Date(Date.UTC(year,m,0)).getUTCDate();
    const stamps=new Set(s.stamps),signed=stamps.has(day);
    let streak=0,d=signed?day:shift(day,-1);
    while(stamps.has(d)){streak++;d=shift(d,-1)}
    const cells=Array.from({length:days},(_,i)=>{
      const key=month+'-'+String(i+1).padStart(2,'0');
      return {n:i+1,key,marked:stamps.has(key),today:key===day,future:key>day};
    });
    const count=cells.filter(v=>v.marked).length;
    const previous=new Date(Date.UTC(year,m-2,1)).toISOString().slice(0,7);
    const next=new Date(Date.UTC(year,m,1)).toISOString().slice(0,7);
    return {title:year+' 年 '+m+' 月',offset,days,streak,signed,count,cells,previous,next};
  }
  function read(data={},day=today()){
    const items=Array.isArray(data?.items)?[...new Set(data.items.filter(k=>typeof k==='string'&&Object.hasOwn(costs,k)))]:[];
    const rec={gold:integer(data?.gold,99999999),items,equipped:items.includes(data?.equipped)?data.equipped:'none',
      tone:integer(data?.tone,4),daily:empty(day),
      stamps:Array.isArray(data?.stamps)?[...new Set(data.stamps.filter(validDate))].sort():[]};
    const v=data?.daily;
    if(v&&typeof v.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(v.day)&&Number.isFinite(Date.parse(v.day))&&v.day>=day){
      const tried=Array.isArray(v.tried)?v.tried.filter(x=>manual.includes(x)):[];
      rec.daily={day:v.day,seconds:integer(v.seconds,86400),tried:[...new Set(tried)],idle:integer(v.idle,2),
        bar:integer(v.bar,1),claimed:integer(v.claimed,4),paid:0};
      const cap=completed(rec);
      rec.daily.paid=v.paid==null?cap:integer(v.paid,14);
    }
    return rec;
  }
  function values(s){
    const d=s.daily,grazed=d.tried.includes('graze'),unique=d.tried.length;
    return [grazed?3:0,Math.min(2,unique-Number(grazed)),unique>=3?1:0,
      Math.min(2,d.idle+Math.max(0,unique-3)),d.claimed,
      d.bar||d.tried.includes(pick(d.day))?1:0,s.stamps.includes(d.day)?1:0];
  }
  const completed=s=>values(s).reduce((sum,v)=>sum+v,0);
  const total=s=>s.daily.paid;
  function rows(s){
    const d=s.daily,v=values(s),next=active[d.claimed];
    const wait=next?Math.ceil((next-d.seconds)/60):0;
    const timeHint=next?'再活动 '+wait+' 分钟可领 1 枚':'已达到 90 分钟';
    return [
      ['每日打卡',v[6],1,v[6]?'今天已盖章':'在打卡日历里盖一个小羊印章'],
      ['喂一口青草',v[0],3,'每天第一次主动喂草'],
      ['陪小羊玩',v[1],2,'喂草以外，两种不同动作各得 1 枚'],
      ['三种新花样',v[2],1,v[2]?'今天已完成 3 种不同互动':'再试 '+(3-d.tried.length)+' 种不同的主动互动'],
      ['悠闲时光',v[3],2,'自动互动，或主动尝试第 4、5 种动作'],
      ['日常使用',v[4],4,timeHint+' · 5 / 20 / 45 / 90'],
      ['今日彩蛋',v[5],1,'选「'+labels[pick(d.day)]+'」或在任务栏停留 2 秒后移开']
    ];
  }
  function rollover(s,day=today()){
    if(s.daily.day<day){s.daily=empty(day);return true}
    return false;
  }
  function award(s,type,value,day=today()){
    rollover(s,day);
    const before=completed(s),d=s.daily;
    if(type==='stamp'){
      if(!validDate(day)||day!==d.day||s.stamps.includes(day)||s.stamps.at(-1)>day)return 0;
      s.stamps.push(day);
    }
    if(type==='manual'&&manual.includes(value)&&!d.tried.includes(value))d.tried.push(value);
    if(type==='idle'&&manual.includes(value))d.idle=Math.max(d.idle,Math.min(d.seconds>=1800?2:1,d.idle+1));
    if(type==='bar')d.bar=1;
    if(type==='use'){
      d.seconds=Math.min(86400,d.seconds+integer(value,60));
      d.claimed=Math.max(d.claimed,active.filter(n=>d.seconds>=n).length);
    }
    const addition=Math.max(0,Math.min(room(s),14-d.paid,completed(s)-before));
    d.paid+=addition;s.gold+=addition;
    return addition;
  }
  function forecast(s,id,day=today()){
    return award({...s,daily:{...s.daily,tried:[...s.daily.tried]}},'manual',id,day);
  }
  function buy(s,id){
    if(typeof id!=='string'||!Object.hasOwn(costs,id)||s.items.includes(id)||s.gold<costs[id])return false;
    s.gold-=costs[id];s.items.push(id);s.equipped=id;return true;
  }
  return {read,award,monthView,shift,rollover,total,rows,buy,costs,today,manual,pick,forecast,room,limit,fullSet,reserve};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MeadowGold;

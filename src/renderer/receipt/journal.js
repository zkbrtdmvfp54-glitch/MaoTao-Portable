// Aggregates live on this device. Incoming snapshots may predate hourly counting.
const number = n => Number.isSafeInteger(n) && n>0 ? n : 0;
const two = n => String(n).padStart(2,'0');
export const dayKey = (d=new Date()) => [d.getFullYear(),two(d.getMonth()+1),two(d.getDate())].join('-');
export const fmt = n => number(n).toLocaleString('en-US');
export const hourSpan = h => two(h)+':00–'+two(h+1)+':00';
export function duration(sec) {
  if(sec<60) return sec ? '<1 分钟' : '0 分钟';
  const hours=Math.floor(sec/3600), mins=Math.floor(sec%3600/60);
  return hours ? hours+' 时 '+two(mins)+' 分' : mins+' 分钟';
}
// Weights are per 1,000 draws, in descending rarity order. 3,000
// equally likely rolls let the remaining common pool split evenly.
export const papers = [
  {id:'cream',label:'奶油信笺',rank:'N'}, {id:'ink',label:'午夜墨印',rank:'N'},
  {id:'matcha',label:'抹茶纸香',rank:'N'}, {id:'steel',label:'霜月钛银',rank:'R'},
  {id:'prism',label:'幻彩镭射',rank:'SR'}, {id:'vinyl',label:'蜜桃浮雕',rank:'SSR'},
  {id:'aurora',label:'极光星轨',rank:'UR'}
];
export const milestones = [3,10,20,32];
export const level = count => 1+milestones.filter(n=>count>=n).length;
const weights = [[4,26,90,210],[6,34,108,228],[10,45,130,241],[15,65,158,263],[25,90,185,280]];
export function drawPaperId(draw) {
  if(!draw || !Number.isInteger(draw.roll) || draw.roll<0 || draw.roll>=3000 ||
     !Number.isInteger(draw.level) || !weights[draw.level-1]) return null;
  let roll=draw.roll;
  for (const [i,n] of weights[draw.level-1].entries()) {
    if (roll<n*3) return papers[6-i].id;
    roll-=n*3;
  }
  return papers[roll%3].id;
}
export function rareChance(count) {
  const [ur,ssr,sr]=weights[level(count)-1];
  return (ur+ssr+sr)/10;
}

const badges=[];
function group(category, rows) {
  for(const [id,title,requirement,hint,meets] of rows) badges.push({id,category,title,requirement,hint,meets});
}
group('日历',[
 ['start','第一枚爪印','首次打卡','试着盖下第一枚章',d=>d.done],
 ['weekend','周末值班猫','周六或周日打卡','休息日也来坐一会儿',d=>[0,6].includes(d.weekday)],
 ['threedays','猫的三日约','连续打卡 3 天','连续三天赴约',d=>d.streak>=3],
 ['week','一周七色','连续打卡 7 天','从周一数到周日那么久',d=>d.streak>=7],
 ['half','半月同桌','连续打卡 15 天','等半个月亮变圆',d=>d.streak>=15],
 ['month','月光长卷','连续打卡 30 天','连续留下一整月的爪印',d=>d.streak>=30],
 ['ten','十页小事','累计打卡 10 天','凑齐第一本小册子',d=>d.days>=10],
 ['fifty','厚厚一本','累计打卡 50 天','一本五十页的日记',d=>d.days>=50],
 ['hundred','百日纪念','累计打卡 100 天','把日子攒成三位数',d=>d.days>=100]
]);
group('节奏',[
 ['first','开工铃','一天敲键 100 次','给键盘热热身',d=>d.keys>=100],
 ['type','千键小曲','一天敲键 1,000 次','敲到第一个千位分隔符',d=>d.keys>=1000],
 ['long','长篇连载','一天敲键 5,000 次','敲完半个万字长篇',d=>d.keys>=5000],
 ['marathon','万键作家','一天敲键 10,000 次','键盘上的五位数',d=>d.keys>=10000],
 ['quick','猫爪快板','一分钟内敲键 90 次','试试一分钟的小快板',d=>d.peak>=90],
 ['fluent','疾风小爪','一分钟内敲键 180 次','一分钟的小快板再快一点',d=>d.peak>=180],
 ['tempo','无影爪','一分钟内敲键 300 次','看看爪尖的速度极限',d=>d.peak>=300],
 ['click','逗猫棒','一天点击 200 次','多点几下鼠标',d=>d.clicks>=200],
 ['mouse','鼠标探险家','一天点击 1,000 次','用鼠标攒一个千位数',d=>d.clicks>=1000],
 ['pair','两手合拍','敲键和点击均超过 100 次，差值不超过较大值的一成','让键盘和鼠标打成平手',d=>Math.min(d.keys,d.clicks)>100&&Math.abs(d.keys-d.clicks)<=Math.max(d.keys,d.clicks)*.1]
]);
group('时光',[
 ['early','清晨面包房','早上 5–8 点有键鼠活动','早晨的面包刚刚出炉',d=>d.bars.slice(5,8).some(Boolean)],
 ['noon','午间来客','中午 12 点这一小时有活动','在午饭的钟声里遇见',d=>d.bars[12]>0],
 ['sunset','落日明信片','傍晚 17–19 点有活动','太阳下山前见一面',d=>d.bars.slice(17,19).some(Boolean)],
 ['moon','月亮巡游','晚上 20–22 点有活动','晚饭后的专属时光',d=>d.bars.slice(20,22).some(Boolean)],
 ['gaps','午休专家','上午和下午有活动，12 点这一小时无活动','留一段空白给午饭',d=>d.bars.slice(6,12).some(Boolean)&&!d.bars[12]&&d.bars.slice(13,18).some(Boolean)],
 ['three','三段奏','三个不同时段有键鼠活动','让柱状图多长几棵苗',d=>d.active>=3],
 ['eight','八音盒','八个不同时段有键鼠活动','收集八个不同的整点',d=>d.active>=8],
 ['one','同桌一小时','一天陪伴满 1 小时','等分针绕一圈',d=>d.seconds>=3600],
 ['afternoon','长长午后','一天陪伴满 4 小时','一起待上半个工作日',d=>d.seconds>=14400],
 ['allday','从早到晚','一天陪伴满 8 小时','陪你过一个完整工作日',d=>d.seconds>=28800]
]);
group('专注',[
 ['warm','安静五分钟','专注满 5 分钟','在专注中度过一首长歌',d=>d.focus>=300],
 ['red','第一颗番茄','完成 1 轮专注','让番茄钟自然响起',d=>d.rounds>=1],
 ['trio','番茄三明治','一天完成 3 轮专注','多摘几颗成熟的番茄',d=>d.rounds>=3],
 ['soup','番茄浓汤','一天完成 6 轮专注','今天的番茄够煮汤了',d=>d.rounds>=6],
 ['slow','深潜时刻','一天累计专注满 90 分钟','给重要的事情留一个半小时',d=>d.focus>=5400]
]);
group('奇遇',[
 ['pet','摸摸就好','一天摸猫 5 次','小猫想被摸摸头',d=>d.pets>=5],
 ['soft','呼噜发动机','一天摸猫 25 次','今天的呼噜声格外响',d=>d.pets>=25],
 ['hook','水面微动','今天钓到 1 尾鱼','让浮漂动一动',d=>d.caught>=1],
 ['pond','满满一篓','今天钓到 12 尾鱼','攒一打游来游去的朋友',d=>d.caught>=12],
 ['lake','湖畔慢生活','今天钓到 50 尾鱼','在岛上多坐一阵',d=>d.caught>=50],
 ['balance','劳逸有鱼','完成专注且当天钓到鱼','番茄和鱼也可以搭配',d=>d.rounds&&d.caught],
 ['duet','双猫合影','开启双猫陪伴时打卡','带上另一位同桌',d=>d.duo],
 ['wish','雪中来信','开启飘雪时打卡','选个下雪天盖章',d=>d.snow],
 ['dress','甜蜜出游','同时戴着挎包和嘴饰打卡','带着包包和零食去散步',d=>d.bag&&d.treat],
 ['dream','月兔来客','用月亮兔子搭配氛围特效打卡','让月亮上的兔子拥有一片天空',d=>d.moon&&d.aura]
]);
export { badges };

// Read the same inventory manifest as the wardrobe. A collection is owned
// regardless of how its pieces were obtained or which pet is active.
export function registerCollections(sets,prices) {
  for(const set of sets) {
    const id='set-'+set.id;
    if(badges.some(b=>b.id===id))continue;
    const parts=[...new Set(set.parts)];
    if(!parts.length||!parts.every(k=>Number.isSafeInteger(prices[k])))continue;
    const count=day=>parts.reduce((n,k)=>n+Number(prices[k]===0||day.unlocked?.includes(k)===true),0);
    badges.push({id,category:'套装',title:set.title,name:set.name,story:set.story,
      requirement:'集齐「'+set.name+'」的 '+parts.length+' 件单品',parts,count,
      meets:day=>count(day)===parts.length});
  }
}
export async function loadCollections(){
  const [sets,prices]=await Promise.all(['wardrobe-sets','wardrobe-prices'].map(
    name=>fetch(new URL('../'+name+'.json',import.meta.url)).then(r=>r.json())));
  registerCollections(sets,prices);
}

export function snapshot(state, fishing, legacyDate, date=new Date()) {
  const today=dayKey(date), s=state?.stats || {}, a=state?.activity||{}, p=state?.prefs||{};
  const current=s.date===today||!s.date, fresh=a.date===today;
  const keys=current?number(s.keys):0, clicks=current?number(s.clicks):0;
  const bins=kind=>Array.from({length:24},(_,i)=>fresh?number(a[kind]?.[i]):0);
  const kh=bins('keys'),ch=bins('clicks'),bars=kh.map((n,i)=>n+ch[i]);
  const high=Math.max(...bars), best=high?bars.indexOf(high):-1;
  const day=Date.parse(today)/86400000;
  const caught=fishing?.log?.day===day ? number(fishing.log.catches) : 0;
  const last=a.lastCheckIn||legacyDate, done=last===today;
  const days=Math.max(number(a.days),last?1:0);
  const streak=last && (done||Date.parse(last)/86400000===day-1)?Math.max(1,number(a.streak)):0;
  return {today,card:done&&fresh?drawPaperId(a.draw):null,weekday:date.getDay(),keys,clicks,kh,ch,bars,high,best,caught,done,days,streak,
    missing:bars.reduce((n,v)=>n+v,0)<keys+clicks,
    active:bars.filter(Boolean).length, peak:fresh?number(a.peak):0, pets:fresh?number(a.pets):0,
    seconds:fresh?number(a.companionSec):0,focus:fresh?number(a.focusSec):0,rounds:fresh?number(a.focusSessions):0,
    unlocked:state?.wardrobe?.unlocked||[],collectedSets:state?.wardrobe?.collectedSets||{},
    fish:number(state?.wardrobe?.fish),coat:p.coat||'maotao',customCat:p.customCat,
    snow:!!p.snowEnabled,duo:!!p.companionEnabled,bag:p.neckAccessory?.startsWith('bag-'),
    treat:!!p.mouthAccessory&&p.mouthAccessory!=='none',moon:p.mugStyle==='moonbun'&&p.showMug!==false&&p.keyboard!==false,
    aura:!!p.ambientEffect&&p.ambientEffect!=='none'};
}
export function collect(day, saved) {
  const book={};
  for(const b of badges) {
    const date=saved?.[b.id];
    if(typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)) book[b.id]=date;
    else if(b.parts&&b.meets(day)){
      const completed=day.collectedSets?.[b.id.slice(4)];
      book[b.id]=typeof completed==='string'&&/^\d{4}-\d\d-\d\d$/.test(completed)&&completed<=day.today?completed:day.today;
    } else if(day.done&&!b.parts&&b.meets(day)) book[b.id]=day.today;
  }
  return book;
}
export function summary(d) {
  const ranged=d.best>=0;
  const moment=ranged?two(d.best)+' 点':'今天';
  if(d.rounds && d.caught) return ['劳逸有鱼','收好 '+d.rounds+' 颗番茄和 '+fmt(d.caught)+' 尾鱼，今晚换我守着鱼篓。'];
  if(d.focus>=1200) return ['专注同桌','你专注了 '+duration(d.focus)+'，我把呼噜声也调轻了。'];
  if(d.peak>=180) return ['疾风猫爪','最快一分钟敲了 '+fmt(d.peak)+' 下，我的爪子差点没跟上！'];
  if(d.caught>=1) return ['湖边来客','今天钓起 '+fmt(d.caught)+' 尾鱼，猫猫已经挑好了晚餐。'];
  if(d.pets>=5) return ['呼噜满格','摸了我 '+fmt(d.pets)+' 次头，这笔温柔我都记着呢。'];
  if(d.active>=4) return ['节奏大师',moment+'最忙，今天有 '+d.active+' 个小时都留下了爪印。'];
  if(ranged) return [d.clicks>d.keys?'鼠标猎手':'指尖小曲',moment+'最热闹，那一小时我陪你敲了 '+fmt(d.kh[d.best])+' 下键盘，点了 '+fmt(d.ch[d.best])+' 次鼠标。'];
  if(d.keys||d.clicks) return ['初次记录','今天共记录 '+fmt(d.keys+d.clicks)+' 次键鼠活动，时段从本次更新开始统计。'];
  if(d.seconds>=60) return ['安静同桌','一起待了 '+duration(d.seconds)+'。安静坐在你身边，我也很喜欢。'];
  return ['初次见面','今天的第一页，先盖一个软乎乎的爪印。'];
}

import { snapshot, dayKey, fmt, badges } from './journal.js';

const count = v => Number.isSafeInteger(v) && v > 0 ? v : 0;

export function localDate(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  // Local noon survives changes to day length and the DST boundary.
  const result = new Date(key + 'T12:00:00');
  return dayKey(result) === key ? result : null;
}

export function recentDays(end, length) {
  const d = localDate(end);
  if (!d) return [];
  d.setDate(d.getDate() - length + 1);
  return Array.from({length}, () => {
    const key = dayKey(d);
    d.setDate(d.getDate() + 1);
    return key;
  });
}

export function dayHistory(rows, extras = {}) {
  const history = new Map();
  for (const item of rows || []) {
    const key = item?.stats?.date;
    const date = localDate(key);
    if (!date || item.activity?.date !== key) continue;
    const day = snapshot({
      prefs: {coat:item.coat, customCat:item.customCat}, stats:item.stats,
      wardrobe: {fish:item.fish}, activity:item.activity
    }, null, null, date);
    const extra = extras[key];
    day.totalKeys = Math.max(day.keys, count(item.activity.totalKeys));
    day.caught = count(extra?.caught);
    day.hadFishing = Number.isSafeInteger(extra?.caught);
    history.set(key,day);
  }
  return history;
}

export function rankAt(tiers, lifetime) {
  const keys = count(lifetime);
  const steps = tiers.flatMap((t,i) => t.at.map((at,j) => ({tier:t, i, step:j+1, at})));
  const index = steps.reduce((at,s,n)=> s.at<=keys ? n : at,0);
  const current=steps[index], next=steps[index+1];
  const left=next ? next.at-keys : 0;
  const ratio=next ? (keys-current.at)/(next.at-current.at) : 1;
  return {...current, next, left, keys, ratio, index, stages:steps.length};
}

const tracks = {
  start:['days',1], threedays:['streak',3], week:['streak',7], half:['streak',15],
  month:['streak',30], ten:['days',10], fifty:['days',50], hundred:['days',100],
  first:['keys',100], type:['keys',1000], long:['keys',5000], marathon:['keys',10000],
  quick:['peak',90], fluent:['peak',180], tempo:['peak',300], click:['clicks',200],
  mouse:['clicks',1000], three:['active',3], eight:['active',8],
  one:['seconds',60], afternoon:['seconds',240], allday:['seconds',480],
  warm:['focus',5], slow:['focus',90], red:['rounds',1], trio:['rounds',3],
  soup:['rounds',6], pet:['pets',5], soft:['pets',25], hook:['caught',1],
  pond:['caught',12], lake:['caught',50]
};
export function progress(item,day) {
  if(item.parts){
    const n=item.count(day),goal=item.parts.length;
    return {ready:n===goal,ratio:n/goal,label:n+' / '+goal+' 件'};
  }
  const pair=tracks[item.id];
  if(!pair)return {hidden:true,ready:!!item.meets(day)};
  const [metric,goal]=pair;
  const minutes=metric==='seconds'||metric==='focus';
  const value=Math.floor(count(day[metric])/(minutes?60:1));
  return {ready:value>=goal,ratio:Math.min(value/goal,1),label:fmt(Math.min(value,goal))+' / '+fmt(goal)+(minutes?' 分钟':'')};
}

// Saved once when a stamp unlocks the pin, never recalculated on later clicks.
export function memento(id,day) {
  const set=badges.find(b=>b.id===id&&b.parts);
  if(set)return set.name+' · '+set.parts.length+' 件已集齐';
  const track=tracks[id];
  if(track){
    const metric=track[0], value=count(day[metric]);
    const units={days:' 天',streak:' 天连签',keys:' 次敲键',clicks:' 次点击',peak:' 键/分',active:' 个时段',
      seconds:' 分钟陪伴',focus:' 分钟专注',rounds:' 轮专注',pets:' 次摸头',caught:' 尾鱼'};
    return fmt(metric==='seconds'||metric==='focus'?Math.floor(value/60):value)+units[metric];
  }
  if(id==='balance')return fmt(day.rounds)+' 轮专注 · '+fmt(day.caught)+' 尾鱼';
  if(id==='pair')return fmt(day.keys)+' 键 · '+fmt(day.clicks)+' 次点击';
  if(['early','noon','sunset','moon','gaps'].includes(id))return fmt(day.active)+' 个活跃时段';
  return fmt(day.days)+' 天打卡';
}

export function matches(book,day,category,filter) {
  const visible=badges.filter(b=>!category||b.category===category).map(b=>({
    b, earned:book[b.id], ...progress(b,day)
  }));
  return visible.filter(row=>filter==='earned'?row.earned:filter==='open'?!row.earned:true)
    .sort((a,b)=>Number(!!b.earned)-Number(!!a.earned) ||
      (a.earned ? b.earned.localeCompare(a.earned) :
       Number(b.ready)-Number(a.ready) || (b.ratio||0)-(a.ratio||0)));
}

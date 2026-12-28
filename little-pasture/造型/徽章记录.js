// This catalogue is derived from the saved calendar, never from the clock
// of the preview. Rebuilding it cannot mint coins or consume a day.
const PasturePins=(()=>{
  const vows=[
    ['first','初见小羊','首次打卡','从第一枚小羊印章开始，草地上多了一点绿。',1,'sum',1],
    ['weekend','周末拿铁','周六或周日打卡','热牛奶漫过杯沿，小羊留了半杯泡沫给你。',1,'weekend',1],
    ['three','三叶心愿','连续打卡 3 天','连续三天的清晨，一片叶子长成了三片。',1,'chain',3],
    ['rainbow','七色晴空','连续打卡 7 天','七天的颜色，刚好在牧场上空弯成一道虹。',2,'chain',7],
    ['letter','十日邮戳','累计打卡 10 天','牧场寄出第一封信，邮戳盖在第十天。',2,'sum',10],
    ['moon','月半好梦','连续打卡 15 天','一弯金月亮，盛得下一只打盹的小羊。',2,'chain',15],
    ['balloon','云上旅行','连续打卡 30 天','三十个清晨攒够了风，小羊的气球起飞了。',3,'chain',30],
    ['garden','繁花五十','累计打卡 50 天','路过五十次，脚边的花已经连成一圈。',3,'sum',50],
    ['lion','百日醒狮','累计打卡 100 天','百日相伴，小羊戴上红狮帽，认认真真地给你拜个年。',4,'sum',100]
  ].map(([id,title,rule,story,grade,kind,target],i)=>({id,title,rule,story,grade,kind,target,code:'LP · '+String(i+1).padStart(3,'0')}));
  const weekly=[
    ['sprout','新芽早安','最先醒来的是羊毛上的小嫩芽。'],
    ['apple','平安果','一口脆甜的红苹果，藏着今天的好心情。'],
    ['leaf','青草午餐','最软的两片叶尖，留给认真吃草的小羊。'],
    ['wing','蝴蝶来信','抖一抖耳朵，蝴蝶也来打招呼。'],
    ['rotor','竹蜻蜓','风替小羊转动竹叶，周末已经很近了。'],
    ['berry','草莓野餐','找一块晒暖的草坪，铺上格子餐布。'],
    ['night','晚安云朵','轻轻合上眼，在云朵里睡个好觉。']
  ].map(([id,title,story],i)=>({id,title,story,weekday:i,grade:1,kind:'daily',rule:'周'+'一二三四五六日'[i]+'打卡',code:'LP · D0'+(i+1)}));
  const styles=['未获得','金边珐琅','鎏金珐琅','星砂珐琅','极光珐琅'];
  function index(stamps){
    const dates=[...new Set((stamps||[]).filter(x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x))].sort();
    const won=Object.create(null),weekday=Array.from({length:7},()=>[]),byDay=new Map();
    let last=null,chain=0,best=0;
    dates.forEach((key,i)=>{
      const t=Date.parse(key+'T00:00:00Z');
      const today=(new Date(t).getUTCDay()+6)%7;
      chain=last!==null&&t-last===86400000?chain+1:1;last=t;
      best=Math.max(best,chain);
      const special=[];
      for(const pin of vows){
        if(won[pin.id])continue;
        const achieved=pin.kind==='sum'?i+1>=pin.target:pin.kind==='chain'?chain>=pin.target:today>=5;
        if(achieved){won[pin.id]=key;special.push(pin)}
      }
      weekday[today].push(key);
      byDay.set(key,{day:key,pattern:weekly[today],special,chain,total:i+1});
    });
    return {dates,won,weekday,byDay,best,count:Object.keys(won).length,types:weekday.filter(a=>a.length>0).length};
  }
  function entry(book,pin,key){
    const daily=pin.kind==='daily',list=daily?book.weekday[pin.weekday]:null;
    const date=daily?key&&list.includes(key)?key:list.at(-1):book.won[pin.id];
    const code=daily&&date?'LP · '+date.slice(2).replace(/-/g,''):pin.code;
    return {...pin,daily,code,date:date||'',owned:!!date,quantity:daily?list.length:Number(!!date)};
  }
  function forDay(book,key){
    const record=book.byDay.get(key);
    return record?[...record.special.map(pin=>entry(book,pin)),entry(book,record.pattern,key)]:[];
  }
  return {vows,weekly,styles,index,entry,forDay};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PasturePins;

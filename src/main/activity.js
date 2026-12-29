// Local aggregates only. No key codes, text, coordinates or per-event records.
const safe = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
const hours = a => Array.from({length:24}, (_,i) => safe(a?.[i]));
function activityFor(date, saved) {
  const a = saved?.date === date ? saved : {};
  return {date, keys:hours(a.keys), clicks:hours(a.clicks), pets:safe(a.pets),
    companionSec:safe(a.companionSec), focusSec:safe(a.focusSec), focusSessions:safe(a.focusSessions),
    peak:safe(a.peak), minute:safe(a.minute), minuteKeys:safe(a.minuteKeys),
    draw:Number.isInteger(a.draw?.roll) && a.draw.roll>=0 && a.draw.roll<3000 ? a.draw : null,
    lastCheckIn:typeof saved?.lastCheckIn === 'string' ? saved.lastCheckIn : '',
    days:safe(saved?.days), streak:safe(saved?.streak)};
}
function countActivity(a, kind, now) {
  const h=now.getHours();
  if(kind==='pets') a.pets++;
  if(kind==='keys'||kind==='clicks') a[kind][h]++;
  if(kind==='keys') {
    const minute=Math.floor(now.getTime()/60000);
    if(a.minute!==minute) { a.minute=minute; a.minuteKeys=0; }
    a.peak=Math.max(a.peak,++a.minuteKeys);
  }
}
function checkedIn(a, level=1) {
  if(a.lastCheckIn>=a.date) return false;
  a.streak=Date.parse(a.date)-Date.parse(a.lastCheckIn)===86400000 ? a.streak+1 : 1;
  a.days++;
  a.lastCheckIn=a.date;
  a.draw={roll:Math.floor(Math.random()*3000),level:Math.max(1,Math.min(5,Number.isInteger(level)?level:1))};
  return true;
}
module.exports={activityFor,countActivity,checkedIn};

import { buddyNames, drawBuddy, drawPlow, plowNames } from './snowtale-art.js';
import { plowIds, snowOptions } from './snow-festival.js?v=220w';

const key = 'maotao.home.winter.v1';

function preferences() {
  let p;
  try { p = JSON.parse(localStorage.getItem(key)); } catch {}
  const settings = snowOptions({});
  if (Array.isArray(p?.buddies) && p.buddies.length === 6 &&
      p.buddies.every(n => Number.isInteger(n) && n >= 0 && n <= 3)) settings.buddies = p.buddies;
  if ([...plowIds, 'off'].includes(p?.plow)) settings.plow = p.plow;
  if (typeof p?.sleigh === 'boolean') settings.sleigh = p.sleigh;
  return settings;
}

// The selectors and the animated figures use the same desktop drawing paths.
export function winterControls(field, signal) {
  const $ = id => document.getElementById(id);
  const prefs = preferences();
  const bind = (el,type,fn) => el.addEventListener(type,fn,{signal});
  const panel = $('pop-snow');
  const crew = $('snow-crew'), trucks = $('snow-trucks');
  crew.replaceChildren();
  trucks.replaceChildren();

  function option(group, label, draw, callback) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = label;
    if (draw) {
      const canvas = document.createElement('canvas');
      const wide = group === trucks;
      const w = wide ? 60 : 44, h = 36;
      canvas.width = 2*w;
      canvas.height = 2*h;
      canvas.style.width = w + 'px';
      canvas.setAttribute('aria-hidden','true');
      const ctx = canvas.getContext('2d');
      ctx.translate(w, 2*h-4);
      ctx.scale(1.42,-1.42);
      draw(ctx);
      button.append(canvas);
    }
    const text = document.createElement('span');
    text.textContent = label;
    button.append(text);
    group.append(button);
    bind(button,'click',callback);
    return button;
  }

  const toys = buddyNames.map((name, index) => {
    const button = option(crew, name, ctx => drawBuddy(ctx,index,0), () => {
      prefs.buddies = prefs.buddies.slice();
      prefs.buddies[index] = (prefs.buddies[index]+1)%4;
      save();
    });
    const badge = document.createElement('b');
    badge.setAttribute('aria-hidden','true');
    button.append(badge);
    return button;
  });
  const styles = [...plowIds,'off'];
  const vehicles = styles.map((id,i) => option(trucks,plowNames[i] || '关闭',
    id==='off' ? null : ctx => drawPlow(ctx,i,0), () => { prefs.plow = id; save(); }));

  function apply() {
    field.festival.configure(prefs);
    for (const [i,button] of toys.entries()) {
      const n = prefs.buddies[i];
      button.lastChild.textContent = n || '';
      button.setAttribute('aria-pressed',String(n>0));
      button.title = buddyNames[i]+' · '+n+' 只，点击调至 '+(n+1)%4+' 只';
      button.setAttribute('aria-label',button.title);
    }
    vehicles.forEach((button,i)=>button.setAttribute('aria-pressed',String(styles[i]===prefs.plow)));
    $('snow-sleigh').checked = prefs.sleigh;
    $('send-plow').disabled = prefs.plow==='off';
    $('send-sleigh').disabled = !prefs.sleigh;
  }
  function save() {
    apply();
    try { localStorage.setItem(key, JSON.stringify(prefs)); } catch {}
  }
  bind($('snow-sleigh'),'change',e => { prefs.sleigh = e.target.checked; save(); });
  bind($('snow-quiet'),'click',() => {
    field.clearPlay();
    prefs.buddies = [0,0,0,0,0,0];
    prefs.plow = 'off';
    prefs.sleigh = false;
    save();
  });
  for (const kind of ['plow','sleigh']) {
    bind($('send-'+kind),'click',() => {
      field.festival.launch(kind);
      // Use the dock's existing toggle so its focus and expanded state stay in sync.
      if (panel.classList.contains('open')) {
        $('snow-more').click();
        $('snow-more').focus({preventScroll:true});
      }
    });
  }
  return apply;
}

import { palettes, sheets, resolution, tile, paperPoint, catLayer } from './PaperAssets.js';
import { oval, linear, shape, local } from './PaperInk.js';

const normalize = name => Object.hasOwn(palettes,name) ? name : 'cream';
const themed = p => p.keyboardStyle === 'custom' ? { ...palettes.cream, ...p.keyboardCustom } : palettes[normalize(p.keyboardStyle)];
const mirrorX = p => p.leftMouse ? 350 : 70;
const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

// Project once per change of layout. Both the strike animation and hit testing
// consume the same centers as the pre-rendered caps, even for wide keys.
export function paperLayout(prefs, mode) {
  const set = prefs.numpad ? 'desk-104' : 'desk-65';
  const desk = sheets[set];
  const [,,w,h,x,y] = desk.cream;
  const origin = paperPoint(x,y);
  const end = paperPoint(x+w/resolution,y+h/resolution);
  const width = prefs.numpad ? 302 : end.x-origin.x;
  const height = prefs.numpad ? 64 : end.y-origin.y;
  const rightHanded = prefs.numpad ? 394-width : origin.x;
  const left = prefs.leftMouse ? 420-rightHanded-width : rightHanded;
  const top = origin.y;
  const reflected = mode === 'mirror';
  const sx = width*resolution/w, sy = height*resolution/h;
  const caps = new Map();
  for (const [id,[kx,ky,kw,kh]] of Object.entries(desk.keys)) {
    const dx = (kx-x)*sx;
    caps.set(id,{x:left+(reflected?width-dx:dx),y:top+(ky-y)*sy,
      w:kw*sx,h:kh*sy,space:id==='Space'});
  }
  return {set,box:[left,top,width,height],reflected,caps,sx,sy};
}

function rounded(c,x,y,w,h,r,col) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x,y,w,h,r);
  else c.rect(x,y,w,h);
  c.fillStyle=col; c.fill();
}
function liveBoard(c,layout,p,theme) {
  // Custom colors, animated rainbow and missing bitmaps use the same projection.
  const [x,y,w,h] = layout.box;
  rounded(c,x,y+1,w,h,7,theme.case);
  rounded(c,x+4,y+2,w-8,h-11,5,'#1a191b');
  const offset=p.reduceMotion ? 0 : performance.now()*.04;
  for (const [id,k] of layout.caps) {
    const {x:cx,y:cy,w:kw,h:kh}=k;
    const x0=cx-kw*.54, y0=cy-kh*.66, height=kh*1.36, width=kw*1.08;
    const accent = id==='Enter'||id==='Escape'||id==='Backquote';
    const tint = p.keyboardNeon
      ? 'hsl('+((cx*.84+cy*1.4-offset)%360)+' 82% 74%)'
      : accent ? theme.accent : (kw>16 && !k.space) ? theme.mod : theme.plain;
    rounded(c,x0-.2,y0+2.8,width+.4,height+.8,2,tint);
    rounded(c,x0-.2,y0+2.8,width+.4,height+.8,2,'#19182349');
    rounded(c,x0,y0,width,height,2,tint);
    if (k.space||id==='KeyF'||id==='KeyJ'||id==='Enter') {
      rounded(c,cx-kw*.2,cy-.5,kw*.4,.9,.42,'#37373960');
    }
  }
}
export function drawPaperKeyboard(c,kb,prefs) {
  const layout=kb.paper;
  if (!layout) return;
  const style=normalize(prefs.keyboardStyle);
  const theme=themed(prefs);
  const {set,box:[x,y,w],sx,sy,reflected}=layout;
  const [,,bw,bh,bx,by]=sheets[set][style], normal=sheets[set].cream;
  c.save();
  if (reflected) { c.translate(x*2+w,0); c.scale(-1,1); }
  const drawn=prefs.keyboardStyle!=='custom' && !prefs.keyboardNeon &&
    tile(c,set,style,x+(bx-normal[4])*sx,y+(by-normal[5])*sy,bw*sx/resolution,bh*sy/resolution);
  c.restore();
  if(!drawn) liveBoard(c,layout,prefs,theme);
  for(const key of kb.keys) {
    if(key.glow<=.025||!key.cap)continue;
    const {x:cx,y:cy,w:kw,h:kh}=key.cap;
    c.save();
    c.globalAlpha*=Math.min(1,key.glow*1.45);
    rounded(c,cx-kw*.56,cy-kh*.65,kw*1.12,kh*1.6,2,'#21192177');
    rounded(c,cx-kw*.53,cy-kh*.65+key.press*2,kw*1.06,kh*1.35,2,theme.accent);
    rounded(c,cx-kw*.45,cy-kh*.55+key.press*2,kw*.9,.95,.47,'#fff4b8');
    c.restore();
  }
}
function classicMug(c,tint) {
  shape(c,'M-10-28 C-28-32-27-6-11-10',null,'#665f5d',7);
  shape(c,'M-10-28 C-28-32-27-6-11-10',null,tint,4);
  shape(c,'M-14-33L-13-6Q-13 2 0 2Q13 2 13-6L14-33Z',tint,'#60595a',1.2);
  oval(c,0,-33,14.5,6,'#fff9e4');
  oval(c,0,-33,11.9,4.85,'#91502c');
  oval(c,0,-33,5,2.1,'#fff0d4');
  oval(c,0,-13,3.4,2.7,'#fffaed');
  for(const s of [-1,1]){oval(c,s*4,-16,1.1,1.35,'#fffdf0');oval(c,s*1.5,-18,1.1,1.35,'#fffdf0');}
  shape(c,'M-12-7Q0-2 12-7',null,'#fff3d5',1.7);
}
export function drawPaperMug(c,p,now,mask=false) {
  if(p.showMug===false || p.mugStyle==='none') return;
  const auto=!p.mugStyle || p.mugStyle==='auto';
  const id=auto ? 'auto-'+normalize(p.keyboardStyle) : p.mugStyle;
  const item=sheets.objects[id];
  const cup=auto||['paw','berry','matcha','ocean','cocoa','night'].includes(id);
  c.save();
  if(p.leftMouse){c.translate(420,0);c.scale(-1,1);}
  c.translate(121,257.5);
  const userTint=cup && (hex(p.mugColor)||auto&&p.keyboardStyle==='custom');
  c.save(); c.translate(210-121,-257.5);
  const drawn=!userTint&&item&&catLayer(c,'objects',id);
  c.restore();
  if(!drawn)classicMug(c,hex(p.mugColor)?p.mugColor:themed(p).mug);
  if(cup && !mask && !p.reduceMotion) {
    for(let i=0;i<2;i++)local(c,1+i*6,-41,0,()=>{
      const t=(now/2200+i*.44)%1;
      c.globalAlpha*=.55*Math.sin(t*Math.PI);
      c.translate(Math.sin(t*5+i),-9*t);
      shape(c,'M0 0 Q-3-3 0-6 T1-12',null,'#fffbf3',1.4);
    });
  }
  c.restore();
}
export function drawPaperMouse(c,s,rest=false) {
  const p=s.prefs;
  const id=(!p.mouseStyle||p.mouseStyle==='classic')?'classic-'+normalize(p.keyboardStyle):p.mouseStyle;
  const skin=sheets.objects[id]||sheets.objects['classic-cream'];
  const classic=id.startsWith('classic-');
  const w=Math.min(54,skin[2]*.45), h=w*skin[3]/skin[2];
  const press=rest?0:s.mousePress;
  const x=rest?mirrorX(p):s.mouseX, y=rest?287:s.mouseY;
  c.save();c.translate(x,y-4+press*2);
  c.scale(p.leftMouse?-1:1,1-.06*press);
  if(!tile(c,'objects',id,-w/2,-h*(classic?.37:.5),w,h)){
    oval(c,0,0,22,20,'#423b3c');oval(c,0,0,20.6,18.5,'#fffcf4');
    shape(c,'M-20 1 Q0 6 20 1 M0-6V5',null,'#494946',1.5);
    oval(c,0,0,2,4,'#e2ac55');
  }
  c.restore();
}

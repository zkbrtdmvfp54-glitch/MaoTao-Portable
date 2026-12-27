import {fmt,summary,hourSpan,duration,level,papers} from './journal.js';
import {portrait} from './portrait.js';
const paper={
  cream:['#fffaf0','#2d2926','#665b52','#bb462f','#e46040','#f6c973','#ffede0'],
  ink:['#23232e','#fff9eb','#cec8d3','#ffd298','#ffb971','#7bd4c1','#373541'],
  matcha:['#f3f6e7','#263d33','#536757','#28705c','#388874','#e9aa48','#dbead6'],
  steel:['#e6ecf2','#182639','#49596d','#2a5385','#37679d','#8eb3cd','#d7e2f1'],
  prism:['#faf7ff','#272048','#615483','#6c3ab6','#9558d8','#39bbb6','#efe5ff'],
  vinyl:['#fff7ea','#46263a','#745367','#b22d61','#e04a75','#fdad50','#ffe3de'],
  aurora:['#161831','#fffaf3','#c4c8ea','#94ffe0','#81e9d6','#b284ff','#282a52']
};
const type='"PingFang SC","Microsoft YaHei UI","Noto Sans CJK SC",sans-serif';
const numeric='Bahnschrift,"SF Pro Rounded","Segoe UI",'+type;
const mono='Consolas,"SF Mono",monospace';
const W=600,H=880;
function gradient(c,x,y,x1,y1,colors) {
  const g=c.createLinearGradient(x,y,x1,y1);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
function rectangle(c,x,y,w,h,r,color) {
  c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle=color; c.fill();
}
function dot(c,x,y,r,col,ry=r) {
  c.fillStyle=col; c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2); c.fill();
}
function paw(c,x,y,r,col) {
  dot(c,x,y+r*.3,r*.62,col,r*.49);
  for (const i of [-1.5,-.5,.5,1.5]) dot(c,x+i*r*.46,y+r*(Math.abs(i)*.35-.8),r*.209,col,r*.27);
}
function twinkle(c,x,y,r,col) {
  c.save();c.translate(x,y);c.beginPath();c.moveTo(0,-r);
  for(let i=0;i<4;i++){c.quadraticCurveTo(r*.15,-r*.15,r,0);c.rotate(Math.PI/2)}
  c.fillStyle=col;c.fill();c.restore();
}
function die(c,special) {
  c.beginPath();
  if(special)c.roundRect(3,3,W-6,H-6,28);
  else {
    c.moveTo(4,12);
    for(let i=0;i<37;i++){const x=4+i*16;c.lineTo(x+8,4);c.lineTo(x+16,12)}
    c.lineTo(W-4,H-12);
    for(let i=0;i<37;i++){const x=W-4-i*16;c.lineTo(x-8,H-4);c.lineTo(x-16,H-12)}
    c.closePath();
  }
  // Half-moon perforations between the receipt and its collectible stub.
  for(const x of [2,W-2]){c.moveTo(x+13,756);c.arc(x,756,13,0,Math.PI*2)}
}
function stock(c,id,base,fg,accent) {
  const metal=id==='steel',toy=id==='vinyl',rare=id==='aurora',holo=id==='prism'||rare;
  const special=metal||toy||holo;
  const foil=gradient(c,0,40,600,285,metal?
    ['#51667e','#f7ffff','#94a7bf','#ffffff','#73879d','#bdccdb','#f6fcff','#6e819b'] :
    toy?['#ffc466','#fff1a0','#ff8d74','#ff709c','#fb8593','#ffd473','#ffaace'] :
    ['#7b64f7','#80e1ff','#aeffda','#fcf5a2','#ffa7dc','#cf96ff','#97d7ff','#a0f7d8','#fff3a6']);
  die(c,special);c.clip('evenodd');
  c.fillStyle=special?foil:base;c.fillRect(0,0,W,H);
  if(special){
    if(toy)rectangle(c,9,10,582,864,24,'#ab3b60');
    rectangle(c,10,9,W-20,H-(toy?28:18),22,base);
    const sheen=metal?['#fcfeff82','#91abc82a','#ffffff70','#748ca72c','#ffffff81','#59779918']:
      rare?['#a182fa16','#5bcdff24','#ae83ff02','#ec7fb322','#27243f02','#71fbfb1c']:
      toy?['#ffbb880d','#ffcf7021','#ffadcc30','#ffeae8aa']:
      ['#a695ff3b','#a7eeff43','#95fbdb28','#ffea9d36','#ffafee40','#aeb0ff30'];
    rectangle(c,10,9,580,H-(toy?28:18),22,gradient(c,0,400,570,660,sheen));
    if(metal){
      for(let i=0;i<2000;i++) {
        const x=(i*391.253)%600,y=(i*73.215)%H;
        c.fillStyle=i%3?'#ffffff38':'#4b639016';c.fillRect(x,y,38+(i%73),.75);
      }
    }
    if(holo) {
      c.save(); c.translate(-160,0);c.transform(1,0,-.45,1,0,0);
      for(let x=0;x<1300;x+=146){
        const alpha=rare?.10:.49;
        c.globalAlpha=alpha;
        c.fillStyle=gradient(c,x,0,x+96,0,['#ffffff00','#ffffffcc','#ffffff00']);
        c.fillRect(x,0,96,H);
        c.fillStyle='#ffffff73';c.fillRect(x+56,0,2,H);
      }
      c.restore();
      for(const [x,y,s] of [[23,198,11],[474,101,8],[555,275,10],[120,798,7],[520,782,12],[44,813,9],[353,196,11]])twinkle(c,x,y,s,rare?'#a1f7eea0':'#ffffff');
    }
    c.strokeStyle='#ffffffb0';c.lineWidth=2;c.beginPath();c.roundRect(11,10,W-22,H-(toy?31:21),22);c.stroke();
  }else{
    c.fillStyle=fg+'08';
    for(let i=1;i<4900;i++)c.fillRect((i*77.457)%W,(i*i*12.103)%H,1.35,1.25);
  }
  return {special,metal,toy,rare,holo,foil};
}

// Etched borders, pearl foil, and spot varnish are drawn into the PNG too.
function embellish(c,id,stock,ink,accent) {
  const {toy,rare,holo,metal,foil}=stock;
  if (!stock.special)return;
  const gilt=gradient(c,0,10,0,870,rare?['#fffad4','#ffce71','#eeffff','#9ff9ff','#f3abef','#fdee88','#fff1ba']:['#ffeff4','#fffbea','#efbf8c','#fff3cb','#f88d89']);
  const edge=rare||toy?gilt:foil;
  c.save();
  // Double border with faceted foil corners and diamond insets.
  c.lineWidth=4;c.strokeStyle=edge;
  c.beginPath();c.roundRect(14,13,572,toy?844:854,23);c.stroke();
  c.lineWidth=1.25;c.strokeStyle=ink+'38';
  c.beginPath();c.roundRect(20,19,560,toy?832:842,18);c.stroke();
  for(const side of [-1,1]){
    c.save();c.translate(side<0?0:600,0);c.scale(-side,1);
    for(const v of [0,1]){
      c.save();if(v){c.translate(0,toy?870:880);c.scale(1,-1)}
      c.fillStyle=edge;c.fill(new Path2D('M9 84V28Q9 9 28 9H99L63 18H39Q18 18 18 39V52Z'));
      c.restore();
    }
    for(const y of [100,258,479,696]) {
      c.fillStyle=edge;c.beginPath();c.moveTo(14,y-32);c.lineTo(27,y);c.lineTo(14,y+32);c.lineTo(5,y);c.fill();
      twinkle(c,15,y,8,rare?'#62508e':'#fffefe');
    }
    c.restore();
  }
  // A star map and a fine diffraction pattern behind the two large counters.
  c.beginPath();c.roundRect(21,20,558,837,18);c.clip();
  if(holo) {
    if(rare){
      for(const [x,y,r,col] of [[450,200,356,'#8943c6'],[39,380,271,'#0186ad'],[450,714,216,'#065da5']]){
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,col+'70');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(0,0,W,H);
      }
      for(let i=1;i<310;i++){
        const a=i*214.219%W,b=i*i*27.31%H;
        if (i%29===0)twinkle(c,a,b,3+i%6,'#ffefa771');
        else dot(c,a,b,.55+i%3*.43,i%2?'#b2fcff85':'#fff3be62');
      }
    }
    c.globalAlpha=rare?.28:.39;
    c.strokeStyle=foil;
    for (let i=0;i<27;i++){
      c.beginPath();c.lineWidth=i%6===0?2:.85;
      c.moveTo(-20,379+i*3.8);
      c.bezierCurveTo(238,367-i*6,322,268+i*7,620,236-i*2);
      c.stroke();
    }
    c.globalAlpha=1;
    for(let i=0;i<13;i++) {
      const x=212+(i*81%350),y=266+(i*i*23%104);
      twinkle(c,x,y,i%3?4:10,i%2?'#fffdeaaa':foil);
    }
  }
  if(metal) {
    c.save();c.translate(301,313);c.scale(1,.55);
    for(let i=12;i<198;i+=3){c.beginPath();c.arc(0,0,i,.1,6.1);c.strokeStyle='#37587723';c.lineWidth=.85;c.stroke()}
    c.restore();
    for(const sx of [30,570])for(const sy of [102,750]) {
      dot(c,sx,sy,5,'#738899');dot(c,sx,sy-1.6,4,foil);
    }
  }
  if(toy){
    c.save();
    for(let i=0;i<8;i++) {
      const x=55+i*69;
      dot(c,x,260+i%2*87,32,i%2?'#ff885e15':'#ff74a31b');
      twinkle(c,x,260+i%2*87,14,'#fff8db');
    }
    c.restore();
  }
  c.restore();
}
// Collectible foils share a full-bleed illustrated header. The foil is
// printed around the portrait, leaving eyes, chart and values easy to read.
function cardArt(c,day,edition,title,chain,text,stock){
  const {rare,toy,metal,foil}=stock;
  const scene=rare?['#181b49','#393081','#814bd7','#2486b3','#123561']:
    metal?['#e9f1fa','#c1d1e5','#7a9bc3','#eafaff','#5f7695']:
    toy?['#fff1c8','#ffc28c','#fc7f8a','#e5477a','#932d67']:
    ['#ece6ff','#d4dafa','#83d9e6','#b390f3','#fb96db'];
  const ink=rare?'#fffdf0':metal?'#162d48':toy?'#66203c':'#322162';
  const gold=gradient(c,215,35,371,236,metal?
    ['#ffffff','#b8d6ea','#fcffff','#6686a3','#f2ffff']:
    ['#ffec91','#fff8de','#ec9d3d','#ffea9d','#fffeda','#efab44']);
  const plate=gradient(c,54,31,540,203,scene);
  c.save();
  c.beginPath();c.roundRect(20,20,560,229,[19,19,12,12]);c.clip();
  c.fillStyle=plate;c.fillRect(20,20,560,230);
  // Guilloche rays, split into two sets to pick up the direction of the light.
  c.save();c.translate(413,154);c.rotate(-.4);
  for(let i=0;i<88;i++){
    c.rotate(Math.PI/44);
    c.fillStyle=i%3?'#ffffff17':'#ffffff30';
    c.beginPath();c.moveTo(0,0);c.lineTo(275,-2);c.lineTo(275,i%4?2:13);c.fill();
  }
  for(let i=0;i<8;i++){
    c.beginPath();c.arc(0,0,115+i*i*1.6,0,Math.PI*2);
    c.strokeStyle=i===3?gold:'#fffcefa1';c.lineWidth=i===3?4:1.4;c.stroke();
  }
  c.restore();
  for(let i=0;i<83;i++){
    const x=241+i*173.4%346,y=19+i*i*67.3%231;
    if(i%11===0)twinkle(c,x,y,6+i%6,gold);
    else dot(c,x,y,.5+i%2.65,i%2?'#aaf9ffad':'#fffce7b8');
  }
  // Two orbit lines pass behind the ears and in front of the paws.
  function orbit(front){
    c.save();c.translate(407,150);c.rotate(-.264);
    for(let i=0;i<4;i++){
      c.beginPath();c.ellipse(0,0,210+i*4,68+i*5,0,front?0:Math.PI,front?Math.PI:2*Math.PI);
      c.strokeStyle=i===1?gold:i===0?'#ffffffde':foil;
      c.lineWidth=[1.5,5,2,1][i];c.stroke();
    }
    c.restore();
  }
  orbit(false);
  const veil=gradient(c,190,90,333,156,[scene[0],scene[0]+'b0',scene[0]+'00']);
  c.fillStyle=veil;c.fillRect(20,20,340,230);
  // A soft cast shadow under the die-cut cat gives the artwork depth.
  c.save();c.translate(409,150);c.rotate(.078);
  c.shadowOffsetY=6;c.shadowColor='#31134387';c.shadowBlur=16;
  dot(c,0,5,89,plate,65);c.shadowColor='transparent';
  portrait(c,0,0,221,day.coat,day.customCat);
  c.restore();
  orbit(true);
  for(const [x,y,r] of [[277,78,16],[296,198,22],[531,151,12],[551,208,19],[319,47,8],[252,174,7]]){
    twinkle(c,x,y+3,r,'#48276364');twinkle(c,x,y,r,gold);twinkle(c,x,y,r*.50,'#fffde4');
  }
  c.restore();
  c.beginPath();c.roundRect(20,20,560,229,[19,19,12,12]);c.lineWidth=3;c.strokeStyle=foil;c.stroke();
  dot(c,52,53,15,ink);paw(c,52,53,10,scene[0]);
  text('毛桃陪伴小票',77,54,21,ink,750);
  text(edition.label,36,106,48,rare?'#100e41':'#ffffff9c',900,'left',type,226);
  text(edition.label,36,102,48,rare?gold:ink,900,'left',type,226);
  text(day.today.replaceAll('-','.')+'  周'+'日一二三四五六'[day.weekday],40,149,21,ink,650,'left',numeric,228);
  text(chain,40,181,21,ink,650,'left',type,215);
  rectangle(c,38,203,146,36,18,ink);
  text(title,111,221,22,scene[0],750,'center',type,124);
  // Metallic pennant on the trimmed edge.
  c.save();c.translate(530,17);c.lineJoin='round';
  const flag=new Path2D('M-36 0H36V67L0 82L-36 67Z');
  c.fillStyle=rare?'#1e154e':metal?'#254661':toy?'#8a2447':'#492179';c.fill(flag);
  c.lineWidth=4;c.strokeStyle=gold;c.stroke(flag);
  text(edition.rank,0,30,32,metal?'#effcff':'#fff2b0',850,'center',numeric,60);
  const stars=['','R','SR','SSR','UR'].indexOf(edition.rank)+1;
  for(let i=0;i<stars;i++)twinkle(c,(i-(stars-1)/2)*12,56,6,metal?'#effcff':'#ffde79');
  c.restore();
}
export function drawPaper(canvas,{day:d,id,note='',book={}}) {
  const c=canvas.getContext('2d');
  if(canvas.width!==W*2 || canvas.height!==H*2){canvas.width=W*2;canvas.height=H*2}
  c.save();c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,W,H);
  const [bg,ink,sub,accent,bar,second,wash]=paper[id]||paper.cream;
  const surface=stock(c,id,bg,ink,accent);
  const {special,metal,toy,rare}=surface;
  embellish(c,id,surface,ink,accent);
  const edition=papers.find(p=>p.id===id);
  const name=d.done?edition.label:'今日待揭晓';
  const text=(s,x,y,size,col=ink,weight=600,align='left',font=type,limit=W)=>{
    c.fillStyle=col;c.font=weight+' '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,limit);
  };
  const rule=(y,dotted=true)=>{
    c.save(); c.beginPath(); c.moveTo(35,y);c.lineTo(565,y);c.strokeStyle=ink+'44';c.lineWidth=1.65;
    if(dotted)c.setLineDash([4,7]);c.stroke();c.restore();
  };
  const earned=Object.keys(book).length, tier=level(earned);
  const [title,message]=summary(d);
  const todayCount=Object.values(book).filter(x=>x===d.today).length;
  const chain=d.streak?(d.done?'连续打卡 ':'已连签 ')+fmt(d.streak)+' 天':'今日相伴';
  if(special)cardArt(c,d,edition,title,chain,text,surface);
  else {
    dot(c,58,58,24,ink);paw(c,58,58,16,bg);
    text('毛桃陪伴小票',94,58,35,ink,800);
    text(d.today.replaceAll('-','.')+'  周'+'日一二三四五六'[d.weekday],565,59,23,sub,600,'right',numeric);
    rule(99);
    rectangle(c,31,119,538,124,24,wash);
    dot(c,94,181,52,'#fffef8');
    c.save();c.translate(94,181);c.rotate(-.105);
    portrait(c,0,4,115,d.coat,d.customCat);c.restore();
    text(name,162,159,30,ink,800,'left',type,203);
    text(chain,160,205,23,sub,550,'left',type,202);
    c.save();c.translate(465,181);c.rotate(-.085);
    c.strokeStyle=accent;c.lineWidth=3.2;c.beginPath();c.roundRect(-80,-35,160,70,15);c.stroke();
    dot(c,-65,1,3,accent);dot(c,65,1,3,accent);
    text(title,0,2,26,accent,800,'center',type,117);
    c.restore();
  }
  // Strong numerals, quiet labels and real units.
  const col=(x,label,n)=>{
    text(label,x,280,23,sub,600);
    if(toy||metal||rare)text(fmt(n),x,337,56,toy?'#e7957b':metal?'#ffffff':'#4e6fb0',750,'left',numeric,236);
    text(fmt(n),x,333,56,rare?gradient(c,0,301,0,355,['#fffbd5','#fff','#86ffe7']):ink,750,'left',numeric,236);
  };
  col(37,'敲键次数',d.keys);col(315,'鼠标点击',d.clicks);
  rectangle(c,291,272,1.5,83,1,ink+'28');
  rule(375,false);
  function value(x,y,label,v,width=249){
    text(label,x,y,22,sub,550);
    text(v,x+width,y,24,ink,700,'right',numeric,width-(label.length*22+8));
  }
  value(36,407,'相伴',duration(d.seconds)); value(315,407,'专注',duration(d.focus));
  value(36,449,'手速峰值',d.peak?fmt(d.peak)+' 键/分':'—');value(315,449,'今日钓获',d.hadFishing===false?'—':fmt(d.caught)+' 尾');
  rule(479);
  text('24 小时活跃',36,515,25,ink,750);
  text(d.best>=0?'峰值 '+hourSpan(d.best):d.missing?'暂无分时记录':'等待第一次敲键',565,515,22,accent,650,'right',numeric,236);
  const peak=Math.max(1,d.high);
  for(let h=0;h<24;h++) {
    const n=d.bars[h],x=36+22.15*h;
    const height=n?Math.max(7,Math.round(n/peak*76)):4;
    const y=617-height, col=h===d.best?bar:bar+'b6';
    if(toy&&n)rectangle(c,x+1,y+3,16,height,5,'#b4425e');
    rectangle(c,x,y,16,height,Math.min(5,height/2),n?col:ink+'26');
    if(n&&d.ch[h]){
      const part=Math.min(height,Math.max(2,Math.round(height*d.ch[h]/n)));
      rectangle(c,x,617-part,16,part,Math.min(3,part/2),second);
    }
  }
  for(const h of [0,6,12,18,23])text(String(h).padStart(2,'0'),45+22.15*h,640,19,sub,550,'center',mono);
  dot(c,42,678,7,bar);text('敲键',58,678,21,sub);
  dot(c,131,678,7,second);text('点击',147,678,21,sub);
  const detail=d.missing?'时段从更新后起算':d.active?'有活动的时段  '+d.active+' / 24':'按本地时间统计';
  text(detail,563,678,20,sub,550,'right',type,330);
  value(36,723,'番茄专注',fmt(d.rounds)+' 轮');
  value(315,723,'鱼干余额',fmt(d.fish),249);
  rule(756);
  // Ticket stub. Personal text is optional and kept inside the die cut.
  const custom=note.trim(), body=custom||message;
  const chars=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter('zh',{granularity:'grapheme'}).segment(body),s=>s.segment):Array.from(body);
  let lines=[],line='';
  c.font='650 23px '+type;
  for(const ch of chars){
    if(c.measureText(line+ch).width>526&&line){lines.push(line);line=''}
    line+=ch;
  }
  lines.push(line);
  if(lines.length>2)lines=[lines[0],lines.slice(1).join('')];
  lines.forEach((l,i)=>text(l,36,(lines.length===1?799:783)+i*31,23,ink,650,'left',type,527));
  text('Lv.'+tier+'   '+(todayCount?'新成就 +'+todayCount:'成就 '+earned),36,847,20,accent,750,'left',numeric,174);
  const serial=d.today.replaceAll('-','');
  if(d.rankLabel)text(d.rankLabel,319,847,20,ink,700,'center',type,205);
  let x=224;
  for(let i=0;!d.rankLabel&&i<46;i++) {
    const value=(Number(serial[i%8])+3*i)%7;
    const w=1.4+(value%3)*1.3;
    rectangle(c,x,836,w,19,0,ink);x+=w+2;
    if(x>411)break;
  }
  if(d.done){
    const rank=edition.rank;
    const n=['N','R','SR','SSR','UR'].indexOf(rank)+1;
    text(rank,485,844,26,accent,850,'right',numeric);
    for(let i=0;i<n;i++)twinkle(c,501+i*14,844,8,rare?'#ffdf85':accent);
  }else text('未打卡',565,847,21,sub,700,'right');
  c.restore();
  canvas.setAttribute('aria-label',[d.today,d.done?edition.rank:'待开卡',name,title,chain,'敲键 '+d.keys+' 次，点击 '+d.clicks+' 次','相伴 '+duration(d.seconds),'专注 '+duration(d.focus)+'，完成 '+d.rounds+' 轮','峰值 '+d.peak+' 键每分',d.hadFishing===false?'无钓获记录':'今日钓获 '+d.caught+' 尾','小鱼干余额 '+d.fish,body,d.done?'已打卡':'未打卡'].join('，'));
}

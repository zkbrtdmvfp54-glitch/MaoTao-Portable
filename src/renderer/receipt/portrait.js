const COAT_LOGO_PALETTES = {
  silvertabby:  { fur: '#d2d7dd', mark: '#464d57', muzzle: '#f7f9fb', ear: '#efb3be', eye: '#c49d31', tabby: true },
  maotao:       { fur: '#d2dce6', mark: '#434954', muzzle: '#fafbfc', ear: '#efb3be', eye: '#87c948', tabby: true },
  solidblack:   { fur: '#1b1c20', mark: '#1b1c20', muzzle: null,      ear: '#7a4d57', eye: '#eebc46' },
  black:        { fur: '#faf7f0', mark: '#1d1d21', muzzle: null,      ear: '#f2b3be', eye: '#c79a30', cow: true },
  orange:       { fur: '#eba654', mark: '#bd651d', muzzle: '#fff5e6', ear: '#f5b5bd', eye: '#7aa649', tabby: true },
  bluegrey:     { fur: '#8d98a6', mark: '#6c7785', muzzle: '#e3e8ee', ear: '#eab4c0', eye: '#d6a438' },
  white:        { fur: '#fbfaf5', mark: '#e8e4da', muzzle: null,      ear: '#f5b8c5', eye: '#7fa8d8' },
  calico:       { fur: '#faf7ef', mark: '#e48b3b', mark2: '#262426',  ear: '#f3b3be', eye: '#82a648', calico: true },
  siamese:      { fur: '#f0dfc4', mark: '#4c352e', muzzle: null,      ear: '#6e4e44', eye: '#6ba8e2', points: true },
  ragdoll:      { fur: '#fcfaf5', mark: '#665146', muzzle: '#ffffff', ear: '#e8b6bf', eye: '#6ba8e2', points: true },
  devon:        { fur: '#d5c7b4', mark: '#b4a28b', muzzle: '#f5efe6', ear: '#eeb4be', eye: '#86ab4d' },
  lihua:        { fur: '#998060', mark: '#382a1e', muzzle: '#eee5d8', ear: '#e2a4ad', eye: '#82a648', tabby: true },
  goldenshaded: { fur: '#eab464', mark: '#c98234', muzzle: '#fbf2df', ear: '#f2b4bd', eye: '#59a66b', shaded: true },
  silvershaded: { fur: '#eef2f5', mark: '#838c97', muzzle: '#ffffff', ear: '#f2b5bf', eye: '#59a66b', shaded: true },
  mainecoon:    { fur: '#9c7e63', mark: '#4d3a2a', muzzle: '#efe6da', ear: '#e2a6ae', eye: '#c49d31', tabby: true }
};

export function getCoatLogoStyle(coatId, customCat) {
  if (coatId === 'custom' && customCat) {
    return {
      fur: customCat.fur || '#ebb064',
      mark: customCat.patternColor || '#c97b34',
      mark2: customCat.calicoColor || '#262426',
      muzzle: customCat.lightMuzzle !== false ? '#fff8ec' : null,
      ear: customCat.innerColor || '#efb09e',
      eye: customCat.eyeLeft || '#25211d',
      tabby: Boolean(customCat.tabby),
      points: Boolean(customCat.points),
      calico: Boolean(customCat.calicoPatches),
      cow: Boolean(customCat.vanCap || customCat.tuxedo),
      shaded: Boolean(customCat.shaded)
    };
  }
  return COAT_LOGO_PALETTES[coatId==='tuxedo'?'black':coatId] || COAT_LOGO_PALETTES.silvertabby;
}
// A tiny die-cut portrait. All paths are drawn at export resolution and
// use the current cat's coat, including both eyes of a custom cat.
export function portrait(c,x,y,scale,id,custom) {
  const p=getCoatLogoStyle(id,custom);
  const outline='#553438', white='#fffdf8', dark=id==='solidblack';
  const point=p.points, bib=p.muzzle || p.fur;
  const draw=(path,color,stroke,lw=2)=>{
    const area=new Path2D(path);
    if(color){c.fillStyle=color;c.fill(area)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke(area)}
  };
  const oval=(x,y,rx,ry,col,a=0)=>{
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);c.fill();
  };
  const both=fn=>{for(const s of [-1,1]){c.save();c.scale(s,1);fn(s);c.restore()}};
  c.save();c.translate(x,y);c.scale(scale/110,scale/110);
  c.lineJoin=c.lineCap='round';
  const fluffy=id==='ragdoll'||id==='mainecoon'||(id==='custom'&&custom?.longHair);
  const crown=id==='devon'?'M-41 -7 C-45 -26 -54 -47 -39 -44 Q-29 -43 -12 -30 Q1 -34 13 -31 C29 -45 47 -50 46 -38 Q45 -20 41 -7':
    id==='mainecoon'?'M-41 -7 Q-42 -29 -32 -51 L-30 -44 L-27 -48 Q-22 -40 -14 -33 Q0 -37 14 -33 Q24 -42 28 -48 L30 -44 L33 -51 Q44 -27 41 -7':
    'M-41 -7 C-43 -27 -37 -47 -31 -47 Q-26 -49 -13 -33 Q1 -37 14 -33 C23 -45 31 -51 35 -46 Q43 -34 41 -7';
  const head=crown+(fluffy?' Q48 -1 50 9 L45 8 Q51 14 50 19 L44 18 Q44 25 34 30 L34 26 Q27 37 0 37 Q-27 37 -34 26 L-34 30 Q-44 25 -44 18 L-50 19 Q-51 14 -45 8 L-50 9 Q-48 -1 -41 -7Z':
    ' C57 18 39 36 2 36 C-38 36 -58 21 -41 -7Z');
  draw(head,p.fur,white,9);
  c.save();c.clip(new Path2D(head));
  if(p.cow||p.calico) {
    draw('M-49 -55 H4 L3 -19 Q-13 14 -49 8Z',p.mark);
    draw('M-2 -55 H49 L49 10 Q14 13 0 -13 C-8 -16 4 -28 -2 -39Z',p.mark2||p.mark);
    if(p.calico)draw('M-20 -35 Q-6 -39 -1 -29 Q0 -18 -13 -17 Q-20 -17 -20 -35Z',p.mark);
  }
  if(point) {
    const mask=c.createRadialGradient(0,1,4,0,1,42);
    mask.addColorStop(0,p.mark);mask.addColorStop(.56,p.mark);mask.addColorStop(1,'transparent');
    c.fillStyle=mask;c.fillRect(-45,-34,90,76);
    if(id==='ragdoll')draw('M0 -19 Q9 2 32 12 L45 40 H-45 L-32 12 Q-6 -2 0 -19Z',p.fur);
  }
  if(p.shaded){
    const wash=c.createLinearGradient(0,-35,0,24);
    wash.addColorStop(0,p.mark);wash.addColorStop(.61,p.fur);wash.addColorStop(1,bib);
    oval(0,5,46,39,wash);
  }
  both(s=>{
    if(point)draw('M11 -34 L40 -55 47 -4 Q32 -22 11 -34Z',p.mark);
    draw(id==='devon'?'M20 -28 C42 -45 46 -43 37 -13 Q31 -22 20 -28Z':
      'M20 -29 C30 -44 37 -43 36 -12 Q31 -22 20 -29Z',p.ear);
    draw('M23 -28 Q28 -33 29 -30 L27 -24Z',point||p.cow||p.calico?s>0&&p.mark2||p.mark:p.fur);
  });
  if(p.tabby){
    oval(0,-28,2.6,11,p.mark);
    both(()=>{oval(8,-28,2.4,9,p.mark,-.22);oval(41,0,9,1.7,p.mark,-.29);oval(42,5,8,1.3,p.mark,-.17)});
  }
  if(p.muzzle)draw('M-41 26 Q-13 5 0 8 Q14 5 41 26 L41 42 H-41Z',bib);
  const shade=c.createLinearGradient(0,13,0,36);
  shade.addColorStop(0,'#ac694500');shade.addColorStop(1,'#a054423b');
  c.fillStyle=shade;c.fillRect(-46,13,92,32);
  c.restore();
  draw(head,null,dark?'#281f23':outline,2.3);
  both(s=>{
    const tint=id==='custom'&&s>0&&custom?.eyeRight||p.eye;
    oval(18,2,10.4,11.5,tint,.11);
    oval(17.1,.6,8.7,10.1,'#251c28',.12);
    draw('M17 -8 Q17.6 -4 22 -3 Q18 -2 17 2 Q16 -2 12 -3 Q16 -4 17 -8Z',white);
    oval(13.8,3.5,1.6,1.6,white);
    oval(29.5,12,7.5,3.9,'#ff8c95c8',-.11);
    for(const a of [27,31])oval(a,11.9,.83,1.7,'#fff1e8',.41);
    draw('M34 13 Q42 10 50 12 M34 17 Q43 16 49 20',null,dark?white:'#79555c',1.45);
  });
  draw('M-5 14 Q-1 28 5 14Z','#f67184',outline,1.2);
  draw('M-8 12 Q-6 17 0 12 Q5 17 8 12 M0 9 V12',null,dark||id==='siamese'?white:outline,2.1);
  draw('M-4 7 Q0 4 4 7 Q0 13 -4 7','#fa8c96');
  both(()=>{
    draw('M13 34 C13 23 31 21 33 34 Q33 41 23 41 Q13 41 13 34Z',bib,white,5);
    draw('M13 34 C13 23 31 21 33 34 Q33 41 23 41 Q13 41 13 34Z',bib,outline,2);
    draw('M20 36 L20 40 M26 36 L26 40',null,dark?white:'#9d776b',1.2);
  });
  c.restore();
}

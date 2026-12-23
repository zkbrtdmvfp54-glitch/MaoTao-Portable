(() => {
  const D = window.MaoDesign;
  const cats = [
    ...Object.entries(D.portraits).map(([id,{name,bg}])=>[id,name,bg,'custom','velvet','none','auto','auto',D.portraitData(id)]),
    ['cranberry','莓果小博士','#efdacc','custom','fluffy','glasses','star','auto',
      {pattern:'cranberry',fur:'#bd2635',stripe:'#a30d1d',bib:'#fff2f0',eye:'#394544',headSize:96,earSize:99,bodyW:95,volume:88,ruff:81,chest:61,tail:96}],
    ['ribbon','草莓缎带','#f7e3dc','custom','velvet','ribbon','star','auto',
      {pattern:'ribbon',fur:'#fff8f6',stripe:'#ff9c9e',bib:'#ffffff',eye:'#6b080a',earSize:96,headSize:96,bodyW:92,tail:77,volume:71,ruff:73}],
    ['taro','香芋奶盖','#e1d9f1','custom','velvet','none','star','auto',
      {pattern:'taro',fur:'#faf2ff',stripe:'#9e78b2',bib:'#fffcff',eye:'#31193e',bodyW:97,earSize:93,tail:84,volume:76,ruff:78}],
    ['floss','樱花棉花糖','#f2dfe5','custom','fluffy','none','star','auto',
      {pattern:'floss',fur:'#ffe2e5',stripe:'#ffb0b5',bib:'#ffedef',eye:'#1e161b',earSize:111,eyeSize:94,tail:105,volume:103,chest:92,ruff:93,crownFur:74}],
    ['frost','初雪蓝莓','#cedfec','custom','fluffy','none','star','auto',
      {pattern:'frost',fur:'#e6f1ff',stripe:'#bcdcff',bib:'#faffff',eye:'#072f57',earSize:96,eyeSize:96,volume:95,chest:114,ruff:97,tail:108}],
    ['moon','月亮魔法师','#f7dfb7','ragdoll','fluffy','wizard','star','blue'],
    ['berry','桃桃汽水','#f5dfe3','custom','cards','crown','star','rose',{fur:'#ffbcc9',bib:'#fff7f2',stripe:'#f591a7',pattern:'shaded'}],
    ['dj','午夜电台','#cfdedc','solidblack','velvet','headphones','ring','gold'],
    ['toast','焦糖可颂','#f0e1d3','orange','velvet','beret','round','amber'],
    ['cloud','云朵来信','#dae5f6','white','cards','halo','star','odd'],
    ['garden','薄荷新芽','#dce6d3','silvertabby','fluffy','sprout','round','emerald'],
    ['sugar','布丁研究员','#eedcf1','calico','velvet','retro','round','gold'],
    ['surf','海盐冰沙','#cee5ec','siamese','fluffy','fish','round','blue'],
    ['bear','松果可可','#eddaca','mainecoon','cards','none','cat','gold'],
    ['day','日光浴','#f8e8bd','goldenshaded','velvet','shades','round','amber'],
    ['milk','夜航星','#d9d6ec','bluegrey','cards','star','star','amber'],
    ['pear','青梨雪糕','#dde9da','silvershaded','fluffy','crown','round','emerald'],
    ['plum','梅子冻','#f1dfe6','custom','velvet','beret','round','violet',{fur:'#bdb1df',bib:'#fff8ff',stripe:'#8575b5',pattern:'points'}]
  ];
  const boards = [
    ['rain','糖霜彩虹','#e0dafa',0,{icons:{Space:'star',Escape:'heart'}}],
    ['latte','奶油拿铁','#f2e0c9',1],
    ['sakura','粉樱汽水','#f4dce7',2,{icons:{Space:'heart'}}],
    ['mint','薄荷庭院','#d8e6d6',3,{layout:'104'}],
    ['deep','深海信号','#c7dfeb',4],
    ['retro','复古街机','#eed9c9',5,{layout:'104'}],
    ['neon','黑莓霓虹','#dcd3ea',6],
    ['berrymilk','蓝莓牛奶','#dae5f6',7,{layout:'104'}],
    ['peach','杏桃甜心','#fbe3ca',2,{shell:'#e88c65',mods:'#ffcca0',main:'#fff4da',accent:'#ee715c',charm:'bow',shape:'soft'}],
    ['ice','冰川来客','#d5e9ee',4,{main:'#e7f7ff',mods:'#9ac5df',accent:'#447594',charm:'fish',layout:'104'}],
    ['lemon','柠檬气泡','#f2edcb',3,{main:'#fffce8',shell:'#adb160',mods:'#f2e296',accent:'#fca93e',shape:'round',charm:'paw'}],
    ['ink','黑芝麻','#dddeda',5,{shell:'#252424',main:'#333538',mods:'#ebe9de',accent:'#d38946',light:'pulse',shine:'#ffc484'}],
    ['straw','草莓甜筒','#f7dde0',1,{layout:'104',shell:'#d76171',main:'#fff9e8',mods:'#f7b2b4',accent:'#fb635a',charm:'strawberry'}]
  ];
  const catStyles={velvet:'丝绒雕塑',fluffy:'蓬松长毛',cards:'绒毛插片'};
  const capStyles={round:'圆形键帽',soft:'圆角键帽',square:'方形键帽'};
  const items = {
    pet:cats.map(([id,name,bg,coat,furStyle,hat,eyeStyle,eyeColor,extra])=>({
      id,name,bg,type:'pet',data:{...D.defaults(),coat,furStyle,hat,eyeStyle,eyeColor,...extra}
    })),
    keyboard:boards.map(([id,name,bg,i,extra])=>({
      id,name,bg,type:'keyboard',data:{...D.defaults(),...D.theme(i),...extra}
    }))
  };
  // Only copy the part displayed on the selected square, including after import.
  const keys=new Set(D.keyboardFields);
  function part(data,type){
    return Object.fromEntries(Object.keys(D.defaults()).filter(k=>k!=='boardOnly' && k!=='nativeBoard' && (k!=='studio'||data.coat==='custom'&&data.studio) && keys.has(k)===(type==='keyboard')).map(k=>[k,data[k]]));
  }
  function merge(base,data,type,coats){
    const next={...base,...part(data,type),boardOnly:type==='keyboard' && base.boardOnly===true};
    if(type==='pet'){next.studio=data.studio||null;next.nativeHat=false}
    else next.nativeBoard=false;
    return D.decode(D.encode(next),coats);
  }
  window.MaoPlaza={items,catStyles,capStyles,part,merge};
})();

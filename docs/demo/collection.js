// Use the same catalog entries for previews, remixing and the live stage.
(() => {
  const D=window.MaoDesign, P=window.MaoPlaza;
  const picks=[
    ['cranberry','retro','莓果小博士','复古街机','#f0dace'],
    ['frost','ice','初雪蓝莓','冰川来客','#d6e5f2'],
    ['ribbon','sakura','草莓缎带','粉樱汽水','#f6dfe3'],
    ['taro','berrymilk','香芋奶盖','蓝莓牛奶','#e0dbf0'],
    ['floss','rain','樱花棉花糖','糖霜彩虹','#f3e0d9']
  ].map(([id,keyboard,name,board,bg])=>{
    const pet=P.items.pet.find(c=>c.id===id),keys=P.items.keyboard.find(c=>c.id===keyboard);
    return {id,keyboard,name,board,bg,data:{...pet.data,...P.part(keys.data,'keyboard')}};
  });
  window.MaoCollection={picks};
})();

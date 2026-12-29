// Recipes are chosen before the first ingredient, but only a successful
// finish recorded in the ledger makes an entry visible in the collection.
export function drawRecipe(menu,items,previous,rng=Math.random){
  if(!menu.length)throw Error('没有可用的食谱');
  const pool=menu.length===1?menu:menu.filter(r=>r.id!==previous);
  const fresh=pool.filter(r=>!items[r.id]?.made);
  const choices=fresh.length&&rng()<.72?fresh:pool;
  return choices[Math.floor(rng()*choices.length)];
}

export function categoryList(mode){
  return mode==='coffee'?['美式','拿铁','特调咖啡','奶茶','冰茶','星冰乐']:
    ['烟火小炒','川菜','湘菜','鲁菜','粤菜','东北菜'];
}

export function thumbnail(image,recipes,recipe,url){
  const index=recipes.indexOf(recipe),rows=Math.ceil(recipes.length/5);
  image.style.backgroundImage='url("'+url+'")';
  image.style.backgroundSize='500% '+rows*100+'%';
  image.style.backgroundPosition=index%5*25+'% '+Math.floor(index/5)*100/Math.max(1,rows-1)+'%';
  image.setAttribute('aria-hidden','true');
}

function element(tag,cls,label) {
  const node=document.createElement(tag);
  node.className=cls;
  if(label!=null)node.textContent=label;
  return node;
}

// Browsing a different chapter is deliberately independent of the order.
export function album(root,mode,recipes,url,viewer){
  const sections=categoryList(mode).map(name=>({name,rows:recipes.filter(r=>r.category===name)}));
  const tabs=element('div','chapters'),grid=element('div','plates');
  const detail=element('div','plate-detail');
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label',mode==='coffee'?'饮品分类':'菜系');
  let category,items;
  const buttons=sections.map(({name})=>{
    const button=element('button','chapter',name);
    button.type='button';
    button.append(element('span',''));
    button.onclick=()=>show(items,name);
    tabs.append(button);
    return button;
  });
  function inspect(recipe,record){
    const view=element('div','product-view'),summary=element('div','product-info');
    const notes=mode==='coffee'?recipe.bean+' · '+recipe.pattern+' · ':'';
    summary.append(element('strong','',recipe.name+'　'+'★'.repeat(record.best)),
      element('small','',notes+'已制作 '+record.made+' 次'),element('p','',recipe.description));
    const back=element('button','plate-back','返回本册');
    back.type='button';
    back.onclick=()=>{show(items,category);grid.querySelector('[data-id="'+recipe.id+'"]')?.focus();};
    const caption=element('small','product-tip','拖动旋转 · 双击复位');
    view.append(caption);
    const notesBox=element('div','product-notes');
    notesBox.append(summary,back);
    detail.replaceChildren(view,notesBox);
    grid.hidden=tabs.hidden=true;detail.hidden=false;
    viewer.show(view,recipe);
    back.focus({preventScroll:true});
  }
  function show(ledger,focus){
    if(!detail.hidden)viewer.close();
    tabs.hidden=false;
    items=ledger;
    category=focus||category||sections[0].name;
    root.replaceChildren(tabs,grid,detail);
    detail.hidden=true;grid.hidden=false;
    const fragment=document.createDocumentFragment();
    let total=0;
    for(const [i,{name,rows}] of sections.entries()){
      const count=rows.filter(r=>items[r.id]?.made).length;
      total+=count;
      buttons[i].lastElementChild.textContent=count+'/'+rows.length;
      buttons[i].setAttribute('aria-pressed',String(name===category));
      if(name!==category)continue;
      for(const r of rows){
        const record=items[r.id],found=!!record?.made;
        const tile=element(found?'button':'div',found?'plate lit':'plate locked');
        const image=element('i','plate-image');
        thumbnail(image,recipes,r,url);
        tile.dataset.id=r.id;
        tile.append(image,element('span','',found?r.name:'未点亮'));
        if(found){
          tile.type='button';
          tile.setAttribute('aria-label',r.name+'，最高 '+record.best+' 星，查看详情');
          tile.append(element('small','','★'.repeat(record.best)));
          tile.onclick=()=>inspect(r,record);
        }
        fragment.append(tile);
      }
    }
    grid.replaceChildren(fragment);grid.scrollTop=0;
    return total;
  }
  return {show,close:viewer.close,dispose:viewer.dispose};
}

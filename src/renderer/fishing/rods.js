// Retail prices are enforced by the desktop wardrobe. Rendering and gameplay
// both use the equipped ID from the same wardrobe state.
export const RODS=[
  {id:'sprout',name:'春芽竹竿',tier:'普通',price:0,level:1,accent:'#498045',effect:'嫩叶随风',bonus:'经典手感'},
  {id:'jade',name:'碧波锦鲤',tier:'R',price:680,level:3,accent:'#107c78',effect:'碧玉水花',bonus:'更快上钩'},
  {id:'luna',name:'月落星河',tier:'SR',price:2680,level:6,accent:'#7254b9',effect:'月牙与流星',bonus:'跟竿范围扩大'},
  {id:'sol',name:'曦光凤羽',tier:'SSR',price:7880,level:9,accent:'#b45b1b',effect:'金羽环日',bonus:'收竿稳定性提升'}
];
export const rodById=id=>RODS.find(r=>r.id===id)||RODS[0];

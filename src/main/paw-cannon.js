'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomInt}=require('node:crypto');
const single='请选桌面上的单个文件';
const changed='文件已变化，请重新选择';
const cancel={status:'cancel'};
const error=message=>({status:'error',message});
const id=()=>randomInt(1,0x100000000);

async function inspect(desktop,candidate){
  if(typeof candidate!=='string'||!path.isAbsolute(candidate)||candidate.split(/[\\/]/).includes('..'))return null;
  const name=path.basename(candidate);
  if(!name||/^(?:\.|desktop\.ini$|thumbs\.db$)|[:\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/i.test(name))return null;
  if(await fs.realpath(path.dirname(candidate))!==await fs.realpath(desktop))return null;
  const file=path.join(desktop,name);
  const meta=await fs.lstat(file,{bigint:true});
  if(!meta.isFile()||meta.isSymbolicLink())return null;
  return {file,name,key:[meta.dev,meta.ino,meta.birthtimeNs,meta.mtimeNs,meta.size].join('/')};
}

// All paths stay on the trusted side. The renderer can request a dialog
// and present a one-use impact ID, never name an arbitrary path for trash.
function createCannon({app,dialog,shell,screen},pet,globalActive=()=>true){
  let round=null;
  function pointShot(){
    if(!round?.fireworks||!globalActive())return;
    // Electron's cursor and snow overlay already use desktop-independent pixels.
    const {x,y}=screen.getCursorScreenPoint();
    pet.send('pet:cannon-point',{token:round.token,point:[x,y]});
  }
  function dropped(files){
    if(!round||round.fireworks||round.busy||round.approved)return;
    const n=id();
    round.drop={id:n,file:Array.isArray(files)&&files.length===1?files[0]:null};
    pet.send('pet:cannon-drop',{token:round.token,id:n});
  }
  async function act(op,token,ticket=0){
    if(!Number.isSafeInteger(token)||token<1)return cancel;
    if(op==='open'){
      round={token,busy:false};
      return {status:'open',aim:false};
    }
    if(!round||round.token!==token)return cancel;
    const r=round;
    if(op==='close'){round=null;return cancel}
    if(op==='disarm'){r.drop=r.approved=null;return cancel}
    if(op==='fireworks'){
      if(r.busy||r.approved)return cancel;
      r.drop=null;
      r.fireworks=ticket===1;
      return {status:'fireworks',enabled:r.fireworks,global:globalActive()};
    }
    if(r.fireworks)return cancel;
    if(op==='aim')return {status:'empty'};
    if(r.busy)return cancel;
    const visible=()=>r===round&&pet.win&&!pet.win.isDestroyed()&&pet.win.isVisible()&&!pet.win.isMinimized();
    if(!visible())return cancel;
    const desktop=app.getPath('desktop');
    r.busy=true;
    try{
      if(op==='impact'){
        const permit=r.approved;
        if(!permit||permit.id!==ticket)return cancel;
        r.approved=null;
        if(Date.now()-permit.time>12000)return error('瞄准已超时，请重选');
        const file=await inspect(desktop,permit.file);
        if(!file||permit.key!==file.key||!visible())return error(changed);
        await shell.trashItem(file.file);
        return {status:'recycled'};
      }
      let candidate;
      if(op==='drop')candidate=r.drop?.id===ticket?r.drop.file:null;
      else if(op==='pick'){
        const answer=await dialog.showOpenDialog(pet.win,{
          title:'果冻爪炮 · 选一个桌面文件',defaultPath:desktop,properties:['openFile','noResolveAliases','dontAddToRecent']
        });
        if(answer.canceled||!visible())return cancel;
        if(answer.filePaths.length===1)candidate=answer.filePaths[0];
      }else return cancel;
      r.drop=r.approved=null;
      const pending=await inspect(desktop,candidate);
      if(!pending)return error(single);
      if(!visible())return cancel;
      const answer=await dialog.showMessageBox(pet.win,{
        type:'question',title:'毛桃 · 果冻爪炮',message:'把这个桌面文件移入回收站？',
        detail:'「'+pending.name+'」\n爪弹命中时才会回收。',buttons:['取消','发射并回收'],defaultId:0,cancelId:0,noLink:true
      });
      if(answer.response!==1||!visible())return cancel;
      r.approved={...pending,id:id(),time:Date.now()};
      return {status:'ready',name:pending.name,id:r.approved.id};
    }catch{return error(op==='impact'?'未确认回收成功，请检查回收站':single)}
    finally{r.busy=false}
  }
  return {act,dropped,pointShot,cancel:()=>{round=null}};
}
module.exports={createCannon,inspect};

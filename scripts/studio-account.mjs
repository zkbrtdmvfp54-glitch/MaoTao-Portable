// Used exclusively by dist-web-studio. Same storage contract as the RPC, no credentials or network.
const users=[
  {id:'1fca0744-9af7-49de-a16a-9d56bb783975',nickname:'桃桃',avatar:0,publicId:'MT-LOCAL-A',handle:'peach'},
  {id:'7d056602-07b0-45bf-b006-3fb064ca5103',nickname:'星星',avatar:3,publicId:'MT-LOCAL-B',handle:'star'}
].map(u=>Object.freeze({...u,bio:'仅保存在本机，切换账户可分别试穿和收藏。'}));
const active='studio.profile.v1',skills='studio.skills.v1',watchers=new Set();
const me=()=>users[Number(localStorage.getItem(active)==='1')];
function notify(){for(const cb of watchers)cb(me())}
addEventListener('storage',e=>{if(e.key===active)notify()});
function key(owner){
  if(!owner||owner!==me().id)throw Error('本机账户已切换');
  return 'studio.locker.v1.'+owner;
}
function record(owner){
  return JSON.parse(localStorage.getItem(key(owner))||'null')||{revision:0,value:null,receipts:{}};
}
function library(){return JSON.parse(localStorage.getItem(skills)||'{}')}
const service=Object.freeze({
  preview:skills,enabled:true,restoring:'',onRestoreChange:()=>()=>{},
  getUser:me,ready:Promise.resolve(me()),refresh:async()=>me(),
  subscribe:fn=>{watchers.add(fn);return ()=>watchers.delete(fn)},
  deviceAccount:async()=>me().id,downloads:async()=>({items:[],publicId:me().publicId}),
  logout:async()=>{localStorage.setItem(active,me()===users[0]?'1':'0');notify()},
  lockerRead:async(owner,device)=>{
    const {revision,value,receipts}=record(owner);return {revision,value,receipt:receipts[device]??null};
  },
  lockerWrite:async(owner,device,revision,receipt,value)=>{
    const row=record(owner);
    if(row.receipts[device]===receipt)return {revision:row.revision,receipt};
    if(revision!==row.revision)return {revision:row.revision,conflict:true};
    row.revision++;row.receipts[device]=receipt;row.value=value;
    localStorage.setItem(key(owner),JSON.stringify(row));return {revision:row.revision,receipt};
  },
  gallery:async()=>[],
  post:async()=>{throw Error('本地试用期间不发布作品')},
  mySkills:async()=>({publicId:me().publicId,items:Object.entries(library()[me().id]||{}).map(([id,revision])=>({id,revision}))}),
  downloadSkill:async id=>{
    if(!['water','eyes','stretch','daily','breathe'].includes(id))throw Error('暂未开放');
    const all=library(),s=all[me().id]??={},revision=s[id]=(s[id]||0)+1;
    localStorage.setItem(skills,JSON.stringify(all));return {id,revision};
  }
});
export function createAccountService(){return service}
export const skillAccount={getUser:me,service,onChange:service.subscribe,ready:service.ready,preview:skills};

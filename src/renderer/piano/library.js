import { parseMidi, fileLimit } from './midi.js';
import { scores } from './scores.js';

const originals=[
  ['maybe','Maybe','m-malandro · 钢琴版'],
  ['sheng-dan-jie','圣诞结','陈奕迅 · 钢琴版',1],
  ['jue-bie-shu','诀别书','邓垚 · 钢琴版',1],
  ['do-you-remember','Do You Remember','m-malandro · 钢琴版'],
  ['mine-all-mine','Mine All Mine','m-malandro · 钢琴版'],
  ['elise','致爱丽丝','贝多芬'],
  ['moon','月光','德彪西'],
  ['gym','第一号裸体舞曲','萨蒂']
];
const dbName='maotao.piano.v1';
function localSongs(mode,task) {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(dbName,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('midi',{keyPath:'id'});
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('midi',mode);
      const result=task(tx.objectStore('midi'));
      tx.oncomplete=()=>{db.close();resolve(result.result);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  });
}
export async function loadLibrary(){
  const pieces=await Promise.all(originals.map(async([id,title,credit,melodyTrack])=>{
    try{
      const r=await fetch(new URL('./scores/'+id+'.mid',import.meta.url));
      if(!r.ok)return null;
      return parseMidi(await r.arrayBuffer(),id,title,credit,melodyTrack);
    }catch{return null;}
  }));
  let local=[];
  try{local=await localSongs('readonly',s=>s.getAll());}catch{}
  const extra=[];
  for(const row of local){
    try{extra.push({...parseMidi(row.bytes,row.id,row.title),local:true});}catch{}
  }
  return [...pieces.slice(0,1).filter(Boolean),...scores.slice(0,1),...pieces.slice(1).filter(Boolean),...scores.slice(1),...extra];
}
export async function importSong(file, library) {
  if(!/\.midi?$/i.test(file.name))throw Error('请选择 .mid 或 .midi 文件');
  if(file.size>fileLimit)throw Error('请使用 2 MB 以内的 MIDI 曲谱');
  const bytes=await file.arrayBuffer();
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  const id='local-'+Array.from(new Uint8Array(hash).slice(0,16),n=>n.toString(16).padStart(2,'0')).join('');
  const existing=library.find(s=>s.id===id);
  if(existing)return existing;
  if(library.filter(s=>s.local).length>=20)throw Error('本机曲库已满，请先移除不再使用的曲谱');
  const title=file.name.replace(/\.midi?$/i,'').trim().slice(0,70)||'未命名';
  const song=parseMidi(bytes,id,title);
  try{await localSongs('readwrite',s=>s.put({id,title,bytes}));}
  catch{throw Error('没有可用的本地存储空间');}
  return {...song,local:true};
}
export async function removeSong(score) {
  if(score.local)await localSongs('readwrite',s=>s.delete(score.id));
}

'use strict';
// Launch explicitly with node scripts/studio/server.cjs after prepare-studio.
// Never expose a source checkout or bind a non-loopback interface.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createSample}=require('./fixture.cjs');
const {localDate}=require('../../src/main/settings.js');
const bind='127.0.0.1',port=23230,host=bind+':'+port,origin='http://'+host;
const root=path.resolve(__dirname,'../../dist-web-studio'),delivery=path.resolve(__dirname,'../../../delivery');
const inject=new Set(['src/renderer/wardrobe.html','src/renderer/receipt/index.html','src/renderer/piano.html','src/renderer/bubbles.html','src/renderer/ride/index.html']);
const local=new Set(['index.html','index.css','lab.js','bridge.js']);
const media={
  '/pack.zip':'毛桃桌宠-2.3.0-本地体验版.zip',
  '/kitten.html':'随行小猫试玩.html',
  '/kitten.mp4':'随行小猫-动作与花色.mp4',
  '/fittings.mp4':'套装与手柄实机.mp4',
  '/art/runner.png':'art/runner.png','/art/bubbles.png':'art/bubbles.png','/art/piano.png':'art/piano.png'
};
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.gif':'image/gif','.ico':'image/x-icon','.mp4':'video/mp4','.zip':'application/zip','.woff':'font/woff','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.ttf':'font/ttf','.otf':'font/otf','.bin':'application/octet-stream','.glb':'model/gltf-binary'};
const baseCsp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";
let sample=createSample();
function reply(res,code,body='',type='text/plain; charset=utf-8'){
  res.writeHead(code,{'Content-Type':type,'Content-Length':Buffer.byteLength(body)});res.end(body);
}
const json=(res,code,data)=>reply(res,code,JSON.stringify(data),mime['.json']);
async function answer(req,res){
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','SAMEORIGIN');
  res.setHeader('Cache-Control','no-store');
  if(req.headers.host!==host||req.socket.remoteAddress!==bind)return reply(res,403);
  const raw=req.url.split('?')[0],url=decodeURIComponent(raw);
  if(!url.startsWith('/')||url.includes('\\')||url.includes('\0')||url.includes(':')||url.split('/').some(k=>k.startsWith('.')))return reply(res,400);
  if(url==='/lab/sandbox'){
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return reply(res,403);
    let body='';req.setEncoding('utf8');
    for await(const chunk of req){body+=chunk;if(body.length>4096)return reply(res,413)}
    try{
      const {op,args}=JSON.parse(body);
      if(sample.day!==localDate())sample=createSample();
      return json(res,200,sample.act(op,args));
    }catch(e){return json(res,400,{message:String(e.message||'体验操作失败').slice(0,88)})}
  }
  if(!['GET','HEAD'].includes(req.method))return reply(res,405);
  if(url==='/lab/ready')return json(res,200,{studio:'maotao-local-230',version:'2.3.0'});
  if(url==='/favicon.ico')return reply(res,204);
  const name=url==='/'?'index.html':url.slice(1);
  let dir,file;
  if(Object.hasOwn(media,url)){dir=delivery;file=media[url]}
  else if(local.has(name)){dir=__dirname;file=name}
  else if(/^(assets\/pet\/|src\/(renderer\/|wok\/|[a-zA-Z0-9.-]+\.(js|json)$))/.test(name)){
    if(name.endsWith('.html')&&!inject.has(name))return reply(res,404);
    dir=root;file=name;
  }else return reply(res,404);
  const ext=path.extname(file).toLowerCase(),type=mime[ext];
  if(!type)return reply(res,404);
  const target=path.resolve(dir,file);
  if(!target.startsWith(dir+path.sep))return reply(res,403);
  let stat;
  try{
    const real=await fs.promises.realpath(target);
    if(!real.startsWith(await fs.promises.realpath(dir)+path.sep))return reply(res,403);
    stat=await fs.promises.stat(real);if(!stat.isFile())throw Error();
  }catch{return reply(res,404)}
  if(ext==='.html'&&url!=='/kitten.html')res.setHeader('Content-Security-Policy',baseCsp);
  if(url==='/kitten.html')res.setHeader('Content-Security-Policy',baseCsp.replace("script-src 'self'","script-src 'self' 'unsafe-inline'"));
  if(inject.has(file)){
    const page=await fs.promises.readFile(target,'utf8');
    return reply(res,200,page.replace('</head>','<script src="/bridge.js"></script></head>'),type);
  }
  if(ext==='.zip')res.setHeader('Content-Disposition','attachment; filename="MaoTao-2.3.0-Local.zip"');
  let start=0,end=stat.size-1,status=200;
  if(req.headers.range){
    const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
    if(!match)return reply(res,416);
    start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]));
    if(start>end||start<0)return reply(res,416);
    status=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+stat.size);
  }
  if(['.png','.webp','.woff2'].includes(ext))res.setHeader('Cache-Control','private,max-age=180');
  res.writeHead(status,{'Content-Type':type,'Content-Length':end-start+1,'Accept-Ranges':'bytes'});
  if(req.method==='HEAD'||!stat.size){res.end();return}
  const stream=fs.createReadStream(target,{start,end});
  res.once('close',()=>stream.destroy());
  stream.on('error',()=>res.destroy());stream.pipe(res);
}
if(require.main===module){
  if(!fs.existsSync(path.join(root,'src/renderer/wardrobe.html')))throw new Error('Run node scripts/prepare-studio.cjs first');
  const server=http.createServer((req,res)=>answer(req,res).catch(()=>res.headersSent?res.destroy():reply(res,400)));
  server.listen(port,bind,()=>console.log('MAOTAO studio · '+origin));
}
module.exports={answer,port,bind};

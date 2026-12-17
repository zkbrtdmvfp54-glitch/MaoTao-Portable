// Usage: node scripts/sync-shop-demo.cjs <desktop checkout> [--check]
// Export only the offline 3D components and menu data, never the native IPC,
// wallet, input listener or desktop settings. The site supplies its own cat.
const fs=require('node:fs');
const path=require('node:path');
if(!process.argv[2])throw Error('Supply a desktop source directory');
const src=path.resolve(process.argv[2],'src');
const out=path.resolve(__dirname,'../docs/demo/kitchen');
const check=process.argv.includes('--check');
if(!check)fs.mkdirSync(out,{recursive:true});
function put(name,relative) {
  const file=path.join(out,name);
  const bytes=fs.readFileSync(path.join(src,relative));
  const output=name.endsWith('.webp')?bytes:Buffer.from(bytes.toString('utf8')
    .replace(/\r\n/g,'\n').replaceAll('../fishing/shapes.js','../fishing/fishing/shapes.js')
    .replaceAll("'../scene-cat.js'","'../scene-cat.js?v=226'")
    .replaceAll("'./bistro.js'","'./bistro.js?v=226'"));
  if(check){
    const present=fs.readFileSync(file);
    if(!output.equals(present)&&(!name.endsWith('.webp')?output.toString()!==present.toString().replace(/\r\n/g,'\n'):true))
      throw Error('Out of date demo asset: '+name);
  }else fs.writeFileSync(file,output);
}
for(const name of ['round.js','catalog.js','catalog.css','bistro.js','cafe.js','craft.js','food.js','meat.js',
  'wok.js','toppings.js','stage.js','product.js','coffee.json','sound.js'])put(name,'renderer/kitchen/'+name);
put('wok-recipes.json','wok/wok-recipes.json');
for(const name of ['coffee-menu.webp','wok-menu.webp'])put(name,'renderer/wardrobe-assets/'+name);
console.log(check?'Shop demo up to date':'Shop demo synced');

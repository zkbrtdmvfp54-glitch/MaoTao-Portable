// Optional asset build: Node + playwright-core + Chrome. No runtime network or browser dependency.
// node scripts/render-wardrobe.cjs [head|neck|desk|studio|mouse|gamepad|mug|fish|coat]
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'../src/renderer');
const folder = path.join(root,'wardrobe-assets');
async function main() {
  fs.mkdirSync(folder,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--allow-file-access-from-files']});
  try {
    const page=await browser.newPage({viewport:{width:900,height:640}, reducedMotion:'reduce'});
    page.on('pageerror', e=>{console.error(e.message);process.exitCode=1});
    await page.goto(pathToFileURL(path.join(root,'wardrobe.html')).href);
    const kinds=await page.evaluate(async()=>{
      const {CATALOG}=await import('./wardrobe-catalog.js');
      const {setProduct,poses}=await import('./desk-preview.js');
      const host=document.createElement('div');
      host.style='position:fixed;width:480px;height:480px;left:0;top:0;';
      document.body.replaceChildren(host);
      const product=createCat(host,{previewOnly:true,previewPaused:true,accessory:'none'});
      const cat=createCat(host,{previewOnly:true,coat:'silvertabby',furLength:'short',accessory:'none'});
      window.thumbnail=async(slot,id,full)=>{
        const cv=document.createElement('canvas');cv.width=330;cv.height=198;
        const ctx=cv.getContext('2d');
        if (poses[slot]) {
          product.design.clear(product);
          setProduct(product,slot,id,{numpad:full});
          const [yaw,pitch]=poses[slot];
          const canvas=product.renderProduct(slot,cv.width,cv.height,yaw,pitch,slot==='desk'?1.04:1.01);
          ctx.drawImage(canvas,0,0);
        } else {
          if(slot==='coat') cat.setOptions({coat:id,furLength:'auto',accessory:'none',neckAccessory:'none'});
          else cat.setOptions({accessory:slot==='head'?id:'none',neckAccessory:slot==='neck'?id:'none'});
          cat.setOrbitYaw(slot==='neck' && id.includes('wing') ? .55:0);
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
          const {head,S}=cat.getWokContext();
          head.rotation.set(0,0,0); S.lidDir=0; S.blinkAt=Infinity;
          cat.renderNow();
          const source=host.querySelectorAll('canvas')[1];
          if(slot==='coat') {
            cv.width=cv.height=144;
            ctx.drawImage(source,121,40,230,230,0,0,144,144);
          } else if (slot==='head') ctx.drawImage(source,31,6,406,244,0,0,330,198);
          else ctx.drawImage(source,0,58,480,288,0,0,330,198);
        }
        return cv.toDataURL('image/webp',.95).split(',')[1];
      };
      return {...Object.fromEntries(Object.entries(CATALOG).map(([k,items])=>[k,items.map(it=>it.id)])),coat:cat.coats};
    });
    const selected=process.argv.slice(2);
    if (!selected.length || selected.includes('fish')) {
      const data=await page.evaluate(require('./fish-token.cjs'));
      fs.writeFileSync(path.join(folder,'fish-token.webp'),Buffer.from(data,'base64'));
    }
    for (const [slot,ids] of Object.entries(kinds)) {
      if(slot==='rod') continue; // Baked with the real models in render-fishing.cjs.
      const subset=selected.length && !selected.includes(slot)
        ? ids.filter(id=>slot==='desk' && selected.includes('studio') && id.startsWith('studio-')) : ids;
      if (!subset.length) continue;
      for(const id of subset) for(const full of slot==='desk'?[false,true]:[false]){
        const data=await page.evaluate(args=>window.thumbnail(...args),[slot,id,full]);
        const file=path.join(folder,slot+'-'+id+(full?'-104':'')+'.webp');
        fs.writeFileSync(file,Buffer.from(data,'base64'));
      }
      console.log(slot,subset.length);
    }
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});

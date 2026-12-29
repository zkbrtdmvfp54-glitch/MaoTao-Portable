// Optional asset build: Node + playwright-core + Chrome. No runtime network or browser dependency.
// node scripts/render-wardrobe.cjs [sets|face|wing|head|neck|desk|studio|mouse|gamepad|mug|fish|coat|knits|street|tail|species|collectibles|ornaments|wand|cannon]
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
    const sets=require('../src/renderer/wardrobe-sets.json');
    const kinds=await page.evaluate(async(sets)=>{
      const {CATALOG}=await import('./wardrobe-catalog.js');
      const {setProduct,poses}=await import('./desk-preview.js');
      const host=document.createElement('div');
      host.style='position:fixed;width:480px;height:480px;left:0;top:0;';
      document.body.replaceChildren(host);
      const product=createCat(host,{previewOnly:true,previewPaused:true,accessory:'none'});
      const cat=createCat(host,{previewOnly:true,coat:'silvertabby',furLength:'short',accessory:'none'});
      const {drawFeather}=await import('./pet/Feather.js');
      window.wandCard=async()=>{
        const {S,head,THREE}=cat.getWokContext();
        cat.setOptions({coat:'orange',eyeStyle:'star',accessory:'none',neckAccessory:'none',mouthAccessory:'none',ambientEffect:'none'});
        cat.setOrbitYaw(.27);
        const pose={L:new THREE.Vector3(-.28,.13,.67),R:new THREE.Vector3(1.15,1.67,1.12),step(){},place(){},
          shift:0,hop:0,crouch:0,lean:-.05,lick:0,anger:0,turn:.13,nod:-.1,tilt:.1,gazeX:.76,gazeY:.44,tailBeat:0,blink:false,content:false};
        cat.setPlayPose(pose);
        S.blinkAt=Infinity;
        await new Promise(done=>setTimeout(done,310));
        head.rotation.z=.108;
        cat.renderNow();
        const cv=document.createElement('canvas');cv.width=512;cv.height=384;
        const g=cv.getContext('2d');
        g.imageSmoothingQuality='high';
        g.drawImage(host.querySelectorAll('canvas')[1],-32,-34,478,478);
        g.translate(392,28);g.scale(3.18,3.18);drawFeather(g,-8,42,1);
        cat.setPlayPose(null);
        return cv.toDataURL('image/webp',.95).split(',')[1];
      };
      window.cannonCard=async()=>{
        const {CannonSession}=await import('./pet/Cannon.js');
        const {cannonMotion}=await import('./pet/CannonModel.js');
        const {drawJelly}=await import('./pet/JellyPaw.js');
        const rig=cat.getWokContext();
        const session=new CannonSession(null,true);
        const pose=cannonMotion(rig,session);
        cat.setOptions({coat:'silvertabby',eyeStyle:'star',accessory:'none',neckAccessory:'none',mouthAccessory:'none',ambientEffect:'none'});
        cat.setOrbitYaw(0);
        cat.setPlayPose(pose);
        rig.S.blinkAt=Infinity;
        await new Promise(done=>setTimeout(done,610));
        rig.camera.zoom*=.683;rig.camera.updateProjectionMatrix();
        cat.renderNow();
        const cv=document.createElement('canvas');cv.width=512;cv.height=384;
        const g=cv.getContext('2d');
        g.imageSmoothingQuality='high';
        g.drawImage(host.querySelectorAll('canvas')[1],-16,9,475,475);
        drawJelly(g,374,112,.2,.24,1,2.16);
        cat.setPlayPose(null);pose.dispose();session.close();
        return cv.toDataURL('image/webp',.95).split(',')[1];
      };
      window.thumbnail=async(slot,id,full,model)=>{
        const cv=document.createElement('canvas');cv.width=330;cv.height=198;
        const ctx=cv.getContext('2d');
        if (poses[slot]) {
          product.design.clear(product);
          setProduct(product,slot,id,{numpad:full});
          const [yaw,pitch]=poses[slot];
          const canvas=product.renderProduct(slot,cv.width,cv.height,yaw,pitch,slot==='desk'?1.04:1.01);
          ctx.drawImage(canvas,0,0);
        } else {
          const fields={head:'accessory',neck:'neckAccessory',face:'faceAccessory',wing:'wingAccessory',mouth:'mouthAccessory',tail:'tailAccessory',aura:'ambientEffect'};
          if(slot==='sets'||slot==='coat'){
            const look=Object.fromEntries(Object.values(fields).map(f=>[f,'none']));
            if(slot==='sets')for(const key of sets.find(x=>x.id===id).parts){
              const [group,part]=key.split(':');look[fields[group]]=part;
            }
            cat.setOptions({...look,coat:slot==='coat'?id:model||'silvertabby',furLength:'auto'});
          }
          else cat.setOptions({furLength:"auto",coat:model||window.MaoAnimals?.coats[window.MaoAnimals?.studio.indexOf(id.replace(/-wrap$/,''))]?.id||'silvertabby',accessory:slot==='head'?id:'none',neckAccessory:slot==='neck'?id:'none',
            faceAccessory:slot==='face'?id:'none',wingAccessory:slot==='wing'?id:'none',
            mouthAccessory:slot==='mouth'?id:'none',tailAccessory:slot==='tail'?id:'none',ambientEffect:slot==='aura'?id:'none'});
          const bag=slot==='neck' && id.startsWith('bag-');
          cat.setOrbitYaw(slot==='wing'?2.55:slot==='tail'?(model?-.588:-.112):bag?-.37:slot==='neck' && id.includes('wing') ? .55:0);
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
          const {head,S}=cat.getWokContext();
          head.rotation.set(0,0,0); S.lidDir=0; S.blinkAt=Infinity;
          cat.renderNow();
          const source=host.querySelectorAll('canvas')[1];
          if(slot==='coat') {
            cv.width=cv.height=144;
            if(id==='grey-rabbit')ctx.drawImage(source,102,2,276,276,0,0,144,144);
            else if(window.MaoAnimals?.ids.includes(id))ctx.drawImage(source,119,id==='hamster'?117:72,242,242,0,0,144,144);
            else ctx.drawImage(source,121,40,230,230,0,0,144,144);
          } else if(slot==='sets'){
            cv.width=cv.height=360;
            ctx.drawImage(source,4,0,472,472,0,0,360,360);
            const layer=host.querySelector('.maotao-aura');
            if(layer?.width&&layer?.height)ctx.drawImage(layer,layer.width/120,0,layer.width*472/480,layer.height*472/480,0,0,360,360);
          } else if(slot==='face'){
            ctx.drawImage(source,98,model==='hamster'?143:model?114:85,284,170,0,0,330,198);
          } else if(slot==='wing'){
            ctx.drawImage(source,0,77,480,288,0,0,330,198);
          } else if(slot==='tail'){
            ctx.drawImage(source,model?212:243,model?168:140,model?268:226,model?161:136,0,0,330,198);
          } else if(slot==='mouth')ctx.drawImage(source,120,model==='hamster'?156:model?128:103,240,144,0,0,330,198);
          else if(slot==='neck'&&id.startsWith('street-'))ctx.drawImage(source,95,model==='hamster'?209:model?192:176,290,174,0,0,330,198);
          else if(bag)ctx.drawImage(source,145,214,250,150,0,0,330,198);
          else if(slot==='aura'){
            const layer=host.querySelector('.maotao-aura');
            ctx.drawImage(source,0,8,480,350,29,0,272,198);
            if(layer && layer.width && layer.height)
              ctx.drawImage(layer,0,layer.height/60,layer.width,layer.height*350/480,29,0,272,198);
          } else if (slot==='head') ctx.drawImage(source,31,model==='hamster'||id==='buddy-bloom'?63:6,406,244,0,0,330,198);
          else ctx.drawImage(source,0,58,480,288,0,0,330,198);
        }
        return cv.toDataURL('image/webp',.95).split(',')[1];
      };
      return {...Object.fromEntries(Object.entries(CATALOG).map(([k,items])=>[k,items.map(it=>it.id)])),coat:cat.coats,sets:sets.map(it=>it.id)};
    },sets);
    const selected=process.argv.slice(2),species=require('../src/renderer/pet-closets.json');
    if (!selected.length || selected.includes('fish')) {
      const data=await page.evaluate(require('./fish-token.cjs'));
      fs.writeFileSync(path.join(folder,'fish-token.webp'),Buffer.from(data,'base64'));
    }
    const figures=await page.evaluate(()=>Object.keys(window.MaoCollectibles.desk));
    for (const [slot,ids] of Object.entries(kinds)) {
      if(slot==='rod') continue; // Baked with the real models in render-fishing.cjs.
      const subset=selected.length && !selected.includes(slot)
        ? ids.filter(id=>selected.includes('species')&&(slot==='coat'&&Object.hasOwn(species,id)||id.startsWith('buddy-'))||
          selected.includes('street') && (slot==='tail'||id.startsWith('street-')||id.startsWith('parade-')) ||
          selected.includes('knits') && id.startsWith('knit-') || slot==='desk' && selected.includes('studio') && id.startsWith('studio-') ||
          selected.includes('ornaments') && (slot==='mug' && figures.includes(id) || slot==='aura' && id!=='none' ||
            slot==='neck' && ['bag-lamb','bag-chefmouse'].includes(id)) ||
          selected.includes('collectibles') && (slot==='mug' && figures.includes(id) ||
             slot==='neck' && id.startsWith('bag-') || slot==='mouth' || slot==='aura')) : ids;
      if (!subset.length) continue;
      for(const id of subset) for(const full of slot==='desk'?[false,true]:[false]){
        const data=await page.evaluate(args=>window.thumbnail(...args),[slot,id,full]);
        const file=path.join(folder,slot+'-'+id+(full?'-104':'')+'.webp');
        fs.writeFileSync(file,Buffer.from(data,'base64'));
      }
      console.log(slot,subset.length);
    }
    if(!selected.length || selected.includes('species')){
      for(const [pet,book] of Object.entries(species)){
        for(const set of sets) {
          if(!set.parts.every(key=>{const [slot,id]=key.split(':');return !book[slot]||book[slot].includes(id)}))continue;
          const data=await page.evaluate(args=>window.thumbnail(...args),['sets',set.id,false,pet]);
          fs.writeFileSync(path.join(folder,[pet,'sets',set.id].join('-')+'.webp'),Buffer.from(data,'base64'));
        }
        for(const slot of ['head','neck','mouth','tail','face','wing']){
          if(!book[slot]?.length)continue;
          for(const id of ['none',...book[slot]]){
            if(id.startsWith('buddy-'))continue;
            const data=await page.evaluate(args=>window.thumbnail(...args),[slot,id,false,pet]);
            fs.writeFileSync(path.join(folder,[pet,slot,id].join('-')+'.webp'),Buffer.from(data,'base64'));
          }
        }
        console.log('专属试戴',pet);
      }
    }
    if(!selected.length || selected.includes('wand') || selected.includes('collectibles')){
      const data=await page.evaluate(()=>window.wandCard());
      fs.writeFileSync(path.join(root,'skills/art/wand.webp'),Buffer.from(data,'base64'));
    }
    if(!selected.length || selected.includes('cannon')){
      const data=await page.evaluate(()=>window.cannonCard());
      fs.writeFileSync(path.join(root,'skills/art/cannon.webp'),Buffer.from(data,'base64'));
    }
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});

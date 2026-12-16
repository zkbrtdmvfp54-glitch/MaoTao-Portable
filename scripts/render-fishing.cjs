// Optional offline thumbnails, generated directly from the in-game meshes.
// Run with playwright-core and Chrome installed. "rod" bakes only the rods.
const { chromium }=require('playwright-core');
const { pathToFileURL }=require('node:url');
const fs=require('node:fs');
const path=require('node:path');
async function main() {
  const root=path.resolve(__dirname,'../src/renderer');
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--allow-file-access-from-files']});
  try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    page.on('pageerror',e=>{console.error(e.message);process.exitCode=1;});
    await page.goto(pathToFileURL(path.join(root,'wardrobe.html')).href);
    const files=await page.evaluate(async rodOnly=>{
      const {productStage}=await import('./fishing/turntable.js');
      const {SPECIES_IDS}=await import('./fishing-catalog.js');
      const {RODS}=await import('./fishing/rods.js');
      const stage=productStage();
      const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
      const src=renderer.domElement;
      const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
      function paint(item,x,y,w,h) {
        stage.set(item);
        stage.render(renderer,w,h,.23);
        ctx.drawImage(src,x,y,w,h);
      }
      const output={};
      cv.width=480;cv.height=288;renderer.setSize(960,576);
      for (const rod of RODS) {
        ctx.clearRect(0,0,cv.width,cv.height);
        paint(rod,0,0,cv.width,cv.height);
        output['rod-'+rod.id]=cv.toDataURL('image/webp',.965);
      }
      if (!rodOnly) {
        if(SPECIES_IDS.length!==126)throw Error('Update fish sheet dimensions');
        const cell=112;
        cv.width=14*cell;cv.height=9*cell;renderer.setSize(2*cell,2*cell);
        for(const variant of ['normal','shiny','chromatic']) {
          ctx.clearRect(0,0,cv.width,cv.height);
          SPECIES_IDS.forEach((speciesId,i)=>paint({speciesId,variant},(i%14)*cell,Math.floor(i/14)*cell,cell,cell));
          output['fishing-'+variant]=cv.toDataURL('image/webp',.938);
        }
      }
      stage.dispose();renderer.dispose();
      return output;
    },process.argv[2]==='rod');
    for(const [name,data] of Object.entries(files)) {
      if (!data.startsWith('data:image/webp;base64,'))throw Error('WebP not available');
      const bytes=Buffer.from(data.split(',')[1],'base64');
      if(bytes.length<1250)throw Error('Incomplete preview '+name);
      fs.writeFileSync(path.join(root,'wardrobe-assets',name+'.webp'),bytes);
      console.log(name,bytes.length);
    }
  } finally { await browser.close(); }
}
main().catch(err=>{console.error(err);process.exitCode=1;});

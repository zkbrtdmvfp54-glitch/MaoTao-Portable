// Run after changing the menu or meshes. Chrome and playwright-core are
// developer tools only. The two atlases ship with the offline desktop app.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'../src/renderer');

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:[
    '--allow-file-access-from-files','--enable-unsafe-swiftshader'
  ]});
  try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    await page.goto(pathToFileURL(path.join(root,'wardrobe.html')).href);
    for(const mode of ['wok','coffee']){
      const {recipes}=require(mode==='wok'?'../src/wok/wok-recipes.json':'../src/renderer/kitchen/coffee.json');
      const data=await page.evaluate(async({mode,recipes})=>{
        const {group,disposeTree}=await import('./fishing/shapes.js');
        const {food}=await import('./kitchen/food.js');
        const {drink}=await import('./kitchen/cafe.js');
        const {Round}=await import('./kitchen/round.js');
        const coffee=mode==='coffee',cell=112,half=coffee?.743:.972;
        const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
        cv.width=5*cell;cv.height=cell*Math.ceil(recipes.length/5);
        const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
        renderer.setSize(3*cell,3*cell);
        const scene=new THREE.Scene(),mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
        const camera=new THREE.OrthographicCamera(-half,half,half,-half,.05,16);
        const focus=coffee?.31:.103;
        camera.position.set(.522,focus+4.78,coffee?3.989:3.539);
        camera.lookAt(0,focus,0);
        for(const [i,recipe] of recipes.entries()){
          const item=group(scene);
          if(coffee) {
            const {water,foam,art}=drink(item,mat,recipe);
            water.position.y=.561;foam.position.y=.565;art.position.y=.573;
          }else{
            const round=new Round(mode,recipe);
            round.phase=3;
            food(item,mat,recipe)(round,0);
          }
          renderer.render(scene,camera);
          const x=i%5*cell,y=Math.floor(i/5)*cell;
          ctx.drawImage(renderer.domElement,x,y,cell,cell);
          if(ctx.getImageData(x+cell/2,y+cell/2,1,1).data[3]<245)
            throw Error('Invalid thumbnail '+recipe.id);
          disposeTree(item);
        }
        mat.dispose();renderer.dispose();
        return cv.toDataURL('image/webp',.956);
      },{mode,recipes});
      if(!data.startsWith('data:image/webp;base64,'))throw Error('Missing WebP encoder');
      const bytes=Buffer.from(data.split(',')[1],'base64');
      fs.writeFileSync(path.join(root,'wardrobe-assets',mode+'-menu.webp'),bytes);
      console.log(mode,recipes.length,bytes.length);
    }
  } finally {await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;});

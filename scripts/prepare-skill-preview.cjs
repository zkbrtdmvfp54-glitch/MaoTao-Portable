// Use only with tauri.skills-preview.conf.json. Keep the production tree
// intact and make the gallery and the desktop share a local, offline receipt store.
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const site=process.env.MAOTAO_SKILLS_SITE;
if(!site||!fs.existsSync(path.join(site,'skills.html')))throw Error('Set MAOTAO_SKILLS_SITE to the website docs directory');
const read=p=>fs.readFileSync(p,'utf8').replaceAll('\r','');
const web=p=>read(path.join(site,p));
if(web('demo/skill-catalog.js')!==read(path.join(root,'src/renderer/skills/catalog.js')))throw Error('Website and desktop catalogues differ');
const out=path.join(root,'dist-web-skills'),preview=path.join(out,'skill-preview');
execFileSync(process.execPath,[path.join(__dirname,'prepare-web.cjs'),'--skills-preview'],{stdio:'inherit'});
for(const file of ['skills.html','plaza.css','skills.css','demo/auth.css','demo/skills.js','demo/skill-catalog.js',
  ...['65.mp3','LICENSE.txt','README.md',...['water','stretch','eyes','daily','breathe','coffee','fishing','wok','piano'].map(i=>i+'.webp')].map(f=>'skills-art/'+f)]){
  const target=path.join(preview,file);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(path.join(site,file),target);
}
const mock=read(path.join(__dirname,'skills-preview-account.js'));
fs.writeFileSync(path.join(out,'src/renderer/skills/account.js'),mock);
fs.writeFileSync(path.join(preview,'demo/auth.js'),mock);

if(process.env.MAOTAO_SKILLS_HTML){
  // Standalone, double-clickable preview. Do not load or cache any live account.
  const imageMap=Object.fromEntries(fs.readdirSync(path.join(preview,'skills-art')).filter(f=>f.endsWith('.webp')).map(f=>[
    path.basename(f,'.webp'),'data:image/webp;base64,'+fs.readFileSync(path.join(preview,'skills-art',f)).toString('base64')
  ]));
  const mp3='data:audio/mpeg;base64,'+fs.readFileSync(path.join(preview,'skills-art/65.mp3')).toString('base64');
  const source=web('demo/skills.js').replace(/^import .*$/gm,'')
    .replace('skills-art/65.mp3',mp3)
    .replace("skills-art/'+def.id+'.webp","'+imageMap[def.id]+'");
  const code='const imageMap='+JSON.stringify(imageMap)+';\n'+mock.replace('export { skillAccount as MaoAuth };','const MaoAuth=skillAccount;')+
    '\n'+web('demo/skill-catalog.js')+'\n'+source;
  const page=web('skills.html').replaceAll('skills-art/piano.webp',imageMap.piano)
    .replace(/<link rel="stylesheet" href="\.\/([^"?]+)(?:\?[^"]+)?">/g,(_,file)=>'<style>'+web(file)+'</style>')
    .replace(/<script type="module" src=".*?"><\/script>/,()=>'<script type="module">'+code+'</script>');
  fs.writeFileSync(process.env.MAOTAO_SKILLS_HTML,page);
}

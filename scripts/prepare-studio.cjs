// The test-only account is never bundled by prepare-web or the production build.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'dist-web-studio');
const file=(...parts)=>path.join(out,'src','renderer',...parts);
process.argv.push('--studio-preview');
require('./prepare-web.cjs');
function change(name,edits){
  let result=fs.readFileSync(file(name),'utf8').replaceAll('\r','');
  for(const [from,to] of edits){
    const edited=result.replace(from,()=>to);
    if(edited===result)throw Error('Update test-only override '+name+': '+from);
    result=edited;
  }
  fs.writeFileSync(file(name),result);
}
fs.copyFileSync(path.join(__dirname,'studio-account.mjs'),file('account-service.js'));
change('auth.js',[
  ['getUser,ready,service,openModal,openAccount,','getUser,ready,service,preview:service.preview,openModal,openAccount,'],
  [/function openModal\([\s\S]*?\nfunction requireAuth/, 'function openModal(){openAccount()}\nfunction requireAuth'],
  [/function openAccount\([\s\S]*?\nfunction editProfile/, `function openAccount(){
  frame('本机体验账户',\`
    <div class="mt-owner"><span class="mt-face"></span><div><strong class="mt-nick"></strong><span class="mt-id"></span><span class="mt-id mt-login"></span></div></div>
    <p class="mt-bio"></p>
    <button class="mt-primary" id="mt-signout"></button>
    <div id="mt-device"></div>\`)
  renderProfile(getUser())
  const button=$('#mt-signout')
  button.textContent='切换到'+(getUser().handle==='peach'?'星星':'桃桃')+'的测试账户'
  button.onclick=async()=>{button.disabled=true;await service.logout();modal.close()}
  if(deviceTools){
    $('#mt-device').append(deviceTools);deviceTools.hidden=false;deviceTools.open=true
    callbacks.device?.()
  }
}
function editProfile`]
]);
// This portable build should never solicit privileges or offer a startup task.
change('console.js', [
  [/  \/\/ Admin banner[\s\S]*?  \/\/ Action strip/, '  // Action strip']
]);
change('console.html', [
  ['<strong>开机自动启动</strong>', '<strong>开机自动启动</strong><small>本机体验版不修改系统启动项</small>'],
  ['id="chk-autostart"','id="chk-autostart" disabled']
]);
change('menu.html',[
  ['账号同步与版本','本机模拟同步与版本'],
  ['同步小鱼干、衣柜、成就和关卡成绩。复盘记录及创作草稿仅保存在本机。','此处仅演练账户切换和资源同步，不连接正式服务器。'],
  ['登录电脑时让咪来报到','测试版不修改开机启动'],
  ['id="sys-boot"','id="sys-boot" disabled']
]);
fs.mkdirSync(path.join(out,'skill-preview'),{recursive:true});
fs.copyFileSync(path.join(__dirname,'studio-skills.html'),path.join(out,'skill-preview','skills.html'));
// Build the loopback comparison from the same desktop entry (no Tauri bridge).
// Read defaults from an intentionally impossible directory, never a user profile.
const { SettingsStore }=require('../src/main/settings.js');
const desk=fs.readFileSync(file('index.html'),'utf8');
const markup=desk.split('<body>')[1].split('<script')[0].trim();
const libs=Array.from(desk.matchAll(/<script src="([^"]+)"/g),m=>m[1]).filter(f=>!f.endsWith('tauri-bridge.js'));
if(!markup.includes('id="pet-scene"') || !libs.some(f=>f.endsWith('7paws.js')))throw Error('Update desktop fixture');
const initial=new SettingsStore(__filename).prefs;
const fixture={markup,libs,initial};
fs.writeFileSync(file('studio-compare.js'),'const fixture='+JSON.stringify(fixture)+';\n'+
   fs.readFileSync(path.join(__dirname,'studio/compare.js'),'utf8'));
console.log('Isolated MAOTAO Studio · local profiles · offline update rehearsal');

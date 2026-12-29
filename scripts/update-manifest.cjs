'use strict';
// Run on the release runner after the installers have passed their tests.
// The application embeds MAOTAO_UPDATER_PUBLIC_KEY at compile time.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const repository='zkbrtdmvfp54-glitch/MaoTao-Portable';
function files(version){
  if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Release version must be stable');
  return {
    'windows-x86_64':'MAOTAO-Setup-'+version+'-x64.exe',
    'darwin-aarch64':'MAOTAO-macOS-'+version+'-arm64.app.tar.gz',
    'darwin-x86_64':'MAOTAO-macOS-'+version+'-x64.app.tar.gz',
    'linux-x86_64':'MAOTAO-Kylin-'+version+'-x64.AppImage'
  };
}
function manifest(version,getSignature,now=new Date()){
  const platforms={};
  for(const [id,name] of Object.entries(files(version))){
    const signature=getSignature(name).trim();
    const lines=Buffer.from(signature,'base64').toString('utf8').split(/\r?\n/);
    if(!/^trusted comment: /.test(lines[2])||!lines[2].split('\t').includes('version:'+version)){
      throw Error(name+' is not bound to the requested version');
    }
    platforms[id]={signature,url:'https://github.com/'+repository+'/releases/download/v'+version+'/'+name};
  }
  const notes=process.env.MAOTAO_RELEASE_SUMMARY||(
    version==='2.3.2'?'快捷菜单和「全部设置 → 鼠标指针」新增小牧场入口。打开 MaoTao Cursor 官网，在线试玩小羊指针、换装和羊圈。':
    version==='2.3.1'?'随行小猫不再因长按鼠标或拖动文件而生成毛线球。试玩区仍可推球。':
    version==='2.3.0'?'随行小猫、穿搭套装与立体成就徽章\n新增多场景跑酷、泡泡消与钢琴关卡\n改善显卡兼容和账号资源同步':'包含体验改进和问题修复。');
  return {version,notes,pub_date:now.toISOString(),platforms};
}
module.exports={files,manifest};

if(require.main===module){
  const root=path.resolve(process.argv[2]||'release-files');
  const version=require('../package.json').version;
  const key=process.env.MAOTAO_UPDATER_PUBLIC_KEY?.trim();
  if(!key||!process.env.TAURI_SIGNING_PRIVATE_KEY)throw Error('Release signing not configured');
  const testKey=fs.readFileSync(path.resolve(__dirname,'../src-tauri/fixtures/example.public'),'utf8').trim();
  if(key===testKey)throw Error('The preview key cannot sign public releases');
  const temp=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP||path.dirname(root),'maotao-verify-'));
  const pub=path.join(temp,'verify.pub');
  fs.writeFileSync(pub,Buffer.from(key,'base64'));
  const output=manifest(version,name=>{
    const target=path.join(root,name);
    if(!fs.statSync(target).isFile())throw Error('Missing '+name);
    execFileSync('tauri',['signer','sign','--app-version',version,target],{stdio:'inherit'});
    const signature=fs.readFileSync(target+'.sig','utf8').trim();
    const detached=path.join(temp,name+'.minisig');
    fs.writeFileSync(detached,Buffer.from(signature,'base64'));
    execFileSync('minisign',['-V','-m',target,'-p',pub,'-x',detached],{stdio:'inherit'});
    return signature;
  });
  fs.writeFileSync(path.join(root,'latest.json'),JSON.stringify(output,null,2)+'\n');
}

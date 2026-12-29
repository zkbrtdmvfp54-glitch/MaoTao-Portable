import { build } from 'esbuild'
import { readFileSync, mkdirSync, copyFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const base=dirname(fileURLToPath(import.meta.url))
const src=resolve(base,'../../src/renderer')
const vendor=resolve(src,'vendor')
const pkg=JSON.parse(readFileSync(resolve(base,'node_modules/@supabase/auth-js/package.json'),'utf8'))
mkdirSync(vendor,{recursive:true})
await build({
  absWorkingDir:base,
  stdin:{contents:"export { AuthClient } from '@supabase/auth-js'",resolveDir:base},
  outfile:resolve(vendor,'auth-client.js'),format:'esm',target:'es2021',platform:'browser',
  bundle:true,minify:true,supported:{'template-literal':false},legalComments:'inline',banner:{js:'/*! @supabase/auth-js '+pkg.version+' – see auth-client.LICENSE.txt */'}
})
const licenses=['@supabase/auth-js','tslib'].flatMap(name=>{
  const dir=resolve(base,'node_modules',name)
  const file=['LICENSE','LICENSE.txt','License.txt'].map(n=>resolve(dir,n)).find(existsSync)
  return file?[name,readFileSync(file,'utf8')]:[]
})
writeFileSync(resolve(vendor,'auth-client.LICENSE.txt'),licenses.join('\n'))
if(process.argv[2]){
  const web=resolve(process.argv[2],'docs/demo')
  if(!existsSync(resolve(web,'creator.html'))) throw Error('Expected the MaoTao site worktree')
  mkdirSync(resolve(web,'vendor'),{recursive:true})
  for(const name of ['vendor/auth-client.js','vendor/auth-client.LICENSE.txt','email-auth-config.js','account-service.js','auth.js','auth.css']){
    copyFileSync(resolve(src,name),resolve(web,name))
  }
}

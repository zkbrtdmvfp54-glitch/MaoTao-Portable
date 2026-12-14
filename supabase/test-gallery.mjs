import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'

const db=new PGlite()
const dir=new URL('./migrations/',import.meta.url)
const migration=readdirSync(dir).filter(f=>f.endsWith('.sql')).sort().map(f=>readFileSync(new URL(f,dir),'utf8')).join('\n')
const a=randomUUID(),b=randomUUID()
const sql=async(s,params=[]) => (await db.query(s,params)).rows.map(row=>Object.values(row)[0])
const first=async(s,params=[]) => (await sql(s,params))[0]
const asUser=async(id,handle)=>{
 await db.exec("reset role;set role "+(id?'authenticated':'anon'))
 await sql("select set_config('test.uid',$1,false),set_config('test.jwt',$2,false)",[id||'',JSON.stringify({app_metadata:{maotao_handle:handle}})])
}
try{
 await db.exec(`create role anon;
 create role authenticated;
 create role service_role;
 create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select current_setting('test.jwt',true)::jsonb$$;
 insert into auth.users values ('${a}'),('${b}');`)
 await db.exec(migration)
 await db.exec(migration)
 await db.exec('set role service_role')
 for(let i=1;i<=11;i++) assert.equal(await first("select mt_signup_limit($1)",['a'.repeat(64)]),i<=10)
 await asUser()
 await assert.rejects(sql('select mt_me()'),/permission denied/)
 assert.deepEqual(await sql("select * from mt_gallery('pet')"),[])
 await asUser(a)
 await assert.rejects(sql('select mt_me()'),/mt_login_required/)
 await asUser(a,'peach_a')
 assert.equal((await first('select mt_me()')).handle,'peach_a')
 await assert.rejects(sql("select * from maotao_private.profiles"),/permission denied/)
 await assert.rejects(sql("select mt_signup_limit('foo')"),/permission denied/)
 assert.equal((await first("select mt_profile('三花',3,'插画爱好者')")).nickname,'三花')
 const d={studio:{eyeTilt:-.2,facePattern:'bicolor_v',blushEnabled:true,eyeLeft:'#33bbcc'},species:'cat',coat:'custom',length:'long',furStyle:'cards',head:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+pY9sAAAAASUVORK5CYII='}
 const k={shape:'soft',layout:'104',keys:{KeyA:'#ff32ce'},icons:{Space:'paw'}}
 const save=(kind,name,data)=>first('select mt_publish($1,$2,$3)',[kind,name,data])
 const cat=await save('pet','花花',d)
 const kb=await save('keyboard','奶油',k)
 await assert.rejects(save('keyboard','错误',d),/mt_bad_design/)
 await assert.rejects(save('pet','个人信息',{...d,studio:{bio:'不上传'}}),/mt_bad_design/)
 await assert.rejects(save('pet','嵌套图片',{...d,studio:{paintLayers:{}}}),/mt_bad_design/)
 await assert.rejects(save('keyboard','不混发',{...k,studio:d.studio}),/mt_bad_design/)
 await assert.rejects(save('pet','越界',{...d,layout:'104'}),/mt_bad_design/)
 await assert.rejects(save('pet','错误',{...d,head:'https://example.invalid/'}),/mt_bad_paint/)
 await assert.rejects(save('pet','花花',d),/duplicate key/)
 const work=id=>first("select mt_work($1)",[id])
 const visibility=(id,on)=>first('select mt_visibility($1,$2)',[id,on])
 const action=(id,verb,on=true)=>first('select mt_activity($1,$2,$3)',[id,verb,on])
 const remove=id=>first("select mt_remove($1)",[id])
 await assert.rejects(action(cat,'like'),/mt_bad_action/)
 await asUser()
 assert.equal((await work(kb)).mine,false)
 await assert.rejects(action(kb,'like'),/permission denied/)
 await asUser(b,'peach_b')
 await first('select mt_me()')
 const summary=await first("select * from mt_gallery('pet',false,0,'三花','cards','')")
 assert.equal(summary.author,'三花')
 assert.deepEqual(summary.data.studio,d.studio)
 assert.equal(summary.painted,true)
 assert.equal(summary.data.head,undefined)
 assert.equal((await work(cat)).data.head,d.head)
 assert.equal((await action(cat,'like')).likes,1)
 assert.equal((await action(cat,'like')).likes,1)
 assert.equal((await action(cat,'like',false)).likes,0)
 for(const id of [cat,kb]){
   assert.equal((await action(id,'like')).likes,1)
   assert.equal((await action(id,'download')).downloads,1)
   assert.equal((await action(id,'download')).downloads,1)
 }
 await assert.rejects(action(kb,'download',false),/mt_bad_action/)
 await assert.rejects(remove(cat),/mt_missing/)
 await assert.rejects(visibility(kb,false),/mt_missing/)
 assert.deepEqual(await sql("select * from mt_gallery('pet',true)"),[])
 await asUser(a,'peach_a')
 const me=await first("select mt_me()")
 assert.deepEqual([me.nickname,me.pets,me.keyboards,me.likes,me.downloads],['三花',1,1,2,2])
 await assert.rejects(remove(cat),/mt_missing/)
 await visibility(cat,false)
 assert.equal((await work(cat)).live,false)
 await asUser(b,'peach_b')
 await assert.rejects(work(cat),/mt_missing/)
 await assert.rejects(action(cat,'like'),/mt_missing/)
 assert.deepEqual(await sql("select * from mt_gallery('pet')"),[])
 await asUser(a,'peach_a')
 await visibility(cat,true)
 assert.equal((await work(cat)).likes,1)
 await visibility(cat,false)
 await remove(cat)
 assert.equal((await first('select mt_me()')).likes,1)
 console.log('PASS PostgreSQL: registration limits, profiles, privacy, publishing, hand-drawn paint, search, deduplication, author controls, statistics')
}catch(e){console.error(e.message,e.position||'',e.where||'');process.exitCode=1}
finally{await db.close()}

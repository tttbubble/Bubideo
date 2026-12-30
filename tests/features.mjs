import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {autoSub,track} from '../resources/subs.mjs'
import {newer,check} from '../resources/update.mjs'
import {version} from '../resources/version.mjs'
assert(newer('0.01.10','0.01.9'))
assert(!newer('0.01.2','0.02.1'))
assert(!newer(version))
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'Bub-test-'))
const original=global.fetch
try{
 const x={path:path.join(dir,'sample.mp4'),code:'TEST-007',title:'sample'}
 await fs.writeFile(x.path,Buffer.alloc(32000))
 let count=0
 global.fetch=async url=>{
  count++
  if(url.includes('subapi.php')){
   assert(!url.includes('TEST')&&!url.includes('sample'))
   assert.equal(new URL(url).searchParams.get('filehash').split(';').length,4)
   return Response.json([{Files:[{Ext:'srt',Link:'https://file.shooter.cn/test.srt'}]}])
  }
  assert.equal(url,'https://file.shooter.cn/test.srt')
  return new Response('1\n00:00:00,000 --> 00:00:01,200\n你好\n')
 }
 assert.equal(await autoSub(x,{feed:'invalid'},true),'sample.zh.srt')
 assert.match(await track(x),/WEBVTT[\s\S]*01\.200\n你好/)
 await autoSub(x,{},false)
 assert.equal(count,2)
 await fs.unlink(path.join(dir,'sample.zh.srt'))
 await autoSub(x,{},false)
 assert.equal(count,4)
 global.fetch=async()=>new Response(null,{status:404})
 assert.match((await check()).message,/正式/)
 console.log('PASS mocked subtitle download, privacy, track, existing file, version checks')
}finally{global.fetch=original;await fs.rm(dir,{recursive:true,force:true})}

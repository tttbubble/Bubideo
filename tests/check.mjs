import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {version} from '../resources/version.mjs'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const read = name => fs.readFileSync(name,'utf8')
assert.ok(read('CHANGELOG.md').includes('## '+version+' · '),'发布版本必须写入 CHANGELOG.md')
assert.ok(read('AGENTS.md').includes('CHANGELOG.md'))
const assets=read('scripts/assets.txt').trim().split(/\r?\n/)
const actual=fs.readdirSync('resources',{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>path.relative('resources',path.join(x.parentPath,x.name)).split(path.sep).join('/'))
assert.deepEqual(actual.sort(),assets.sort(),'请同步 scripts/assets.txt')
for (const name of fs.readdirSync('.',{recursive:false})){
  if(['.git','library','dist','.cache','node_modules'].includes(name))continue
  const files=fs.statSync(name).isDirectory()?fs.readdirSync(name,{recursive:true}).map(f=>path.join(name,f)):[name]
  for(const f of files){
    const info=fs.lstatSync(f)
    assert(!info.isSymbolicLink(),'不可打包链接 '+f)
    if(!info.isFile())continue
    assert(info.size<25*1024**2,'超出网页上传限制 '+f)
    assert(!/\.(zip|exe|dll|db|sqlite|pfx|key|tgz)$/i.test(f),'不应提交的文件 '+f)
  }
}
for(const rel of assets.filter(x=>/\.[cm]?js$/.test(x)))execFileSync(process.execPath,['--check',path.join('resources',rel)])
console.log('PASS Bubideo '+version+' | '+assets.length+' assets | syntax, size, version, changelog')


execFileSync(process.execPath,['tests/features.mjs'],{stdio:'inherit'})

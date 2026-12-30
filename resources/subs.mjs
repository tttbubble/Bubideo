import fs from 'node:fs/promises'
import p from 'node:path'
import {search,install} from './match.mjs'

// 同一文件避免多次并发写入。私人库不复用普通库的令牌、目录和搜索词。
const pending=new Set()
export async function autoSub(x,cfg,priv){
 if(!x?.path||pending.has(x.path))throw Error('文件不可用或正在匹配')
 pending.add(x.path)
 try{
 const t={title:priv?x.code||p.parse(x.path).name:x.title,year:priv?'':x.year,ep:x.ep,path:x.path,tmdb:priv?null:x.tmdb}
 const base=p.parse(x.path).name.toLowerCase()
 const existing=(await fs.readdir(p.dirname(x.path))).find(v=>v.toLowerCase().startsWith(base+'.')&&/^\.(?:zh(?:-cn|-tw)?|chs|cht|chi|简体|中文)\.(srt|vtt|ass|ssa)$/i.test(v.slice(base.length)))
 if(existing)return existing
 const options=priv?{}:cfg
 const r=await search(t,options,true,[])
 let error
 for(const c of r.items.filter(c=>c.safe).slice(0,5)){
 try{
 const msg=await install(c.id,options,null,true)
 if(msg.startsWith('已配置 '))return p.basename(msg.slice(4))
 }catch(e){if(e.code==='EEXIST'||e.code==='EACCES'||e.code==='EPERM')throw Error('字幕已存在或目录无写入权限');error=e}
 }
 throw error||Error(r.errors.join(' · ')||'没有找到可靠匹配的中文字幕，已保留原文件')
 }finally{pending.delete(x.path)}
}

// 仅从已入库视频旁读取同名字幕，转为内置播放器可用的 WebVTT。
export async function track(x){
 const base=p.parse(x.path).name
 const dir=p.dirname(x.path)
 const list=(await fs.readdir(dir,{withFileTypes:true})).filter(e=>e.isFile()&&e.name.toLowerCase().startsWith(base.toLowerCase()+'.')&&/^\.(?:(?:zh(?:-cn|-tw)?|chs|cht|chi|中文|简体)\.)?(srt|vtt|ass|ssa)$/i.test(e.name.slice(base.length)))
 const name=list.sort((a,b)=>b.name.length-a.name.length)[0]?.name
 if(!name)return ''
 const file=p.join(dir,name)
 if((await fs.stat(file)).size>8e6)return ''
 const raw=(await fs.readFile(file,'utf8')).replace(/^\uFEFF/,'').replaceAll('\r','')
 if(/^WEBVTT/.test(raw))return raw
 if(/\.ass$|\.ssa$/i.test(name)){
 const time=v=>v.trim().padStart(11,'0')+'0'
 return 'WEBVTT\n\n'+raw.split('\n').filter(v=>/^Dialogue:/i.test(v)).map(v=>v.split(',')).filter(a=>a.length>=10).map(a=>time(a[1])+' --> '+time(a[2])+'\n'+a.slice(9).join(',').replace(/\{[^}]*\}/g,'').replace(/\\N/gi,'\n')).join('\n\n')
 }
 return 'WEBVTT\n\n'+raw.replace(/(\d\d:\d\d:\d\d),(\d{3})/g,'$1.$2')
}

import {version} from './version.mjs'
// Adapted from Mukicheung/Cue cinebridge/connectors.py (Apache-2.0). See NOTICE.
import fs from 'node:fs/promises'
import p from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {Readable,Transform} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {createWriteStream} from 'node:fs'
import {spawn} from 'node:child_process'
const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const ep=s=>{let m=String(s).match(/S(\d{1,2})[ ._-]*E(\d{1,3})|(?:第(\d+)季)?第(\d+)集/i);return m?[+(m[1]||m[3]||1),+(m[2]||m[4])]:[]}
const year=s=>String(s).match(/(?:^|\D)((?:19|20)\d{2})(?!\d)/)?.[1]
const res=s=>/2160|4k|uhd/i.test(s)?2160:/1080/i.test(s)?1080:/720/i.test(s)?720:0
const stem=s=>s.replace(/\.(srt|ass|ssa|vtt|mp4|mkv|webm|mov|avi)$/i,'').replace(/[ ._()[\]-]+(?:(?:19|20)\d\d\b|S\d+[\s._-]*E\d+|第\d+[集季]|2160p?|1080p?|720p?|4k|bluray|web[ .-]?dl|remux|hdr|x26[45]|chs|zh|简体|中字|中英).*$/i,'')
export function rank(t,c){
 const s=String(c.name||''),y=c.year||year(s),e=ep(c.ep||s),want=ep(t.ep)
 if(!norm(t.title)||![c.title,stem(s),...(c.ref?[(String(c.title).replace(/^\d{3,6}\s+/,"").match(/^[\u4e00-\u9fff]+\d*(?=\s+[A-Za-z]|$)/)||[])[0]]:[]),...(c.local&&c.sub&&t.path&&norm(p.parse(s).name.replace(/\.(chs|zh|zh-cn)$/i,''))===norm(p.parse(t.path).name)?[t.title]:[])].some(v=>norm(v)===norm(t.title)))return
 if(t.year&&y&&(!Number.isInteger(+y)||Math.abs(+t.year-y)>1))return
 if(!c.fingerprint&&(e.join()!=want.join()||(!want.length&&/S\d{1,2}\b|第\d+季/i.test(s))))return
 const size=Number(c.size)||0,q=res(s+' '+(c.quality||'')),cn=/中字|中文|简繁|繁体|简体|中英|双语|特效字幕|chs|cht|zh|chi\b/i.test(s+' '+c.lang)
 const score=[+!(/BDMV|原盘|\.iso\b/i.test(s)),q,+(!!y&&+t.year===+y),+cn,+/HDR|Dovi|Dolby.Vision/i.test(s),size>=4*1024**3&&size<=65*1024**3?1:size?0:-1,size]
 if(c.sub)score.unshift(+!!c.fingerprint,+(!!t.path&&norm(p.parse(t.path).name)===norm(p.parse(s).name.replace(/\.(chs|zh|zh-cn)$/i,''))),+cn,+(q>0&&q===res(t.path)),+!!c.local)
 return {...c,score,quality:q===2160?'4K':q?q+'p':'',cn}
}
const cmp=(a,b)=>{for(let i=0;i<a.score.length;i++)if(a.score[i]!=b.score[i])return b.score[i]-a.score[i];return 0}
async function request(url,opts={},limit=8e6){
 if(!/^https:\/\//i.test(url))throw Error('仅支持 HTTPS')
 const r=await fetch(url,{signal:AbortSignal.timeout(15000),...opts})
 if(!r.ok)throw Error(new URL(url).hostname+' HTTP '+r.status+({401:' · 检查密钥或登录令牌',429:' · 已达频率限制',410:' · 结果过期，请重新搜索',403:' · 无访问权限'}[r.status]||''))
 const list=[];let n=0;for await(const b of r.body){if((n+=b.length)>limit)throw Error('返回数据过大');list.push(b)}
 return Buffer.concat(list)
}
const json=async(...args)=>JSON.parse((await request(...args)).toString())
async function archive(t){
 const u=new URLSearchParams({q:'mediatype:movies AND title:"'+t.title.replace(/[^\p{L}\p{N} ]/gu,' ')+'" AND licenseurl:*',output:'json',rows:'5','fl[]':'identifier,title,year'})
 const rows=(await json('https://archive.org/advancedsearch.php?'+u)).response.docs
 const results=await Promise.all(rows.filter(d=>norm(d.title)===norm(t.title)&&/^[\w.-]+$/.test(d.identifier)).slice(0,3).map(async d=>{
 const data=await json('https://archive.org/metadata/'+d.identifier)
 if(!/creativecommons\.org\/(publicdomain|licenses)\//i.test(data.metadata?.licenseurl||''))return []
 return data.files.filter(f=>/\.(mp4|webm|mkv)$/i.test(f.name)).map(f=>({...d,name:f.name,size:+f.size,quality:f.height+'p',source:'Internet Archive',url:'https://archive.org/download/'+d.identifier+'/'+encodeURIComponent(f.name)}))
 }))
 return results.flat()
}
const os=(cfg,path,body)=>json('https://api.opensubtitles.com/api/v1/'+path,{redirect:'error',headers:{'Api-Key':cfg.key,'User-Agent':'Bubideo v'+version,'Content-Type':'application/json',...(cfg.token?{Authorization:'Bearer '+cfg.token}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
async function online(t,cfg){
 const [season_number,episode_number]=ep(t.ep)
 const args=new URLSearchParams({...(t.tmdb?{[season_number?'parent_tmdb_id':'tmdb_id']:t.tmdb}:{query:t.title}),languages:'zh-cn,zh-tw,ze',...(season_number?{season_number,episode_number}:t.year?{year:t.year}:{})})
 return (await os(cfg,'subtitles?'+args)).data.flatMap(({attributes:a})=>{
 const d=a.feature_details||{}
 return a.files.map(f=>({name:f.file_name||a.release,title:t.tmdb&&Number(t.tmdb)===Number(season_number?d.parent_tmdb_id:d.tmdb_id)?t.title:season_number?d.parent_title:d.title,ep:d.episode_number?'S'+d.season_number+'E'+d.episode_number:'',year:season_number?t.year:d.year,sub:true,lang:a.language,source:'OpenSubtitles',osid:f.file_id}))
 })
}
async function catalog(cfg,t){
 let data=cfg.feed.replaceAll('{q}',encodeURIComponent(t.title))
 let rows=/^https:/i.test(data)?await json(data,{redirect:'error',headers:cfg.auth?{Authorization:'Bearer '+cfg.auth}:{}}):JSON.parse(await fs.readFile(data,'utf8'))
 rows=rows.items||rows
 if(!Array.isArray(rows)||rows.length>10000)throw Error('资源目录须为 10000 条以内的 JSON 数组')
 return rows.filter(x=>x&&typeof x.name==='string'&&(/^https:\/\//i.test(x.url)||/^magnet:\?xt=urn:btih:(?:[\da-f]{40}|[a-z2-7]{32})(?:&|$)/i.test(x.magnet))).map(({name,title,year,ep,size,url,quality,magnet,lang})=>({name,title,year,ep,size,url,quality,magnet,lang,source:'Cue JSON',sub:/\.(srt|ass|vtt|ssa)$/i.test(name)}))
}
const tickets=new Map(),busy=new Set()
export async function search(t,cfg,sub,files){
 const errors=[],rows=[],jobs=[],checks=[]
 function add(source,job){const start=Date.now();jobs.push(job.then(v=>{checks.push({source,status:'ok',count:v.length,ms:Date.now()-start});rows.push(...v)}).catch(e=>{const code=e.message.match(/HTTP (\d{3})/)?.[1]||(['ENOTFOUND','ECONNREFUSED','ECONNRESET','UND_ERR_CONNECT_TIMEOUT','ETIMEDOUT'].includes(e.cause?.code)?e.cause.code:e.name==='TimeoutError'?'TIMEOUT':'FAILED');checks.push({source,status:code,ms:Date.now()-start});errors.push(source+' · '+({401:'服务要求授权，请检查令牌',403:'服务拒绝访问',429:'请求过多，请稍后再试',ENOTFOUND:'域名解析失败',TIMEOUT:'连接超时',UND_ERR_CONNECT_TIMEOUT:'连接超时',ETIMEDOUT:'连接超时',FAILED:'连接失败或返回格式异常'}[code]||'连接失败 '+code))}))}
 if(cfg.feed)add('目录',catalog(cfg,t))
 if(sub){
 if(t.path)add('射手指纹',shooter(t))
 if(cfg.key)add('OpenSubtitles',online(t,cfg))
 for(const dir of new Set([p.dirname(t.path),cfg.dir].filter(Boolean)))add('字幕文件夹',fs.readdir(dir,{withFileTypes:true}).then(ls=>ls.filter(x=>x.isFile()&&/\.(srt|ass|vtt|ssa)$/i.test(x.name)).map(x=>({name:x.name,sub:true,local:p.join(dir,x.name),source:'本地字幕'}))))
 }else{
 if(cfg.gateway)add('Cue',gateway(cfg,'search',{query:t.title}).then(data=>{if(!Array.isArray(data.items)||data.items.length>5000)throw Error('网关返回格式错误');return data.items.filter(v=>v&&typeof v.ref==='string'&&v.ref.length>0&&v.ref.length<=8192).map(v=>({name:String(v.name||v.title||''),title:v.title,quality:v.resolution,size:v.size,year:v.year,ref:v.ref,source:'Cue',magnet:v.magnet||''}))}))
 if(cfg.archive)add('Internet Archive',archive(t))
 for(const x of files)rows.push({...x,name:p.basename(x.path),source:'已入库',local:x.path})
 }
 await Promise.all(jobs)
 const list=rows.filter(c=>!!c.sub===sub).map(c=>rank(t,c)).filter(Boolean).sort(cmp).slice(0,50)
 if(!sub){const exact=new Set(list.map(c=>c.ref).filter(Boolean));for(const c of rows.filter(v=>v.ref&&!exact.has(v.ref)).sort((a,b)=>res(b.name)-res(a.name))){if(list.length>=100)break;list.push({...c,related:true,quality:res(c.name)===2160?'4K':res(c.name)?res(c.name)+'p':''})}}
 for(const [id,v] of tickets)if(v.until<Date.now()||tickets.size>500)tickets.delete(id)
 return {checks,errors,items:list.map(c=>{let id=randomUUID();tickets.set(id,{c,t,until:Date.now()+900000});return {id,safe:!!(c.fingerprint||c.cn&&(c.local&&c.score[1]||c.osid&&t.tmdb||c.year&&t.year&&+c.year===+t.year)),related:!!c.related,name:c.name,source:c.source,size:+c.size,quality:c.quality,cn:c.cn,lang:c.lang,action:c.sub?'配置字幕':c.local?'定位':(c.magnet||c.ref)?'交给下载器':'下载入库'}})}
}
export async function install(id,cfg,dest,auto=false){
 let row=tickets.get(id);if(!row||row.until<Date.now())throw Error('结果已过期，请重新搜索')
 const {t,c}=row;c.auto=auto
 if(c.local&&!c.sub){spawn('explorer.exe',['/select,',c.local],{windowsHide:true});return '已请求定位'}
 if(c.ref&&!c.magnet)c.magnet=(await gateway(cfg,'resolve',{ref:c.ref})).magnet
 if((c.ref||c.magnet)&&!c.sub){if(!/^magnet:\?xt=urn:btih:(?:[a-f\d]{40}|[a-z2-7]{32})(?:&|$)/i.test(c.magnet))throw Error('下载标识无效');const m='magnet:?xt=urn:btih:'+c.magnet.split(':')[3].split('&')[0];await new Promise((ok,no)=>spawn('rundll32.exe',['url.dll,FileProtocolHandler',m],{windowsHide:true}).once('error',no).once('exit',n=>n?no(Error('请检查磁力下载器')):ok()));return '已请求默认下载器，请在下载器中确认'}
 if(c.sub){
 await fs.access(t.path)
 const ext=c.osid?'.srt':p.extname(c.name).toLowerCase()
 if(!/^\.(srt|ssa|ass|vtt)$/.test(ext))throw Error('字幕类型不支持')
 const out=p.join(p.dirname(t.path),p.parse(t.path).name+'.zh'+ext)
 if(out.toLowerCase()===c.local?.toLowerCase())return '该字幕已配置'
 let buf
 if(c.local){if((await fs.stat(c.local)).size>8e6)throw Error('字幕过大');buf=await fs.readFile(c.local)}
 else buf=await request(c.osid?(await os(cfg,'download',{file_id:c.osid,sub_format:'srt'})).link:c.url)
 if(c.auto&&buf.toString().includes('�'))buf=Buffer.from(new TextDecoder('gb18030',{fatal:true}).decode(buf))
 if(!/-->|^Dialogue\s*:/mi.test(buf.toString())||buf.includes(0)||/<html/i.test(buf.toString()))throw Error('字幕格式校验未通过')
 if(c.auto&&!/[\u3400-\u9fff]/u.test(buf.toString()))throw Error('未检测到中文文本')
 await fs.writeFile(out,buf,{flag:'wx'});return '已配置 '+out
 }
 if(!dest)throw Error('请选择一个已添加的媒体目录')
 const name=p.basename(c.name)
 if(!/^[^<>:"/\\|?*\x00-\x1f]+\.(mp4|mkv|webm|mov|avi)$/i.test(name)||!/^https:\/\//i.test(c.url))throw Error('无效视频名称或地址')
 const out=p.join(dest,name),tmp=out+'.'+randomUUID()+'.part'
 if(busy.has(out))throw Error('正在下载')
 busy.add(out)
 try{
 const r=await fetch(c.url,{signal:AbortSignal.timeout(14400000)})
 if(!r.ok||/text\/|json/i.test(r.headers.get('content-type')||''))throw Error('视频请求失败 '+r.status)
 let n=0,head=Buffer.alloc(0)
 await pipeline(Readable.fromWeb(r.body),new Transform({transform(b,_,cb){n+=b.length;if(head.length<32)head=Buffer.concat([head,b.subarray(0,32)]);cb(null,b)}}),createWriteStream(tmp,{flags:'wx'}))
 if(!n||(+c.size&&n!==+c.size)||!(head.includes('ftyp')||head.toString('hex').startsWith('1a45dfa3')||head.includes('AVI ')))throw Error('媒体格式或文件长度不符')
 try{await fs.link(tmp,out)}catch(e){if(e.code==='EEXIST')throw e;await fs.copyFile(tmp,out,1)}
 return '下载完成'
 }finally{busy.delete(out);await fs.unlink(tmp).catch(()=>{})}
}
async function gateway(cfg,method,data){
 const token=cfg.gatekey||process.env.CUE_DEFAULT_GATEWAY_TOKEN||process.env.CUE_SOURCE_TOKEN
 return json('https://cue-api.nyork.cn/v1/'+method,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)})
}



// 射手协议只读四段各 4 KiB，避免整片遍历 NAS；不上传真实文件名和目录。
async function shooter(t){
 const file=await fs.open(t.path,'r'),hashes=[]
 try{
 const {size}=await file.stat()
 if(size<12288)return []
 for(const pos of [4096,Math.floor(size*2/3),Math.floor(size/3),size-8192]){
 const b=Buffer.alloc(4096)
 if((await file.read(b,0,b.length,pos)).bytesRead!==4096)return []
 hashes.push(createHash('md5').update(b).digest('hex'))
 }
 }finally{await file.close()}
 const params=new URLSearchParams({filehash:hashes.join(';'),pathinfo:'video.mkv',format:'json',lang:'Chn'})
 const data=await request('https://www.shooter.cn/api/subapi.php?'+params,{redirect:'error'},1000000)
 if(data.length<=1)return []
 const rows=JSON.parse(data.toString())
 return rows.flatMap(v=>v.Files||[]).filter(v=>/^(srt|ass|ssa|vtt)$/i.test(v.Ext)&&/^https?:\/\/(?:[\w-]+\.)*(?:shooter\.cn|splayer\.org|shooter\.org|shooter\.cc)\//i.test(v.Link)).map((v,i)=>({title:t.title,year:t.year,ep:t.ep,name:'中文字幕 '+(i+1)+'.'+v.Ext,sub:true,lang:'zh',source:'射手指纹',fingerprint:true,url:v.Link.replace(/^http:/i,'https:')}))
}

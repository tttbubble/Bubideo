import {autoSub,track} from './subs.mjs'
import {check,prepare} from './update.mjs'
import {version} from './version.mjs'
import {health,reset} from './sources.mjs'
const priv=import.meta.url.endsWith('?private'),scope=priv?'private':'main',other=priv?'main':'private'
import {search as findMedia,install as getMedia} from './match.mjs'
let running=0

import fs from 'node:fs'
import p from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {randomBytes,createHash} from 'node:crypto'
import http from 'node:http'
import os from 'node:os'
import {spawn,execFile} from 'node:child_process'
import {promisify} from 'node:util'
const root=p.dirname(p.dirname(fileURLToPath(import.meta.url))),home=p.join(root,'library',scope==='private'?'private':'.'),web=p.join(root,'resources'),f=fs.promises
let handle;const app={setName(){},setPath(){},requestSingleInstanceLock(){return true},exit:process.exit},net={fetch},protocol={registerSchemesAsPrivileged(){}},ipcMain={handle:(k,fn)=>handle=fn},dialog={showMessageBox:async()=>({response:0}),showOpenDialog:async()=>({filePaths:[]})},shell={openPath:async v=>{spawn('rundll32.exe',['url.dll,FileProtocolHandler',v],{windowsHide:true});return ''}};if(false){}
else {
app.setName('Bubideo')
fs.mkdirSync(home,{recursive:true});app.setPath('userData',home)
protocol.registerSchemesAsPrivileged([{scheme:'bub',privileges:{standard:true,secure:true,stream:true,supportFetchAPI:true}}])
if(!app.requestSingleInstanceLock())app.quit()
else{
const file=p.join(home,'index.json'),hash=s=>createHash('sha256').update(s.toLowerCase()).digest('hex').slice(0,24)
let db={sources:[],files:[],stars:[],history:{},prefs:{},meta:{}},win,server,urls=[],scanLock=false,active=0
if(fs.existsSync(file))try{db=JSON.parse(fs.readFileSync(file,'utf8'))}catch{dialog.showErrorBox('索引读取失败','请检查 library/index.json。原索引已保留。');app.exit(1)}
function save(){fs.writeFileSync(file+'.tmp',JSON.stringify(db));fs.renameSync(file+'.tmp',file)}
const one=id=>db.files.find(x=>x.id===id),fmt=x=>({...x,...db.meta[x.group],...db.history[x.id]})


const pending=new Map()
const canon=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
let slot=0,again=false
async function webGet(url,signal,photo=false){
 const host=new URL(url).hostname,douban=/(^|\.)(doubanio\.com|douban\.com)$/.test(host)
 if(!url.startsWith('https://')||!(douban||['v3-cinemeta.strem.io','images.metahub.space','image.tmdb.org','m.media-amazon.com','api.themoviedb.org'].includes(host)))throw Error('来源地址无效')
 const r=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(13000)]),headers:douban?{Referer:'https://movie.douban.com/'}:{}})
 if(!r.ok)throw Error(host+' HTTP '+r.status)
 let bytes=[],n=0;for await(const chunk of r.body){if((n+=chunk.length)>9000000)throw Error('响应过大');bytes.push(chunk)}
 const body=Buffer.concat(bytes)
 if(!photo)return JSON.parse(body.toString())
 if(n<1000||!(body[0]===255&&body[1]===216||body.includes('WEBP',8)&&body.toString('ascii',0,4)==='RIFF'||body.toString('hex',0,4)==='89504e47'))throw Error('无有效封面')
 return body
}
function cleaned(x){
 return x.title.replace(/^\s*[\[【][^\]】]*[\]】]\s*/,'').replace(/[ ._【\[(]+(?:UHD|HDR10|WEBRip|WEB-DL|BDRip|BluRay|HDTV|H26[45]|DVDRip|HEVC|AAC|国语|中字|双语).*$/i,'').replace(/[（(【\[\s._-]+$/,'').trim()
}
async function optionsFor(x,q,signal,manual=false){
 const term=encodeURIComponent(q),tv=x.type==='tv',kind=tv?'series':'movie',err=[],rows=[]
 const good=m=>[m.title,m.original].some(z=>canon(z)===canon(q))&&(!x.year||x.year==m.year)
 const add=async fn=>{try{rows.push(...await fn())}catch(e){err.push(e.name==='TimeoutError'?'连接超时':e.message.slice(0,70))}}
 if(db.api)await add(async()=>{const v=await webGet('https://api.themoviedb.org/3/search/'+x.type+'?language=zh-CN&api_key='+encodeURIComponent(db.api)+'&query='+term,signal)
 return v.results.map(z=>({via:'TMDB',tmdb:z.id,title:z.title||z.name,original:z.original_title||z.original_name,year:(z.release_date||z.first_air_date||'').slice(0,4),plot:z.overview,score:z.vote_average?.toFixed(1),img:z.poster_path?'https://image.tmdb.org/t/p/w500'+z.poster_path:null,bg:z.backdrop_path?'https://image.tmdb.org/t/p/w1280'+z.backdrop_path:null}))})
 if(!manual&&rows.some(good))return rows
 const cn=/[\u3400-\u9fff]/.test(q)
 if(cn||!tv)await add(async()=>{let d=await webGet('https://movie.douban.com/j/subject_suggest?q='+term,signal);return d.filter(z=>z.type==='movie'&&/^\d+$/.test(z.id)).map(z=>({via:'豆瓣',subject:z.id,title:z.title,original:z.sub_title,year:z.year,img:z.img}))})
 if(!cn||!rows.some(good))await add(async()=>{let d=await webGet('https://v3-cinemeta.strem.io/catalog/'+kind+'/top/search='+term+'.json',signal)
 return d.metas.filter(z=>/^tt\d+$/.test(z.id)).map(z=>({via:'Cinemeta',imdb:z.id,title:z.name,year:String(z.releaseInfo||'').slice(0,4),img:z.poster,bg:z.background}))})
 for(const m of rows.filter(m=>m.imdb)){let z=rows.find(z=>z.subject&&z.year==m.year&&canon(z.original)===canon(m.title));if(z&&z.img)m.img=z.img}
 if(!cn)rows.sort((a,b)=>Number(!!b.imdb)-Number(!!a.imdb))
 if(!rows.length&&err.length)throw Error(err.join(' / '))
 return rows
}
async function saveFilm(x,m,signal,manual){
 if(m.imdb)try{
 const v=(await webGet('https://v3-cinemeta.strem.io/meta/'+(x.type==='tv'?'series':'movie')+'/'+m.imdb+'.json',signal)).meta
 Object.assign(m,{actor:v.cast?.slice(0,8).join(' · '),plot:v.description,score:v.imdbRating,genre:v.genres?.join(' · ')})
 }catch{}
 if(m.subject)try{
 const u='https://movie.douban.com/subject/'+m.subject+'/'
 const r=await fetch(u,{headers:{Referer:'https://movie.douban.com/'},signal:AbortSignal.any([signal,AbortSignal.timeout(6000)])})
 if(r.ok){let d=JSON.parse((await r.text()).match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i)?.[1]||'{}')
 if(d['@id']?.includes(m.subject)||d.url?.includes(m.subject))Object.assign(m,{actor:d.actor?.slice(0,8).map(a=>a.name).join(' · '),genre:d.genre?.join(' · '),score:d.aggregateRating?.ratingValue,plot:d.description})}
 }catch{}
 const out={...db.meta[x.group]}
 for(const [k,v] of Object.entries(m))if(!['img','bg','original'].includes(k)&&v&&(manual||!x[k]||k==='title'&&!x.nfo))out[k]=v
 for(const [key,url] of [['poster',m.img],['back',m.bg]])if(url&&(manual||!x[key])){
 try{const data=await webGet(url,signal,true);if(signal.aborted)return
 const name=x.group+'-'+key+'.jpg';await f.writeFile(p.join(home,name),data);out[key]=name}catch{}
 }
 if(signal.aborted)return
 db.meta[x.group]=out
 if(!out.poster&&!x.poster)throw Error('已取得资料，未能下载封面')
}
async function autoFilm(x,signal){
 const wait=Math.max(slot-Date.now(),0);slot=Date.now()+wait+800
 await new Promise(r=>setTimeout(r,wait))
 const q=cleaned(x);if(!q)throw Error('片名不明')
 const candidates=await optionsFor(x,q,signal)
 const exact=candidates.filter(m=>[m.title,m.original].some(t=>canon(t)===canon(q))&&(!x.year||x.year==m.year))
 const picks=exact.filter(m=>m.via===exact[0]?.via)
 if(picks.length!==1)throw Error(picks.length?'同名候选，需确认':'未找到片名与年份都一致的结果')
 await saveFilm(x,picks[0],signal,false)
}
async function manualMovie(x,q,pick){
 const signal=AbortSignal.timeout(50000)
 if(pick){let entry=pending.get(pick);if(!entry||entry.group!==x.group)throw Error('请重新搜索')
 try{await saveFilm(x,entry.m,signal,true)}finally{save()}return}
 if(pending.size>150)pending.clear()
 return (await optionsFor(x,q||cleaned(x),signal,true)).slice(0,16).map(m=>{const id=randomBytes(9).toString('hex');pending.set(id,{m,group:x.group});return {id,title:m.title+' · '+m.via,year:m.year}})
}
function scheduleFilms(){
 if(priv||db.prefs.auto===false)return
 if(job.live){again=true;return}
 begin({auto:true}).catch(()=>{})
}


let controller,job=db.jobs||{total:0,done:0,fail:[],ok:0}
job.live=false
const report=()=>({...job,scan:scanInfo,revision,network:connection,health:priv?health():[],fail:job.fail.slice(-80),failed:job.fail.length})
async function begin(a){
 if(job.live)throw Error('请等待当前任务完成')
 const failed=new Set(job.fail.map(v=>v.group))
 const seen=new Set()
 let rows=db.files.filter(x=>{if((priv?!x.code:!x.title||a.auto&&/^[A-Z]{2,8}[-_]\d{2,6}\b/i.test(x.title))||seen.has(x.group))return false
 if(a.id&&x.id!==a.id)return false
 if(!a.id&&(a.retry?!failed.has(x.group):db.meta[x.group]?.poster&&(priv||db.meta[x.group]?.plot||!db.api)||x.poster&&(priv?x.actor:x.nfo||x.plot)))return false
 seen.add(x.group);return true})
 if(!rows.length)throw Error('没有需要补齐的条目')
 if(priv)reset();controller=new AbortController()
 job=db.jobs={partial:0,total:rows.length,done:0,ok:0,fail:[],live:true,now:'',started:Date.now()}
 running++
 ;(async()=>{try{
 const {scrape}=await import('./sources.mjs')
 async function next(){
 while(rows.length&&!controller.signal.aborted){
 const x=rows.shift();job.now=x.code||x.title
 try{
 if(!priv){await autoFilm(x,controller.signal);if(controller.signal.aborted)break}else{
 const {result:v,bytes,errors}=await scrape(x.code,a.source,controller.signal)
 if(controller.signal.aborted)break
 const old=db.meta[x.group]||{}
 let m={...old,title:v.title.toUpperCase().includes(x.code)?v.title:x.code+' · '+v.title,via:v.source}
 for(const [k,value] of Object.entries({actor:v.actors?.join(' · '),genre:v.tags?.join(' · '),year:v.release_date?.slice(0,4),plot:v.plot,release:v.release_date,studio:v.studio}))if(value)m[k]=value
 if(bytes){m.poster=x.group+'.jpg';await f.writeFile(p.join(home,m.poster),bytes)}
 db.meta[x.group]=m
 if(!bytes&&!x.poster&&!m.poster)throw Error('资料已保存，封面缺失。'+errors.join(' / '))
 }
 if(!priv&&!x.plot&&!db.meta[x.group]?.plot)job.partial++;job.ok++
 }catch(e){if(controller.signal.aborted)break;if(e.offline){job.error='来源暂不可达，剩余条目未请求';for(const z of rows.splice(0))job.fail.push({group:z.group,code:z.code,why:'等待重试'})}job.fail.push({group:x.group,code:x.code||x.title+(x.year?' ('+x.year+')':''),why:e.message.slice(0,350)})}
 job.done++;if(job.done%24===0){revision++;save()}
 }}
 await Promise.all([next(),next()])
 }catch(e){job.error=e.message}finally{revision++;job.live=false;job.now='';running--;save();if(again){again=false;scheduleFilms()}}})()
 return report()
}
async function folders(raw){
 if(!raw){const roots=[os.homedir(),p.join(os.homedir(),'Videos'),p.join(os.homedir(),'Downloads'),...db.sources.map(x=>x.path)]
 for(let c=67;c<91;c++){const v=String.fromCharCode(c)+':\\';if(fs.existsSync(v))roots.push(v)}
 return {entries:[...new Set(roots)].map(path=>({path,name:p.basename(path)||path})),path:''}}
 if(!p.isAbsolute(raw))throw Error('请输入完整文件夹路径')
 const path=p.resolve(raw)
 try{const entries=(await f.readdir(path,{withFileTypes:true})).filter(x=>x.isDirectory()&&!x.isSymbolicLink()&&!/^[.$]/.test(x.name)).map(x=>({path:p.join(path,x.name),name:x.name})).sort((a,b)=>a.name.localeCompare(b.name,'zh',{numeric:true}))
 return {entries,path,parent:path===p.dirname(path)?'':p.dirname(path)}
 }catch{throw Error('无法访问该目录，请检查共享路径及 Windows 权限')}
}


const state=()=>({version,priv,working:job.live,sources:db.sources,files:db.files.map(fmt),stars:db.stars,prefs:db.prefs,wishes:db.wishes||[],urls,hasKey:!!db.api})
const send=(s)=>win?.webContents.send('progress',s)
const vid=/\.(?:mp4|mkv|avi|wmv|webm|m4v|mov|ts|m2ts|flv|mpg|mpeg|rmvb|vob)$/i
function tag(xml,k){return (xml.match(new RegExp('<'+k+'[^>]*>([\\s\\S]*?)</'+k+'>','i'))?.[1]||'').replace(/<!\[CDATA\[|\]\]>/g,'').replace(/<[^>]*>/g,'').replaceAll('&amp;','&').trim().slice(0,1500)}
async function walk(s,dir,out,old){
 const entries=await f.readdir(dir,{withFileTypes:true}),names=new Map(entries.filter(e=>e.isFile()).map(e=>[e.name.toLowerCase(),p.join(dir,e.name)])),get=(...a)=>a.map(n=>names.get(n.toLowerCase())).find(Boolean)
 for(const e of entries){
 if(e.isSymbolicLink()||/^[.$#@]/.test(e.name))continue
 const path=p.join(dir,e.name)
 if(e.isDirectory()){if(!/^(?:System Volume Information|recycler|lost\+found)$/i.test(e.name))await walk(s,path,out,old);continue}
 if(!e.isFile()||!vid.test(e.name)||/^(sample|trailer)\./i.test(e.name))continue
 const base=p.parse(path).name,ep=base.match(/\bS(\d{1,2})[ ._-]*E(\d{1,3})|第\s*(\d+)\s*集/i),tv=s.type==='tv'||!!ep
 const stat=await f.stat(path),id=hash(path),prev=old.get(id)
 const nfo=get(base+'.nfo',tv?'tvshow.nfo':'movie.nfo')||(entries.filter(x=>x.isFile()&&vid.test(x.name)).length===1?[...names].find(([n])=>n.endsWith('.nfo'))?.[1]:null)
 let xml='';if(nfo&&(await f.stat(nfo)).size<2e6)xml=await f.readFile(nfo,'utf8')
 const yr=tag(xml,'year')||base.match(/(?:\D)((?:19|20)\d\d)(?!\d)/)?.[1]||''
 let title=tag(xml,tv?'showtitle':'title')||((ep?base.slice(0,ep.index):base).replace(/[._]/g,' ').replace(/[\s[(]+(?:19\d\d|20\d\d|2160p|1080p|720p|4k|bluray|web-dl|remux|hdr|x26[45]).*$/i,'').trim()||p.basename(dir))
 if(tv&&/^(season|s\d|第.*季)/i.test(title))title=p.basename(p.dirname(dir))
  const parseCode=v=>String(v).toUpperCase().replace(/FC2[-_ ]?PPV[-_ ]?/,"FC2-PPV-").match(/(?:^|[^A-Z])((?:[A-Z]{1,8}\d{0,3}[A-Z]{0,3}|FC2-PPV))[-_ ](\d{2,8})(?!\d|P\b|I\b)/)
 const hit=!ep&&!tag(xml,'tmdbid')&&!tag(xml,'imdbid')&&(parseCode(tag(xml,'num'))||parseCode(base)||base.match(/^(\d{6})[-_](\d{3})(?!\d)/)||parseCode(p.basename(dir))||base.toUpperCase().match(/^(FC2|[A-Z]{2,6})(\d{3,6})(?=[ ._-]|$)/))
 const code=hit&&!(/^(?:19|20)\d\d$/.test(hit[2])&&(base.includes(' '+hit[2])||base.includes('_'+hit[2]))&&!tag(xml,'num'))&&!/^(?:WEB|H|X|HEVC|HD|UHD|DVD|BLURAY|MOVIE|SEASON|PART|DISC|CD|VOL|S|IMG|DSC|CAM|VID|AVC|AAC|DTS|HDR|HDTV)$/i.test(hit[1])?hit[1]+'-'+hit[2]:'',ltx=/LTX/i.test(base+' '+p.basename(dir)),cracked=(ltx||/破解|[-_]UC(?:\b|_)/i.test(base))
 if(code)title=code+(tag(xml,'title')&&!title.toUpperCase().includes(code)?' · '+title:tag(xml,'title')?' · '+title.replace(code,'').trim():'')
const group=code?hash('private'+code):hash((tv?'tv':'movie')+title.replace(/\s/g,'')+(tv?'':yr))
 const poster=get(...[base+'-poster',base,'poster','folder',...(code?['cover',code,code+'-poster']:[])].flatMap(v=>['.jpg','.png','.webp','.jpeg'].map(ex=>v+ex))),back=get(base+'-fanart.jpg','fanart.jpg','backdrop.jpg')
 const subs=[...names.keys()].filter(n=>n.startsWith(base.toLowerCase()+'.')&&/\.(srt|ass|vtt|ssa)$/.test(n))
 const quality=base.match(/2160p|4k|1080p|720p|8k/i)?.[0]?.replace(/2160p|4k/i,'4K')||''
 out.push({nfo:!!nfo,sensitive:ltx||cracked||!!tag(xml,"num")||/FC2[-_ ]?PPV/i.test(base),actor:code?[...xml.matchAll(/<actor>\s*<name>([^<]+)<\/name>/gi)].map(m=>m[1]).join(' · '):'',code,ltx,cracked,id,path,source:s.id,group,title,type:tv?'tv':'movie',ep:ep?('S'+(ep[1]||1)+' E'+(ep[2]||ep[3])):'',year:yr,size:stat.size,mtime:stat.mtimeMs,added:prev?.added||Date.now(),poster,back,plot:tag(xml,'plot'),genre:tag(xml,'genre'),score:tag(xml,'rating'),quality,subs,probe:prev?.mtime===stat.mtimeMs?prev.probe:null})
 scanInfo.count=out.length;if(out.length%50===0)send('已找到 '+out.length+' 份视频')
 }}

let scanInfo={live:false},revision=0
function applyIndex(s,rows){
 const prev=new Map(db.files.filter(v=>v.source===s.id).map(v=>[v.id,v]))
 const chosen=rows.filter(x=>priv?!!x.code:!x.code&&!x.sensitive).map(x=>{
 const copy=prev.get(x.id)
 return {...x,added:copy?.added||x.added,probe:copy?.mtime===x.mtime?copy.probe:x.probe}
 })
 db.files=db.files.filter(v=>v.source!==s.id).concat(chosen)
 s.time=Date.now();s.offline=false
 if(!db.sources.some(v=>v.id===s.id))db.sources.push(s)
 save();revision++;scheduleFilms()
 return chosen.length
}
// 第二个片库挂载同一路径时复用当前进程的扫描结果。手动刷新必须重新遍历并同步另一侧。
async function scan(s,useCache=false){
 if(scanLock||!s)throw Error('目录忙或不存在')
 scanLock=true;scanInfo={live:true,count:0}
 try{
 let rows=useCache&&indexes.get(s.id)
 if(!rows){
 let req=activeScans.get(s.id)
 if(!req){
 req=(async()=>{let rows=[],old=new Map(db.files.filter(x=>x.source===s.id).map(x=>[x.id,x]))
 await walk(s,s.path,rows,old)
 const known=libraries.main.count(s.id)+libraries.private.count(s.id)
 if(known&&rows.length<known*.75)throw Error('目录可见文件明显减少，保留原索引')
 indexes.set(s.id,rows);return rows})()
 activeScans.set(s.id,req)
 req.finally(()=>activeScans.delete(s.id)).catch(()=>{})
 }
 rows=await req
 }
 const count=applyIndex(s,rows)
 const peer=libraries[other],peerSource=peer.sources().find(v=>v.id===s.id)
 if(peerSource&&!peer.scanning()&&!useCache)peer.sync(peerSource,rows)
 scanInfo={live:false,count,at:Date.now()}
 }catch(e){s.offline=true;scanInfo={live:false,error:e.message,at:Date.now()};revision++;throw e}
 finally{scanLock=false}
}
// 只读旧数据库。缓存封面只从旧库的 resources 目录按文件名读取，不能信任数据库中的绝对路径。
async function recover(raw){
 if(!priv||job.live||scanLock)throw Error('请等待当前任务结束')
 const rootPath=raw?.trim().replace(/^"|"$/g,'')||p.join(process.env.APPDATA||os.homedir(),'kura')
 if(!p.isAbsolute(rootPath))throw Error('请填写完整路径')
 const dir=p.basename(rootPath).toLowerCase()==='kura.db'?p.dirname(rootPath):rootPath
 const filePath=[p.join(dir,'kura.db'),p.join(dir,'data','kura.db')].find(t=>fs.existsSync(t))
 if(!filePath)throw Error('未找到 kura.db，请选择旧版根目录或 data 目录')
 const norm=v=>String(v).replace(/[-_ ]/g,'').toUpperCase().replace(/^FC2PPV/,'FC2')
 const wanted=new Map(db.files.filter(x=>x.code).map(x=>[norm(x.code),x]))
 if(!wanted.size)throw Error('请先添加私人影片目录')
 const {DatabaseSync}=await import('node:sqlite')
 const old=new DatabaseSync(filePath,{readOnly:true,allowExtension:false})
 let rows,paths
 try{
 old.exec('PRAGMA trusted_schema=OFF')
 rows=old.prepare("select number,title,release_date,actors,tags,plot,studio,poster_urls,cover_urls,thumb_urls from items where title is not null").all()
 paths=new Map(old.prepare("select 1 from sqlite_master where type='table' and name='resources'").get()?old.prepare('select url,path from resources').all().map(v=>[v.url,v.path]):[])
 }finally{old.close()}
 const matches=rows.map(v=>[wanted.get(norm(v.number)),v]).filter(([x])=>x)
 if(!matches.length)throw Error('当前私人片库没有与旧库一致的番号')
 const list=v=>{try{const a=JSON.parse(v);return Array.isArray(a)?a:[]}catch{return []}}
 controller=new AbortController()
 job=db.jobs={total:matches.length,done:0,ok:0,partial:0,fail:[],live:true,now:'',started:Date.now(),imported:true}
 running++
 ;(async()=>{try{
 for(const [x,v] of matches){
 if(controller.signal.aborted)break
 job.now=x.code
 const m={...db.meta[x.group]}
 for(const [key,val] of Object.entries({title:v.title.toUpperCase().includes(x.code)?v.title:x.code+' · '+v.title,plot:v.plot,release:v.release_date,year:v.release_date?.slice(0,4),actor:list(v.actors).join(' · '),genre:list(v.tags).join(' · '),studio:v.studio,via:'Kura'}))if(val&&!m[key])m[key]=val
 if(!m.poster&&!x.poster)for(const u of [...list(v.poster_urls),...list(v.cover_urls),...list(v.thumb_urls)]){
 const path=paths.get(u);if(!path)continue
 try{
 const photo=p.join(p.dirname(filePath),'resources',p.basename(path))
 const st=await f.lstat(photo);if(!st.isFile()||st.size>16000000)continue
 const data=await f.readFile(photo)
 if(!(data[0]===255&&data[1]===216||data[0]===137&&data[1]===80||data.toString('ascii',8,12)==='WEBP'))continue
 const dest=x.group+'-legacy.jpg';await f.writeFile(p.join(home,dest),data);m.poster=dest;break
 }catch{}
 }
 if(!m.poster&&!x.poster)job.partial++
 db.meta[x.group]=m;job.ok++;job.done++
 if(job.done%50===0){save();revision++;await new Promise(r=>setImmediate(r))}
 }
 }catch(e){job.error=e.message}finally{job.live=false;revision++;running--;save()}})()
 return true
}
const catalog=[['interstellar','星际穿越',2014],['dune2','沙丘2',2024],['inception','盗梦空间',2010],['wanderingearth2','流浪地球2',2023],['oppenheimer','奥本海默',2023],['bladerunner2049','银翼杀手2049',2017],['matrix','黑客帝国',1999],['budapest','布达佩斯大饭店',2014],['inthemoodforlove','花样年华',2000],['parasite','寄生虫',2019],['forrestgump','阿甘正传',1994],['spiderverse','蜘蛛侠：纵横宇宙',2023]]
const pictures=new Map()
async function artwork(key,res){
 if(catalog.some(t=>t[0]===key))return res.writeHead(200,{'Content-Type':'image/jpeg'}).end(await f.readFile(p.join(web,'posters',key+'.jpg')))
 if(!/^[\da-f]{24}$/.test(key))return res.writeHead(404).end()
 const dest=p.join(home,'film-'+key+'.jpg')
 try{
 const url=pictures.get(key)||(db.wishes||[]).find(w=>w.poster==='artwork/'+key)?.imageUrl
 let data
 if(fs.existsSync(dest))data=await f.readFile(dest)
 else{data=await webGet(url,AbortSignal.timeout(14000),true);await f.writeFile(dest,data)}
 res.writeHead(200,{'Content-Type':data[0]===255?'image/jpeg':data[0]===137?'image/png':'image/webp'});res.end(data)
 }catch{res.writeHead(404).end()}
}
async function browse(query){
 const featured=catalog.map(([id,title,year])=>({type:'movie',id,title,year:String(year),poster:'artwork/'+id}))
 if(!query?.trim())return featured
 const local=featured.filter(x=>x.title.includes(query)||x.id.includes(query.toLowerCase()))
 let options
 try{options=await optionsFor({type:'movie'},query.trim(),AbortSignal.timeout(26000),true)}catch(e){if(local.length)return local;throw e}
 const found=new Set()
 const list=options.sort((a,b)=>Number(canon(b.title)===canon(query))-Number(canon(a.title)===canon(query))).flatMap(v=>{
 const id=v.subject||v.imdb,key=hash(v.img||String(id)),known=featured.find(t=>t.title===v.title&&t.year==v.year)
 if(found.has(key))return []
 found.add(key);if(v.img)pictures.set(key,v.img)
 return [{id,title:v.title,year:v.year,type:'movie',plot:v.via,poster:known?.poster||(v.img?'artwork/'+key:''),imageUrl:v.img}]
 })
 return list.length?list:local
}


async function probe(x){
 if(x.probe)return x.probe
 let bin=[p.join(root,'tools','ffprobe.exe'),p.join(process.env.USERPROFILE,'AppData/Local/Programs/kukkiri/ffmpeg/ffprobe.exe'),'D:\\kukkiri\\ffmpeg\\ffprobe.exe'].find(t=>fs.existsSync(t))||'ffprobe'
 try{let {stdout}=await promisify(execFile)(bin,['-v','error','-protocol_whitelist','file','-show_entries','stream=codec_type,width,height,codec_name,color_transfer:format=duration,bit_rate','-of','json','-i',x.path],{timeout:14000,windowsHide:true})
 const d=JSON.parse(stdout),v=d.streams.find(a=>a.codec_type==='video'&&a.width)
 if(v){x.probe={pixels:v.width+' × '+v.height,quality:v.width>=3800?'4K':v.width>=1900?'1080p':v.height+'p',codec:v.codec_name.toUpperCase(),rate:(d.format.bit_rate/1e6||0).toFixed(1),duration:+d.format.duration||0,hdr:['smpte2084','arib-std-b67'].includes(v.color_transfer),audio:d.streams.find(a=>a.codec_type==='audio')?.codec_name};save()}
 }catch{}
 return x.probe
}
async function art(id,type){
 const x=one(id);if(!x)return
 const key=type==='back'?'back':'poster'
 return db.meta[x.group]?.[key]?p.join(home,db.meta[x.group][key]):x[key]
}
function serve(x,req,res){
 if(!x)return res.writeHead(404).end()
 fs.stat(x.path,(err,st)=>{
 if(err)return res.writeHead(404).end()
 let range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/),start=+(range?.[1]||0),end=Math.min(st.size-1,+(range?.[2]||st.size-1))
 if(start>end)return res.writeHead(416).end()
 res.writeHead(range?206:200,{'Content-Type':/\.webm$/i.test(x.path)?'video/webm':/\.mkv$/i.test(x.path)?'video/x-matroska':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1,...range?{'Content-Range':'bytes '+start+'-'+end+'/'+st.size}:{}})
 if(req.method==='HEAD')return res.end()
 const stream=fs.createReadStream(x.path,{start,end});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
 })
}

// 局域网与桌面状态不能直接共用。这里裁掉宿主路径和配置，新增字段时需重新检查权限。
function padState(){
 const st=state()
 return {version,pad:true,priv,hasKey:st.hasKey,urls:[],prefs:{},stars:st.stars,wishes:st.wishes.map(({id,title,year,type,poster,score})=>({id,title,year,type,poster,score})),sources:[],files:st.files.map(x=>({...x,path:p.basename(x.path),poster:!!x.poster,back:!!x.back,subs:x.subs?.map(()=>1)}))}
}
const hosts=()=>Object.values(os.networkInterfaces()).flat().filter(n=>n.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address)).map(n=>n.address)
let padInfo
async function mobile(address){
 const settings=p.join(home,'pad.json')
 if(server){server.closeAllConnections();server.close();server=null;urls=[];padInfo=null;await f.unlink(settings).catch(()=>{});return}
 const adapters=hosts()
 const ip=adapters.includes(address)?address:adapters.find(s=>s.startsWith('192.168.'))||adapters[0]
 if(!ip)throw Error('未发现局域网地址')
 let conf
 try{conf=JSON.parse(await f.readFile(settings,'utf8'))}catch{}
 const token=/^[a-f0-9]{48}$/.test(conf?.token)?conf.token:randomBytes(24).toString('hex')
 const prefix='/'+token+'/',allowedItems=new Map()
 let origin=''
 const srv=http.createServer(async(req,res)=>{
 res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY')
 const json=data=>res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data))
 try{
 if(!req.url.startsWith(prefix)||'http://'+req.headers.host!==origin)return res.writeHead(404).end()
 const route=req.url.slice(prefix.length)
 if(/^track[/][a-f0-9]{24}$/.test(route)){
 const x=one(route.slice(6))
 const data=x?await track(x):''
 return res.writeHead(data?200:404,{'Content-Type':'text/vtt; charset=utf-8','Cache-Control':'no-store'}).end(data)
 }
 if(/^watch\/[a-f0-9]{24}$/.test(route))return serve(one(route.slice(6)),req,res)
 if(/^pic\/[a-f0-9]{24}\/(poster|back)$/.test(route)){
 const [,id,key]=route.split('/'),name=await art(id,key)
 if(!name)return res.writeHead(404).end()
 const buf=await f.readFile(name)
 return res.writeHead(200,{'Content-Type':buf[0]===137?'image/png':buf[0]===82?'image/webp':'image/jpeg'}).end(buf)
 }
 if(!priv&&route.startsWith('artwork/'))return await artwork(route.slice(8),res)
 if(req.method==='POST'&&route==='call'){
 if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return res.writeHead(403).end()
 let text='';req.setEncoding('utf8');for await(const c of req){text+=c;if(text.length>24000)throw Error()}
 const [op,args]=JSON.parse(text),a=args||{},call=(op,x)=>handle({sender:win.webContents},op,x)
 if(op==='ping')return json({result:true})
 if(op==='state')return json({result:padState()})
 if(op==='pulse')return json({result:{revision,scan:{live:scanLock,count:scanInfo.count},live:job.live,total:job.total,done:job.done}})
 if(op==='star'&&db.files.some(x=>x.group===a.key)){await call(op,{key:a.key});revision++;return json({result:padState()})}
 if(op==='watched'&&one(a.id))return json({result:await call(op,{id:a.id,start:!!a.start,delta:Number(a.delta)||0})})
 if(!priv&&op==='discover'){
 const list=await call(op,{q:String(a.q||'').slice(0,130)})
 if(allowedItems.size>200)allowedItems.clear()
 for(const x of list)allowedItems.set(x.type+x.id,x)
 return json({result:list})
 }
 if(!priv&&op==='wish'){
 const item=allowedItems.get(a.item.type+a.item.id)||db.wishes?.find(v=>v.id===a.item.id&&v.type===a.item.type)
 if(item){await call(op,{item});revision++;return json({result:padState()})}
 }
 return res.writeHead(403,{'Content-Type':'application/json'}).end(JSON.stringify({error:'该操作仅限电脑端'}))
 }
 if(!route||/^(?:bub\.js|bub\.css|bridge\.js|touch\.png|hero\.webp|\d+\.webp)$/.test(route)){
 let data=await f.readFile(p.join(web,route||'bub.html'))
 if(!route)data=data.toString().replace("default-src 'self'","connect-src 'self';default-src 'self'").replace('<script src="bub.js">','<script src="bridge.js"></script><script src="bub.js">').replace('<title>Bubideo</title>','<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="apple-touch-icon" href="touch.png"><title>'+(priv?'Bubideo · 私人':'Bubideo')+'</title>').replace('<body>','<body class="pad">')
 return res.writeHead(200,{'Content-Type':!route?'text/html;charset=utf-8':route.endsWith('.js')?'text/javascript;charset=utf-8':route.endsWith('.css')?'text/css;charset=utf-8':route.endsWith('.png')?'image/png':'image/webp'}).end(data)
 }
 res.writeHead(404).end()
 }catch{if(!res.headersSent)res.writeHead(400,{'Content-Type':'application/json'});res.end('{"error":"连接失败，请检查电脑端服务"}')}
 })
 const listen=port=>new Promise((ok,no)=>{srv.once('error',no);srv.listen(port,ip,()=>{srv.removeListener('error',no);ok()})})
 try{await listen(priv?23867:23866)}catch(e){if(e.code!=='EADDRINUSE')throw e;await listen(0)}
 try{
 origin='http://'+ip+':'+srv.address().port
 const url=origin+prefix
 const qr=(await import('./qrcode.cjs')).default(0,'M');qr.addData(url);qr.make()
 padInfo={url,svg:qr.createSvgTag(5,20)}
 await f.writeFile(settings,JSON.stringify({token}),{mode:0o600});server=srv;urls=[url]
 }catch(e){srv.close();throw e}
}


ipcMain.handle('bub',async(e,op,a={})=>{
 if(e.sender!==win.webContents)throw Error('无权访问')
 const x=one(a.id)
 if(priv&&['mobile','match','discover','findMedia','getMedia','key','settingsSave'].includes(op))throw Error('私人空间仅限本地使用');const cfg={gateway:true,...db.matchPrefs}
 switch(op){
case 'checkUpdate':return check()
case 'applyUpdate':return prepare(root,a.v,()=>Object.values(libraries).some(l=>l.busy()))
case 'autoSub':{
 if(!x)throw Error('资源不存在')
 running++
 try{
 const name=await autoSub(fmt(x),cfg,priv)
 x.subs=[...new Set([...(x.subs||[]),name.toLowerCase()])]
 revision++;save();return name
 }finally{running--}
}
case 'folders':return folders(a.path)
case 'auto':db.prefs.auto=!!a.on;save();if(a.on)scheduleFilms();return state()
case 'startjob':return begin(a)
case 'recover':return recover(a.path)
case 'job':return report()
case 'pulse':return {live:job.live,done:job.done,total:job.total,scan:scanInfo,revision}
case 'stopjob':again=false;controller?.abort();return report()

 case 'settings':return {gateway:cfg.gateway,gatekey:!!cfg.gatekey,feed:cfg.feed,dir:cfg.dir,key:!!cfg.key,token:!!cfg.token,auth:!!cfg.auth,archive:cfg.archive}
 case 'settingsSave':db.matchPrefs={gateway:a.gateway,gatekey:a.reset?'':a.gatekey||cfg.gatekey,dir:a.dir,feed:a.feed,archive:a.archive,key:a.reset?'':a.key||cfg.key,token:a.reset?'':a.token||cfg.token,auth:a.reset?'':a.auth||(cfg.feed===a.feed?cfg.auth:'')};save();return true
 case 'findMedia':{
 if(!a.title?.trim()||a.sub&&!x)throw Error('请填写片名')
 return findMedia({tmdb:x&&fmt(x).title===a.title?fmt(x).tmdb:null,title:a.title.trim(),year:a.year,ep:a.ep,path:x?.path},cfg,a.sub,db.files.map(fmt))}
 case 'getMedia':{
 const s=db.sources.find(v=>v.id===a.dest)
 running++
 try{
 const msg=await getMedia(a.ticket,cfg,s?.path)
 if(msg==='下载完成'&&s){try{await scan(s)}catch{return '已下载，请手动刷新目录'}}
 if(msg.startsWith('已配置')&&x){x.subs=Array.from(new Set([...x.subs,p.basename(msg.slice(4)).toLowerCase()]));save()}
 return msg
 }finally{running--}}

 case 'discover':{
 if(!db.api||!a.q?.trim())return browse(a.q)
 const url='https://api.themoviedb.org/3/'+(a.q?'search/multi':'trending/all/week')+'?language=zh-CN&api_key='+encodeURIComponent(db.api)+'&query='+encodeURIComponent(a.q||'')
 const r=await net.fetch(url,{signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error('TMDB 返回 '+r.status)
 return (await r.json()).results.filter(v=>['tv','movie'].includes(v.media_type)).map(v=>({id:v.id,title:v.title||v.name,year:(v.release_date||v.first_air_date||'').slice(0,4),type:v.media_type,plot:v.overview,score:v.vote_average?.toFixed(1),poster:/^\/[\w.-]+$/.test(v.poster_path)?'https://image.tmdb.org/t/p/w342'+v.poster_path:''}))
 }
 case 'wish':{
 db.wishes??=[]
 if(db.wishes.some(w=>w.id===a.item.id&&w.type===a.item.type))db.wishes=db.wishes.filter(w=>w.id!==a.item.id||w.type!==a.item.type)
 else db.wishes.push(a.item)
 save();break}
 case 'watched':{if(!x)throw Error('找不到该资源');const h=db.history[x.id]??={};h.last=Date.now();if(a.start)h.plays=(h.plays||0)+1;h.seconds=(h.seconds||0)+Math.max(0,Math.min(60,Number(a.delta)||0));save();return h}
 case 'state':break
 case 'add':{
 const folder=a.path?.trim()||(await dialog.showOpenDialog(win,{properties:['openDirectory']})).filePaths[0]
 if(!folder)return state()
 if(!p.isAbsolute(folder))throw Error('请输入绝对路径或 SMB 共享路径')
 if(scanLock)throw Error('扫描中');const path=p.resolve(folder)
 if(db.sources.some(s=>[path.toLowerCase(),s.path.toLowerCase()].some((v,i)=>{const rel=p.relative(v,i?path:s.path);return !rel||!rel.startsWith('..')&&!p.isAbsolute(rel)})))throw Error('该路径与已添加的目录重叠')
 scan({name:a.name?.trim()||p.basename(path)||path,path,type:a.type,id:hash(path)},true).catch(()=>{});return {queued:true}}
 case 'refresh':if(scanLock)throw Error('扫描中');scan(db.sources.find(s=>s.id===a.id)).catch(()=>{});return {queued:true}
 case 'remove':indexes.delete(a.id);if(scanLock)throw Error('扫描中');db.sources=db.sources.filter(s=>s.id!==a.id);db.files=db.files.filter(s=>s.source!==a.id);save();break
 case 'star':db.stars=db.stars.includes(a.key)?db.stars.filter(k=>k!==a.key):db.stars.concat(a.key);save();break
 case 'key':db.api=a.key.trim();save();if(db.api)scheduleFilms();break
 case 'match':{let results=await manualMovie(x,a.q,a.pick);if(results)return results;break}
 case 'probe':return probe(x)
 case 'play':case 'show':{
 if(!x||!vid.test(x.path)||!(await f.stat(x.path).catch(()=>null))?.isFile())throw Error('文件已离线')
 if(op==='show'){
 // 只接受后端索引中的文件。原生定位失败时尝试打开父目录并说明降级。
 try{await promisify(execFile)(p.join(root,'Bubideo.exe'),['--locate',x.path],{windowsHide:true,timeout:20000});return {selected:true}}
 catch{
 await new Promise((ok,no)=>spawn('explorer.exe',[p.dirname(x.path)],{windowsHide:false}).once('spawn',ok).once('error',()=>no(Error('无法打开文件夹，请检查共享路径和访问权限'))))
 return {selected:false}
 }
 }
 else{const err=await shell.openPath(x.path);if(err)throw Error(err);const prev=db.history[x.id];db.history[x.id]={last:Date.now(),plays:(prev?.plays||0)+1};save()}break}
 case 'pair':if(a.toggle)await mobile(a.ip);return {...padInfo,hosts:hosts()}
 case 'private':return libraries[other].url
 case 'min':win.minimize();return
 case 'max':win.isMaximized()?win.unmaximize():win.maximize();return
 case 'close':win.close();return
 }return state()
})
const tok=randomBytes(24).toString('hex'),prefix='/'+tok+'/'
win={webContents:{send(){}},minimize(){},maximize(){},unmaximize(){},isMaximized(){return false},close(){setTimeout(()=>process.exit(),200)}}
let last=Date.now()
const serverLocal=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY')
 try{
 if(req.headers.host!=='127.0.0.1:'+serverLocal.address().port||!req.url.startsWith(prefix))return res.writeHead(404).end()
 last=globalThis.activeAt=Date.now()
 const route=req.url.slice(prefix.length)
 if(/^track[/][a-f0-9]{24}$/.test(route)){
 const x=one(route.slice(6))
 const data=x?await track(x):''
 return res.writeHead(data?200:404,{'Content-Type':'text/vtt; charset=utf-8','Cache-Control':'no-store'}).end(data)
 }
 if(/^watch\/[a-f0-9]{24}$/.test(route))return serve(one(route.slice(6)),req,res)
 if(req.method==='POST'&&route==='call'){
 if(req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')throw Error('无效请求')
 let b='';req.setEncoding('utf8');for await(const c of req){b+=c;if(b.length>24000)throw Error('参数过长')}
 const [op,args]=JSON.parse(b);const result=op==='ping'?true:await handle({sender:win.webContents},op,args||{})
 return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({result}))
 }
 if(/^pic\/[a-f0-9]{24}\/(poster|back)$/.test(route)){let [,id,key]=route.split('/'),name=await art(id,key);if(name)return res.writeHead(200,{'Content-Type':'image/jpeg'}).end(await f.readFile(name))}
 if(!priv&&route.startsWith('artwork/'))return await artwork(route.slice(8),res)
 if(!route||/^(?:bub\.js|bub\.css|bridge\.js|hero\.webp|\d+\.webp)$/.test(route)){
 let data=await f.readFile(p.join(web,route||'bub.html'))
 if(!route)data=data.toString().replace("default-src 'self'","connect-src 'self';default-src 'self'").replace('<script src="bub.js">','<script src="bridge.js"></script><script src="bub.js">')
 return res.writeHead(200,{'Content-Type':!route?'text/html;charset=utf-8':route.endsWith('.js')?'text/javascript;charset=utf-8':route.endsWith('.css')?'text/css;charset=utf-8':'image/webp'}).end(data)
 }
 res.writeHead(404).end()
 }catch(e){if(!res.headersSent)res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.message}))}
})
serverLocal.listen(0,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+serverLocal.address().port+prefix
 libraries[scope]={url,count:id=>db.files.filter(x=>x.source===id).length,scanning:()=>scanLock,sync:applyIndex,sources:()=>db.sources,busy:()=>!!(running||server||scanLock)};if(priv){if(process.argv.includes("--desktop"))console.log("private:"+url);return}console.log(url)
 if(!process.argv.includes('--test'))spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true})
})

}}



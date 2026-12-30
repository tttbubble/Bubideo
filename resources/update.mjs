import {version} from './version.mjs'
import {createHash} from 'node:crypto'
import {spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

export function newer(a,b=version){
 if(!/^0\.(0[1-9]|[1-9]\d+)\.[1-9]\d*$/.test(a))return false
 const [,x,y]=a.split('.').map(Number),[,i,j]=b.split('.').map(Number)
 return x>i||x===i&&y>j
}
const repo='tttbubble/Bubideo'
export async function check(){
 const r=await fetch('https://api.github.com/repos/'+repo+'/releases/latest',{signal:AbortSignal.timeout(15000)})
 if(r.status===404)return {message:'暂未找到正式发行版，请稍后再试。'}
 if(!r.ok)throw Error('GitHub 查询失败 '+r.status)
 const release=await r.json(),v=release.tag_name?.replace(/^v/,'')
 if(!newer(v))return {message:'没有更新的正式版本'}
 const name='Bubideo-'+v+'-Windows-iPad.zip'
 const asset=release.assets.find(a=>a.name===name)
 // 只信任固定仓库 API 返回的发行附件摘要，不接收界面传入的下载地址。
 if(!asset||!/^sha256:[a-f0-9]{64}$/.test(asset.digest)||asset.size>250e6)throw Error('新版缺少可校验的 Windows 包')
 return {v,url:'https://github.com/'+repo+'/releases/download/'+release.tag_name+'/'+name,digest:asset.digest,size:asset.size,notes:String(release.body||'').slice(0,900)}
}
let pending=false
export async function prepare(root,v,busy){
 if(!process.argv.includes('--desktop'))throw Error('请使用 Bubideo.exe 更新')
 if(pending||busy())throw Error('请先停止共享或等待后台任务结束')
 pending=true
 try{
 const a=await check()
 if(!a.v||v!==a.v)throw Error('版本变化，请重新检查')
 const r=await fetch(a.url,{signal:AbortSignal.timeout(180000)})
 if(!r.ok)throw Error('更新下载失败 '+r.status)
 const data=Buffer.from(await r.arrayBuffer())
 if(data.length!==a.size||'sha256:'+createHash('sha256').update(data).digest('hex')!==a.digest)throw Error('更新包校验失败')
 if(busy())throw Error('后台仍有任务，请稍后更新')
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'Bubideo-'))
 await fs.writeFile(path.join(dir,'upgrade.zip'),data)
 await fs.copyFile(path.join(root,'resources','upgrade.ps1'),path.join(dir,'upgrade.ps1'))
 const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','RemoteSigned','-File',path.join(dir,'upgrade.ps1'),root,String(process.ppid),v],{cwd:dir,windowsHide:true,detached:true,stdio:'ignore'})
 child.unref()
 await new Promise((yes,no)=>{child.once('error',no);child.once('spawn',yes)})
 for(let n=0;n<120;n++){
 await new Promise(ok=>setTimeout(ok,500))
 if(await fs.stat(path.join(dir,'ready')).catch(()=>null))return true
 if(child.exitCode!==null)break
 }
 throw Error('更新程序无法启动或解压，请检查 PowerShell 策略及磁盘空间')
 }catch(e){pending=false;throw e}
}

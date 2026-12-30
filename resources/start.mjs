import {execFileSync} from 'node:child_process'
import {setGlobalProxyFromEnv} from 'node:http'
globalThis.connection='直连'
try{
 if(process.platform==='win32'&&!process.env.HTTPS_PROXY){
 const text=execFileSync('reg.exe',['query','HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'],{windowsHide:true,encoding:'utf8',timeout:2500})
 if(/ProxyEnable\s+REG_DWORD\s+0x1\b/i.test(text)){
 const s=text.match(/ProxyServer\s+REG_SZ\s+([^\r\n]+)/i)?.[1]?.trim()||''
 const addr=s.match(/(?:^|;)https=([^;]+)/i)?.[1]||s.match(/(?:^|;)http=([^;]+)/i)?.[1]||s
 if(/^(?:https?:\/\/)?[a-z\d._-]+:\d{1,5}$/i.test(addr)){process.env.HTTPS_PROXY=addr.includes('://')?addr:'http://'+addr;connection='Windows 代理'}
 }
 }else if(process.env.HTTPS_PROXY)connection='环境代理'
 if(process.env.HTTPS_PROXY){process.env.NO_PROXY=[process.env.NO_PROXY,'127.0.0.1','localhost'].filter(Boolean).join(',');setGlobalProxyFromEnv()}
}catch{}
globalThis.indexes=new Map()
globalThis.activeScans=new Map()

globalThis.libraries={}
globalThis.activeAt=Date.now()
await import('./local.mjs?private')
await import('./local.mjs?main')
setInterval(()=>{if(Date.now()-globalThis.activeAt>180000&&!Object.values(libraries).some(x=>x.busy()))process.exit()},30000)

window.bub={watch(){},async call(op,a){if(op==='add'&&!a.path?.trim())throw Error('浏览器模式下请填写完整目录路径');const r=await fetch('call',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify([op,a])});const d=await r.json();if(d.error)throw Error(d.error);return d.result}}
setInterval(()=>window.bub.call('ping').catch(()=>{}),25000);document.addEventListener("DOMContentLoaded",()=>{let style=document.createElement("style");style.textContent=".wnd{display:none}";document.head.append(style)})
window.chrome?.webview?.addEventListener("message",ev=>{const field=document.getElementById("dir");if(field&&typeof ev.data==="string")field.value=ev.data})


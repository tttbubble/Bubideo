
const $=v=>document.getElementById(v),page=$('page'),modal=$('modal'),nav=$('nav'),api=window.bub.call
const paths={search:'M20 20l-5-5 M17 10A7 7 0 1 1 3 10a7 7 0 1 1 14 0',mobile:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 18h2',disk:'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM3 12h18M7 8h1m-1 8h1M15 8h2m-2 8h2',min:'M5 12H19',max:'M5 5h14v14H5Z',close:'M5 5l14 14M5 19L19 5',plus:'M12 4v16M4 12h16',ok:'M4 12l5 5L20 6',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',lock:'M5 11h14v10H5ZM8 11V7a4 4 0 0 1 8 0v4M12 15v2',play:'M6 4l14 8-14 8Z',info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 7.5v.4',folder:'M2 6h7l2 2h11l-2 12H3Z',heart:'M12 21S2 15 2 8a5 5 0 0 1 10 0 5 5 0 0 1 10 0c0 7-10 13-10 13Z'}
const icon=k=>k?'<svg viewBox="0 0 24 24"><path d="'+paths[k]+'" '+(k==='play'?'fill="currentColor"':'')+'/></svg>':''
const logo='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none" stroke="none"><defs><linearGradient id="base" x2=".7" y2="1"><stop stop-color="#28374e"/><stop offset="1" stop-color="#090c19"/></linearGradient><linearGradient id="up" x1=".1" y1=".15" x2=".9" y2=".83"><stop stop-color="#c1fff6"/><stop offset=".47" stop-color="#55f3e1"/><stop offset="1" stop-color="#0ca3e2"/></linearGradient><linearGradient id="down" x1=".85" y1=".18" x2=".18" y2="1"><stop stop-color="#ae8bff"/><stop offset=".5" stop-color="#7482ff"/><stop offset="1" stop-color="#38dfea"/></linearGradient></defs><rect x="2" y="2" width="124" height="124" rx="33" fill="url(#base)" stroke="#748499" stroke-opacity=".44" stroke-width="2"/><path fill="url(#down)" d="M31 73L51 61 51 84 85 64 51 44 51 24 96 50C114 60 111 78 96 86L53 110C42 116 31 109 31 99Z"/><path fill="url(#up)" d="M31 91V34C31 20 43 14 55 21L96 45C104 50 109 57 109 68C106 61 100 58 93 54L51 78C40 84 35 86 31 91ZM51 43V60L66 51Z" fill-rule="evenodd"/></svg>'
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(action,label='',ic='',cls='btn',key='',title='')=>'<button data-a="'+action+'" data-k="'+esc(key)+'" class="'+cls+'" title="'+esc(title||label)+'">'+icon(ic)+esc(label)+'</button>'
const samples=['轨道之外','雨夜东京','极峰','赤影','尘土飞扬','深海之下','聚光灯','暗夜迷踪','夏日归途','霓虹回路','潮汐之城','独奏'].map((title,i)=>({title,id:'s'+i,group:'s'+i,sample:true,type:[1,6,7,9].includes(i)?'tv':'movie',year:2025-i%5,quality:i%3===1?'1080p':'4K',genre:['科幻 · 冒险','悬疑 · 剧情','纪录 · 冒险','动作 · 历史','运动 · 动作','自然 · 纪录','剧情 · 音乐','犯罪 · 悬疑','动画 · 治愈','动作 · 科幻','悬疑 · 冒险','音乐 · 剧情'][i],plot:['一场突如其来的通讯中断，让她独自降落在陌生星球。最后一艘返航飞船即将离开，而地平线尽头传来了另一个人的呼吸声。','东京的最后一班列车驶离站台，她撑起那把红伞，赴一场迟到了十年的约。','一支小队踏上雪线之上的未知山路。风暴逼近，留给他们登顶的时间只剩六个小时。','日落之前，浪人必须带着一封密信穿过被封锁的古城。'][i],poster:i+'.webp',back:i?i+'.webp':'hero.webp'}))
let state,groups=[],view='home',q='',slide=0,sort='new',kind='',limit=48,toastTimer,current='',pre='',width=6
const tabs={home:'首页',discover:'发现',movie:'电影',tv:'剧集',stars:'我的片单',private:'私人空间'}
function msg(t){clearTimeout(toastTimer);$('toast').textContent=t;toastTimer=setTimeout(()=>$('toast').textContent='',4300)}
function group(){
 const m=new Map()
 for(const x of state.files.length||state.priv?state.files:samples){if(!m.has(x.group))m.set(x.group,{...x,items:[]});const g=m.get(x.group);g.items.push(x);g.actor||=x.actor;if(x.title.length>g.title.length)g.title=x.title;g.ltx||=x.ltx;g.cracked||=x.cracked;g.last=Math.max(x.last||0,g.last||0);g.added=Math.max(g.added||0,x.added||0);if(x.poster&&!g.poster){g.poster=x.poster;g.pid=x.id}}
 groups=[...m.values()]
 for(const g of groups){g.items.sort((a,b)=>g.type==='tv'?a.path?.localeCompare(b.path,'zh',{numeric:true}):b.size-a.size);g.best=g.items[0]}
}
const get=k=>groups.find(g=>g.group===k),star=g=>state.stars.includes(g.group)
const image=(g,wide=false)=>{const key=wide&&g.back?'back':'poster';return g[key]?'<img class="'+(state.priv&&!wide?'privateCover':'')+'" loading="lazy" src="'+(g.sample?g[key]:(location.protocol==='http:'?'pic/':'bub://')+(key==='poster'?g.pid||g.id:g.id)+'/'+key)+'" alt="">':''}
function header(){
 nav.innerHTML='<button id="brand" data-a="nav" data-k="home">'+logo+'Bubideo</button><nav>'+Object.entries(state.priv?{home:'私人片库',stars:'我的片单',history:'播放历史',private:'返回普通库'}:tabs).map(([k,v])=>button('nav',v,k==='private'?'lock':'',view===k?'sel':'',k)).join('')+'</nav><div class="fill"></div><label class="search">'+icon('search')+'<input id="search" placeholder="输入片名，回车找资源" value="'+esc(q)+'"><kbd>Ctrl K</kbd></label>'+button('finder','找资源','search','')+button('mobile','','mobile','','','手机播放')+button('nav','','disk',view==='sources'?'sel':'','sources','媒体源与设置')+button('nav','B','','acct','history','播放历史')+'<div class="wnd">'+['min','max','close'].map((x,i)=>button(x,'',x,'','',['最小化','最大化','关闭'][i])).join('')+'</div>'
 if(!state.priv)nav.querySelector('[data-a=finder]').insertAdjacentHTML('afterend',button('jobs','刮削','disk'));if(state.priv){$('search').parentNode.insertAdjacentHTML('afterend',button('jobs','刮削中心','search'));nav.querySelectorAll('[data-a=finder]').forEach(x=>x.remove());$('search').placeholder='搜索番号、片名、演员'}
 if(state.pad)$('search').placeholder='搜索本库';$('search').oninput=e=>{q=e.target.value.trim();limit=48;render();scrollTo(0,0)}
}
const quality=g=>g.best?.probe?.quality||g.quality||''
function meta(g){return '<div class="meta">'+(g.score?'<b>★ '+esc(g.score)+'</b>':'')+[g.year,g.type==='tv'?'剧集':'电影',g.genre].filter(Boolean).map(esc).join(' <span>·</span> ')+(quality(g)?'<small>'+esc(quality(g))+'</small>':'')+(g.sample?'<small>示例</small>':'')+'</div>'}
function actions(g){return '<div class="actions">'+button(g.sample||g.type==='tv'?'detail':'play',g.sample?'查看详情':g.type==='tv'?'选择剧集':'立即播放',g.sample?'info':'play','btn main',g.sample||g.type==='tv'?g.group:g.best.id)+button('star',star(g)?'已加入片单':'加入片单',star(g)?'ok':'plus','btn',g.group)+'</div>'}
function hero(){
 const list=groups.filter(g=>g.back||g.poster).slice(0,4);if(!list.length)list.push(...groups.slice(0,4))
 slide=slide%list.length||0;const g=list[slide];if(!g)return ''
 return '<div class="hero">'+image(g,true)+'<div><div class="eyebrow">今日精选 &nbsp; / &nbsp; SPOTLIGHT</div><h1>'+esc(g.title)+'</h1>'+meta(g)+'<p>'+esc(g.plot||g.best?.path||'Bubideo 视觉样片')+'</p>'+actions(g)+'</div><div class="pager"><span class="pos">0'+(slide+1)+' / 0'+list.length+'</span>'+list.map((x,i)=>'<button data-a="slide" data-k="'+i+'" title="'+esc(x.title)+'" class="peek '+(slide===i?'here':'')+'">'+image(x,true)+'</button>').join('')+(list.length>1?button('slide','','prev','round',(slide+list.length-1)%list.length,'上一部')+button('slide','','next','round',(slide+1)%list.length,'下一部'):'')+'</div></div>'
}
function card(g){return '<button class="card" data-a="detail" data-k="'+g.group+'"><span class="art">'+(image(g)||'<em>'+esc(g.title)+'</em>')+(quality(g)?'<span class="badge">'+esc(quality(g))+'</span>':'')+(g.items.length>1?'<span class="badge count">'+g.items.length+(g.type==='tv'?' 集':' 份')+'</span>':'')+'</span><strong>'+(g.ltx?'LTX · ':g.cracked?'破解 · ':'')+esc(g.title)+'</strong><span class="sub">'+[g.year,g.actor||g.genre|| (g.type==='tv'?'剧集':'电影')].filter(Boolean).map(esc).join(' · ')+'</span></button>'}
function section(title,arr,link='',label='查看全部'){
 return '<div class="section"><div class="head"><h2>'+esc(title)+'</h2><div class="fill"></div>'+(link?button(link==='add'?'add':'nav',label+'  ›','','',link):'')+'</div><div class="grid" style="--cols:'+width+'">'+arr.map(card).join('')+'</div></div>'}
function screen(t,s,c){return '<div class="screen"><h1>'+esc(t)+'</h1><p class="mute">'+esc(s)+'</p>'+c+'</div>'}
function sources(){return screen('媒体源与设置 · '+state.version,'同时连接电脑和极空间 Z4Pro。仅建立索引，保留原始文件结构。','<div class="panel"><div class="head"><h2>影视目录</h2>'+(!state.pad?button('update','检查更新','disk','btn'):'')+'<div class="fill"></div>'+button('add','添加媒体源','plus','btn main')+'</div>'+state.sources.map(s=>'<div class="row"><div><b>'+esc(s.name)+' · '+state.files.filter(x=>x.source===s.id).length+' 份'+(s.offline?' · 离线':'')+'</b><span class="mute">'+esc(s.path)+'</span></div>'+button('refresh','更新索引','','btn',s.id)+button('remove','移除','','btn',s.id)+'</div>').join('')+'<p>使用 Windows 已授权的映射盘或共享路径。建议为极影视共用目录授予只读权限。同一目录可在两个空间分别添加。</p></div><div class="panel"><h3>在线资料 · TMDB</h3><p>可选，仅用于电影与剧集在线资料。Cue 找资源、本地播放和私人库均可留空。<a style="color:#61ead2" href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">申请 API Key（v3）↗</a> 密钥保存在当前便携目录，分享前请清除。</p><input id="apiKey" type="password" class="field" placeholder="'+(state.hasKey?'已配置，输入新密钥替换':'输入 TMDB API Key')+'"><div class="actions">'+button('key','保存密钥')+button('clearKey','清除')+'</div><p class="mute">This product uses the TMDB API but is not endorsed or certified by TMDB.</p></div><div class="panel"><h3>设备与播放</h3><p>电脑使用系统默认播放器。手机可通过同一局域网播放普通库资源。</p>'+button('mobile','连接手机','mobile')+'</div>')}
let pageObserver=null
function render(){pageObserver?.disconnect();pageObserver=null;document.body.classList.toggle('browse',view==='discover'&&!q);
 group();if(state.pad&&!state.files.length&&view!=='discover'){page.innerHTML=screen('片库为空','请在 Windows 端添加目录','');return}nav.classList.toggle('solid',!!q||view!=='home'||scrollY>16)
 if(state.priv&&view==='all'&&!q&&!state.files.length){page.innerHTML=screen('私人片库','独立索引 · iPad 共享需单独开启 · 未加密。',button('add','添加私人目录','plus','btn main'));return}if(!q&&view==='discover'){page.innerHTML=discover();bindCinema();return}if(!q&&view==='sources'){page.innerHTML=sources();if(state.priv){page.querySelectorAll('.panel:not(:first-of-type)').forEach(x=>x.remove());page.querySelector('h1').textContent='私人目录管理'}return}
 const recent=groups.filter(g=>g.last).sort((a,b)=>b.last-a.last)
 if(!q&&view==='home'){
 let arr=groups.slice().sort((a,b)=>b.added-a.added)
 page.innerHTML=hero()+(!state.files.length?section('探索影片',arr.slice(1,7),'add','示例片库 · 接入我的媒体源'):(recent.length?section('最近播放',recent.slice(0,width),'history'):'')+section('最近入库',arr.slice(0,width),'all'))+(!state.files.length?section('更多精选',[...arr.slice(7),arr[0]],'all'):section('我的片单',groups.filter(star).slice(0,width),'stars'));return
 }
 let arr=q?groups.filter(g=>[g.title,g.genre,g.year,g.actor,g.code,...g.items.map(x=>x.path)].join(' ').toLowerCase().includes(q.toLowerCase())):view==='stars'?groups.filter(star):view==='history'?recent:view==='all'?groups:groups.filter(g=>g.type===view)
 if(kind)arr=arr.filter(g=>kind==='ltx'?g.ltx:kind==='cracked'?g.cracked:kind==='multi'?g.items.length>1:kind==='sub'?g.items.some(x=>x.subs?.length):g.items.some(x=>(x.probe?.quality||x.quality)===kind))
 if(view!=='history'||q)arr.sort((a,b)=>sort==='title'?a.title.localeCompare(b.title,'zh',{numeric:true}):sort==='size'?(b.best.size||0)-(a.best.size||0):sort==='year'?Number(b.year)-Number(a.year):b.added-a.added)
 const labels={new:'最近入库',title:'名称 A–Z',year:'上映年份',size:'文件大小'}
 page.innerHTML=screen(q?'搜索结果':tabs[view]||({all:state.priv?'私人片库':'全部影片',history:'最近播放'}[view]),arr.length+' 部'+(!state.files.length&&!state.priv?' · 示例片库':''),'<div class="actions">'+Object.entries({'':'全部','4K':'4K','1080p':'1080p',sub:'外挂字幕',multi:'多份资源',...(state.priv?{ltx:'LTX',cracked:'破解'}:{})}).map(([k,v])=>button('kind',v,'','pill '+(kind===k?'sel':''),k)).join('')+'<div class="fill"></div>'+button('size',width===6?'放大海报':'标准海报','','pill')+(view==='history'?'':'<select id="sort">'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'" '+(k===sort?'selected':'')+'>'+v+'</option>').join('')+'</select>')+'</div>'+(arr.length?section('',arr.slice(0,limit))+(arr.length>limit?'<div id="nextBatch" style="height:1px"></div>':''):'<div class="empty">'+icon('folder')+'<h2>暂无匹配影片</h2>换个筛选条件，或连接新的媒体目录。<br>'+button('add','添加媒体源')+'</div>'))
 // 仅追加下一批，保留已加载海报及滚动位置。切换分类后旧观察器立即失效。
 const end=$('nextBatch'),grid=page.querySelector('.grid')
 if(end&&grid){
  const observer=new IntersectionObserver(entries=>{
   if(observer!==pageObserver||!end.isConnected||!entries.some(e=>e.isIntersecting))return
   observer.unobserve(end)
   const batch=arr.slice(limit,limit+48)
   grid.insertAdjacentHTML('beforeend',batch.map(card).join(''))
   limit+=batch.length
   if(limit>=arr.length){end.remove();observer.disconnect();pageObserver=null}
   else observer.observe(end)
  },{rootMargin:'0px 0px 380px 0px'})
  pageObserver=observer
  observer.observe(end)
 }
 if($('sort'))$('sort').onchange=e=>{sort=e.target.value;render()}
}
function popup(html){modal.innerHTML=button('dismiss','','close','round close','','关闭')+html;if(!modal.open)modal.showModal();modal.scrollTop=0}
function box(title,content){popup('<div class="dt"><h2>'+esc(title)+'</h2>'+content+'<p id="note"></p></div>')}
function detail(g){
 current=g.group
 popup('<div class="detailimg">'+image(g,true)+'<h1>'+esc(g.title)+'</h1>'+meta(g)+'</div><div class="dt"><p>'+esc(g.plot||(g.sample?'原创视觉样片，用于预览片库界面。':'暂无简介。'))+'</p>'+(g.via?'<p class="mute">'+[g.via,g.studio,g.release,g.actor].filter(Boolean).map(esc).join(' · ')+'</p>':'')+'<div class="actions">'+button('star',star(g)?'已加入片单':'加入片单',star(g)?'ok':'plus','btn',g.group)+(g.sample?button('add','连接真实片库','disk','btn main'):state.priv?(g.code?button('jobs','刮削资料','search','btn main',g.id):''):button('lookup','匹配资料','search','btn',g.id))+'</div>'+(g.sample?'':'<h3>'+(g.type==='tv'?'剧集':'资源与位置')+' · '+g.items.length+'</h3>'+g.items.map(x=>'<div class="row"><div><b>'+esc((x.ltx?'LTX · ':x.cracked?'破解 · ':'')+(x.ep||state.sources.find(y=>y.id===x.source)?.name))+' · '+(x.size/1073741824).toFixed(2)+' GiB <span id="i'+x.id+'"></span></b><span class="mute">'+esc(x.path)+(x.seconds?' · 内置累计 '+Math.floor(x.seconds/60)+' 分 '+Math.floor(x.seconds%60)+' 秒':'')+(x.subs?.length?' · '+x.subs.length+' 份字幕':'')+'</span></div>'+(state.pad?'':button('autoSub','自动配中文字幕','','btn',x.id,'联网查询视频指纹，保存到视频旁'))+(state.priv?'':button('upgrade','版本','','btn',x.id)+button('subs','字幕','','btn',x.id))+button('show','','folder','round',x.id,'打开位置')+button('inside','内置播放','play','btn main',x.id)+button('play','默认播放器','','btn',x.id)+'</div>').join(''))+'<p id="note"></p></div>')
 if(state.pad)return; (async()=>{for(const x of g.items.slice(0,6)){if(!$('i'+x.id))break;const v=x.probe||await api('probe',{id:x.id});if(v&&$('i'+x.id)){x.probe=v;$('i'+x.id).textContent=' · '+[v.quality,v.hdr?'HDR':'',v.codec,v.rate+' Mbps',v.audio].filter(Boolean).join(' · ')}}})().catch(()=>{})
}
function go(k){closeDock();if(state.priv&&k==='home')k='all';q='';view=k;kind='';limit=48;slide=0;modal.close();header();render();scrollTo(0,0)}
function back(){if($('dock')){closeDock();return}if(modal.open)modal.close();else if(q||view!=='home')go('home')}
function note(t){if(modal.open&&$('note'))$('note').textContent=t;else msg(t)}
async function act(a,k){if(state.pad&&a==='play')a='inside';
 if(!state.pad&&await extra(a,k))return
 if(await studio(a,k))return
 if(await finderAction(a,k))return

 if(a==='explore')return runDiscovery($('word').value)
 if(a==='focusfilm'){selected=+k;return render()}
 if(a==='mode'){if(k==='all')return runDiscovery('');sourceTab=k;selected=0;return render()}
 if(a==='wish'){state=await api('wish',{item:[...hits,...state.wishes].find(x=>x.type+x.id===k)});render();return}
 if(a==='nav'&&k==='private'){location.replace(await api('private'));return}
 if(a==='nav')return go(k)
 if(a==='dismiss')return modal.close()
 if(['min','max','close'].includes(a))return api(a)
 if(a==='slide'){slide=+k;return render()}
 if(a==='kind'){kind=k;limit=48;return render()}
 if(a==='size'){width=width===6?4:6;return render()}

 if(a==='detail')return detail(get(k))
 if(a==='star'){state=await api('star',{key:k});render();if(modal.open)detail(get(k));return}

 if(a==='mobile'||a==='toggle')return sharing(a)
 if(a==='add'&&state.priv)return box('添加私人目录','<p>可与普通库共用目录，只收录识别出的番号。私人空间未加密。</p><input class="field" id="name" placeholder="目录名称（选填）"><input type="hidden" id="type" value="movie"><input class="field" id="dir" placeholder="本机或 NAS 文件夹完整路径">'+button('pickdir','浏览…','folder')+button('choose','加入私人片库','folder','btn main'))
 if(a==='add')return box('添加媒体源','<p>自动分流番号。混合目录请先关闭自动刮削并检查分类。</p><input class="field" id="name" placeholder="名称，例如 极空间 Z4Pro"><select class="field" id="type"><option value="auto">自动区分电影与剧集</option><option value="tv">电视剧目录</option><option value="movie">电影目录</option></select><input class="field" id="dir" placeholder="可直接输入 \\\\NAS\\共享目录，或点击浏览">'+button('pickdir','浏览…','folder')+button('choose','选择或连接目录','folder','btn main'))
 if(a==='choose'){await api('add',{name:$('name').value,type:$('type').value,path:$('dir').value});go('home');msg('正在后台索引');setTimeout(tick,200);return}
 if(a==='refresh'){await api(a,{id:k});msg('正在后台刷新');setTimeout(tick,200);return}
 if(a==='remove'){if(a==='remove'&&!confirm('仅移除该媒体源的索引，保留硬盘文件。继续？'))return;state=await api(a,{id:k});return render()}
 if(a==='inside'){
 const x=state.files.find(v=>v.id===k)
 box(x.title,'<video controls autoplay playsinline style="width:100%;max-height:62vh;background:black" src="watch/'+x.id+'"><track default kind="subtitles" srclang="zh" label="中文" src="track/'+x.id+'"></video><div class="actions">'+button('detail','返回详情','','btn',x.group)+button('play','默认播放器','play','btn',x.id)+'</div>')
 const video=modal.querySelector('video')
 let since=0,started=false
 function flush(){if(!since)return;let delta=(performance.now()-since)/1000;since=0;api('watched',{id:k,delta}).then(h=>Object.assign(x,h)).catch(()=>{})}
 video.onplaying=()=>{if(!since)since=performance.now();if(!started){started=true;api('watched',{id:k,start:true}).catch(()=>{})}}
 video.onpause=video.onwaiting=video.onseeking=video.onended=flush
 video.ontimeupdate=()=>{if(since&&performance.now()-since>15000){flush();since=performance.now()}}
 video.onerror=()=>note(state.pad?'Safari 不支持该编码，请切换其他版本':'当前浏览器无法播放该格式，试试默认播放器。')
 const stop=()=>{flush();video.pause();observer.disconnect();modal.removeEventListener('close',stop)}
 const observer=new MutationObserver(()=>{if(!video.isConnected)stop()})
 observer.observe(modal,{childList:true});modal.addEventListener('close',stop);return
 }
 if(a==='show'){const result=await api('show',{id:k});if(!result.selected)note('已请求打开文件夹，未能自动选中文件');return}
 if(a==='play'){state=await api(a,{id:k});return render()}
 if(a==='key'||a==='clearKey'){state=await api('key',{key:a==='key'?$('apiKey').value:''});render();return msg('已保存')}
 if(a==='fixfilm'){closeDock();const g=get(k);if(!g)return;current=k;return act('lookup',g.id)}
 if(a==='lookup')return box('匹配在线资料','<input class="field" id="query" value="'+esc(get(current).title)+'">'+button('find','搜索资料','search','btn main',k)+'<div id="hits"></div>')
 if(a==='find'){note('搜索中…');const list=await api('match',{id:k,q:$('query').value});$('hits').innerHTML=list.map(t=>'<div class="row"><div>'+esc(t.title)+' · '+esc(t.year)+'</div>'+button('pick','选用','','btn',t.id)+'</div>').join('');return note(list.length?'':'未找到结果')}
 if(a==='pick'){note('正在保存资料…');state=await api('match',{id:get(current).id,pick:k});render();detail(get(current))}
}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;b.disabled=true;try{await act(b.dataset.a,b.dataset.k)}catch(err){note(err.message.replace(/^.*?Error: /,''))}finally{b.disabled=false}})
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove()},true)
window.bub.watch(v=>v===null?back():note(v))
window.onkeydown=e=>{if(e.key==='Enter'&&!state.pad&&!e.isComposing&&!modal.open&&!state.priv&&e.target===$('search')&&q){e.preventDefault();nav.querySelector('[data-a=finder]').click();return}if(e.ctrlKey&&e.key.toLowerCase()==='k'&&!modal.open){e.preventDefault();$('search').focus()}if(e.key==='Escape'&&!modal.open)back()}
window.onscroll=()=>nav.classList.toggle('solid',!!q||view!=='home'||scrollY>16)
api('state').then(s=>{state=s;diagnosis.version=s.version;document.title+=' · '+s.version;go('home')}).catch(e=>msg(e.message))


let hits=[],term='',selected=0,sourceTab='all',requestNo=0,waiting=false,discoverError='',loaded=false
function wall(){return sourceTab==='wish'?state.wishes:hits}
async function runDiscovery(word){
 const seq=++requestNo;waiting=true;discoverError='';sourceTab='all';selected=0;term=word.trim();loaded=true;render()
 try{const rows=await api('discover',{q:term});if(seq===requestNo)hits=rows}
 catch(e){if(seq===requestNo){hits=[];discoverError=e.message}}
 finally{if(seq===requestNo){waiting=false;if(view==='discover'&&!q)render()}}
}
function discover(){
 const arr=wall()||[]
 if(!loaded)queueMicrotask(()=>runDiscovery(''))
 if(selected>=arr.length)selected=0
 const focus=arr[selected]
 const pic=t=>t.poster?'<img src="'+esc(t.poster)+'" alt="" draggable="false">':''
 const head='<div class="seek"><div class="modes">'+button('mode','精选','',sourceTab==='all'?'on':'','all')+button('mode','想看 '+state.wishes.length,'',sourceTab==='wish'?'on':'','wish')+'</div><label>'+icon('search')+'<input type="search" id="word" placeholder="搜索电影或原片名" value="'+esc(term)+'">'+button('explore','↵','','','','搜索')+'</label></div>'
 let content=''
 if(waiting)content='<div class="filmempty"><div class="spin"></div>正在找海报…</div>'
 else if(!focus)content='<div class="filmempty">'+icon('search')+esc(discoverError||(sourceTab==='wish'?'收藏后在这里看':'没有匹配的影片'))+button('mode','返回精选','','btn','all')+'</div>'
 else{
 const id=focus.type+focus.id
 const g=groups.find(x=>!x.sample&&x.title===focus.title&&x.type===focus.type&&(!focus.year||!x.year||x.year==focus.year))
 const saved=state.wishes.some(w=>w.type+w.id===id)
 const at=i=>(i+arr.length)%arr.length
 const cards=arr.map((t,i)=>{let d=i-selected;if(d>arr.length/2)d-=arr.length;if(d< -arr.length/2)d+=arr.length
 if(Math.abs(d)>3)return ''
 return '<button class="coverflow '+(!d?'front':'')+'" data-a="'+(d?'focusfilm':state.pad?(g?'detail':'wish'):'lookupMore')+'" data-k="'+esc(d?i:state.pad&&g?g.group:id)+'" style="--d:'+d+';--a:'+Math.abs(d)+';--sign:'+Math.sign(d)+';z-index:'+(10-Math.abs(d))+'" title="'+esc(t.title)+'"><strong>'+esc(t.title)+'</strong>'+pic(t)+'</button>'}).join('')
 content='<div class="aura">'+pic(focus)+'</div><div class="reel">'+cards+(arr.length>1?button('focusfilm','','prev','round left',at(selected-1),'上一部')+button('focusfilm','','next','round right',at(selected+1),'下一部'):'')+'</div><div class="caption"><div class="kicker">'+esc([focus.year,focus.type==='tv'?'剧集':'电影',focus.score?'★ '+focus.score:'',g?'已入库':''].filter(Boolean).join('　·　'))+'</div><h1>'+esc(focus.title)+'</h1><div class="bar">'+(g?button('detail','播放版本','play','btn',g.group):'')+(state.pad?'':button('lookupMore','找资源','search','btn main',id))+button('wish',saved?'已想看':'想看',saved?'ok':'plus',state.pad?'btn main':'btn',id)+'</div></div><div class="miniroll">'+arr.map((t,i)=>'<button data-a="focusfilm" data-k="'+i+'" title="'+esc(t.title)+'" class="'+(i===selected?'on':'')+'">'+pic(t)+'</button>').join('')+'</div>'
 }
 return '<section class="cinema">'+head+content+'</section>'
}
function bindCinema(){
 $('word').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)runDiscovery(e.target.value)}
 const roll=page.querySelector('.miniroll'),item=roll?.querySelector('.on')
 if(item)roll.scrollLeft=item.offsetLeft-roll.clientWidth/2
 const reel=page.querySelector('.reel')
 if(!reel)return
 reel.onwheel=e=>{e.preventDefault();if(Date.now()-lastWheel<280)return;lastWheel=Date.now();turnFilm(Math.sign(e.deltaY||e.deltaX))}
 let start
 reel.onpointerdown=e=>start=e.clientX
 reel.onpointerup=e=>{if(start!=null&&Math.abs(e.clientX-start)>45){turnFilm(Math.sign(start-e.clientX));start=null}}
}
let lastWheel=0
function turnFilm(n){const len=wall()?.length;if(!len)return;selected=(selected+n+len)%len;render()}
document.addEventListener('keydown',e=>{if(view!=='discover'||modal.open||q||e.target.tagName==='INPUT')return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turnFilm(e.key==='ArrowRight'?1:-1)}})

let target={},diagnosis={status:'idle'}
const field=(name,id,val='',hint='',secret=false)=>'<label>'+name+'<input type="'+(secret?'password':'text')+'" autocomplete="off" id="fm'+id+'" placeholder="'+esc(hint)+'" value="'+esc(val)+'"></label>'
const fv=id=>$('fm'+id).value.trim()
function finder(){
 box(target.sub?'匹配中文字幕':'查找资源与版本','<div class="finder"><div class="fgrid">'+field('片名','title',target.title,'中文名或原名')+field('年份','year',target.year,'可选')+field('剧集','ep',target.ep,'S01E02')+'</div><div class="actions">'+button('fsearch','智能匹配','search','btn main')+button('fsettings','高级设置','','btn')+button('fdiag','复制诊断给 AI','','btn')+'</div><div id="results" class="mute">按片名、年份和季集筛选 · 按回车搜索，联网时会发送片名</div></div>')
 $('fmtitle').focus();modal.querySelector('.fgrid').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();modal.querySelector('[data-a=fsearch]').click()}}
}
async function finderAction(a,k){
 if(['finder','upgrade','subs','lookupMore'].includes(a)){
 const x=a==='lookupMore'?[...hits,...state.wishes].find(t=>t.type+t.id===k):state.files.find(v=>v.id===k)
 target={title:x?.title||(a==='finder'?q:''),year:x?.year||'',ep:x?.ep||'',id:x?.path?x.id:'',sub:a==='subs'}
 finder();if(x||target.title)await finderAction('fsearch');return true
 }
 if(a==='fback'){finder();return true}
 if(a==='fdiag'){const data=JSON.stringify(diagnosis,null,2);try{await navigator.clipboard.writeText(data);note('已复制脱敏诊断，不含片名、路径或密钥')}catch{box('请复制以下诊断','<pre>'+esc(data)+'</pre>')}return true}
 if(a==='fsettings'){Object.assign(target,{title:fv('title'),year:fv('year'),ep:fv('ep')})
 const c=await api('settings')
 box('高级设置','<div class="finder"><p>搜影片无需填写密钥。取消勾选可关闭 Cue 联网搜索。</p><label><input type="checkbox" id="gateway" '+(c.gateway?'checked':'')+'> 启用 Cue 公共网关 · cue-api.nyork.cn</label><details><summary>可选来源与字幕密钥</summary>'+field('Cue 网关令牌','gatekey','',c.gatekey?'已保存':'可选',true)+field('Cue JSON 资源目录','feed',c.feed,'本地 JSON 文件或 HTTPS 地址，支持 {q}')+field('目录 Bearer Token','auth','',c.auth?'已保存':'可选',true)+'<label><input type="checkbox" id="archive" '+(c.archive?'checked':'')+'> 同时搜索 Internet Archive 开放许可影片</label>'+field('额外字幕目录','dir',c.dir,'本机或 NAS 文件夹，不递归')+field('OpenSubtitles API Key','key','',c.key?'已保存':'留空仅搜索本地和目录',true)+field('OpenSubtitles 登录令牌','token','',c.token?'已保存':'可选，部分请求需要登录',true)+'</details><p class="mute">密钥保存在本机 library 文件夹，分享程序前请移除该文件夹。</p><div class="actions">'+button('fsave','保存并返回','ok','btn main')+button('fclear','清除密钥','','btn')+button('fback','取消','','btn')+'</div></div>');return true
 }
 if(a==='fsave'||a==='fclear'){
 await api('settingsSave',{gateway:$('gateway').checked,gatekey:fv('gatekey'),feed:fv('feed'),dir:fv('dir'),archive:$('archive').checked,key:fv('key'),token:fv('token'),auth:fv('auth'),reset:a==='fclear'});finder();return true
 }
 if(a==='fsearch'){
 const el=$('results')
 Object.assign(target,{title:fv('title'),ep:fv('ep'),year:fv('year')})
 if(!target.title||target.ep&&!/^S\d{1,2}\s*E\d{1,3}$/i.test(target.ep)||target.year&&!/^\d{4}$/.test(target.year))throw Error('请填写片名，年份用四位数字，季集用 S01E02')
 $('note').textContent='';el.textContent='正在查询并核对版本…'
 let r
 try{r=await api('findMedia',target)}catch(e){el.textContent='查询失败';throw e}
 if(!el.isConnected)return true
 diagnosis={version:state.version,mode:target.sub?'subtitle':'video',sources:r.checks,matched:r.items.length};const cue=r.checks.find(c=>c.source==='Cue');$('note').textContent=cue?.status==='ok'?'Cue 返回 '+cue.count+' 条 · '+cue.ms+' ms':''
 el.innerHTML=r.errors.map(m=>'<p class="warn">'+esc(m)+'</p>').join('')+(r.items.some(t=>t.action==='下载入库')?'<label>下载目录<select id="fdest"><option value="">请选择媒体源</option>'+state.sources.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.path)+'</option>').join('')+'</select></label>':'')+(r.items.length?r.items.map((t,i)=>(t.related&&!r.items[i-1]?.related?'<h3>相关结果 · 请核对年份和季集</h3>':'')+'<div class="row"><div><b>'+esc(t.name)+'</b><span class="mute">'+esc([t.related?'待核对':i===0?'首选':'',t.source,t.quality,t.cn?'中文标记':t.lang,t.size?(t.size/1073741824).toFixed(2)+' GiB':''].filter(Boolean).join(' · '))+'</span></div>'+button('finstall',t.action,'',i||t.related?'btn':'btn main',t.id)+'</div>').join(''):(r.errors.length?'<p>其他来源暂无匹配。可复制诊断排查。</p>':'<p>没有精确匹配，请试试原片名或调整年份。</p>'))
 return true
 }
 if(a==='finstall'){
 const id=target.id,el=$('note');el.textContent='处理中，请保持窗口打开…'
 try{el.textContent=await api('getMedia',{ticket:k,dest:$('fdest')?.value,id});state=await api('state');render();if(!el.isConnected)msg(el.textContent)}
 catch(e){el.textContent=e.message.includes('EEXIST')?'同名文件已存在，已保留原文件':e.message; if(!el.isConnected)msg(el.textContent)}
 return true
 }
 return false
}



let places=[],timer,folderPath='',folderItems=[],folderSeq=0
async function studio(a,k){
 if(a==='pickdir'||a==='listdir'){
 if(a==='pickdir'){folderName=$('name').value;folderType=$('type').value}
 const seq=++folderSeq,requested=a==='pickdir'?$('dir').value.trim():k
 if(!places.length||a==='pickdir')places=(await api('folders',{path:''})).entries;const v=requested?await api('folders',{path:requested}):{entries:places,path:''}
 if(seq!==folderSeq)return true
 folderPath=v.path;folderItems=v.entries
 box('选择媒体文件夹','<div class="explore"><div class="bar">'+button('listdir','位置','disk','btn','')+button('listdir','上一级','','btn',v.parent||'')+'<input id="location" class="field" placeholder="粘贴本地路径或 NAS 共享地址" value="'+esc(v.path)+'">'+button('enterdir','转到','','btn')+'</div><div class="dirsplit"><aside><b>快速访问</b>'+places.map(x=>button("listdir",x.name,"disk",x.path===v.path?"chosen":"",x.path,x.path)).join("")+'</aside><div><input class="field" id="filterdir" placeholder="筛选当前目录下的文件夹"><div id="folders"></div></div></div><div class="bar"><span class="mute" id="counts"></span><div class="fill"></div>'+(window.chrome?.webview?button('systemdir','系统选择器','','btn'):'')+button('acceptdir','选择此文件夹','ok','btn main')+'</div></div>')
 const draw=()=>{const list=folderItems.filter(x=>x.name.toLowerCase().includes($('filterdir').value.toLowerCase()));$('counts').textContent=list.length+' 个位置';$('folders').innerHTML=list.slice(0,500).map(x=>button('listdir',x.name,'folder','foldertile',x.path,x.path)).join('')||'<p>没有子文件夹，可以直接选择当前目录。</p>'}
 draw();$('filterdir').oninput=draw;$('location').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)modal.querySelector('[data-a=enterdir]').click()};return true
 }
 if(a==='enterdir')return studio('listdir',$('location').value.trim())
 if(a==='systemdir'||a==='acceptdir'){
 if(a==='acceptdir'&&$('location').value.trim()!==folderPath)return studio('listdir',$('location').value.trim());if(a==='acceptdir'&&!folderPath)throw Error('请先打开一个文件夹')
 await act('add','');$('dir').value=folderPath;$('name').value=folderName;$('type').value=folderType
 if(a==='systemdir')window.chrome?.webview?.postMessage('folder')
 return true
 }
 if(a==='legacy'){closeDock();box('导入旧库','<p>请先关闭 Kura。仅读取已匹配的影片资料和缓存封面，留空查找本机默认目录。</p><input id="dir" class="field" placeholder="Kura 根目录、data 或 kura.db">'+button('legacydir','浏览','folder')+button('recover','开始导入','ok','btn main'));return true}
 if(a==='legacydir'){window.chrome?.webview?.postMessage('folder');return true}
 if(a==='recover'){await api('recover',{path:$('dir').value});modal.close();msg('正在导入旧库');await tick();return true}
 if(a==='hidedock'){closeDock();return true}
 if(a==='netdiag'){const j=await api('job');const diag=JSON.stringify({version:state.version,connection:j.network,providers:j.health,success:j.ok,failed:j.failed});try{await navigator.clipboard.writeText(diag);msg('已复制网络诊断')}catch{box('网络诊断','<p>'+esc(diag)+'</p>')}return true}
 if(a==='autotoggle'){state=await api('auto',{on:state.prefs.auto===false});return studio('jobs')}
 if(a==='jobs'){modal.close();
 if(!state.priv){dock('影视刮削中心','<p>本地优先 · TMDB / 豆瓣 / Cinemeta</p><div class="bar"><input type="hidden" id="provider" value="auto">'+button('autotoggle',state.prefs.auto===false?'自动刮削已关':'自动刮削已开','', 'btn')+button('startjob','补齐缺失','search','btn main')+button('retryjob','重跑失败')+button('stopjob','停止')+'</div><div id="jobview"></div>');await updateJob();return true}
 dock('刮削中心','<p class="mute">只发送番号 · 自动切换来源 · 可关闭此面板</p><div class="bar"><select id="provider" class="field"><option value="auto">自动选择来源</option><option value="missav">MissAV</option><option value="javbus">JavBus</option><option value="javdb">JavDB</option><option value="jav321">Jav321</option></select>'+button('startjob',k?'刮削本片':'补齐缺失','search','btn main',k)+button('retryjob','重跑失败')+button('stopjob','停止')+'</div><div id="jobview"></div>')
 await updateJob();return true
 }
 if(['startjob','retryjob','stopjob'].includes(a)){
 await api(a==='stopjob'?'stopjob':'startjob',{id:k,source:$('provider').value,retry:a==='retryjob'});if(a!=='stopjob'){closeDock();msg('任务已在后台运行');tick()}else await updateJob();return true
 }
 return false
}
let folderName='',folderType=''
async function updateJob(){
 clearTimeout(timer)
 const el=$('jobview');if(!el||!el.isConnected)return
 const j=await api('job')
 el.innerHTML='<div class="jobbox"><b>'+esc(j.live?'正在获取 '+j.now:j.error||(!j.total?'等待开始':j.done<j.total?'任务中断':'任务完成'))+'</b><progress value="'+j.done+'" max="'+(j.total||1)+'"></progress>'+j.done+' / '+j.total+'　成功 '+j.ok+'　失败 '+j.failed+(j.partial?(j.imported?'　无本地封面 ':'　其中缺简介 ')+j.partial:'')+'</div>'+j.fail.map(x=>'<p><b>'+esc(x.code)+'</b>　'+esc(x.why)+(state.priv?'':button('fixfilm','手动匹配','','btn',x.group))+'</p>').join('')
 if(state.priv)el.insertAdjacentHTML('afterbegin','<div class="taskstatus">'+esc(j.network)+'　'+j.health.map(h=>'<b>'+esc(h.id)+'</b> '+esc(h.state||'待检')).join('　')+'</div>');if(j.live)timer=setTimeout(updateJob,1100)
 else{state=await api('state');if(!modal.open&&view!=='discover')render()}
}



let revision=0,checking=false,refreshPending=false
async function tick(){
 if(!state||checking||document.hidden)return
 checking=true
 try{
 const j=await api('pulse')
 const b=nav.querySelector('[data-a=jobs]')
 if(b){
 const label=j.scan.live?'索引 '+j.scan.count:j.live?j.done+'/'+j.total:state.priv?'刮削中心':'刮削'
 if(b.textContent!==label)b.innerHTML=(j.live||j.scan.live?'<i class="dot"></i>':icon('disk'))+esc(label)
 }
 if(revision!==j.revision){revision=j.revision;state=await api('state');refreshPending=true;if(j.scan.error)msg(j.scan.error)}
 if(refreshPending&&!modal.open&&view!=='discover'&&!document.activeElement.matches('input,select')){refreshPending=false;render()}
 }catch{}finally{checking=false}
}
setInterval(tick,1900)
function closeDock(){clearTimeout(timer);$('dock')?.remove()}
function dock(title,html){closeDock();const aside=document.createElement('aside');aside.id='dock';aside.innerHTML='<div class="head"><h2>'+esc(title)+'</h2><div class="fill"></div>'+button('hidedock','','close','round','','收起')+'</div>'+html+(state.priv?button('legacy','导入旧库','folder','btn')+button('netdiag','复制网络诊断','','btn'):'');document.body.append(aside)}
async function sharing(a){
 const info=await api('pair',{toggle:a==='toggle',ip:$('linkip')?.value})
 box(state.priv?'连接 iPad · 私人库':'连接 iPad · 普通库',(info.url?'<div class="qr">'+info.svg+'</div><input readonly class="field" value="'+esc(info.url)+'"><p>同一家庭网络内用 iPad 扫码，在 Safari 分享菜单选择「添加到主屏幕」。关闭共享会撤销此链接。</p>':'<p>仅限可信家庭网络。持有链接的人可浏览和播放本库影片，修改收藏与播放记录。连接使用 HTTP，请勿转发或映射到公网。</p><select class="field" id="linkip">'+info.hosts.map(ip=>'<option>'+esc(ip)+'</option>').join('')+'</select>')+button('toggle',info.url?'关闭共享并撤销链接':'开启本库共享','mobile','btn main'))
}



// 双页图以中线为界，完整保留右页。竖版封面不裁切，原图不改写。
document.addEventListener('load',e=>{
 const img=e.target
 if(img.matches?.('.art img.privateCover')&&img.naturalWidth>img.naturalHeight){
  img.classList.add('spread')
  img.parentElement.style.aspectRatio=String(img.naturalWidth/(2*img.naturalHeight))
 }
},true)
async function extra(a,k){
 if(a==='autoSub'){
  note('正在匹配中文字幕…')
  const result=await api('autoSub',{id:k})
  state=await api('state')
  note('中文字幕已配置 · '+result)
  return true
 }
 if(a==='update'){
  box('软件更新','<p>当前版本 '+esc(state.version)+' · 正在检查 GitHub 正式版…</p>')
  const info=await api('checkUpdate')
  if(!modal.open||!modal.textContent.includes('正在检查 GitHub'))return true
  box('软件更新','<p>当前版本 '+esc(state.version)+'</p>'+(info.message?'<p>'+esc(info.message)+'</p>':'<h3>发现新版 '+esc(info.v)+'</h3><p style="white-space:pre-wrap">'+esc(info.notes)+'</p><p>校验通过后会关闭并重启，保留片库和配置。</p>'+button('applyUpdate','下载并重启','','btn main',info.v)))
  return true
 }
 if(a==='applyUpdate'){
  note('正在下载并校验，请勿退出…')
  await api('applyUpdate',{v:k})
  window.chrome.webview.postMessage('upgrade')
  return true
 }
}

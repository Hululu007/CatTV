db.sites??=[]
{
 const previous=db.sites[db.site||0],old=db.sites.filter(x=>!['js','py','cat'].includes(x.kind))
 if(old.length){
 db.sites=db.sites.filter(x=>!old.includes(x))
 db.site=Math.max(0,db.sites.indexOf(previous))
 for(const k of ['watch','likes'])if(db[k])db[k]=db[k].filter(x=>!old.some(s=>s.api===x.api))
 save()
 }
}
let serial=0,waiting=new Map(),sequence=0,items=[],lines=[],flags=[],line=0,player=null
const safe=x=>escapeText(String(x??'')),active=()=>db.sites[db.site||0]
function rpc(q){
 return new Promise((resolve,reject)=>{
 const n=++serial;waiting.set(n,{resolve,reject});window.chrome.webview.postMessage('rpc:'+n+':'+JSON.stringify(q))
 })
}
window.chrome?.webview?.addEventListener('message',e=>{
 if(e.data.startsWith('sourceFile:'))return addSource(e.data.slice(11),true)
 if(!e.data.startsWith('rpc:'))return
 const m=e.data.match(/^rpc:(\d+):([\s\S]*)$/),p=waiting.get(+m[1]);waiting.delete(+m[1])
 try{const r=JSON.parse(m[2]);if(r.error)throw Error(r.error);p.resolve(r.data)}catch(err){p.reject(err)}
})
const runningCats=new Map()
function stopCat(site){
 if(!site?.digest||db.sites.some(x=>x.digest===site.digest))return
 runningCats.delete(site.digest)
 chrome.webview.postMessage('catalog:stop:'+site.digest)
}
async function startCat(site){
 if(!site.digest)return
 if(!runningCats.has(site.digest)){
 const ready=new Promise((resolve,reject)=>{
 const done=e=>{
 const prefix='catalog:'+site.digest+':'
 if(!e.data.startsWith(prefix))return
 finish(Number(e.data.slice(prefix.length)))
 }
 const finish=port=>{
 clearTimeout(timer);chrome.webview.removeEventListener('message',done)
 if(port)resolve(port);else reject(Error('猫源启动失败，请在设置里更新订阅'))
 }
 const timer=setTimeout(()=>finish(0),6000)
 chrome.webview.addEventListener('message',done)
 chrome.webview.postMessage('catalog:start:'+site.digest)
 }).then(async port=>{
 const root='http://127.0.0.1:'+port
 for(let i=0;i<16;i++){
 try{const [s]=await rpc({op:'import',cat:true,url:root});return {root,routes:s.routes}}
 catch(e){if(i===15)throw Error('未发现猫源服务，请确认脚本支持 DEV_HTTP_PORT 和 /config');await delay(350)}
 }
 })
 runningCats.set(site.digest,ready)
 ready.catch(()=>runningCats.delete(site.digest))
 }
 const result=await runningCats.get(site.digest)
 if(site.root===result.root&&site.routes?.length)return
 const old=site.root
 const last=site.routes?.[site.route||0]?.api
 Object.assign(site,result)
 site.route=Math.max(0,site.routes.findIndex(x=>x.api===last))
 if(old)for(const v of [...(db.watch||[]),...(db.likes||[])])if(v.api===site.api&&v.vod_pic?.startsWith(old+'/'))v.vod_pic=result.root+v.vod_pic.slice(old.length)
 if(db.sites.includes(site))save()
}
function config(){
 return `<div class="sourcePanel"><h2>片源管理</h2>
 <div class="addressLine"><input id="sourceName" maxlength="40" placeholder="自定义名称（选填）"><input id="address" placeholder="猫源 .js.md5、.js 或服务地址"><button onclick="addSource(document.querySelector('#address').value,false)">添加猫源</button></div>
 <div class="addressLine"><button onclick="chrome.webview.postMessage('sourceFile')">导入本地 JS / Python</button></div>
 <p id="notice" role="status"></p>`+
 db.sites.map((s,i)=>'<div class=item><strong>'+safe(s.name)+'<small>'+(s.kind==='cat'?(s.builtin?'旧版订阅 · 未启用':'猫源 · '+s.routes.length+' 个站点'):s.kind==='py'?'Python':'JavaScript')+(!s.builtin&&i===(db.site||0)?' · 使用中':'')+'</small></strong><button onclick="renameStation('+i+',this)">改名</button>'+(s.kind==='cat'?'<button onclick="addSource(db.sites['+i+'].api,false,'+i+')">更新</button>':'')+(s.builtin?'':'<button onclick="choose('+i+')">进入</button>')+'<button onclick="drop('+i+')">移除</button></div>').join('')+'</div>'
}
async function addSource(url,local,index){
 const note=document.querySelector('#notice')
 if(!note)return
 url=url.trim()
 if(!url){note.textContent='请先填写猫源地址';return}
 const alias=index==null?document.querySelector('#sourceName')?.value.trim():''
 note.textContent='正在读取片源…'
 try{
 const result=await rpc({op:'import',url,local,cat:!local})
 const previous=db.sites[index]||db.sites.find(x=>x.api===url)
 let item
 if(result.digest){
 if(result.digest!==previous?.digest&&!confirm('是否信任并运行来自 '+result.host+' 的第三方猫源脚本？脚本可访问网络及独立数据目录，后续启动沿用此版本。\n'+(result.checked?'MD5 已匹配 · ':'')+'SHA-256 '+result.digest))throw Error('已取消，原片源保持不变')
 item={kind:'cat',api:url,name:previous?.name||result.host,digest:result.digest,root:previous?.root,routes:[],route:0}
 note.textContent='正在启动猫源服务…'
 try{await startCat(item)}catch(e){stopCat(item);throw e}
 }else item=result[0]
 if(item.kind==='cat'){
 item.name=alias||previous?.name||item.name
 const prior=previous?.routes?.[previous.route||0]?.api
 item.route=Math.max(0,item.routes.findIndex(x=>x.api===prior))
 }
 if(item.kind!=='cat')item.name=alias||previous?.name||item.name
 const i=db.sites.findIndex(x=>x.api===item.api)
 if(i<0)db.sites.push(item);else db.sites[i]=item
 db.site=db.sites.indexOf(item);save();stopCat(previous);shelfCache.clear();go(5)
 document.querySelector('#notice').textContent='已连接 '+item.name+(item.routes?' · '+item.routes.length+' 个站点':'')
 }catch(e){note.textContent=e.message}
}
function drop(i){
 const prev=active(),removed=db.sites.splice(i,1)[0]
 db.site=Math.max(0,db.sites.indexOf(prev));save();stopCat(removed);shelfCache.clear();render()
}
function choose(i){if(db.sites[i].builtin)return addSource(db.sites[i].api,false,i);db.site=i;save();go(8)}
async function callSite(op,arg,flag,routeOverride,pageNumber=1,site=active()){
 let q={op,arg,flag,site,page:pageNumber,trust:site.trust}
 if(site.kind==='cat'){if(site.builtin)throw Error('请在设置中更新旧版订阅');await startCat(site);q.port=site.port;q.route=routeOverride||site.routes[site.route||0].api}
 let r=await rpc(q)
 if(r?.confirm){
 if(!confirm('是否信任并运行此脚本？仅运行可信来源的脚本。Python 可访问本机文件和网络，JS 可发起网络请求。\n'+site.api))throw Error('已取消运行')
 site.trust=q.trust=r.confirm;save();r=await rpc(q)
 if(r?.confirm)throw Error('文件已变更，请重试')
 }
 if(!r)throw Error('接口没有返回数据')
 return r
}
function online(){
 return '<h2>在线点播</h2><div class=item><select onchange="choose(+this.value)">'+db.sites.map((s,i)=>'<option value="'+i+'" '+(s===active()?'selected':'')+'>'+safe(s.name)+'</option>').join('')+'</select><input id=term style="margin:0" placeholder="输入片名，按回车搜索" onkeydown="if(event.key===\'Enter\')browse()"><button onclick="browse()">搜索</button><button onclick="allSources()">全源搜索</button><button onclick="go(5)">配置管理</button></div>'+catMenu()+'<section id=output></section>'
}
async function request(op,arg,flag,show,route){
 let n=++sequence,o=document.querySelector('#output');o.textContent='正在加载…'
 try{let r=await callSite(op,arg,flag,route);if(n===sequence&&o.isConnected)show(r,o)}
 catch(e){if(n===sequence)o.textContent=e.message}
}

let detailRoute
function isGuide(){const site=active();return site.kind==='cat'&&site.routes[site.route||0]?.api.startsWith('/spider/douban/')}
async function crossSearch(term){
 const token=++sequence,box=document.querySelector('#output')
 const routes=active().routes.filter(x=>x.name.includes('秒播')).sort((a,b)=>Number(b.api==='/spider/wencai/3')-Number(a.api==='/spider/wencai/3')).slice(0,5)
 if(!routes.length)routes.push(...active().routes.filter(x=>!x.api.startsWith('/spider/douban/')).slice(0,5))
 const extra=active().routes.find(x=>x.api==='/spider/wogg/3')
 if(extra)routes.push(extra)
 items=[]
 const groups=routes.map(()=>[])
 let done=0
 box.textContent='正在搜索 '+routes.length+' 个站点…'
 await Promise.all(routes.map(async(route,k)=>{
 try{
 const r=await callSite('search',term,'',route.api)
 groups[k]=(r.list||[]).filter(v=>v.vod_name?.includes(term)).slice(0,6).map(v=>({...v,origin:route}))
 }catch{}
 if(token!==sequence||!box.isConnected)return
 done++
 items=groups.flat()
 box.innerHTML='<p>已搜索 '+done+' / '+routes.length+' 个站点 · '+items.length+' 个匹配结果</p>'+items.map((v,i)=>'<div class=item><strong>'+safe(v.vod_name)+'<small>'+safe(v.origin.name)+'　'+safe(v.vod_remarks)+'</small></strong><button onclick="details('+i+')">详情 〉</button></div>').join('')+(done===routes.length&&!items.length?'未找到匹配结果，请切换站点。':'')
 }))
}
function browse(){
 const term=document.querySelector('#term').value.trim()
 if(term&&isGuide())return crossSearch(term)
 return request(term?'search':'home',term,'',(r,o)=>{
 items=r.list||[]
 o.innerHTML=items.map((v,i)=>'<div class=item><strong>'+safe(v.vod_name)+'<small>'+safe(v.vod_remarks)+'</small></strong><button onclick="details('+i+')">详情 〉</button></div>').join('')||'暂无内容，请输入片名搜索'
 })
}
function details(i){openFilm(items[i],isGuide()&&!items[i].origin)}
function catMenu(){
 const site=active()
 if(site.kind!=='cat')return ''
 return '<div class=item><strong>猫源站点 · '+site.routes.length+'</strong><select onchange="changeRoute(+this.value)">'+site.routes.map((x,i)=>'<option value="'+i+'" '+(i===(site.route||0)?'selected':'')+'>'+safe(x.name)+'</option>').join('')+'</select></div>'
}
function changeRoute(i){active().route=i;save();return browse()}



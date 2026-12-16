let videoSession=0
function nativeVideo(url,pos,cb,next=false,menu=[]){
 if(!window.catNativeSettings)return false
 const id=++videoSession, prefix='video:'+id+':'
 const handle=e=>{
 if(!e.data.startsWith(prefix))return
 const [, ,reason,p,d]=e.data.split(':')
 if(reason!=='time')chrome.webview.removeEventListener('message',handle)
 cb(reason,Number(p),Number(d))
 }
 chrome.webview.addEventListener('message',handle)
 sendDesktop('play:menu:'+menu.map(x=>x.replace(/[\r\n]/g,' ').slice(0,110)).join('\n'))
 sendDesktop('play:skip:'+(db.skipIntro||0)+':'+(db.skipOutro||0))
 sendDesktop('video:open:'+id+':'+(next?'1':'0')+':'+Number(pos||0)+':'+Number(db.rate||1)+':'+Math.round(100*(db.volume??1))+':'+url)
 return true
}
function localNative(file,failed=false){
 if(!window.catNativeSettings||db.kernel===1||(!failed&&db.kernel!==2))return false
 return nativeVideo(file,db.restart?0:db.pos[file],(reason,pos,duration)=>{
 if(reason==='error'){if(!failed)play(file,true);else document.querySelector('#status').textContent='两种内核均无法播放，请检查文件';return}
 if(pos>0||reason==='end'){
 db.history=[file,...db.history.filter(x=>x!==file)].slice(0,db.limit)
 db.lengths??={};db.lengths[file]=duration;db.pos[file]=reason==='end'?0:pos
 db.localTimes??={};db.localTimes[file]=Date.now();save()
 }
 if(reason!=='time')back()
 })
}

function releaseYear(value){
 return String(value||'').trim().match(/^(?:19|20)\d\d(?=\D|$)/)?.[0]||''
}
function sameEdition(row,film,api){
 if(row.api!==api||row.vod_name!==film.vod_name)return false
 const a=releaseYear(row.vod_year),b=releaseYear(film.vod_year)
 if(a&&b&&a!==b)return false
 if(row.media_type&&film.media_type&&row.media_type!==film.media_type)return false
 if(row.tmdb_id&&film.tmdb_id)return String(row.tmdb_id)===String(film.tmdb_id)
 if(row.vod_id!=null&&film.vod_id!=null&&String(row.vod_id)!==String(film.vod_id))return false
 return true
}
function episodeIndex(eps,episode){
 if(!episode)return -1
 const exact=eps.filter(e=>e[0]===episode)
 if(exact.length)return exact.length===1?eps.indexOf(exact[0]):-1
 const number=label=>{
 const digits=String(label).trim().match(/^(?:第\s*|EP?\s*)?(\d{1,3})\s*(?:集|话|期)?$/i)
 return digits?Number(digits[1]):null
 }
 const num=number(episode)
 if(num===null)return -1
 const matches=eps.filter(e=>number(e[0])===num)
 return matches.length===1?eps.indexOf(matches[0]):-1
}
function relayMatch(remote,film){
 const year=releaseYear(remote.year)
 return !!year&&year===releaseYear(film.vod_year)&&remote.title===film.vod_name
}
function relaySearch(row){
 if(!active())return go(5)
 go(1);document.querySelector('#term').value=row.title;allSources(row)
}
function resumeRows(){
 const local=db.watch.filter(x=>x.api===active()?.api)
 const rows=local.slice()
 if(db.viewer)return rows.filter(x=>x.pos>0).sort(byLastWatch).slice(0,12)
 const seen=new Set()
 for(const r of [...remoteProgress,...(db.imported?.history||[]).filter(r=>r.pos>0).map(r=>({...r,imported:true}))].sort(byLastWatch)){
 const key=JSON.stringify([r.title,r.year])
 if(seen.has(key))continue
 seen.add(key)
 const matches=local.filter(x=>relayMatch(r,x))
 const source=matches.length===1?matches[0]:null
 if(source&&(source.updated||0)>=r.updated)continue
 if(source)rows.splice(rows.indexOf(source),1)
 if(!r.pos)continue
 const known=source||homeData.find(x=>relayMatch(r,x))
 rows.push({...source,vod_name:r.title,vod_year:r.year,vod_pic:known?.vod_pic,episode:r.episode,pos:r.pos,duration:r.duration,updated:r.updated,relay:r,needsSearch:!source})
 }
 return rows.filter(x=>x.pos>0&&(!x.duration||x.pos<x.duration-2)).sort(byLastWatch).slice(0,12)
}
let remoteProgress=[],lastPayload=null,readingSince=0
function requestProgress(){
 if(db.viewer)return
 if((!relayActive&&!relayRetry)||document.hidden||document.querySelector('.cinema')||Date.now()-readingSince<12000)return
 readingSince=Date.now();sendDesktop('relay:read')
}
function updateResumeShelf(){
 if(!document.querySelector('.cinema')&&document.querySelector('#dots'))continueRow()
}

const desktopVersion='1.4.0'
const lastWatched=x=>Number(typeof x==='string'?db.localTimes?.[x]:x.updated)||0
const byLastWatch=(a,b)=>lastWatched(b)-lastWatched(a)
function resumePicture(img,item){
 photo(img,typeof item==='string'?'':item.vod_pic)
 if(typeof item==='string'||!prefs().art||!mediaKeys.tmdb)return
 const id=JSON.stringify([item.vod_name,String(item.vod_year||'').slice(0,4),item.tmdb_id,item.media_type])
 const pref=prefs()
 const key='info:'+JSON.stringify([id,pref.api,pref.lang,pref.ageMode,!!(pref.scores&&mediaKeys.mdbKey),pref.scores])
 cachedMedia(key).then(async row=>{
 const path=row?.value?.backdrop_path
 if(!path||!img.isConnected)return
 const pic=new Image();pic.alt='';pic.draggable=false
 await loadArt(pic,pref.images+'/w780'+path)
 if(img.isConnected)img.replaceWith(pic)
 }).catch(()=>{})
}
const sendDesktop=msg=>window.chrome.webview.postMessage(msg)
function externalPlay(url,seconds){sendDesktop('desktop:play:'+Math.max(0,Math.floor(seconds||0))+':'+url)}
function desktopOptions(){
 const toggle=(k,name)=>'<label><input type=checkbox '+(db[k]?'checked':'')+' onchange="db.'+k+'=this.checked;save()"> '+name+'</label>'
 return '<section id=desktopPrefs><h2>播放体验</h2>'+setting('播放内核','kernel',[[0,'自动 · 失败时切换 MPV'],[1,'系统播放器'],[2,'优先内置 MPV']])+'<div class=deskPanel><div>'+toggle('autoNext','自动播放下一集')+toggle('noFallback','关闭同集自动换线')+'</div><div><button onclick="sendDesktop(\'desktop:mpv\')">选择 mpv.exe</button><span id=mpvState>'+(db.mpv?'已启用外部 MPV':'可选 · 另选外部程序')+'</span></div><small>内置 MPV 支持续播、音轨和字幕。仅外部程序不回传进度。</small></div>'+
 backupPanel()+'<h2>跨设备同步</h2><div class=deskPanel><div><button onclick="changeRelayFolder(\'choose\')">选择同步文件夹</button><button onclick="relayDirty=true;sendDesktop(\'relay:read\')">立即同步</button><button onclick="changeRelayFolder(\'off\')">关闭同步</button><span id=relayState>'+safe(relayStatus)+'</span></div><small>进度文件包含片名、年份、集数、进度、时长和时间。其他 Windows 设备选择相同的共享目录后，可在历史页接着看。关闭后已同步的文件仍会保留。</small>'+relayPreferences()+'</div>'+
 '<h2>版本更新</h2><div class=deskPanel><div><input type=url id=feed placeholder="Windows 更新清单 HTTPS 地址（选填）" value="'+safe(db.feed||'').replaceAll(String.fromCharCode(34),'&quot;')+'"><button onclick="checkDesktop(true)">保存并检查</button>'+updateControls()+'</div><div>'+toggle('autoCheck','启动时检查更新')+'<span id=updateState>'+safe(updateState)+'</span></div><small>只使用可信的 Windows 更新清单。支持按需下载并核对 SHA-256，不会自动执行安装包。清空地址并保存即可停用。</small></div></section>'
}
let updateState='当前版本 '+desktopVersion
async function checkDesktop(edit=false){
 const field=document.querySelector('#feed')
 const inform=s=>{updateState=s;const el=document.querySelector('#updateState');if(el)el.textContent=s}
 try{
 const url=edit?field.value.trim():db.feed
 if(downloading)return
 latestRelease=null;const oldButton=document.querySelector('#downloadUpdate');if(oldButton)oldButton.hidden=true
 if(!url){if(edit){db.feed='';latestRelease=null;document.querySelector('#downloadUpdate').hidden=true;save()}return inform('未配置更新地址')}
 if(new URL(url).protocol!=='https:')throw Error('需要 HTTPS 地址')
 if(edit){db.feed=url;save()}
 inform('正在检查…')
 const result=await rpc({op:'checkUpdate',url});if(url!==db.feed)return
 latestRelease=null
 const download=document.querySelector('#downloadUpdate')
 if(download)download.hidden=true
 if(result.version.localeCompare(desktopVersion,'en',{numeric:true})>0){
 latestRelease=result;if(download)download.hidden=!result.package
 inform('发现新版 '+result.version+' · '+result.page)
 if(!edit)document.querySelector('.dock [aria-label=设置]')?.setAttribute('title','可更新至 '+result.version)
 }else inform('当前已是最新版本 '+desktopVersion)
 }catch(e){inform('检查失败 · '+e.message)}
}
let relayScope='',remoteLikes=[],relayDirty=false,relayRetry=false
function favoritesEnabled(){
 if(db.viewer)return false
 return !!relayScope&&db.sharedFavorites===relayScope
}
function relayPreferences(){
 return '<div id=relayPreferences><label><input type=checkbox id=shareLikes onchange="changeFavoriteSharing(this)"> 同步在线收藏</label><small id=shareHint></small></div>'
}
function refreshRelayControls(){
 const field=document.querySelector('#shareLikes')
 if(!field)return
 field.checked=favoritesEnabled()
 field.disabled=!!db.viewer||!relayScope
 document.querySelector('#shareHint').textContent=!relayScope?'请先选择私人同步文件夹':field.checked?'共享本机最近 500 条在线收藏的片名和年份。取消勾选后会撤回本机共享清单。':'默认关闭。只对当前目录生效，不会共享本地文件、片源或密钥。'
}
function changeRelayFolder(action){
 if(!['off','choose'].includes(action))return
 if((favoritesEnabled()||relayDirty||relayRetry)&&!confirm('原目录中的共享文件会保留。若要撤回收藏，请先取消勾选「同步在线收藏」，等待显示「进度已写入」。仍要继续吗？'))return
 sendDesktop('relay:'+action)
}
function changeFavoriteSharing(field){
 if(!relayScope)return refreshRelayControls()
 if(field.checked&&!confirm('将本机最近 500 条在线收藏的片名和年份以明文写入当前同步文件夹，并读取其他设备的共享收藏？'))return refreshRelayControls()
 const prev=db.sharedFavorites
 db.sharedFavorites=field.checked?relayScope:''
 try{save()}catch{db.sharedFavorites=prev;refreshRelayControls();relayInfo('设置未保存');return}
 remoteLikes=field.checked?readFavorites(lastPayload?.slice(11)||''):[]
 refreshRelayControls();refreshFavoriteList();pushRelay()
}
function favoriteRows(){
 const rows=[],seen=new Set()
 for(const v of db.likes){
 const title=String(v.vod_name||'').trim().slice(0,140),year=releaseYear(v.vod_year)
 const key=JSON.stringify([title,year])
 if(!title||seen.has(key))continue
 rows.push({title,year});seen.add(key)
 if(rows.length===500)break
 }
 return rows
}
function readFavorites(payload){
 const found=new Map()
 for(const encoded of payload.split(',').filter(Boolean)){
 try{
 const d=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))))
 if(d.schema!==1||!Array.isArray(d.favorites))continue
 for(const x of d.favorites.slice(0,500)){
 if(!x||typeof x.title!=='string'||!x.title.trim()||x.title.length>140||typeof x.year!=='string'||(x.year&&releaseYear(x.year)!==x.year))continue
 const title=x.title.trim(),year=x.year
 found.set(JSON.stringify([title,year]),{title,year})
 }
 }catch{}
 }
 return [...found.values()]
}
function favoritesChanged(){
 save()
 if(favoritesEnabled())pushRelay()
 refreshFavoriteList()
}
function favoriteOpen(v){
 if(v.remote||!db.sites.some(s=>s.api===v.api&&!s.builtin)){
 if(!active()||active().builtin)return go(5)
 go(1);document.querySelector('#term').value=v.vod_name;allSources();return
 }
 if(active()?.api!==v.api){
 const n=db.sites.findIndex(s=>s.api===v.api)
 if(n<0||!confirm('切换到「'+db.sites[n].name+'」并查看详情？'))return
 db.site=n;save();shelfCache.clear()
 }
 openFilm(v,true)
}
function drawFavorites(main){
 main.className='favoriteLibrary'
 main.innerHTML='<header class=libraryTitle><h1>我的收藏</h1><input id=favoriteQuery type=search placeholder="搜索片名、年份" aria-label="搜索在线收藏"></header><div class=libraryTabs><button data-kind=mine>本机</button><button data-kind=shared>其他设备</button></div><section class=favoriteGrid></section><button class=favoriteMore>显示更多</button>'+importedList('likes')+(db.fav.length?'<h2>本地视频</h2>'+list(db.fav):'')
 const input=main.querySelector('#favoriteQuery')
 input.oninput=()=>refreshFavoriteList(true)
 main.querySelectorAll('[data-kind]').forEach(b=>{if(b.closest('.libraryTabs'))b.onclick=()=>{main.dataset.filter=b.dataset.kind;refreshFavoriteList(true)}})
 refreshFavoriteList(true)
}
function refreshFavoriteList(reset=false){
 const main=document.querySelector('main.favoriteLibrary')
 if(!main)return
 const grid=main.querySelector('.favoriteGrid'),more=main.querySelector('.favoriteMore')
 const query=main.querySelector('#favoriteQuery').value.trim().toLowerCase()
 const shared=main.dataset.filter==='shared'
 for(const b of main.querySelectorAll('.libraryTabs button')){
 const mine=b.dataset.kind==='mine'
 b.textContent=mine?'本机 · '+db.likes.length:'其他设备 · '+remoteLikes.length
 b.setAttribute('aria-pressed',String(shared!==mine))
 }
 const collection=shared?remoteLikes.map(r=>({remote:true,vod_name:r.title,vod_year:r.year})):db.likes
 const rows=collection.filter(v=>[v.vod_name,v.vod_year].join(' ').toLowerCase().includes(query))
 const limit=reset?24:Math.max(24,Number(grid.dataset.limit)||24)
 grid.replaceChildren()
 if(!rows.length){
 const msg=document.createElement('div');msg.className='favoriteBlank'
 msg.textContent=query?'没有匹配的影片':shared?(favoritesEnabled()?'还没有其他设备共享的收藏':'在设置中选择同步文件夹并开启「同步在线收藏」'):'还没有在线收藏，点击影片旁的爱心即可收藏。'
 if(shared&&!favoritesEnabled()){
 const settings=document.createElement('button');settings.textContent='前往设置'
 settings.onclick=()=>{go(5);document.querySelector('#relayPreferences')?.scrollIntoView({block:'center'})}
 msg.append(settings)
 }
 grid.append(msg)
 }
 function add(v){
 const item=document.createElement('article'),open=document.createElement('button'),pic=new Image(),title=document.createElement('strong'),note=document.createElement('small')
 open.className='favoriteCard';open.onclick=()=>favoriteOpen(v);open.title=v.vod_name
 const known=shared?[...db.likes,...db.watch,...homeData].find(x=>x.vod_pic&&relayMatch({title:v.vod_name,year:v.vod_year},x)):v
 pic.loading='lazy';photo(pic,known?.vod_pic);title.textContent=v.vod_name
 const source=db.sites.find(s=>s.api===v.api)
 note.textContent=[v.vod_year,shared?'其他设备 · 查找片源':source?.name||'重新查找片源'].filter(Boolean).join(' · ')
 const fallback=()=>{
 const blank=document.createElement('span');blank.className='favoritePoster'
 blank.textContent=Array.from(v.vod_name).slice(0,14).join('')
 blank.style.setProperty('--tone',String(Array.from(v.vod_name).reduce((a,c)=>(a*31+c.codePointAt(0))%360,53)))
 pic.replaceWith(blank)
 }
 open.append(pic,title,note);item.append(open)
 if(!known?.vod_pic)fallback()
 else pic.addEventListener('error',()=>{if(pic.getAttribute('src')==='cat.png')fallback()})
 if(!shared){
 const forget=document.createElement('button');forget.className='unlike';forget.textContent='♥';forget.title='取消收藏';forget.setAttribute('aria-label','取消收藏 '+v.vod_name)
 forget.onclick=()=>{
 const index=db.likes.indexOf(v)
 if(index<0)return
 db.likes.splice(index,1);favoritesChanged();syncHearts()
 main.querySelector('.undoLike')?.remove()
 const undo=document.createElement('button');undo.className='undoLike';undo.textContent='已取消收藏 · 撤销'
 undo.onclick=()=>{
 if(!db.likes.some(x=>sameEdition(x,v,v.api)))db.likes.splice(Math.min(index,db.likes.length),0,v)
 undo.remove();favoritesChanged();syncHearts()
 }
 main.append(undo);setTimeout(()=>undo.remove(),6500)
 }
 item.append(forget)
 }
 grid.append(item)
 }
 let at=0
 function append(count){
 for(const row of rows.slice(at,at+count))add(row)
 at+=count;grid.dataset.limit=String(at);more.hidden=at>=rows.length
 }
 append(limit);more.onclick=()=>append(24)
}

let relayStatus='未启用',relayTimer,relayRows=[],relayActive=false
function relayInfo(s){relayStatus=s;const el=document.querySelector('#relayState');if(el)el.textContent=s}
function queueRelay(){
 if(!relayActive||relayTimer)return
 relayTimer=setTimeout(pushRelay,6000)
}
function pushRelay(){
 if(db.viewer)return
 clearTimeout(relayTimer);relayTimer=null
 if(!relayActive)return
 const rows=db.watch.filter(r=>r.updated&&r.vod_name).slice(0,150).map(r=>({title:String(r.vod_name).slice(0,140),year:String(r.vod_year||'').slice(0,4),episode:String(r.episode||'').slice(0,90),pos:r.pos,duration:r.duration,updated:r.updated}))
 if(!relayScope)return
 const snapshot={schema:1,rows}
 if(favoritesEnabled())snapshot.favorites=favoriteRows()
 relayDirty=true
 sendDesktop('relay:save:'+relayScope+':'+JSON.stringify(snapshot))
}
function readRelay(payload,includeDone=false){
 const found=new Map()
 for(const encoded of payload.split(',').filter(Boolean)){
 try{
 const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))))
 if(data.schema!==1||!Array.isArray(data.rows))continue
 for(const row of data.rows.slice(0,150)){
 if(!row||typeof row.title!=='string'||!row.title||row.title.length>140||typeof row.episode!=='string'||row.episode.length>90||typeof row.year!=='string'||!Number.isFinite(row.pos)||row.pos<0||!Number.isFinite(row.updated))continue
 if(row.updated<=0||row.updated>Date.now()+300000||row.pos>864000||row.year.length>4)continue
 const key=JSON.stringify([row.title,row.year])
 if(!Number.isFinite(row.duration)||row.duration<0||row.duration>864000)row.duration=0
 if(!found.has(key)||found.get(key).updated<row.updated)found.set(key,row)
 }
 }catch{}
 }
 if(includeDone)return [...found.values()].sort(byLastWatch)
 return [...found.values()].filter(r=>r.pos>0&&!db.watch.some(w=>w.vod_name===r.title&&String(w.vod_year||'')===r.year&&w.updated>=r.updated)).sort(byLastWatch)
}
function renderRelay(m){
 if(db.viewer)return
 m.querySelector('.relayOnly')?.remove()
 if(!relayRows.length)return
 const area=document.createElement('div');area.className='otherDevices relayOnly';area.innerHTML='<h2>其他设备</h2>'
 for(const row of relayRows.slice(0,24)){
 const b=document.createElement('button')
 b.textContent=[row.title,row.year,row.episode,timeLabel(row.pos)].filter(Boolean).join(' · ')
 b.onclick=()=>relaySearch(row)
 area.append(b)
 }
 m.querySelector('.historyHeading')?.after(area)
}
window.chrome?.webview?.addEventListener('message',e=>{
 const s=e.data
 if(s==='desktop:mpv-ready'){db.mpv=true;save();const el=document.querySelector('#mpvState');if(el)el.textContent='已启用外部 MPV'}
 if(!s.startsWith('relay:'))return
 if(s.startsWith('relay:scope:')){
 const scope=s.slice(12)
 if(scope!==relayScope){
 relayDirty=false;relayRetry=false
 if(db.sharedFavorites&&db.sharedFavorites!==scope){
 delete db.sharedFavorites
 try{save()}catch{relayInfo('收藏共享已停用，设置未能保存')}
 }
 clearTimeout(relayTimer);relayTimer=null;relayActive=false;relayScope=scope;lastPayload=null;remoteLikes=[];remoteProgress=[];relayRows=[]
 refreshRelayControls();refreshFavoriteList();updateResumeShelf()
 }
 return
 }
 if(s==='relay:error'){readingSince=0;relayRetry=true;relayInfo('目录暂不可用 · 本机记录已保留，稍后自动重试');return}
 if(s==='relay:saved'){relayDirty=false;relayInfo(favoritesEnabled()?'进度和收藏已写入':'进度已写入');return}
 if(s==='relay:off'){if(db.sharedFavorites){delete db.sharedFavorites;try{save()}catch{console.warn('未保存共享设置')}}relayScope='';remoteLikes=[];relayDirty=false;relayRetry=false;refreshRelayControls();refreshFavoriteList();clearTimeout(relayTimer);relayTimer=null;relayActive=false;relayRows=[];remoteProgress=[];lastPayload=null;updateResumeShelf();relayInfo('未启用')}
 if(s.startsWith('relay:data:')){
 if(db.viewer)return
 readingSince=0
 const first=!relayActive||relayRetry;relayActive=true;relayRetry=false
 const changed=lastPayload!==s
 lastPayload=s
 if(changed){remoteProgress=readRelay(s.slice(11),true);remoteLikes=favoritesEnabled()?readFavorites(s.slice(11)):[];refreshFavoriteList();updateResumeShelf()}
 relayRows=remoteProgress.filter(r=>r.pos>0&&!db.watch.some(w=>relayMatch(r,w)&&w.updated>=r.updated));relayInfo('已启用 · 其他设备 '+relayRows.length+' 条')
 if(first||relayDirty)queueRelay()
 }
 const history=document.querySelector('main.watchHistory');if(history)renderRelay(history)
})
if(window.catNativeSettings){
 sendDesktop('relay:read')
 window.addEventListener('focus',requestProgress);setInterval(requestProgress,30000)
 if(db.autoCheck&&db.feed)setTimeout(()=>checkDesktop(),1800)
}
async function allSources(relay=null,studioFilm=null){
 const term=document.querySelector('#term').value.trim(),box=document.querySelector('#output')
 if(!term){box.textContent='请输入影片名称';return}
 const token=++sequence
 const alive=()=>box.isConnected&&token===sequence
 const jobs=[]
 for(const site of db.sites){
 if(site.builtin)continue
 if(site.kind==='cat'){
 const routes=site.routes.filter(x=>!x.api.startsWith('/spider/douban/'))
 const sorted=routes.slice().sort((a,b)=>Number(b===site.routes[site.route||0])-Number(a===site.routes[site.route||0])||Number(b.name.includes('秒播'))-Number(a.name.includes('秒播')))
 for(const route of sorted)jobs.push({site,route})
 }else if(site.trust||site===active())jobs.push({site})
 }
 let next=0,done=0,failed=0
 const status=document.createElement('p'),list=document.createElement('div')
 box.replaceChildren(status,list)
 const update=()=>status.textContent='已搜索 '+done+' / '+jobs.length+' 个已启用站点 · '+list.childElementCount+' 条结果'+(failed?' · '+failed+' 个失败':'')+(done===jobs.length&&!list.childElementCount?' · 未找到匹配影片':'')
 update()
 async function work(){
 while(alive()&&next<jobs.length){
 const {site,route}=jobs[next++]
 try{
 const data=await callSite('search',term,'',route?.api,1,site)
 if(!alive())return
 for(const v of (data.list||[]).filter(x=>x.vod_name).slice(0,30)){
 const row=document.createElement('button');row.className='resultFilm'
 const img=new Image();img.loading='lazy';photo(img,v.vod_pic)
 const name=document.createElement('strong'),info=document.createElement('small')
 name.textContent=v.vod_name
 info.textContent=[site.name,route?.name,v.vod_year,v.vod_remarks].filter(Boolean).join(' · ')
 name.append(info);row.append(img,name)
 row.onclick=()=>{
 const idx=db.sites.indexOf(site);if(idx<0)return
 if(site!==active()){if(!confirm('切换到「'+site.name+'」并查看详情？'))return;db.site=idx;save();shelfCache.clear();go(1)}
 const match=relay&&relayMatch(relay,v)
 const exact=studioFilm&&relayMatch(studioFilm,v)
 openFilm({...v,...(exact?{tmdb_id:studioFilm.tmdbId,media_type:studioFilm.mediaType}:{}),origin:route,relay:match?relay:null},false)
 }
 list.append(row)
 }
 }catch{failed++}
 done++;if(alive())update()
 }
 }
 await Promise.all(Array.from({length:3},work))
}

const backupNames={phone:'手机',tv:'TV'}
const backupStatus={},busySlots=new Set()
let backupEpoch=0
function backupPanel(){
 const rows=Object.keys(backupNames).map(k=>{
 const link=db.backupLinks?.[k]
 const name=link?.path.split(/[\\/]/).pop()
 const state=link?'已连接 · '+name+' · '+new Date(link.time).toLocaleString():'未开启'
 return '<div class=backupRow><div><strong>'+backupNames[k]+'备份</strong><small id="bs-'+k+'">'+safe(backupStatus[k]||state)+'</small></div><button data-connect="'+k+'">'+(link?'更换文件':'选择文件并自动读取')+'</button>'+(link?'<button data-sync="'+k+'">立即检查</button><button data-unlink="'+k+'">停止</button>':'')+'</div>'
 }).join('')
 return '<h2>手机与 TV 备份</h2><div class=deskPanel id=backupBox>'+rows+'<small>选择手机导出的 JSON 或 TV 数据库副本。每分钟检查原文件，内容更新后合并历史与收藏。只读，不上传，不导入接口和密钥。停止后保留已导入的记录。</small><div><button onclick="sendDesktop(\'backup:import\')">仅导入一次</button><button onclick="clearImported()">清除导入记录</button><span id=importState>历史 '+(db.imported?.history?.length||0)+' 条 · 收藏 '+(db.imported?.likes?.length||0)+' 条</span></div></div>'
}
function refreshBackupPanel(){
 const el=document.querySelector('#backupBox')
 if(!el)return
 const template=document.createElement('template');template.innerHTML=backupPanel()
 el.replaceWith(template.content.querySelector('#backupBox'))
}
function mergeBackup(data){
 const merged={}
 for(const kind of ['history','likes']){
 const records=new Map()
 for(const row of [...db.imported?.[kind]||[],...data[kind]]){
 const key=JSON.stringify([row.title,row.year])
 const old=records.get(key)
 if(!old||row.updated>old.updated||row.updated===old.updated&&row.pos>old.pos)records.set(key,row)
 }
 merged[kind]=[...records.values()].sort(byLastWatch).slice(0,500)
 }
 return merged
}
function commitBackup(data,slot,path){
 const old=db.imported,links=db.backupLinks
 db.imported=mergeBackup(data)
 if(slot)db.backupLinks={...links,[slot]:{path,revision:data.revision,time:Date.now()}}
 try{save()}catch(e){db.imported=old;db.backupLinks=links;throw Error('保存失败，旧记录已保留')}
}
async function readBackup(slot,path,manual=false){
 const key=slot||'once'
 if(!path||busySlots.has(key))return
 const epoch=backupEpoch
 busySlots.add(key)
 function status(s){
 if(slot)backupStatus[slot]=s
 const field=document.getElementById(slot?'bs-'+slot:'importState')
 if(field)field.textContent=s
 }
 if(manual)status('正在读取…')
 try{
 const link=db.backupLinks?.[slot]
 const data=await rpc({op:'readBackup',path,source:slot,monitor:!manual,revision:!manual&&link?.path===path?link.revision:null})
 if(epoch!==backupEpoch)return
 if(data.busy){status('文件正在更新，稍后重试');return}
 if(data.unchanged){
 if(backupStatus[slot]){delete backupStatus[slot];refreshBackupPanel()}
 return
 }
 commitBackup(data,slot,path)
 if(slot)delete backupStatus[slot]
 refreshBackupPanel()
 if(!slot)status('本次读取 '+data.history.length+' 条历史、'+data.likes.length+' 条收藏')
 updateResumeShelf()
 if(!document.querySelector('.cinema')&&(page===2||page===3)&&!current){
 const target=document.querySelector('.imports')
 if(target)drawImports(target)
 else render()
 }
 }catch(e){
 if(epoch===backupEpoch)status('读取失败 · '+e.message+' · 原记录已保留')
 }finally{busySlots.delete(key)}
}
function pollBackups(){
 if(db.viewer)return
 if(document.hidden||current||document.querySelector('.cinema'))return
 for(const slot of Object.keys(backupNames)){
 const link=db.backupLinks?.[slot]
 if(link)readBackup(slot,link.path)
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('#backupBox button')
 if(!el)return
 const {connect,sync,unlink}=el.dataset
 if(connect)sendDesktop('backup:select:'+connect)
 if(sync)readBackup(sync,db.backupLinks[sync].path,true)
 if(unlink){
 backupEpoch++
 delete db.backupLinks[unlink];delete backupStatus[unlink];save();refreshBackupPanel()
 }
})
function clearImported(){
 if(!confirm('清除本机导入的历史和收藏并停止自动读取？原备份和本机播放记录会保留。'))return
 backupEpoch++
 delete db.imported;delete db.backupLinks
 for(const k of Object.keys(backupNames))delete backupStatus[k]
 save();refreshBackupPanel()
}
window.chrome?.webview?.addEventListener('message',e=>{
 if(e.data.startsWith('backup:path:'))readBackup(null,e.data.slice(12),true)
 const selected=e.data.match(/^backup:selected:(phone|tv):(.+)$/)
 if(selected)readBackup(selected[1],selected[2],true)
})
if(window.catNativeSettings){
 setTimeout(pollBackups,3500)
 setInterval(pollBackups,60000)
}
function importedList(kind){
 if(db.viewer)return ""
 return db.imported?.[kind]?.length?'<section class="imports" data-kind="'+kind+'"><div class=importsHeading><h2>手机与 TV</h2><input type=search placeholder="搜索导入记录" aria-label="搜索导入记录"></div><div class=importsGrid></div><button class=moreImports>显示更多</button></section>':''
}
function drawImports(target){
 if(db.viewer){target.hidden=true;return}
 const kind=target.dataset.kind,field=target.querySelector('input'),grid=target.querySelector('.importsGrid'),more=target.querySelector('.moreImports')
 const filter=field.value.toLowerCase().trim()
 const list=(db.imported?.[kind]||[]).filter(row=>[row.title,row.year,row.episode].join(' ').toLowerCase().includes(filter))
 target.querySelector('h2').textContent='手机与 TV · '+list.length
 grid.replaceChildren()
 if(!list.length)grid.textContent='没有匹配的导入记录'
 let at=0
 function addPage(){
 for(const row of list.slice(at,at+12)){
 const b=document.createElement('button'),name=document.createElement('strong'),sub=document.createElement('small')
 name.textContent=row.title
 sub.textContent=[row.year,row.episode,row.pos?'已看 '+timeLabel(row.pos):''].filter(Boolean).join(' · ')||'查找片源'
 b.append(name,sub);b.title=row.title
 b.onclick=()=>{if(!active())return go(5);go(1);document.querySelector('#term').value=row.title;allSources(row.pos?row:null)}
 grid.append(b)
 }
 at+=12;more.hidden=at>=list.length
 }
 addPage()
 field.oninput=()=>drawImports(target)
 more.onclick=addPage
}

let latestRelease=null,downloading=false,updateReady=false
function updateControls(){
 return '<button id=downloadUpdate '+(latestRelease?.package?'':'hidden')+' onclick="getRelease()">下载并校验</button><button id=updateFolder '+(updateReady?'':'hidden')+' onclick="sendDesktop(\'update:show\')">打开安装包目录</button>'
}
async function getRelease(){
 const meta=latestRelease
 if(!meta?.package||downloading||!db.feed)return
 if(!confirm('从 '+new URL(meta.package).host+' 下载 '+meta.version+' 安装包并校验 SHA-256？只从可信发布者更新。'))return
 const status=document.querySelector('#updateState')
 downloading=true;status.textContent='正在下载并校验…'
 try{
 await rpc({op:'downloadUpdate',url:db.feed,sha256:meta.sha256,version:meta.version})
 updateState='版本 '+meta.version+' 校验通过，请核实发布者后手动安装'
 updateReady=true;const button=document.querySelector('#updateFolder');if(button)button.hidden=false
 }catch(e){updateState='更新失败 · '+e.message}
 finally{downloading=false;const current=document.querySelector('#updateState');if(current)current.textContent=updateState}
}

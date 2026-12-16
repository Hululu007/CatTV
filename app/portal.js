const mediaKeys={tmdb:'',mdbKey:''}
let pendingMeta=false,settingsStatus='',settingsTimer
function metaStatus(text){
 settingsStatus=text
 const state=document.querySelector('#metaState')
 if(state)state.textContent=text
}
function writeMedia(){
 if(!window.catNativeSettings){
 for(const k of Object.keys(mediaKeys))localStorage[k]=mediaKeys[k]
 metaStatus('已保存')
 return
 }
 metaStatus('正在保存…')
 chrome.webview.postMessage('prefs:set:'+JSON.stringify({keys:mediaKeys,metadata:prefs()}))
}
function bootMedia(){
 function start(saved,failed=false){
 if(saved){
 Object.assign(mediaKeys,saved.keys)
 db.metadata=saved.metadata
 settingsStatus='已载入本机设置'
 }else{
 for(const k of Object.keys(mediaKeys))mediaKeys[k]=localStorage[k]||''
 if(failed)settingsStatus='未能读取本机设置，请检查后再保存'
 else if(window.catNativeSettings&&(mediaKeys.tmdb||mediaKeys.mdbKey||db.metadata))writeMedia()
 }
 render()
 }
 if(!window.catNativeSettings)return start(null)
 let started=false
 const begin=(data,failed)=>{if(!started){started=true;start(data,failed)}}
 chrome.webview.addEventListener('message',e=>{
 if(e.data.startsWith('prefs:data:'))begin(JSON.parse(e.data.slice(11)),false)
 if(e.data==='prefs:saved'){
 for(const k of Object.keys(mediaKeys))localStorage.removeItem(k)
 metaStatus('已自动保存到本机')
 }
 if(e.data==='prefs:error'){
 if(!started)begin(null,true);else metaStatus('本机保存失败，请检查磁盘权限')
 }
 })
 chrome.webview.postMessage('prefs:get')
 setTimeout(()=>begin(null,true),2500)
}
function flushMeta(){
 if(pendingMeta&&document.querySelector('#metadata'))return saveMeta()
 return true
}
function bindMedia(){
 const panel=document.querySelector('#metadata')
 const change=e=>{
 if(!e.target.matches('input:not([type=file]),select'))return
 pendingMeta=true
 clearTimeout(settingsTimer)
 if(e.type==='change')flushMeta()
 else settingsTimer=setTimeout(flushMeta,800)
 }
 panel.addEventListener('input',e=>{
 if(e.target.type==='password'){pendingMeta=true;return}
 change(e)
 })
 panel.addEventListener('change',change)
 metaStatus(settingsStatus||'更改后自动保存')
}
window.addEventListener('pagehide',flushMeta)
const cacheLimit=128*1024*1024
let cacheGeneration=0
const mediaDisk=new Promise(resolve=>{
 const r=indexedDB.open('CatTV.Media',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('entries',{keyPath:'id'}).createIndex('time','time')
 r.onsuccess=()=>resolve(r.result)
 r.onerror=r.onblocked=()=>resolve(null)
}).catch(()=>null)
async function cachedMedia(id){
 const disk=await mediaDisk
 if(!disk)return
 return new Promise(resolve=>{
 const r=disk.transaction('entries').objectStore('entries').get(id)
 r.onsuccess=()=>resolve(r.result)
 r.onerror=()=>resolve()
 })
}
async function storeMedia(id,value,gen){
 const disk=await mediaDisk
 if(!disk||gen!==cacheGeneration)return
 const size=value instanceof Blob?value.size:JSON.stringify(value).length*2
 if(!size||size>18*1024*1024)return
 const tx=disk.transaction('entries','readwrite'),store=tx.objectStore('entries')
 store.put({id,value,size,time:Date.now()})
 let total=0,count=0
 const rows=store.index('time').openCursor(null,'prev')
 rows.onsuccess=()=>{
 const row=rows.result
 if(!row)return
 total+=row.value.size
 if(total>cacheLimit||++count>360)row.delete()
 row.continue()
 }
}
async function clearMedia(){
 cacheGeneration++;metaCache.clear()
 const disk=await mediaDisk
 if(!disk)return metaStatus('缓存不可用')
 const tx=disk.transaction('entries','readwrite')
 tx.objectStore('entries').clear()
 tx.oncomplete=()=>metaStatus('已清除海报和影片资料缓存，设置已保留')
 tx.onabort=()=>metaStatus('清理失败')
}
async function loadArt(img,url){
 const gen=cacheGeneration
 const row=await cachedMedia(url).catch(()=>null)
 let blob=row?.value
 if(!blob){
 try{
 const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(8000)})
 if(r.ok&&r.headers.get('content-type')?.startsWith('image/'))blob=await r.blob()
 }catch{}
 }
 if(blob){
 const src=URL.createObjectURL(blob)
 try{
 img.src=src;await img.decode()
 if(!row)storeMedia(url,blob,gen).catch(()=>{})
 return img
 }catch{}finally{URL.revokeObjectURL(src)}
 }
 img.src=url;await img.decode();return img
}
async function getFilmMeta(id,q){
 const gen=cacheGeneration
 const cacheKey='info:'+JSON.stringify([id,q.p.api,q.p.lang,q.p.ageMode,!!q.mdb,q.p.scores])
 const row=await cachedMedia(cacheKey).catch(()=>null)
 if(row&&Date.now()-row.time<86400000)return row.value
 try{
 const data=await rpc(q)
 if(data?.ratings||data?.backdrop_path)storeMedia(cacheKey,data,gen).catch(()=>{})
 return data
 }catch(e){if(row)return row.value;throw e}
}

const defaults={ageMode:'US',enabled:true,logo:true,art:true,summary:true,scores:true,cardScores:true,media:true,lang:'zh-CN',size:'w1280',api:'https://api.themoviedb.org/3',images:'https://image.tmdb.org/t/p'}
const prefs=()=>{const p={...defaults,...db.metadata};if(!['US','TW','OFF'].includes(p.ageMode))p.ageMode='US';return p}
const platforms={tmdb:'TMDB',imdb:'IMDb',douban:'豆瓣',trakt:'Trakt',tomatoes:'烂番茄',popcorn:'观众',metacritic:'MC',source:'片源'}
const metaCache=new Map()
function artSettings(){
 const p=prefs()
 const opt=(k,label)=>'<label><input type=checkbox data-opt="'+k+'" '+(p[k]!==false?'checked':'')+'>'+label+'</label>'
 const choose=(k,options)=>'<select id="'+k+'">'+Object.entries(options).map(([v,t])=>'<option value="'+v+'" '+(p[k]===v?'selected':'')+'>'+t+'</option>').join('')+'</select>'
 const key=(k,label)=>'<label>'+label+'<input id="'+k+'" type=password autocomplete=off placeholder="'+(mediaKeys[k]?'••••••••  已保存，输入可替换':'未配置')+'"></label>'
 return '<section id=metadata><h2>TMDB 影视资料</h2><div class=metaBox><div class=toggles>'+opt('enabled','启用 TMDB')+opt('art','高清背景')+opt('logo','TMDB 片名与标题图')+opt('summary','影片简介')+'</div>'+
 key('tmdb','API Key / 读取令牌')+'<label>API 地址<input id=metaApi type=url></label><label>图片地址<input id=metaImages type=url></label>'+
 '<div class=toggles>语言 '+choose('lang',{'zh-CN':'简体中文','zh-TW':'繁體中文','en-US':'English','ja-JP':'日本語'})+' 图片 '+choose('size',{w780:'节省流量',w1280:'高清（轮播原图）',original:'原图'})+'</div>'+
 '<div class=toggles><button onclick="testMeta(false)">测试接口</button><button onclick="testMeta(true)">测试图片</button><button onclick="resetBases()">恢复官方地址</button></div><small id=testState></small></div>'+
 '<h2>评分与徽章</h2><div class=metaBox><div class=toggles>'+opt('scores','显示评分')+opt('cardScores','海报评分')+opt('media','媒体徽章')+'</div>'+
 '<div class=toggles><label>年龄分级 '+choose('ageMode',{US:'美国',TW:'台湾',OFF:'关闭'})+'</label><small>由 TMDB 提供。缺少当地分级时按手机版规则换算或估计，悬停可查看说明。</small></div>'+
 key('mdbKey','MDBList API Key')+'<small>匹配 TMDB 后，可用 MDBList 补充其他平台评分。画质和音轨按片源提供的信息识别。</small><div class=toggles>'+Object.entries(platforms).map(([k,v])=>opt(k,v)).join('')+'</div>'+
 '<div class=toggles><button onclick="document.getElementById(\'ruleFile\').click()">导入徽章规则</button><input id=ruleFile type=file accept=".json" hidden onchange="loadRules(this)"><button onclick="clearRules()">恢复默认徽章</button><span id=ruleState>'+(db.badgeRules?.length?db.badgeRules.length+' 条规则':'默认规则')+'</span></div></div>'+
 '<div class=toggles><button class=on onclick="saveMeta()">保存设置</button><button onclick="removeKey(\'tmdb\')">清除 TMDB 密钥</button><button onclick="removeKey(\'mdbKey\')">清除 MDBList 密钥</button><button onclick="clearMedia()">清理海报缓存</button><span id=metaState role=status></span></div><small>密钥由 Windows 加密保存在本机。高清图片和影片资料缓存上限 128 MB。自定义 API 会收到 TMDB 密钥和影片查询，请仅填写可信地址。This product uses the TMDB API but is not endorsed or certified by TMDB.</small></section>'
}
function initMeta(){
 pendingMeta=false
 if(!document.querySelector('#metadata'))return
 document.querySelector('#metaApi').value=prefs().api
 document.querySelector('#metaImages').value=prefs().images
 bindMedia()
}
function resetBases(){
 document.querySelector('#metaApi').value=defaults.api
 document.querySelector('#metaImages').value=defaults.images;pendingMeta=true;flushMeta()
}
function removeKey(k){
 mediaKeys[k]='';writeMedia();metaCache.clear()
 const f=document.getElementById(k);f.value='';f.placeholder='未配置'
 document.querySelector('#metaState').textContent='已清除密钥'
}
function readMeta(){
 const p=prefs()
 for(const e of document.querySelectorAll('#metadata [data-opt]'))p[e.dataset.opt]=e.checked
 for(const k of ['lang','size','ageMode'])p[k]=document.getElementById(k).value
 for(const [k,id] of [['api','metaApi'],['images','metaImages']]){
 const url=new URL(document.getElementById(id).value.trim()||defaults[k])
 if(url.protocol!=='https:'&&!(['localhost','127.0.0.1'].includes(url.hostname)&&url.protocol==='http:')||url.username||url.password||url.search||url.hash)throw Error('请使用 HTTPS 或本机地址')
 p[k]=url.href.replace(/\/+$/,'')
 }
 const key=document.getElementById('tmdb').value.trim()
 if(mediaKeys.tmdb&&!key&&new URL(p.api).origin!==new URL(prefs().api).origin)throw Error('切换 API 域名请重新填写密钥，或先清除旧密钥')
 return p
}
function saveMeta(){
 const state=document.querySelector('#metaState')
 try{
 db.metadata=readMeta()
 for(const k of ['tmdb','mdbKey']){
 const f=document.getElementById(k)
 if(f.value.trim()){mediaKeys[k]=f.value.trim();f.value='';f.placeholder='••••••••  已保存，输入可替换'}
 }
 pendingMeta=false;clearTimeout(settingsTimer);writeMedia();metaCache.clear();save();return true
 }catch(e){metaStatus(e.message);return false}
}
async function testMeta(image){
 if(!flushMeta())return
 const out=document.querySelector('#testState')
 out.textContent='测试中…'
 try{
 const p=readMeta(),key=document.getElementById('tmdb').value.trim()||mediaKeys.tmdb
 if(!key)throw Error('请填写 TMDB 密钥')
 const r=await rpc({op:'metadata',p,key,test:true})
 if(image){const img=new Image();img.src=p.images+'/'+p.size+r.backdrop_path;await img.decode()}
 out.textContent=image?'图片加载成功':'接口连接成功'
 }catch(e){out.textContent='测试失败 · '+e.message}
}
function remark(v){
 const note=String(v.vod_remarks||'').trim()
 return /^(?:评分[：:]?|★)?\s*\d{1,2}(?:\.\d+)?$/.test(note)?'':note
}
const formats=[['8K',/8k|4320p/i],['4K',/4k|uhd|2160p/i],['1080p',/1080[pi]|fhd/i],['720p',/720p/i],['杜比视界',/dolby[ ._-]?vision|dovi|\bDV\b|杜比视界/i],['HDR10+',/hdr10\+/i],['HDR10',/hdr10(?!\+)/i],['HDR',/hdr(?!10)/i],['蓝光',/blu[ ._-]?ray|蓝光/i],['WEB-DL',/web[ ._-]?dl/i],['REMUX',/remux/i],['H.265',/hevc|[hx]\.?265/i],['H.264',/avc|[hx]\.?264/i],['AV1',/\bav1\b/i],['Atmos',/atmos|全景声/i],['DTS',/\bdts\b/i],['AAC',/\baac\b/i],['10-bit',/10[ -]?bit/i]]
function clearRules(){delete db.badgeRules;save();document.querySelector('#ruleState').textContent='默认规则'}
async function loadRules(field){
 const out=document.querySelector('#ruleState')
 try{
 const f=field.files[0];if(!f)return
 if(f.size>2000000)throw Error('文件过大')
 const rows=JSON.parse(await f.text()).filters.filter(x=>x.isEnabled!==false&&typeof x.name==='string'&&typeof x.pattern==='string'&&x.pattern&&x.pattern.length<=2000).slice(0,3000).map(x=>[x.name.slice(0,40),x.pattern,x.groupId||x.name])
 if(!rows.length)throw Error('没有有效规则')
 db.badgeRules=rows;save();out.textContent=rows.length+' 条规则'
 }catch(e){out.textContent='请使用包含 filters 的 JSON 规则包'}
 field.value=''
}
function showAge(wrap,age,mode){
 if(!age||mode==='OFF')return
 const names=['普遍級','保護級','輔12級','輔15級','限制級']
 const colors=['#2e9e5b','#2e6fd8','#e0a92b','#e07a20','#cc3138']
 const region=mode
 const tw=region==='TW',direct=tw?Number.isInteger(age.TW):!!age.US
 const level=tw&&direct?age.TW:age.level
 if(!direct&&(!Number.isInteger(level)||level<0||level>4))return
 const el=document.createElement('span');el.className='ageBadge '+region
 if(tw){
 const num=document.createElement('strong');num.textContent=[0,6,12,15,18][level]+'+';num.style.background=colors[level]
 const name=document.createElement('span');name.textContent=names[level];el.append(num,name)
 }else el.textContent=age.US||['G','PG','PG-13','R','NC-17'][level]
 el.title=(tw?'台湾':'美国')+(direct?'分级':'参考分级，非当地正式评级')
 el.setAttribute('aria-label',el.title+' '+el.textContent);wrap.append(el)
}
function badges(parent,v,extra={},age){
 const p=prefs(),card=parent.classList.contains('card')
 parent.querySelectorAll(':scope > .badgeLine,:scope > .ageLine,:scope > .detailMeta > .ageLine,:scope > .detailMeta > .source').forEach(x=>x.remove())
 const wrap=document.createElement('div');wrap.className='badgeLine'
 const marks={...v.ratings,...extra}
 const score=Number(v.vod_score||String(v.vod_remarks||'').match(/^(?:评分[：:]?|★)?\s*(\d+(?:\.\d+)?)$/)?.[1])
 if(v.douban_score)marks.douban=v.douban_score
 if(score>0)marks[v.guideDouban?'douban':'source']??=score
 if(p.scores&&(!card||p.cardScores))for(const [k,label] of Object.entries(platforms)){
 const n=Number(marks[k]),large=['tomatoes','popcorn','trakt','metacritic'].includes(k)
 if(p[k]===false||!(n>0&&n<=(large?100:10)))continue
 const b=document.createElement('span');b.className='rating '+k
 const tag=document.createElement('b')
 tag.textContent=({douban:'豆',trakt:'✓',tomatoes:'🍅',popcorn:'🍿',source:'★'})[k]||label
 tag.setAttribute('aria-hidden','true');b.title=label
 b.append(tag,large?(k==='trakt'?(n/10).toFixed(1):Math.round(n)+(k==='metacritic'?'':'%')):n.toFixed(1));b.setAttribute('aria-label',label+' '+b.lastChild.textContent);if(k==='source'&&parent.classList.contains('copy'))parent.querySelector('.detailMeta').prepend(b)
 else wrap.append(b)
 if(card)break
 }

 if(parent.classList.contains('featureCopy'))parent.querySelector('h1').after(wrap)
 else if(parent.classList.contains('copy'))parent.querySelector('.detailMeta').after(wrap)
 else parent.append(wrap)
 if(!card&&age){
 const row=document.createElement('div');row.className='ageLine'
 showAge(row,age,p.ageMode)
 if(row.childElementCount){
 if(parent.classList.contains('featureCopy'))wrap.before(row)
 else if(parent.classList.contains('copy'))parent.querySelector('.detailMeta').append(row)
 else wrap.after(row)
 }
 }
 if(!p.media||card)return
 const text=[v.vod_name,v.vod_remarks,v.vod_quality,v.vod_play_from,v.vod_version,v.type_name,v.vod_tag].filter(Boolean).join(' ').slice(0,500)
 const draw=names=>{for(const label of names.slice(0,6)){const b=document.createElement('span');b.className='quality';b.textContent=label;wrap.append(b)}}
 if(!db.badgeRules?.length)return draw(formats.filter(([_,re])=>re.test(text)).map(x=>x[0]))
 rpc({op:'badges',rules:db.badgeRules,text}).then(draw).catch(()=>{})
}
const metaVersion=new WeakMap()
function metadata(v,people=false){
 const p=prefs()
 if(!p.enabled||!mediaKeys.tmdb)return Promise.resolve(null)
 const title=String(v.vod_name||'').trim(),year=String(v.vod_year||'').slice(0,4)
 const id=(people?'detail16:':'')+JSON.stringify([title,year,v.tmdb_id,v.media_type])
 if(metaCache.has(id))return metaCache.get(id)
 const job=getFilmMeta(id,{op:'metadata',people,title,year,p,key:mediaKeys.tmdb,mdb:p.scores?mediaKeys.mdbKey:'',tmdbId:v.tmdb_id,type:v.media_type}).catch(()=>{metaCache.delete(id);return null})
 if(metaCache.size>80)metaCache.delete(metaCache.keys().next().value)
 metaCache.set(id,job);return job
}
function detailFacts(shell,v,hit={}){
 const clean=x=>String(x||'').replace(/<[^>]*>/g,'').trim()
 const year=releaseYear(hit.year)||releaseYear(v.vod_year)
 const genres=hit.genres?.length?hit.genres.join(' / '):clean(v.vod_class||v.type_name).split(/[,，、/]/).slice(0,3).join(' / ')
 const regions=new Intl.DisplayNames(['zh-CN'],{type:'region'})
 const places=clean(v.vod_area)||(hit.countries||[]).filter(x=>/^[A-Z]{2}$/.test(x)).slice(0,3).map(x=>regions.of(x)).join(' / ')
 shell.querySelector('.facts').textContent=[year,genres,places].filter(Boolean).join('  ·  ')
}
async function enrichDetail(shell,v){
 const copy=shell.querySelector('.copy')
 const id=Symbol();metaVersion.set(shell,id);badges(copy,v)
 renderPeople(shell,v,[])
 const hit=await metadata(v,true)
 if(!hit||!shell.isConnected||metaVersion.get(shell)!==id)return
 badges(copy,v,hit.ratings,hit.age)
 renderPeople(shell,v,hit.people||[])
 detailFacts(shell,v,hit)
 const heading=copy.querySelector('h1')
 const title=hit.title||v.vod_name
 if(title)heading.textContent=title
 if(prefs().logo&&hit.logo_path){
 const logo=new Image()
 logo.alt=title||heading.textContent;logo.draggable=false
 loadArt(logo,prefs().images+'/original'+hit.logo_path).then(()=>{
 if(shell.isConnected&&metaVersion.get(shell)===id&&logo.naturalWidth)heading.replaceChildren(logo)
 }).catch(()=>{})
 }
 if(prefs().summary&&hit.overview)shell.querySelector('.summary').textContent=hit.overview
 const toggle=shell.querySelector('.expandText'),summary=shell.querySelector('.summary')
 if(toggle&&!summary.classList.contains('full'))toggle.hidden=summary.scrollHeight<=summary.clientHeight+2
 if(prefs().art)detailArt(shell,hit.cleanBackdrops||[])
}
function detailArt(shell,paths){
 const scene=shell.querySelector('.scene')
 const key=JSON.stringify(paths)
 if(scene.dataset.gallery===key)return
 scene.dataset.gallery=key
 scene.stopGallery?.()
 const token=scene.galleryToken=Symbol()
 scene.querySelectorAll('.wash').forEach(x=>x.remove())
 scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onpointercancel=null
 scene.classList.toggle('swipeArt',paths.length>1)
 if(!paths.length)return
 let current=-1,request=0,point=null
 const broken=new Set()
 const live=()=>shell.isConnected&&scene.galleryToken===token
 async function show(index,dir=1){
 const seq=++request
 for(let n=0;n<paths.length;n++,index+=dir){
 const pos=(index%paths.length+paths.length)%paths.length
 if(broken.has(pos))continue
 if(pos===current){schedule();return}
 const img=new Image()
 img.alt='';img.draggable=false;img.className='wash still'
 try{
 const art=prefs()
 const base=art.images+'/'
 try{await loadArt(img,base+(art.size==='w1280'?'original':art.size)+paths[pos])}
 catch(error){
 if(art.size==='w780'||!live()||seq!==request)throw error
 await loadArt(img,base+'w1280'+paths[pos])
 }
 if(!live()||seq!==request)return
 if(img.naturalWidth<=img.naturalHeight)throw Error()
 }catch{
 if(!live()||seq!==request)return
 broken.add(pos)
 scene.classList.toggle('swipeArt',paths.length-broken.size>1)
 continue
 }
 const old=scene.querySelector('.wash')
 if(old)old.replaceWith(img);else scene.prepend(img)
 current=pos
 tintArt(scene,img)
 scene.dataset.slide=String(pos)
 if(paths.length>1&&prefs().size!=='w780'){
 const next=paths[(pos+1)%paths.length]
 setTimeout(()=>{if(live()&&current===pos&&!document.hidden&&!shell.classList.contains('watching'))loadArt(new Image(),prefs().images+'/original'+next).catch(()=>{})},3500)
 }
 schedule()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)img.animate([{opacity:.52,transform:'translateX('+dir*12+'px) scale(1.03)'},{opacity:1,transform:'none'}],{duration:250,easing:'ease-out'})
 return
 }
 }
 let timer
 function schedule(){
 clearTimeout(timer)
 if(paths.length-broken.size<2||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 timer=setTimeout(()=>{
 if(!live())return
 if(document.hidden||point||shell.classList.contains('watching')||shell.scrollTop>scene.clientHeight||scene.querySelector('.story:hover,.story:focus-within,.summary.full,.allCast'))return schedule()
 show(current+1)
 },9000)
 }
 scene.stopGallery=()=>{clearTimeout(timer);shell.removeEventListener('close',scene.stopGallery)}
 shell.addEventListener('close',scene.stopGallery)
 scene.onpointerdown=e=>{
 if(paths.length-broken.size<2||!e.isPrimary||e.button!==0||e.target.closest('button,.peopleSection,.summary,.expandText'))return
 point={id:e.pointerId,x:e.clientX,y:e.clientY}
 }
 scene.onpointermove=e=>{
 if(point?.id===e.pointerId&&Math.abs(e.clientX-point.x)>9)scene.setPointerCapture(e.pointerId)
 }
 scene.onpointercancel=()=>point=null
 scene.onpointerup=e=>{
 if(point?.id!==e.pointerId)return
 const dx=e.clientX-point.x,dy=e.clientY-point.y
 point=null
 if(Math.abs(dx)>42&&Math.abs(dx)>1.4*Math.abs(dy)){
 const dir=dx<0?1:-1
 schedule();show(current+dir,dir)
 }
 }
 show(0)
}
let artTimer,artTarget
function requestBackdrop(card,v){
 if(card===artTarget)return
 artTarget=card;clearTimeout(artTimer)
 if(!card||!v||card.dataset.enriched)return
 artTimer=setTimeout(async()=>{
 const hit=await metadata(v)
 if(!card.isConnected||card!==artTarget)return
 if(hit){
 const heading=card.querySelector('.featureCopy h1')
 if(prefs().logo&&heading){
 if(hit.title)heading.textContent=hit.title
 if(hit.logo_path){
 const logo=new Image();logo.className='movieLogo';logo.alt=hit.title||v.vod_name;logo.draggable=false
 loadArt(logo,prefs().images+'/original'+hit.logo_path).then(()=>{if(card.isConnected&&logo.naturalWidth)heading.replaceChildren(logo)}).catch(()=>{})
 }
 }
 card.dataset.enriched='1'
 badges(card.querySelector('.featureCopy'),v,hit.ratings,hit.age)
 if(prefs().summary&&hit.overview){
 const desc=document.createElement('p');desc.textContent=hit.overview
 card.querySelector('.badgeLine').after(desc)
 }
 if(prefs().art&&hit.backdrop_path){
 const paths=hit.cleanBackdrops?.length?hit.cleanBackdrops:[hit.backdrop_path]
 for(const path of paths){
 if(!card.isConnected)return
 const img=new Image()
 try{await loadArt(img,prefs().images+'/'+(prefs().size==='w1280'?'original':prefs().size)+path)}catch{continue}
 if(img.naturalWidth<=img.naturalHeight)continue
 img.className='keyArt';img.alt='';img.draggable=false
 card.querySelector('.keyArt').replaceWith(img);card.dataset.hd='true';tintArt(card,img)
 if(hit.tagged&&heading){heading.hidden=true;card.querySelector('.kicker')?.setAttribute('hidden','')}
 break
 }
 }
 }
 if(prefs().summary&&!hit?.overview&&active()?.routes?.some(x=>x.api==='/spider/wencai/3'))loadCaption(card,v)
 },180)
}
async function loadCaption(card,v){
 if(!card.isConnected||card.querySelector('p')||card.dataset.pending)return
 card.dataset.pending='1'
 try{
 const route='/spider/wencai/3'
 const matches=(await callSite('search',v.vod_name,'',route)).list.filter(x=>x.vod_name===v.vod_name)
 if(matches.length!==1||artTarget!==card)return
 const d=(await callSite('detail',String(matches[0].vod_id),'',route)).list[0]
 if(d?.vod_name!==v.vod_name||!card.isConnected)return
 const desc=document.createElement('p')
 desc.textContent=(d.vod_content||'').replace(/<[^>]*>/g,'').trim()
 if(desc.textContent)card.querySelector('h1').after(desc)
 if(/^\d{4}$/.test(d.vod_year))card.querySelector('.kicker').textContent+='   ·   '+d.vod_year
 }catch{}finally{delete card.dataset.pending}
}
window.addEventListener('scroll',()=>document.body.toggleAttribute('data-scrolled',scrollY>80),{passive:true})

// Keep the window controls outside the page that render() replaces.
const windowFrame=document.createElement('div')
windowFrame.className='windowFrame'
windowFrame.innerHTML='<div class="winActions"><button aria-label="最小化" data-win="min">−</button><button aria-label="最大化" data-win="max">□</button><button aria-label="关闭窗口" data-win="close">×</button></div>'
document.body.append(windowFrame)
const frameCommand=command=>window.chrome?.webview?.postMessage('frame:'+command)
windowFrame.querySelectorAll('button').forEach(b=>{
 b.title=b.getAttribute('aria-label')
 b.onclick=()=>frameCommand(b.dataset.win)
})
window.chrome?.webview?.addEventListener('message',e=>{
 if(!['frame:max','frame:normal'].includes(e.data))return
 const max=e.data==='frame:max',b=windowFrame.querySelector('[data-win=max]')
 windowFrame.classList.toggle('maximized',max)
 b.textContent=max?'❐':'□'
 b.title=max?'还原':'最大化';b.setAttribute('aria-label',b.title)
})
for(const [i,edge] of ['w','e','n','nw','ne','s','sw','se'].entries()){
 const grip=document.createElement('div')
 grip.className='winGrip '+edge;grip.style.cursor=edge+'-resize'
 grip.onmousedown=e=>{if(!e.button){e.preventDefault();frameCommand(10+i)}}
 windowFrame.append(grip)
}
const moveStrip=document.createElement('div')
moveStrip.className='winMove'
windowFrame.append(moveStrip)
let dragOrigin
moveStrip.onmousedown=e=>{
 if(e.button)return
 e.preventDefault()
 dragOrigin=[e.screenX,e.screenY]
}
window.addEventListener('mouseup',()=>dragOrigin=null)
window.addEventListener('mousemove',e=>{
 if(!dragOrigin||!(e.buttons&1))return
 if(Math.hypot(e.screenX-dragOrigin[0],e.screenY-dragOrigin[1])>3){
 dragOrigin=null;frameCommand(2)
 }
})
moveStrip.ondblclick=()=>frameCommand('max')
function renderPeople(shell,v,people){
 const fromSource=(value,role)=>String(value||'').replace(/<[^>]*>/g,'').split(/[,，、/;；|]/).map(x=>x.trim()).filter(x=>x&&!/^(未知|暂无|佚名|null|无|N\/A)$/i.test(x)).slice(0,24).map(name=>({name,role}))
 const byRole=(role,source)=>people.some(x=>x.role===role)?people.filter(x=>x.role===role):fromSource(source,role)
 const team=new Map()
 for(const person of byRole('演员',v.vod_actor)){
 const character=String(person.character||'').trim()
 const label=({observee:'节目嘉宾',observer:'观察员',host:'主持人',guest:'特邀嘉宾',self:'本人',himself:'本人',herself:'本人',contestant:'参赛者'})[character.toLowerCase()]
 const role=person.role==='演员'&&character?(typeof label==='string'?label:'饰 '+character):person.role
 const key=person.personId||person.name
 const earlier=team.get(key)||[...team.values()].find(x=>x.name===person.name&&(!x.personId||!person.personId))
 if(earlier){
 earlier.photo||=person.photo
 if(!earlier.roles.includes(role))earlier.roles.push(role)
 }else team.set(key,{...person,roles:[role]})
 }
 const list=[...team.values()].slice(0,8)
 const actions=shell.querySelector('.story')
 const old=actions.querySelector('.peopleSection')
 old?.onDispose()
 old?.remove()
 if(!list.length)return
 const section=document.createElement('section')
 section.className='peopleSection'
 section.setAttribute('aria-label','主演')
 section.innerHTML='<div class="peopleRail"></div><span class="castTip" hidden></span>'
 const rail=section.firstElementChild,tip=section.lastElementChild
 actions.append(section)
 const observer=new IntersectionObserver(items=>{
 for(const {target,isIntersecting} of items)if(isIntersecting){
 observer.unobserve(target)
 const img=new Image()
 img.alt=''
 loadArt(img,target.dataset.src).catch(error=>{
 if(!target.dataset.fallback)throw error
 return loadArt(img,target.dataset.fallback)
 }).then(()=>target.replaceChildren(img)).catch(()=>{})
 }
 },{root:rail,rootMargin:'0px 110px'})
 for(const p of list){
 const figure=document.createElement('figure')
 const role=p.roles.join(' / ')
 if(p.personId){figure.setAttribute('role','button');figure.onclick=()=>personFilms(shell,p)}
 figure.tabIndex=0
 figure.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();figure.click()}}
 figure.setAttribute('aria-label',p.name+' · '+role)
 figure.onmouseenter=figure.onfocus=()=>{
 if(section.classList.contains('allCast'))return
 tip.textContent=p.name+' · '+role
 tip.hidden=false
 }
 figure.onmouseleave=figure.onblur=()=>tip.hidden=true
 figure.innerHTML='<div></div><figcaption></figcaption><small></small>'
 const face=figure.firstElementChild
 face.textContent=Array.from(p.name)[0]
 figure.children[1].textContent=p.name
 figure.lastElementChild.textContent=role
 rail.append(figure)
 if(p.photo&&prefs().art){
 const small=prefs().images+'/w185'+p.photo
 face.dataset.src=small
 if(prefs().size!=='w780'&&window.devicePixelRatio*68>185){
 face.dataset.src=prefs().images+'/h632'+p.photo
 face.dataset.fallback=small
 }
 observer.observe(face)
 }
 }
 const stop=()=>{observer.disconnect();shell.removeEventListener('close',stop)}
 section.onDispose=stop
 shell.addEventListener('close',stop)
}



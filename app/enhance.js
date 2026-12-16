function lineId(site,route,name){
 let code=0
 for(const c of [site?.api,route,name].join('|'))code=(Math.imul(code,31)+c.charCodeAt(0))|0
 return String(code)
}
function lineTiming(site,route,name,ms){
 const all=db.lineStats??={},key=lineId(site,route,name),old=all[key]
 all[key]={ms:Math.round(old?old.ms*.4+ms*.6:ms),time:Date.now()}
 for(const k of Object.keys(all).sort((a,b)=>all[b].time-all[a].time).slice(100))delete all[k]
 save()
}
function rankLines(tracks,site,route){
 if(db.noSmart)return
 function score(x){
 const last=db.lineStats?.[lineId(site,route,x.name)]
 return last&&Date.now()-last.time<86400000?last.ms:8500
 }
 tracks.sort((a,b)=>score(a)-score(b))
}
function extraPlayer({v,root,ui,on,signal,mediaUrl,seek,clock,drawer,routes,sub,show}){
 const top=ui.querySelector('.pTop'),mini=ui.querySelector('.pMin')
 if(window.catNativeSettings){
 for(const [title,command,undo] of [['小窗','mini','还原'],['置顶','pin','取消置顶']]){
 const b=studioButton(title,async()=>{
 if(command==='mini'&&document.fullscreenElement){try{await document.exitFullscreen()}catch{return}}
 if(signal.aborted)return
 sendDesktop('play:'+command);b.textContent=b.textContent===title?undo:title
 })
 b.className='pCompact';top.insertBefore(b,mini)
 }
 }
 const episodes=drawer.querySelector('section'),tabs=document.createElement('div'),choices=document.createElement('section')
 drawer.querySelector('strong').textContent='播放菜单'
 tabs.className='pTabs';choices.className='pChoices'
 episodes.before(tabs);episodes.after(choices)
 const set=key=>{
 for(const b of tabs.children)b.classList.toggle('now',b.textContent===key)
 episodes.hidden=key!=='选集';choices.hidden=!episodes.hidden;choices.replaceChildren()
 if(key==='线路')for(const line of routes){
 const b=studioButton(line.name+(line.current?' · 当前':''),()=>{if(!line.current&&line.index>=0){drawer.hidden=true;line.switchTo(line.index)}})
 b.disabled=line.index<0||line.current
 if(line.index<0)b.textContent+=' · 无同集'
 choices.append(b)
 }
 if(key==='字幕'){
 const pick=i=>{Array.from(v.textTracks).forEach((t,n)=>t.mode=i===n?'showing':'disabled');drawer.hidden=true;show()}
 choices.append(studioButton('载入字幕文件',()=>sub.click()),studioButton('关闭字幕',()=>pick(-1)))
 Array.from(v.textTracks).forEach((t,i)=>choices.append(studioButton(t.label||t.language||'字幕 '+(i+1),()=>pick(i))))
 }
 }
 for(const label of [episodes.childElementCount?'选集':'',routes.length?'线路':'','字幕'].filter(Boolean))tabs.append(studioButton(label,()=>set(label)))
 set(tabs.firstChild.textContent)
 on(v.textTracks,'addtrack',()=>{if(tabs.lastChild.classList.contains('now'))set('字幕')})
 let intro=false,outro=false
 on(v,'timeupdate',()=>{
 if(!Number.isFinite(v.duration)||v.duration<=(db.skipIntro||0)+(db.skipOutro||0)+60)return
 if(!intro){intro=true;if(db.skipIntro&&v.currentTime<2)v.currentTime=db.skipIntro}
 if(!outro&&db.skipOutro&&!v.paused&&v.currentTime>=v.duration-db.skipOutro){outro=true;v.currentTime=v.duration}
 })
 const tip=document.createElement('div'),caption=document.createElement('span')
 tip.className='pThumb';tip.hidden=true;tip.append(caption);ui.append(tip)
 let thumb,timer,blocked=false
 function clear(){clearTimeout(timer);tip.hidden=true}
 on(seek,'pointerleave',clear)
 on(seek,'pointermove',e=>{
 if(!Number.isFinite(v.duration)||!v.duration)return
 const bar=seek.getBoundingClientRect(),bounds=ui.getBoundingClientRect()
 const t=v.duration*Math.max(0,Math.min(1,(e.clientX-bar.left)/bar.width))
 caption.textContent=clock(t);tip.hidden=false
 tip.style.left=Math.max(100,Math.min(bounds.width-100,e.clientX-bounds.left))+'px'
 tip.style.top=(bar.top-bounds.top-8)+'px'
 clearTimeout(timer)
 timer=setTimeout(()=>{
 if(blocked||signal.aborted||!mediaUrl||v.currentSrc.startsWith('blob:')||/\.m3u8/i.test(mediaUrl))return
 if(!thumb){
 thumb=document.createElement('video');thumb.muted=true;thumb.playsInline=true;thumb.preload='metadata'
 thumb.onerror=()=>{blocked=true;thumb.remove()}
 thumb.src=mediaUrl;tip.prepend(thumb)
 }
 const jump=()=>{if(!signal.aborted&&Number.isFinite(thumb.duration))thumb.currentTime=Math.min(t,thumb.duration)}
 if(thumb.readyState)jump();else thumb.onloadedmetadata=jump
 },220)
 })
 on(signal,'abort',()=>{clear();if(thumb){thumb.removeAttribute('src');thumb.load()}})
}
function resumeKey(x){return typeof x==='string'?x:JSON.stringify([x.vod_name,x.vod_year,x.episode])}
function hiddenResume(x){return (db.hiddenShelf||[]).some(y=>y.key===resumeKey(x)&&y.time>=lastWatched(x))}
function hideResume(item,card){
 const key=resumeKey(item)
 db.hiddenShelf=[{key,time:Date.now()},...(db.hiddenShelf||[]).filter(y=>y.key!==key)].slice(0,100)
 save();card.remove()
 const shelf=document.querySelector('#resumeShelf')
 if(!shelf.querySelector('.resumeTile'))shelf.remove()
 const undo=studioButton('已从继续观看移除　撤销',()=>{db.hiddenShelf=db.hiddenShelf.filter(y=>y.key!==key);save();continueRow();undo.remove()})
 undo.className='undoResume';document.body.append(undo);setTimeout(()=>undo.remove(),6500)
}
function tintArt(el,img){
 try{
 const c=document.createElement('canvas');c.width=6;c.height=4
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0,6,4)
 const data=ctx.getImageData(0,0,6,4).data
 let max=-1,rgb
 for(let n=0;n<data.length;n+=4){
 const a=Array.from(data.slice(n,n+3)),score=Math.max(...a)-Math.min(...a)
 if(score>max){max=score;rgb=a}
 }
 el.style.setProperty('--artTint','rgba('+rgb.join(',')+',.18)')
 }catch{}
}
async function personFilms(shell,p){
 shell.querySelector('.personSheet')?.remove()
 const box=document.createElement('div');box.className='personSheet'
 const close=studioButton('‹　影片详情',()=>box.remove())
 const h=document.createElement('h2'),grid=document.createElement('div'),note=document.createElement('p')
 h.textContent=p.name+' · 作品';note.textContent='正在加载…';grid.className='studioFilms'
 box.append(close,h,note,grid);shell.append(box);close.focus()
 box.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close.click()}}
 try{
 const pref=prefs(),key='credits:'+JSON.stringify([p.personId,pref.lang,pref.api]),gen=cacheGeneration
 const old=await cachedMedia(key)
 let rows=old?.value
 if(!rows||Date.now()-old.time>86400000){
 try{rows=await rpc({op:'metadata',person:p.personId,p:pref,key:mediaKeys.tmdb});storeMedia(key,rows,gen).catch(()=>{})}catch(e){if(!rows)throw e}
 }
 if(!box.isConnected)return
 note.textContent=rows.length?rows.length+' 部作品':'暂无可展示的作品'
 for(const f of rows){
 const b=studioButton('',()=>{box.remove();shell.querySelector('.exit').click();go(1);document.querySelector('#term').value=f.title;allSources(null,f)})
 b.innerHTML='<div></div><strong></strong><small></small>'
 studioPhoto(b.firstChild,f.posterPath,'w342');b.children[1].textContent=f.title;b.lastChild.textContent=f.year;grid.append(b)
 }
 }catch{note.textContent='作品暂时无法加载，请检查 TMDB 设置。'}
}
const watchFields=['watch','likes','fav','history','pos','lengths','localTimes','hiddenShelf']
function changeViewer(id){
 if(id===(db.viewer||''))return
 if(!db.viewer&&relayTimer)pushRelay()
 const snapshots={...db.viewerRecords}
 snapshots[db.viewer||'main']=Object.fromEntries(watchFields.map(k=>[k,db[k]]))
 const data=snapshots[id||'main']||{}
 delete snapshots[id||'main']
 const values={viewer:id,viewerRecords:snapshots}
 for(const k of watchFields)values[k]=data[k]||(['pos','lengths','localTimes'].includes(k)?{}:[])
 localStorage.cat=JSON.stringify({...db,...values});Object.assign(db,values)
 remoteLikes=[];remoteProgress=[];relayRows=[];lastPayload=null
 if(!id&&window.catNativeSettings)sendDesktop('relay:read')
 render()
}
const backupKeys={night:[0,1],rate:[.75,1,1.25,1.5,2],start:[0,1,2,3,4,9],limit:[20,50,100,200],kernel:[0,1,2],restart:[0,1],autoNext:'boolean',noFallback:'boolean',noSmart:'boolean',skipIntro:'seconds',skipOutro:'seconds',studioSort:['推荐顺序','名称排序','自定义'],studioPins:'ids',studioOrder:'ids'}
function preferencesOnly(src){
 const out={}
 for(const [key,kind] of Object.entries(backupKeys)){
 if(!Object.hasOwn(src,key))continue
 const value=src[key]
 if(Array.isArray(kind)?kind.includes(value):kind==='ids'?Array.isArray(value)&&value.length<=500&&value.every(v=>typeof v==='string'&&v.length<100):kind==='seconds'?Number.isInteger(value)&&value>=0&&value<=600:typeof value===kind)out[key]=value
 else throw Error('偏好格式错误')
 }
 return out
}
function setupExtras(content){
 const area=document.createElement('section')
 area.innerHTML='<h2>观看档案</h2><div class="deskPanel"><div><select aria-label="切换观看档案"></select><input maxlength="24" placeholder="新档案名称"><button>新建并切换</button></div><small>本机独立保存历史、进度与收藏。仅默认档案使用跨设备记录。片源、设置和本地片库共用。</small></div><h2>跳过片头片尾</h2><div class="deskPanel"><div><label>片头 <input type="number" min="0" max="600"> 秒</label><label>片尾 <input type="number" min="0" max="600"> 秒</label><label><input type="checkbox"> 根据起播速度优先选择线路</label></div><small>填 0 关闭。片长超过片头和片尾合计时长至少一分钟时生效。保留上次续播线路。</small></div><h2>偏好备份</h2><div class="deskPanel"><div><button>导出偏好</button><button>恢复偏好</button><input type="file" hidden accept=".json"></div><small>包含播放偏好、主题、厂牌排序。不会导出密钥、片源地址或观看数据。</small><p role="status"></p></div>'
 content.querySelector('.sourcePanel').after(area)
 const [profile,skip,backup]=area.querySelectorAll('.deskPanel')
 const select=profile.querySelector('select'),input=profile.querySelector('input')
 select.add(new Option('默认档案',''))
 for(const x of db.viewers||[])select.add(new Option(x.name,x.id))
 select.value=db.viewer||''
 select.onchange=()=>changeViewer(select.value)
 profile.querySelector('button').onclick=()=>{
 const name=input.value.trim(),arr=db.viewers||[]
 if(!name||name==='默认档案'||arr.some(x=>x.name===name)){input.setCustomValidity('请输入不同的档案名');input.reportValidity();return}
 const id=crypto.randomUUID();db.viewers=[...arr,{id,name}];changeViewer(id)
 }
 input.oninput=()=>input.setCustomValidity('')
 const [a,b,smart]=skip.querySelectorAll('input')
 for(const [el,k] of [[a,'skipIntro'],[b,'skipOutro']]){
 el.value=db[k]||0
 el.onchange=()=>{db[k]=Math.min(600,Math.max(0,Math.floor(+el.value||0)));el.value=db[k];save()}
 }
 smart.checked=!db.noSmart;smart.onchange=()=>{db.noSmart=!smart.checked;save()}
 const [exportBtn,restore]=backup.querySelectorAll('button'),file=backup.querySelector('input'),note=backup.querySelector('p')
 note.id='prefResult'
 exportBtn.onclick=()=>sendDesktop('preferences:export:'+JSON.stringify({app:'CatTV.Windows',schema:1,options:preferencesOnly(db)},null,2))
 restore.onclick=()=>file.click()
 file.onchange=async()=>{
 const f=file.files[0];if(!f)return
 try{
 if(f.size>128000)throw Error()
 const data=JSON.parse(await f.text())
 if(data.app!=='CatTV.Windows'||data.schema!==1)throw Error()
 const values=preferencesOnly(data.options)
 if(!Object.keys(values).length)throw Error()
 note.replaceChildren(studioButton('确认恢复 '+Object.keys(values).length+' 项偏好',()=>{
 localStorage.cat=JSON.stringify({...db,...values});Object.assign(db,values);render();document.querySelector('#prefResult').textContent='偏好已恢复'
 }))
 }catch{note.textContent='文件内容不符合 CatTV 偏好格式，保留现有设置'}
 file.value=''
 }
 if(db.viewer){
 for(const panel of content.querySelectorAll('#desktopPrefs .deskPanel')){
 if(panel.querySelector('#relayState,#backupStatus,[data-backup],#phoneBackup')||panel.textContent.includes('手机备份')){
 panel.querySelectorAll('input,button').forEach(x=>x.disabled=true)
 panel.prepend(document.createTextNode('请切换至默认档案管理同步。'))
 }
 }
 }
 const extra=content.querySelector('.sourcePanel .addressLine:nth-of-type(2)')
 if(!extra)return
 const qr=document.createElement('input');qr.type='file';qr.accept='image/*';qr.hidden=true
 const status=content.querySelector('#notice')
 extra.append(qr,studioButton('识别二维码图片',()=>qr.click()),studioButton('检测当前片源',async e=>{
 const button=e.currentTarget,site=active()
 if(!site||site.builtin){status.textContent='请先启用片源';return}
 button.disabled=true;status.textContent='正在测试首页响应…'
 const t=performance.now()
 try{
 await callSite('home','','',undefined,1,site)
 status.textContent=site.name+' · 首页响应 '+Math.round(performance.now()-t)+' 毫秒'
 }catch{status.textContent=site.name+' · 未能获取首页，请检查订阅或网络'}
 finally{button.disabled=false}
 }))
 qr.onchange=async()=>{
 const f=qr.files[0];if(!f)return
 try{
 if(f.size>12000000)throw Error()
 const img=await createImageBitmap(f),canvas=document.createElement('canvas'),ratio=Math.min(1,1800/Math.max(img.width,img.height))
 canvas.width=img.width*ratio;canvas.height=img.height*ratio
 const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close()
 const data=ctx.getImageData(0,0,canvas.width,canvas.height)
 const value=jsQR(data.data,data.width,data.height)?.data.trim()
 if(!value||!/^https?:\/\//i.test(value))throw Error()
 const u=new URL(value);if(u.username||u.password)throw Error()
 content.querySelector('#address').value=value
 status.textContent='已识别地址，请核对后再添加猫源'
 }catch{status.textContent='未识别到有效的猫源网址'}
 qr.value=''
 }
}
window.chrome?.webview?.addEventListener('message',e=>{
 if(typeof e.data!=='string')return
 if(e.data.startsWith('preferences:result:')){
 const note=document.querySelector('#prefResult');if(note)note.textContent=e.data.slice(19)
 }
 if(e.data==='desktop:externalError'){
 const el=document.querySelector('.pWaiting,#status,.notice');if(el){el.hidden=false;el.textContent='无法启动外部播放器，请检查设置'}
 }
})
function quietNote(text){
 const b=document.createElement('div')
 b.className='undoResume';b.textContent=text;b.setAttribute('role','status')
 ;(document.fullscreenElement||document.querySelector('dialog[open]')||document.body).append(b)
 setTimeout(()=>b.remove(),4000)
}

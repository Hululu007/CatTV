db.watch??=[]
db.likes??=[]
function openFilm(film,guide,autoplay=false){
 if(!active()||film.api&&film.api!==active().api){quietNote('请先在配置管理中切换回收藏时使用的片源');return}
 const shell=document.createElement('dialog')
 shell.className='cinema'
 shell.innerHTML='<div class="scene"><div class="sceneNav"><button class="exit">‹　返回</button><b>CatTV</b></div><div class="overview"><div class="copy"><h1></h1><div class="detailMeta"><div class="facts"></div></div></div><div class="story"><p class="summary"></p><div class="filmActions"><button class="start" disabled>正在查找线路…</button><button class="like"></button></div></div></div></div><div class="picker"><div class="pickerHead"><h2>播放来源</h2><span class="notice"></span></div><div class="routes"></div><div class="line"></div><div class="pickerHead"><h2>选集</h2><button class="order" hidden>倒序 ↓</button></div><div class="episodes"></div></div><div class="theater" hidden></div>'
 document.body.append(shell);shell.showModal();shell.append(windowFrame);document.documentElement.classList.add('viewing')
 const $=q=>shell.querySelector(q),name=film.vod_name||'影片详情',site=active()
 const entry={origin:film.origin,tmdb_id:film.tmdb_id,media_type:film.media_type,vod_name:name,vod_year:film.vod_year,vod_pic:film.vod_pic,vod_id:film.vod_id,vod_remarks:film.vod_remarks,api:site.api}
 const same=x=>sameEdition(x,entry,site.api)
 let prior=db.watch.find(same);if(film.relay&&(!prior||film.relay.updated>(prior.updated||0)))prior=film.relay
 let currentRoute,selected,tracks=[],track=0,reversed=false,version=0,media=null,engine=null,chosen=-1,lastSave=0
 const candidates=[],stage=$('.theater'),start=$('.start')
 $('h1').textContent=name
 function clean(s){return String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;|\s+/g,' ').trim()}
 function describe(v){
 detailFacts(shell,v)
 $('.summary').textContent=clean(v.vod_content||v.vod_blurb)

 enrichDetail(shell,v)
 }
 describe(film)
 $('.summary').onclick=()=>$('.expandText')?.click()
 const like=$('.like')
 const heart=()=>like.textContent=db.likes.some(same)?'♥ 已收藏':'♡ 收藏'
 heart();like.onclick=()=>{db.likes=db.likes.some(same)?db.likes.filter(x=>!same(x)):[entry,...db.likes];favoritesChanged();heart();syncHearts()}
 function remember(){
 if(!media||!media.currentTime||chosen<0)return
 const record={...entry,updated:Date.now(),lineName:tracks[track].name,route:currentRoute,episode:tracks[track].eps[chosen][0],duration:media.duration,pos:media.ended?0:media.currentTime}
 db.watch=[record,...db.watch.filter(x=>!same(x))].slice(0,db.limit);save();queueRelay()
 }
 let detachPlayer,watchdog;const attempted=new Set()
 function stop(){
 clearTimeout(watchdog)
 detachPlayer?.();detachPlayer=null
 version++;remember();if(relayTimer)pushRelay();engine?.destroy();engine=null
 if(media){media.onpause=media.onplaying=media.onwaiting=media.ontimeupdate=media.onended=media.onloadedmetadata=media.onerror=null;media.pause();media.removeAttribute('src');media.load();media=null}
 stage.hidden=true;stage.replaceChildren();shell.classList.remove('watching');const recent=db.watch.find(same);if(recent&&(!prior||(recent.updated||0)>=(prior.updated||0)))prior=recent;if(tracks[track])paint()
 }
 const flush=()=>{remember();if(relayTimer)pushRelay()}
 window.addEventListener("cattvflush",flush)
 function leave(){
 if(!stage.hidden){stop();return}
 window.removeEventListener('cattvflush',flush);stop();document.body.append(windowFrame);shell.close();shell.remove();document.documentElement.classList.remove('viewing')
 if(page===2||page===3)render()
 else if(!closeLibrary)continueRow()
 syncHearts()
 }
 shell.oncancel=e=>{e.preventDefault();leave()};$('.exit').onclick=leave
 function btn(text,action,on=false){
 const b=document.createElement('button');b.textContent=text;b.onclick=action;b.classList.toggle('selected',on);return b
 }
 function draw(){
 $('.routes').replaceChildren(...candidates.map((c,i)=>btn(c.origin?.name||site.name,()=>select(i),i===selected)))
 }
 function paint(){
 const t=tracks[track]
 $('.line').replaceChildren(...(tracks.length>1?tracks.map((x,i)=>btn(x.name,()=>{track=i;paint()},i===track)):[]))
 const resume=episodeIndex(t.eps,prior?.episode)
 const buttons=t.eps.map(([label],i)=>btn(label,()=>playEpisode(i),i===resume))
 $('.episodes').replaceChildren(...(reversed?buttons.reverse():buttons))
 $('.order').hidden=buttons.length<2

 start.textContent=resume>=0&&prior.pos&&!db.restart?'▶　继续播放 '+prior.episode:'▶　立即播放'
 start.disabled=false;start.onclick=()=>playEpisode(resume>=0&&!db.restart?resume:0)
 }
 $('.order').onclick=()=>{reversed=!reversed;$('.order').textContent=reversed?'正序 ↑':'倒序 ↓';paint()}
 async function select(i){
 const id=++version,c=candidates[i];selected=i;currentRoute=c.origin?.api;draw()
 start.disabled=true;start.textContent='加载中…';$('.line').replaceChildren();$('.episodes').textContent='正在获取剧集…';$('.order').hidden=true
 try{
 const r=await callSite('detail',String(c.vod_id),'',currentRoute)
 if(id!==version||!shell.isConnected)return
 const v=r.list?.[0]||r
 const year=releaseYear(entry.vod_year),detailYear=releaseYear(v.vod_year)
 if(prior?.pos&&year&&detailYear&&year!==detailYear){autoplay=false;throw Error('年份与观看记录不符，请切换来源')}
 entry.vod_year=v.vod_year||entry.vod_year;describe({...film,...v})
 const summary=$('.summary')
 let expand=$('.expandText')
 if(!expand){expand=btn('展开简介',()=>{summary.classList.toggle('full');expand.textContent=summary.classList.contains('full')?'收起简介':'展开简介'});expand.className='expandText';summary.after(expand)}
 summary.classList.remove('full');expand.textContent='展开简介';expand.hidden=summary.scrollHeight<=summary.clientHeight+2
 const flags=String(v.vod_play_from||'默认线路').split('$$$')
 tracks=String(v.vod_play_url||'').split('$$$').map((x,k)=>({name:flags[k]||'线路 '+(k+1),eps:x.split('#').filter(Boolean).map(y=>{const j=y.indexOf('$');return j<0?['播放',y]:[y.slice(0,j),y.slice(j+1)]})})).filter(t=>t.eps.length)
 if(!tracks.length)throw Error('该来源暂无剧集，请切换来源')
 rankLines(tracks,site,currentRoute)
 const remembered=tracks.findIndex(t=>t.name===prior?.lineName&&episodeIndex(t.eps,prior?.episode)>=0)
 track=Math.max(0,remembered>=0?remembered:tracks.findIndex(t=>episodeIndex(t.eps,prior?.episode)>=0))
 paint()
 if(film.relay&&prior===film.relay&&!db.restart&&!detailYear&&!releaseYear(c.vod_year)){autoplay=false;$('.notice').textContent='片源没有提供年份，请确认版本后播放'}
 else if(prior?.pos&&!db.restart&&episodeIndex(tracks[track].eps,prior.episode)<0){
 autoplay=false;$('.notice').textContent='未匹配到上次集数，请手动选集'
 }else if(autoplay){autoplay=false;start.click()}
 }catch(e){if(id===version){start.textContent='暂无可用剧集';$('.episodes').textContent=e.message}}
 }
 async function playEpisode(i,recovery=false){
 if(!recovery)attempted.clear();attempted.add(track)
 stop();const id=++version,t=tracks[track];chosen=i
 const since=performance.now()
 let measured=false
 function recordLine(ok){
 if(measured&&ok)return
 measured=true;lineTiming(site,currentRoute,t.name,ok?performance.now()-since:60000)
 }
 stage.hidden=false;shell.classList.add('watching')
 stage.innerHTML='<div class="playHead"><button>‹　详情</button><strong></strong><button class="nextEp">下一集　›</button><button class="stageMin" aria-label="最小化到任务栏">—</button></div><div class="playBody"><p>正在加载…</p></div>'
 stage.querySelector('.stageMin').onclick=()=>frameCommand('min')
 stage.querySelector('button').onclick=stop;stage.querySelector('strong').textContent=name+'　·　'+t.eps[i][0]
 const next=stage.querySelector('.nextEp');next.disabled=i+1>=t.eps.length;next.onclick=()=>playEpisode(i+1)
 const body=stage.querySelector('.playBody')
 let failed=false,url='',usedNative=false,formatHint=''
 function tryNative(primary){
 if(!url||usedNative||!window.catNativeSettings||db.kernel===1)return false
 usedNative=true
 clearTimeout(watchdog)
 const progress=media?.currentTime||(!db.restart&&episodeIndex(t.eps,prior?.episode)===i?prior.pos:0)
 if(media){
 media.onerror=media.onwaiting=media.onpause=media.onplaying=media.onended=media.ontimeupdate=media.onloadedmetadata=null
 media.pause();media.removeAttribute('src');media.load();media=null
 }
 detachPlayer?.();detachPlayer=null
 if(engine){const old=engine;engine=null;old.destroy()}
 body.textContent='正在打开内置 MPV…'
 const menu=[]
 for(const [k,x] of tracks.entries()){
 const n=episodeIndex(x.eps,t.eps[i][0])
 if(n>=0&&k!==track)menu.push({title:'切换线路 · '+x.name,run:()=>{track=k;paint();playEpisode(n)}})
 }
 if(t.eps.length>1)t.eps.forEach(([label],n)=>menu.push({title:(n===i?'正在播放 · ':'')+label,run:()=>playEpisode(n)}))
 return nativeVideo(url,progress,(reason,pos,duration)=>{
 if(version!==id)return
 if(pos>0||reason==='end'){
 const record={...entry,updated:Date.now(),lineName:t.name,route:currentRoute,episode:t.eps[i][0],duration,pos:reason==='end'?0:pos}
 db.watch=[record,...db.watch.filter(x=>!same(x))].slice(0,db.limit);prior=record;save();queueRelay()
 }
 if(reason.startsWith('pick-')){const row=menu[Number(reason.slice(5))];if(row){row.run();return}}
 if(reason==='time'){if(pos>0)recordLine(true);return}
 if(reason==='error'){if(primary)startWeb();else error('两种内核均无法播放');return}
 if((reason==='next'||reason==='end'&&db.autoNext)&&i+1<t.eps.length)playEpisode(i+1)
 else stop()
 },i+1<t.eps.length,menu.map(x=>x.title))
 }
 function error(message){
 if(id!==version||failed)return
 if(tryNative(false))return
 recordLine(false);failed=true;clearTimeout(watchdog)
 const label=t.eps[i][0]
 const alternate=tracks.findIndex((x,k)=>!attempted.has(k)&&label&&t.eps.filter(e=>e[0]===label).length===1&&x.eps.filter(e=>e[0]===label).length===1)
 if(!db.noFallback&&alternate>=0&&attempted.size<4){
 stop();track=alternate;paint();playEpisode(tracks[alternate].eps.findIndex(e=>e[0]===label),true);return
 }
 const retry=btn('重试',()=>playEpisode(i))
 stop();stage.hidden=false;shell.classList.add('watching');stage.append(body)
 body.classList.add('failBox');body.replaceChildren(document.createElement('p'),retry,btn('返回切换来源',stop));body.firstChild.textContent=message
 if(url&&db.mpv)body.append(btn('用 MPV 打开',()=>externalPlay(url,prior?.pos||0)))
 return

 }
 try{
 const res=await callSite('play',t.eps[i][1],t.name,currentRoute)
 if(version!==id)return
 if(Number(res.parse)>0||!/^https?:\/\//i.test(res.url))throw Error('该来源需要额外解析，请换一个来源。')
 url=res.url;formatHint=res.format;if(db.kernel===2&&tryNative(true))return
 startWeb()
 }catch(e){error(e.message)}
 function startWeb(){
 const res={url,format:formatHint}
 const v=document.createElement('video');media=v;lastSave=0;body.replaceChildren(v);v.autoplay=true
 detachPlayer=mountPlayer(stage,v,name,stop,t.eps,i,playEpisode,candidates[selected]?.origin?.name||site.name,url,tracks.map((x,k)=>({name:x.name,current:k===track,index:episodeIndex(x.eps,t.eps[i][0]),switchTo(n){stop();track=k;paint();playEpisode(n)}})))
 const guard=()=>{clearTimeout(watchdog);watchdog=setTimeout(()=>{if(id===version&&v.readyState<3)error('缓冲超时')},18000)}
 guard();v.onwaiting=guard;v.onplaying=()=>{clearTimeout(watchdog);recordLine(true)};v.onpause=()=>{if(v.currentTime)clearTimeout(watchdog)}
 v.onloadedmetadata=()=>{v.playbackRate=db.rate;const prev=prior;if(!db.restart&&episodeIndex(t.eps,prev?.episode)===i&&prev.pos<v.duration-3)v.currentTime=prev.pos}
 v.ontimeupdate=()=>{if(Date.now()-lastSave>4000){lastSave=Date.now();remember()}}
 v.onended=()=>{remember();if(db.autoNext&&i+1<t.eps.length)playEpisode(i+1)};v.onerror=()=>error('此线路暂时无法播放')
 if((/m3u8|mpegurl/i.test(res.format||'')||/\.m3u8/i.test(res.url))&&Hls.isSupported()){
 let repaired=false;engine=new Hls({maxBufferLength:40});engine.on(Hls.Events.MANIFEST_PARSED,()=>v.play().catch(()=>{}));engine.on(Hls.Events.ERROR,(_,e)=>{if(id!==version||media!==v)return;if(e.fatal&&!repaired&&e.type===Hls.ErrorTypes.MEDIA_ERROR){repaired=true;engine.recoverMediaError();return}if(e.fatal)error('视频加载失败，请换一个来源。')});engine.loadSource(res.url);engine.attachMedia(v)
 }else v.src=url
 }
 }
 async function discover(){
 const note=$('.notice')
 if(film.origin||!guide||site.kind!=='cat'||!site.routes.some(x=>x.api.startsWith('/spider/douban/'))){candidates.push(film);await select(0);return}
 const preferred=prior?.route||'/spider/wencai/3'
 const sources=site.routes.filter(x=>x.name.includes('秒播')).sort((a,b)=>Number(b.api===preferred)-Number(a.api===preferred)).slice(0,5)
 if(!sources.length)sources.push(...site.routes.filter(x=>!x.api.startsWith('/spider/douban/')).slice(0,5))
 const extra=site.routes.find(x=>x.api==='/spider/wogg/3');if(extra)sources.push(extra)
 const remembered=site.routes.find(x=>x.api===preferred);if(remembered&&!sources.includes(remembered))sources.unshift(remembered)
 note.textContent='正在搜索…'
 let done=0
 await Promise.all(sources.map(async origin=>{
 try{
 const r=await callSite('search',name,'',origin.api)
 const year=releaseYear(entry.vod_year)
 const versions=(r.list||[]).filter(v=>!year||!releaseYear(v.vod_year)||year===releaseYear(v.vod_year))
 const match=versions.find(v=>v.vod_name===name&&releaseYear(v.vod_year)===year)||versions.find(v=>v.vod_name===name)||(!prior?.pos&&versions.find(v=>v.vod_name?.includes(name)))
 if(match&&shell.isConnected){candidates.push({...match,origin});draw()}
 }catch{}
 done++
 if(!shell.isConnected)return
 note.textContent=done===sources.length?candidates.length+' 个来源':'正在搜索 '+done+' / '+sources.length
 if(selected===undefined&&candidates.length&&(matchReady()||done===sources.length))select(Math.max(0,candidates.findIndex(c=>c.origin.api===preferred)))
 }))
 function matchReady(){return candidates.some(c=>c.origin.api===preferred)}
 if(!candidates.length&&shell.isConnected){start.textContent='暂无可用来源';$('.episodes').textContent='暂未找到匹配片源。';$('.routes').append(btn('重新搜索',()=>{$('.routes').replaceChildren();discover()}))}
 }
 relatedTitles(shell,film)
 discover()
}




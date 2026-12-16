function mountPlayer(root,v,title,exit,eps=[],selected=0,choose,source='',mediaUrl='',routes=[]){
 const scope=new AbortController(),signal=scope.signal
 const on=(obj,event,fn)=>obj.addEventListener(event,fn,{signal})
 const icons={min:'M5 12h14',back:'M15 5l-7 7 7 7',play:'M6 4l13 8-13 8z',pause:'M7 5v14M17 5v14',next:'M5 5l11 7-11 7zM19 5v14',volume:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6M22 9l-6 6',full:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',small:'M9 4v5H4M15 4v5h5M15 20v-5h5M9 20v-5H4',list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',close:'M6 6l12 12M18 6L6 18'}
 const icon=k=>'<svg viewBox="0 0 24 24" width="23" height="23" fill="'+(['play','next'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(k==='pause'?4:2)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
 const button=(id,k,label)=>'<button type="button" class="'+id+'" title="'+label+'" aria-label="'+label+'">'+icon(k)+'</button>'
 const ui=document.createElement('div');ui.className='playerUI'
 ui.innerHTML='<div class="pTop">'+button('pBack','back','返回')+'<div class="pInfo"><strong></strong><span></span></div><b>CatTV</b>'+button('pMin','min','最小化到任务栏')+'</div><div class="pBottom"><input class="pSeek" type="range" min="0" max="100" step="0.1" value="0" aria-label="播放进度"><div class="pTools">'+button('pToggle','play','播放')+button('pNext','next','下一集')+'<time></time><div class="pSpace"></div>'+button('pVolume','volume','静音')+'<input class="pGain" type="range" step=".01" min="0" max="1" value="1" aria-label="音量"><select class="pRate" aria-label="播放速度">'+[.5,.75,1,1.25,1.5,1.75,2].map(n=>'<option value="'+n+'">'+n+'×</option>').join('')+'</select><button class="pPick">'+icon('list')+'选集</button>'+button('pFull','full','全屏')+'</div></div><div class="pDrawer" hidden><div><strong>选集</strong>'+button('pClose','close','关闭选集')+'</div><section></section></div><div class="pWaiting">缓冲中…</div>'
 root.classList.add('immersive');root.append(ui);v.controls=false;v.playsInline=true
 const $=q=>ui.querySelector(q),seek=$('.pSeek'),drawer=$('.pDrawer'),gain=$('.pGain'),rate=$('.pRate')
 const tool=(text,label,fn)=>{
 const b=document.createElement('button');b.textContent=text;b.title=label;b.setAttribute('aria-label',label);b.onclick=fn
 $('.pTools').insertBefore(b,$('.pFull'));return b
 }
 if(document.pictureInPictureEnabled)tool('画中画','画中画',async()=>{try{if(document.pictureInPictureElement)await document.exitPictureInPicture();else await v.requestPictureInPicture()}catch{quietNote('当前视频暂不支持画中画')}})
 if(db.mpv&&mediaUrl)tool('MPV','用 MPV 打开',()=>{v.pause();externalPlay(mediaUrl,v.currentTime)})
 const sub=document.createElement('input');sub.type='file';sub.accept='.srt,.vtt';sub.hidden=true;ui.append(sub)
 let captionUrl
 tool('字幕','载入 SRT 或 VTT 字幕',()=>sub.click())
 sub.onchange=async()=>{
 const file=sub.files[0];if(!file)return
 if(file.size>5*1024*1024)return quietNote('字幕文件超过 5 MB')
 const text=await file.text();if(signal.aborted)return
 const data=/^WEBVTT/.test(text)?text:'WEBVTT\n\n'+text.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g,'$1.$2')
 v.querySelector('track[data-user]')?.remove();if(captionUrl)URL.revokeObjectURL(captionUrl)
 const tr=document.createElement('track');tr.kind='subtitles';tr.dataset.user='1';tr.label=file.name;tr.default=true
 tr.src=captionUrl=URL.createObjectURL(new Blob([data],{type:'text/vtt'}));v.append(tr);tr.track.mode='showing'
 }
 on(root,'wheel',e=>{if(drawer.hidden&&!e.target.closest('select,input')){e.preventDefault();v.muted=false;v.volume=Math.max(0,Math.min(1,v.volume-Math.sign(e.deltaY)*.05));show()}})
 v.volume=db.volume??1
 on(v,'volumechange',()=>{db.volume=v.volume;save()})
 $('.pInfo strong').textContent=title
 $('.pInfo span').textContent=[eps[selected]?.[0],source].filter(Boolean).join('  ·  ')
 $('.pPick').hidden=false;$('.pPick').lastChild.textContent='菜单';$('.pNext').hidden=eps.length<2;$('.pNext').disabled=selected>=eps.length-1
 let timer,clickTimer
 const show=()=>{clearTimeout(timer);ui.classList.remove('idle');root.classList.remove('cursorOff');if(!v.paused&&drawer.hidden)timer=setTimeout(()=>{if(ui.matches(':focus-within')&&document.activeElement.matches('select'))return;ui.classList.add('idle');root.classList.add('cursorOff')},2700)}
 function closeDrawer(){drawer.hidden=true;show()}
 function dispose(){if(window.catNativeSettings)sendDesktop("play:reset");if(captionUrl)URL.revokeObjectURL(captionUrl);scope.abort();clearTimeout(timer);clearTimeout(clickTimer);ui.remove();root.classList.remove('cursorOff','immersive')}
 function leave(){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});exit()}
 function toggle(){if(v.paused)v.play().catch(()=>{});else v.pause();show()}
 on($('.pMin'),'click',()=>frameCommand('min'))
 function full(){(document.fullscreenElement?document.exitFullscreen():root.requestFullscreen()).catch(()=>{});show()}
 function state(){
 const paused=v.paused,muted=v.muted||v.volume===0,fs=!!document.fullscreenElement
 for(const [q,k,label] of [['.pToggle',paused?'play':'pause',paused?'播放':'暂停'],['.pVolume',muted?'mute':'volume',muted?'取消静音':'静音'],['.pFull',fs?'small':'full',fs?'退出全屏':'全屏']]){
 const b=$(q);b.innerHTML=icon(k);b.title=label;b.setAttribute('aria-label',label)
 }
 gain.value=muted?0:v.volume;gain.style.setProperty('--fill',gain.value*100+'%');rate.value=v.playbackRate;show()
 }
 const clock=n=>{n=Number.isFinite(n)?Math.floor(n):0;return (n>=3600?Math.floor(n/3600)+':':'')+String(Math.floor(n/60)%60).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
 function progress(){
 const d=v.duration,t=v.currentTime
 seek.disabled=!Number.isFinite(d)||!d;seek.max=seek.disabled?1:d;seek.value=t;seek.style.setProperty('--fill',(seek.disabled?0:t/d*100)+'%')
 $('time').textContent=clock(t)+'  /  '+(d===Infinity?'直播':clock(d))
 }
 $('.pToggle').onclick=toggle;$('.pBack').onclick=leave;$('.pNext').onclick=()=>choose(selected+1)
 $('.pVolume').onclick=()=>{if(v.volume===0){v.volume=.5;v.muted=false}else v.muted=!v.muted}
 $('.pFull').onclick=full;$('.pClose').onclick=closeDrawer
 seek.oninput=()=>{v.currentTime=Number(seek.value);show()}
 gain.oninput=()=>{v.muted=false;v.volume=Number(gain.value)}
 rate.onchange=()=>{v.playbackRate=Number(rate.value);rate.blur();show()}
 $('.pPick').onclick=()=>{drawer.hidden=!drawer.hidden;show();drawer.querySelector('.now')?.scrollIntoView({block:'nearest'})}
 eps.forEach(([label],i)=>{const b=document.createElement('button');b.textContent=label;b.classList.toggle('now',i===selected);b.onclick=()=>{closeDrawer();if(i!==selected)choose(i)};$('.pDrawer section').append(b)})
 on(v,'click',()=>{if(!drawer.hidden){closeDrawer();return}clearTimeout(clickTimer);clickTimer=setTimeout(toggle,225)})
 on(v,'dblclick',()=>{clearTimeout(clickTimer);full()})
 on(root,'pointermove',show);on(root,'pointerdown',show)
 for(const event of ['play','pause','volumechange','ratechange'])on(v,event,state)
 for(const event of ['timeupdate','durationchange','loadedmetadata'])on(v,event,progress)
 for(const event of ['playing','canplay','pause','error'])on(v,event,()=>$('.pWaiting').hidden=true)
 on(v,'waiting',()=>$('.pWaiting').hidden=false)
 on(document,'fullscreenchange',state)
 on(document,'keydown',e=>{
 if(e.target.matches('select')||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='Escape'&&!drawer.hidden){e.preventDefault();e.stopImmediatePropagation();closeDrawer();return}
 if(e.code==='Space')toggle()
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){if(!seek.disabled)v.currentTime=Math.max(0,Math.min(v.duration,v.currentTime+(e.key==='ArrowRight'?10:-10)))}
 else if(e.key==='ArrowUp'||e.key==='ArrowDown'){v.muted=false;v.volume=Math.min(1,Math.max(0,v.volume+(e.key==='ArrowUp'?.05:-.05)))}
 else if(e.code==='KeyF')full()
 else if(e.code==='KeyM')v.muted=!v.muted
 else return
 e.preventDefault();show()
 })
 extraPlayer({v,root,ui,on,signal,mediaUrl,seek,clock,drawer,routes,sub,show})
 state();progress();return dispose
}

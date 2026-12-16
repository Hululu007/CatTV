const glyphs={
 home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
 search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM16 16l5 5',
 heart:'M12 21 4 13C-2 6 7 0 12 7 17 0 26 6 20 13Z',
 history:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2',
 folder:'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',
 settings:'M4 7h7m5 0h4M4 17h3m5 0h8M15 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM12 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
 play:'M6 4 20 12 6 20Z',refresh:'M20 9a8.5 8.5 0 1 0 0 6M20 3v6h-6',arrow:'M9 5l7 7-7 7'
}
function symbol(id){return '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="'+(id==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.75"><path d="'+glyphs[id]+'"/></svg>'}
function photo(img,url,hd=false){
 const fallback=/^https?:\/\//i.test(url)?url:'cat.png'
 const high=hd?fallback.replace('s_ratio_poster','l_ratio_poster'):fallback
 img.alt='';img.draggable=false
 img.onerror=()=>{img.onerror=()=>{img.onerror=null;img.src='cat.png'};img.src=high!==fallback?fallback:'cat.png'}
 img.src=high
}
function liked(v){return db.likes.some(x=>sameEdition(x,v,active()?.api))}
function syncHearts(){
 document.querySelectorAll('[data-like]').forEach(b=>{
 const yes=liked(homeData[Number(b.dataset.like)])
 b.classList.toggle('loved',yes);b.title=yes?'取消收藏':'收藏';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',yes)
 })
}
function quickActions(i){
 const v=homeData[i],bar=document.createElement('div')
 bar.className='quickActions'
 const like=document.createElement('button')
 like.dataset.like=i;like.innerHTML=symbol('heart');like.title=liked(v)?'取消收藏':'收藏';like.setAttribute('aria-label',like.title);like.classList.toggle('loved',liked(v))
 like.onclick=()=>{
 const api=active().api
 db.likes=liked(v)?db.likes.filter(x=>!sameEdition(x,v,api)):[{vod_year:v.vod_year,tmdb_id:v.tmdb_id,media_type:v.media_type,vod_id:v.vod_id,vod_name:v.vod_name,vod_pic:v.vod_pic,vod_remarks:v.vod_remarks,api},...db.likes]
 favoritesChanged();syncHearts()
 }
 bar.append(like);return bar
}
function featuredCard(i){
 const v=homeData[i],card=document.createElement('article')
 card.className='hero highlight'
 const art=document.createElement('button')
 art.className='heroArt';art.setAttribute('aria-label','查看详情 '+v.vod_name);art.onclick=()=>homeSearch(i)
 const bg=new Image(),pic=new Image();bg.className='glow';pic.className='keyArt'
 bg.loading=pic.loading=i===0?'eager':'lazy'
 photo(bg,v.vod_pic);photo(pic,v.vod_pic,true);art.append(bg,pic)
 const copy=document.createElement('div');copy.className='featureCopy'
 const kicker=document.createElement('div');kicker.className='kicker';kicker.textContent=(page===9?'放映厅精选':'今日推荐')+(remark(v)?'   ·   '+remark(v):'')
 const title=document.createElement('h1');title.textContent=v.vod_name
 const controls=quickActions(i)
 const info=document.createElement('button');info.textContent='查看详情';info.onclick=()=>homeSearch(i)
 controls.insertBefore(info,controls.lastChild);copy.append(kicker,title,controls);card.append(art,copy);badges(copy,v)
 return card
}
function timeLabel(s){
 const n=Math.max(0,Math.floor(Number(s)||0)),pad=x=>String(x).padStart(2,'0')
 return (n>=3600?Math.floor(n/3600)+':'+pad(Math.floor(n/60)%60):Math.floor(n/60))+':'+pad(n%60)
}
function historyInfo(item){
 const file=typeof item==='string',pos=Number(file?db.pos[item]:item.pos)||0
 const duration=Number(file?db.lengths?.[item]:item.duration)||0
 const done=duration>0&&(pos>=duration-2||pos===0)
 const name=file?title(item):item.vod_name
 const raw=file?'本地视频':String(item.episode||'').trim()
 const episode=/^\d+$/.test(raw)?'第 '+raw+' 集':/^(蓝光|高清|播放|正片|默认|超清|HD|4K)$/i.test(raw)?'':raw
 const status=done?'已看完':pos&&duration>pos?'剩余 '+timeLabel(duration-pos):pos?'已看 '+timeLabel(pos):'尚未播放'
 return {file,name,pos,duration,done,caption:[episode,status].filter(Boolean).join('  ·  ')}
}
function continueRow(){
 const anchor=document.querySelector('#dots')
 if(!anchor)return
 const old=document.querySelector('#resumeShelf'),offset=old?.querySelector('.row')?.scrollLeft||0
 const rows=resumeRows()
 const local=db.history.filter(id=>db.pos[id]>0&&db.files.includes(id)).slice(0,5)
 if(!rows.length&&!local.length){old?.remove();return}
 const box=document.createElement('section');box.id='resumeShelf'
 box.innerHTML='<h2>继续观看<button onclick="go(3)">全部 ›</button></h2><div class="row resumeRow"></div>'
 const rail=box.lastChild
 for(const item of [...rows,...local].sort(byLastWatch)){
 const {file,name,pos,duration,caption}=historyInfo(item)
 if(hiddenResume(item))continue
 const card=document.createElement('button');card.className='resumeTile'
 card.oncontextmenu=e=>{e.preventDefault();hideResume(item,card)}
 const img=new Image();resumePicture(img,item)
 const info=document.createElement('div'),label=document.createElement('strong'),sub=document.createElement('span')
 label.textContent=name;sub.textContent=caption
 if(item.relay){const source=document.createElement('small');source.className='handoff';source.textContent=item.relay.imported?'已导入':'其他设备';card.append(source);card.title=item.needsSearch?'选择片源继续观看':'继续观看 '+name}
 info.append(label,sub)
 if(duration>0){const progress=document.createElement('progress');progress.max=duration;progress.value=pos;info.append(progress)}
 card.append(img,info)
 card.onclick=()=>file?play(item):item.needsSearch?relaySearch(item.relay):openFilm(item,true,true);rail.append(card)
 }
 if(!rail.childElementCount){old?.remove();return}
 dragShelf(rail);if(old)old.replaceWith(box);else anchor.after(box);rail.scrollLeft=offset
}
function relatedTitles(shell,film){
 const candidates=homeData.filter((x,i,a)=>x.vod_name!==film.vod_name&&x.vod_pic&&a.findIndex(y=>y.vod_name===x.vod_name)===i)
 if(!candidates.length)return
 const strip=document.createElement('section');strip.className='related'
 strip.innerHTML='<h2>更多热门影片</h2><div class="row"></div>'
 const rail=strip.lastChild
 for(const v of candidates.slice(0,12)){
 const b=document.createElement('button'),img=new Image()
 photo(img,v.vod_pic);img.loading='lazy';b.append(img);b.append(v.vod_name)
 b.onclick=()=>{shell.querySelector('.exit').click();openFilm(v,true)}
 rail.append(b)
 }
 dragShelf(rail);shell.querySelector('.picker').append(strip)
}

function showHistory(m){
 const records=[...db.watch,...db.history.filter(x=>typeof x==='string'&&db.files.includes(x))].sort(byLastWatch)
 m.className='watchHistory'
 m.innerHTML='<div class="historyHeading"><h1>观看历史</h1><span></span></div><div class="historyGrid"></div>'
 m.querySelector('.historyHeading span').textContent=records.length+' 部'
 const grid=m.querySelector('.historyGrid');renderRelay(m);grid.insertAdjacentHTML('beforebegin',importedList('history'))
 if(!records.length&&!db.imported?.history?.length&&!relayRows.length){
  grid.innerHTML='<div class="noHistory">'+symbol('history')+'<h2>还没有观看记录</h2><button onclick="go(0)">去首页看看</button></div>'
  return
 }
 const cover=db.watch.find(x=>x.vod_pic)
 if(cover){const bg=new Image();photo(bg,cover.vod_pic);bg.className='ambient';m.prepend(bg)}
 for(const item of records){
  const {file,name,pos,duration,done,caption}=historyInfo(item)
  const row=document.createElement('article')
  row.innerHTML='<button class="historyCover"><img alt=""><span></span></button><div class="historyCaption"><div><strong></strong><small></small></div><button class="historyMore"></button></div>'
  const button=row.firstChild,more=row.querySelector('.historyMore')
  const img=row.querySelector('img')
  img.loading='lazy';resumePicture(img,item)
  row.querySelector('strong').textContent=name
  row.querySelector('small').textContent=caption
  row.querySelector('span').textContent=duration>0?timeLabel(duration):''
  button.title=(done?'重新播放 ':pos?'继续观看 ':'播放 ')+name
  button.setAttribute('aria-label',button.title+' '+caption)
  if(duration>0){
   const bar=document.createElement('progress')
   bar.max=duration;bar.value=done?duration:pos;button.append(bar)
  }
  button.onclick=()=>file?play(item):openFilm(item,true,true)
  if(file){
   more.textContent=db.fav.includes(item)?'取消收藏':'收藏'
   more.onclick=()=>mark(item)
  }else{
   more.textContent='详情';more.onclick=()=>openFilm(item,true)
  }
  grid.append(row)
 }
}

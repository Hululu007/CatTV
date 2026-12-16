let closeLibrary=null
let homeData=[],carousel=0
const delay=ms=>new Promise(r=>setTimeout(r,ms))
function homeSearch(i){openFilm(homeData[i],!!active()?.routes?.some(x=>x.api.startsWith('/spider/douban/')))}
function poster(i,hero=false,wide=false){
 const v=homeData[i],btn=document.createElement('button')
 btn.title=[v.vod_name,v.vod_year,v.vod_remarks].filter(Boolean).join(' · ')
 btn.className='art film'+(hero?' hero':'')
 btn.onclick=()=>homeSearch(i)
 const img=document.createElement('img')
 img.src=/^https?:\/\//i.test(v.vod_pic)?v.vod_pic:'cat.png'
 img.onerror=()=>{img.onerror=null;img.src='cat.png'}
 img.loading=hero?'eager':'lazy';img.alt='';btn.append(img)
 const title=document.createElement('span')
 title.textContent=v.vod_name;title.className='filmTitle'
 btn.append(title)
 if(hero){
 const glow=img.cloneNode();glow.className='glow';btn.prepend(glow)
 const sub=document.createElement('span');sub.className='featureInfo';sub.textContent=(v.vod_remarks||'今日推荐').replace('评分：','★ ')
 const action=document.createElement('span');action.className='featureAction';action.textContent='查看详情  ›'
 btn.append(sub,action);return btn
 }
 const card=document.createElement('div');card.className='card';card.append(btn,quickActions(i))
 let hoverTimer
 card.onmouseenter=()=>{hoverTimer=setTimeout(()=>{
 if(!card.isConnected||!card.matches(':hover'))return
 const hint=document.createElement('span')
 hint.className='hoverFact';hint.textContent=[v.vod_year,v.type_name||v.vod_area,v.vod_remarks].filter(Boolean).join(' · ')
 if(hint.textContent)card.append(hint)
 },550)}
 card.onmouseleave=()=>{clearTimeout(hoverTimer);card.querySelector('.hoverFact')?.remove()}
 const f=document.createElement('footer');f.textContent=v.vod_name
 const score=document.createElement('i');score.textContent=remark(v);f.append(score);card.append(f);if(prefs().cardScores)badges(card,v)
 return card
}
const shelfCache=new Map()
async function showHome(m){
 const site=active()

 if(!site||site.builtin){
 m.innerHTML='<section class="welcome"><img src="cat.png"><h1>CatTV</h1><p>'+(site?'原订阅地址已保留，请在设置中点击更新，确认后再运行。':'添加自己的猫源、JS 或 Python 接口')+'</p><button class=on onclick="go(5)">管理片源</button></section>'
 return
 }
 m.innerHTML='<div class=homebar><b>'+safe(site.name)+'</b><button onclick="go(1)" class="searchEntry">'+symbol('search')+'搜索影片</button><button onclick="go(8)">全部站点 〉</button><button aria-label="刷新" onclick="go(0)">'+symbol('refresh')+'</button></div><p id=loading>正在加载…</p>'
 try{
 await startCat(site);if(!m.isConnected)return
 const route=site.routes?.find(x=>x.api.startsWith('/spider/douban/'))?.api
 const get=async(op,arg)=>{
 const key=JSON.stringify([site.api,route,op,arg])
 const hit=shelfCache.get(key)
 if(route&&hit&&Date.now()-hit.time<600000)return hit.result
 const result=callSite(op,arg,'',route).then(r=>(r.list||[]).filter(x=>x.vod_name).map(x=>route?{...x,guideDouban:true}:x))
 if(route)shelfCache.set(key,{result,time:Date.now()})
 try{return await result}catch(e){shelfCache.delete(key);throw e}
 }
 const sets=await Promise.allSettled(route?[get('home',''),get('category','tv_hot'),get('category','hot_gaia')]:[get('home','')])
 if(!m.isConnected)return
 const [hot,tv,film]=sets.map(x=>x.value||[])
 homeData=[];const add=xs=>(xs||[]).map(x=>homeData.push(x)-1)
 add(m.classList.contains('theatre')&&film?.length?film:hot.length?[...hot.slice(0,10).sort((a,b)=>Number(!!b.vod_remarks)-Number(!!a.vod_remarks)),...hot.slice(10)]:tv?.length?tv:film)
 if(!homeData.length)throw Error(sets.find(x=>x.reason)?.reason?.message||'暂无推荐，请切换站点')
 m.querySelector('#loading').remove()
 if(homeData.length>=2){m.insertAdjacentHTML('beforeend','<div class=top id=features></div><div class=dots id=dots></div>');banner(0);continueRow()}
 function shelf(name,ids,wide,category){
 if(!ids.length)return
 const h=document.createElement('h2');h.textContent=name
 
 const controls=document.createElement('span');controls.className='shelfControls'
 const more=document.createElement('button');more.textContent='全部'
 h.append(controls)
 const r=document.createElement('div');r.className='row'+(wide?' wide':'')
 
 const arrows=[-1,1].map(dir=>{
 const b=document.createElement('button')
 b.textContent=dir<0?'‹':'›'
 b.setAttribute('aria-label',name+(dir<0?'上一屏':'下一屏'))
 b.onclick=()=>r.scrollBy({left:dir*Math.max(100,r.clientWidth-35),behavior:'smooth'})
 controls.append(b);return b
 })
 controls.append(more)
 function sync(){
 const open=r.classList.contains('grid'),end=r.scrollWidth-r.clientWidth
 arrows.forEach(a=>a.hidden=open||end<2)
 arrows[0].disabled=r.scrollLeft<2;arrows[1].disabled=r.scrollLeft>=end-2
 more.hidden=!category&&!open&&end<2
 }

 const footer=document.createElement('div');footer.className='catalogFooter';footer.hidden=true
 const status=document.createElement('span'),next=document.createElement('button')
 footer.append(status,next)
 const keyOf=v=>String(v.vod_id||v.vod_name)
 const seen=new Set(ids.map(i=>keyOf(homeData[i])))
 const grid=document.createElement("div");grid.className="row grid"+(wide?" wide":"")
 const count=document.createElement("span")
 let pageNo=1,loading=false,ended=!category,failed=false
 function update(){
 count.textContent=ended?'共 '+ids.length+' 部':'已加载 '+ids.length+' 部'
 status.textContent='已显示 '+ids.length+' 部'+(ended?' · 已全部加载':'')
 next.disabled=loading
 next.textContent=loading?'正在加载…':failed?'重试':'加载更多'
 next.hidden=ended
 }
 async function loadMore(){
 if(loading||ended||footer.hidden||!m.isConnected)return
 loading=true;failed=false;update()
 try{
 const result=await callSite('category',category,'',route,pageNo+1)
 if(!m.isConnected)return
 if(!Array.isArray(result.list))throw Error('无片单')
 const fresh=result.list.filter(v=>{
 if(!v.vod_name||seen.has(keyOf(v)))return false
 seen.add(keyOf(v));return true
 })
 pageNo++
 for(const id of add(fresh.map(x=>route?{...x,guideDouban:true}:x))){ids.push(id);if(!footer.hidden)grid.append(poster(id,false,wide))}
 ended=!fresh.length||(Number(result.pagecount)>0&&pageNo>=Number(result.pagecount))
 }catch{failed=true}
 finally{loading=false;update();if(!failed&&!ended&&!footer.hidden&&m.isConnected){observer.unobserve(footer);observer.observe(footer)}if(failed)status.textContent='已显示 '+ids.length+' 部 · 下一页加载失败'}
 }
 const observer=new IntersectionObserver(entries=>{
 if(entries.some(e=>e.isIntersecting)&&!failed)loadMore()
 },{rootMargin:'0px 0px 280px 0px'})
 next.onclick=loadMore

 more.onclick=()=>{
 const y=window.scrollY,x=r.scrollLeft
 const library=document.createElement('main')
 library.className='library'
 const bar=document.createElement('header'),title=document.createElement('h1'),back=document.createElement('button')
 title.textContent=name;back.textContent='‹ 返回首页'
 bar.append(back,title,count)
 grid.replaceChildren(...ids.map(id=>poster(id,false,wide)))
 footer.hidden=false
 library.append(bar,grid,footer)
 m.hidden=true;app.append(library);scrollTo(0,0)
 closeLibrary=()=>{
 observer.disconnect();footer.hidden=true;library.remove()
 m.hidden=false;r.scrollLeft=x;scrollTo(0,y);more.focus({preventScroll:true})
 closeLibrary=null
 }
 back.onclick=closeLibrary
 back.focus({preventScroll:true})
 update();observer.observe(footer)
 if(pageNo===1)loadMore()
 }
  dragShelf(r,(from,to)=>{
 const step=r.children[1]?.offsetLeft-r.children[0]?.offsetLeft
 if(step>0)r.scrollTo({left:Math.round(to/step)*step,behavior:'smooth'})
 });r.addEventListener('scroll',sync,{passive:true})
 new ResizeObserver(sync).observe(r)
 
 for(const id of ids)r.append(poster(id,false,wide))
 const section=document.createElement('section');section.append(h,r);m.append(section)
 }
 const tvShelf=()=>shelf(tv?.length?'今日剧集精选':'热门推荐',tv?.length?add(tv):hot.map((_,i)=>i),true,tv?.length?'tv_hot':null)
 const filmShelf=()=>shelf('热门电影',add(film),false,'hot_gaia')
 if(m.classList.contains('theatre')&&film?.length){filmShelf();tvShelf()}else{tvShelf();filmShelf()}

 if(route){
 const extras=[['show_hot','热播综艺',true],['rank_list_movie','电影榜单',false],['rank_list_tv','电视剧榜单',true],['movie','更多电影',false],['tv','更多剧集',true]]
 const groups=await Promise.allSettled(extras.map(([id])=>get('category',id)))
 if(!m.isConnected)return
 groups.forEach((result,i)=>{if(result.status==='fulfilled')shelf(extras[i][1],add(result.value),extras[i][2],extras[i][0])})
 }
 }catch(e){if(m.isConnected&&m.querySelector('#loading'))m.querySelector('#loading').textContent=e.message}
}

bootMedia()


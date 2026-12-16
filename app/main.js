const app=document.querySelector('#app'),db=JSON.parse(localStorage.cat||'{"files":[],"fav":[],"history":[],"pos":{},"limit":50,"rate":1,"start":0}'),save=()=>localStorage.cat=JSON.stringify(db)
for(const id of ['frame:normal','frame:max']){
 if(db.files.includes(id)||db.history.includes(id)||db.fav.includes(id)){
 for(const k of ['files','history','fav'])db[k]=db[k].filter(x=>x!==id)
 delete db.pos[id];save()
 }
}
const pages=['首页','搜索','收藏','历史','资源','设置'],icons=['home','search','heart','history','folder','settings'].map(symbol),escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let page=db.start,slide=0,query='',current=null
const title=id=>decodeURIComponent(id.split('/').pop()),label=id=>escapeText(title(id)),key=id=>'db.files['+db.files.indexOf(id)+']'
function mark(id){db.fav=db.fav.includes(id)?db.fav.filter(x=>x!==id):[id,...db.fav];save();render()}
function list(ids){return ids.filter(id=>typeof id==='string').map(id=>'<div class=item>▶<strong>'+label(id)+'<small>本地视频'+(db.pos[id]?' · 已看 '+Math.floor(db.pos[id]/60)+' 分 '+Math.floor(db.pos[id]%60)+' 秒':'')+'</small></strong><button onclick="mark('+key(id)+')">'+(db.fav.includes(id)?'取消收藏':'♡ 收藏')+'</button><button onclick="play('+key(id)+')">'+(db.pos[id]?'继续播放':'播放')+'</button>'+(page===4?'<button onclick="removeFile('+key(id)+')">移出片库</button>':'')+'</div>').join('')||'<p>暂无记录</p>'}
function pick(){window.chrome.webview.postMessage('pick')}
window.chrome?.webview?.addEventListener('message',e=>{const files=String(e.data).split('\n').filter(x=>/^file:\/\//i.test(x));if(!files.length)return;db.files=[...new Set([...files,...db.files])];save();go(4)})
function removeFile(id){for(const k of ['files','history','fav'])db[k]=db[k].filter(x=>x!==id);delete db.pos[id];save();render()}
function go(p){sequence++;if(closeLibrary){closeLibrary();if(p===0)return}page=p;render();scrollTo(0,0)}
function results(){const q=query.trim().toLowerCase(),matches=db.files.filter(id=>title(id).toLowerCase().includes(q));document.querySelector('#hits').innerHTML='<h2>本地视频 · '+matches.length+'</h2>'+(matches.length?list(matches):'<p>未找到匹配的本地视频</p><button onclick="pick()">添加视频</button>')}
function setting(name,k,values){return '<div class=item><strong>'+name+'</strong><select onchange="changeSetting(\''+k+'\',Number(this.value))">'+values.map(([v,t])=>'<option value="'+v+'" '+(v===(db[k]||0)?'selected':'')+'>'+t+'</option>').join('')+'</select></div>'}
function changeSetting(k,v){db[k]=v;db.history=db.history.slice(0,db.limit);save();render()}
function settings(){return config()+desktopOptions()+artSettings()+'<div class=item><strong>本地片库<small>已添加 '+db.files.length+' 个视频</small></strong><button onclick="go(4)">管理视频</button></div><h2>主题设置</h2>'+setting('主题模式','night',[[0,'浅色'],[1,'深色']])+'<h2>播放设置</h2>'+setting('默认播放速度','rate',[0.75,1,1.25,1.5,2].map(v=>[v,v+' 倍']))+setting('自动续播','restart',[[0,'开启'],[1,'关闭']])+'<h2>使用偏好</h2>'+setting('默认启动页','start',pages.slice(0,5).map((t,i)=>[i,t]))+setting('历史记录上限','limit',[20,50,100,200].map(v=>[v,v+' 条']))+'<p>CatTV Windows　1.4.0 · Windows 独立版</p>'}
function render(){
 flushMeta()
 if(player){player.destroy();player=null}
 document.body.classList.toggle('night',!!db.night)
 const navNames={...pages,9:'厂牌'};const tab=i=>'<button aria-label="'+navNames[i]+'" class="'+(page===i?'on':'')+'" onclick="go('+i+')">'+([1,5].includes(i)?icons[i]:navNames[i])+'</button>'
 app.innerHTML='<div class=dock><button class=station onclick="go('+(active()?8:5)+')"><img src="cat.png">CatTV ⌄</button><nav>'+[0,9,2,3,4,1].map(tab).join('')+'</nav><div><button aria-label="'+(page===9?'刷新厂牌作品':'刷新首页')+'"  onclick="shelfCache.clear();if(page===9)studioRefreshAt=Date.now();go(page===9?9:0)">'+symbol('refresh')+'</button>'+tab(5)+'</div></div><main></main>'
 let m=document.querySelector('main')
 if(page===9){showStudios(m)}else if(page===0){m.className='premiere';showHome(m)}
 else if(page===1&&active()){m.innerHTML=online();document.querySelector('#term').focus()}
 else if(page===1){m.innerHTML='<h2>搜索</h2><input type=search placeholder="搜索片名或文件名"><div id=hits></div>';let input=m.querySelector('input');input.value=query;input.oninput=()=>{query=input.value;results()};input.focus();results()}
 else if(page===2)drawFavorites(m)
 else if(page===3)showHistory(m)
 else if(page===5){m.innerHTML=settings();layoutSettings(m);initMeta();refreshRelayControls()}
 else if(page===8){m.innerHTML=online();browse()}
 else if(page>=6)go(0)
 else m.innerHTML='<h2>'+pages[page]+'</h2>'+(page===4?'<p><button onclick="go(active()?8:5)">在线点播 / 配置管理</button> <button class=on onclick="pick()">＋ 添加本地视频</button></p>':'')+list(db.files)
 if(page===2||page===3)m.querySelectorAll(".imports").forEach(drawImports)
}
let detachLocal
function play(id,skipNative=false){
 if(!skipNative&&localNative(id))return
 current=id;app.innerHTML='<div class=dark><button onclick="back()">‹ 返回</button><h2>'+label(id)+'</h2><video controls autoplay></video><p id=status></p></div>'
 let v=document.querySelector('video')
 v.onloadedmetadata=()=>{v.playbackRate=db.rate;if(!db.restart&&db.pos[id]<v.duration)v.currentTime=db.pos[id]}
 v.onplaying=()=>{db.localTimes??={};db.localTimes[id]=Date.now();db.history=[id,...db.history.filter(x=>x!==id)].slice(0,db.limit);save()}
 v.ontimeupdate=()=>{if(v.currentTime>0){db.lengths??={};db.lengths[id]=v.duration;db.pos[id]=v.ended?0:v.currentTime;save()}}
 v.onended=()=>{db.pos[id]=0;save()}
 detachLocal=mountPlayer(app.firstElementChild,v,title(id),back,[],0,null,'',id)
 v.onerror=()=>{detachLocal?.();if(!skipNative&&localNative(id,true))return;document.querySelector('#status').textContent='无法播放，请检查文件是否已移动，或尝试 H.264 编码的 MP4。'}
 v.src=id
}
function back(){detachLocal?.();detachLocal=null;current=null;render()}
document.addEventListener('keydown',e=>{if(!document.querySelector('.cinema')&&e.key==='Escape'&&!document.fullscreenElement){if(current)back();else go(0)}})
document.addEventListener('wheel',e=>{let r=e.target.closest('.row');if(e.shiftKey&&r&&r.scrollWidth>r.clientWidth&&e.deltaY){let old=r.scrollLeft;r.scrollLeft+=e.deltaY;if(old!==r.scrollLeft)e.preventDefault()}},{passive:false})

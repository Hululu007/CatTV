function dragShelf(el,snap){
 let down=null,drag=false,block=false
 el.addEventListener('dragstart',e=>e.preventDefault())
 el.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.pointerType==='touch')return
 block=false;down={id:e.pointerId,x:e.clientX,y:e.clientY,left:el.scrollLeft};drag=false
 })
 el.addEventListener('pointermove',e=>{
 if(!down||down.id!==e.pointerId)return
 const dx=e.clientX-down.x
 if(!drag&&Math.abs(dx)>6&&Math.abs(dx)>Math.abs(e.clientY-down.y)){
 drag=true;block=true;el.setPointerCapture(e.pointerId);el.classList.add('dragging')
 }
 if(drag){e.preventDefault();el.scrollLeft=down.left-dx}
 })
 function release(e){
 if(!down||down.id!==e.pointerId)return
 const start=down.left;down=null
 if(drag){const end=el.scrollLeft;el.classList.remove('dragging');snap?.(start,end);drag=false}
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,release)
 el.addEventListener('pointerleave',()=>{if(!drag)down=null})
 el.addEventListener('click',e=>{if(block&&e.detail){e.preventDefault();e.stopImmediatePropagation();block=false}},true)
}
function banner(){
 const top=document.querySelector('#features'),nav=document.querySelector('#dots')
 const total=Math.min(10,homeData.length),last=total-1
 for(let i=0;i<total;i++)top.append(featuredCard(i))
 const step=()=>top.clientWidth+16
 const index=()=>Math.max(0,Math.min(last,Math.round(top.scrollLeft/step())))
 const move=i=>top.scrollTo({left:Math.max(0,Math.min(last,i))*step(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 function control(label,text,fn){
 const b=document.createElement('button');b.setAttribute('aria-label',label);b.textContent=text;b.onclick=fn;nav.append(b);return b
 }
 const prev=control('上一张推荐','‹',()=>move(index()-1))
 const dots=Array.from({length:last+1},(_,i)=>control('推荐 '+(i+1),'',()=>move(i)))
 const next=control('下一张推荐','›',()=>move(index()+1))
 const strip=document.createElement('div')
 strip.className='previewStrip'
 strip.setAttribute('role','group')
 strip.setAttribute('aria-label','切换推荐影片')
 const previews=dots.map((_,i)=>{
 const b=document.createElement('button'),img=new Image(),caption=document.createElement('span')
 photo(img,homeData[i].vod_pic)
 caption.textContent=homeData[i].vod_name
 b.append(img,caption);b.onclick=()=>move(i)
 strip.append(b)
 return b
 })
 if(top.parentElement.classList.contains('theatre'))top.after(strip)
 let selected=-1
 function sync(){
 carousel=index()
 if(selected!==carousel){
 selected=carousel
 previews.forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
 const current=previews[selected]
 strip.scrollTop=Math.max(0,current.offsetTop-current.offsetHeight-8)
 }
 requestBackdrop(top.children[carousel],homeData[carousel])
 const image=top.children[carousel]?.querySelector('.glow')
 if(image&&top.parentNode.dataset.ambient!==image.src){
 top.parentNode.dataset.ambient=image.src
 const backdrop=image.cloneNode();backdrop.loading='eager';backdrop.className='ambient';top.parentNode.prepend(backdrop)
 const old=top.parentNode.querySelectorAll('.ambient');old.forEach((x,i)=>{if(i)setTimeout(()=>x.remove(),450)})
 }
 prev.disabled=carousel===0;next.disabled=carousel===last
 dots.forEach((d,i)=>{d.classList.toggle('active',i===carousel);d.setAttribute('aria-pressed',i===carousel)})
 }
 top.onscroll=sync;sync()
 top.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();move(index()+(e.key==='ArrowRight'?1:-1))}}
 dragShelf(top,(start,end)=>{
 const delta=end-start
 move(Math.abs(delta)>35&&Math.abs(delta)<step()*.7?Math.round(start/step())+Math.sign(delta):Math.round(end/step()))
 })
}


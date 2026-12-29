// Each row is an independent fragment on the same 24 fps timeline.
// Each middle shot uses two bits. The opening and closing shots stay fixed.
const journeyMedia=[
 ["../assets/film/meadow.m4s"],
 ["../assets/film/lavender.m4s","../assets/film/forest.m4s","../assets/film/banna.m4s","../assets/film/garden.m4s"],
 ["../assets/film/canal.m4s","../assets/film/river.m4s","../assets/film/westlake.m4s","../assets/film/winterlake.m4s"],
 ["../assets/film/valley.m4s","../assets/film/creek.m4s","../assets/film/lijiang.m4s","../assets/film/hemu.m4s"],
 ["../assets/film/fields.m4s","../assets/film/terrace.m4s","../assets/film/wuyuan.m4s","../assets/film/rice.m4s"],
 ["../assets/film/lagoon.m4s","../assets/film/como.m4s","../assets/film/erhai.m4s","../assets/film/dawn.m4s"],
 ["../assets/film/shore.m4s","../assets/film/island.m4s","../assets/film/kamakura.m4s","../assets/film/spring.m4s"],
 ["../assets/film/trail.m4s","../assets/film/lake.m4s","../assets/film/birch.m4s","../assets/film/alps.m4s"],
 ["../assets/film/aurora.m4s","../assets/film/snow.m4s","../assets/film/moon.m4s","../assets/film/stars.m4s"],
 ["../assets/film/cabin.m4s"]
]
const journeyCuts=[0,135,195,315,420,495,555,615,675,735]
const journeyNames=['草原','花田','水乡','山谷','麦田','浅海','海岸','雪山','极光','木屋',
                    '草原','森林','漓江','溪谷','梯田','湖畔','海岛','山湖','雪村','木屋',
                    '草原','雨林','西湖','古巷','菜花','洱海','镰仓','秋林','月夜','木屋',
                    '草原','花园','冬湖','村道','稻田','晨海','石泉','雪谷','星空','木屋']
const journeyPlaces=['','南法花田','乌镇水巷','阿尔卑斯山谷','托斯卡纳麦田','马尔代夫浅海','阿马尔菲海岸','雪山步道','拉普兰极光','',
                     '','林间小径','漓江竹筏','新都桥溪谷','巴厘岛梯田','科莫湖畔','鼓浪屿海岛','高山湖泊','禾木雪村','',
                     '','西双版纳雨林','西湖荷塘','丽江古巷','婺源油菜花','洱海晴昼','镰仓海边','禾木秋林','雪山月夜','',
                     '','科茨沃尔德花园','西湖冬日','禾木村道','婺源稻田','马尔代夫晨海','南法石泉','雪谷晴昼','拉普兰星空','']
const shotPosition=tile=>(tile%5)*25+'% '+Math.floor(tile/5)*100/7+'%'
const journeyChoice=(route,i)=>journeyMedia[i].length===1?0:(route>>(2*(i-1)))&3
function withScene(route,i,choice){
 const shift=2*(i-1)
 return (route&~(3<<shift))|(choice<<shift)
}
// Different cuts of the same destination should never share a trip.
const journeyGroups=new Map([
 ['南法花田','南法'],['南法石泉','南法'],
 ['禾木村道','禾木'],['禾木秋林','禾木'],['禾木雪村','禾木'],
 ['雪谷晴昼','雪谷'],['雪山月夜','雪谷']
])
function destination(i,choice){
 const place=journeyPlaces[i+10*choice]
 return journeyGroups.get(place)||place||journeyNames[i]
}
function usedAt(route,i,choice){
 const place=destination(i,choice)
 return journeyMedia.findIndex((_,j)=>j!==i&&destination(j,journeyChoice(route,j))===place)
}
function uniqueTrip(route){
 return journeyMedia.every((_,i)=>usedAt(route,i,journeyChoice(route,i))<0)
}
let previousRoute=-1
function chooseJourney(){
 const positions=[1,2,3,4,5,6,7,8]
 const count=previousRoute<0?8:5+Math.floor(Math.random()*4)
 let route=Math.max(0,previousRoute)
 for(let j=0;j<count;j++){
  const i=positions.splice(Math.floor(Math.random()*positions.length),1)[0]
  const choices=[0,1,2,3].filter(c=>(previousRoute<0||c!==journeyChoice(route,i))&&usedAt(route,i,c)<0)
  route=withScene(route,i,choices[Math.floor(Math.random()*choices.length)])
 }
 return route
}
const cutTime=i=>journeyCuts[i]/24+1024/48000
const auditionStart=i=>cutTime(i)-.8
const journeyPreviews=[
 "../assets/film/preview-1.mp4",
 "../assets/film/preview-2.mp4",
 "../assets/film/preview-3.mp4",
 "../assets/film/preview-4.mp4",
 "../assets/film/preview-5.mp4",
 "../assets/film/preview-6.mp4",
 "../assets/film/preview-7.mp4",
 "../assets/film/preview-8.mp4"
]
const journeyThumbs="../assets/film/journey.jpg"
function setupJourney(open){
 if(!open)return
 if(open.id==='journey')open.prepend($('homeJourney').querySelector('svg').cloneNode(true))
 open.onclick=()=>{
  const share=open.closest('.share')
  if(!share)dialog('风从远方来','')
  const panel=document.createElement('div')
  panel.className='journeyPreview'
  panel.innerHTML=`<video controls playsinline preload="auto" aria-label="风从远方来"></video>
   <div class="pickerAnchor"></div>
   <div class="journeyStrip" role="group" aria-label="跳到镜头"></div>
   <p role="status"></p>
   <div class="shotHelp" hidden></div>
   <div class="journeyActions">
    <button type="button" class="journeyShuffle">换一组</button>
    <button type="button" class="journeySend" hidden>分享</button>
    <a download="Elsewhere-Wind.mp4" hidden>保存 MP4</a>
   </div>`
  const [shuffle,send]=panel.querySelectorAll('.journeyActions button')
  const video=panel.querySelector('video'),save=panel.querySelector('a'),status=panel.querySelector('p')
  iconButton(shuffle,'换一组')
  iconButton(send,'分享')
  iconButton(save,'保存 MP4')
  const strip=panel.querySelector('.journeyStrip')
  const help=panel.querySelector('.shotHelp')
  let helpTimer,helpOwner
  function hideHelp(){
   clearTimeout(helpTimer)
   helpOwner=null
   help.hidden=true
  }
  function fixedHint(button,part){
   const text=part+'固定，可跳转，不可替换'
   button.setAttribute('aria-description',text)
   function show(){
    hideHelp()
    helpOwner=button
    help.textContent=text
    help.hidden=false
   }
   const dismiss=()=>{if(helpOwner===button)hideHelp()}
   button.onpointerenter=e=>{if(e.pointerType==='mouse')show()}
   button.onpointerleave=e=>{if(e.pointerType==='mouse')dismiss()}
   button.onfocus=()=>{if(!box.hasAttribute('data-pointer'))show()}
   button.onblur=dismiss
   button.onpointerdown=e=>{
    if(e.pointerType==='mouse')return
    show()
    helpTimer=setTimeout(hideHelp,2200)
   }
   button.onpointercancel=dismiss
  }
  panel.addEventListener('pointerdown',e=>{
   if(!e.target.closest('.shotJump[aria-description]'))hideHelp()
  },true)
  const abort=new AbortController(),cache=new Map()
  const title=$('boxTitle'),oldTitle=title.textContent
  let url,quiet=false,file,shown,active=-1
  let currentRoute
  const safeRoutes=new Set()
  save.onclick=()=>{if(save.hasAttribute('href'))safeRoutes.add(currentRoute)}
  function duck(on){
   if(master&&on!==quiet){
    quiet=on
    master.gain.setTargetAtTime(on?0:vol.value/100,audio.currentTime,.035)
   }
  }
  // Keep the outgoing frame above the native player during source replacement.
  const still=document.createElement('canvas')
  still.className='journeyStill'
  still.setAttribute('aria-hidden','true')
  const fitStill=new ResizeObserver(()=>{still.style.height=video.clientHeight+'px'})
  function holdFrame(){
   if(still.isConnected||video.readyState<2||!video.videoWidth)return
   still.width=Math.min(video.videoWidth,1280)
   still.height=Math.round(still.width*video.videoHeight/video.videoWidth)
   still.style.height=video.clientHeight+'px'
   still.getContext('2d').drawImage(video,0,0,still.width,still.height)
   panel.querySelector('.pickerAnchor').prepend(still)
   fitStill.observe(video)
  }
  function revealFrame(){
   if(!still.isConnected)return
   fitStill.disconnect()
   still.remove()
   still.width=0
  }
  let cue=0,cueFrame=0,summary=''
  function endCue(){
   if(!cue)return
   cancelAnimationFrame(cueFrame)
   cue=0
   delete status.dataset.cue
   status.style.removeProperty('--progress')
   status.textContent=summary
  }
  function previewCut(i){
   cue=i
   video.currentTime=auditionStart(i)
   highlight()
  }
  video.onplaying=()=>{duck(true);highlight()}
  video.addEventListener('canplay',highlight)
  video.onpause=video.onended=()=>{duck(false);highlight()}
  function highlight(){
   if(!strip.childElementCount)return
   const time=video.currentTime
   if(still.isConnected&&video.readyState>=2&&!video.seeking)revealFrame()
   let i=0
   while(i+1<journeyCuts.length&&time>=cutTime(i+1))i++
   if(cue){
    cancelAnimationFrame(cueFrame)
    const start=auditionStart(cue)
    if(time>=cutTime(cue+1)||(time<start-.1&&video.readyState>=2&&!video.seeking))endCue()
    else{
     // Keep the selected thumbnail anchored while the preceding shot plays out.
     i=cue
     const lead=time<cutTime(i)
     const phase=lead?'lead':video.paused?'paused':'playing'
     if(status.dataset.cue!==phase){
      status.dataset.cue=phase
      status.textContent=lead?'衔接预览 · '+journeyNames[shown[i-1]]+' → '+journeyNames[shown[i]]:
       (video.paused?'已暂停':'正在播放')+' · '+journeyPlaces[shown[i]]
     }
     if(lead&&!reduce){
      status.style.setProperty('--progress',Math.max(0,(time-start)/.8))
      if(!video.paused&&!video.seeking&&video.readyState>=2)cueFrame=requestAnimationFrame(highlight)
     }
    }
   }
   if(i===active)return
   strip.children[active]?.firstChild.removeAttribute('aria-current')
   strip.children[i].firstChild.setAttribute('aria-current','true')
   active=i
  }
  video.ontimeupdate=video.onseeked=highlight
  const close=box.querySelector('.closeDialog'),originalClose=close.onclick
  let picked=0,resumeFilm=false,disposePreview=null,refreshPicker=null
  function collapse(resume=true,focus=true){
   if(!picked)return
   const trigger=strip.children[picked].querySelector('.shotSwap')
   disposePreview()
   disposePreview=refreshPicker=null
   picked=0
   trigger.setAttribute('aria-expanded','false')
   trigger.title='替换镜头'
   iconButton(close,share?'返回':'关闭')
   if(focus)restoreButtonFocus(trigger)
   if(resume&&resumeFilm)video.play().catch(()=>{})
  }
  function pickScene(route,i,trigger){
   if(busy)return
   const compact=panel.querySelector('.scenePicker.audition')
   if(i===picked){
    if(!compact)return collapse()
    resumeFilm=!video.paused
    video.pause()
    trigger.title='收起选景'
    compact.classList.remove('audition')
    if(!box.hasAttribute('data-pointer')&&trigger.matches(':focus-visible'))compact.querySelector('[aria-pressed=true]').focus({preventScroll:true})
    return
   }
   const expand=!picked||!!compact
   if(picked){resumeFilm=resumeFilm||!video.paused;collapse(false,false)}
   else resumeFilm=!video.paused
   video.pause()
   picked=i
   iconButton(close,'收起')
   trigger.title='收起选景'
   trigger.setAttribute('aria-expanded','true')
   const picker=document.createElement('section')
   picker.className=expand&&!reduce?'scenePicker audition':'scenePicker'
   const current=journeyChoice(route,i)
   picker.innerHTML='<section class="pickerTools" aria-label="候选镜头"><strong></strong></section><div></div>'
   const grid=picker.querySelector('div'),heading=picker.querySelector('strong')
   refreshPicker=(next,audition=false)=>{
    route=next
    const selected=journeyChoice(route,i)
    heading.textContent='镜头 '+(i+1)+' · '+journeyNames[i+10*selected]
    picker.setAttribute('aria-label',heading.textContent+'选景')
    for(const [n,item] of Array.from(grid.children).entries()){
     item.setAttribute('aria-pressed',String(selected===n))
     const badge=item.querySelector('small')
     badge.hidden=selected!==n&&!item.disabled
     if(!item.disabled){
      badge.textContent='当前 · 重播'
      const action=selected===n?'重播衔接':'替换并预览'
      item.setAttribute('aria-description',action)
      item.title=action+' · '+journeyPlaces[i+10*n]
     }
    }
    const edit=strip.children[i].querySelector('.shotSwap')
    edit.title=audition?'展开选景':'收起选景'
    edit.setAttribute('aria-expanded','true')
    if(audition){
     picker.classList.add('audition')
     resumeFilm=false
    }
   }
   const contexts=[]
   journeyMedia[i].forEach((_,choice)=>{
    const tile=i+10*choice
    const button=document.createElement('button')
    button.type='button'
    const conflict=usedAt(route,i,choice)
    button.disabled=conflict>=0
    button.innerHTML='<span><canvas width="352" height="198" aria-hidden="true"></canvas></span><b>'+journeyPlaces[tile]+'</b><small></small>'
    if(button.disabled)button.lastChild.textContent='镜头'+(conflict+1)+'已用'
    button.firstChild.style.backgroundPosition=shotPosition(tile)
    contexts.push(button.querySelector('canvas').getContext('2d'))
    button.onclick=()=>{
     if(busy||usedAt(route,i,choice)>=0)return
     if(choice===journeyChoice(route,i)){
      refreshPicker(route,true)
      previewCut(i)
      video.play().catch(()=>{})
     }else assemble(withScene(route,i,choice),i,true)
    }
    grid.append(button)
   })
   panel.querySelector('.pickerAnchor').append(picker)
   const arrows=[-1,1].map(direction=>{
    const arrow=document.createElement('button')
    arrow.type='button'
    arrow.setAttribute('aria-label',direction<0?'向左浏览':'向右浏览')
    arrow.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" transform="rotate('+(direction<0?180:0)+' 8 8)" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
    arrow.onclick=()=>grid.scrollBy({left:direction*stride(),behavior:reduce?'instant':'smooth'})
    return arrow
   })
   heading.after(...arrows)
   refreshPicker(route)
   function stride(){return grid.children[1].offsetLeft-grid.children[0].offsetLeft}
   function updateArrows(){
    const end=grid.scrollWidth-grid.clientWidth
    arrows.forEach((arrow,n)=>{
     arrow.hidden=end<=1
     arrow.disabled=n?grid.scrollLeft>=end-1:grid.scrollLeft<=1
    })
   }
   grid.onscroll=updateArrows
   grid.onkeydown=e=>{
    const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
    if(!step)return
    e.preventDefault()
    let next=Array.from(grid.children).indexOf(e.target)+step
    while(grid.children[next]?.disabled)next+=step
    grid.children[next]?.focus()
   }
   // Commit the compact geometry before expanding. Keep the selection in
   // view as the four-column strip becomes horizontally scrollable.
   if(picker.classList.contains('audition')){
    void picker.offsetWidth
    picker.classList.remove('audition')
   }
   grid.scrollLeft=current*stride()
   updateArrows()
   const resize=new ResizeObserver(updateArrows)
   resize.observe(grid)
   const followSelection=new ResizeObserver(()=>{
    if(!picker.classList.contains('audition')){
     grid.scrollLeft=journeyChoice(route,i)*stride()
     updateArrows()
    }
   })
   followSelection.observe(grid.firstChild)
   // One silent 2×2 movie keeps all four source cuts on a single clock.
   const feed=document.createElement('video')
   feed.className='motionFeed'
   feed.setAttribute('aria-hidden','true')
   feed.muted=true;feed.playsInline=true;feed.loop=true;feed.preload='none'
   picker.append(feed)
   const lifetime=new AbortController()
   const options={signal:lifetime.signal}
   let frame,started=false,wanted=false
   const native=!!feed.requestVideoFrameCallback
   function draw(){
    if(!wanted||lifetime.signal.aborted)return
    if(feed.readyState>=2){
     contexts.forEach((ctx,n)=>ctx.drawImage(feed,n%2*352,Math.floor(n/2)*198,352,198,0,0,352,198))
    }
    frame=native?feed.requestVideoFrameCallback(draw):requestAnimationFrame(draw)
   }
   function pause(){
    wanted=false
    feed.pause()
    if(frame!=null){
     if(native)feed.cancelVideoFrameCallback(frame)
     else cancelAnimationFrame(frame)
     frame=null
    }
   }
   function play(){
    if(wanted)return
    wanted=true
    if(!started){feed.src=journeyPreviews[i-1];started=true}
    draw()
    feed.play().catch(()=>{if(feed.paused&&!lifetime.signal.aborted)pause()})
   }
   feed.onerror=pause
   document.addEventListener('visibilitychange',()=>document.hidden?pause():play(),options)
   disposePreview=()=>{
    resize.disconnect();followSelection.disconnect();lifetime.abort();pause()
    feed.onerror=null;feed.removeAttribute('src');feed.load()
    picker.remove()
   }
   if(!document.hidden)play()
   if(!box.hasAttribute('data-pointer')&&trigger.matches(':focus-visible'))grid.children[current].focus({preventScroll:true})
  }
  function chapters(route){
   const tiles=journeyCuts.map((_,i)=>i+10*journeyChoice(route,i))
   const changed=[]
   panel.style.setProperty('--shots','url("'+new URL(journeyThumbs,document.baseURI).href+'")')
   tiles.forEach((tile,i)=>{
    const cell=document.createElement('div'),button=document.createElement('button'),name=journeyNames[tile]
    button.type='button'
    button.className='shotJump'
    const time=journeyCuts[i]/24
    button.setAttribute('aria-label','跳至'+name+'，第'+time.toFixed(1)+'秒')
    button.innerHTML='<span></span>'+name
    button.firstChild.style.backgroundPosition=shotPosition(tile)
    if(shown&&shown[i]!==tile){
     changed.push(name)
    }
    button.disabled=video.readyState<1
    let held=false
    button.onclick=e=>{
     if(busy||(held&&e.detail))return
     collapse(false,false)
     endCue()
     video.currentTime=i?time+.065:0
     highlight()
    }
    cell.append(button)
    if(journeyMedia[i].length>1){
     const swap=document.createElement('button')
     swap.type='button'
     swap.className='shotSwap'
     swap.title='替换镜头'
     swap.innerHTML='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4"/></svg>'
     swap.setAttribute('aria-expanded','false')
     swap.setAttribute('aria-label','为镜头 '+(i+1)+' 选景，当前为'+journeyPlaces[tile])
     swap.onclick=()=>pickScene(route,i,swap)
     cell.append(swap)
     let timer,x,y
     function cancelHold(){clearTimeout(timer)}
     button.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||busy)return
      held=false
      x=e.clientX;y=e.clientY
      cancelHold()
      timer=setTimeout(()=>{
       if(!button.isConnected||!box.open||busy)return
       held=true
       pickScene(route,i,swap)
      },460)
     }
     button.onpointermove=e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)cancelHold()}
     button.onpointerleave=button.onpointerup=button.onpointercancel=cancelHold
     button.oncontextmenu=e=>e.preventDefault()
    }else fixedHint(button,i?'片尾':'片头')
    strip.append(cell)
   })
   shown=tiles
   highlight()
   status.textContent=summary=changed.length===1?'已换成'+changed[0]+'，其他镜头不变':'轻点跳转 · 长按中间的镜头换景'
  }
  video.onloadedmetadata=()=>{for(const button of strip.querySelectorAll('.shotJump'))button.disabled=false}
  function clear(){
   hideHelp()
   endCue()
   video.pause();duck(false)
   video.removeAttribute('src');video.load()
   if(url)URL.revokeObjectURL(url)
   url=null;file=null;save.hidden=send.hidden=true;save.removeAttribute('href')
   strip.replaceChildren();active=-1
  }
  function leave(event){
   // A queued close may belong to the previous dialog. Never tear down a new session.
   if(event&&box.open&&panel.isConnected)return
   box.removeEventListener('close',leave)
   abort.abort();cache.clear()
   video.pause();duck(false)
   cancelAnimationFrame(cueFrame)
   function dispose(){
    collapse(false,false)
    revealFrame();clear();panel.remove()
   }
   if(!event){
    // Returning to Share replaces a view inside the still-open dialog.
    dispose()
    close.onclick=originalClose;iconButton(close,'关闭')
    share.hidden=false;title.textContent=oldTitle
   }else afterDialogFade(dispose)
   if(open.isConnected&&(!event||!box.open))restoreButtonFocus(open)
  }
  async function clip(path){
   if(cache.has(path))return cache.get(path)
   const response=await fetch(path,{signal:abort.signal})
   if(!response.ok)throw Error('clip')
   const data=await response.blob()
   if(!abort.signal.aborted)cache.set(path,data)
   return data
  }
  let busy=false
  async function assemble(route=chooseJourney(),single=0,playing=!video.paused){
   if(busy||!uniqueTrip(route))return
   hideHelp()
   if(!single)collapse(false,false)
   busy=true
   const wasPlaying=!video.paused
   if(single)video.pause()
   endCue()
   const wasShared=!send.hidden
   shuffle.setAttribute('aria-disabled','true')
   strip.setAttribute('aria-busy','true')
   for(const button of strip.querySelectorAll('button'))button.setAttribute('aria-disabled','true')
   if(single){
    save.removeAttribute('href')
    send.disabled=true
   }else save.hidden=send.hidden=true
   status.textContent=single?'正在载入 · '+journeyPlaces[single+10*journeyChoice(route,single)]:'正在准备精选镜头…'
   try{
    const parts=await Promise.all(journeyMedia.map((slot,i)=>clip(slot[journeyChoice(route,i)])))
    if(abort.signal.aborted)return
    const next=new File(parts,save.download,{type:'video/mp4'})
    if(single)holdFrame()
    else revealFrame()
    const nextURL=URL.createObjectURL(next)
    clear()
    if(currentRoute===undefined)safeRoutes.add(route)
    currentRoute=previousRoute=route
    file=next;url=nextURL
    video.src=save.href=url
    chapters(route)
    if(single)previewCut(single)
    if(single&&picked===single)refreshPicker(route,true)
    else if(single)restoreButtonFocus(strip.children[single].querySelector('.shotSwap'))
    save.hidden=false
    iconButton(shuffle,'换一组')
    try{send.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
    if(single?playing:!reduce&&!muted&&+vol.value)video.play().catch(()=>{})
   }catch{
    if(abort.signal.aborted)return
    if(file){
     save.hidden=false;send.hidden=!wasShared
     if(single&&wasPlaying)video.play().catch(()=>{})
     status.textContent='未能换景，已保留上一版，请重试。'
    }else{
     iconButton(shuffle,'重试')
     status.textContent='镜头加载失败，请重试。'
    }
   }finally{
    busy=false
    if(single&&url){save.href=url;send.disabled=false}
    shuffle.removeAttribute('aria-disabled')
    strip.removeAttribute('aria-busy')
    for(const button of strip.querySelectorAll('button'))button.removeAttribute('aria-disabled')
   }
  }
  video.onerror=()=>{if(url){revealFrame();endCue();duck(false);status.textContent='无法在此浏览器预览，可保存后播放。'}}
  send.onclick=async()=>{
   collapse(false,false)
   video.pause()
   const sent=currentRoute
   try{await navigator.share({files:[file],title:'风从远方来'});safeRoutes.add(sent)}
   catch(e){if(e.name!=='AbortError')status.textContent='分享失败，可先保存 MP4 再分享。'}
  }
  function goBack(){
   if(picked)return collapse()
   const exit=()=>share?leave():box.close()
   if(currentRoute===undefined||safeRoutes.has(currentRoute))return exit()
   const resume=!video.paused
   video.pause()
   confirmDiscard('这组镜头还没保存，退出后将丢失当前组合。',exit,()=>{
    if(resume)video.play().catch(()=>{})
   })
  }
  // Handle empty space and the dialog backdrop before any underlying action.
  // Shot buttons, return and shuffle already handle their own transitions.
  box.addEventListener('click',e=>{
   if(!picked||e.target.closest('.scenePicker,button'))return
   collapse()
  },{capture:true,signal:abort.signal})
  close.onclick=goBack
  iconButton(close,share?'返回':'关闭')
  // A repeated native dialog cancel may be non-cancelable.
  box.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||e.isComposing)return
   e.preventDefault()
   if(!e.repeat)goBack()
  },{signal:abort.signal})
  box.addEventListener('cancel',e=>{
   e.preventDefault();goBack()
  },{signal:abort.signal})
  shuffle.onclick=()=>{if(!shuffle.hasAttribute('aria-disabled'))assemble()}
  box.addEventListener('close',leave)
  if(share){share.hidden=true;share.after(panel)}else box.append(panel)
  title.innerHTML=actionIcon('风')+'风从远方来'
  box.scrollTop=0;restoreButtonFocus(close)
  assemble()
 }
}
setupJourney(document.getElementById('homeJourney'))

fx.before(homeBase)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let reduce=motion.matches
motion.onchange=()=>{
 reduce=motion.matches
 clearLimit()
 scheduleGlobe()
 if(reduce){
  foley.clear()
  stopSpin()
  trip?.finish()
  if(state)finishWeather()
  clearDusk()
  clearWeatherCover()
  for(const el of [player,view,earth])for(const a of el.getAnimations())a.cancel()
  if(state&&!unlocated(state)){pose=state[0]===4?facing(state[5],state[4]):facing(data[state[0]][2],state[0]===3?data[3][3]:43);draw()}
 }
 paint()
}
let drag,state,muted=false
const rad=Math.PI/180
// Unit quaternions [w,x,y,z] rotate the globe into screen coordinates.
function unit(q){
 const length=Math.hypot(...q)
 return q.map(v=>v/length)
}
function compose([w,x,y,z],[a,b,c,d]){
 return unit([w*a-x*b-y*c-z*d,w*b+x*a+y*d-z*c,w*c-x*d+y*a+z*b,w*d+x*c-y*b+z*a])
}
function facing(lon,lat=43){
 const h=lat*rad/2,l=-lon*rad/2
 return compose([Math.cos(h),Math.sin(h),0,0],[Math.cos(l),0,Math.sin(l),0])
}
let pose=facing(91),oldPose,globeSize,clearWakeArea
// North-up poses have no roll. Read longitude from the screen's east axis
// so dragging horizontally still works when the view is centred on a pole.
function globeCenter([w,i,j,k]){
 return [Math.atan2(-2*(i*k+w*j),1-2*(j*j+k*k))/rad,
         Math.atan2(2*(j*k+w*i),1-2*(i*i+k*k))/rad]
}
function northUp(lon,lat){
 return facing(lon,Math.max(-90,Math.min(90,lat)))
}
function approach(target,t){
 const [lon,lat]=globeCenter(oldPose),[east,north]=globeCenter(target)
 const delta=(east-lon+540)%360-180
 return northUp(lon+delta*t,lat+(north-lat)*t)
}
loadGlobe()
function globeMatrix([w,i,j,k]){
 return [
  1-2*(j*j+k*k),2*(i*j-w*k),2*(i*k+w*j),
  2*(i*j+w*k),1-2*(i*i+k*k),2*(j*k-w*i),
  2*(i*k-w*j),2*(j*k+w*i),1-2*(i*i+j*j)
 ]
}
function draw(inMotion=false){
 if(dragFrame){cancelAnimationFrame(dragFrame);dragFrame=0}
 if(!pixels||!still)return
 const matrix=globeMatrix(pose)
 const [xx,xy,xz,yx,yy,yz,zx,zy,zz]=matrix
 // Inverse rotation for texture lookup, forward rotation for the pins.
 shadeGlobe(inMotion,matrix)
 if(trip?.hidePins)return
 const visible=[]
 const size=globeSize*globeZoom
 const bounds=globeZoom>1&&(!state||pose===oldPose)?
  (zoomFrame?{left:pinCenter+zoomX-size/2,top:pinCenterY+zoomY-size/2}:earth.getBoundingClientRect()):null
 function projectPin(el,lon,lat,defer=false){
  const h=lat*rad,d=lon*rad,x=Math.cos(h)*Math.sin(d),y=Math.sin(h),z=Math.cos(h)*Math.cos(d)
  if(!el)return
  if(zx*x+zy*y+zz*z<.04){el.hidden=true;return}
  // Always project into the same normalized space as the texture. Label layout
  // may change with viewport size or neighbours, never the geographic anchor.
  const u=(1+xx*x+xy*y+xz*z)/2,v=(1-yx*x-yy*y-yz*z)/2
  if(bounds){
   const left=bounds.left+u*size,top=bounds.top+v*size
   if(left<5||left>pinWidth-5||top<5||top>pinHeight-5){el.hidden=true;return}
  }
  if(!defer){
   el.hidden=false
   el.style.left=100*u+'%'
   el.style.top=100*v+'%'
  }
  return {el,x:u*size,y:v*size}
 }
 data.forEach((d,i)=>{
  const point=projectPin($('pin'+i),d[2],d[3])
  if(point)visible.push(point)
 })
 projectMemories(projectPin,visible)
 const labels=layoutPins(visible,size)
 projectStays(projectPin,visible,labels,size,bounds)
 clearWakeArea?.(visible,labels,size)
 if(markedPoint)projectPin(pointMarker,markedPoint[5],markedPoint[4])
}
let spinFrame=null
function stopSpin(){
 if(spinFrame===null)return
 foley.rest()
 cancelAnimationFrame(spinFrame)
 spinFrame=null
 draw()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stopSpin()
 else if(!state)draw()
 scheduleGlobe()
})
function rotatedPose(base,dx,dy,distance,diameter){
 const [lon,lat]=globeCenter(base)
 const degrees=180*distance/(diameter*Math.hypot(dx,dy))
 return northUp(lon-dx*degrees,lat+dy*degrees)
}
function rotateGlobe(base,dx,dy,distance){
 pose=rotatedPose(base,dx,dy,distance,globeZoom*globeClientWidth)
 // Several pointer samples can arrive before the next display refresh.
 if(drag){
  if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;draw(true)})
 }else draw(true)
}
function spinAir(vx,vy,speed=Math.hypot(vx,vy)){
 const amount=Math.min(1,speed/1.2)
 foley.sweep("spin",410+480*amount,.105*Math.sqrt(amount),.22*Math.tanh(vx))
}
function flingGlobe({vx,vy,time},released){
 const idle=Math.max(0,released-time-24)
 const speed=Math.min(Math.hypot(vx,vy),globeClientWidth*.0025)*Math.max(0,1-idle/90)
 if(reduce||speed<.085)return draw()
 // Integrate exponential drag from release, independent of display refresh rate.
 const base=pose,start=performance.now(),tau=385,cutoff=.006
 const diameter=globeZoom*globeClientWidth
 const duration=tau*Math.log(speed/cutoff)
 // Stop exactly at the velocity threshold, independent of which frame
 // crosses it. Only the natural finish may commit this orientation.
 const finish=rotatedPose(base,vx,vy,tau*(speed-cutoff),diameter)
 const matrix=globeMatrix(finish)
 function coast(now){
  const elapsed=Math.max(0,now-start)
  if(elapsed>=duration){
   pose=finish
   return stopSpin()
  }
  const decay=Math.exp(-elapsed/tau)
  spinAir(vx,vy,speed*decay)
  pose=rotatedPose(base,vx,vy,speed*tau*(1-decay),diameter)
  draw(true)
  if(elapsed>=duration/2&&globeZoom===1&&!zoomFrame&&!trip&&!state&&pixels&&still){
   prepareOverview(matrix)
  }
  spinFrame=requestAnimationFrame(coast)
 }
 spinFrame=requestAnimationFrame(coast)
}
earth.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 finishZoom()
 if(globeZoom>1)loadDetail()
 stopSpin()
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,time:e.timeStamp,vx:0,vy:0}
 ;(e.target.closest('.pin')||e.target).setPointerCapture(e.pointerId)
}
earth.onpointermove=e=>{
 if(drag?.id!==e.pointerId||state)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y,length=Math.hypot(dx,dy)
 if(!length||(!drag.moved&&length<4))return
 const dt=Math.max(8,e.timeStamp-drag.time)
 const weight=drag.moved?1-Math.exp(-dt/35):1
 drag.vx+=(dx/dt-drag.vx)*weight
 drag.vy+=(dy/dt-drag.vy)*weight
 drag.time=e.timeStamp
 drag.moved=true
 earth.setPointerCapture(e.pointerId)
 drag.x=e.clientX;drag.y=e.clientY
 spinAir(drag.vx,drag.vy)
 rotateGlobe(pose,dx,dy,length)
}
earth.onpointerup=earth.onpointercancel=earth.onlostpointercapture=e=>{
 if(drag?.id!==e.pointerId||e.type==='lostpointercapture'&&earth.hasPointerCapture(e.pointerId))return
 const released=drag
 drag=null
 if(!released.moved){
  if(e.type==='pointerup'&&(e.target===sphere||e.target===earth)&&Math.hypot(e.clientX-released.x,e.clientY-released.y)<4){
   const pair=pointFromScreen(e.clientX,e.clientY)
   if(pair)choosePoint(pair)
  }
  return
 }
 if(e.type==='pointerup')flingGlobe(released,e.timeStamp)
 else draw()
}
refreshPorch()
data.forEach(([name,note,,,night,w],i)=>{
for(let pin of [true,false]){
let b=document.createElement('button');b.id=(pin?'pin':'row')+i;b.className=pin?'pin featuredPin':'row'
if(pin)setPinName(b,name.slice(0,2))
else b.innerHTML='<img alt="" src="'+(i===2?porchPreview():webAssets?.previews[i]||files[i])+'"><span>'+name+'<em>'+note+'</em></span>'+previewMark
bindDestination(b,()=>[i,night,w])
;(pin?earth:list).append(b)}})
// @recipient
let audio,master,bus,noise,origin,noticeTimer
view.style.setProperty('--condition-time',conditionMs+'ms')
const conditionCurve='cubic-bezier(.333333,0,.666667,1)'
// One moving texture at a time. Renew it from the camera clock, with an
// audio-clock release in case input stops or the next frame never arrives.
const foley=(()=>{
 let moving,lastTap=-1,lastFoot=-1
 const accents=new Set()
 const enabled=()=>bus&&!muted&&+vol.value&&!document.hidden&&!longListen?.active&&audio.state==='running'
 function output(source,frequency,pan){
  const level=audio.createGain(),side=audio.createStereoPanner()
  level.gain.value=0;side.pan.value=pan
  level.connect(side).connect(master)
  const v={source,hz:frequency,gain:level.gain,pan:side.pan}
  source.onended=()=>{
   side.disconnect()
   accents.delete(v)
   if(moving===v)moving=null
   if(spring===v)spring=null
  }
  return {v,level}
 }
 function voice(hz,q,pan,soft=false){
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter()
  const {v,level}=output(source,filter.frequency,pan)
  source.buffer=noise;filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
  source.connect(filter)
  if(soft){
   const soften=audio.createBiquadFilter()
   soften.type='lowpass';soften.frequency.value=1750
   filter.connect(soften).connect(level)
  }else filter.connect(level)
  source.start(0,Math.random()*3)
  return v
 }
 function release(v,fade=.014){
  const now=audio.currentTime
  v.gain.cancelScheduledValues(now)
  v.gain.setTargetAtTime(0,now,fade)
  v.source.stop(now+fade*6)
 }
 function rest(kind){
  if(kind&&moving?.kind!==kind)return
  if(moving)release(moving,kind==='zoom' ? .041 : .014)
  moving=null
 }
 function clear(){
  rest()
  for(const v of accents)release(v)
  accents.clear()
  spring=null
  lastLimit=-1
 }
 function sweep(kind,hz,level,pan=0){
  if(!enabled()||reduce||level<.001)return rest()
  if(moving?.kind!==kind){
   rest()
   moving=voice(hz,kind==='zoom'?2.1:1.1,pan,true)
   moving.kind=kind
   moving.source.loop=true
  }
  const {source,gain,hz:frequency,pan:side}=moving,now=audio.currentTime
  frequency.setTargetAtTime(hz,now,.045)
  side.setTargetAtTime(pan,now,.06)
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime(level,now,.035)
  gain.setTargetAtTime(0,now+.14,.08)
  source.stop(now+.65)
 }
 function resonance(hz,pan,now){
  const source=audio.createOscillator()
  const {v,level}=output(source,source.frequency,pan)
  source.connect(level)
  source.frequency.setValueAtTime(hz,now)
  source.start(now)
  accents.add(v)
  return v
 }
 // A brief resonance remains distinct from broadband rain. Keep the noise
 // attack for texture, and let the two parts decay together.
 function touch(hz=470,level=.09,q=3,tail=.035,pan=0,foot=false,ring=.032){
  if(!enabled())return
  const now=audio.currentTime
  // The review player can release and reopen its AudioContext.
  if(now<lastFoot)lastFoot=-1
  if(now<lastTap)lastTap=-1
  if(now-(foot?lastFoot:lastTap)<(foot ? .24 : .11))return
  if(foot)lastFoot=now
  else lastTap=now
  const v=voice(hz,q,pan)
  accents.add(v)
  v.gain.linearRampToValueAtTime(level,now+.009)
  v.gain.setTargetAtTime(0,now+.009,tail)
  v.source.stop(now+.02+tail*7)
  if(!foot){
   const body=resonance(hz,pan,now)
   const rain=state?.[2]===1&&hasWindow(state[0])
   const weight=rain?1.45+.45*(state[3]||0)/100:1
   body.hz.exponentialRampToValueAtTime(hz*.88,now+.065)
   body.gain.linearRampToValueAtTime(ring*weight,now+.008)
   body.gain.setTargetAtTime(0,now+.01,tail)
   body.source.stop(now+.02+tail*7)
  }else{
   // The sole brushes the surface just after contact. Keep a midrange
   // component audible on small speakers that lose the low impact.
   const sole=voice(820+hz,1.6,pan)
   accents.add(sole)
   sole.gain.setValueAtTime(0,now+.014)
   sole.gain.linearRampToValueAtTime(level*.28,now+.042)
   sole.gain.setTargetAtTime(0,now+.042,.045)
   sole.source.stop(now+.32)
  }
 }
 function walk(from,to,dt){
  if(reduce||trip||!dt||from===to)return
  const pace=Math.min(1,Math.abs(to-from)*1250/dt)
  const outdoors=Math.min(1,to)
  const direction=Math.sign(to-from)
  sweep('cloth',610+460*outdoors+110*direction,.074*pace,.14*direction)
  // Cross two contact points per leg, including on a mid-leg reversal.
  const foot=Math.floor(to*2+.5)
  if(foot!==Math.floor(from*2+.5))
   touch(192+76*outdoors,.51*pace,1.65,.066,foot%2 ? .13 : -.13,true)
 }
 // A short bend in the resonance gives each visible rebound one soft contact.
 // It owns its tail separately from the continuous air stream.
 let spring,lastLimit=-1
 function damp(kind){
  if(!spring||kind&&spring.kind!==kind)return
  if(accents.delete(spring))release(spring)
  spring=null
 }
 function rebound(kind,pan=0){
  if(!enabled()||reduce)return
  const now=audio.currentTime
  if(spring&&accents.has(spring)&&now-spring.start<.12)return
  damp()
  const card=kind==='card',home=kind==='home'
  const repeat=kind==='limit'&&now-lastLimit<.58
  if(kind==='limit')lastLimit=now
  const hz=card?700:home?440:repeat?745:805
  const v=resonance(hz,pan,now)
  spring=v
  v.kind=kind
  v.start=now
  v.hz.exponentialRampToValueAtTime(hz*(home?1.48:.69),now+(card ? .034 : .058))
  v.hz.exponentialRampToValueAtTime(hz*(home?1.31:.88),now+(card ? .095 : .15))
  v.gain.linearRampToValueAtTime(card ? .021 : home ? (trip ? .019 : .027) : repeat ? .016 : .029,now+.012)
  v.gain.setTargetAtTime(0,now+.018,card ? .028 : .052)
  v.source.stop(now+(card ? .18 : .25))
 }
 function locate(){touch(1040,.22,78,.062,0,false,.019)}
 return {sweep,rest,clear,touch,walk,locate,rebound,damp}
})()
document.addEventListener('visibilitychange',()=>{if(document.hidden)foley.clear()})
function startMix(key,fade,level=1,indoorDb=0){
if(!audio){
try{audio=new AudioContext()}catch{return false}
audio.onstatechange=()=>{
 if(audio.state==='running'&&audition&&!state&&!muted&&!document.hidden&&!box.open)playPreview()
 reflectOrbit()
}
master=audio.createGain();master.connect(audio.destination)
longListen?.connect()
noise=audio.createBuffer(1,audio.sampleRate*9,audio.sampleRate)
let f=noise.getChannelData(0);for(let j=0;j<f.length;j++)f[j]=Math.random()*2-1}
audio.resume().catch(()=>{});master.gain.value=vol.value/100;if(bus)stopSound()
bus=audio.createGain()
// Keep calibration independent of scene fades, preview gain and interaction
// sounds. The extra trim disappears at the first outdoor stop.
if(indoorDb){
 const trim=audio.createGain()
 bus.connect(trim).connect(master)
 bus.indoorLevel=p=>trim.gain.setTargetAtTime(10**(indoorDb*(1-Math.min(1,p))/20),audio.currentTime,.075)
 bus.indoorLevel(0)
}else bus.connect(master)
bus.gain.value=0;bus.gain.setTargetAtTime(level,audio.currentTime,fade)
bus.sources=[];bus.key=key
return true
}
function listen(i,w,night=data[i]?.[4],scene=state){
if(!window.AudioContext||document.hidden&&!longListen?.active)return
// Bring out the quieter fireplace and insects during a short preview.
const preview=!!audition&&!state
if(!startMix(i===4?pointKey(scene):i+'-'+w,preview ? .09 : .22,preview&&i ? 1.85 : 1))return
reflectOrbit()
if(i===4)return pointAudio(scene)
if(i===0||i===3){
 bus.jobs=[]
 windowAudio(bus,w,i===3)
 if(i===3)bus.light=homeAudio()
 else{
  const road=recordedBed(bus,'street','tokyoLow',0,bus.glass)
  bus.light=dark=>road.gain.setTargetAtTime(dark?.15:.21,audio.currentTime,.38)
 }
 bus.light(night)
 bus.snow=recordedBed(bus,'snowfall',i===3?'roomSnow':'tokyoSnow',w===2?.16:0,bus.glass)
 return
}
landscapeAudio(bus,i,w,night)
}
// A new seasonal mix may have different sources. Keep the previous bus
// alive through the dissolve, but never past a pause or departure.
const fadingMixes=new Map()
function releaseMix(old){
 clearTimeout(fadingMixes.get(old))
 fadingMixes.delete(old)
 old.jobs?.forEach(clearTimeout)
 old.study?.stop()
 const now=audio.currentTime
 old.gain.cancelScheduledValues(now)
 old.gain.setTargetAtTime(0,now,.08)
 old.sources.forEach(s=>s.stop(now+.4))
 setTimeout(()=>old.disconnect(),550)
}
function stopSound(){
 foley.clear()
 if(bus){releaseMix(bus);bus=null}
 for(const old of fadingMixes.keys())releaseMix(old)
}
function fadeSeasonSound(previous){
 const now=audio.currentTime
 if(bus){
  bus.gain.cancelScheduledValues(now)
  bus.gain.value=0
  conditionGain(bus.gain,1,now)
 }
 previous.jobs?.forEach(clearTimeout)
 conditionGain(previous.gain,0,now)
 fadingMixes.set(previous,setTimeout(()=>releaseMix(previous),conditionMs+50))
}
// @end-recipient
const orbitButton=$('orbitSound')
orbitButton.append(soundToggle.querySelector('svg').cloneNode(true))

function reflectOrbit(){
 const playing=!!bus&&audio.state==='running'&&!muted&&+vol.value>0
 orbitButton.setAttribute('aria-pressed',String(!!playing))
 orbitButton.title=playing?'关闭声音':'开启声音'
 previewHint()
}
function playOrbit(){
 if(player.residence)return
 if(muted||!+vol.value||document.hidden||!window.AudioContext){
  stopSound();reflectOrbit();return
 }
 if(!startMix('orbit',.65)){reflectOrbit();return}
 // Slowly sweep resonances through independent noise streams, without a beat.
 for(const [hz,q,depth,rate,gain,pan] of [
  [92,2.5,19,.037,.48,0],[205,5,48,.023,.23,-.32],[780,12,320,.016,.046,.48]
 ]){
  const stream=audio.createBufferSource(),filter=audio.createBiquadFilter()
  const drift=soundCurve(stream,.25/rate),range=audio.createGain()
  const level=audio.createGain(),position=audio.createStereoPanner()
  stream.buffer=noise;stream.loop=true;stream.playbackRate.value=1+pan*.23
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
  range.gain.value=depth
  drift.connect(range).connect(filter.frequency)
  level.gain.value=gain;position.pan.value=pan
  stream.connect(livingLayer('air',stream,filter));filter.connect(level).connect(position).connect(bus)
  stream.start();bus.sources.push(stream)
 }
 reflectOrbit()
}
orbitButton.onclick=()=>{
 muted=orbitButton.getAttribute('aria-pressed')==='true'
 endPreview(false)
 if(!muted&&!+vol.value){vol.value=vol.defaultValue;vol.oninput()}
 playOrbit()
}
// Only the initial, blocked orbit mix gets a wake gesture. Later suspensions
// (backgrounding, muting, preview changes) must never dim the page again.
function offerWake(){
 if(document.hidden){
  document.addEventListener('visibilitychange',offerWake,{once:true})
  return
 }
 if(audio?.state!=='suspended'||!bus||muted||!+vol.value||state||box.open)return
 const veil=document.createElement('div'),guide=document.createElement('button')
 veil.id='wakeVeil'
 veil.setAttribute('aria-hidden','true')
 guide.id='wakeGuide'
 guide.innerHTML='<i aria-hidden="true"></i>轻触，唤醒世界'
 guide.setAttribute('aria-label','轻触，唤醒世界，开启声音')
 const line=globePage.querySelector('.soundLine')
 const events=new AbortController()
 const options={capture:true,signal:events.signal}
 let origin,frame
 function restorePins(){
  clearWakeArea=null
  for(const pin of earth.querySelectorAll('.wakeCovered'))pin.classList.remove('wakeCovered')
 }
 function position(){
  restorePins()
  guide.classList.remove('compact','onGlobe')
  const page=globePage.getBoundingClientRect()
  const globe=earth.getBoundingClientRect()
  const stacked=Math.abs(globe.left+globe.width/2-innerWidth/2)<2
  let x=innerWidth/2,y=innerHeight/2
  if(stacked){
   // Keep the prompt anchored even when saved places change. Short screens
   // need clearance above the two buttons directly below the globe.
   line.classList.remove('wakeCompact')
   guide.classList.add('compact','onGlobe')
   const w=guide.offsetWidth/2,h=guide.offsetHeight/2
   y=Math.min(y,globe.bottom-h)
   clearWakeArea=(pins,names)=>{
    const a=x-globe.left,b=y-globe.top
    pins.forEach(({el,x,y},i)=>{
     const name=names[i]
     const overlap=Math.abs(x-a)<w+22&&Math.abs(y-b)<h+22
     const label=name&&Math.abs(name.x-a)<w+name.half&&Math.abs(name.y-b)<h+12
     el.classList.toggle('wakeCovered',!!(overlap||label))
    })
   }
  }else{
   const left=Math.max(...['.intro','.homeActions'].map(selector=>
    globePage.querySelector(selector).getBoundingClientRect().right))
   const half=guide.offsetWidth/2+12
   const compact=globe.left-left<2*half
   line.classList.toggle('wakeCompact',compact)
   guide.classList.toggle('compact',compact)
   const r=line.getBoundingClientRect()
   x=compact?r.left+r.width/2:Math.max(left+half,Math.min(x,globe.left-half))
   if(compact)y=r.top+r.height/2
  }
  guide.style.left=x-page.left+'px'
  guide.style.top=y-page.top+'px'
 }
 function finish(){
  restorePins()
  events.abort()
  cancelAnimationFrame(frame)
  guide.remove()
  line.classList.remove('wakeCompact')
  veil.remove()
 }
 function remember(e){
  if(frame||e.isPrimary===false||e.button>0||e.key==='Tab'||e.key==='Escape')return
  if(e.type==='keydown'||(e.type==='click'&&!e.detail)){
   const r=(e.target===document.body?guide:e.target).getBoundingClientRect()
   origin=[r.left+r.width/2,r.top+r.height/2]
  }else origin=[e.clientX,e.clientY]
 }
 function reveal(){
  if(audio.state!=='running'||frame)return
  if(document.activeElement===guide)orbitButton.focus({preventScroll:true})
  if(!origin||reduce||document.hidden)return finish()
  restorePins()
  guide.remove()
  line.classList.remove('wakeCompact')
  const [x,y]=origin
  const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+80
  veil.style.setProperty('--centerWave',x+'px '+y+'px')
  // Offset only the narrow crest. Browsers without SVG backdrop filters
  // still get both highlights and the radial colour reveal.
  veil.innerHTML='<svg width="0" height="0"><filter id="waveLens"><feOffset dx="2" dy="2"/></filter></svg><i></i>'
  veil.style.setProperty('--waveX',x+'px')
  veil.style.setProperty('--waveY',y+'px')
  veil.classList.add('rippling')
  const start=performance.now()
  function advance(now){
   const t=Math.min(1,Math.max(0,now-start)/1280)
   if(t===1||reduce||document.hidden)return finish()
   veil.style.setProperty('--wave',radius*(1-Math.pow(1-t,1.55))+'px')
   frame=requestAnimationFrame(advance)
  }
  advance(start)
 }
 globePage.append(veil,guide)
 position()
 if(clearWakeArea&&pixels)draw()
 window.addEventListener('resize',()=>frame?finish():position(),options)
 for(const type of ['pointerdown','pointerup','keydown','click'])document.addEventListener(type,remember,options)
 audio.addEventListener('statechange',reveal,options)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&frame)finish()},options)
}
function unlockAudio(e){
 if(audio?.state!=='suspended'||orbitButton.contains(e.target))return
 audio.resume().catch(()=>{})
}
for(const event of ['pointerdown','pointerup','keydown','click'])document.addEventListener(event,unlockAudio,true)
document.addEventListener('visibilitychange',()=>{
 if(player.residence){
  if(document.hidden){if(!longListen?.active)stopSound()}
  else if(!bus)player.residence.sound()
  return
 }
 if(state?.[0]===4){
  if(document.hidden){if(!longListen?.active)stopSound()}
  else if(!bus&&!muted&&+vol.value)listen(4,state[2],state[1],state)
  return
 }
 if(state||(box.open&&($('join')||$('pointForm'))))return
 if(document.hidden)endPreview(false)
 if(document.hidden||!bus)playOrbit()
})
// @recipient
let openControl=null,windowAvailable=false,longListen
function showControl(toggle){
 openControl=toggle
 windowToggle.hidden=!windowAvailable
 soundBar.hidden=toggle!==soundToggle
 pane.hidden=!windowAvailable||toggle!==windowToggle
 // A panel may still be fading out after its logical close.
 soundBar.inert=soundBar.hidden
 pane.inert=pane.hidden
 for(const button of [soundToggle,windowToggle])button.setAttribute('aria-expanded',String(toggle===button))
}
showControl(null)
for(const button of [companions,windowToggle,look]){
 button.onpointerenter=button.onfocus=()=>{
  button.dataset.hint=button.getAttribute('aria-label')||button.textContent
 }
}
for(const button of [soundToggle,windowToggle])button.onclick=e=>{
 showControl(openControl===button?null:button)
 if(openControl&&!e.detail)(button===windowToggle?slide:play).focus()
}
function dismissControl(e){
 // WebKit can focus the enclosing section between pointerdown and button click.
 if(longListen?.active||e.type==='focusin'&&e.target===player)return
 if(!openControl||openControl.contains(e.target))return
 const panel=openControl===windowToggle?pane:soundBar
 if(panel.contains(e.target))return
 showControl(null)
 if(e.target===player)e.stopPropagation()
}
player.addEventListener('pointerdown',dismissControl,true)
player.addEventListener('focusin',dismissControl)
function updateSpeaker(){soundToggle.classList.toggle('off',muted||+vol.value===0)}
vol.oninput=()=>{
 if(!+vol.value)foley.clear()
 updateSpeaker()
 volumeValue.textContent=vol.value+'%'
 vol.style.setProperty('--level',vol.value+'%')
 // A silent tab can return without a point mix. Respect an explicit pause.
 if(state?.[0]===4&&!muted&&!bus&&+vol.value&&!document.hidden){
  if(player.residence)player.residence.sound()
  else listen(4,state[2],state[1],state)
 }
 if(master)master.gain.setTargetAtTime(vol.value/100,audio.currentTime,.025)
}
// @end-recipient
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('else'+k))??f}catch{return f}}
const save=(k,v)=>{try{localStorage.setItem('else'+k,JSON.stringify(v));return true}catch{return false}}
function valid(s){
 return Array.isArray(s)&&[0,1,2].includes(s[0])&&[0,1].includes(s[1])&&[0,1,2].includes(s[2])&&
 (s.length===3||s.length===4&&s[0]===0&&Number.isInteger(s[3])&&s[3]>0&&s[3]<=100)
}
let skyMode=read('skyMode','preset')
if(!['day','weather','season'].includes(skyMode))skyMode='preset'
let fav=readFavorites(),last=read('last',null),lastPending=false
if(!valid(last))last=decodePoint(last)
if(isProvence(last)){
 if(!read('manor',null))save('manor',encodePoint(last))
 last=null
}
syncMemoryPins()
// @recipient
function notify(message){
 notice.textContent=message;notice.hidden=false;clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>notice.hidden=true,3000)
}
// @end-recipient
function resumeRow(){
if(!last)return
let r=$('recent')||document.createElement('button');r.id='recent';r.className='row';r.textContent='↺  继续 · '+sceneName(last);bindDestination(r,()=>last,true);list.prepend(r)}
resumeRow()
let hintSeen=read('immersionHint',false),hintTimer,returnFocus
function dismissHint(){
 clearTimeout(hintTimer)
 immersionHint.hidden=true
}
function revealPlayer(){
 // Keep the close view through arrival. The return flight starts from the
 // scene and lands at the overview, with oldPose still pointing at the region.
 resetGlobeZoom()
 player.inert=false
 localSession?.tick()
 // Announce the destination without selecting an action. Tab reaches Back first.
 player.focus({preventScroll:true})
 if(!hintSeen){
  hintSeen=true;save('immersionHint',true)
  immersionHint.classList.toggle('above-seat',!!stayKind())
  immersionHint.hidden=false
  immersionHint.textContent='轻点空白处隐藏界面，再点恢复'
  hintTimer=setTimeout(dismissHint,4200)
 }
}
// Keep the selected favorite distinct from a sunny snapshot at the same place.
let fallbackFavorite
function favoriteScene(){
 if(fallbackFavorite&&String(state)===fallbackFavorite.playing)return fallbackFavorite.saved
 return state
}
async function enter(s,from,sun,mode='preset',suggested=false,arrivalRain){
 if(!player.residence&&isProvence(s)){
  if(box.open)box.close()
  return $('soloStay').openStay()
 }
 syncPreviewSeason(s)
 const requested=s
 s=compatibleScene(s)
 fallbackFavorite=s!==requested&&fav.includes(requested)?{playing:String(s),saved:requested}:null
finishZoom();stopSpin();drag=null
document.querySelector('main').inert=true
// At close range let the point preview fade over the start of the flight.
if(box.open){
 box.close()
 if(!reduce&&!(globeZoom>1&&s[0]===4))await Promise.allSettled(box.getAnimations().map(a=>a.finished))
}
origin=from||saved;oldPose=pose
notice.textContent=''
resetLook();player.classList.toggle("landscape",s[0]!==0);grip.hidden=!hasWindow(s[0])
state=[...s]
if(player.residence)stopLocalTime()
else startLocalTime(state,sun,mode,arrivalRain)
scheduleGlobe()
// Only this departure owns the hint. Reopening a saved suggestion is direct.
if(suggested&&!reduce&&s[0]===4&&!unlocated(s)){markedPoint=state;draw()}
player.inert=!reduce
weatherFade=null;weatherLevels=weatherTarget(s[2])
if(audition){
 endPreview(false)
 if(!bus||bus.key!==(player.residence?.key??(s[0]===4?pointKey(s):s[0]+'-'+s[2])))stopSound()
 else{
  bus.gain.setTargetAtTime(1,audio.currentTime,.18)
  if(!s[0])tune()
 }
}
document.body.classList.add('inside')
player.hidden=false
// Only the two heavy window/reader scenes benefited in repeated mobile runs.
const staged=!reduce&&mobileViewport.matches&&(s[0]===0||s[0]===1)
render(staged)
if(!reduce)flyScene(false,staged)
else{foley.rest();if(origin!==$('pointEntry')||suggested)foley.locate();revealPlayer()}
}
// @recipient
slide.oninput=()=>{if(windowDrag?.control===slide){slide.value=state[3]||0;return}stopGlide();moveWindow(+slide.value)}
slide.onchange=remember
// @end-recipient
function remember(){
 if(player.residence)return
 if(!state||state[0]===3||unlocated(state)||(!lastPending&&String(last)===String(state)))return
 last=[...state]
 if(isProvence(last))save('manor',encodePoint(last))
 lastPending=!save('last',last[0]===4?encodePoint(last):last)
 if(lastPending)notify('浏览器未能保存进度，仅本次有效')
}
function reflect(){
 if(player.residence)return player.residence.reflectStay()
 const key=String(favoriteScene())
 const liked=fav.some(s=>String(s)===key)
 heart.dataset.hint=liked?'取消收藏':'收藏'
 heart.setAttribute('aria-pressed',liked)
 if(hasWindow(state[0]))positionWindow()
}
companions.onclick=()=>{
 toggleCompanion();resumeScene();foley.touch()
 companions.classList.toggle('show-person',!companionOn)
 companions.dataset.hint=companions.querySelector('span').textContent=companionOn?'隐藏人物':'显示人物'
 paint()
}
// @recipient
look.onclick=()=>state[0]===4?(typeof isProvence==='function'&&isProvence(state)?manorPanel():switchRoomView()):state[0]?shiftLook():panToSofa()
function sceneCaption(){
 return credit.textContent+'　/　'+light.textContent+'　·　'+sky.textContent
}
// Avoid resubmitting a large data URL for a volume, pause or weather change.
let activePlate
function showPlate(im){
 if(activePlate===im)return
 activePlate=im
 view.style.backgroundImage=im?'url("'+im.src+'")':'none'
}
// The completed exposure can be the original one after a reversal.
function showPointPlate(){
 pointPlate(homeBase,state)
 homeBase.dataset.plate=String([state[1],...state.slice(4)])
}
function render(deferPaint=false){
if(player.residence)return player.residence.render()
sizeEffects()
const activeDusk=view.querySelector(".dusk")
if(look.hasAttribute('aria-haspopup')){
 look.removeAttribute('aria-haspopup')
 look.removeAttribute('aria-label')
}
let [i,n,w]=state
player.classList.toggle("village",i===2)
companions.hidden=!profile.activeId||i!==1||!profile.actors[1]
heart.hidden=i===3||unlocated(state)
invite.hidden=false
homeBase.hidden=i<3
if(i!==4)player.classList.remove("has-room")
if(i===4){
 if(typeof syncRoomLook==="function")syncRoomLook()
 showPlate(null)
 if(!activeDusk&&homeBase.dataset.plate!==String([n,...state.slice(4)]))showPointPlate()
}else if(i===3){
 delete homeBase.dataset.plate
 showPlate(null)
 if(!activeDusk)drawRoom(homeBase,n)
}
else if(i!==0){
 if(!activeDusk)showPlate(plate(state))
 aim()
}
windowAvailable=hasWindow(i);showControl(openControl);slide.value=state[3]||0;amount.textContent=slide.value+'%'
if(i===0){
 view.style.backgroundSize='cover'
 if(!activeDusk)showPlate(plate(state))
 frameCity()
}
if(i===4){
 credit.textContent=unlocated(state)?'共享声景 · 未附地点':pointCoords(state)
}else if(i!==3){
 const [,region,lon,lat]=data[i]
 const coords=document.createElement('span')
 coords.className='coordinates'
 coords.textContent='  ·  '+Math.abs(lat)+'°'+(lat<0?'S':'N')+'  '+Math.abs(lon)+'°'+(lon<0?'W':'E')
 coords.title='地球仪上的场景参考坐标'
 credit.replaceChildren(region.split(' · ')[0],coords)
}
const reference=i===4&&!unlocated(state)?pointReference(state):null
if(i===4)place.textContent=reference?.[0]||pointName(state)
else if(i===3)place.textContent=data[i][0]
const distance=reference?.[1]
if(distance)place.dataset.distance=distance
else delete place.dataset.distance
credit.title=i===4?'本地模拟 · 非实时实景':i===0?'AI 构景 · 采样混音':'AI 构景 · 合成声景'
sky.removeAttribute('aria-description')
light.textContent=typeof isProvence==='function'&&isProvence(state)?manorHours[manorHour(state)]:n?'夜晚':'白昼'
sky.textContent=['晴朗','下雨','下雪'][w]
light.dataset.icon=n?'moon':'sun'
sky.dataset.icon=['clear','rain','snow'][w]
light.setAttribute('aria-label',light.textContent+'，切换到'+(n?'白昼':'夜晚'))
updateWeatherButton(state,sky.textContent)
localSession?.describeSky()
if(i===4&&!window.AudioContext&&!muted){muted=true;notify('声音不可用，可以继续欣赏画面')}
play.textContent=muted?'播放':'暂停'
play.classList.toggle('paused',muted)
updateSpeaker()
reflect()
if(!muted&&i!==4&&hasWindow(i)&&bus?.glass&&bus.key.startsWith(i+'-')){
 if(bus.key!==i+'-'+w){
  bus.key=i+'-'+w
  syncWeatherSound()
 }
 bus.light?.(n)
 if(bus.failed)credit.title='部分环境录音载入失败，请重新播放'
}else if(!muted&&i&&bus?.mix&&(i===4?bus.key===pointKey(state):bus.key.startsWith(i+'-')))bus.mix(w,n,weatherLevels)
else if(!muted)listen(i,w,n)
else stopSound()
if(activeDusk)view.style.backgroundImage=activeDusk.base
remember()
if(!deferPaint)paint()
resumeScene()
}
// Sample the same exposure as the outgoing plate, including on reversal.
function nightLevel(){
 const layer=view.querySelector('.dusk')
 if(!layer)return state[1]
 const opacity=Number(getComputedStyle(layer).opacity)
 return layer.fromNight?opacity:1-opacity
}
function syncDuskCamera(){
 for(const old of view.querySelectorAll('.seasonCover')){
  old.style.backgroundPosition=view.style.backgroundPosition
  old.style.backgroundSize=view.style.backgroundSize
 }
 const layer=view.querySelector('.dusk')
 if(!layer)return
 layer.style.backgroundPosition=view.style.backgroundPosition
 layer.style.backgroundSize=view.style.backgroundSize
}
function clearDusk(keepSeasons=false){
 if(!keepSeasons)for(const old of view.querySelectorAll('.seasonCover')){
  old.getAnimations().forEach(a=>a.cancel())
  old.remove()
 }
 const layer=view.querySelector('.dusk')
 if(layer){
  activePlate=undefined
  view.style.backgroundImage=layer.getAnimations()[0]?.playbackRate<0?layer.style.backgroundImage:layer.base
  layer.getAnimations().forEach(a=>a.cancel())
  layer.remove()
  if(state?.[0]===3)drawRoom(homeBase,state[1])
  if(state?.[0]===4)showPointPlate()
 }
}
// Keep the outgoing plate above the new background, below live effects.
// On another tap the older exposures finish above this one, never flashing
// the partially decoded destination or starting a queue of transitions.
function holdSeason(){
 if(reduce||document.hidden||longListen?.active)return
 const cover=document.createElement('div')
 cover.className='seasonCover'
 Object.assign(cover.style,{position:'absolute',inset:0,pointerEvents:'none'})
 if(state[0]<3){
  Object.assign(cover.style,{backgroundImage:view.style.backgroundImage,
   backgroundPosition:view.style.backgroundPosition,backgroundSize:view.style.backgroundSize})
 }else{
  const canvas=document.createElement('canvas')
  canvas.width=homeBase.width;canvas.height=homeBase.height
  const c=canvas.getContext('2d')
  c.drawImage(homeBase,0,0)
  if(homeBase.weatherCover){
   c.globalAlpha=Number(getComputedStyle(homeBase.weatherCover).opacity)
   c.drawImage(homeBase.weatherCover,0,0)
  }
  cover.append(canvas)
 }
 const dusk=view.querySelector('.dusk')
 if(dusk){
  const overlay=dusk.cloneNode(false),style=getComputedStyle(dusk)
  overlay.className=''
  overlay.style.opacity=style.opacity
  overlay.style.filter=style.filter
  if(dusk.firstElementChild){
   const canvas=dusk.firstElementChild.cloneNode()
   canvas.getContext('2d').drawImage(dusk.firstElementChild,0,0)
   overlay.append(canvas)
  }
  cover.append(overlay)
 }
 homeBase.after(cover)
 return ()=>{
  const fade=()=>{
   if(!cover.isConnected)return
   const animation=cover.animate([{opacity:1},{opacity:0}],{duration:conditionMs,easing:conditionCurve,fill:'both'})
   animation.onfinish=()=>cover.remove()
  }
  if(activePlate&&!activePlate.complete)activePlate.decode().then(fade,fade)
  else fade()
 }
}
function nextCondition(options,current){
 const keys=Object.keys(options)
 return keys[(keys.indexOf(current)+1)%keys.length]
}
light.onclick=()=>{
 if(player.residence)return player.residence.changeCondition(light)
 if(light.disabled)return
 foley.touch()
 localSession?.override('light')
 switchLight()
}
// A late forecast belongs to the incoming exposure, even after a reversal.
function drawDuskPlate(layer,night){
 const scene=[...state]
 scene[1]=night
 scene[2]=layer.weather[night]
 pointPlate(night===layer.fromNight?layer.firstElementChild:homeBase,scene,night)
}
function updateDuskWeather(layer){
 layer.weather[state[1]]=state[2]
 drawDuskPlate(layer,state[1])
}
function switchLight(fromWeather=state[2]){
 clearWeatherCover()
 const previous=view.querySelector('.dusk')
 const fade=previous?.getAnimations()[0]
 const old=view.style.backgroundImage
 if(typeof isProvence==='function'&&isProvence(state)&&state[10])state[10]=0
 state[1]^=1;render()
 if(reduce||longListen?.active)return
 if(fade){
  // Reverse the same exposure curve, keeping the two plates in place.
  if(state[0]===4)updateDuskWeather(previous)
  fade.reverse()
  view.style.backgroundImage=previous.base
  return
 }
 const layer=document.createElement('div')
 layer.className='dusk';layer.fromNight=1-state[1];layer.base=view.style.backgroundImage
 Object.assign(layer.style,{position:'absolute',inset:0,backgroundImage:old,
  backgroundSize:view.style.backgroundSize,backgroundPosition:view.style.backgroundPosition})
 if(state[0]>=3){
  const prior=document.createElement('canvas')
  layer.append(prior)
  if(state[0]===4){
   layer.weather=[state[2],state[2]]
   layer.weather[layer.fromNight]=fromWeather
   drawDuskPlate(layer,layer.fromNight)
  }else drawRoom(prior,1-state[1])
 }
 fx.before(layer)
 const transition=layer.animate([
  {opacity:1,filter:'none'},
  {filter:state[1]?'brightness(.81) sepia(.15)':'brightness(1.12) sepia(.1)',offset:.34},
  {filter:state[1]?'brightness(.56)':'brightness(1.22)',offset:.75},
  {opacity:0,filter:'none'}
 ],{duration:conditionMs,easing:conditionCurve,fill:'both'})
 paint();resumeScene()
 transition.onfinish=()=>{
  if(!layer.isConnected)return
  activePlate=undefined
  view.style.backgroundImage=transition.playbackRate<0?layer.style.backgroundImage:layer.base
  layer.remove()
  if(state?.[0]===3)drawRoom(homeBase,state[1])
  if(state?.[0]===4)showPointPlate()
  paint()
 }
}
// State records the selection immediately for controls, cards and invitations.
// Live effects keep their current weights when another weather is selected.
const weatherTarget=w=>[0,1,2].map(i=>Number(i===w))
let weatherLevels=weatherTarget(0),weatherFade=null
function syncWeatherSound(){
 if(!bus||!state||!bus.key.startsWith(state[0]+'-'))return
 const [,rain,snow]=weatherLevels
 if(bus.glass){
  const now=audio.currentTime
  bus.rainLevel=rain
  bus.rain.gain.setTargetAtTime(rain,now,.055)
  bus.snow.gain.setTargetAtTime(.16*snow,now,.055)
  bus.near.gain.setTargetAtTime(.42*(1-aperture())*rain,now,.055)
 }else bus.mix?.(state[2],state[1],weatherLevels)
}
function finishWeather(){
 weatherFade=null
 weatherLevels=weatherTarget(state[2])
 syncWeatherSound()
}
function advanceWeather(){
 if(!weatherFade)return
 const {start,from,to}=weatherFade
 const u=(performance.now()-start)/conditionMs
 if(u>=1)return finishWeather()
 const mix=u*u*(3-2*u)
 weatherLevels=from.map((v,i)=>v+(to[i]-v)*mix)
 syncWeatherSound()
}
sky.onclick=()=>{
 if(player.residence)return player.residence.changeCondition(sky)
 if(sky.disabled)return
 foley.touch()
 localSession?.override('weather')
 setWeather(nextWeather(state))
 render()
}
function clearWeatherCover(){
 if(typeof stopWalk==="function")stopWalk()
 const cover=homeBase.weatherCover
 if(!cover)return
 cover.getAnimations().forEach(a=>a.cancel())
 cover.remove()
 delete homeBase.weatherCover
}
function changePointWeather(){
 const dusk=view.querySelector('.dusk')
 if(!reduce&&!longListen?.active&&!dusk&&homeBase.width){
  // Flatten the visible blend before retargeting a rapid rain → snow → clear change.
  const cover=document.createElement('canvas'),old=homeBase.weatherCover
  cover.width=homeBase.width;cover.height=homeBase.height
  const c=cover.getContext('2d')
  c.drawImage(homeBase,0,0)
  if(old){
   c.globalAlpha=Number(getComputedStyle(old).opacity)
   c.drawImage(old,0,0)
   clearWeatherCover()
  }
  homeBase.after(cover)
  homeBase.weatherCover=cover
  const fade=cover.animate([{opacity:1},{opacity:0}],{duration:conditionMs,easing:conditionCurve,fill:'both'})
  fade.onfinish=()=>{if(homeBase.weatherCover===cover)clearWeatherCover()}
 }
 if(dusk)updateDuskWeather(dusk)
 else pointPlate(homeBase,state)
}
function setWeather(value){
 if(!allowsWeather(state,value))return
 advanceWeather()
 const oldWeather=state[2]
 state[2]=value
 if(state[0]===4&&oldWeather!==value&&plateWeather(pointLook(state),oldWeather||value))changePointWeather()
 if(reduce||longListen?.active)finishWeather()
 else weatherFade={start:performance.now(),from:weatherLevels,to:weatherTarget(state[2])}
}
play.onclick=()=>{muted=!muted;render()}
// @end-recipient
back.onclick=()=>{
 longListen.reset()
 showControl(null)
 if(trip)return trip.finish()
 stopLocalTime()
 remember();resumeRow()
 if(!reduce){clearDusk();cancelDrag();stopGlide();flyScene(true)}
 else leavePlace()
}
function leavePlace(){
player.residence?.close()
dismissHint()
document.body.classList.remove('panning')
player.inert=false
resetLook();clearDusk();cancelDrag();stopGlide()
for(const el of [player,view,earth])for(const a of el.getAnimations())a.cancel()
if(state[0]===4){
 markedPoint=null;pointMarker.hidden=true;delete homeBase.dataset.plate
 clearWeatherCover()
 releasePointArt()
}
if(state[0]===3||state[0]===4){
 // Both scenes use this canvas. Reset the room transform even at equal sizes.
 delete homeBase.roomVersion
 homeBase.width=homeBase.height=1
}
pose=oldPose;draw()
weatherFade=null
document.querySelector('main').inert=false;playOrbit();document.body.classList.remove('inside');player.hidden=true
const focusTarget=origin.isConnected&&!origin.hidden?origin:saved
restoreButtonFocus(focusTarget)
state=null;scheduleGlobe();if(location.hash)location.hash=''}
function refreshFavorites(){
 fav=readFavorites()
 syncMemoryPins()
 if(state)reflect()
 else draw()
 if(box.open&&box.querySelector('[data-memories]')){
  const focused=document.activeElement
  const stayKey=focused.dataset.stay
  const key=focused.dataset.snapshot
  const scroll=box.scrollTop
  showMemories()
  box.scrollTop=scroll
  const target=stayKey?[...box.querySelectorAll('[data-stay]')].find(b=>b.dataset.stay===stayKey):key?[...box.querySelectorAll('[data-snapshot]')].find(b=>b.dataset.snapshot===key):$(focused.id)
  restoreButtonFocus(target||box.querySelector('.closeDialog'))
 }
}
window.addEventListener('storage',e=>{
 if(e.key===null||e.key==='elsefav'||e.key==='elsepoints')refreshFavorites()
})
heart.onclick=async()=>{
 if(player.residence)return player.residence.toggleStay()
 if(!state||unlocated(state))return
 const scene=[...favoriteScene()],add=!fav.some(s=>String(s)===String(scene))
 const update=()=>writeFavorite(scene,add)
 let ok
 try{
  ok=navigator.locks?await navigator.locks.request('elsewhere-favorites',update):update()
 }catch{ok=false}
 if(!ok)return notify('无法更新收藏，请允许浏览器存储')
 foley.touch(add?910:540,.16,7,.052)
 refreshFavorites()
}
// Native dialogs restore focus before firing close. Esc dismisses a pointer
// interaction without turning it into keyboard navigation.
// @recipient
let dialogActive=false
// The keyboard can shrink only the visual viewport. Keep native pinch zoom
// and user scrolling intact; reveal a field only on focus or a size change.
let fieldFrame=0
function fitDialogField(){
 if(fieldFrame||!box.open)return
 fieldFrame=requestAnimationFrame(()=>{
  fieldFrame=0
  const field=document.activeElement,v=window.visualViewport
  const editing=box.contains(field)&&field.matches('input:not([type=checkbox],[type=range],[type=file]),textarea')
  const inset=v&&v.scale===1&&innerHeight-v.height>1
  if(box.open&&!inset)box.removeAttribute('data-keyboard')
  if(!box.open||!editing||v&&v.scale!==1)return
  if(inset){
   box.dataset.keyboard=''
   box.style.setProperty('--keyboard-top',v.offsetTop+'px')
   box.style.setProperty('--keyboard-height',v.height+'px')
  }
  field.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 })
}
box.addEventListener('focusin',fitDialogField)
window.addEventListener('resize',fitDialogField)
window.visualViewport?.addEventListener('resize',fitDialogField)
function stayShortcut(e){
 return player.residence&&!player.inert&&!box.open&&!trip&&!e.isComposing&&!longListen?.active&&
  e.target!==vol&&(e.key==='ArrowLeft'||e.key==='ArrowRight')
}
document.addEventListener('pointerdown',()=>box.toggleAttribute('data-pointer',true),true)
document.addEventListener('keydown',e=>{
 // Moving the camera doesn't turn a pointer-opened session into Tab navigation.
 if((e.key==='Escape'&&box.open)||stayShortcut(e))return
 if(e.key==='Tab'||e.key.startsWith('Arrow')||e.key==='Enter'||e.key===' '||e.target.matches?.('select')){
  box.removeAttribute('data-pointer')
  document.activeElement?.removeAttribute('data-dialog-return')
 }
},true)
function markPointerReturn(button){
 if(!box.hasAttribute('data-pointer')||document.activeElement!==button)return
 if(button.matches('[data-hint]:hover,#discover button:hover,#dreamAll')&&!button.hasAttribute('data-quiet-hover')){
  button.setAttribute('data-quiet-hover','')
  button.addEventListener('pointerleave',()=>button.removeAttribute('data-quiet-hover'),{once:true})
 }
 if(button.hasAttribute('data-dialog-return'))return
 button.setAttribute('data-dialog-return','')
 button.addEventListener('blur',()=>button.removeAttribute('data-dialog-return'),{once:true})
}
function restoreButtonFocus(button){
 button.focus({preventScroll:true})
 markPointerReturn(button)
}
document.addEventListener('focusin',e=>{
 if(dialogActive&&!box.open&&e.target.matches('main button,#player button,#reopen'))markPointerReturn(e.target)
},true)
// Native close restores focus immediately. CSS keeps the last layout visible
// until opacity finishes. Cancellation (rapid reopen) also releases the old view.
function afterDialogFade(dispose){
 const fades=box.open?[]:box.getAnimations().filter(a=>a.transitionProperty==='opacity')
 if(fades.length)Promise.allSettled(fades.map(a=>a.finished)).then(dispose)
 else dispose()
}
box.addEventListener('close',()=>{
 if(!box.open&&box.hasAttribute('data-keyboard'))afterDialogFade(()=>{
  if(!box.open)box.removeAttribute('data-keyboard')
 })
 // A closing handler can restore a more precise target or reopen the dialog.
 queueMicrotask(()=>{dialogActive=box.open})
})
// A native dialog retargets backdrop clicks to the dialog itself. Padding,
// drags across an edge and clicks belonging to an earlier view are not exits.
let backdropPress=null
function onBackdrop(e){
 if(e.target!==box||!box.open||box.inert)return false
 const r=box.getBoundingClientRect()
 return e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom
}
box.addEventListener('pointerdown',e=>{
 backdropPress=e.isPrimary&&e.button===0&&onBackdrop(e)?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
},true)
box.addEventListener('pointercancel',()=>{backdropPress=null},true)
box.addEventListener('pointermove',e=>{
 const start=backdropPress
 if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)backdropPress=null
},true)
box.addEventListener('pointerup',e=>{
 if(!onBackdrop(e)||e.pointerId!==backdropPress?.id)backdropPress=null
},true)
box.addEventListener('click',e=>{
 const start=backdropPress
 backdropPress=null
 if(!onBackdrop(e))return
 e.stopImmediatePropagation()
 if(!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)return
 // Run the same cancel handlers as Escape, including nested views and save locks.
 if(box.requestClose)box.requestClose()
 else if(box.dispatchEvent(new Event('cancel',{cancelable:true})))box.close()
},true)
const actionPaths={
 '手写':'M15 5l2-2a2 2 0 0 1 3 3l-2 2M15 5 4 16l-1 5 5-1L18 8z',
 '打字':'M2 5h20v14H2zM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
 '清空':'m3 14 10-11 8 7-9 10H9zM8 9l8 7M9 20h12',
 '删除人物':'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 '缩回全景':'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
 '跳过':'M5 5v14l11-7zM19 5v14',
 '复制链接':'M9 9h11v12H9zM15 6V3H4v12h2',
 '风':'M2 9h12a3 3 0 1 0-3-3M4 13h15a2.5 2.5 0 1 0-2.5-2.5M7 17h6a2.5 2.5 0 1 1-2.5 2.5',
 '关闭':'M6 6l12 12M18 6 6 18','返回':'M20 12H4m7-7-7 7 7 7','收起':'m5 9 7 7 7-7',
 '换一组':'M3 6h2c5 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-3.5M14 9c1-2 3-3 4-3h3m-3-3 3 3-3 3',
 '重试':'M20 11a8 8 0 1 0-2 6M20 5v6h-6',
 '分享':'M12 15V3m-4 4 4-4 4 4M7 10H4v11h16V10h-3',
 '保存 MP4':'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5'
}
function actionIcon(label){
 return '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+actionPaths[label]+'"/></svg>'
}
function iconButton(button,label){
 button.title=label
 button.setAttribute('aria-label',label)
 button.innerHTML=actionIcon(label)
}

// Keep visible labels where space permits and a stable accessible name at any width.
function compactAction(button,label,symbol=label){
 if(!button)return
 button.classList.add('compactAction')
 button.title=label
 button.setAttribute('aria-label',label)
 button.innerHTML=actionIcon(symbol)
 button.append(label)
}
compactAction($('skipTrip'),'跳过')
compactAction($('homeEdit'),'更改位置','手写')
compactAction($('overview'),'缩回全景')
// Only user dismissals need a guard. Successful form submissions call close directly.
let draftChecks=[]
function confirmDiscard(message,discard,keep){
 if(document.getElementById('discardDialog'))return
 const prompt=document.createElement('dialog')
 prompt.id='discardDialog'
 prompt.setAttribute('aria-labelledby','discardHeading')
 prompt.setAttribute('aria-describedby','discardReason')
 prompt.innerHTML='<h3 id="discardHeading">放弃当前内容？</h3><p id="discardReason"></p><div><button autofocus>继续编辑</button><button value="discard">放弃并退出</button></div>'
 prompt.querySelector('p').textContent=message
 const [stay,exit]=prompt.querySelectorAll('button')
 if(message.includes('录制'))stay.textContent='留在这里'
 stay.onclick=()=>prompt.close()
 exit.onclick=()=>prompt.close('discard')
 prompt.onclose=()=>{
  prompt.remove()
  if(!box.open)return
  if(prompt.returnValue==='discard')discard()
  else keep?.()
 }
 document.body.append(prompt)
 prompt.showModal()
}
function guardDraft(e){
 if(box.inert||e.defaultPrevented||box.querySelector('.journeyPreview'))return
 const message=draftChecks.map(check=>check()).filter(Boolean).join(' ')
 if(!message)return
 e.preventDefault();e.stopImmediatePropagation()
 confirmDiscard(message,()=>box.close())
}
box.addEventListener('cancel',guardDraft,true)
box.addEventListener('click',e=>{if(e.target.closest('.closeDialog'))guardDraft(e)},true)
box.addEventListener('close',()=>{if(!box.open)draftChecks=[]})
function dialog(title,html,{stickyHeader=false}={}){
 draftChecks=[]
 box.removeAttribute('data-keyboard')
 backdropPress=null
 const heading='<button class="closeDialog" onclick="box.close()">关闭</button><h3 id="boxTitle">'+title+'</h3>'
 box.innerHTML=(stickyHeader?'<div class="dialogHead">'+heading+'</div>':heading)+html
 iconButton(box.querySelector('.closeDialog'),'关闭')
 box.showModal()
 dialogActive=true
}
function snapshot(g,W,H,scene=state,t=reduce?0:performance.now()/1000){
 if(scene[0])return landscapeFrame(g,W,H,t,true,scene)
 const im=plate(scene),scale=Math.max(W/im.width,H/im.height)
 g.drawImage(im,(W-im.width*scale)/2,(H-im.height*scale)/2,im.width*scale,im.height*scale)
 tokyoFrame(g,W,H,t,false,scene)
}

function drawSavedPreview(canvas,scene){
 if(scene[0]===4){
  pointPlate(canvas,scene,scene[1],true,()=>
   pointWeather(canvas.getContext('2d'),canvas.width,canvas.height,3,weatherTarget(scene[2])))
  return
 }
 const im=plate(scene)
 function draw(){
  if(canvas.isConnected&&im.naturalWidth)snapshot(canvas.getContext('2d'),canvas.width,canvas.height,scene,3)
 }
 if(im.naturalWidth)draw()
 else im.addEventListener('load',draw,{once:true})
}
// @end-recipient
saved.onclick=()=>showMemories()
document.addEventListener('visibilitychange',()=>{
 if(document.hidden||state)return
 refreshPorch()
 if(last?.[0]===2&&$('recent'))$('recent').textContent='↺  继续 · '+sceneName(last)
 if(box.open)for(const row of box.querySelectorAll('#savedList [data-snapshot]'))row.refreshPreview()
})
function showMemories(group,from=saved){
 refreshPorch()
 if(!box.open)box.addEventListener('close',()=>{
  if(!box.open&&!state&&!document.querySelector('main').inert)releasePointArt()
 },{once:true})
 const stays=group?[]:saved.stayMemories?.()||[]
 dialog(group?(group.length===1?'已收藏':'附近的收藏'):'我的地方',group||last||fav.length||stays.length?'<div id="savedList"></div>':'<div class="emptySaved">选择一个地方，点 ♡ 保存喜欢的时刻。</div>')
 if(!group)box.querySelector('#savedList,.emptySaved').dataset.memories=''
 box.scrollTop=0
 if(stays.length)$('savedList').append(...stays)
 const favorites=new Map(fav.map(s=>[String(s),s]))
 const scenes=group||(last?[last,...fav.filter(s=>String(s)!==String(last))]:fav)
 for(const s of scenes){
  const recent=group?group.length===1:s===last,liked=favorites.has(String(s))
  const b=document.createElement('button')
  b.dataset.snapshot=String(s)
  b.className=recent?'resume':'favorite'
  b.innerHTML='<canvas aria-hidden="true"></canvas><span class="memoryText"><strong></strong><span></span></span><i aria-hidden="true"></i>'
  const canvas=b.querySelector('canvas')
  canvas.width=recent?960:240;canvas.height=recent?540:135
  // Keep the original snapshot, scroll position and focused button intact.
  let calendar
  b.refreshPreview=()=>{
   const month=s[0]===4?climateMonth(s[4],s[5]):climateMonth(data[s[0]][3],data[s[0]][2])
   const key=month+':'+(s[0]===4?flowerPhase(pointLook(s)):'')
   if(calendar===key)return
   calendar=key
   const name=sceneName(s)+(s[7]?' · '+roomViews[s[7]].title:'')
   const playback=compatibleScene(s)
   const detail=(isProvence(s)?manorSeasons[s[9]||0]+manorHours[manorHour(s)]:(s[0]===4?pointCoords(s)+' · ':'')+['白昼','夜晚'][s[1]])+' · '+['晴朗','下雨','下雪'][s[2]]+(playback!==s?'（当前晴朗）':'')+(s[3]?' · 开窗 '+s[3]+'%':'')
   b.querySelector('strong').textContent=name
   const line=b.querySelector('.memoryText span')
   line.textContent=detail
   if(s[0]===4&&!isProvence(s)){
    const coords=document.createElement('span')
    coords.className='memoryCoords'
    coords.textContent=pointCoords(s)
    line.replaceChildren(coords,detail.slice(coords.textContent.length+3))
   }
   b.setAttribute('aria-label',(recent&&!group?'继续':'回到')+' · '+name+' · '+detail+(liked?' · 已收藏':''))
   drawSavedPreview(canvas,playback)
  }
  if(!recent){
   const icon=heart.querySelector('svg').cloneNode(true)
   b.querySelector('i').replaceWith(icon)
  }
  if(recent){
   const status=document.createElement('span')
   status.className='memoryStatus'
   status.textContent=group?(s[0]===4?(naturalShore(s)?'海岸':reviewedLabels[reviewedView(s)]||pointSite(s)[1]):'精选地点'):lastPending?'上次停留 · 仅本次有效':liked?'上次停留 · 已收藏':'上次停留'
   b.append(status)
  }
  b.onclick=()=>enter(s,from)
  $('savedList').append(b)
  b.refreshPreview()
 }
 if(!group&&last?.[0]===4){
  const clear=document.createElement('button')
  clear.id='forgetPoint'
  clear.textContent='清除上次停留，保留收藏'
  clear.onclick=()=>{
   try{localStorage.removeItem('elselast')}
   catch{clear.textContent='无法清除记录，请重试';return}
   last=null;lastPending=false
   $('recent')?.remove()
   saved.onclick()
   restoreButtonFocus(box.querySelector('.closeDialog'))
  }
  box.append(clear)
 }
}
// @recipient
function immerse(){
 if(openControl){restoreButtonFocus(openControl);showControl(null)}
 dismissHint()
 returnFocus=player.contains(document.activeElement)?document.activeElement:back
 cancelDrag();stopGlide();remember()
 player.classList.add('immersed');player.inert=true;view.style.pointerEvents='auto'
}
function show(){player.classList.remove('immersed');player.inert=false;view.style.pointerEvents='none'}
// Only a tap that begins and ends on scenery toggles the controls.
for(const surface of [player,view]){
 let tap=null
 surface.onpointerdown=e=>{
  if(!immersionHint.hidden)dismissHint()
  tap=e.target===surface&&e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY}:null
 }
 surface.onpointermove=e=>{
  if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8)tap=null
 }
 surface.onpointercancel=()=>{tap=null}
 surface.onclick=e=>{
  const valid=tap&&e.target===surface
  tap=null
  if(!valid||!state||trip||box.open||windowDrag||longListen?.active)return
  if(surface===view)show()
  else immerse()
 }
}
document.onkeydown=e=>{
if(trip){
 if(e.key==='Escape'&&!e.repeat){e.preventDefault();trip.finish()}
 if(e.key==='Tab'){
  e.preventDefault()
  $('skipTrip').focus({preventScroll:true})
 }
 return
}
 if(audition&&!box.open&&e.key==='Escape'&&!e.repeat){endPreview();return}
 if(!state&&!box.open&&globeZoom>1&&e.key==='Escape'&&!e.repeat){overview.click();return}
 if(!state||box.open||e.isComposing)return
 if(longListen?.active){
  if(e.key==='Escape'&&!e.repeat){e.preventDefault();longListen.restore()}
  return
 }
 if(e.key==='Escape'&&openControl&&!windowDrag){
  e.preventDefault();restoreButtonFocus(openControl);showControl(null);return
 }
 if(stayShortcut(e)){
  e.preventDefault()
  if(!e.repeat)player.residence.step(e.key==='ArrowLeft'?-1:1)
  return
 }
 const toggle=e.key.toLowerCase()==='i'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat
 if(player.inert){
  if(toggle||e.key==='Escape'||e.key==='Tab'){
   e.preventDefault();show()
   const focusTarget=returnFocus?.getClientRects().length?returnFocus:back
   restoreButtonFocus(focusTarget)
  }
 }else if(toggle&&!windowDrag){e.preventDefault();immerse()}
 else if(e.key==='Escape'&&windowDrag){cancelDrag()}else if(e.key==='Escape'&&state&&!box.open&&!e.repeat)back.click()}
invite.onclick=()=>{
if(!state)return
cancelDrag();stopGlide()
if(player.residence||state[0]===3){
 dialog('分享这一刻',`<div class="share filmOnly"><div class="options">
  ${filmOption()}
  <div class="privacy">短片和录制均不含你的个人形象或定位信息。</div>
 </div></div>`)
 setupFilm()
 return
}
const geo=state[0]===4
let url=location.href.split('#')[0]+'#'+invitationCode(state),local=['localhost','127.0.0.1',''].includes(location.hostname)
remember()
dialog('分享这一刻',`<div class="share">
 <figure><img alt="明信片预览"><figcaption><span>明信片 · 1200 × 800</span><span>${state[0]?'':'开窗 '+(state[3]||0)+'%'}</span></figcaption></figure>
 <div class="options">
  <div class="editions" role="group" aria-label="明信片版本">
   <button id="plainCard" aria-pressed="true">收藏版</button><button id="signedCard" aria-pressed="false">分享版</button>
  </div>
  <div id="signature" inert><div>
   ${geo?'<label class="noteLabel" for="cardNote">寄语 · 选填</label><input id="cardNote" autocomplete="off" maxlength="24" placeholder="写给对方的一句话">':''}
   <div class="byline"><label for="senderName">签名 · 选填</label><button id="clearName" hidden>清空</button><button id="writeName">手写</button></div>
   <input id="senderName" autocomplete="off" maxlength="12" placeholder="写下昵称，仅用于这张图">
   <canvas id="ink" width="720" height="180" hidden aria-label="手写签名区域"></canvas>
  </div></div>
  <button id="card" disabled><strong>保存收藏版</strong><span>JPG · 静态图片，无声</span></button>
  <button id="download"><strong>下载互动邀请</strong><span>HTML · 电脑浏览器打开，可听声、换天气</span></button>
  ${filmOption()}
  <button id="copy" aria-live="polite"><strong>复制链接</strong><span>${local?'仅供本机预览':'打开相同的场景设置'}</span></button>
  ${geo?'<div class="privacy">互动邀请只含声景、昼夜和天气，不含地点、签名或个人形象。</div>':typeof envelope==='undefined'?'<div class="privacy">分享内容不含你的个人形象。</div>':''}
 </div></div>`)
box.scrollTop=0
const preview=box.querySelector('img')
setupFilm()
$('copy').hidden=geo||typeof envelope!=='undefined'||location.protocol==='file:'; $('copy').onclick=async e=>{try{await navigator.clipboard.writeText(url);$('copy').querySelector('strong').textContent='已复制'}catch{let a=document.createElement('input');a.value=url;box.append(a);a.select()}}
$('copy').querySelector('strong').insertAdjacentHTML('beforebegin',actionIcon('复制链接'))
setupPostcard(preview)
prepareInvitation([...state])
}
const parts=Array.from({length:450},()=>[Math.random(),Math.random(),Math.random()])
// @end-recipient
function resize(){
 resizeGlobe()
 resizePlayer()
 stars.width=innerWidth;stars.height=innerHeight
 let g=stars.getContext('2d')
 for(let [x,y,z] of parts){
  g.fillStyle='rgba(205,228,255,'+z*.65+')'
  g.fillRect(x*innerWidth,y*innerHeight,z*1.6,z*1.6)
 }
 if(!player.residence)paint()
}
const playerPlates=[dayPlate,...images,...nightPlates.slice(1),...winterPorchImages]
// @recipient
// Allocate on the first non-residence visit. Reuse the surface across
// visits, and avoid reallocation on volume changes and identical resizes.
function sizeEffects(){
 const density=Math.min(devicePixelRatio||1,mobileViewport.matches&&!profile.activeId?1.5:2)
 const w=Math.round(innerWidth*density),h=Math.round(innerHeight*density)
 if(fx.width!==w)fx.width=w
 if(fx.height!==h)fx.height=h
 fx.getContext('2d').setTransform(w/innerWidth,0,0,h/innerHeight,0,0)
}
function resizePlayer(){
 clearWeatherCover()
 if(state?.[0]&&state[0]<3)aim()
 if(hasWindow(state?.[0])){cancelDrag();positionWindow()}
 if(state?.[0]===0)frameCity()
if(player.residence)return player.residence.resize()
if(!state)return
sizeEffects()
if(state?.[0]===4){
 const layer=view.querySelector('.dusk')
 if(layer){
  drawDuskPlate(layer,0)
  drawDuskPlate(layer,1)
 }else pointPlate(homeBase,state)
}
if(state?.[0]===3){
 const layer=view.querySelector('.dusk')
 drawRoom(homeBase,layer?1-layer.fromNight:state[1])
 if(layer)drawRoom(layer.firstElementChild,layer.fromNight)
}
}
let lastPaint=-Infinity,recordingScene=false
function paint(){
if(longListen?.active){
 if(weatherFade)finishWeather()
 return
}
if(player.residence)return player.residence.paint(performance.now())
lastPaint=performance.now()
let c=fx.getContext('2d'),W=innerWidth,H=innerHeight,t=reduce?0:performance.now()/1000
c.clearRect(0,0,W,H);if(!state)return
advanceWeather()
localSession?.sampleSky?.()
sceneLayers(c,W,H,t,false)
}
function sceneLayers(c,W,H,t,clean){
if(state[0]===4){
 pointAmbient(c,W,H,t)
 if(localSession?.shade)localSession.pointSky(c,W,H)
 // On the tea terrace the visitor sits under the eaves, in front of the rain.
 if(!clean&&pointDraws.get(homeBase)?.id==='anji'){
  pointWeather(c,W,H,t,weatherLevels)
  return drawStay(c,W,H,t)
 }
 if(!clean)drawStay(c,W,H,t)
 return pointWeather(c,W,H,t,weatherLevels)
}
if(state[0]===3){homeFrame(c,W,H,t);if(!clean)drawStay(c,W,H,t);return}
if(state[0]===0){
 tokyoFrame(c,W,H,t,true)
 if(clean)return
 const {x,y,scale,scaleY}=windowGeometry(W,H,plate(state),true)
 c.save();c.translate(x,y);c.scale(scale,scaleY)
 drawGuest(c,0,t,x,y,scale,scaleY);c.restore();return
}
landscapeFrame(c,W,H,t,false,state,clean)}
for(const im of playerPlates)im.addEventListener('load',()=>{if(state&&plate(state)===im){if(hasWindow(state[0]))positionWindow();paint()}})
// Sync the ambient layer to the display and avoid painting twice during gestures.
function needsAnimation(){
 return state&&!player.residence&&!reduce&&!document.hidden&&!longListen?.active&&(state[0]<3||stayMoving()||state[0]===4&&(!unlocated(state)||pointWater[state[6]])||state[2]||weatherFade||localSession?.fadingSky)
}
function animateScene(){
 if(!needsAnimation()){sceneFrame=0;return}
 sceneFrame=requestAnimationFrame(animateScene)
 if(recordingScene||trip?.obscured||glide||typeof manorWalk!=="undefined"&&manorWalk)return
 const interval=state[0]===4&&!state[2]&&!weatherFade?48:28
 if(performance.now()-lastPaint>=interval)paint()
}
let sceneFrame=0
function resumeScene(){
 if(!sceneFrame&&needsAnimation())sceneFrame=requestAnimationFrame(animateScene)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelAnimationFrame(sceneFrame);sceneFrame=0}
 else resumeScene()
})
motion.addEventListener('change',resumeScene)
// @end-recipient
onresize=resize;resize()
restoreHome()
const ticket=location.hash.slice(1)
const arrivalScene=readInvitation(ticket)
if(arrivalScene)receiveInvitation(arrivalScene)

if(box.open)box.addEventListener('close',()=>{if(!state&&!document.querySelector('main').inert)playOrbit()},{once:true})
else {playOrbit();offerWake()}
const profileReady=loadProfile()
settingsButton.onclick=async()=>{await profileReady;if(!box.open&&!state)openProfile()}

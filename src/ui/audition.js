// Only a deliberate pointer movement or keyboard focus starts a desktop preview.
// Restoring focus after a flight must leave the globe audible.
let audition=null,hold=null
const touchPreview=matchMedia('(any-pointer: coarse)')
const usesTouch=()=>touchPreview.matches||navigator.maxTouchPoints>0
const previewMark='<small class="previewMark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></small>'
const defaultSubtitle=$('probeHint').textContent
let hintMotion,hintTarget
function previewHint(){
 const hint=$('probeHint')
 const touch=usesTouch()
 const playing=!!audition&&audio?.state==='running'
 const next=muted||!+vol.value?'声音已关闭，点扬声器开启。':
  audition&&audio?.state==='suspended'?'浏览器暂停了声音，点右上角扬声器开启。':
  playing?'正在听 · '+(audition.button.stayName||(audition.index===4?sceneName(audition.scene):data[audition.index][0])):
  touch?'长按试听':defaultSubtitle
 hint.toggleAttribute('data-listening',playing)
 const immediate=reduce||document.hidden||muted||!+vol.value||audio?.state==='suspended'
 if(!immediate&&hintMotion&&next===hintTarget)return
 hintTarget=next
 const opacity=hintMotion?Number(getComputedStyle(hint).opacity):1
 if(hintMotion){
  hintMotion.onfinish=null
  hintMotion.cancel()
  hintMotion=null
 }
 if(immediate||next===hint.textContent){
  if(next!==hint.textContent)hint.textContent=next
  if(!immediate&&opacity<1){
   hintMotion=hint.animate([{opacity},{opacity:1}],120)
   hintMotion.onfinish=()=>{hintMotion=null}
  }
  return
 }
 // A short pause on exit bridges gaps between cards without flashing the idle hint.
 const fade=hint.animate([{opacity},{opacity:0}],{delay:playing?0:75,duration:90,fill:'both'})
 hintMotion=fade
 fade.onfinish=()=>{
  if(hintMotion!==fade)return
  hint.textContent=next
  fade.cancel()
  hintMotion=hint.animate([{opacity:0,transform:'translateY(2px)'},{opacity:1,transform:'none'}],
   {duration:190,easing:'ease-out'})
  hintMotion.onfinish=()=>{hintMotion=null}
 }
}
function endPreview(restore=true){
 if(hold)clearTimeout(hold.timer)
 hold=null
 if(!audition)return
 audition=null
 document.querySelectorAll('[data-listening]').forEach(el=>delete el.dataset.listening)
 previewHint()
 if(restore&&!state&&bus?.key!=='orbit')playOrbit()
}
function previewScene(button,scene,mode,snapshot=false){
 if(state||box.open||muted||!+vol.value||document.hidden||!window.AudioContext)return
 if(audition?.button===button&&audition.mode===mode)return
 const index=scene[0],source=String(scene)
 if(!snapshot&&skyMode!=='preset'&&!unlocated(scene)){
  const [lat,lon]=index===4?[scene[4],scene[5]]:[data[index][3],data[index][2]]
  scene=[...scene]
  scene[1]=destinationClock(lat,lon)().night
 }
 audition={button,index,mode,source,scene:compatibleScene(scene)}
 // Hover alone may not unlock audio. Keep only the current target until playback starts.
 if(audio?.state==='suspended'){
  previewHint()
  audio.resume().catch(()=>{})
  return
 }
 playPreview()
}
// Preview audio can survive the flight. A matching location alone is
// insufficient after a month boundary or a suspended tab resumes.
function syncPreviewSeason(scene){
 const i=scene[0]
 if(i===2)refreshPorch()
 if(i!==2&&i!==4)return
 if(bus?.key.startsWith(i+'-')&&bus.season!==(i===2?porchSeason:pointSeason(scene)))stopSound()
}
function playPreview(){
 const {scene}=audition
 syncPreviewSeason(scene)
 const [i,n,w]=scene
 if(audition.button.previewStay)audition.button.previewStay()
 else if(bus?.key!==(i===4?pointKey(scene):i+'-'+w))listen(i,w,n,scene)
 else if(bus.mix)bus.mix(w,n)
 if(!i)tune((scene[3]||0)/100)
 homeEntry.toggleAttribute('data-listening',i===3)
 for(const b of document.querySelectorAll('#dreams .row'))b.toggleAttribute('data-listening',audition.button===b||!!b.previewStay&&b.previewStay===audition.button.previewStay)
 for(const {el} of stayPins)el.toggleAttribute('data-listening',!el.hidden&&el.group.some(item=>item.card.previewStay===audition.button.previewStay))
 const key=audition.source
 for(const el of document.querySelectorAll('.pin:not(.stayPin),#list .row')){
  el.toggleAttribute('data-listening',el.id==='recent'?String(last)===key:
   (el.id==='row'+i||el.id==='pin'+i)&&String([i,data[i][4],data[i][5]])===key)
 }
 previewHint()
}
function bindDestination(button,readScene,snapshot=false,open){
 button.setAttribute('aria-description',usesTouch()?'长按试听，轻点进入':'聚焦试听，按回车进入')
 let suppressClick=false
 // Revealing the home page under a stationary mouse also fires pointerenter.
 // Only pointer movement over a card should take over the returning orbit mix.
 button.onpointermove=e=>{
  if(e.pointerType==='mouse'&&!e.buttons&&!drag&&!hold)
   previewScene(button,readScene(),'mouse',snapshot)
 }
 button.onpointerleave=()=>{
  if(audition?.button===button&&audition.mode==='mouse')endPreview()
 }
 button.onfocus=()=>{
  if(!state&&!hold&&button.matches(':focus-visible'))previewScene(button,readScene(),'keyboard',snapshot)
 }
 button.onblur=()=>{
  if(audition?.button===button&&audition.mode==='keyboard')endPreview()
 }
 button.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  suppressClick=false
  if(e.pointerType==='mouse')return
  button.setPointerCapture(e.pointerId)
  hold={id:e.pointerId,x:e.clientX,y:e.clientY,button,cancelClick:()=>{suppressClick=true},timer:setTimeout(()=>{
   suppressClick=true
   previewScene(button,readScene(),'hold',snapshot)
  },350)}
 }
 button.oncontextmenu=e=>{if(hold?.button===button||suppressClick)e.preventDefault()}
 button.onclick=e=>{
  if(suppressClick&&e.detail){suppressClick=false;return}
  if(open)return open()
  enter(readScene(),button,null,snapshot?'preset':skyMode)
 }
 return ()=>{
  if(hold?.button===button||audition?.button===button)endPreview()
  button.onpointerenter=button.onpointermove=button.onpointerleave=button.onpointerdown=null
  button.onfocus=button.onblur=button.oncontextmenu=button.onclick=null
  button.removeAttribute('aria-description')
 }
}
function finishHold(e){
 if(hold?.id!==e.pointerId)return
 if(e.type==='pointermove'&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)<(hold.button.closest('#earth')?4:10))return
 if(e.type==='pointermove')hold.cancelClick()
 endPreview()
}
for(const event of ['pointermove','pointerup','pointercancel','lostpointercapture'])
 document.addEventListener(event,finishHold,true)
window.addEventListener('blur',()=>endPreview())
touchPreview.addEventListener('change',previewHint)

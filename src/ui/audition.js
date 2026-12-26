// Only a deliberate pointer movement or keyboard focus starts a desktop preview.
// Restoring focus after a flight must leave the globe audible.
let audition=null,hold=null
const touchPreview=matchMedia('(any-pointer: coarse)')
const usesTouch=()=>touchPreview.matches||navigator.maxTouchPoints>0
const previewMark='<small class="previewMark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></small>'
const defaultSubtitle=$('probeHint').textContent
function previewHint(){
 const hint=$('probeHint')
 const touch=usesTouch()
 const playing=!!audition&&audio?.state==='running'
 const pending=audio?.state==='suspended'&&audition?.mode==='mouse'
 $('holdHint').querySelector('span').textContent=touch?'长按试听':'悬停试听'
 hint.textContent=muted||!+vol.value?'声音已关闭，点扬声器开启。':
  pending?'按空格试听 · '+(audition.index===4?sceneName(audition.scene):data[audition.index][0]):
  playing?'正在听 · '+(audition.index===4?sceneName(audition.scene):data[audition.index][0]):
  defaultSubtitle
 hint.toggleAttribute('data-listening',playing)
 for(const mark of document.querySelectorAll('.previewMark')){
  mark.toggleAttribute('data-pending',pending&&mark.parentElement.id==='row'+audition.index)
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
function previewScene(button,scene,mode){
 if(state||box.open||muted||!+vol.value||document.hidden||!window.AudioContext)return
 if(audition?.button===button&&audition.mode===mode)return
 audition={button,index:scene[0],mode,scene}
 // Hover alone may not unlock audio. Keep only the current target until playback starts.
 if(audio?.state==='suspended'){
  previewHint()
  audio.resume()
  return
 }
 playPreview()
}
function playPreview(){
 const {scene}=audition
 const [i,n,w]=scene
 if(bus?.key!==(i===4?pointKey(scene):i+'-'+w))listen(i,w,n,scene)
 else if(bus.mix)bus.mix(w,n)
 if(!i)tune((scene[3]||0)/100)
 homeEntry.toggleAttribute('data-listening',i===3)
 const key=String(scene)
 for(const el of document.querySelectorAll('.pin,#list .row')){
  el.toggleAttribute('data-listening',el.id==='recent'?String(last)===key:
   (el.id==='row'+i||el.id==='pin'+i)&&String([i,data[i][4],data[i][5]])===key)
 }
 previewHint()
}
function bindDestination(button,readScene){
 button.setAttribute('aria-description',usesTouch()?'长按试听，轻点进入':'聚焦试听，按回车进入')
 let suppressClick=false
 button.onpointerenter=button.onpointermove=e=>{
  if(e.pointerType==='mouse'&&!e.buttons&&!drag&&!hold)
   previewScene(button,readScene(),'mouse')
 }
 button.onpointerleave=()=>{
  if(audition?.button===button&&audition.mode==='mouse')endPreview()
 }
 button.onfocus=()=>{
  if(!state&&!hold&&button.matches(':focus-visible'))previewScene(button,readScene(),'keyboard')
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
   previewScene(button,readScene(),'hold')
  },350)}
 }
 button.oncontextmenu=e=>{if(hold?.button===button||suppressClick)e.preventDefault()}
 button.onclick=e=>{
  if(suppressClick&&e.detail){suppressClick=false;return}
  enter(readScene(),button)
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

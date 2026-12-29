// Executed before any player code. Replies never serialize a live form.
const envelope='<!doctype html>'+document.documentElement.outerHTML
const $=id=>document.getElementById(id)
const homeBase=document.createElement('canvas')
homeBase.hidden=true
fx.before(homeBase)
const mobileViewport=matchMedia('(pointer: coarse) and (max-width: 960px)')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let state,reduce=motion.matches,muted=false,returnFocus
const profile={signature:'',actors:[]}
const readerAsset=""
const trip=null,audition=null,globeZoom=1
const tracks=media.audio||media,eventMix=media.events||{}
function sceneImage(){return new Image()}
const images=(media.plates||[]).map(src=>{const image=new Image();image.src=src;return image})
const porchSeason=media.season||'neutral'
const playerPlates=images
const plate=s=>images[s[1]]
const pointArt=media.art?{[ticket.split('-')[1]]:media.art}:{}
const pointName=s=>soundscapeCards[s[6]][0]
const localSound=()=>-1,fieldPlan=()=>media.plan
const pointSite=()=>[,,,,,media.sound]
const pointKey=s=>'4-'+s[6]
const data=[['东京','日本',140,36],['峡湾木屋','挪威',7,61],[porchSeason==='winter'?'江南冬日':'江南','中国',120,29]]
let panTokyo=0,windowView=false,windowPan=0
// The shared viewport has no personal layers, globe playback or persistence here.
function drawGuest(){}
function drawStay(){}
function stayMoving(){return false}
function drawReader(){}
function resetReader(){}
function resetGuest(){
 cancelAnimationFrame(panTokyo)
 windowView=false;windowPan=0
 player.classList.remove('sofa','city')
}
function remember(){}
function reflectOrbit(){}
function dismissHint(){immersionHint.hidden=true}
function reflect(){
 heart.hidden=true
 if(hasWindow(state[0]))positionWindow()
}
const localSession={
 override(){},
 describeSky(){
  const [id,night,weather]=state
  if(id===0)place.textContent=(night?['东京晴夜','东京雨夜','东京雪夜']:['东京晴天','东京雨天','东京雪天'])[weather]
  else if(id!==4)place.textContent=data[id][0]
 }
}
function portableInvitation(){return envelope}
function enter(scene){
 box.close()
 state=[...compatibleScene(scene)]
 $('reopen').hidden=true
 resetLook()
 player.classList.toggle('landscape',scene[0]!==0)
 grip.hidden=!hasWindow(scene[0])
 weatherLevels=weatherTarget(state[2])
 document.body.classList.add('inside')
 player.hidden=false
 render()
 player.focus({preventScroll:true})
}
function resize(){
 resizePlayer()
 paint()
}
function openLetter(){
 receiveInvitation(readInvitation(ticket))
 box.scrollTop=0
}
function startRecipient(){
 back.textContent='邀请'
 back.title='返回邀请';back.setAttribute('aria-label',back.title)
 invite.setAttribute('aria-label','分享与回寄')
 invite.dataset.hint='分享与回寄'
 back.onclick=()=>{
  showControl(null);show();clearDusk();cancelDrag();stopGlide();resetLook()
  stopSound()
  cancelAnimationFrame(sceneFrame);sceneFrame=0
  if(state[0]===4)releasePointArt()
  state=null;weatherFade=null
  document.body.classList.remove('inside','panning')
  player.hidden=true
  $('reopen').hidden=false
  $('reopen').focus()
  openLetter()
 }
 $('reopen').onclick=openLetter
 box.addEventListener('close',()=>{if(!state&&!box.open)$('reopen').focus()})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopSound()
  else if(state&&!muted&&!bus)listen(state[0],state[2],state[1])
 })
 motion.onchange=()=>{
  reduce=motion.matches
  if(reduce&&state){finishWeather();clearDusk()}
  paint();resumeScene()
 }
 onresize=resize
 resize()
 openLetter()
}


const source="<!doctype html>"+document.documentElement.outerHTML
fx.before(homeBase)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let reduce=motion.matches
motion.onchange=()=>{
 reduce=motion.matches
 clearLimit()
 scheduleGlobe()
 if(reduce){
  stopSpin()
  trip?.finish()
  if(state)finishWeather()
  clearDusk()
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
let pose=facing(91),oldPose,globeSize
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
function draw(inMotion=false){
 if(dragFrame){cancelAnimationFrame(dragFrame);dragFrame=0}
 if(!pixels||!still)return
 const [w,i,j,k]=pose
 const xx=1-2*(j*j+k*k),xy=2*(i*j-w*k),xz=2*(i*k+w*j)
 const yx=2*(i*j+w*k),yy=1-2*(i*i+k*k),yz=2*(j*k-w*i)
 const zx=2*(i*k-w*j),zy=2*(j*k+w*i),zz=1-2*(i*i+j*j)
 // Inverse rotation for texture lookup, forward rotation for the pins.
 shadeGlobe(inMotion,xx,xy,xz,yx,yy,yz,zx,zy,zz)
 const visible=[]
 const size=globeSize*globeZoom
 const bounds=globeZoom>1&&(!state||pose===oldPose)?earth.getBoundingClientRect():null
 function projectPin(el,lon,lat){
  const h=lat*rad,d=lon*rad,x=Math.cos(h)*Math.sin(d),y=Math.sin(h),z=Math.cos(h)*Math.cos(d)
  if(!el)return
  el.hidden=zx*x+zy*y+zz*z<.04
  if(el.hidden)return
  // Always project into the same normalized space as the texture. Label layout
  // may change with viewport size or neighbours, never the geographic anchor.
  const u=(1+xx*x+xy*y+xz*z)/2,v=(1-yx*x-yy*y-yz*z)/2
  if(bounds){
   const left=bounds.left+u*size,top=bounds.top+v*size
   if(left<5||left>innerWidth-5||top<5||top>innerHeight-5){el.hidden=true;return}
  }
  el.style.left=100*u+'%'
  el.style.top=100*v+'%'
  return {el,x:u*size,y:v*size}
 }
 data.forEach((d,i)=>{
  const point=projectPin($('pin'+i),d[2],d[3])
  if(point)visible.push(point)
 })
 projectMemories(projectPin,visible)
 layoutPins(visible,size)
 if(markedPoint)projectPin(pointMarker,markedPoint[5],markedPoint[4])
}
let spinFrame=null
function stopSpin(){
 if(spinFrame===null)return
 cancelAnimationFrame(spinFrame)
 spinFrame=null
 draw()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stopSpin()
 else if(!state)draw()
 scheduleGlobe()
})
function rotateGlobe(base,dx,dy,distance){
 const [lon,lat]=globeCenter(base)
 const degrees=180*distance/globeZoom/(earth.clientWidth*Math.hypot(dx,dy))
 pose=northUp(lon-dx*degrees,lat+dy*degrees)
 // Several pointer samples can arrive before the next display refresh.
 if(drag&&mobileViewport.matches){
  if(!dragFrame)dragFrame=requestAnimationFrame(()=>{dragFrame=0;draw(true)})
 }else draw(true)
}
function flingGlobe({vx,vy,time},released){
 const idle=Math.max(0,released-time-24)
 const speed=Math.min(Math.hypot(vx,vy),earth.clientWidth*.0025)*Math.max(0,1-idle/90)
 if(reduce||speed<.085)return draw()
 // Integrate exponential drag from release, independent of display refresh rate.
 const base=pose,start=performance.now(),tau=385
 function coast(now){
  const decay=Math.exp(-Math.max(0,now-start)/tau)
  rotateGlobe(base,vx,vy,speed*tau*(1-decay))
  if(speed*decay<.006)return stopSpin()
  spinFrame=requestAnimationFrame(coast)
 }
 spinFrame=requestAnimationFrame(coast)
}
earth.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 finishZoom()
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
data.forEach(([name,note,,,night,w],i)=>{
for(let pin of [true,false]){
let b=document.createElement('button');b.id=(pin?'pin':'row')+i;b.className=pin?'pin':'row'
if(pin)setPinName(b,name.slice(0,2))
else b.innerHTML='<img alt="" src="'+files[i]+'"><span>'+name+'<em>'+note+'</em></span>'+previewMark
bindDestination(b,()=>[i,night,w])
;(pin?earth:list).append(b)}})
let audio,master,bus,noise,origin,noticeTimer
function startMix(key,fade,level=1){
if(!audio){
audio=new AudioContext()
audio.onstatechange=()=>{
 if(audio.state==='running'&&audition&&!state&&!muted&&!document.hidden&&!box.open)playPreview()
 reflectOrbit()
}
master=audio.createGain();master.connect(audio.destination)
noise=audio.createBuffer(1,audio.sampleRate*9,audio.sampleRate)
let f=noise.getChannelData(0);for(let j=0;j<f.length;j++)f[j]=Math.random()*2-1}
audio.resume();master.gain.value=vol.value/100;stopSound()
bus=audio.createGain();bus.connect(master);bus.gain.value=0;bus.gain.setTargetAtTime(level,audio.currentTime,fade)
bus.sources=[];bus.key=key
}
function listen(i,w,night=data[i]?.[4],scene=state){
if(!window.AudioContext)return
// Bring out the quieter fireplace and insects during a short preview.
const preview=!!audition&&!state
startMix(i===4?pointKey(scene):i+'-'+w,preview ? .09 : .22,preview&&i ? 1.85 : 1)
reflectOrbit()
function layer(hz,level,rate,osc=false,destination=bus){
let s=osc?audio.createOscillator():audio.createBufferSource(),g=audio.createGain(),f=audio.createBiquadFilter(),m=audio.createOscillator(),d=audio.createGain()
if(osc)s.frequency.value=hz;else{s.buffer=noise;s.loop=true;s.playbackRate.value=.8+Math.random()*.4}
f.type='bandpass';f.frequency.value=hz;f.Q.value=osc?1:.8;g.gain.value=level;m.frequency.value=rate;let mod=audio.createGain();mod.gain.value=1;d.gain.value=.65;m.connect(d).connect(mod.gain);m.start();s.connect(f).connect(mod).connect(g).connect(destination);s.start()
bus.sources.push(s,m);return g}
if(i===0){
 bus.jobs=[];layer(148,.125,.065);layer(610,.018,.1)
 bus.wet=layer(2500,.021,.17);bus.snow=layer(214,.16,.25)
 bus.wet.gain.value=w===1?.021:0;bus.snow.gain.value=w===2?.16:0
 windowAudio(bus,w);return
}
if(i===4)return pointAudio(layer,scene)
if(i===3)return homeAudio(layer,w)
landscapeAudio(bus,i,w,night)
}
function stopSound(){if(bus){let old=bus;old.jobs?.forEach(clearTimeout);bus=null;old.gain.setTargetAtTime(0,audio.currentTime,.08);old.sources.forEach(s=>s.stop(audio.currentTime+.4));setTimeout(()=>old.disconnect(),550)}}
const orbitButton=$('orbitSound')
orbitButton.append(soundToggle.querySelector('svg').cloneNode(true))

function reflectOrbit(){
 const playing=!!bus&&audio.state==='running'&&!muted&&+vol.value>0
 orbitButton.setAttribute('aria-pressed',String(!!playing))
 orbitButton.title=playing?'关闭声音':'开启声音'
 previewHint()
}
function playOrbit(){
 if(muted||!+vol.value||document.hidden||!window.AudioContext){
  stopSound();reflectOrbit();return
 }
 startMix('orbit',.65)
 // Slowly sweep resonances through independent noise streams, without a beat.
 for(const [hz,q,depth,rate,gain,pan] of [
  [92,2.5,19,.037,.48,0],[205,5,48,.023,.23,-.32],[780,12,320,.016,.046,.48]
 ]){
  const stream=audio.createBufferSource(),filter=audio.createBiquadFilter()
  const drift=audio.createOscillator(),range=audio.createGain()
  const level=audio.createGain(),position=audio.createStereoPanner()
  stream.buffer=noise;stream.loop=true;stream.playbackRate.value=1+pan*.23
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
  drift.frequency.value=rate;range.gain.value=depth
  drift.connect(range).connect(filter.frequency)
  level.gain.value=gain;position.pan.value=pan
  stream.connect(filter).connect(level).connect(position).connect(bus)
  drift.start();stream.start();bus.sources.push(stream,drift)
 }
 reflectOrbit()
}
orbitButton.onclick=()=>{
 muted=orbitButton.getAttribute('aria-pressed')==='true'
 endPreview(false)
 if(!muted&&!+vol.value){vol.value=50;vol.oninput()}
 playOrbit()
}
function unlockAudio(e){
 if(audio?.state!=='suspended'||orbitButton.contains(e.target))return
 if(e.type==='keydown'&&e.code==='Space'&&audition?.mode==='mouse'&&!box.open){
  e.preventDefault()
 }
 audio.resume()
}
for(const event of ['pointerdown','pointerup','keydown','click'])document.addEventListener(event,unlockAudio,true)
document.addEventListener('visibilitychange',()=>{
 if(state||(box.open&&($('join')||$('pointForm'))))return
 if(document.hidden)endPreview(false)
 if(document.hidden||!bus)playOrbit()
})
let openControl=null,windowAvailable=false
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
 if(!openControl||openControl.contains(e.target))return
 const panel=openControl===windowToggle?pane:soundBar
 if(panel.contains(e.target))return
 showControl(null)
 if(e.target===player)e.stopPropagation()
}
player.addEventListener('pointerdown',dismissControl,true)
player.addEventListener('focusin',dismissControl)
function updateSpeaker(){soundToggle.classList.toggle('off',muted||+vol.value===0)}
vol.oninput=()=>{updateSpeaker();volumeValue.textContent=vol.value+'%';vol.style.setProperty('--level',vol.value+'%');if(master)master.gain.setTargetAtTime(vol.value/100,audio.currentTime,.025)}
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('else'+k))??f}catch{return f}}
const save=(k,v)=>{try{localStorage.setItem('else'+k,JSON.stringify(v));return true}catch{return false}}
function valid(s){
 return Array.isArray(s)&&[0,1,2].includes(s[0])&&[0,1].includes(s[1])&&[0,1,2].includes(s[2])&&
 (s.length===3||s.length===4&&s[0]===0&&Number.isInteger(s[3])&&s[3]>0&&s[3]<=100)
}
let fav=read('fav',[]),last=read('last',null)
fav=Array.isArray(fav)?[...new Map(fav.filter(valid).map(s=>[String(s),s])).values()]:[]
fav=[...new Map([...fav,...pointFavorites()].map(s=>[String(s),s])).values()]
if(!valid(last))last=decodePoint(last)
syncMemoryPins()
function notify(message){
 notice.textContent=message;notice.hidden=false;clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>notice.hidden=true,3000)
}
function resumeRow(){
if(!last)return
let r=$('recent')||document.createElement('button');r.id='recent';r.className='row';r.textContent='↺  继续 · '+sceneName(last);bindDestination(r,()=>last);list.prepend(r)}
resumeRow()
let hintSeen=read('immersionHint',false),hintTimer,returnFocus
function dismissHint(){
 clearTimeout(hintTimer)
 immersionHint.hidden=true
}
function revealPlayer(){
 releaseDetail()
 player.inert=false
 back.focus({preventScroll:true})
 if(!hintSeen){
  hintSeen=true;save('immersionHint',true)
  immersionHint.hidden=false
  immersionHint.textContent='轻点空白处隐藏界面，再点恢复'
  hintTimer=setTimeout(dismissHint,4200)
 }
}
async function enter(s,from){
finishZoom();stopSpin();drag=null
document.querySelector('main').inert=true
// Keep the globe still while a saved place or incoming invitation leaves.
if(box.open){
 box.close()
 if(!reduce)await Promise.allSettled(box.getAnimations().map(a=>a.finished))
}
origin=from||saved;oldPose=pose
notice.textContent=''
resetLook();player.classList.toggle("landscape",s[0]!==0);grip.hidden=!hasWindow(s[0])
state=[...s]
scheduleGlobe()
if(s[0]===4&&!unlocated(s)){markedPoint=state;draw()}
player.inert=!reduce
weatherFade=null;weatherLevels=weatherTarget(s[2])
if(audition){
 endPreview(false)
 if(bus?.key!==(s[0]===4?pointKey(s):s[0]+'-'+s[2]))stopSound()
 else{
  bus.gain.setTargetAtTime(1,audio.currentTime,.18)
  if(!s[0])tune()
 }
}
document.body.classList.add('inside');player.hidden=false;render();if(!reduce)flyScene(false);else revealPlayer()}
slide.oninput=()=>{if(windowDrag?.control===slide){slide.value=state[3]||0;return}stopGlide();moveWindow(+slide.value)}
slide.onchange=remember
function remember(){
 if(!state||state[0]===3||unlocated(state)||String(last)===String(state))return
 last=[...state]
 if(!save('last',last[0]===4?encodePoint(last):last))notify('浏览器未能保存进度，仅本次有效')
}
function reflect(){
 const liked=fav.some(s=>String(s)===String(state))
 heart.dataset.hint=liked?'取消收藏':'收藏'
 heart.setAttribute('aria-pressed',liked)
 if(hasWindow(state[0]))positionWindow()
}
companions.onclick=()=>{
 toggleCompanion()
 companions.classList.toggle('show-person',!companionOn)
 companions.dataset.hint=companions.querySelector('span').textContent=companionOn?'隐藏人物':'显示人物'
 paint()
}
look.onclick=()=>state[0]?shiftLook():panToSofa()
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
function render(){
const activeDusk=view.querySelector(".dusk")
let [i,n,w]=state
player.classList.toggle("village",i===2)
companions.hidden=!profile.activeId||i!==1||!profile.actors[1]
heart.hidden=i===3||unlocated(state)
invite.hidden=i===3
homeBase.hidden=i<3
if(i===4){
 showPlate(null)
 if(!activeDusk&&homeBase.dataset.plate!==String([n,...state.slice(4)])){
  pointPlate(homeBase,state)
  homeBase.dataset.plate=String([n,...state.slice(4)])
 }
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
place.textContent=i===4?pointName(state):i===0?(n?['东京晴夜','东京雨夜','东京雪夜']:['东京晴天','东京雨天','东京雪天'])[w]:data[i][0]
credit.title=i===4?'本地模拟 · 非实时实景':i===0?'AI 构景 · 采样混音':'AI 构景 · 合成声景'
sky.removeAttribute('aria-description')
light.textContent=n?'夜晚':'白昼'
sky.textContent=['晴朗','下雨','下雪'][w]
light.dataset.icon=n?'moon':'sun'
sky.dataset.icon=['clear','rain','snow'][w]
light.setAttribute('aria-label',light.textContent+'，切换到'+(n?'白昼':'夜晚'))
sky.setAttribute('aria-label',sky.textContent+'，切换到'+['雨天','雪天','晴朗'][w])
play.textContent=muted?'播放':'暂停'
play.classList.toggle('paused',muted)
updateSpeaker()
if(i===3)homeCaption(n,w)
reflect()
if(!muted&&hasWindow(i)&&bus?.glass&&bus.key.startsWith(i+'-')){
 if(bus.key!==i+'-'+w){
  bus.key=i+'-'+w
  syncWeatherSound()
 }
 if(bus.failed&&w===1)credit.title='雨声载入失败 · 合成底声'
}else if(!muted&&i&&bus?.mix&&bus.key.startsWith(i+'-'))bus.mix(w,n,weatherLevels)
else if(!muted)listen(i,w,n)
else stopSound()
if(activeDusk)view.style.backgroundImage=activeDusk.base
remember();paint();resumeScene()}
// Sample the same exposure as the outgoing plate, including on reversal.
function nightLevel(){
 const layer=view.querySelector('.dusk')
 if(!layer)return state[1]
 const opacity=Number(getComputedStyle(layer).opacity)
 return layer.fromNight?opacity:1-opacity
}
function syncDuskCamera(){
 const layer=view.querySelector('.dusk')
 if(!layer)return
 layer.style.backgroundPosition=view.style.backgroundPosition
 layer.style.backgroundSize=view.style.backgroundSize
}
function clearDusk(){
 const layer=view.querySelector('.dusk')
 if(layer){
  activePlate=undefined
  view.style.backgroundImage=layer.getAnimations()[0]?.playbackRate<0?layer.style.backgroundImage:layer.base
  layer.getAnimations().forEach(a=>a.cancel())
  layer.remove()
  if(state?.[0]===3)drawRoom(homeBase,state[1])
  if(state?.[0]===4)pointPlate(homeBase,state)
 }
}
light.onclick=()=>{
 const previous=view.querySelector('.dusk')
 const fade=previous?.getAnimations()[0]
 const old=view.style.backgroundImage
 state[1]^=1;render()
 if(reduce)return
 if(fade){
  // Reverse the same exposure curve, keeping the two plates in place.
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
  if(state[0]===4)pointPlate(prior,state,1-state[1])
  else drawRoom(prior,1-state[1])
  layer.append(prior)
 }
 fx.before(layer)
 const transition=layer.animate([
  {opacity:1,filter:'none'},
  {opacity:.78,filter:state[1]?'brightness(.81) sepia(.15)':'brightness(1.12) sepia(.1)',offset:.34},
  {opacity:.24,filter:state[1]?'brightness(.56)':'brightness(1.22)',offset:.75},
  {opacity:0,filter:'none'}
 ],{duration:3200,easing:'ease-in-out',fill:'both'})
 paint()
 transition.onfinish=()=>{
  if(!layer.isConnected)return
  activePlate=undefined
  view.style.backgroundImage=transition.playbackRate<0?layer.style.backgroundImage:layer.base
  layer.remove()
  if(state?.[0]===3)drawRoom(homeBase,state[1])
  if(state?.[0]===4)pointPlate(homeBase,state)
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
  bus.wet.gain.setTargetAtTime(.021*rain,now,.055)
  bus.snow.gain.setTargetAtTime((state[0]===3 ? .07 : .16)*snow,now,.055)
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
 const u=(performance.now()-start)/3200
 if(u>=1)return finishWeather()
 const mix=u*u*(3-2*u)
 weatherLevels=from.map((v,i)=>v+(to[i]-v)*mix)
 syncWeatherSound()
}
sky.onclick=()=>{
 advanceWeather()
 state[2]=(state[2]+1)%3
 if(reduce)finishWeather()
 else weatherFade={start:performance.now(),from:weatherLevels,to:weatherTarget(state[2])}
 render()
}
play.onclick=()=>{muted=!muted;render()}
back.onclick=()=>{
 showControl(null)
 if(trip)return trip.finish()
 remember();resumeRow()
 if(globeZoom>1)loadDetail()
 if(!reduce){clearDusk();cancelDrag();stopGlide();flyScene(true)}
 else leavePlace()
}
function leavePlace(){
dismissHint()
document.body.classList.remove('panning')
player.inert=false
resetLook();clearDusk();cancelDrag();stopGlide()
for(const el of [player,view,earth])for(const a of el.getAnimations())a.cancel()
if(state[0]===4){
 markedPoint=null;pointMarker.hidden=true;delete homeBase.dataset.plate
 releasePointArt()
 homeBase.width=homeBase.height=1
}
pose=oldPose;draw()
weatherFade=null
document.querySelector('main').inert=false;playOrbit();document.body.classList.remove('inside');player.hidden=true
const focusTarget=origin.isConnected&&!origin.hidden?origin:globeZoom>1?overview:saved
focusTarget.focus({preventScroll:true})
state=null;scheduleGlobe();if(location.hash)location.hash=''}
heart.onclick=()=>{if(unlocated(state))return
let j=fav.findIndex(s=>String(s)===String(state));const next=fav.slice()
if(j<0)next.push([...state]);else next.splice(j,1)
if(!writeFavorites(next))return notify('无法更新收藏，请允许浏览器存储')
fav=next;syncMemoryPins();reflect()}
function dialog(title,html,{stickyHeader=false}={}){
 const heading='<button class="closeDialog" onclick="box.close()">关闭</button><h3 id="boxTitle">'+title+'</h3>'
 box.innerHTML=(stickyHeader?'<div class="dialogHead">'+heading+'</div>':heading)+html
 box.showModal()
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
saved.onclick=()=>showMemories()
function showMemories(group,from=saved){
 dialog(group?(group.length===1?'已收藏':'附近的收藏'):'我的地方',group||last||fav.length?'<div id="savedList"></div>':'<div class="emptySaved">选择一个地方，点 ♡ 保存喜欢的时刻。</div>')
 box.scrollTop=0
 const favorites=new Map(fav.map(s=>[String(s),s]))
 const scenes=group||(last?[last,...fav.filter(s=>String(s)!==String(last))]:fav)
 for(const s of scenes){
  const recent=group?group.length===1:s===last,liked=favorites.has(String(s))
  const b=document.createElement('button')
  b.className=recent?'resume':'favorite'
  b.innerHTML='<canvas aria-hidden="true"></canvas><span class="memoryText"><strong></strong><span></span></span><i aria-hidden="true"></i>'
  const canvas=b.querySelector('canvas')
  canvas.width=recent?960:240;canvas.height=recent?540:135
  const name=sceneName(s)
  const detail=(s[0]===4?pointCoords(s)+' · ':'')+['白昼','夜晚'][s[1]]+' · '+['晴朗','下雨','下雪'][s[2]]+(s[3]?' · 开窗 '+s[3]+'%':'')
  b.querySelector('strong').textContent=name
  b.querySelector('.memoryText span').textContent=detail
  if(recent){
   const status=document.createElement('span')
   status.className='memoryStatus'
   status.textContent=group?(s[0]===4?pointSite(s)[1]:'精选地点'):liked?'上次停留 · 已收藏':'上次停留'
   b.append(status)
  }
  b.setAttribute('aria-label',(recent&&!group?'继续':'回到')+' · '+name+' · '+detail+(liked?' · 已收藏':''))
  b.onclick=()=>enter(s,from)
  $('savedList').append(b)
  drawSavedPreview(canvas,s)
 }
 if(!group&&last?.[0]===4){
  const clear=document.createElement('button')
  clear.id='forgetPoint'
  clear.textContent='清除上次停留，保留收藏'
  clear.onclick=()=>{
   try{localStorage.removeItem('elselast')}
   catch{clear.textContent='无法清除记录，请重试';return}
   last=null
   $('recent')?.remove()
   saved.onclick()
   box.querySelector('.closeDialog').focus()
  }
  box.append(clear)
 }
}
function immerse(){
 if(openControl){openControl.focus();showControl(null)}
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
  if(!valid||!state||trip||box.open||windowDrag)return
  if(surface===view)show()
  else immerse()
 }
}
document.onkeydown=e=>{if(trip){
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
 if(e.key==='Escape'&&openControl&&!windowDrag){
  e.preventDefault();openControl.focus();showControl(null);return
 }
 const toggle=e.key.toLowerCase()==='i'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat
 if(player.inert){
  if(toggle||e.key==='Escape'||e.key==='Tab'){
   e.preventDefault();show()
   const focusTarget=returnFocus?.getClientRects().length?returnFocus:back
   focusTarget.focus({preventScroll:true})
  }
 }else if(toggle&&!windowDrag){e.preventDefault();immerse()}
 else if(e.key==='Escape'&&windowDrag){cancelDrag()}else if(e.key==='Escape'&&state&&!box.open&&!e.repeat)back.click()}
invite.onclick=()=>{
if(!state||state[0]===3)return
const geo=state[0]===4
let url=location.href.split('#')[0]+'#'+invitationCode(state),local=['localhost','127.0.0.1',''].includes(location.hostname)
cancelDrag();stopGlide();remember();const videoFormat=window.MediaRecorder?.isTypeSupported('video/mp4')?'MP4':'WebM'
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
  <button id="film"><strong>制作 8 秒有声短片</strong><span>${videoFormat} · 保持前台，制作完成后再保存</span></button>
  <button id="copy"><strong>复制链接</strong><span>${local?'仅供本机预览':'打开相同的场景设置'}</span></button>
  ${geo?'<div class="privacy">互动邀请只含声景、昼夜和天气，不含地点、签名或个人形象。</div>':personalEdition?'<div class="privacy">分享内容不含你的个人形象。</div>':''}
 </div></div>`)
box.scrollTop=0
const preview=box.querySelector('img')
$('film').hidden=state[0]!==0;$('film').onclick=e=>movie(e.currentTarget)
$('copy').hidden=geo||location.protocol==='file:'; $('copy').onclick=async e=>{try{await navigator.clipboard.writeText(url);$('copy').textContent='已复制'}catch{let a=document.createElement('input');a.value=url;box.append(a);a.select()}}
setupPostcard(preview)
prepareInvitation([...state])
}
const parts=Array.from({length:450},()=>[Math.random(),Math.random(),Math.random()])
function resize(){resizeGlobe();if(state?.[0]&&state[0]<3)aim();if(hasWindow(state?.[0])){cancelDrag();positionWindow()}if(state?.[0]===0)frameCity();stars.width=innerWidth;stars.height=innerHeight;
const density=Math.min(devicePixelRatio||1,mobileViewport.matches&&!profile.activeId?1.5:2)
fx.width=Math.round(innerWidth*density);fx.height=Math.round(innerHeight*density)
fx.getContext('2d').setTransform(fx.width/innerWidth,0,0,fx.height/innerHeight,0,0)
if(state?.[0]===4){
 const layer=view.querySelector('.dusk')
 pointPlate(homeBase,state,layer?1-layer.fromNight:state[1])
 if(layer)pointPlate(layer.firstElementChild,state,layer.fromNight)
}
if(state?.[0]===3){
 const layer=view.querySelector('.dusk')
 drawRoom(homeBase,layer?1-layer.fromNight:state[1])
 if(layer)drawRoom(layer.firstElementChild,layer.fromNight)
}
let g=stars.getContext('2d');for(let [x,y,z] of parts){g.fillStyle='rgba(205,228,255,'+z*.65+')';g.fillRect(x*innerWidth,y*innerHeight,z*1.6,z*1.6)}paint()}
let lastPaint=-Infinity
function paint(){
lastPaint=performance.now()
let c=fx.getContext('2d'),W=innerWidth,H=innerHeight,t=reduce?0:performance.now()/1000
c.clearRect(0,0,W,H);if(!state)return
advanceWeather()
if(state[0]===4){
 pointAmbient(c,W,H,t)
 return pointWeather(c,W,H,t,weatherLevels)
}
if(state[0]===3)return homeFrame(c,W,H,t)
if(state[0]===0){
 tokyoFrame(c,W,H,t,true)
 const {x,y,scale,scaleY}=windowGeometry(W,H,plate(state),true)
 c.save();c.translate(x,y);c.scale(scale,scaleY)
 drawGuest(c,0,t,x,y,scale,scaleY);c.restore();return
}
landscapeFrame(c,W,H,t)}
for(const im of [dayPlate,...images,...nightPlates.slice(1)])im.addEventListener('load',()=>{if(state&&plate(state)===im){if(hasWindow(state[0]))positionWindow();paint()}})
// Sync the ambient layer to the display and avoid painting twice during gestures.
function needsAnimation(){
 return state&&!reduce&&!document.hidden&&(state[0]<3||state[0]===4&&pointArt[state[6]]||state[2]||weatherFade)
}
function animateScene(){
 if(!needsAnimation()){sceneFrame=0;return}
 sceneFrame=requestAnimationFrame(animateScene)
 if(trip?.obscured||glide)return
 const interval=state[0]===4&&!state[2]&&!weatherFade?48:28
 if(performance.now()-lastPaint>=interval)paint()
}
let sceneFrame=0
function resumeScene(){
 if(!sceneFrame&&needsAnimation())sceneFrame=requestAnimationFrame(animateScene)
}
document.addEventListener('visibilitychange',resumeScene)
motion.addEventListener('change',resumeScene)
onresize=resize;resize()
restoreHome()
const ticket=location.hash.slice(1)
const arrivalScene=readInvitation(ticket)
if(arrivalScene)receiveInvitation(arrivalScene)

if(box.open)box.addEventListener('close',()=>{if(!state&&!document.querySelector('main').inert)playOrbit()},{once:true})
else playOrbit()
const profileReady=loadProfile()
settingsButton.onclick=async()=>{await profileReady;if(!box.open&&!state)openProfile()}

// Personal layers are only drawn in the live viewport, never in share renderers.
const passengerAsset=""
const porchAsset=""
const guests=[new Image(),null,new Image()]
const visitor=$('visitor')
let fanStart=0,fanTimer=0
let salute=0,guestTimer=0,panTokyo=0,windowView=false,windowPan=0
const guestCanvas=document.createElement('canvas')
guestCanvas.width=guestCanvas.height=627
const brush=guestCanvas.getContext('2d')
function resetGuestActions(){
 guestStamp=null
 clearTimeout(fanTimer);fanStart=0;fanAction.hidden=true;lastPose=-1
 clearTimeout(guestTimer);salute=0;visitor.hidden=true
}
function resetGuest(){
 companionFade=null
 resetGuestActions()
 cancelAnimationFrame(panTokyo);windowView=false;windowPan=0
 player.classList.remove('sofa','city')
}
document.addEventListener('DOMContentLoaded',()=>{
 for(const i of [0,2]){
  const url=i?porchAsset:passengerAsset
  if(!url)continue
  guests[i].onload=()=>{if(state?.[0]===i)paint()}
  guests[i].src=url
 }
})
function cityFocus(ratio){
 // Reserve the top-right controls beside the tower on narrow views.
 const far=ratio<1.28?(innerWidth<366?.84:.81):.5
 return far+(.31-far)*windowPan
}
function frameCity(){
 const ratio=innerWidth/innerHeight
 player.classList.add('city')
 look.hidden=ratio>=1.28
 if(look.hidden){document.body.classList.remove('panning');windowView=false;windowPan=0;cancelAnimationFrame(panTokyo)}
 look.classList.toggle('returning',windowView)
 look.textContent=windowView?'回到夜景':'看向沙发'
 if(state[1]===0&&windowView)look.textContent='回到远景'
 look.dataset.hint=look.textContent
 view.style.backgroundPosition=cityFocus(ratio)*100+'% center'
 syncDuskCamera()
 positionWindow()
}
function panToSofa(){
 cancelAnimationFrame(panTokyo);cancelDrag();stopGlide()
 windowView=!windowView
 document.body.classList.add('panning')
 const from=windowPan,start=performance.now()
 function tick(now){
  if(state?.[0]!==0)return
  const u=reduce?1:Math.max(0,Math.min(1,(now-start)/960))
  windowPan=from+(Number(windowView)-from)*u*u*(3-2*u)
  frameCity();paint()
  if(u<1)panTokyo=requestAnimationFrame(tick)
  else document.body.classList.remove('panning')
 }
 tick(start)
}
fanAction.onclick=()=>{
 if(fanStart)return
 clearTimeout(guestTimer);salute=0;fanStart=performance.now()
 paint()
 fanTimer=setTimeout(()=>{fanStart=0;paint()},reduce?1100:2800)
}
visitor.onclick=()=>{
 clearTimeout(fanTimer);fanStart=0
 if(salute)return
 salute=performance.now()
 paint()
 guestTimer=setTimeout(()=>{salute=0;paint()},reduce?1450:2680)
}
function guestPose(i,t){
 if(salute){
  if(reduce)return 3
  const dt=performance.now()-salute
  if(i===0&&(dt<470||dt>2110))return 2
  return 3
 }
 if(fanStart&&i===2)return reduce||Math.cos((performance.now()-fanStart)*.007)>-.25?1:0
 if(reduce)return 0
 if(i===0){
  const travel=bus?.depart?audio.currentTime-bus.depart:-1
  return travel>3.4&&travel<10.8?1:0
 }
 const cycle=t%31
 if(cycle>24&&cycle<29)return 2
 return state[2]===0&&cycle<19&&cycle%6<1.9?1:0
}
let guestStamp
let lastPose=-1,previousPose=-1,poseStart=0
function guestLayout(scene,actor){
 if(scene===0)return [173,253,86]
 if(!actor?.seat)return [187,381,154]
 const size=144
 return [187+(313.5-actor.seat.cx)*size/627,338+(627-actor.seat.contact)*size/627,size]
}
function drawGuest(c,i,t,x,y,sx,sy){
 const actor=profile.actors[i]
 const city=i===0,night=nightLevel(),sheet=actor?.frames[0]||guests[i]
 const [cx,base,size]=guestLayout(i,actor),contact=338-base
 const px=x+cx*sx,py=y+base*sy,w=size*sx,h=size*sy
 const inView=px>w*.33&&px<innerWidth-w*.34&&py-h*.5<innerHeight
 if(city){
  player.classList.toggle('sofa',inView)
  companions.hidden=!profile.activeId||!inView||!actor
 }else companions.hidden=!profile.activeId||!inView||!actor
 // Let the silhouette slide across the edge before it becomes a tap target.
 const moving=city?document.body.classList.contains('panning'):framing>.1&&framing<.5
 const opacity=companionOpacity()
 const visible=opacity>0&&sheet.width&&(inView||moving)
 visitor.hidden=!!actor?.still||!visible||!inView||!companionOn||opacity<.25
 fanAction.hidden=city||visitor.hidden
 if(!visible){lastPose=-1;return}
 visitor.setAttribute('aria-label',city?'和窗边的另一个我打招呼':'和竹椅上的另一个我打招呼')
 const rect=[px-w*.28,py-h*.94,w*.56,h*.72].map(Math.round)
 if(visitor.dataset.rect!==rect.join()){
  visitor.dataset.rect=rect.join()
  Object.assign(visitor.style,{left:rect[0]+'px',top:rect[1]+'px',width:rect[2]+'px',height:(city?rect[3]:h*.46)+'px'})
  if(!city)Object.assign(fanAction.style,{left:px-w*.07+'px',top:py-h*.48+'px',width:Math.max(44,w*.39)+'px',height:Math.max(44,h*.26)+'px'})
 }
 const now=performance.now(),pose=actor?.still?0:guestPose(i,t)
 if(lastPose!==pose){previousPose=lastPose;lastPose=pose;poseStart=now}
 // A raised fan and a resting fan are separate drawings. Expose only one
 // at a time on imported sheets, where even facial landmarks can move.
 const fanBeat=actor&&!city&&pose<=1&&previousPose<=1
 const u=reduce||previousPose<0||fanBeat?1:Math.min(1,(now-poseStart)/(actor?60:145))
 const mix=actor?u*u*(3-2*u):u
 // Breathing and camera movement change placement, not the lit sprite.
 if(mix<1||guestStamp?.sheet!==sheet||guestStamp.pose!==pose||guestStamp.night!==night){
  const offsets=city?[0,0,0,0]:[0,46,-30,28]
  brush.clearRect(0,0,627,627)
  brush.globalCompositeOperation='lighter'
  function stamp(frame,alpha){
   if(alpha<=0)return
   brush.globalAlpha=alpha
   const [dx,dy]=actor?.offsets[frame]||[offsets[frame],city?0:[0,0,9,4][frame]]
   brush.drawImage(sheet,frame%2*627,Math.floor(frame/2)*627,627,627,dx,dy,627,627)
  }
  stamp(previousPose,1-mix);stamp(pose,mix)
  brush.globalAlpha=1;brush.globalCompositeOperation='source-over'
  lightCharacter(brush,i,night)
  guestStamp=mix===1?{sheet,pose,night}:null
 }
 c.save();c.globalAlpha*=opacity;c.translate(cx,base);c.imageSmoothingQuality='high'
 c.save();c.translate(0,city?-1:contact+1);c.scale(1,city?.23:.13)
 pool(c,1,0,size*.36,'#0d0705ec');c.restore()
 if(!city){
  // Anchor shadows and breathing to the bamboo seat in scene coordinates.
  c.save();c.translate(185-cx,contact);c.scale(1,.11)
  pool(c,0,0,28,'#090403f5');c.restore()
  c.save();c.translate(12,397-base);c.scale(1,.17);pool(c,0,0,45,'#12090593');c.restore()}
 const breath=reduce?0:Math.sin(t*(pose===2?1.31:1.94))*size*.005
 if(!reduce&&pose===1&&!city){
  const a=fanStart?(now-fanStart)/1000:t
  // A moving patch of air above the fan catches a few fine motes.
  c.save();c.globalCompositeOperation='screen'
  for(let k=0;k<7;k++){
   const q=(a*.84+k*.29)%1
   c.globalAlpha=opacity*.67*Math.sin(Math.PI*q)
   c.fillStyle='#f9db9f';c.beginPath();c.arc(28+Math.sin(k*15+q*4)*8+14*q,-90-q*37,.75,0,7);c.fill()
  }
  c.restore()
 }
 // Keep the contact point still as the chest rises.
 const anchor=city?1:1+contact/size
 c.drawImage(guestCanvas,-size/2,-size-anchor*breath,size,size+breath)
 c.restore()
}

// Multiply under the original alpha so local lighting never lifts black fabric.
const silhouette=document.createElement('canvas')
silhouette.width=silhouette.height=627
const matte=silhouette.getContext('2d')
function lightCharacter(ctx,scene,night,pulse=0){
 matte.clearRect(0,0,627,627);matte.drawImage(ctx.canvas,0,0)
 ctx.save();ctx.resetTransform()
 const light=scene===1?ctx.createLinearGradient(68,442,515,128):ctx.createLinearGradient(90,100,515,420)
 const paletteFor=dark=>scene===0?
  (dark?['#f7bb87','#706579','#7e8eb2']:['#b3a99f','#cbcccf','#e8f1ff']):
  scene===1?(dark?['#ffba78','#c79071','#9ba5bd']:['#ffd4aa','#dac6c1','#b5c3da']):
  (dark?['#ffcc83','#db9455','#766684']:['#b7a993','#dbba92','#fff5db'])
 const day=paletteFor(false),dark=paletteFor(true)
 const tint=(a,b)=>night===0?a:night===1?b:
  'rgb('+[1,3,5].map(k=>parseInt(a.slice(k,k+2),16)*(1-night)+parseInt(b.slice(k,k+2),16)*night).join(',')+')'
 const palette=day.map((color,i)=>tint(color,dark[i]))
 light.addColorStop(0,palette[0]);light.addColorStop(.48+pulse*.12,palette[1]);light.addColorStop(1,palette[2])
 ctx.globalCompositeOperation='multiply';ctx.fillStyle=light;ctx.fillRect(0,0,627,627)
 const floor=ctx.createLinearGradient(0,320,0,627)
 floor.addColorStop(0,'#ffffff');floor.addColorStop(1,tint('#cbc6c1','#959098'))
 ctx.fillStyle=floor;ctx.fillRect(0,0,627,627)
 ctx.globalCompositeOperation='destination-in';ctx.drawImage(silhouette,0,0);ctx.restore()
}

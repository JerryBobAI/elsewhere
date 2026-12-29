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
function loadGuest(i){
 const url=i?porchAsset:passengerAsset
 if(url&&!guests[i].src)guests[i].src=url
}
function resetGuestActions(){
 guestStamp=null
 clearTimeout(sipTimer);sipTimer=0
 clearTimeout(fanTimer);fanStart=0;fanAction.hidden=true;lastPose=-1
 clearTimeout(guestTimer);salute=0;visitor.hidden=true
}
function resetGuest(){
 clearSteam()
 companionFade=null
 resetGuestActions()
 cancelAnimationFrame(panTokyo);windowView=false;windowPan=0
 player.classList.remove('sofa','city','raised-caption','caption-right','narrow-caption')
}
document.addEventListener('DOMContentLoaded',()=>{
 for(const i of [0,2]){
  const url=i?porchAsset:passengerAsset
  if(!url)continue
  guests[i].onload=()=>{if(state?.[0]===i||i===0&&stayKind())paint()}
  if(!webAssets)loadGuest(i)
 }
})
// @recipient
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
// @end-recipient
fanAction.onclick=()=>{
 if(fanStart)return
 clearTimeout(guestTimer);salute=0;fanStart=performance.now()
 paint()
 fanTimer=setTimeout(()=>{fanStart=0;paint()},reduce?1100:2800)
}
visitor.onclick=greetGuest
function greetGuest(){
 clearTimeout(fanTimer);fanStart=0
 if(salute)return
 clearTimeout(sipTimer);sipTimer=0
 salute=performance.now();resumeScene()
 paint()
 guestTimer=setTimeout(()=>{salute=0;paint();resumeScene()},reduce?1450:2680)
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
const originalStay=""
const girlStay=""
const originalGrass=""
const girlGrass=""
const originalCozy=""
const girlCozy=""
const originalOutdoor=""
const girlOutdoor=""
const originalDeck=""
const girlDeck=""
const originalView=""
const girlView=""
const stayImages=new Map()
function staySheet(kind){
 const id=profile.activeId
 if(kind==='front'&&!profile.actors[1])loadReaderSheets()
 if(kind==='front')return profile.actors[1]?.frames[2]||sheets[2]
 const pack=kind==='stand'||kind==='bench'?'outdoor':usesViewSheet(kind)?'view':kind
 const url=pack==='view'?viewSheet():pack==='deck'?deckSheet():pack==='outdoor'?outdoorSheet():
  id==='original'?(kind==='room'?originalCozy:kind==='grass'?originalGrass:originalStay):
  id==='girl'?(kind==='room'?girlCozy:kind==='grass'?girlGrass:girlStay):null
 if(!url)return null
 const key=id+'-'+pack
 if(!stayImages.has(key)){
  const im=new Image()
  stayImages.set(key,im)
  im.onload=im.onerror=()=>{
   if(profile.activeId===id&&stayKind())paint()
  }
  im.src=url
 }
 const image=stayImages.get(key)
 return image.complete&&!image.naturalWidth?null:image
}
// The rows have different baselines. Register each pair at the hips.
function stampStay(sheet,kind,action){
 const room=kind==='room'
 const girl=profile.activeId==='girl'
 if(kind==='front'){
  // The cabin's greeting sheet already has a frontal gaze and a wave.
  const [dx,dy]=profile.actors[1]?.offsets[8+action]||[0,0]
  brush.drawImage(sheet,action*627,0,627,627,dx,dy,627,627)
  return
 }
 if(usesViewSheet(kind)){
  // Rows: distant gaze, low step (47 px drop), chin raised in profile.
  const half=sheet.naturalWidth/2
  if(kind==='lookup'){
   brush.drawImage(sheet,action*half,2*half,half,half,0,9,627,627)
   return
  }
  const step=kind==='step'
  const hips=step?(girl?[280,881]:[254,857]):(girl?[280,906]:[272,899])
  const floor=step?609:girl?620:612
  brush.drawImage(sheet,action*half,step?half:0,half,half,
   314+action*627-hips[action],627-floor,627,627)
  return
 }
 if(kind==='deck'){
  // Lock both frames to the same knuckles and shoe line.
  const hand=girl?[494,1069]:[474,1064]
  const half=sheet.naturalWidth/2
  brush.drawImage(sheet,action*half,0,half,sheet.naturalHeight,
   494+action*627-hand[action],girl?14:7,627,627)
  return
 }
 if(kind==='stand'||kind==='bench'){
  const bench=kind==='bench',side=action?1:0
  const center=bench?(girl?[330,938]:[311,910]):(girl?[334,942]:[328,929])
  const contact=bench?(girl?451:430):617
  const offset=(bench?439:627)-contact
  const half=sheet.naturalWidth/2
  brush.drawImage(sheet,side*half,bench?half:0,half,half,
   314+side*627-center[side],offset,627,627)
  return
 }
 if(kind==='grass'){
  // The waving column is offset relative to the resting column.
  const x=girl?[325,925]:[330,922]
  const side=action?1:0
  brush.drawImage(sheet,side*627,0,627,sheet.height,
   313.5+side*627-x[side],627-sheet.height,627,sheet.height)
  return
 }
 const side=action?1:0
 if(room){
  // Register both frames at the hips so the socks stay planted during a sip.
  const hips=girl?[311,925]:[316,921],bottom=girl?528:518
  const left=side?640:0,width=side?614:640,scale=.91
  brush.drawImage(sheet,left,0,width,sheet.height,
   313.5+(left-hips[side])*scale,465-bottom*scale,width*scale,sheet.height*scale)
  return
 }
 const x=girl?[346,943]:[315,935],bottom=girl?585:569
 brush.drawImage(sheet,side*627,0,627,bottom,313.5+side*627-x[side],627-bottom,627,bottom)
}
let sipTimer=0
function scheduleSip(){
 if(sipTimer||reduce||salute||!companionOn||document.hidden)return
 sipTimer=setTimeout(()=>{
  sipTimer=0
  if(stayKind()!=='room'||visitor.hidden||reduce||document.hidden)return
  if(box.open||trip)scheduleSip()
  else greetGuest()
 },17000)
}
// Anchors in the 384 × 216 reference frame. Height is the full sprite;
// a negative height faces left. Benches anchor the hips, paths the soles.
const outdoorPlaces={
 // Hips stay on the foreground above the lower crop edge.
 greenInlet:['vista',148,191,44],quayTown:['vista',250,192,-47],
 tidalCreek:['vista',296,198,-45],scrubBay:['vista',139,193,44],
 lowCoast:['vista',135,199,46],warmCoast:['vista',139,185,47],
 pineCoast:['vista',130,188,46],tundraCoast:['vista',212,183,-46],
 dryRidge:['vista',217,194,-45],dryCoast:['vista',223,193,-45],
 portCoast:['vista',139,195,46],
 // Streets and waterfronts
 nagoya:['stand',164,191,55],shanghai:['stand',245,210,-80],
 canal:['stand',307,161,-47],tropical:['stand',93,188,61],
 river:['stand',104,179,62],plaza:['stand',139,187,62],
 lane:['stand',142,166,52],seafront:['vista',152,187,-48],
 grove:['stand',56,199,82],tokyoView:['stand',285,202,-84],
 // Benches, steps and terraces
 city:['stand',147,173,65],market:['bench',101,172,82],
 beijing:['bench',84,176,77],tram:['bench',70,185,95],
 garden:['bench',86,155,46],square:['bench',89,181,81],
 oldtown:['bench',355,166,-76],paris:['front',331,206,82],
 metro:['bench',82,193,72],harbor:['back',245,201,54],
 bazaar:['step',291,175,-43],plateau:['step',325,188.5,-58],
 ridgecity:['step',331,193,-55],
 // Paths, water and natural overlooks
 prairie:['vista',162,139,39],fjordlake:['vista',186,150,37],
 forest:['vista',244,178,-46],boreal:['back',257,144,43],
 anji:['lookup',282,193,-60],sea:['deck',76,204,101],
 farm:['stand',292,167,-53],wheat:['stand',119,163,53],
 mountain:['stand',113,174,51],alpine:['stand',120,166,42],
 openFields:['vista',176,174,43],broadleaf:['vista',182,177,-40],
 dryScrub:['vista',195,172,42],mossland:['vista',183,168,40],
 tundraMarsh:['vista',183,175,41],dryPlain:['vista',198,169,-43],
 sandveld:['vista',190,168,-43],desert:['lookup',179,127,-42],canyon:['vista',109,197,46]
}
function deckSheet(){
 return profile.activeId==='original'?originalDeck:profile.activeId==='girl'?girlDeck:''
}
function usesViewSheet(kind){
 return kind==='step'||kind==='vista'||kind==='lookup'
}
function viewSheet(){
 return profile.activeId==='original'?originalView:profile.activeId==='girl'?girlView:''
}
function hasOutdoorPose(id){
 const pose=outdoorPlaces[id]?.[0]
 if(!pose)return false
 if(usesViewSheet(pose))return !!viewSheet()
 return id==='sea'?!!deckSheet():!!outdoorSheet()
}
function outdoorSheet(){
 return profile.activeId==='original'?originalOutdoor:profile.activeId==='girl'?girlOutdoor:''
}
// Placements are measured at the hips. Framing must include the shoes too.
function seatDrop(pose){
 return pose==='bench' ? .30 : pose==='step' ? 47/627 : 0
}
// Constrain the normal camera only where it would lose the person. Keep
// framing stable during a toggle; postcards and invitation plates stay independent.
function outdoorClothingFits(season,weather){
 return season!=='winter'&&season!=='cool'&&weather!==2
}
function frameOutdoor(id,crop,W,H,season,weather){
 if(!outdoorClothingFits(season,weather))return
 const place=outdoorPlaces[id]
 if(!place||!hasOutdoorPose(id))return
 const [pose,cx,cy,height]=place
 const x=cx*crop.w/384,y=(cy+Math.abs(height)*seatDrop(pose))*crop.h/216
 // Keep more of the stream in front of the sitter on narrow phones.
 const margin=id==='forest' ? .20 : .27
 // The tilted head and ponytail reach farther out than the shoulders.
 const extent=pose==='lookup' ? .53 : .35
 const inset=Math.min(W*.44,Math.max(W*margin,Math.abs(height)*crop.h/216*extent))
 crop.x=Math.max(W-crop.w,Math.min(0,Math.max(inset-x,Math.min(W-inset-x,crop.x))))
 crop.y=Math.max(H-crop.h,Math.min(crop.y,H*.91-y))
 return true
}
function outdoorPose(id){
 const pose=outdoorPlaces[id]?.[0]
 return pose==='back'?'lake':pose
}
function drawOutdoor(c,W,H,t,draw){
 const {id,crop}=draw
 const [pose,cx,cy,height]=outdoorPlaces[id]
 const kind=outdoorPose(id),sheet=staySheet(kind)
 if(!crop||!sheet){
  visitor.hidden=companions.hidden=true
  return
 }
 const sx=W/homeBase.width,sy=H/homeBase.height
 const x=crop.x*sx,y=crop.y*sy,unit=crop.h*sy/216
 const size=Math.abs(height),drop=seatDrop(pose)
 const base=cy+size*drop
 const seat=[cx*crop.w*sx/(384*unit),base,size]
 c.save();c.translate(x,y);c.scale(unit,unit)
 if(id==='fjordlake'){
  // The near gunwale covers the lower legs at the bow.
  c.beginPath();c.moveTo(140,80);c.lineTo(140,148)
  c.quadraticCurveTo(185,151,226,143);c.lineTo(226,80);c.clip()
 }else if(id==='paris'){
  // The near tabletop sits in front of the lap.
  c.beginPath();c.rect(0,0,384,216)
  c.moveTo(270,216);c.lineTo(270,194)
  c.quadraticCurveTo(274,182,326,181)
  c.lineTo(326,182);c.lineTo(344,182);c.lineTo(350,181)
  c.lineTo(384,182);c.lineTo(384,216);c.closePath()
  c.clip('evenodd')
 }else if(id==='metro'){
  // Balcony tabletop, front chair and bistro table legs.
  c.beginPath();c.moveTo(0,0);c.lineTo(384,0);c.lineTo(384,160)
  c.lineTo(120,164);c.quadraticCurveTo(76,163,88,177)
  c.lineTo(99,182);c.lineTo(110,204);c.lineTo(110,216)
  c.lineTo(81,216);c.lineTo(70,187);c.lineTo(0,177);c.closePath()
  c.clip('evenodd')
 }
 drawGuest(c,0,t,x,y,unit,unit,{kind,seat,sheet,drop,outdoor:true,mirror:height<0})
 c.restore()
}
function stayKind(){
 if(state?.[0]===4&&state[7])return null
 if(state?.[0]===3)return 'room'
 if(state?.[0]!==4)return null
 // Outdoor poses in the current collection all wear summer clothing.
 const draw=pointDraws.get(homeBase)
 if(!draw||!outdoorClothingFits(draw.season,state[2]))return null
 const id=draw.id
 if(hasOutdoorPose(id))return outdoorPose(id)
 return ['grass','lake'].includes(state[6])?state[6]:null
}
function stayMoving(){
 return stayKind()&&(companionFade||salute||lastPose>=0&&!guestStamp||view.querySelector('.dusk'))
}
function drawStay(c,W,H,t){
 const kind=stayKind()
 if(!kind){
  if(state?.[0]===4)visitor.hidden=companions.hidden=true
  return
 }
 if(state[0]===4&&homeBase.dataset.art?.endsWith('-fallback')){
  visitor.hidden=companions.hidden=true
  resetGuestActions();companionFade=null
  return
 }
 const room=kind==='room',lake=kind==='lake'
 const draw=pointDraws.get(homeBase)
 if(!room&&hasOutdoorPose(draw?.id))return drawOutdoor(c,W,H,t,draw)
 const look=room?kind:draw?.id||kind
 let {x,y,scale}=room?homeWindow(W,H):pointCrop(look,W,H,1672/941)
 const unit=room?scale:Math.max(W/1672,H/941)*2.2
 // Translate the seat and its occlusion mask together in 760-wide plate space.
 if(look==='fjordlake'){x-=166*unit;y+=72*unit}
 if(look==='prairie'){x+=65*unit;y+=62*unit}
 const sheet=staySheet(kind)
 const seat=room?(sheet?[1418,789,350]:[1440,703,248]):lake?[540,234,80]:[261,224,67]
 c.save();c.translate(x,y);c.scale(unit,unit)
 if(room&&loungeChair.naturalWidth)clipNearArm(c)
 if(lake){
  const d=nightLevel()*2
  c.beginPath();c.moveTo(470,90);c.lineTo(470,215-d)
  c.quadraticCurveTo(541,227-d,605,212-d);c.lineTo(605,90);c.clip()
 }else if(!room){
  // Let small tufts from the original plate overlap the shoes.
  c.beginPath();c.moveTo(220,140)
  for(let k=0;k<64;k++){
   const u=220+k*1.2
   c.lineTo(u,221+Math.sin(k)*1.6);c.lineTo(u+3,216+Math.sin(k*17)*3)
  }
  c.lineTo(305,140);c.clip()
 }
 // Tokyo fallback poses face right. The lounge backrest is on the right.
 drawGuest(c,0,t,x,y,unit,unit,{kind,seat,sheet,mirror:room?!sheet:undefined})
 if(room&&sheet&&!visitor.hidden)scheduleSip()
 c.restore()
}
// Reserve the entire greeting, even while the person is hidden. Measure the
// normal footer once per plate/viewport, never in the animation loop.
function fitPointCaption(draw,px,py,size){
 if(!draw||draw.captionWidth===innerWidth&&draw.captionHeight===innerHeight)return
 draw.captionWidth=innerWidth;draw.captionHeight=innerHeight
 player.classList.remove('raised-caption','caption-right','narrow-caption')
 const left=px-size*.45,right=px+size*.45,top=py-size
 const overlap=[place,credit.closest('.location'),light.parentElement].some(el=>{
  const r=el.getBoundingClientRect()
  return r.left<right+8&&r.right>left-8&&r.bottom>top-8&&r.top<py+8
 })
 // Keep the tower and skyline clear when a right-hand figure leaves
 // enough space at lower left for two short lines of coordinates/time.
 if(overlap&&innerWidth<=600&&['tokyoView','shanghai'].includes(draw.id)&&px-size*.21>174){
  player.classList.add('narrow-caption')
 }else if(overlap){
  player.classList.add('raised-caption')
  player.classList.toggle('caption-right',top<215&&px<innerWidth*.46)
 }
}
function drawGuest(c,i,t,x,y,sx,sy,stay){
 // The stock porch atlas has short sleeves and a fan in every pose.
 // Keep personal replacements and the saved preference intact.
 if(i===2&&porchSeason==='winter'&&(!profile.actors[2]||profile.activeId==='girl')){
  if(!visitor.hidden||!fanAction.hidden)resetGuestActions()
  companions.hidden=true
  return
 }
 const special=stay?.sheet,coffee=special&&stay.kind==='room'
 const actor=special?null:profile.actors[i]
 const city=i===0,night=nightLevel(),sheet=special||actor?.frames[0]||guests[i]
 const [cx,base,size]=stay?.seat||guestLayout(i,actor),contact=338-base
 const px=x+cx*sx,py=y+base*sy,w=size*sx,h=size*sy
 const inView=px>w*.33&&px<innerWidth-w*.34&&py-h*.5<innerHeight
 if(city){
  player.classList.toggle('sofa',!stay&&inView)
  companions.hidden=!profile.activeId||!inView||!actor
 }else companions.hidden=!profile.activeId||!inView||!actor
 if(stay&&state?.[0]===4)fitPointCaption(pointDraws.get(homeBase),px,py,w)
 // Let the silhouette slide across the edge before it becomes a tap target.
 const moving=city?document.body.classList.contains('panning'):framing>.1&&framing<.5
 const opacity=companionOpacity()
 if(opacity&&!special&&!actor)loadGuest(i)
 const visible=opacity>0&&sheet.width&&(inView||moving)
 if(stay?.kind==='room'){
  const shown=visible?opacity:0
  syncRoomTable(shown)
  cupSteam('table',x+650*sx,y+770*sy,77*sx,(1-shown)*(.22-.06*night))
  if(!coffee||!visible)cupSteam('hand',0,0,0,0)
 }
 visitor.hidden=!!actor?.still||!visible||!inView||!companionOn||opacity<.25
 fanAction.hidden=city||visitor.hidden
 if(!visible){lastPose=-1;return}
 const label=stay?.outdoor?'风景中':stay&&{lake:'木舟里',grass:'树下',room:'沙发上'}[stay.kind]
 visitor.setAttribute('aria-label',coffee?'喝一口咖啡':label?'和'+label+'的另一个我打招呼':city?'和窗边的另一个我打招呼':'和竹椅上的另一个我打招呼')
 const rw=Math.max(44,w*.56),rh=Math.max(44,h*.72)
 const rect=[px-rw/2,py-h*.58-rh/2,rw,rh].map(Math.round)
 if(visitor.dataset.rect!==rect.join()){
  visitor.dataset.rect=rect.join()
  Object.assign(visitor.style,{left:rect[0]+'px',top:rect[1]+'px',width:rect[2]+'px',height:(city?rect[3]:h*.46)+'px'})
  if(!city)Object.assign(fanAction.style,{left:px-w*.07+'px',top:py-h*.48+'px',width:Math.max(44,w*.39)+'px',height:Math.max(44,h*.26)+'px'})
 }
 const now=performance.now(),pose=special?Number(!!salute):actor?.still?0:stay&&!salute?0:guestPose(i,t)
 if(lastPose!==pose){previousPose=lastPose;lastPose=pose;poseStart=now}
 // A raised fan and a resting fan are separate drawings. Expose only one
 // at a time on imported sheets, where even facial landmarks can move.
 const fanBeat=actor&&!city&&pose<=1&&previousPose<=1
 // Single exposure for independent drawings avoids double faces and hands.
 const u=reduce||previousPose<0||fanBeat||stay?.outdoor?1:Math.min(1,(now-poseStart)/(actor||special?60:145))
 const mix=actor?u*u*(3-2*u):u
 if(coffee){
  // Follow each preset's rim through the same pose blend as the hands.
  const sip=pose*mix+previousPose*(1-mix)
  const rim=profile.activeId==='girl'?1400+10*sip:1423+16*sip
  cupSteam('hand',x+rim*sx,y+(571-26*sip)*sy,(64-20*sip)*sx,opacity*(.23-.065*night)*(1-.25*sip))
 }
 // Breathing and camera movement change placement, not the lit sprite.
 if(mix<1||guestStamp?.sheet!==sheet||guestStamp.pose!==pose||guestStamp.night!==night||guestStamp.kind!==stay?.kind){
  const offsets=city?[0,0,0,0]:[0,46,-30,28]
  brush.clearRect(0,0,627,627)
  brush.globalCompositeOperation='lighter'
  function stamp(frame,alpha){
   if(alpha<=0)return
   brush.globalAlpha=alpha
   if(special)return stampStay(sheet,stay.kind,frame)
   const [dx,dy]=actor?.offsets[frame]||[offsets[frame],city?0:[0,0,9,4][frame]]
   brush.drawImage(sheet,frame%2*627,Math.floor(frame/2)*627,627,627,dx,dy,627,627)
  }
  stamp(previousPose,1-mix);stamp(pose,mix)
  brush.globalAlpha=1;brush.globalCompositeOperation='source-over'
  lightCharacter(brush,stay?.kind||i,night)
  guestStamp=mix===1?{sheet,pose,night,kind:stay?.kind}:null
 }
 c.save();c.globalAlpha*=opacity;c.translate(cx,base);c.imageSmoothingQuality='high'
 const mirror=stay?.mirror??(special?stay.kind==='grass':stay&&stay.kind!=='room')
 if(mirror)c.scale(-1,1)
 const support=coffee?-size*162/627:0
 if(stay?.outdoor){
  const standing=stay.kind==='stand'||stay.kind==='deck'
  if(stay.kind==='step'){
   c.save();c.translate(size*.33,-size*.01);c.scale(1,.16)
   pool(c,0,0,size*.21,'#170f0bea');c.restore()
  }
  c.save();c.translate(0,-size*(stay.drop||.014));c.scale(1,.21)
  pool(c,0,0,size*(stay.drop ? .21 : standing ? .26 : .39),'#100b09dd')
  c.restore()
 }else if(stay?.kind==='room'){
  // The feet rest closer to the front of the cushion than the hips.
  if(coffee){
   c.save();c.translate(-.22*size,support+.05*size);c.scale(1,.2)
   pool(c,0,0,size*.17,'#24150bcc');c.restore()
   c.save();c.translate(.22*size,support-.26*size);c.rotate(-1.04);c.scale(1,.32)
   pool(c,0,0,size*.34,'#31190d85');c.restore()
  }
  c.save();c.translate(0,support);c.scale(1,.21)
  pool(c,0,0,size*.24,'#190d06ed');c.restore()
 }else{
  if(stay){
   c.save();c.translate(0,-size*.03);c.scale(1,.18)
   pool(c,0,0,size*.49,'#130f0bce');c.restore()
  }
  c.save();c.translate(0,city?-1:contact+1);c.scale(1,city?.23:.13)
  pool(c,1,0,size*.36,'#0d0705ec');c.restore()
 }
 if(!city){
  // Anchor shadows and breathing to the bamboo seat in scene coordinates.
  c.save();c.translate(185-cx,contact);c.scale(1,.11)
  pool(c,0,0,28,'#090403f5');c.restore()
  c.save();c.translate(12,397-base);c.scale(1,.17);pool(c,0,0,45,'#12090593');c.restore()}
 const breath=reduce||stay?0:Math.sin(t*(pose===2?1.31:1.94))*size*.005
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
 const paletteFor=dark=>scene==='stand'||scene==='bench'||scene==='front'||scene==='deck'||scene==='step'?
  (dark?['#c0a184','#837782','#545e82']:['#fff6e7','#e3d9d1','#c3c5cc']):
  scene==='grass'||scene==='lake'||scene==='vista'?
  (dark?['#344265','#566688','#99b4db']:['#998374','#d7b28d','#fff4cb']):
  scene==='room'?(dark?['#ffcb9e','#a28c89','#636f8a']:['#fff2da','#ddcec3','#baa99e']):
  scene===0?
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

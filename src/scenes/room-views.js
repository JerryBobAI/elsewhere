// A room belongs to one local viewpoint, never to every city sharing its outdoor plate.
const roomSites={'-0.9581,100.3581':'seaRoom','-13.525,-71.9722':'hillRoom','23.1339,-82.3661':'streetRoom'}
const roomViews={
 seaRoom:{title:'海景房',focus:0.49,box:[.081,.156,.921,.815],wood:'#85522f',images:[
  ["../../assets/images/rooms/seaRoom-day-small.webp","../../assets/images/rooms/seaRoom-day.webp"],
  ["../../assets/images/rooms/seaRoom-night-small.webp","../../assets/images/rooms/seaRoom-night.webp"]]},
 hillRoom:{title:'山景房',focus:0.5,box:[.114,.127,.886,.724],wood:'#452b20',images:[
  ["../../assets/images/rooms/hillRoom-day-small.webp","../../assets/images/rooms/hillRoom-day.webp"],
  ["../../assets/images/rooms/hillRoom-night-small.webp","../../assets/images/rooms/hillRoom-night.webp"]]},
 streetRoom:{title:'临街窗景',focus:.533,box:[.102,.111,.893,.777],wood:'#204441',images:[
  ["../../assets/images/rooms/streetRoom-day-small.webp","../../assets/images/rooms/streetRoom-day.webp"],
  ["../../assets/images/rooms/streetRoom-night-small.webp","../../assets/images/rooms/streetRoom-night.webp"]]}
}
function roomFor(s){
 if(s?.[0]!==4||s[6]!=='city'||unlocated(s))return
 const {city,km}=nearestCity(s[4],s[5])
 return km<=5?roomSites[city[1]+','+city[2]]:undefined
}
function syncRoomLook(){
 if(isProvence(state))return manorControls()
 const id=roomFor(state)
 player.classList.toggle('has-room',!!id)
 look.hidden=!id
 grip.hidden=!hasWindow(4)
 if(!id)return
 const room=roomViews[id]
 look.textContent=state[7]?(room.back||'回到户外'):room.action||(id==='streetRoom'?'到临街窗边':'进'+room.title)
 look.removeAttribute('data-hint')
 look.classList.toggle('returning',!!state[7])
}
function fadeOldView(){
  if(!reduce){
   const cover=document.createElement('canvas')
   cover.width=homeBase.width;cover.height=homeBase.height
   const c=cover.getContext('2d')
   c.drawImage(homeBase,0,0);c.drawImage(fx,0,0,cover.width,cover.height)
   cover.style.pointerEvents='none'
   fx.after(cover);homeBase.weatherCover=cover
   const fade=cover.animate([{opacity:1},{opacity:0}],{duration:400,easing:'ease-out',fill:'both'})
   fade.onfinish=()=>{if(homeBase.weatherCover===cover)clearWeatherCover()}
  }
}
async function switchRoomView(){
 const scene=state,id=roomFor(scene)
 if(!id||trip||look.hasAttribute('aria-busy'))return
 const target=scene.slice(0,7)
 if(!scene[7])target[7]=id
 look.setAttribute('aria-busy','true')
 try{
  // Keep the requested viewpoint, but preload the latest exposure before
  // committing it. Leaving the scene still cancels the handoff.
  for(;;){
   target[1]=scene[1];target[2]=scene[2]
   const season=pointSeason(target)
   const image=pointImage(pointLook(target),target[1],true,target[2],season)
   await image.ready
   if(state!==scene||trip||box.open||longListen?.active)return
   if(scene[1]!==target[1]||scene[2]!==target[2]||pointSeason(scene)!==season)continue
   if(!image.naturalWidth)return notify('画面载入失败，请重试')
   break
  }
  stopGlide();cancelDrag();clearDusk();clearWeatherCover();showControl(null);resetGuest()
  fadeOldView()
  // Keep the same owner for the local clock and any pending weather request.
  scene.length=7;scene[3]=0
  if(target[7])scene[7]=id
  if(id==='streetRoom')bus?.streetView?.(scene)
  render()
 }finally{look.removeAttribute('aria-busy')}
}
// Retain narrow jambs when the phone crop would otherwise lose both sides.
function roomBox(id,{x,y,w,h},W){
 const [l,t,r,b]=roomViews[id].box
 return {a:Math.max(.045*W,x+w*l),b:Math.min(.955*W,x+w*r),u:y+t*h,v:y+b*h}
}
function roomSides(c,image,id,crop,W){
 const [l,t,r,b]=roomViews[id].box,{a,b:end,u,v}=roomBox(id,crop,W)
 const w=image.naturalWidth,h=image.naturalHeight
 for(const [edge,src,left,width] of [[crop.x+l*crop.w,l-.03,0,a],[W-crop.x-r*crop.w,r,end,W-end]]){
  if(edge<width-.5)c.drawImage(image,src*w,t*h,.03*w,(b-t)*h,left,u,width,v-u)
 }
}
function roomSash(id,W,H,value){
 const {a,b,u,v}=roomBox(id,pointCrop(id,W,H,1672/941),W)
 const railWidth=Math.max(3,Math.min(22,W*.015,(v-u)*.06))
 const left=a+railWidth/2,right=b-railWidth/2
 return {scale:1,x:0,a,b,u,v,left,right,edge:left+(right-left)*value/100,top:(u+v)/2,railWidth}
}
function roomGlass(c,id,{edge,a,b,u,v,railWidth:w,top},t,rain,night){
 const x=edge-w/2
 c.save()
 c.beginPath();c.rect(edge,u,b-edge,v-u);c.clip()
 const glass=c.createLinearGradient(edge,u,b,v)
 glass.addColorStop(0,'#d8ecff21');glass.addColorStop(.42,'#daeaff06');glass.addColorStop(1,'#91c5e51c')
 c.fillStyle=glass;c.fillRect(edge,u,b-edge,v-u)
 if(rain&&b>edge+w/2)glassRain(c,t,rain,x,u,b-a,v-u,edge,b)
 c.restore()
 const rail=c.createLinearGradient(x,0,x+w,0)
 rail.addColorStop(0,'#1e1914');rail.addColorStop(.12,roomViews[id]?.wood||'#697975')
 rail.addColorStop(.75,roomViews[id]?.wood||'#697975');rail.addColorStop(1,'#191513')
 c.fillStyle=rail;c.fillRect(x,u,w,v-u)
 c.fillStyle=night?'#fff1ce20':'#fff1ce55';c.fillRect(x+w*.15,u,w*.08,v-u)
 c.fillStyle='#201b17';c.fillRect(x+w*.31,top-w*1.6,w*.38,w*3.2)
 c.fillStyle='#b5966b';c.fillRect(x+w*.36,top-w*1.5,w*.12,w*3)
}

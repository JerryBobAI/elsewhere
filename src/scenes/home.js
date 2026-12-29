// Only a rounded location may be restored. Tickets and favorites exclude home.
const homeCities=[
 ['北京',116.407,39.904,'国贸'],['上海',121.474,31.23,'陆家嘴'],
 ['杭州',120.155,30.274,'西湖'],['深圳',114.058,22.543,'福田']
]
const homeBase=document.createElement('canvas')
homeBase.hidden=true
const loungeChair=sceneImage()
const roomPlate=sceneImage(),roomNight=sceneImage(),valley=sceneImage(),homeSkies=[sceneImage(),sceneImage()]
const beijingSkies=[sceneImage(),sceneImage()]
// The offline file contains all views, but only the selected sky needs decoding.
function prepareRoom(index){
 if(!roomPlate.src){
  prepareTable(0,"../assets/images/scenes/table-day.webp")
  prepareTable(1,"../assets/images/scenes/table-night.webp")
  loungeChair.src="../assets/images/scenes/lounge-chair.webp"
  roomPlate.src="../assets/images/scenes/home.png"
  roomNight.src="../assets/images/scenes/home-interior-night.png"
 }
 if(index<0){
  if(!valley.src)valley.src="../assets/images/scenes/home-valley.png"
 }else if(index===0){
  if(!beijingSkies[0].src){
   beijingSkies[0].src="../assets/images/scenes/beijing-day.png"
   beijingSkies[1].src="../assets/images/scenes/beijing-night.png"
  }
 }else if(!homeSkies[0].src){
  homeSkies[0].src="../assets/images/scenes/home-day.png"
  homeSkies[1].src="../assets/images/scenes/home-night.png"
 }
}
const homeCity=(lon,lat)=>homeCities.findIndex(([,x,y])=>Math.hypot((lon-x)*Math.cos(lat*rad),lat-y)*111<45)
const homeNight=(lon)=>+(Math.cos((Date.now()/3600000+lon/15)*Math.PI/12)>0)
let homeFix=null,roomVersion=0,unbindHomeEntry
function homeSetup(){
 stopSpin()
 dialog('我在这里',`<div id="homeSetup">
 <small>把房间放在你所在的地方。定位不写入收藏和邀请。刷新后可从已保存的位置回家，移动后请重新定位。</small>
 <label><input type="checkbox" id="keepHome" checked><span>在此浏览器记住大致位置（经纬度保留两位小数）</span></label>
 <button class="primary" id="locateHome">${homeFix?'重新定位':'使用当前位置'}</button>
 ${syncsWeather(skyMode)?'<small>已开启全局天气同步。进入房间后会向 Open-Meteo 发送保留一位小数的经纬度。</small>':'<label><input type="checkbox" id="syncHome"><span>仅查询一次当地天气（可选）<br>仅向 <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> 发送四舍五入至 0.1° 的经纬度</span></label>'}
 <div role="status" id="homeStatus"></div>
 <small>也可以选一座城市，预览窗外</small><div id="homeChoices"></div>
 ${homeFix?'<button id="clearHome">移除位置</button>':''}</div>`)
 const setup=$('homeSetup'),status=$('homeStatus'),locate=$('locateHome')
 let current=0
 const valid=id=>id===current&&setup.isConnected&&box.open
 async function setPoint(lon,lat,preview,id){
  if(!valid(id))return
  const index=homeCity(lon,lat)
  let night=homeNight(lon),weather=0,source='模拟天气'
  if($('syncHome')?.checked){
   status.textContent='正在同步天气…'
   try{
    const url='https://api.open-meteo.com/v1/forecast?'+weatherGrid(lat,lon)+'&current=is_day,weather_code'
    const response=await fetch(url,{signal:AbortSignal.timeout(4500),referrerPolicy:'no-referrer'})
    const {current:{weather_code:code,is_day}}=await response.json()
    if(!response.ok||!Number.isInteger(code)||![0,1].includes(is_day))throw Error()
    weather=weatherEffect(code)
    night=1-is_day
    source='天气参考 Open-Meteo'
    if(!roomWeatherAllowed(weather,{lat,lon})){
     weather=0
     source='跟随当地昼夜 · 模拟天气'
    }
   }catch{source='同步失败 · 模拟天气'}
  }
  if(!valid(id))return
  if(!preview){
   const keep=$('keepHome').checked
   if(keep&&!save('home',[+lon.toFixed(2),+lat.toFixed(2)])){
    status.textContent='浏览器无法保存位置。取消勾选记住位置后可仅本次使用。'
    return
   }
   if(!keep&&read('home',null)&&!removeHomeFix(status))return
  }
  showHome({index,preview,night,weather,source,lon,lat})
  box.close()
  restoreButtonFocus(homeEntry)
  earth.scrollIntoView({block:'nearest',behavior:reduce?'instant':'smooth'})
 }
 locate.onclick=()=>{
  const id=++current
  status.textContent='正在定位…'
  const failed=error=>{
   if(!valid(id))return
   status.textContent=error?.code===1?'未获得定位权限。可在浏览器的网站设置中允许定位，或选城市预览。':'暂时无法定位。请检查系统定位服务，或选城市预览。'
  }
  if(!navigator.geolocation)return failed()
  navigator.geolocation.getCurrentPosition(({coords})=>setPoint(coords.longitude,coords.latitude,false,id),failed,{timeout:10000,maximumAge:0})
 }
 homeCities.forEach(([city,x,y])=>{
  const button=document.createElement('button')
  button.textContent=city
  button.onclick=()=>setPoint(x,y,true,++current)
  $('homeChoices').append(button)
 })
 if(homeFix)$('clearHome').onclick=()=>{
  if(!removeHomeFix(status))return
  unbindHomeEntry()
  unbindHomeEntry=null
  homeEntry.onclick=homeSetup
  homeFix=null;resetGlobeZoom();pose=facing(91);data.pop();draw();$('pin3').remove();homeEdit.hidden=true
  homeEntry.textContent='◎　我在这里';box.close();restoreButtonFocus(homeEntry)
 }
}
function removeHomeFix(status){
 try{localStorage.removeItem('elsehome');return true}
 catch{status.textContent='浏览器阻止清除位置，请在网站设置中清除本地数据。';return false}
}
function roomWeatherAllowed(w,{lat,lon}=homeFix){
 const kind=homeCity(lon,lat)>=0?'city':matchedEnvironment(lat,lon)
 return allowsWeather([4,0,0,0,lat,lon,kind],w)
}
function showHome(fix){
  homeFix=fix
  roomVersion++
  prepareRoom(fix.index)
  const {index,preview,night,weather,lon,lat}=fix
  const city=homeCities[index]?.[0]||'这里'
  data[3]=['我的房间',city,lon,lat,night,weather]
  const pin=$('pin3')||document.createElement('button')
  const homeLabel=index>=0?'回家 · '+city:'回家'
  pin.id='pin3';pin.className='pin';setPinName(pin,preview?'预览 · '+city:homeLabel)
  bindDestination(pin,roomScene)
  unbindHomeEntry??=bindDestination(homeEntry,roomScene)
  earth.append(pin)
  homeEntry.textContent='⌂　'+homeLabel+(preview?'（预览）':'')
  homeEdit.hidden=false
  resetGlobeZoom()
  pose=facing(lon,lat)
  draw()
}
function restoreHome(){
 const point=read('home',null)
 if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))return
 const [lon,lat]=point
 if(Math.abs(lon)>180||Math.abs(lat)>90)return
 showHome({lon,lat,index:homeCity(lon,lat),night:homeNight(lon),weather:0,source:'模拟天气',restored:true})
}
function roomScene(){
 return [3,homeFix.night,homeFix.weather]
}
homeEntry.onclick=homeSetup
homeEdit.onclick=homeSetup
function homeCaption(n,w,following){
 const {index,preview,source,weather,night}=homeFix
 const city=homeCities[index]
 credit.textContent=(preview?'预览':homeFix.restored?'已保存位置':'我在这里')+'　/　'+(city?city[0]+' · '+city[3]:'想象山景')
 credit.title='AI 构景 · '+(following||(n===night&&w===weather?source:'手动调整'))
 sky.setAttribute('aria-description',credit.title)
}
function beijingWinter(){
 return homeFix?.index===0&&seasonAt(homeFix.lat,homeFix.lon)==='winter'
}
function homeAudio(){
 const quiet=homeFix.index===2||homeFix.index<0
 recordedBed(bus,'interior','roomAir',.205)
 const season=seasonAt(homeFix.lat,homeFix.lon)
 const channel=quiet?recordedBed(bus,'canopy','roomCalm',0,bus.glass):recordedBed(bus,'street','roomRoad',0,bus.glass)
 const day=quiet?(season==='winter'?.105:.16):.21
 return dark=>channel.gain.setTargetAtTime(day*(dark?.67:1),audio.currentTime,.38)
}
function homeWindow(W,H){
 const scale=Math.max(W/1672,Math.min(H/941,W/635))
 const y=(H-941*scale)*(H>941*scale ? .59 : .7)
 // Keep the seat in frame without moving the camera when the person is hidden.
 const x=Math.max(W-1672*scale,Math.min((W-1672*scale)/2,W*.63-1418*scale))
 const left=Math.max(247,(32-x)/scale),right=Math.min(1415,(W-32-x)/scale)
 const top=Math.max(60,Math.min(H-62,y+347*scale))
 return {scale,x,y,left,right,top,railWidth:12,edge:left+(right-left)*aperture()}
}
function roomTransform(c,W,H){
 const {scale,x,y}=homeWindow(W,H)
 c.translate(x,y)
 c.scale(scale,scale)
 return scale
}
function glassClip(c){
 c.beginPath()
 c.rect(241,61,1180,532);c.clip()
}
// Use one silhouette for both exposures. The near arm also masks the seated guest.
const lounge={x:1197,y:420,size:546}
function clipNearArm(c){
 const {x,y,size}=lounge,u=size/1254
 c.translate(x,y);c.scale(u,u)
 c.beginPath();c.rect(-800,-800,3000,3000)
 c.moveTo(566,1200);c.lineTo(566,790)
 c.bezierCurveTo(566,609,643,552,794,540)
 c.lineTo(930,475);c.lineTo(1200,475);c.lineTo(1200,1200);c.closePath()
 c.clip('evenodd')
 c.scale(1/u,1/u);c.translate(-x,-y)
}
let eveningChair
function drawLounge(c,room,n){
 const {x,y,size}=lounge
 // Continue the existing sill and rug just behind the new silhouette.
 c.drawImage(room,1421,480,160,74,1421,554,160,40)
 c.drawImage(room,993,593,332,96,1340,593,332,96)
 c.drawImage(room,180,846,180,95,1243,846,215,95)
 c.drawImage(room,180,846,180,95,1458,846,214,95)
 c.save();c.translate(1480,902);c.scale(1,.25)
 pool(c,0,0,290,'#120908ed');c.restore()
 c.save();c.translate(x,y);c.scale(size/1254,size/1254)
 for(const [fx,fy] of [[140,1045],[550,1180],[1070,1080]]){
  c.save();c.translate(fx,fy);c.scale(1,.29);pool(c,0,0,115,'#180e08cc');c.restore()
 }
 c.restore()
 if(n&&!eveningChair){
  eveningChair=document.createElement('canvas')
  eveningChair.width=eveningChair.height=loungeChair.naturalWidth
  const b=eveningChair.getContext('2d'),w=eveningChair.width
  b.drawImage(loungeChair,0,0)
  const light=b.createLinearGradient(0,w*.8,w,0)
  light.addColorStop(0,'#ad947e');light.addColorStop(.55,'#706b6f');light.addColorStop(1,'#54556a')
  b.globalCompositeOperation='multiply';b.fillStyle=light;b.fillRect(0,0,w,w)
  b.globalCompositeOperation='destination-in';b.drawImage(loungeChair,0,0)
 }
 c.drawImage(n?eveningChair:loungeChair,x,y,size,size)
}
// Only the two small wisps animate. The full room can stay idle.
const steamLayers=new Map()
function clearSteam(){
 for(const layer of steamLayers.values())layer.remove()
 steamLayers.clear()
}
function cupSteam(key,x,y,size,alpha){
 let layer=steamLayers.get(key)
 if(reduce||alpha<=0||x+size<0||x-size>innerWidth||y-size>innerHeight){
  if(layer){layer.remove();steamLayers.delete(key)}
  return
 }
 if(!layer){
  layer=document.createElement('span')
  layer.className='cupSteam'
  layer.setAttribute('aria-hidden','true')
  layer.style.cssText='position:absolute;pointer-events:none;transform-origin:50% 100%;width:56px;height:80px;left:-28px;top:-80px'
  for(const second of [false,true]){
   const ribbon=document.createElement('canvas')
   ribbon.width=112;ribbon.height=160
   ribbon.style.cssText='position:absolute;inset:0;width:100%;height:100%;transform-origin:50% 100%'
   const b=ribbon.getContext('2d')
   b.scale(2,2)
   const g=b.createLinearGradient(0,80,0,0)
   for(const [p,a] of [[0,0],[.12,.85],[.38,1],[.76,.32],[1,0]])g.addColorStop(p,'rgba(255,249,239,'+a+')')
   b.strokeStyle=g
   b.beginPath()
   if(second){
    b.moveTo(34,80);b.bezierCurveTo(40,53,10,40,26,3)
   }else{
    b.moveTo(22,80);b.bezierCurveTo(11,57,38,46,19,22);b.quadraticCurveTo(12,12,15,0)
   }
   for(const [width,a] of [[16,.08],[11,.16],[7,.24],[4,.28],[2,.18]]){
    b.lineWidth=width;b.globalAlpha=a;b.stroke()
   }
   layer.append(ribbon)
   ribbon.animate([
    {opacity:0,transform:'scale(.6,.32)'},
    {opacity:1,transform:'scale(.9,.69) skewX(3deg)',offset:.38},
    {opacity:0,transform:'translate(-9px,-14px) scale(1.32,1) skewX(7deg)'}
   ],{duration:second?3480:4170,delay:second?-480:-1850,iterations:Infinity,easing:'ease-in-out'})
  }
  steamLayers.set(key,layer)
  view.append(layer)
 }
 layer.style.transform='translate('+x+'px,'+y+'px) scale('+size/80+')'
 layer.style.opacity=alpha
}
document.addEventListener('visibilitychange',()=>{
 for(const layer of steamLayers.values())for(const a of layer.getAnimations({subtree:true})){
  if(document.hidden)a.pause()
  else a.play()
 }
})
// Feather the cleared wood inside the tabletop. Never touch the book or rim.
const clearTables=[]
function prepareTable(n,src){
 const im=sceneImage()
 im.onload=()=>{
  const tile=document.createElement('canvas')
  tile.width=292;tile.height=222
  const b=tile.getContext('2d')
  b.drawImage(im,0,0)
  b.globalCompositeOperation='destination-in'
  for(const [w,h,start,end] of [[292,0,.22,.92],[0,222,.045,.91]]){
   const g=b.createLinearGradient(0,0,w,h)
   g.addColorStop(0,'transparent');g.addColorStop(start,'black')
   g.addColorStop(end,'black');g.addColorStop(1,'transparent')
   b.fillStyle=g;b.fillRect(0,0,292,222)
  }
  clearTables[n]=tile
  if(state?.[0]===3)paint()
 }
 im.src=src
}
// Update both exposures during a dissolve, using the same opacity as the guest.
function syncRoomTable(alpha){
 function update(canvas){
  if(!canvas||canvas.roomVersion!==roomVersion||canvas.tableAlpha===alpha)return
  const tile=clearTables[canvas.exposure]
  if(!tile)return
  const c=canvas.getContext('2d')
  if(canvas.tableAlpha){
   // Re-sample the original cup instead of accumulating translucent stamps.
   c.save();c.beginPath();c.rect(558,761,150,115);c.clip()
   c.drawImage(canvas.exposure?roomNight:roomPlate,0,0,1672,941)
   c.restore()
  }
  if(alpha){
   c.save();c.globalAlpha=alpha;c.drawImage(tile,560,763,146,111);c.restore()
  }
  canvas.tableAlpha=alpha
 }
 update(homeBase)
 update(view.querySelector('.dusk canvas'))
}
function drawRoom(canvas,n){
 const W=innerWidth,H=innerHeight,room=n?roomNight:roomPlate
 const i=homeFix.index,sky=i===0?beijingSkies[n]:i<0?valley:homeSkies[n]
 if(!room.naturalWidth||!sky.naturalWidth||!loungeChair.complete)return
 const winter=beijingWinter()
 if(canvas.winter===winter&&canvas.roomVersion===roomVersion&&canvas.exposure===n&&canvas.width===fx.width&&canvas.height===fx.height)return
 canvas.winter=winter;canvas.roomVersion=roomVersion;canvas.exposure=n;canvas.tableAlpha=0
 canvas.width=fx.width;canvas.height=fx.height
 const c=canvas.getContext('2d')
 c.scale(canvas.width/W,canvas.height/H)
 c.fillStyle='#0b1016';c.fillRect(0,0,W,H)
 const scale=roomTransform(c,W,H)
 c.drawImage(room,0,0,1672,941)
 c.save()
 glassClip(c)
 const sw=i<=0?sky.width:sky.width/2,sh=i===0?sky.height:sky.height/2
 const x=i<0?0:i%2*sw,y=(i<0?n:Math.floor(i/2))*sh
 const crop=(sw-8)*532/1180
 const focus=i<0 ? .45+.18*Math.sin(homeFix.lon+homeFix.lat):.29
 c.drawImage(sky,x+4,y+(sh-crop)*focus,sw-8,crop,241,61,1180,532)
 if(winter)softenPlanting(c,{x:241,y:61,w:1180,h:532},[[.5,.68,1,.125],[.5,.99,1,.12]],.82)
 c.restore()
 if(loungeChair.naturalWidth)drawLounge(c,room,n)
 if(H>941*scale+1){
  const fade=c.createLinearGradient(0,0,0,941)
  for(const [p,a] of [[0,1],[.08,0],[.82,0],[1,1]])fade.addColorStop(p,'rgba(11,16,22,'+a+')')
  c.fillStyle=fade;c.fillRect(0,0,1672,941)
 }
}
function homeFrame(c,W,H,t){
 const {edge,left,railWidth,x,scale}=homeWindow(W,H)
 const lo=Math.max(241,-x/scale)-16,hi=Math.min(1421,(W-x)/scale)+16
 const dark=nightLevel()
 c.save();roomTransform(c,W,H);glassClip(c)
 if(localSession?.shade)localSession.drawSky(c,241,61,1180,532)
 for(let w=1;w<=2;w++){
  if(!weatherLevels[w])continue
  const rain=w===1
  const haze=c.createLinearGradient(0,61,0,593)
  haze.addColorStop(0,rain?'#142939':'#dce6ef')
  haze.addColorStop(.62,rain?'#50667b':'#c1d2e0')
  haze.addColorStop(1,rain?'#162835':'#7c91a6')
  c.globalAlpha=weatherLevels[w]*(rain ? .36-.16*dark : .48-.26*dark)
  c.fillStyle=haze;c.fillRect(241,61,1180,532)
  c.save();c.translate(241,61)
  if(rain)fallingRain(c,1180,532,t,weatherLevels[1],parts.length,lo-241,hi-241)
  else fallingSnow(c,1180,532,t,weatherLevels[2],dark,lo-241,hi-241,drops)
  c.restore()
 }
 c.globalAlpha=1
 c.save()
 c.beginPath();c.rect(edge,61,1180,532);c.clip()
 c.translate(edge-left,0)
 const reflection=c.createLinearGradient(241,0,1421,0)
 reflection.addColorStop(0,dark>.5?'#ffdab122':'#ffffff2b')
 reflection.addColorStop(.17,'#e3edf500')
 reflection.addColorStop(.88,'#e3edf500')
 reflection.addColorStop(1,'#07131d22')
 c.fillStyle=reflection;c.fillRect(241,61,1180,532)
 if(weatherLevels[1])glassRain(c,t,weatherLevels[1],241,61,1180,532,lo-edge+left,hi-edge+left)
 c.restore()
 const rail=c.createLinearGradient(edge-railWidth/2,0,edge+railWidth/2,0)
 rail.addColorStop(0,'#14191e');rail.addColorStop(.24,'#858381')
 rail.addColorStop(.38,'#414347');rail.addColorStop(1,'#15191e')
 c.fillStyle=rail;c.fillRect(edge-railWidth/2,61,railWidth,532)
 c.restore()
}
loungeChair.onerror=()=>{if(state?.[0]===3)drawRoom(homeBase,state[1])}
for(const im of [loungeChair,roomPlate,roomNight,valley,...homeSkies,...beijingSkies])im.onload=()=>{
 if(typeof paint==='function'&&state?.[0]===3&&!view.querySelector('.dusk')){drawRoom(homeBase,state[1]);paint()}
}

// Only a rounded location may be restored. Tickets and favorites exclude home.
const homeCities=[
 ['北京',116.407,39.904,'国贸'],['上海',121.474,31.23,'陆家嘴'],
 ['杭州',120.155,30.274,'西湖'],['深圳',114.058,22.543,'福田']
]
const homeBase=document.createElement('canvas')
homeBase.hidden=true
const roomPlate=new Image(),roomNight=new Image(),valley=new Image(),homeSkies=[new Image(),new Image()]
const beijingSkies=[new Image(),new Image()]
// The offline file contains all views, but only the selected sky needs decoding.
function prepareRoom(index){
 if(!roomPlate.src){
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
 <label><input type="checkbox" id="syncHome"><span>同步当地天气（可选）<br>仅向 <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> 发送四舍五入至 0.1° 的经纬度</span></label>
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
  if($('syncHome').checked){
   status.textContent='正在同步天气…'
   try{
    const url='https://api.open-meteo.com/v1/forecast?latitude='+lat.toFixed(1)+'&longitude='+lon.toFixed(1)+'&current=is_day,weather_code'
    const response=await fetch(url,{signal:AbortSignal.timeout(4500),referrerPolicy:'no-referrer'})
    const {current:{weather_code:code,is_day}}=await response.json()
    if(!response.ok||!Number.isInteger(code)||![0,1].includes(is_day))throw Error()
    night=1-is_day
    weather=(code>=71&&code<=77)||code===85||code===86?2:code>=51?1:0
    source='天气参考 Open-Meteo'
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
  homeEntry.focus({preventScroll:true})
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
  homeEntry.textContent='◎　我在这里';box.close();homeEntry.focus()
 }
}
function removeHomeFix(status){
 try{localStorage.removeItem('elsehome');return true}
 catch{status.textContent='浏览器阻止清除位置，请在网站设置中清除本地数据。';return false}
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
function homeCaption(n,w){
 const {index,preview,source,weather,night}=homeFix
 const city=homeCities[index]
 credit.textContent=(preview?'预览':homeFix.restored?'已保存位置':'我在这里')+'　/　'+(city?city[0]+' · '+city[3]:'想象山景')
 credit.title='AI 构景 · '+(n===night&&w===weather?source:'手动调整')
 sky.setAttribute('aria-description',credit.title)
}
function homeAudio(layer,w){
 const quiet=homeFix.index===2||homeFix.index<0
 bus.jobs=[]
 windowAudio(bus,w,true)
 layer(170,.018,.07)
 const outside=(hz,level,rate)=>layer(hz,level,rate,false,bus.glass)
 outside(quiet?390:125,quiet ? .025 : .09,.09)
 outside(720,.02,.17)
 outside(3400,.012,.12)
 bus.wet=outside(2400,w===1 ? .021 : 0,.12)
 bus.snow=outside(195,w===2 ? .07 : 0,.18)
}
// The sash, hit target and glass use one coordinate system, even on cropped screens.
function homeWindow(W,H){
 const scale=Math.max(W/1672,Math.min(H/941,W/635))
 const y=(H-941*scale)*(H>941*scale ? .59 : .22),x=(W-1672*scale)/2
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
 c.moveTo(241,61);c.lineTo(1421,61);c.lineTo(1421,581)
 c.quadraticCurveTo(1400,584,1387,593)
 c.lineTo(241,593);c.closePath();c.clip()
}
function drawRoom(canvas,n){
 const W=innerWidth,H=innerHeight,room=n?roomNight:roomPlate
 const i=homeFix.index,sky=i===0?beijingSkies[n]:i<0?valley:homeSkies[n]
 if(!room.naturalWidth||!sky.naturalWidth)return
 if(canvas.roomVersion===roomVersion&&canvas.exposure===n&&canvas.width===fx.width&&canvas.height===fx.height)return
 canvas.roomVersion=roomVersion;canvas.exposure=n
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
 c.restore()
 if(H>941*scale+1){
  const fade=c.createLinearGradient(0,0,0,941)
  for(const [p,a] of [[0,1],[.08,0],[.82,0],[1,1]])fade.addColorStop(p,'rgba(11,16,22,'+a+')')
  c.fillStyle=fade;c.fillRect(0,0,1672,941)
 }
}
// Keep the same particle seeds throughout a visit, including during dusk.
function glassSprite(kind){
 const tile=document.createElement('canvas')
 tile.width=tile.height=48
 const g=tile.getContext('2d')
 if(kind==='bead'){
  const water=g.createLinearGradient(0,3,0,45)
  for(const [pos,color] of [[0,'#102333aa'],[.24,'#16233477'],[.55,'#10202f18'],[.84,'#dceefa99'],[1,'#ffffffdd']])water.addColorStop(pos,color)
  g.beginPath();g.ellipse(24,24,20,21,0,0,7)
  g.fillStyle=water;g.fill()
  g.lineWidth=2;g.strokeStyle='#06132370';g.stroke()
  g.fillStyle='#ffffffeb';g.beginPath();g.ellipse(16,10,5,2.2,-.5,0,7);g.fill()
 }else{
  const snow=g.createRadialGradient(24,24,0,24,24,24)
  snow.addColorStop(0,'#fff')
  snow.addColorStop(kind==='near' ? .2 : .56,kind==='near'?'#eff7ffbb':'#f6fbffef')
  snow.addColorStop(1,'#daeaff00')
  g.fillStyle=snow;g.fillRect(0,0,48,48)
 }
 return tile
}
const bead=glassSprite('bead'),flake=glassSprite('flake'),softFlake=glassSprite('near')
function homeRain(c,t,left,right){
 const wind=.095+.036*Math.sin(t*.86)
 // Rain beyond the pane is motion blurred. Drops on the pane move independently.
 c.strokeStyle='#e4f0ff'
 for(const [a,b,z,k] of drops){
  const y=36+(b*590+t*(340+620*z))%590
  const x=220+a*1290-y*wind
  if(x<left||x>right)continue
  const length=5+z*16
  c.globalAlpha=weatherLevels[1]*(.07+.18*z)*(.7+k*.6)
  c.lineWidth=.5+.8*z
  c.beginPath();c.moveTo(x,y);c.lineTo(x-wind*length,y+length);c.stroke()
 }
}
function homeBeads(c,t,dark,left,right){
 // The largest drops lead each run. Smaller beads disappear along its wet trail.
 const trails=new Map()
 for(const [a,b,z,k] of drops){
  if(241+a*1180<left||241+a*1180>right)continue
  const column=Math.floor(a*162)
  let x=241+a*1180,y=61+b*532,r=.65+3.2*z**5,stretch=1
  if(z>.974){
   const phase=(b+t*(.072+.083*k))%1
   const f=Math.max(0,(phase-.49)/.51)
   const travel=560*f*f
   y=44+travel
   x+=1.7*Math.sin(y*.078+k*19)+.7*Math.sin(y*.22)
   r*=.65+Math.min(1,phase*2)*.65
   stretch=1+f*.95
   if(f>0){
    const len=Math.min(travel,35+115*f)
    trails.set(column,[y,len])
    c.globalAlpha=weatherLevels[1]*.13;c.lineWidth=r*.67;c.strokeStyle='#d9edff'
    c.beginPath();c.moveTo(x,y)
    for(let j=5;j<len;j+=5)c.lineTo(241+a*1180+1.7*Math.sin((y-j)*.078+k*19),y-j)
    c.stroke()
   }
  }else{
   const run=trails.get(column)
   if(run&&y<run[0]&&y>run[0]-run[1])continue
   r*=.8+.2*Math.sin(k*34+t*(.4+k))
  }
  c.globalAlpha=weatherLevels[1]*Math.min(1,.52+.14*r+.08*dark)
  c.drawImage(bead,x-r,y-r*stretch,2*r,2*r*stretch)
 }
}
function homeSnow(c,t,dark,left,right){
 // Far specks drift together. The nearest flakes fall faster and out of focus.
 const gust=32*Math.sin(t*.49)+13*Math.sin(t*.91)
 for(const [a,b,z,k] of drops){
  const depth=z*z
  const speed=(22+71*depth)*(.72+.56*k)
  const y=34+(b*590+t*speed)%590
  const x=122+a*1410+(gust+Math.sin(t*(.55+k)+a*100)*23)*(.28+depth)+y*.065
  if(x<left||x>right)continue
  const near=z>.948
  const r=near?5+6*k:.64+2.65*depth
  c.globalAlpha=weatherLevels[2]*(near ? .27 : .28+.55*z)*(.9+.1*Math.sin(t*2+k*31))*(1-.2*dark)
  c.drawImage(near?softFlake:flake,x-r,y-r,r*2,r*(1.65+k*.65))
 }
}
function homeFrame(c,W,H,t){
 const {edge,left,railWidth,x,scale}=homeWindow(W,H)
 const lo=Math.max(241,-x/scale)-16,hi=Math.min(1421,(W-x)/scale)+16
 const dark=nightLevel()
 c.save();roomTransform(c,W,H);glassClip(c)
 for(let w=1;w<=2;w++){
  if(!weatherLevels[w])continue
  const rain=w===1
  const haze=c.createLinearGradient(0,61,0,593)
  haze.addColorStop(0,rain?'#142939':'#dce6ef')
  haze.addColorStop(.62,rain?'#50667b':'#c1d2e0')
  haze.addColorStop(1,rain?'#162835':'#7c91a6')
  c.globalAlpha=weatherLevels[w]*(rain ? .36-.16*dark : .48-.26*dark)
  c.fillStyle=haze;c.fillRect(241,61,1180,532)
  if(rain)homeRain(c,t,lo,hi)
  else homeSnow(c,t,dark,lo,hi)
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
 if(weatherLevels[1])homeBeads(c,t,dark,lo-edge+left,hi-edge+left)
 c.restore()
 const rail=c.createLinearGradient(edge-railWidth/2,0,edge+railWidth/2,0)
 rail.addColorStop(0,'#14191e');rail.addColorStop(.24,'#858381')
 rail.addColorStop(.38,'#414347');rail.addColorStop(1,'#15191e')
 c.fillStyle=rail;c.fillRect(edge-railWidth/2,61,railWidth,532)
 c.restore()
}
for(const im of [roomPlate,roomNight,valley,...homeSkies,...beijingSkies])im.onload=()=>{
 if(typeof paint==='function'&&state?.[0]===3&&!view.querySelector('.dusk'))drawRoom(homeBase,state[1])
}

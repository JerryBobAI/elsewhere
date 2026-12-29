// Each exposure shares the same framing. Tiny catalog covers never request full plates.
// Local illustrations belong to private coordinates. Anonymous invitations
// deliberately carry only the generic terrain plate.
const vistas={
 ...regionalArt,
 provence:{name:'南法庄园',focus:.466,card:['南法庄园','想和你在窗边听一会儿泉水。','#ffe6b8'],images:[
  ["../../assets/images/vistas/provence-day-small.webp","../../assets/images/vistas/provence-day.webp"],
  ["../../assets/images/vistas/provence-night-small.webp","../../assets/images/vistas/provence-night.webp"]
 ]},
 osaka:{name:'大阪',focus:0.406,images:[
  ["../../assets/images/vistas/osaka-day-small.webp","../../assets/images/vistas/osaka-day.webp"],
  ["../../assets/images/vistas/osaka-night-small.webp","../../assets/images/vistas/osaka-night.webp"]
 ]},
 nagoya:{name:'名古屋',focus:0.535,images:[
  ["../../assets/images/vistas/nagoya-day-small.webp","../../assets/images/vistas/nagoya-day.webp"],
  ["../../assets/images/vistas/nagoya-night-small.webp","../../assets/images/vistas/nagoya-night.webp"]
 ]},
 paris:{name:'巴黎',focus:0.56,images:[
  ["../../assets/images/vistas/paris-day-small.webp","../../assets/images/vistas/paris-day.webp"],
  ["../../assets/images/vistas/paris-night-small.webp","../../assets/images/vistas/paris-night.webp"]
 ]},
 beijing:{name:'北京',focus:0.595,images:[
  ["../../assets/images/vistas/beijing-day-small.webp","../../assets/images/vistas/beijing-day.webp"],
  ["../../assets/images/vistas/beijing-night-small.webp","../../assets/images/vistas/beijing-night.webp"]
 ]},
 shanghai:{name:'上海',focus:0.417,images:[
  ["../../assets/images/vistas/shanghai-day-small.webp","../../assets/images/vistas/shanghai-day.webp"],
  ["../../assets/images/vistas/shanghai-night-small.webp","../../assets/images/vistas/shanghai-night.webp"]
 ]},
 anji:{name:'安吉',focus:0.535,images:[
  ["../../assets/images/vistas/anji-day-small.webp","../../assets/images/vistas/anji-day.webp"],
  ["../../assets/images/vistas/anji-night-small.webp","../../assets/images/vistas/anji-night.webp"]
 ]}
}
// A single illustrative anchor, never a proximity match for neighboring farms.
const provenceScene=[4,0,0,100,43.86,5.98,'farm']
const isProvence=s=>s?.[0]===4&&s[6]==='farm'&&s[4]===provenceScene[4]&&s[5]===provenceScene[5]
function localVista(s){
 if(isProvence(s))return manorIds[s[8]||0]
 const sample=localSounds[localSound(s)]
 if(sample)return sample[0]
 if(unlocated(s))return
 return s[6]==='city'?streetView(s):landscapeView(s)
}
// Use the same 384 × 216 plate coordinates for live crops, cards and thumbnails.
// Interior edges measured on the 384 × 216 previews. The path is the
// exposed opening, including the space above the far side of the street.
const rainOpenings={
 metro:[[135,0],[384,0],[384,216],[287,216],[161,123],[126,123],[126,36]],
 market:[[151,0],[384,0],[384,216],[110,216],[117,161],[100,159],[100,87],[128,86],[145,104],[151,90],[132,63],[157,52]],
 bazaar:[[118,0],[384,0],[384,22],[339,57],[333,127],[302,153],[302,216],[98,216],[98,194],[155,181],[155,149],[131,148],[131,41],[146,39]],
 baywalk:[[44,0],[116,33],[111,62],[83,74],[83,216],[384,216],[384,0]],
 quayTown:[[0,0],[384,0],[384,11],[349,15],[295,59],[295,73],[344,70],[344,163],[351,180],[384,188],[384,216],[0,216]],
 provence:[[84,0],[384,0],[384,193],[180,193],[164,180],[128,180],[93,185],[84,177]],
 city:[[0,0],[99,0],[150,16],[214,33],[300,48],[300,176],[322,181],[322,216],[0,216]],
 farm:[[68,38],[109,30],[175,17],[244,0],[384,0],[384,216],[98,216],[98,130],[68,126]],
 harbor:[[28,0],[70,46],[153,35],[249,22],[354,12],[384,5],[384,164],[311,191],[151,171],[64,155],[28,149]],
 paris:[[0,0],[298,0],[355,66],[355,149],[314,162],[298,180],[266,191],[266,216],[0,216]],
 tokyoView:[[0,0],[341,0],[299,40],[299,61],[337,43],[337,64],[357,65],[357,126],[295,132],[233,143],[151,153],[0,177]],
 osaka:[[43,0],[106,55],[50,58],[50,164],[211,157],[307,128],[301,96],[321,55],[321,40],[302,32],[295,0]]
}
function clipRainOpening(c,id,x,y,w,h){
 const outline=rainOpenings[id]
 if(!outline)return
 c.beginPath()
 for(const [u,v] of outline)c.lineTo(x+w*u/384,y+h*v/216)
 c.closePath();c.clip()
}
function clipTeaTerrace(c,plate,crop,W,H){
 const sx=W/plate.width,sy=H/plate.height
 c.save()
 c.translate(crop.x*sx,crop.y*sy)
 c.scale(crop.w*sx/384,crop.h*sy/216)
 c.beginPath()
 c.moveTo(0,0);c.lineTo(229,0);c.lineTo(232,7)
 c.lineTo(301,35);c.lineTo(308,35);c.lineTo(319,31);c.lineTo(319,35);c.lineTo(343,33);c.lineTo(343,37);c.lineTo(348,37);c.lineTo(348,33);c.lineTo(359,31)
 c.lineTo(359,135);c.lineTo(355,135);c.lineTo(355,141)
 c.lineTo(332,149);c.lineTo(332,153);c.lineTo(327,154);c.lineTo(331,161)
 c.lineTo(177,216);c.lineTo(0,216);c.closePath()
 c.roundRect(333,37,25,32,7)
 c.restore()
 c.clip('evenodd')
}
const vistaLamps={
 plaza:[[.24,.50],[.756,.478]],seafront:[[.357,.307],[.74,.333]],
 harbor:[[.694,.286],[.909,.371],[.847,.488]],
 grove:[[.512,.66],[.43,.697]],ridgecity:[[.52,.407],[.451,.76],[.96,.49]],
 wheat:[[.512,.45],[.605,.45]],
 canal:[[.33,.41],[.584,.348]],metro:[[.762,.59],[.895,.555]],
 river:[[.686,.703],[.38,.58]],market:[[.071,.179],[.262,.278]],
 oldtown:[[.313,.599],[.639,.47]],
 osaka:[[.85,.27],[.666,.33],[.316,.28]],
 nagoya:[[.326,.37],[.92,.43],[.393,.54]],
 paris:[[.738,.215],[.47,.61],[.574,.21]],
 beijing:[[.602,.47],[.704,.432],[.126,.425]],
 shanghai:[[.933,.18],[.37,.25],[.648,.145]],
 anji:[[.9,.24],[.56,.649],[.433,.62]]
}
function vistaAmbient(c,id,w,h,t,night,clear){
 c.save()
 c.scale(w,h)
 function glow(x,y,r,color,alpha){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color+'00')
  c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 if(night){
  c.globalCompositeOperation='screen'
  for(const [x,y] of vistaLamps[id]||[])
   glow(x,y,.031,'#ffcf97',.053+.016*Math.sin(t*.75+x*40))
 }else if(clear){
  // A moving patch of sunlight passes across the lane or the tea fields.
  c.globalCompositeOperation='soft-light'
  glow(.51+.26*Math.sin(t*.12),id==='anji'?.76:.87,.32,'#ffedbb',.052*clear)
 }
 c.globalCompositeOperation='source-over'
 if(id==='anji'){
  c.save()
  c.scale(1,.15)
  for(let i=0;i<3;i++)
   glow(.4+.18*Math.sin(t*.083+i),2.4+i*.26,.24,'#deefff',night?.047:.105)
  c.restore()
 }
 if(id==='shanghai')riverBoat(c,t,night)
 if(id==='nagoya')crossingSignal(c,glow)
 c.restore()
}
function riverBoat(c,t,night){
  // Stay between the far quay and the foreground balustrade.
  const x=((t+34)%114)/114
  c.save()
  c.translate(x,.676+.0006*Math.sin(t*2))
  c.globalAlpha=Math.max(0,Math.min(1,(x-.11)*16,(.806-x)*16))
  c.fillStyle='#d8edf58c'
  c.beginPath();c.moveTo(-.026,0);c.lineTo(-.087,.003);c.lineTo(-.028,.002);c.fill()
  c.fillStyle=night?'#121a2a':'#354454'
  c.beginPath();c.moveTo(-.028,-.007);c.lineTo(.029,-.007);c.lineTo(.021,0);c.lineTo(-.026,0);c.fill()
  c.fillStyle=night?'#626679':'#eee6d6'
  c.fillRect(-.022,-.014,.043,.007);c.fillRect(.006,-.019,.012,.005)
  c.fillStyle=night?'#ffdf99':'#395060'
  for(let i=0;i<9;i++)c.fillRect(-.02+i*.0045,-.013,.003,.004)
  c.restore()
}
function crossingSignal(c,glow){
  const elapsed=bus?.study?.crossingAge
  if(elapsed>=0&&elapsed<8){
   const x=Math.floor(elapsed*2)%2?.648:.569,y=.338
   glow(x,y,.032,'#ff2408',.82)
   c.fillStyle='#ff6042';c.beginPath();c.ellipse(x,y,.006,.011,0,0,Math.PI*2);c.fill()
  }
}

const pointArt={
 lake:[
  ["../../assets/images/points/lake-day-small.webp","../../assets/images/points/lake-day.webp"],
  ["../../assets/images/points/lake-night-small.webp","../../assets/images/points/lake-night.webp"],
 ],
 desert:[
  ["../../assets/images/points/desert-day-small.webp","../../assets/images/points/desert-day.webp"],
  ["../../assets/images/points/desert-night-small.webp","../../assets/images/points/desert-night.webp"],
 ],
 grass:[
  ["../../assets/images/points/grass-day-small.webp","../../assets/images/points/grass-day.webp"],
  ["../../assets/images/points/grass-night-small.webp","../../assets/images/points/grass-night.webp"],
 ],
 mountain:[
  ["../../assets/images/points/mountain-day-small.webp","../../assets/images/points/mountain-day.webp"],
  ["../../assets/images/points/mountain-night-small.webp","../../assets/images/points/mountain-night.webp"],
 ],
 city:[
  ["../../assets/images/regional/bookshop-day-small.webp","../../assets/images/regional/bookshop-day.webp"],
  ["../../assets/images/regional/bookshop-night-small.webp","../../assets/images/regional/bookshop-night.webp"],
 ],
 forest:[
  ["../../assets/images/points/forest-day-small.webp","../../assets/images/points/forest-day.webp"],
  ["../../assets/images/points/forest-night-small.webp","../../assets/images/points/forest-night.webp"],
 ],
 farm:[
  ["../../assets/images/points/farm-day-small.webp","../../assets/images/points/farm-day.webp"],
  ["../../assets/images/points/farm-night-small.webp","../../assets/images/points/farm-night.webp"],
 ],
 sea:[
  ["../../assets/images/points/sea-day-small.webp","../../assets/images/points/sea-day.webp"],
  ["../../assets/images/points/sea-night-small.webp","../../assets/images/points/sea-night.webp"],
 ],
 ice:[
  ["../../assets/images/points/ice-day-small.webp","../../assets/images/points/ice-day.webp"],
  ["../../assets/images/points/ice-night-small.webp","../../assets/images/points/ice-night.webp"],
 ],
}
// Product limits for simulated weather, not a climate model. Treat shared
// coastal and city frames by location, and retain snow in mountain passes.
const omittedWeather={provence:2,quayTown:2,greenInlet:2,tidalCreek:2,scrubBay:2,dryCoast:2,dryRidge:2,warmCoast:2,desert:2,sandveld:2,canyon:2,bazaar:2,grove:2,tropical:2,shoal:2,ice:1,polar:1}
function localWeatherAllowed(s,w){
 if(isProvence(s))return w!==2
 const [,,,,a,b,kind]=s
 const lat=Math.abs(a)
 const coast=kind==='city'?coastProfile(nearestCity(a,b)):null
 if(w===1)return coast?!!(coast.rain&(1<<(climateMonth(a,b)-1))):lat<70
 const metres=kind==='sea'?0:altitudeBand(a,b)
 const month=climateMonth(a,b)
 if(!snowSeason(a,month,metres))return false
 const signal=climateSignal(a,b,month)
 if(metres<1500&&kind!=='sea'&&(signal===0||signal===3))return false
 // A cool monthly normal alone is insufficient for simulated snowfall
 // in the lowest elevation band in Western Australia, including rural pins.
 if(signal===1&&metres===0&&a<0&&a>-36&&b>110&&b<129)return false
 if(kind==='ice')return true
 if(kind==='mountain')return metres>=3000||lat>=35
 if(kind==='sea')return lat>=45
 if(kind==='city'){
  if(coast&&!(coast.snow&(1<<(month-1))))return false
  const id=localVista(s)||s[6]
  if(omittedWeather[id]===w)return false
  if(metres>=3000)return true
  // Warm, low-lying coasts can share the same photograph as colder ports.
  if(a>=0&&a<33&&b>=-18&&b<=100)return false
  if(a>0&&a<38&&b>=-125&&b<=-116)return false
  if(a<0&&a>-36&&b>110&&b<155)return false
 }
 return lat>=27||metres>=3000
}
// A source checkout loads WebP directly. The offline build indexes inert data blocks.
// Neither the regional index nor the blocks belong to an anonymous invitation.
// Dormant vegetation, without baked-in snow. Only complete pairs are listed.
const winterViews={
 kyotoEngawa:[["../../assets/images/winter/kyotoEngawa-day-small.webp","../../assets/images/winter/kyotoEngawa-day.webp"],["../../assets/images/winter/kyotoEngawa-night-small.webp","../../assets/images/winter/kyotoEngawa-night.webp"]],
 suzhouGallery:[["../../assets/images/winter/suzhouGallery-day-small.webp","../../assets/images/winter/suzhouGallery-day.webp"],["../../assets/images/winter/suzhouGallery-night-small.webp","../../assets/images/winter/suzhouGallery-night.webp"]],
 tokyoView:[["../../assets/images/winter/tokyoView-day-small.webp","../../assets/images/winter/tokyoView-day.webp"],["../../assets/images/winter/tokyoView-night-small.webp","../../assets/images/winter/tokyoView-night.webp"]],
 nagoya:[["../../assets/images/winter/nagoya-day-small.webp","../../assets/images/winter/nagoya-day.webp"],["../../assets/images/winter/nagoya-night-small.webp","../../assets/images/winter/nagoya-night.webp"]],
 metro:[["../../assets/images/winter/metro-day-small.webp","../../assets/images/winter/metro-day.webp"],["../../assets/images/winter/metro-night-small.webp","../../assets/images/winter/metro-night.webp"]],
 oldtown:[["../../assets/images/winter/oldtown-day-small.webp","../../assets/images/winter/oldtown-day.webp"],["../../assets/images/winter/oldtown-night-small.webp","../../assets/images/winter/oldtown-night.webp"]],
 baywalk:[["../../assets/images/winter/baywalk-day-small.webp","../../assets/images/winter/baywalk-day.webp"],["../../assets/images/winter/baywalk-night-small.webp","../../assets/images/winter/baywalk-night.webp"]],
 boreal:[["../../assets/images/winter/boreal-day-small.webp","../../assets/images/winter/boreal-day.webp"],["../../assets/images/winter/boreal-night-small.webp","../../assets/images/winter/boreal-night.webp"]],
 beijing:[["../../assets/images/winter/beijing-day-small.webp","../../assets/images/winter/beijing-day.webp"],["../../assets/images/winter/beijing-night-small.webp","../../assets/images/winter/beijing-night.webp"]],
 canal:[["../../assets/images/winter/canal-day-small.webp","../../assets/images/winter/canal-day.webp"],["../../assets/images/winter/canal-night-small.webp","../../assets/images/winter/canal-night.webp"]],
 city:[["../../assets/images/winter/city-day-small.webp","../../assets/images/winter/city-day.webp"],["../../assets/images/winter/city-night-small.webp","../../assets/images/winter/city-night.webp"]],
 farm:[["../../assets/images/winter/farm-day-small.webp","../../assets/images/winter/farm-day.webp"],["../../assets/images/winter/farm-night-small.webp","../../assets/images/winter/farm-night.webp"]],
 garden:[["../../assets/images/winter/garden-day-small.webp","../../assets/images/winter/garden-day.webp"],["../../assets/images/winter/garden-night-small.webp","../../assets/images/winter/garden-night.webp"]],
 grass:[["../../assets/images/winter/grass-day-small.webp","../../assets/images/winter/grass-day.webp"],["../../assets/images/winter/grass-night-small.webp","../../assets/images/winter/grass-night.webp"]],
 lane:[["../../assets/images/winter/lane-day-small.webp","../../assets/images/winter/lane-day.webp"],["../../assets/images/winter/lane-night-small.webp","../../assets/images/winter/lane-night.webp"]],
 market:[["../../assets/images/winter/market-day-small.webp","../../assets/images/winter/market-day.webp"],["../../assets/images/winter/market-night-small.webp","../../assets/images/winter/market-night.webp"]],
 paris:[["../../assets/images/winter/paris-day-small.webp","../../assets/images/winter/paris-day.webp"],["../../assets/images/winter/paris-night-small.webp","../../assets/images/winter/paris-night.webp"]],
 river:[["../../assets/images/winter/river-day-small.webp","../../assets/images/winter/river-day.webp"],["../../assets/images/winter/river-night-small.webp","../../assets/images/winter/river-night.webp"]],
 plaza:[["../../assets/images/winter/plaza-day-small.webp","../../assets/images/winter/plaza-day.webp"],["../../assets/images/winter/plaza-night-small.webp","../../assets/images/winter/plaza-night.webp"]],
 square:[["../../assets/images/winter/square-day-small.webp","../../assets/images/winter/square-day.webp"],["../../assets/images/winter/square-night-small.webp","../../assets/images/winter/square-night.webp"]],
 tram:[["../../assets/images/winter/tram-day-small.webp","../../assets/images/winter/tram-day.webp"],["../../assets/images/winter/tram-night-small.webp","../../assets/images/winter/tram-night.webp"]],
 wheat:[["../../assets/images/winter/wheat-day-small.webp","../../assets/images/winter/wheat-day.webp"],["../../assets/images/winter/wheat-night-small.webp","../../assets/images/winter/wheat-night.webp"]]
}
const flowerViews={
 tokyoLeaf:[["../../assets/images/flowers/tokyoLeaf-day-small.webp","../../assets/images/flowers/tokyoLeaf-day.webp"],["../../assets/images/flowers/tokyoLeaf-night-small.webp","../../assets/images/flowers/tokyoLeaf-night.webp"]],
 nagoyaLeaf:[["../../assets/images/flowers/nagoyaLeaf-day-small.webp","../../assets/images/flowers/nagoyaLeaf-day.webp"],["../../assets/images/flowers/nagoyaLeaf-night-small.webp","../../assets/images/flowers/nagoyaLeaf-night.webp"]],
 cherry:[["../../assets/images/flowers/cherry-day-small.webp","../../assets/images/flowers/cherry-day.webp"],["../../assets/images/flowers/cherry-night-small.webp","../../assets/images/flowers/cherry-night.webp"]],
 wisteria:[["../../assets/images/flowers/wisteria-day-small.webp","../../assets/images/flowers/wisteria-day.webp"],["../../assets/images/flowers/wisteria-night-small.webp","../../assets/images/flowers/wisteria-night.webp"]],
}
// Typical flowering windows in Japan (UTC+9), independent of the regional
// canopy signal. The original day/rain slots are the hydrangea exposures.
function flowerPhase(id,at=localSession?.flowerTime?.(id)??Date.now()){
 if(id!=='tokyoView'&&id!=='nagoya')return ''
 const date=new Date(at+9*3600000)
 const md=(date.getUTCMonth()+1)*100+date.getUTCDate()
 if(md>=1201||md<321)return 'winter'
 if(id==='tokyoView'){
  if(md<=410)return 'cherry'
  if(md>=415&&md<=510)return 'wisteria'
 }
 if(md>=601&&md<=(id==='nagoya'?710:630))return 'hydrangea'
 return id==='nagoya'?'nagoyaLeaf':'tokyoLeaf'
}
// These diffuse-light pairs use the same shoreline for all weather.
const scrubGrowth=[
 ["../../assets/images/regional/scrubGrowth-day-small.webp","../../assets/images/regional/scrubGrowth-day.webp"],
 ["../../assets/images/regional/scrubGrowth-night-small.webp","../../assets/images/regional/scrubGrowth-night.webp"]
]
const coastalLayers=new Set(['quayTown','greenInlet','tidalCreek','scrubBay','pineCoast','tundraCoast','lowCoast','warmCoast','dryCoast','dryRidge','portCoast'])
const layeredWeather=new Set([...coastalLayers,'sandveld','tundraMarsh','dryPlain','mossland','broadleaf','openFields','dryScrub'])
const weatherViews=new Set([...Object.keys(pointArt),...Object.keys(vistas)])
const streamedPlates=false
function weatherSource(id,night,large,weather){
 const key=id+'-'+(night?'night':'day')+'-'+(weather===1?'rain':'snow')+(large?'':'-small')
 if(!streamedPlates)return '../assets/images/weather/'+key+'.webp'
 const ref='#weather-'+key
 return pendingPlate(ref)?ref:plateSource(ref)
}

// Grade only the planted part of the cached exposure. No pixel readback
// or filter pass on the animation canvas.
function softenPlanting(c,{x,y,w,h},zones,amount){
 c.save()
 c.translate(x,y);c.scale(w,h)
 c.globalCompositeOperation='saturation'
 c.globalAlpha=amount
 for(const [u,v,rx,ry] of zones){
  c.save();c.translate(u,v);c.scale(rx,ry)
  const fade=c.createRadialGradient(0,0,0,0,0,1)
  fade.addColorStop(0,'#777');fade.addColorStop(.65,'#777');fade.addColorStop(1,'#7770')
  c.fillStyle=fade;c.fillRect(-1,-1,2,2)
  c.restore()
 }
 c.restore()
}
const plantedAreas={
 prairie:[[.5,.75,1,.55]],grove:[[.5,.4,.92,.76],[.1,.8,.18,.2],[.97,.88,.16,.18]],
 shanghai:[[.08,.06,.32,.26],[.06,.92,.27,.29],[.46,.61,.65,.06]],
 harbor:[[.06,.28,.19,.51],[.83,.92,.27,.19]],ridgecity:[[.13,.5,.28,.61],[.85,.51,.27,.57],[.5,.28,.5,.19]],
 hillRoom:[[.5,.39,.39,.18]]
}
// @recipient
const pointFocus={mountain:.51,grass:.38,desert:.5,lake:.67,city:.54,forest:.55,farm:.66,sea:.37,ice:.45}
function pointLook(s){
 return s[7]||typeof localVista==='function'&&localVista(s)||s[6]
}
const pointImages=new Map(),pointDraws=new WeakMap()
function plateWeather(id,weather){
 return (weather===1||weather===2)&&typeof weatherViews!=='undefined'&&weatherViews.has(id)&&omittedWeather[id]!==weather?weather:0
}
function winterPlate(id,weather,season){
 // Kyoto's temperature cell stays cool even in January. Its maple loses
 // its leaves while the pine and moss remain green.
 const dormant=season==='winter'||id==='kyotoEngawa'&&season==='cool'
 return dormant&&plateWeather(id,weather)!==2&&typeof winterViews!=='undefined'&&!!winterViews[id]
}
// Anonymous invitations have neither a location nor regional art.
function seasonalPlate(id,weather,season,scene){
 if(!season||season==='neutral')return ''
 if(typeof manorIds!=='undefined'&&manorIds.includes(id)&&season!=='summer')return 'harvest'
 // Gallery snow is an overlay. Keep the same bare branches during a
 // weather transition, including when preloading a postcard or a return.
 if(weather===2)return typeof roomViews!=='undefined'&&roomViews[id]?.outside&&winterPlate(id,weather,season)?'winter':''
 // Use the existing stubble exposure after harvest, without changing
 // the actual season (which also controls clothing and weather).
 if(id==='wheat'&&(season==='autumn'||season==='cool'))return 'winter'
 if(id==='scrubBay'&&scene&&growingCoast(scene))return 'scrubGrowth'
 if(winterPlate(id,weather,season))return 'winter'
 return typeof flowerPhase==='function'?flowerPhase(id):''
}
// In a single file the parser may already have created the script tag
// but not yet appended its entire payload. A following sibling seals it.
function pendingPlate(ref){
 return ref.startsWith('#')&&document.readyState==='loading'&&!document.getElementById(ref.slice(1))?.nextSibling
}
function waitForPlate(ref){
 return new Promise(resolve=>{
  const observer=new MutationObserver(check)
  function check(){
   if(pendingPlate(ref))return
   observer.disconnect()
   document.removeEventListener('DOMContentLoaded',check)
   resolve()
  }
  observer.observe(document.body,{childList:true})
  document.addEventListener('DOMContentLoaded',check)
  check()
 })
}
function plateSource(source){
 return source.startsWith('#')?document.getElementById(source.slice(1)).textContent:source
}
function pointImage(id,night,large,weather=0,season,phase=seasonalPlate(id,weather,season)){
 const pair=phase==='harvest'?manorHarvest[id]:phase==='scrubGrowth'?scrubGrowth:phase==='winter'?winterViews[id]:phase&&phase!=='hydrangea'?flowerViews[phase]:null
 const variant=typeof layeredWeather!=='undefined'&&layeredWeather.has(id)?0:plateWeather(id,weather)
 const key=id+night+(pair?'-'+phase:variant?'-'+variant:'')+(large?'-full':'-small')
 let image=pointImages.get(key)
 if(!image){
  image=sceneImage()
  image.decoding='async'
  image.ready=new Promise(resolve=>{
   image.onload=image.onerror=()=>{
    image.onload=image.onerror=null
    if(!image.naturalWidth&&pointImages.get(key)===image)pointImages.delete(key)
    resolve()
   }
  })
  const source=pair?pair[night][+large]:variant?weatherSource(id,night,large,variant):
   (pointArt[id]||vistas[id]?.images||manorImages[id]||roomViews[id].images)[night][+large]
  if(pendingPlate(source)){
   waitForPlate(source).then(()=>{
    // Eviction or departure cancels a queued decode. Never remove a newer
    // request for the same coordinates when settling an old promise.
    if(pointImages.get(key)!==image||!document.getElementById(source.slice(1)))image.onerror()
    else image.src=plateSource(source)
   })
  }else image.src=plateSource(source)
 }
 pointImages.delete(key)
 pointImages.set(key,image)
 // Retain at most the active pair of full-resolution exposures.
 if(!large){
  const covers=[...pointImages.keys()].filter(k=>k.endsWith('-small'))
  if(covers.length>16)pointImages.delete(covers[0])
 }else{
  const full=[...pointImages.keys()].filter(k=>k.endsWith('-full'))
  if(full.length>2)pointImages.delete(full[0])
 }
 return image
}
function releasePointArt(){
 delete homeBase.dataset.plate
 pointDraws.delete(homeBase)
 delete homeBase.dataset.art
 delete homeBase.dataset.look
 for(const key of pointImages.keys())if(key.endsWith('-full'))pointImages.delete(key)
}
function pointCrop(id,W,H,aspect){
 const w=Math.max(W,H*aspect),h=w/aspect
 // Keep the cup, book spine and fountain together in a portrait window.
 const focus=id==='provence'&&W/H<.85?.31:pointFocus[id]??vistas[id]?.focus??roomViews[id].focus
 const x=Math.min(0,Math.max(W-w,W/2-w*focus))
 return {x,y:(H-h)*(id==='provence'||id==='masTable'?.9:.5),w,h}
}
// Match the backing store to the display in one pass. Only the stationary
// layer needs Retina resolution. Never allocate a landscape-sized portrait crop.
function pointPixels(w,h,dpr,compact){
 const edge=compact?1920:3840
 const scale=Math.min(dpr,compact?2:3,edge/Math.max(w,h),Math.sqrt(edge*edge*9/16/(w*h)))
 return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))]
}
function pointPlate(canvas,s,night=s[1],thumb=false,finish,id=pointLook(s)){
 const weather=allowsWeather(s,s[2])?plateWeather(id,s[2]):0
 const season=pointSeason(s)
 const phase=seasonalPlate(id,weather,season,s)
 const dry=typeof dryValley==='function'&&dryValley(s,id)
 const visit=typeof isProvence==='function'&&isProvence(s)&&manorIds.includes(id)?manorVisit(s):null
 const ticket={id,visit,opening:s[3]||0,weather,night,season,phase,dry},regional=id!==s[6]
 if(!thumb&&pointArt[s[6]]){
  const [w,h]=pointPixels(innerWidth,innerHeight,devicePixelRatio||1,mobileViewport.matches)
  // A completed dissolve normally already has the destination in place.
  if(canvas.width===w&&canvas.height===h&&canvas.dataset.art===s[6]+night&&canvas.dataset.look===id&&
     (!visit||pointDraws.get(canvas)?.visit?.light===visit.light)&&pointDraws.get(canvas)?.weather===weather&&pointDraws.get(canvas).season===season&&pointDraws.get(canvas).phase===phase&&pointDraws.get(canvas).dry===dry&&pointDraws.get(canvas).crop){if(visit)Object.assign(pointDraws.get(canvas),{visit,opening:s[3]});return}
  if(canvas.width!==w)canvas.width=w
  if(canvas.height!==h)canvas.height=h
 }
 pointDraws.set(canvas,ticket)
 delete canvas.dataset.art
 if(canvas.dataset.look!==id)delete canvas.dataset.look
 if(!pointArt[s[6]]){
  proceduralPoint(canvas,s,night,thumb)
  finish?.()
  return
 }
 const large=!thumb||canvas.width>384
 const small=pointImage(id,night,false,weather,season,phase)
 const full=large?pointImage(id,night,true,weather,season,phase):small
 function draw(image){
  if(pointDraws.get(canvas)!==ticket||!image.naturalWidth)return
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  const crop=pointCrop(id,W,H,image.naturalWidth/image.naturalHeight)
  const framed=!thumb&&typeof frameOutdoor==='function'&&frameOutdoor(id,crop,W,H,season,weather)
  c.imageSmoothingQuality='high'
  // Sample just the visible source rectangle, including very narrow screens.
  const ratio=image.naturalWidth/crop.w
  c.drawImage(image,-crop.x*ratio,-crop.y*ratio,W*ratio,H*ratio,0,0,W,H)
  const room=typeof roomViews!=='undefined'&&roomViews[id]
  if(room&&!room.outside)roomSides(c,image,id,crop,W)
  // Apply a restrained grade to the visible crop once, never per frame.
  // A neutral source in saturation mode preserves the scene's luminance.
  c.save()
  c.globalCompositeOperation='saturation'
  c.fillStyle='#808080'
  const layered=room||typeof layeredWeather!=='undefined'&&layeredWeather.has(id)
  const neutral=['square','lane','grove'].includes(id)
  c.globalAlpha=visit?.06:layered ? .04 : ['city','plaza','harbor','seafront','mountain','baywalk'].includes(id)||night&&['ridgecity','wheat','plateau','grove'].includes(id)?0:neutral?.07:night?.22:.28
  c.fillRect(0,0,W,H)
  c.restore()
  if(typeof plantedAreas!=='undefined'&&plantedAreas[id]&&weather!==2){
   const valley=id==='hillRoom'||id==='ridgecity'
   const strength=valley?(dry?.39:0):season==='winter'?(id==='prairie'?.73:.54):0
   if(strength)softenPlanting(c,crop,plantedAreas[id],strength)
  }
  if(id==='singaporeArcade'&&!weather){
   // Roll off reflected highlights on the road only, leaving the arcade dry.
   c.save();c.translate(crop.x,crop.y);c.scale(crop.w,crop.h)
   c.beginPath();c.moveTo(.325,.598);c.lineTo(1,.725);c.lineTo(1,1);c.lineTo(.61,1);c.lineTo(.325,.72);c.closePath()
   c.globalCompositeOperation='multiply';c.fillStyle=night?'#9ca2ac55':'#b6aca071';c.fill()
   c.restore()
  }
  if(layered&&weather){
   const veil=c.createLinearGradient(0,crop.y,0,crop.y+crop.h)
   const tint=weather===2?(night?'#809ab6':'#e6eef4'):(night?'#091523':'#24394b')
   veil.addColorStop(0,tint+'77')
   veil.addColorStop(.47,tint+'55')
   veil.addColorStop(1,tint+(weather===2?'45':'28'))
   c.fillStyle=veil;c.fillRect(0,0,W,H)
  }
  if(!layered&&weather===1&&phase&&phase!=='hydrangea'){
   c.fillStyle=night?'#06182d22':'#19354e36'
   c.fillRect(0,0,W,H)
  }
  // Night cloud cover on the two rural rain exposures needs less skylight.
  if(night&&weather===1&&(id==='ridgecity'||id==='wheat')){
   const sky=c.createLinearGradient(0,crop.y,0,crop.y+crop.h*.64)
   sky.addColorStop(0,'#001636aa');sky.addColorStop(1,'#06182d18')
   c.fillStyle=sky;c.fillRect(0,0,W,H)
  }
  if(visit)manorGrade(c,crop,ticket)
  canvas.dataset.look=id
  canvas.dataset.art=s[6]+night+(image===full?'':'-preview')
  ticket.crop=crop
  if(visit&&canvas===homeBase)ticket.source=image
  if(visit&&canvas===homeBase&&image===full)warmWalk(s,ticket)
  if((visit||room||framed||view.dataset.haze||id==='anji'||typeof rainOpenings!=='undefined'&&rainOpenings[id])&&canvas===homeBase&&state?.[0]===4)paint()
  finish?.()
 }
 if(full.naturalWidth){draw(full);return}
 if(small.naturalWidth&&!canvas.weatherCover)draw(small)
 if(!canvas.weatherCover&&small!==full&&!small.naturalWidth)small.ready.then(()=>{if(!full.naturalWidth)draw(small)})
 async function fallback(){
  await small.ready
  if(pointDraws.get(canvas)!==ticket)return
  if(small.naturalWidth)draw(small)
  else{
   if(regional){
    pointPlate(canvas,s,night,thumb,finish,s[6])
    return
   }
   proceduralPoint(canvas,s,night,thumb)
   canvas.dataset.art=s[6]+night+'-fallback'
   finish?.()
  }
  const message=small.naturalWidth?'高清画面未载入，暂用预览图':'图片未载入，暂用示意画面'
  const warning=canvas.closest('#pointForm')?.querySelector('#artWarning')
  if(warning&&canvas.id==='pointMap')warning.textContent=message
  if(canvas===homeBase&&state?.[0]===4){notify(message);paint()}
 }
 full.ready.then(()=>full.naturalWidth?draw(full):fallback())
}

// Normalized coordinates in the photograph, before the portrait crop.
// Each band describes the visible water between two banks at a given depth.
const pointWater={
 tundraMarsh:[[.54,.29,.43],[.59,.22,.56],[.65,.27,.55],[.68,.38,.53]],
 suzhouGallery:[[.582,.24,.67],[.65,.17,.82],[.728,.16,.82],[.96,.11,.665]],
 seaRoom:[[.56,.1,.89],[.78,.1,.89]],
 greenInlet:[[.554,0,1],[.74,0,1],[.775,.32,.68]],
 quayTown:[[.548,0,.33],[.583,0,.8],[.72,0,.8],[.746,0,.46]],
 tidalCreek:[[.485,0,.79],[.635,0,.81],[.68,.085,.8],[.826,.09,.81]],
 scrubBay:[[.492,.71,1],[.556,.03,1],[.69,0,1],[.746,.19,1],[.773,.26,.72]],
 lowCoast:[[.45,.08,1],[.51,.08,.91],[.57,.09,.55],[.615,.12,.31]],
 dryCoast:[[.48,0,1],[.61,0,.82],[.72,0,.81],[.793,0,.70]],
 dryRidge:[[.518,0,1],[.74,0,1],[.777,.02,.89]],
 pineCoast:[[.53,.11,.99],[.63,.12,.99],[.70,.43,.98],[.735,.57,.98]],
 tundraCoast:[[.545,.30,.98],[.62,.19,.98],[.686,.04,.98]],
 warmCoast:[[.48,.22,.98],[.61,.23,.99],[.69,.25,.99],[.74,.54,.98]],
 portCoast:[[.506,0,1],[.62,.14,1],[.81,.15,1]],
 canal:[[.65,.472,.595],[.71,.45,.60],[.737,.31,.72],[.86,.16,.729],[1,.12,.738]],
 harbor:[[.568,.22,.743],[.645,.22,.79],[.73,.24,.737],[.789,.43,.70],[.848,.50,.67]],
 baywalk:[[.414,.22,.78],[.462,.222,.748],[.49,.279,.683],[.53,.354,.656],[.568,.378,.426]],
 seafront:[[.42,.12,.31],[.48,.055,.684],[.54,.04,.78],[.59,.064,.739],[.61,.085,.24],[.74,.15,.23]],
 river:[[.56,.345,.927],[.60,.35,.915],[.62,.39,.89],[.633,.43,.625],[.682,.57,.62]],
 shoal:[[.445,0,1],[.585,0,1],[.665,.32,1],[.82,.55,1],[1,.69,1]],
 fjordlake:[[.486,.145,.95],[.595,.2,.93],[.61,.24,.90]],
 osaka:[[.585,.516,.593],[.66,.324,.69],[.76,.206,.643],[.91,.195,.564],[1,.18,.552]],
 shanghai:[[.635,.1,.84],[.714,.182,.823],[.734,.225,.504]],
 lake:[[.395,.24,.51],[.545,.24,.51],[.61,.41,.51],[.66,.46,.78],[.70,.44,.68]],
 tokyoView:[[.544,.54,.61],[.60,.525,.643],[.64,.473,.61],[.68,.432,.472]],
 forest:[[.58,.45,.49],[.625,.38,.427],[.66,.355,.401],[.69,.375,.46],[.73,.312,.388],[.765,.266,.35],[.79,.32,.416],[.84,.261,.364]],
 sea:[[.47,.26,1],[.735,.32,1],[1,.535,1]],
 ice:[[.59,.29,.88],[.65,.31,.89],[.735,.38,.62],[.86,.38,.57]],
 farm:[[.615,.794,.82],[.677,.734,.765],[.77,.77,.805],[.895,.868,.94]]
}
function waterSurface(c,id,w,h,x,y,W,H,t,night,clear,bands,scale,winterPond){
 // Refract narrow strips of the cached water only. The sky and shore stay fixed.
 const sea=state[6]==='sea',brook=id==='forest',speed=winterPond ? .54 : id==='shoal'?2.22:sea?1.65:brook?3.2:id==='fjordlake'?.62:id==='shanghai'?.78:.95
 const count=sea?84:brook?30:22
 for(let j=0,k=1;j<count;j++){
  const d=j/count,v=bands[0][0]+d*(bands.at(-1)[0]-bands[0][0])
  while(v>bands[k][0])k++
  const [v0,l0,r0]=bands[k-1],[v1,l1,r1]=bands[k],f=(v-v0)/(v1-v0)
  const left=Math.max(-x,(l0+f*(l1-l0))*w),right=Math.min(W-x,(r0+f*(r1-r0))*w)
  const top=v*h
  if(right-left<3||top+y<0||top+y>H)continue
  const phase=d*39-t*speed+Math.sin(13*d+t*.65)
  const dy=Math.sin(phase)*(.4+d)*(id==='shoal'?1.4:sea?2.5:1.25)
  const size=Math.max(1,(bands.at(-1)[0]-bands[0][0])*h/count)
  c.globalAlpha=(sea?.51:.36)*Math.sin(d*Math.PI)**.55
  c.drawImage(homeBase,(left+x)/scale,(top+y+dy)/scale,(right-left)/scale,size/scale,left,top,right-left,size)
  if(!clear)continue
  c.fillStyle=state[6]==='city'?'#ffd595':'#eefaff'
  for(let i=0;i<3;i++){
   const seed=parts[j*3+i],glint=Math.sin(phase+seed[1]*17+t*seed[2])
   if(glint<.62)continue
   c.globalAlpha=(glint-.62)*clear*(night?.28:.51)
   c.fillRect(left+(right-left)*seed[0],top+dy,1+seed[2]*(sea?7:3),.5+seed[2]*.7)
  }
 }
}
function pointAmbient(c,W,H,t){
 const draw=pointDraws.get(homeBase)
 if(!draw?.crop||draw.visit||homeBase.weatherCover||reduce||view.querySelector('.dusk'))return
 const id=draw.id,night=state[1],winter=draw.phase==='winter'
 const crop=draw.crop,scale=W/homeBase.width
 const w=crop.w*scale,h=crop.h*scale,x=crop.x*scale,y=crop.y*scale
 const shade=localSession?.shade||0,clear=weatherLevels[0]*(1-shade)
 const lightLevels=shade?[clear,weatherLevels[1],weatherLevels[2]]:weatherLevels
 c.save()
 c.translate(x,y)
 const room=typeof roomViews!=='undefined'&&roomViews[id]
 const winterPond=winter&&room?.winterWater
 const bands=winterPond||pointWater[id]
 if(room?.outside){
  clipShelter(c,draw,0,0,w,h)
  shelterMotion(c,id,w,h,t,night,lightLevels,winter)
 }else if(room){
  const {a,b,u,v}=roomBox(id,{x,y,w,h},W)
  c.beginPath();c.rect(a-x,u-y,b-a,v-u);c.clip()
 }else if(id!==state[6]&&id!=='tokyoView')vistaAmbient(c,id,w,h,t,night,clear)
 if(typeof clipRainOpening==='function'&&(weatherLevels[1]||weatherLevels[2]))clipRainOpening(c,id,0,0,w,h)
 if(!room?.outside&&typeof localDetails==='function')localDetails(c,id,w,h,x,y,W,H,t,night,lightLevels)
 if(!bands){c.restore();return}
 waterSurface(c,id,w,h,x,y,W,H,t,night,clear,bands,scale,winterPond)
 landscapeLight(c,id,draw,w,h,x,y,W,H,t,night,clear)
 c.restore()
}
function landscapeLight(c,id,draw,w,h,x,y,W,H,t,night,clear){
 const brook=id==='forest'
 // Broken sunlight crossing the rice, and low mist between bamboo trunks.
 if(draw.phase!=='winter'&&!night&&clear&&(brook||id==='farm')){
  const v=brook?.39:.595,span=brook?.135:.086
  c.save()
  c.translate(w*(.5+.42*Math.sin(t*.16)),h*v)
  c.scale(w*.32,h*span)
  const light=c.createRadialGradient(0,0,0,0,0,1)
  light.addColorStop(0,brook?'#dbf8ff':'#ffe982')
  light.addColorStop(1,'rgba(255,255,255,0)')
  c.globalAlpha=clear*(.08+.04*Math.sin(t*.87))
  c.fillStyle=light;c.fillRect(-1,-1,2,2)
  c.restore()
 }
 if((brook||id==='farm')&&clear&&warmSeason(draw.season)){
  // Tiny motes drifting through sun shafts, intermittent fireflies at night.
  for(let i=0;i<36;i++){
   const [a,b,z]=parts[i],p=a*w+Math.sin(t*.32+i)*18,q=(.34+b*.48)*h+Math.sin(t*.45+13*i)*10
   if(p+x<0||p+x>W||q+y<0||q+y>H)continue
   const pulse=Math.max(0,Math.sin(i*63+t*(.83+z)))**3
   if(pulse<.03)continue
   c.globalAlpha=clear*pulse*(night?.95:.52)
   c.fillStyle=night?'#f7ff95':'#fff2c1'
   if(night){c.shadowBlur=8;c.shadowColor='#dfff56'}
   c.beginPath();c.arc(p,q,.46+z*.95,0,Math.PI*2);c.fill()
  }
 }
 if((id==='tokyoView'||id==='farm')&&night){
  const lamps=id==='tokyoView'?[[.888,.296],[.353,.618],[.423,.58],[.488,.551],[.752,.558]]:[[.72,.465],[.851,.472],[.592,.47]]
  c.globalCompositeOperation='screen'
  for(const [a,b] of lamps){
   const r=h*.038,g=c.createRadialGradient(a*w,b*h,0,a*w,b*h,r)
   g.addColorStop(0,'#ffc071');g.addColorStop(1,'#ffa03500')
   c.globalAlpha=.06+.014*Math.sin(t*.84+41*a)
   c.fillStyle=g;c.fillRect(a*w-r,b*h-r,r*2,r*2)
  }
 }
}
// @end-recipient

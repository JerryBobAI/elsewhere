// Offline time zones: @photostructure/tz-lookup 11.8.0 (CC0, src/vendor/tz-LICENSE.txt).
// Keep the clock, consent and weather outside the serializable scene tuple.
// IANA zone.tab reference points where the compact grid differs in Feb/Aug 2026.
// Limit corrections to 5 km around the reference, never the whole grid cell.
const zoneReferences=[
 [-14.2667,-170.7000,'Pacific/Pago_Pago'],[51.4167,-57.1167,'America/Blanc-Sablon'],
 [48.7586,-91.6217,'America/Atikokan'],[76.7667,-18.6667,'America/Danmarkshavn'],
 [-2.5333,140.7000,'Asia/Jayapura'],[47.05,-56.3333,'America/Miquelon'],
 [21.4667,-71.1333,'America/Grand_Turk'],[-8.55,125.5833,'Asia/Dili'],
 [46.845,-101.4108,'America/North_Dakota/New_Salem']
]
function destinationClock(lat,lon){
 let zone,format
 try{
  const anchor=zoneReferences.find(([a,b])=>Math.hypot(lat-a,(lon-b)*Math.cos(a*rad))*111.2<5)
  zone=anchor?.[2]||tzlookup(lat,lon)
  format=new Intl.DateTimeFormat('zh-CN',{timeZone:zone,month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 }catch{zone=null}
 const h=lat*rad,l=lon*rad
 return function(at=Date.now()){
  const date=new Date(at)
  const [x,y,z]=solarDirection(date)
  const elevation=Math.cos(h)*(x*Math.sin(l)+z*Math.cos(l))+y*Math.sin(h)
  const night=Number(elevation<Math.sin(-.833*rad))
  const local=format?format.format(date):new Date(at+Math.round(lon/15)*3600000).toISOString().slice(5,16).replace('T',' ')
  return {zone:zone||'按经度估算',date:local.slice(0,-6),time:local.slice(-5),night,elevation,month:Number(local.slice(0,2))}
 }
}
// Cache the formatter, not the month: a stay can cross local midnight.
let climateClock
function climateMonth(lat,lon){
 if(climateClock?.lat!==lat||climateClock.lon!==lon)
  climateClock={lat,lon,read:destinationClock(lat,lon)}
 return climateClock.read().month
}
function previewClock(scene,el,describe){
 const clock=destinationClock(scene[4],scene[5])
 let timer
 function tick(){
  clearTimeout(timer)
  if(!el.isConnected||!box.open||document.hidden)return
  const {time,night,month}=clock()
  describe?.(clock,night,month)
  const mode=scene[1]===night?(night?'夜晚':'白昼'):(scene[1]?'模拟夜晚':'模拟白昼')
  el.textContent='当地约 '+time+' · '+mode
  timer=setTimeout(tick,60010-Date.now()%60000)
 }
 tick()
 document.addEventListener('visibilitychange',tick)
 return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',tick)}
}

const weatherCodes=new Map([
 [0,'晴朗'],[1,'少云'],[2,'多云'],[3,'阴天'],[45,'雾'],[48,'雾凇'],
 [51,'毛毛雨'],[53,'毛毛雨'],[55,'毛毛雨'],[56,'冻毛雨'],[57,'冻毛雨'],
 [61,'小雨'],[63,'中雨'],[65,'大雨'],[66,'冻雨'],[67,'冻雨'],
 [71,'小雪'],[73,'中雪'],[75,'大雪'],[77,'雪粒'],[80,'阵雨'],[81,'阵雨'],[82,'强阵雨'],
 [85,'阵雪'],[86,'强阵雪'],[95,'雷雨'],[96,'雷雨冰雹'],[99,'雷雨冰雹']
])
function weatherEffect(code){
 if(!weatherCodes.has(code))throw Error('未知天气')
 return (code>=71&&code<=77)||code===85||code===86?2:code>=51?1:0
}
function weatherGrid(lat,lon){
 return 'latitude='+lat.toFixed(1)+'&longitude='+lon.toFixed(1)
}
const weatherCache=new Map()
const weatherAge=30*60000
const freshWeather=data=>!!data&&Date.now()-data.at<weatherAge&&data.at<=Date.now()+60000
async function weatherResponse(grid,signal){
 const url='https://api.open-meteo.com/v1/forecast?'+grid+'&current=temperature_2m,weather_code&timeformat=unixtime&cell_selection=nearest'
 const res=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
 if(!res.ok)throw Error(res.status===429?'请求过多，请稍后重试':'天气服务暂不可用')
 return res.json()
}
async function fetchWeather(grid,signal){
 return readWeather(await weatherResponse(grid,signal))
}
function readWeather({current}){
 if(!Number.isInteger(current?.time)||!Number.isFinite(current.temperature_2m))throw Error('天气数据不完整')
 const data={at:current.time*1000,temp:Math.round(current.temperature_2m),name:weatherCodes.get(current.weather_code),effect:weatherEffect(current.weather_code)}
 if(!freshWeather(data))throw Error('天气时间异常或已过期')
 return data
}

// A low-resolution field in plate space. The horizon loses contrast first
// in fog, while an overcast sky shades the ground with diffuse light.
function skyVeil(fog,night){
 const tile=document.createElement('canvas')
 tile.width=256;tile.height=144
 const g=tile.getContext('2d'),image=g.createImageData(256,144)
 const color=fog?(night?[95,117,139]:[217,226,229]):(night?[24,36,55]:[126,126,126])
 let seed=319
 const noise=Float32Array.from({length:4096},()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5)
 function field(x,y){
  const i=Math.floor(x)+64*Math.floor(y)
  const u=x%1,v=y%1,a=u*u*(3-2*u),b=v*v*(3-2*v)
  return (noise[i]*(1-a)+noise[i+1]*a)*(1-b)+(noise[i+64]*(1-a)+noise[i+65]*a)*b
 }
 for(let y=0;y<144;y++)for(let x=0;x<256;x++){
  const u=x/256,v=y/144,h=v*(fog?12:6)
  const texture=field(4*u,h)+.48*field(11*u,h*2.1)+.22*field(28*u,h*4)
  const bank=Math.exp(-(((v-.425+.04*texture)/.235)**2))
  const distance=Math.max(0,Math.min(1,(.74-v)/.31))
  const blend=distance*distance*(3-2*distance)
  const alpha=fog?blend*(.39+.39*bank+.14*texture):(.32+.51*Math.exp(-v*5)-.16*v+.11*texture)*(.69+.31*blend)
  const light=fog?texture*12:texture*59+bank*12
  const i=(y*256+x)*4
  for(let j=0;j<3;j++)image.data[i+j]=color[j]+light*(night?.39:1)
  image.data[i+3]=255*alpha*(night?.67:1)
 }
 g.putImageData(image,0,0)
 return tile
}
function pointSky(c,W,H){
 const draw=pointDraws.get(homeBase)
 if(!draw?.crop)return
 const {id,crop}=draw,sx=W/homeBase.width,sy=H/homeBase.height
 const x=crop.x*sx,y=crop.y*sy,w=crop.w*sx,h=crop.h*sy
 const room=roomViews[id]
 c.save()
 if(room?.outside)clipShelter(c,draw,x,y,w,h)
 else if(room){
  const {a,b,u,v}=roomSash(id,W,H,state[3])
  c.beginPath();c.rect(a,u,b-a,v-u);c.clip()
  localSession.drawSky(c,a,u,b-a,v-u)
  c.restore();return
 }else if(id==='anji')clipTeaTerrace(c,homeBase,crop,W,H)
 else clipRainOpening(c,id,x,y,w,h)
 localSession.drawSky(c,x,y,w,h)
 c.restore()
}
function createSkyState(scene,preview=false){
 // Only this visit owns the fade. Clock refreshes can change the sky
 // without a precipitation change, even on a stationary room frame.
 const layers=[{fog:false},{fog:true}].map(layer=>({...layer,tiles:[],from:0,to:0,amount:0}))
 let fadeAt=null
 function sampleSky(){
  if(fadeAt===null)return
  const f=preview||reduce?1:Math.min(1,(performance.now()-fadeAt)/950)
  for(const layer of layers)layer.amount=layer.from+(layer.to-layer.from)*f*f*(3-2*f)
  if(f===1)fadeAt=null
 }
 function updateSky(label){
  const kind=label==='雾'||label==='雾凇'?'fog':label==='阴天'||label==='多云'?'cloud':null
  if(kind)view.dataset.haze=kind
  else delete view.dataset.haze
  const cloud=kind==='cloud'?(label==='多云'?.53:1):0,fog=Number(kind==='fog')
  if(layers[0].to===cloud&&layers[1].to===fog)return
  sampleSky()
  for(const layer of layers){
   layer.from=layer.amount
   layer.to=layer.fog?fog:cloud
  }
  fadeAt=performance.now()
  if(!preview&&scene===state){paint();resumeScene()}
 }
 function drawSky(c,x,y,w,h){
  c.save()
  for(const layer of layers){
   if(!layer.amount)continue
   const tile=layer.tiles[scene[1]]??=skyVeil(layer.fog,scene[1])
   c.globalAlpha=layer.amount
   c.drawImage(tile,x,y,w,h)
  }
  c.restore()
 }
 return {updateSky,drawSky,pointSky,sampleSky,
  get shade(){return layers[0].amount+layers[1].amount},
  get fadingSky(){return fadeAt!==null}}
}
const syncsWeather=mode=>mode==='weather'||mode==='season'
// Representative months for vegetation and featured weather.
const seasonMonths={spring:4,summer:6,autumn:10,winter:1}
function vegetationMonth(s){
 return localSession?.monthFor?.(s[4],s[5])??climateMonth(s[4],s[5])
}
const seasonNames={spring:'春',summer:'夏',autumn:'秋',winter:'冬'}
let localSession
function stopLocalTime(){
 localSession?.stop()
 localSession=null
 light.disabled=sky.disabled=false
 delete view.dataset.season
 if(state?.[0]===2)refreshPorch()
 $('seasonButton').hidden=true
 $('seasonButton').onclick=null
 $('localTime').hidden=true
 $('localTime').onclick=null
}
function startLocalTime(scene,sun,mode,arrivalRain){
 stopLocalTime()
 if(unlocated(scene))return
 const [id,initialNight,initialWeather]=scene
 const [lat,lon]=id===4?[scene[4],scene[5]]:[data[id][3],data[id][2]]
 const coast=id===4&&scene[6]==='city'&&lat!==null?coastProfile(nearestCity(lat,lon)):null
 const readSeason=()=>id<3?selectedSeason():id===4?pointSeason(scene)+(coast&&growingCoast(scene,coast)?'-green':'')+
  (dryValley(scene,pointLook(scene))?'-dry':''):id===3?beijingWinter():null
 const clock=destinationClock(lat,lon),grid=weatherGrid(lat,lon)
 // Flower plates can change within a single climate month.
 const bloom=id===4?pointLook(scene):null
 // Keep the original local look until a manual choice or explicit season sync.
 // Keep the local clock independent of the selected season.
 const arrival=Date.now(),initialMonth=clock(arrival).month,initialSeason=seasonAt(lat,lon,initialMonth)
 // Calendar seasons label the controls. Climate and bloom dates still drive the local scene.
 const calendarSeason=month=>['winter','spring','summer','autumn'][Math.floor(((month+(lat<0?6:0))%12)/3)]
 const arrivalSeason=calendarSeason(initialMonth)
 let seasonal=mode==='season',choice=''
 function selectedSeason(month){
  return seasonal?calendarSeason(month??clock().month):choice||arrivalSeason
 }
 function seasonFor(a,b){
  if(id===2&&a===lat&&b===lon)return selectedSeason()
  if(a===lat&&b===lon&&!seasonal)return choice||initialSeason
 }
 function monthFor(a,b){
  if(a!==lat||b!==lon||seasonal)return
  if(!choice)return initialMonth
  return (seasonMonths[choice]-1+(a<0?6:0))%12+1
 }
 function flowerTime(id){
  if(!bloom||id!==bloom||seasonal)return
  return choice?Date.UTC(new Date(arrival).getUTCFullYear(),seasonMonths[choice]-1,2):arrival
 }
 let season=readSeason(),phase=flowerPhase(bloom)
 const button=$('localTime'),seasonButton=$('seasonButton')
 const prefix=document.createElement('span'),time=document.createTextNode('')
 button.replaceChildren(prefix,time)
 let daylight=!!sun||mode!=='preset',online=syncsWeather(mode),manual=false,reading=null,error='',timer,request,nextFetch=0
 let followOnSync=false
 function abort(){
  followOnSync=false
  request?.abort()
  request=null
 }
 function resumeAfterDialog(){
  if(!box.open&&state===scene&&!document.hidden)tick()
 }
 function stop(){
  view.classList.remove('goldenHour','sunrise')
  delete view.dataset.haze
  box.removeEventListener('close',resumeAfterDialog)
  clearTimeout(timer)
  abort()
  document.removeEventListener('visibilitychange',visibility)
 }
 function visibility(){
  if(document.hidden){
   clearTimeout(timer)
   if(request){abort();nextFetch=0}
  }else tick()
 }
 function blockedReport(){
  return online&&freshWeather(reading)&&!allowsWeather(scene,reading.effect)
 }
 // Keep the last applied atmosphere when the report expires. An old cache
 // from another stay must never supply an effect for a new scene.
 let lastIntensity,atmosphere
 const skyState=createSkyState(scene)
 function retainAtmosphere(){
  if(!online||atmosphere?.effect!==scene[2])atmosphere=null
  if(online&&freshWeather(reading)&&reading.effect===scene[2])atmosphere=reading
 }
 function describeSky(){
  // A one-time discovery is a fixed mix, not consent to keep fetching.
  retainAtmosphere()
  const preset=!online&&!manual&&scene[2]===1&&arrivalRain
  if(scene[0]===4){
   const intensity=rainIntensity(atmosphere?.name||preset)
   if(lastIntensity!==intensity&&scene===state&&bus?.key===pointKey(scene))bus.intensity?.(intensity)
   const redraw=reduce&&lastIntensity!=null&&lastIntensity!==intensity&&scene===state
   lastIntensity=intensity
   if(redraw)paint()
  }
  const current=!!atmosphere
  const label=current?atmosphere.name:preset||['晴朗','下雨','下雪'][scene[2]]
  skyState.updateSky(current?label:null)
  // Cloud, fog and clear skies share one effect and may change without a render.
  if(id===0){
   place.textContent=current?'东京 · '+label:
    (scene[1]?['东京晴夜','东京雨夜','东京雪夜']:['东京晴天','东京雨天','东京雪天'])[scene[2]]
  }else if(id===1||id===2){
   place.textContent=id===2&&current?'江南':data[id][0]
  }
  if(scene[0]===3)homeCaption(scene[1],scene[2],online&&freshWeather(reading)?'天气参考 Open-Meteo':daylight?'跟随当地昼夜':'')
  sky.textContent=label
  sky.dataset.icon=scene[2]===0&&label!=='晴朗'?'cloud':['clear','rain','snow'][scene[2]]
  updateWeatherButton(scene,label)
  light.disabled=daylight
  if(daylight)light.setAttribute('aria-label',light.textContent+'，昼夜同步中，可在时钟中关闭')
  else light.setAttribute('aria-label',light.textContent+'，切换到'+(scene[1]?'白昼':'夜晚'))
  if(online){
   sky.disabled=true
   sky.setAttribute('aria-label',label+'，天气同步中，可在时钟中关闭')
  }
 }
 function showClock(){
  if(!box.open||$('nowPanel'))describeSky()
  const now=clock(),fresh=freshWeather(reading)
  const chasing=sun&&daylight&&Date.now()<sun.time
  view.classList.toggle('sunrise',!!chasing&&sun.rising)
  const lowSun=scene[0]===4&&daylight&&!now.night&&now.elevation<Math.sin(7*rad)&&localVista(scene)
  view.classList.toggle('goldenHour',!!(chasing||lowSun)&&scene[2]===0&&(!atmosphere||atmosphere.name==='晴朗'))
  const status=request?'同步中':error?(fresh?'缓存':'未同步'):online&&fresh?reading.temp+'°C':daylight?'跟随':'当地'
  prefix.classList.toggle('clockDefault',status==='当地')
  prefix.textContent=status+' '
  time.data=now.time
  button.setAttribute('aria-label','当地时间 '+now.time+'，'+status+'，查看昼夜、天气与季节')
  button.title=now.date+' · '+now.zone+' · '+(now.night?'夜晚':'白昼')+' · 调整昼夜、天气与季节'
  const selected=selectedSeason(now.month)
  const seasonText=seasonNames[selected]+'季'
  if(seasonButton.textContent!==seasonText)seasonButton.textContent=seasonText
  seasonButton.disabled=seasonal
  seasonButton.setAttribute('aria-label',seasonText+(seasonal?'，季节同步中，可在时钟中关闭':'，切换到'+seasonNames[nextCondition(seasonNames,selected)]+'季'))
  if(!$('nowPanel')||!box.open)return
  $('nowHour').textContent=now.time
  $('nowZone').textContent=now.date+' · '+now.zone+' · '+(now.night?'夜晚':'白昼')+(chasing?' · 预计 '+clock(sun.time).time+(sun.rising?' 日出':' 日落'):'')
  $('nowMode').textContent=(daylight?'跟随当地昼夜':'固定昼夜')+' · '+(manual?'手动天气':blockedReport()?'保留场景天气':online?(fresh?(error?'缓存天气':'同步天气'):'天气同步已开启'):'固定天气')
  const stamp=reading&&clock(reading.at)
  const report=reading?[reading.name,reading.temp+'°C',(stamp.date!==now.date?stamp.date+' ':'')+stamp.time+(fresh?' 更新':' 已过期')].join(' · '):''
  const failure=error&&error+' · '+(fresh?'使用缓存':'保留原天气')
  $('nowReport').textContent=[request?'正在获取天气…':failure,report,blockedReport()?'该天气不适用于当前季节或地点，已跳过':''].filter(Boolean).join('　')||'尚未同步天气'
  $('nowSync').textContent=request?(online?'取消刷新':'取消同步'):error?'重试同步':online?'刷新天气':'同步昼夜与天气'
  $('nowDay').textContent=daylight&&!online?'停止跟随昼夜':'仅跟随昼夜'
  $('nowSeasonSync').hidden=!online
  $('nowSeasonSync').textContent=seasonal?'停止同步季节':'同步季节'
  $('nowSeasonLabel').textContent=seasonal?'季节 · 跟随当地':'季节'
  for(const option of $('nowSeasons').children){
   option.disabled=seasonal
   option.setAttribute('aria-pressed',String(option.dataset.season===selected))
  }
  $('nowRestore').hidden=!choice&&!daylight&&!online&&!error&&!request&&!manual&&scene[1]===initialNight&&scene[2]===initialWeather
 }
 function apply(){
  if(scene!==state||document.hidden||box.open&&!$('nowPanel'))return
  const nextSeason=readSeason(),changedSeason=season!==nextSeason
  const nextPhase=flowerPhase(bloom),changedPhase=phase!==nextPhase
  phase=nextPhase
  const reveal=(changedSeason||changedPhase)&&holdSeason()
  if(changedSeason||changedPhase){
   clearDusk(true)
   clearWeatherCover()
   if(id===4)delete homeBase.dataset.plate
  }
  const previous=changedSeason&&id>=2&&reveal&&bus
  if(changedSeason){
   season=nextSeason
   if(id===2)refreshPorch()
   if(previous)bus=null
   else if(id>=2&&bus)stopSound()
  }
  const night=daylight?clock().night:scene[1]
  const weather=online&&freshWeather(reading)&&!blockedReport()?reading.effect:compatibleScene(scene)[2]
  const fromWeather=scene[2]
  const change=weather!==fromWeather
  if(change)setWeather(weather)
  if(night!==scene[1])switchLight(fromWeather)
  else if(change||changedSeason||changedPhase)render()
  if(previous)fadeSeasonSound(previous)
  if(reveal)reveal()
 }
 async function sync(start=false){
  // Do not switch a fixed scene or write its last visit while consent is pending.
  followOnSync=start
  const token=request=new AbortController()
  token.previousError=error
  error=''
  showClock()
  const timeout=setTimeout(()=>token.abort(),6500)
  try{
   const data=await fetchWeather(grid,token.signal)
   if(request!==token||scene!==state||token.signal.aborted)return
   // A successful response can still lag behind the previous model run.
   const cached=weatherCache.get(grid)
   if(freshWeather(cached)&&cached.at>data.at){
    reading=cached
    error='收到较早的天气数据'
    nextFetch=Date.now()+15*60000
    return
   }
   reading=data
   weatherCache.delete(grid)
   weatherCache.set(grid,data)
   if(weatherCache.size>16)weatherCache.delete(weatherCache.keys().next().value)
   nextFetch=Date.now()+15*60000
  }catch(e){
   if(request!==token||scene!==state)return
   reading=weatherCache.get(grid)||null
   error=token.signal.aborted?'同步超时':e instanceof TypeError?'无法连接天气服务':e instanceof SyntaxError?'天气数据不完整':e.message
   nextFetch=Infinity
  }finally{
   clearTimeout(timeout)
   if(request===token){
    request=null
    if(start){
     online=true
     if(followOnSync)daylight=true
     manual=false
    }
    followOnSync=false
    apply()
    showClock()
   }
  }
 }
 function tick(){
  clearTimeout(timer)
  if(document.hidden||scene!==state)return
  if(!trip&&(!box.open||$('nowPanel'))){
   apply()
   if(online&&!request&&Date.now()>=nextFetch)sync()
  }
  showClock()
  timer=setTimeout(tick,60010-Date.now()%60000)
 }
 function override(which){
  if(which==='light'){daylight=false;followOnSync=false;sun=null}
  else{
   abort()
   online=false;manual=true;error='';reading=null
  }
  showClock()
 }
 function selectSeason(value){
  choice=value===arrivalSeason?'':value
  if(id>=3&&choice&&!seasonal)view.dataset.season=choice
  else delete view.dataset.season
 }
 function open(){
  if(box.open||state!==scene)return
  showControl(null)
  dialog('当地现在',`<section id="nowPanel">
   <div id="nowHour"></div><div id="nowZone"></div>
   <div id="nowMode"></div>
   <div id="nowSeasonGroup">
    <div class="seasonHeading"><span id="nowSeasonLabel">季节</span><button id="nowSeasonSync"></button></div>
    <div id="nowSeasons" role="group" aria-labelledby="nowSeasonLabel">${Object.entries(seasonNames).map(([key,name])=>`<button data-season="${key}">${name}</button>`).join('')}</div>
   </div>
   <div id="nowReport" role="status"></div>
   <button id="nowDay"></button>
   <button id="nowSync" aria-describedby="nowPrivacy"></button>
   <div id="nowPrivacy">同步将向 <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> 发送保留一位小数的经纬度。每 15 分钟更新，离开即停止。</div>
   <div>时区与日照离线估算，天气来自模型。这里的调整仅限本次。${readerAsset?'全局偏好在首页「个人设置」中更改。':''}</div>
   <button id="nowRestore">恢复进入时的昼夜、天气和季节</button>
  </section>`)
  box.scrollTop=0
  box.addEventListener('close',()=>{
   if(state===scene&&!box.open&&!button.hidden)restoreButtonFocus(button)
  },{once:true})
  $('nowSeasons').onclick=e=>{
   if(seasonal||!e.target.matches('button'))return
   if(e.target.getAttribute('aria-pressed')!=='true')foley.touch()
   selectSeason(e.target.dataset.season)
   tick()
  }
  $('nowSeasonSync').onclick=()=>{
   if(!online)return
   seasonal=!seasonal
   selectSeason(choice)
   tick()
  }
  $('nowDay').onclick=()=>{
   seasonal=false
   selectSeason(choice)
   daylight=!daylight||online
   online=false;abort();error='';reading=null
   tick()
  }
  $('nowSync').onclick=()=>{
   if(request){
    error=request.previousError
    abort()
    if(online&&nextFetch<=Date.now())nextFetch=Date.now()+15*60000
    showClock()
   }else sync(!online)
  }
  $('nowRestore').onclick=()=>{
   abort()
   sun=null
   online=daylight=manual=seasonal=false
   selectSeason('')
   apply()
   reading=null;error=''
   const restored=allowsWeather(scene,initialWeather)?initialWeather:0
   const fromWeather=scene[2]
   if(scene[2]!==restored)setWeather(restored)
   if(scene[1]!==initialNight)switchLight(fromWeather)
   else render()
   showClock()
   $('nowDay').focus()
  }
  showClock()
 }
 // Select the first frame now and start network work only on arrival.
 if(daylight){scene[1]=clock().night;if(isProvence(scene)&&scene[10])scene[10]=0}
 localSession=Object.assign(skyState,{stop,override,describeSky,tick,seasonFor,monthFor,flowerTime})
 if(id<3){
  localSession.featuredSeason=index=>index===id?season:undefined
  localSession.featuredMonth=target=>target===scene&&choice&&!seasonal?monthFor(lat,lon):undefined
  if(id===2)refreshPorch()
 }
 Object.defineProperty(localSession,'intensity',{get:()=>lastIntensity})
 button.hidden=false
 button.onclick=()=>open()
 seasonButton.hidden=false
 seasonButton.onclick=()=>{
  if(seasonal||box.open||state!==scene)return
  foley.touch()
  selectSeason(nextCondition(seasonNames,selectedSeason()))
  tick()
 }
 box.addEventListener('close',resumeAfterDialog)
 document.addEventListener('visibilitychange',visibility)
 showClock()
}

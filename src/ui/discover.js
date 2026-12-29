// Every suggestion is an ordinary geographic point. The preview alone owns
// the forecast and solar crossing; neither travels with a saved location.
function sunPoint(at=Date.now(),rising=false,latitude=Math.random()){
 // On the evening limb the hour angle is positive. Solve at the desired
 // crossing time, using the same apparent horizon as destinationClock.
 const time=at+Math.round((2+Math.random()*6)*60000)
 const [x,y,z]=solarDirection(new Date(time))
 const lat=+(latitude*110-55).toFixed(4)
 const h=lat*rad
 const angle=Math.acos((Math.sin(-.833*rad)-Math.sin(h)*y)/(Math.cos(h)*Math.hypot(x,z)))
 const lon=+(((Math.atan2(x,z)+(rising?-angle:angle))/rad+540)%360-180).toFixed(4)
 return {pair:[lat,lon],sun:{time,rising}}
}
// Rain suggestions open as indexed cities even on a mixed coastal grid.
function* rainCities(previous){
 const start=Math.floor(Math.random()*pointCities.length)
 for(let i=0;i<pointCities.length;i++){
  const [,lat,lon]=pointCities[(start+i)%pointCities.length]
  if(previous&&lat===previous.pair[0]&&lon===previous.pair[1])continue
  if(allowsWeather([4,0,1,0,lat,lon,'city'],1))yield [lat,lon]
 }
}
// Reference points use the same terrain, climate and mix as a manual landing.
const landscapes={
 snow:[[60,10],[46.5,9],[47,107],[28,86.9],[75,-42],[68,-45],[-78,35],[-76,70],[-81,-43],[-32.65,-70.01]],
 wind:[[47,107],[35,95],[44,110],[-45,169],[28,86.9],[50,115]],
 mountain:[[28,86.9],[35,95],[-32.65,-70.01],[30.1,101.9]],
 sea:[[0,-140],[20,150],[-30,70],[34,-30]],
 brook:[[30.1,101.9],[-17.6,-66.9],[32,93.5],[-10.8,-77.2]],
 forest:[[60,10],[25.2,103.8],[23.2,104.3],[23.4,102.1]],
 stars:[[44,110],[24.4,6.6],[-14.6,27.6],[-41,-67],[37,-109],[-16,127.5],[-29.4,145.9],[10.2,-72.2]]
}
const discoveryNotes={
 snow:'模拟降雪 · 未查询当地天气',wind:'模拟风声 · 当地昼夜',
 mountain:'山间远眺 · 当地昼夜',sea:'开阔海面 · 当地昼夜',
 brook:'山间溪流 · 当地昼夜',forest:'林间声景 · 当地昼夜',stars:'当地夜晚 · 模拟晴空与银河'
}
// Only suggested public points live in this page's short history. Do not
// persist coordinates, read private visits or send generated points online.
const discoveryHistory=[]
function rememberPick(mode,pick){
 discoveryHistory.unshift({mode,pair:pick.pair,look:pick.look,name:pick.name,source:pick.source})
 if(discoveryHistory.length>24)discoveryHistory.pop()
 return pick
}
function nearbyPick([a,b],[c,d],degrees){
 const dx=Math.min(Math.abs(b-d),360-Math.abs(b-d))*Math.cos((a+c)*rad/2)
 return (a-c)**2+dx*dx<degrees*degrees
}
function markedSite(pair){
 return data.some(d=>nearbyPick(pair,[d[3],d[2]],.5))||
  stayPins.some(({item})=>nearbyPick(pair,item.destination.slice(4,6),.5))||
  [...memoryPins.values()].some(p=>nearbyPick(pair,[p.lat,p.lon],.5))
}
const themeCover={
 rain:['forest','farm','grass','lake','mountain'],
 snow:['mountain','ice','forest','grass'],
 wind:['grass','mountain','desert'],mountain:['mountain'],sea:['sea'],
 brook:['mountain'],forest:['forest'],stars:['grass','desert']
}
// Sample one matching cell from a compressed latitude row, weighting each
// stretch by its width. Recheck settlements and regional corrections below.
function sampleLandscape(mode,lat){
 const row=coverRow(Math.floor((lat+90)*24))
 if(!row)return
 let start=0,total=0,column
 const bytes=row.bytes
 for(let i=0;i<bytes.length;i++){
  const run=bytes.charCodeAt(i)
  const count=run<240?1+(run>>4):bytes.charCodeAt(++i)+256*bytes.charCodeAt(++i)
  if(themeCover[mode].includes(coverKinds[run&15])){
   total+=count
   const offset=Math.floor(Math.random()*total)
   if(offset<count)column=start+offset
  }
  start+=count
 }
 if(column!==undefined)return [lat,+((column+Math.random())/24-180).toFixed(4)]
}
function themedPoint(mode,pair,city=false){
 const kind=city?'city':matchedEnvironment(...pair)
 if(!city&&!themeCover[mode].includes(kind))return
 const scene=[4,0,0,0,...pair,kind]
 if(mode==='snow'&&!allowsWeather(scene,2)||mode==='rain'&&!allowsWeather(scene,1))return
 const look=pointLook(scene)
 if(mode==='stars'&&(!['grass','desert'].includes(look)||destinationClock(...pair)().elevation>=-.1))return
 if(mode==='wind'&&!pointSoundPlan(scene)?.beds.includes('ridge'))return
 if(mode==='brook'&&!pointSoundPlan(scene)?.beds.includes('brook'))return
 if(mode==='forest'&&naturalShore(scene))return
 return {pair,kind,look,city}
}
// Find indexed cities on the same solar crossing as the free-coordinate
// solver. Check both ends first, refining only the few actual crossings.
function* sunCities(rising,now){
 const first=now+120000,last=now+480000
 const start=Math.floor(Math.random()*pointCities.length)
 const before=solarDirection(new Date(first)),after=solarDirection(new Date(last))
 for(let i=0;i<pointCities.length;i++){
  const [,lat,lon]=pointCities[(start+i)%pointCities.length]
  if(Math.abs(lat)>55)continue
  const h=lat*rad,l=lon*rad
  const night=([x,y,z])=>Math.cos(h)*(x*Math.sin(l)+z*Math.cos(l))+Math.sin(h)*y<Math.sin(-.833*rad)
  if(night(before)!==rising||night(after)===rising)continue
  let low=first,high=last
  while(high-low>1000){
   const mid=Math.floor((low+high)/2)
   if(night(solarDirection(new Date(mid)))===rising)low=mid
   else high=mid
  }
  yield {pair:[lat,lon],kind:'city',city:true,sun:{time:high,rising}}
 }
}
function* curatedPicks(mode,previous){
 if(mode==='sunrise'||mode==='sunset')yield* sunCities(mode==='sunrise',Date.now())
 else if(mode==='rain'){
  let count=0
  for(const pair of rainCities(previous)){
   yield themedPoint(mode,pair,true)
   if(++count===24)break
  }
 }else{
  const sites=landscapes[mode],start=Math.floor(Math.random()*sites.length)
  for(let i=0;i<sites.length;i++)yield themedPoint(mode,sites[(start+i)%sites.length])
 }
}
function* globalPicks(mode){
 const now=Date.now(),start=Math.random()
 // Spread attempts over latitude belts even with an unlucky random seed.
 for(let i=0;i<48;i++){
  const u=(start+i*.61803398875)%1
  if(mode==='sunrise'||mode==='sunset'||mode==='random'){
   const pick=mode==='random'?{pair:[+(Math.asin(2*u-1)/rad).toFixed(4),+(Math.random()*360-180).toFixed(4)]}:sunPoint(now,mode==='sunrise',u)
   pick.kind=matchedEnvironment(...pick.pair)
   if(pick.kind!=='unknown'&&!markedSite(pick.pair))yield pick
   continue
  }
  const limit=mode==='brook'?38:mode==='stars'?41:mode==='rain'?65:85
  const pair=sampleLandscape(mode,+((2*u-1)*limit).toFixed(4))
  if(pair&&!markedSite(pair))yield themedPoint(mode,pair)
 }
}
function suggestPoint(mode,previous){
 const last=previous||discoveryHistory.find(p=>p.mode===mode)
 const sources=mode==='random'?['global']:last?.source==='curated'?['global','curated']:['curated','global']
 let fallback
 for(const source of sources){
  const pool=source==='curated'?curatedPicks(mode,last):globalPicks(mode)
  let best,score=-1,tries=0
  for(const pick of pool){
   if(!pick||last&&nearbyPick(last.pair,pick.pair,.01))continue
   pick.source=source
   if(discoveryHistory.some(p=>nearbyPick(p.pair,pick.pair,2))){
    if(!discoveryHistory.some(p=>nearbyPick(p.pair,pick.pair,.01)))fallback??=pick
    continue
   }
   const scene=[4,0,0,0,...pick.pair,pick.kind]
   pick.look??=pointLook(scene)
   pick.name=pointName(scene)
   // Two different coordinates can still share a backdrop or regional name.
   const variety=(pick.name!==last?.name?4:0)+(pick.look!==last?.look?2:0)+
    (mode==='sea'||pick.kind!=='sea'?1:0)
   if(variety>score){best=pick;score=variety}
   if(score===7||++tries>=4||mode==='brook'&&score>=5)break
  }
  if(best)return best
 }
 return fallback
}
function publicRainCities(previous){
 const cities=[]
 for(const [lat,lon] of rainCities(previous)){
  if(Math.abs(lat)<60&&!discoveryHistory.some(p=>nearbyPick(p.pair,[lat,lon],2))&&cities.every(([a,b])=>Math.hypot(lat-a,lon-b)>5))cities.push([lat,lon])
  if(cities.length===12)break
 }
 return cities
}
async function rainyPoint(signal,previous){
 const cities=publicRainCities(previous)
 const grid='latitude='+cities.map(c=>c[0].toFixed(1)).join(',')+'&longitude='+cities.map(c=>c[1].toFixed(1)).join(',')
 const rows=await weatherResponse(grid,signal)
 if(!Array.isArray(rows)||rows.length!==cities.length)throw Error()
 let checked=0
 for(const [i,row] of rows.entries()){
  const pair=cities[i]
  if(!Number.isFinite(row?.latitude)||!Number.isFinite(row.longitude)||
    Math.abs(row.latitude-pair[0])>.6||Math.abs(row.longitude-pair[1])>.6)continue
  let report
  try{report=readWeather(row)}catch{continue}
  checked++
  if(report.effect===1&&allowsWeather([4,0,1,0,...pair,'city'],1))return {pair,report,kind:'city',city:true,source:'curated'}
 }
 if(!checked)throw Error()
 return null
}
function discovery(mode,origin){
 let pick=suggestPoint(mode),job
 if(!pick)return
 rememberPick(mode,pick)
 const rain=mode==='rain'
 function cancel(){
  job?.abort()
  job=null
 }
 function attach(form,select){
  const more=$('anotherPoint'),find=$('findRain'),note=$('discoveryNote')
  const message=$('discoveryMessage')
  function show(next){
   if(!next){message.textContent='暂时没有其他匹配地点，请稍后再试';return}
   pick=rememberPick(mode,next)
   message.textContent=''
   if(find)find.textContent='联网找雨'
   select(...pick.pair)
  }
  compactAction(more,'换一处','换一组')
  more.onclick=()=>{cancel();show(suggestPoint(mode,pick))}
  if(find)find.onclick=async()=>{
   if(job){
    cancel()
    message.textContent='已取消，保留当前预览'
    find.textContent='联网找雨'
    return
   }
   const token=job=new AbortController()
   find.textContent='取消查找'
   message.textContent='正在查询 12 座城市…'
   const timeout=setTimeout(()=>token.abort(),7000)
   const active=()=>job===token&&form.isConnected&&box.open
   try{
    const next=await rainyPoint(token.signal,pick)
    if(!active())return
    if(next)show(next)
    else message.textContent='这批城市暂未查到降雨，保留当前预览'
   }catch{
    if(active())message.textContent='无法取得近期天气，保留当前预览'
   }finally{
    clearTimeout(timeout)
    if(active()){job=null;find.textContent='联网找雨'}
   }
  }
  function describe(clock){
   const source=mode==='random'?'':pick.source==='global'?' · 全球探索':' · 精选地点'
   $('boxTitle').textContent=origin.textContent.trim()+source
   if(pick.sun){
    const {time,rising}=pick.sun,phase=rising?'日出':'日落'
    const mins=Math.ceil((time-Date.now())/60000)
    form.classList.toggle('goldenHour',mins>0)
    form.classList.toggle('sunrise',rising)
    note.textContent=mins>0?'预计当地 '+clock(time).time+' '+phase+' · 约 '+mins+' 分钟后'+(rising?'天亮':'入夜'):'这里已'+phase+'，换一处继续追逐'
   }else if(pick.report){
    const {name,at}=pick.report
    note.textContent=freshWeather(pick.report)?'模型显示'+name+' · 当地 '+clock(at).time+' 更新':'天气数据已过期 · 仅播放模拟雨声'
   }else note.textContent=rain?'模拟雨声 · 未查询当地天气':discoveryNotes[mode]||'按当地昼夜预览 · 天气为模拟'
  }
  return describe
 }
 return {mode,origin,weather:rain?1:mode==='snow'?2:landscapes[mode]?0:null,title:origin.textContent.trim(),get pick(){return pick},attach,cancel,
  html:`<div class="discovery">
    <div class="discoveryRow"><span id="discoveryNote" role="status"></span><button type="button" id="anotherPoint">换一处</button></div>
    ${rain?'<div class="discoveryRow"><span id="rainSource">向 <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> 查询 12 座公开城市，不发送个人位置</span><button type="button" id="findRain" aria-describedby="rainSource">联网找雨</button></div>':''}
    <div id="discoveryMessage" role="status"></div>
   </div>`}
}
for(const origin of document.querySelectorAll('#discover button')){
 origin.onclick=()=>{
  const journey=discovery(origin.dataset.mode,origin)
  if(journey)choosePoint(journey.pick.pair,journey)
  else dialog(origin.textContent.trim(),'<p>暂时没有匹配地点，请稍后再试。</p>')
 }
}

// Slot 4 is a runtime route, never a legacy ticket or a data[] index.
const pointSites=[
 ['city','城市',35.68,139.69,'东京','远城低鸣'],
 ['forest','林地',30.62,119.68,'安吉','林间风声'],
 ['farm','农田',28.1,112.8,'湘江平原','田野虫声'],
 ['sea','远洋',0,-140,'太平洋','缓慢涌浪'],
 ['ice','冰雪',75,-42,'格陵兰','冰原风声'],
 ['mountain','高山',null,null,'','山谷风声'],
 ['grass','草地',null,null,'','草浪与虫鸣'],
 ['desert','荒漠',null,null,'','风吹沙砾'],
 ['lake','湖泽',null,null,'','湖水轻拍'],
 ['unknown','环境未知',null,null,'','基础风声']
]
const pointSite=s=>pointSites.find(site=>site[0]===s[6])
// Label polygons are ordered from specific features to broad regions. Only
// decode candidates whose bounding box contains the selected coordinates.
function geographicLabel(lat,lon){
 const x=(lon===180?-180:lon)*100,y=lat*100
 for(const [name,west,south,east,north,encoded] of pointRegions){
  if(x<west||x>east||y<south||y>north)continue
  const data=atob(encoded)
  let offset=0,inside=false
  function word(){
   const value=data.charCodeAt(offset)|(data.charCodeAt(offset+1)<<8)
   offset+=2
   return value
  }
  const signed=()=>word()<<16>>16
  // Even-odd fill across all closed rings also handles holes.
  while(offset<data.length){
   const count=word()
   let a=signed(),b=signed()
   for(let i=1;i<count;i++){
    const u=signed(),v=signed()
    if((b>y)!==(v>y)&&x<a+(y-b)*(u-a)/(v-b))inside=!inside
    a=u;b=v
   }
  }
  if(inside)return name
 }
 return ''
}
// Geographic references never change coordinates, environment or audio.
function pointReference(s){
 const site=pointSite(s)
 const region=site[2]===s[4]&&site[3]===s[5]?site[4]:''
 if(region)return [region,'']
 const lat=s[4]*rad,cos=Math.cos(lat),sin=Math.sin(lat)
 let best=-Infinity,city
 for(const entry of pointCities){
  const a=entry[1]*rad
  const dot=sin*Math.sin(a)+cos*Math.cos(a)*Math.cos((s[5]-entry[2])*rad)
  if(dot>best){best=dot;city=entry}
 }
 const km=Math.round(6371*Math.acos(Math.min(1,best)))
 if(km>350){
  if(Math.abs(s[4])===90)return [lat>0?'北极地区':'南极地区','']
  const label=geographicLabel(s[4],s[5])
  if(label)return [label,'']
 }
 const [name,a,b]=city
 const d=(s[5]-b)*rad
 const bearing=Math.atan2(Math.sin(d)*cos,Math.cos(a*rad)*sin-Math.sin(a*rad)*cos*Math.cos(d))
 const direction=['北','东北','东','东南','南','西南','西','西北'][(Math.round(bearing/(45*rad))+8)%8]
 return [name+(km<5?'':km<30?'附近':direction),km<5?'':'约 '+km+' 公里']
}
const pointName=s=>unlocated(s)?soundscapeCards[s[6]][0]:pointReference(s)[0]
const pointCoords=s=>+Math.abs(s[4]).toFixed(6)+'°'+(s[4]<0?'S':'N')+'  '+(+Math.abs(s[5]).toFixed(6))+'°'+(s[5]<0?'W':'E')
const sceneName=s=>s[0]===4?pointName(s):s[0]?data[s[0]][0]:'东京'
const pointKey=s=>'4-'+s[6]
const pointMarker=document.createElement('span')
pointMarker.className='pin'
pointMarker.id='pointMarker'
pointMarker.hidden=true
earth.append(pointMarker)
let markedPoint=null
function pointFromScreen(x,y){
 const cursor=globePointer(x,y)
 if(!cursor)return
 x=cursor.x
 y=cursor.y
 const z=Math.sqrt(1-x*x-y*y),[w,i,j,k]=pose
 const X=(1-2*(j*j+k*k))*x+2*(i*j+w*k)*y+2*(i*k-w*j)*z
 const Y=2*(i*j-w*k)*x+(1-2*(i*i+k*k))*y+2*(j*k+w*i)*z
 const Z=2*(i*k+w*j)*x+2*(j*k-w*i)*y+(1-2*(i*i+j*j))*z
 return [+((Math.asin(Math.max(-1,Math.min(1,Y)))/rad).toFixed(4)),+((Math.atan2(X,Z)/rad).toFixed(4))]
}
function matchPoint(lat,lon){
 // Decode just one latitude row. Treat ±180 as the same meridian.
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return 'unknown'
 const sx=Math.floor((lon+180)*120)%43200,sy=Math.min(21599,Math.floor((lat+90)*120))
 const y=Math.floor(sy/5),row=coverRows[y]
 if(!row)return 'unknown'
 let x=Math.floor(sx/5)
 // A small settlement can disappear in a 5×5 majority vote.
 if(urbanRows[y]){
  const urban=atob(urbanRows[y]),bit=sy%5*5+sx%5
  for(let i=0;i<urban.length;i+=6){
   const col=urban.charCodeAt(i)+256*urban.charCodeAt(i+1)
   if(col>x)break
   if(col===x&&(urban.charCodeAt(i+2+(bit>>3))&(1<<(bit%8))))return 'city'
  }
 }
 const bytes=atob(row)
 for(let i=0;i<bytes.length;i++){
  const run=bytes.charCodeAt(i)
  x-=run<240?1+(run>>4):bytes.charCodeAt(++i)+256*bytes.charCodeAt(++i)
  if(x<0)return coverKinds[run&15]||'unknown'
 }
 return 'unknown'
}
function encodePoint(s){
 return {schemaVersion:1,id:'geo:'+s[4]+','+s[5],lat:s[4],lon:s[5],environment:s[6],
  source:'local-v1',resource:s[6]+'-v1',mode:'fixed',night:s[1],weather:s[2]}
}
function decodePoint(p){
 if(p?.schemaVersion!==1||p.mode!=='fixed'||p.source!=='local-v1'||
    !Number.isFinite(p.lat)||Math.abs(p.lat)>90||!Number.isFinite(p.lon)||Math.abs(p.lon)>180||
    p.id!=='geo:'+p.lat+','+p.lon||![0,1].includes(p.night)||![0,1,2].includes(p.weather)||
    !pointSites.some(a=>a[0]===p.environment)||p.resource!==p.environment+'-v1')return null
 // Only upgrade the old placeholder. Preserve every explicitly saved soundscape.
 const kind=p.environment==='unknown'?matchPoint(p.lat,p.lon):p.environment
 return [4,p.night,p.weather,0,p.lat,p.lon,kind]
}
function pointFavorites(){
 const raw=read('points',[])
 return Array.isArray(raw)?raw.map(decodePoint).filter(Boolean):[]
}
function writeFavorites(next){
 if(state[0]!==4)return save('fav',next.filter(s=>s[0]!==4))
 const raw=read('points',[])
 if(!Array.isArray(raw))return false
 return save('points',[...raw.filter(p=>!decodePoint(p)),...next.filter(s=>s[0]===4).map(encodePoint)])
}
async function resolveLocalPoint(lat,lon,signal){
 if(signal.aborted)throw signal.reason
 return matchPoint(lat,lon)
}
function choosePoint(pair){
 if(state||box.open)return
 stopSpin()
 endPreview()
 const restoreOrbit=bus?.key==='orbit'
 // A globe tap has a destination already. Examples are separate destinations.
 const examples=pair?'':pointSites.filter(site=>site[2]!==null).map(([id,label,,,name])=>
  '<button type="button" aria-pressed="false" data-sample="'+id+'"><canvas width="240" height="184" aria-hidden="true"></canvas><span>'+name+'</span><small>'+label+'</small></button>').join('')
 dialog(pair?'选中地点':'地球选点',`<form id="pointForm" class="${pair?'pointDirect':'pointBrowse'}">
  <div class="pointVista" tabindex="-1" autofocus>
   <canvas id="pointMap" width="1260" height="480" aria-hidden="true"></canvas>
   <div id="pointResult" role="status" aria-atomic="true"></div>
  </div>
  ${pair?'':`<div class="pointPicker">
   <div class="pointHeading">示例地点<span>点选后切换到该地点</span></div>
   <div id="pointSamples" role="group" aria-label="示例地点">${examples}</div>
  </div>
  <div class="pointCoordinate">
   <div class="pointHeading">输入坐标<span>南纬、西经用负数</span></div>
   <div class="pointFields">
    <label>纬度<input id="pointLat" placeholder="−90 ~ 90" autocomplete="off" spellcheck="false"></label>
    <label>经度<input id="pointLon" placeholder="−180 ~ 180" autocomplete="off" spellcheck="false"></label>
    <button type="submit">落针</button>
   </div>
  </div>`}
  <div id="pointMatch" role="status"></div>
  <div class="pointActions"><button type="button" id="pointListen" disabled>试听</button><button type="button" id="pointGo" disabled>前往这里</button></div>
 </form>`)
 const close=box.querySelector('.closeDialog')
 close.setAttribute('aria-label','关闭')
 close.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
 box.scrollTop=0
 const form=$('pointForm')
 const samples=$('pointSamples')?.children||[],match=$('pointMatch')
 const lat=$('pointLat'),lon=$('pointLon'),go=$('pointGo'),hear=$('pointListen'),result=$('pointResult')
 let candidate,request,leaving=false
 function showVista(scene,title,detail){
  const map=$('pointMap')
  pointPlate(map,scene,scene[1],true)
  const heading=document.createElement('strong')
  heading.textContent=title
  result.replaceChildren(heading,detail)
  if(!reduce)map.animate([{opacity:.66},{opacity:1}],{duration:220,easing:'ease-out'})
 }
 if(!pair){
  showVista([4,0,0,0,0,-140,'sea'],'想去哪里？','选一个示例地点，或输入坐标自动匹配')
  match.textContent='也可以直接轻点地球上的任意位置'
 }

 function cancel(){
  request?.abort()
  if(bus?.key.startsWith('4-'))stopSound()
  candidate=null
  match.textContent=''
  for(const b of samples)b.setAttribute('aria-pressed','false')
  go.disabled=hear.disabled=true
  hear.textContent='试听'
 }
 function preview(){
  if(!candidate||document.hidden)return
  if(muted||!+vol.value){hear.textContent='开启声音';return}
  if(!window.AudioContext){hear.textContent='声音不可用';hear.disabled=true;return}
  listen(4,0,0,candidate)
  hear.textContent=audio.state==='running'?'停止试听':'重试试听'
  const key=request
  audio.resume().then(()=>{
   if(candidate&&request===key&&box.open&&bus?.key===pointKey(candidate))hear.textContent=audio.state==='running'?'停止试听':'重试试听'
  }).catch(()=>{if(request===key)hear.textContent='重试试听'})
 }
 hear.onclick=()=>{
  if(hear.textContent==='停止试听'){stopSound();hear.textContent='试听';return}
  muted=false
  if(!+vol.value){vol.value=50;vol.oninput()}
  preview()
 }
 async function select(a,b,example=false){
  cancel()
  const token=request=new AbortController()
  // A candidate stays local to this dialog. Only enter() moves the real globe.
  const base=[4,0,0,0,a,b,'unknown']
  match.textContent='正在匹配本地声景…'
  if(!result.textContent)showVista(base,'正在落针…',pointCoords(base))
  try{
   const id=await resolveLocalPoint(a,b,token.signal)
   if(request!==token||token.signal.aborted||!box.open||!form.isConnected)return
   candidate=[4,0,0,0,a,b,id]
   const [,type,,,,sound]=pointSite(candidate)
   for(const b of samples)b.setAttribute('aria-pressed',String(example&&b.dataset.sample===id))
   const [name,distance]=pointReference(candidate)
   showVista(candidate,example?name+' · '+type:[name,distance].filter(Boolean).join(' '),pointCoords(candidate))
   match.textContent=id!=='unknown'?(example?'示例声景':'按地表自动匹配 · '+type)+' · '+sound+'（模拟）':'暂无当地声景，提供模拟风声'
   go.disabled=hear.disabled=false
   preview()
  }catch{
   if(token.signal.aborted||request!==token||!form.isConnected||!box.open)return
   stopSound()
   const retry=document.createElement('button')
   retry.type='button';retry.textContent='重试';retry.onclick=()=>select(a,b,example)
   match.replaceChildren('匹配失败 ',retry)
  }
 }
 $('pointForm').onsubmit=e=>{
  e.preventDefault()
  if(pair)return
  const a=Number(lat.value),b=Number(lon.value)
  for(const [input,v,max] of [[lat,a,90],[lon,b,180]]){
   if(!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(input.value.trim())||Math.abs(v)>max){
    cancel()
    match.textContent=(max===90?'纬度':'经度')+'请输入 −'+max+' 到 '+max+' 之间的数字'
    input.focus();return
   }
  }
  select(a,b)
 }
 $('pointForm').oninput=()=>{cancel();match.textContent='确认坐标后点「落针」自动匹配';result.textContent='输入坐标'}
 for(const button of samples){
  const site=pointSites.find(s=>s[0]===button.dataset.sample)
  pointPlate(button.querySelector('canvas'),[4,0,0,0,site[2],site[3],site[0]],0,true)
  button.onclick=()=>{
   lat.value=site[2];lon.value=site[3]
   select(site[2],site[3],true)
  }
 }
 go.onclick=()=>{
  if(!candidate||leaving)return
  leaving=true
  enter(candidate,globeZoom>1?overview:$('pointEntry'))
 }
 function pausePreview(){
  if(document.hidden&&bus?.key.startsWith('4-')){stopSound();hear.textContent='试听'}
 }
 document.addEventListener('visibilitychange',pausePreview)
 function cleanup(){
  // Native close events can arrive after another point has already opened.
  if(box.open&&form.isConnected)return
  box.removeEventListener('close',cleanup)
  box.removeEventListener('cancel',cancel)
  document.removeEventListener('visibilitychange',pausePreview)
  request?.abort()
  if(leaving||box.open)return
  if(!state)releasePointArt()
  cancel()
  if(restoreOrbit)playOrbit()
  else reflectOrbit()
  ;(globeZoom>1?overview:$('pointEntry')).focus({preventScroll:true})
 }
 box.addEventListener('close',cleanup)
 box.addEventListener('cancel',cancel)
 if(pair)select(...pair)
}
$('pointEntry').onclick=()=>choosePoint()

// Coordinate-only views and asset failures retain the offline procedural landscape.
function proceduralPoint(canvas,s,night=s[1],thumb=false){
 const [,,,,lat,lon,id]=s
 if(!thumb){
  const scale=Math.min(devicePixelRatio||1,1.5,1920/Math.max(innerWidth,innerHeight))
  canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale)
 }
 const c=canvas.getContext('2d'),h=600,w=h*canvas.width/canvas.height
 c.save();c.scale(canvas.width/w,canvas.height/h)
 let seed=id==='unknown'?713:Math.round((lat+91)*3571+(lon+181)*12289)
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const sea=id==='sea',ice=id==='ice',farm=id==='farm',forest=id==='forest',city=id==='city'
 const horizon=sea?337:380
 function gradient(y,end,...colors){
  const g=c.createLinearGradient(0,y,0,end)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
 }
 function disc(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
 }
 function shape(color,...pts){
  c.beginPath();c.fillStyle=color
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath();c.fill()
 }
 c.fillStyle=night?gradient(0,horizon,'#040e26','#234366','#788594'):
  gradient(0,horizon,ice?'#39729b':'#347898','#95c5ce',farm||city?'#ffcd91':'#ffedce')
 c.fillRect(0,0,w,h)
 for(let n=0;n<180;n++){
  const x=rng()*w,y=rng()*275,r=rng()
  if(night)disc(x,y,r,'#fff9')
  else {c.fillStyle='#fff3';c.fillRect(x,y+50,r*w*.13,r*1.6)}
 }
 const sun=w*.64,sy=night?142:218
 const glow=c.createRadialGradient(sun,sy,15,sun,sy,140)
 glow.addColorStop(0,night?'#c2e9ff55':'#ffe1a4cc');glow.addColorStop(1,'#fff0')
 disc(sun,sy,140,glow);disc(sun,sy,night?15:27,night?'#d9edff':'#fffce3')
 if(!sea)for(let l=0;l<4;l++){
  const base=295+l*44
  const color=(night?['#465777','#334869','#1d3453','#13283e']:['#91acb8','#6b939e','#437582','#254f63'])[l]
  const ridge=x=>base+Math.sin(x/80+l)*32+Math.sin(x/36+l*3)*10+Math.sin(x/179)*18
  const path=[-10,h]
  for(let x=-10;x<w+12;x+=6)path.push(x,ridge(x)-rng()*6)
  shape(color,...path,w+12,h)
  if(forest&&l>0)for(let x=0;x<w;x+=2){
   const y=ridge(x)+6,r=8+rng()*l*l*10
   shape(color,x-r*.18,y,x,y-r,x+r*.18,y)
  }
 }
 if(city)for(let l=0;l<3;l++){
  for(let x=-5;x<w;){
   const width=13+rng()*38,y=392+l*51-rng()*139
   c.fillStyle=(night?['#213552','#14283e','#0a192c']:['#507083','#32526a','#1e374e'])[l]
   c.fillRect(x,y,width,600-y);c.fillRect(x+5,y-6,width*.37,7)
   for(let u=x+4;u<x+width-3;u+=6)for(let v=y+6;v<540;v+=9){
    const lit=rng()>.7
    c.fillStyle=night&&lit?'#ffd491':'#a0d5e429';c.fillRect(u,v,3,4)
   }
   x+=width+2
  }
 }
 if(farm){
  for(let l=0;l<10;l++){
   const y=358+l*l*3
   shape(night?l%2?'#203a40':'#2e4852':l%2?'#879448':'#d7b762',0,y,w,y+Math.sin(l)*22,w,600,0,600)
  }
  shape(night?'#819499':'#fff1bf',w*.37,360,w*.65,453,w*.3,600,w*.17,600,w*.59,453)
 }
 if(ice){
  for(let x=-90;x<w+100;x+=90){
   const y=208+rng()*118
   shape(night?'#769ab9':'#f3ffff',x-137,450,x,y,x+105,450)
   shape(night?'#325774':'#91b8cd',x,y,x+105,450,x-35,450,x+16,y+83)
  }
 }
 if(sea||ice||city){
  const y=sea?horizon:city?476:422
  c.fillStyle=gradient(y,600,night?'#436482':ice?'#d6eff7':'#5699ac',night?'#091c32':'#103e59')
  c.fillRect(0,y,w,600-y)
  for(let n=0;n<950;n++){
   const x=rng()*w,d=rng()**2
   c.fillStyle=Math.abs(x-sun)<rng()*(12+77*d)?'#ffe9bd99':n%2?'#c8ffff36':'#071c392e'
   c.fillRect(x,y+d*(600-y),rng()*(5+45*d),.6+2*d)
  }
 }
 c.fillStyle=gradient(380,600,'#04112000','#021122c9');c.fillRect(0,380,w,220)
 c.restore()
}
function pointWeather(c,W,H,t,[,rain,snow]){
 if(!rain&&!snow)return
 c.save()
 const haze=c.createLinearGradient(0,0,0,H)
 haze.addColorStop(0,'rgba(32,53,76,'+rain*.37+')')
 haze.addColorStop(.5,'rgba(142,163,177,'+(rain*.12+snow*.15)+')')
 haze.addColorStop(1,'rgba(70,90,105,0)')
 c.fillStyle=haze;c.fillRect(0,0,W,H)
 const count=Math.min(parts.length,Math.ceil(W*H/2000))
 for(let layer=0;layer<3;layer++){
  const depth=(layer+1)/3
  if(rain){
   c.strokeStyle='rgba(218,234,248,'+rain*(.12+.26*depth)+')'
   c.lineWidth=.44+depth*.55
   c.beginPath()
   for(let i=layer;i<count;i+=3){
    const [x,y,z]=parts[i],v=(y+t*(.65+depth*.56+z*.21))%1
    const a=x*(W+H*.1)-v*H*.1,b=v*H,len=3+depth*11
    c.moveTo(a,b);c.lineTo(a-len*.1,b+len)
   }
   c.stroke()
  }
  if(snow){
   c.fillStyle='rgba(240,249,255,'+snow*(.24+.6*depth)+')'
   c.beginPath()
   for(let i=layer;i<count;i+=3){
    const [x,y,z]=parts[i],a=x*W+Math.sin(t*.8+x*67)*12*depth
    const b=(y+t*(.035+depth*.04+z*.02))%1*H,r=.25+depth*(.86+z)
    c.moveTo(a+r,b);c.arc(a,b,r,0,Math.PI*2)
   }
   c.fill()
  }
 }
 c.restore()
}
function pointAudio(layer,s){
 const [,,,,,,kind]=s
 const tones={
  city:[[96,.22,.06],[365,.053,.22]],forest:[[420,.07,.13],[2810,.024,.31]],
  farm:[[260,.07,.12],[3900,.015,4]],sea:[[149,.26,.1],[1180,.052,.1]],
  ice:[[760,.06,.09],[1310,.014,.19]],
  mountain:[[164,.145,.044],[580,.038,.12],[1530,.009,.069]],
  grass:[[415,.048,.17],[1840,.021,.38],[4210,.009,5.3]],
  desert:[[225,.078,.083],[920,.025,.14],[3300,.008,.57]],
  lake:[[230,.105,.28],[960,.036,.29],[2460,.012,.61]],
  unknown:[[285,.074,.071]]
 }
 for(const args of tones[kind])layer(...args)
 const rain=layer(3200,0,.21),snow=layer(145,0,.15)
 bus.mix=(weather,night,levels=weatherTarget(weather))=>{
  rain.gain.setTargetAtTime(.05*levels[1],audio.currentTime,.08)
  snow.gain.setTargetAtTime(.16*levels[2],audio.currentTime,.08)
 }
 bus.mix(s[2],s[1])
}

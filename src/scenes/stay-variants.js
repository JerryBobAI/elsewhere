const residenceOrder=['solo','westlake','lapland','erhai','lijiang','maldives','hemu','yangshuo','banna','tuscany',
 'wuzhen','alps','kamakura','wuyuan','como','gulangyu','cotswolds','bali','xindu','amalfi']
// All coordinates are normalized to the outdoor plate, before
// camera travel. The door and porch keep their existing mattes and exit zoom.
const climates={
 alps:['mist','晴朗','山谷云雾',.53,.48,'ridge',.065,'瀑布声穿过谷雾'],
 como:['mist','晴朗','湖上薄雾',.66,.23,'ridge',.045,'湖面起雾，远岸钟楼渐隐'],
 cotswolds:['rain','晴朗','花园阵雨',.45,.65,'rain',.135,'花园转阴，石拱下听檐雨'],
 kamakura:['sea','白昼','海边晚霞',.48,.71,'crickets',.063,'道口铃声后，听海边暮虫'],
 wuzhen:['rain','阴天','水巷烟雨',.56,.46,'rain',.13,'雨纹沿桥洞下的河面散开'],
 bali:['rain','檐下小雨','梯田骤雨',.52,.43,'rain',.2,'雨幕遮住远处棕榈，茅檐下雨声加重'],
 wuyuan:['rain','阴天','花田春雨',.51,.63,'rain',.09,'春雨掠过白墙和油菜花田'],
 gulangyu:['mist','晴朗','海上雾气',.46,.82,'ridge',.055,'海雾漫过远岸，榕树仍在近处'],
 amalfi:['sea','午后','山城晚霞',.427,.76,'crickets',.078,'海湾渐暗，柠檬架下听暮虫'],
 xindu:['peak','白昼','日照金山',.24,.59,'meadow',.074,'最后一束金光留在雪峰上'],
 // effect, original, alternative, horizon, direction, extra field recording, outdoor gain, detail
 westlake:['rain','湖上薄雾','荷塘细雨',.48,.58,'rain',.105,'细雨落在荷塘，檐滴靠近亭边'],
 yangshuo:['mist','晴朗','江面晨雾',.57,.32,'canopy',.065,'雾绕峰林，竹筏旁仍有水声'],
 lijiang:['peak','白昼','雪山初照',.22,.55,'farmyard',.055,'晨光先落在雪山，巷子还在阴影里'],
 lapland:['snow','极光晴夜','林间飘雪',.59,.46,'frost',.07,'云雪遮淡极光，屋内炉火依旧'],
 maldives:['sea','白昼','泻湖日落',.35,.39,'ridge',.023,'泻湖映出落日，海风吹过木台'],
 banna:['rain','林间晴光','蕉叶急雨',.53,.5,'rain',.19,'雨落芭蕉，听竹楼内外雨声远近'],
 tuscany:['mist','晴朗','丘陵晨雾',.5,.48,'ridge',.058,'薄雾留在丘陵之间，丝柏和碎石路仍清晰'],
 walk:['gold','午后','薰衣草暮色',.5,.83,'crickets',.084,'花田染上晚霞，虫鸣从葡萄架外传来']
}
function climateSpec(key){
 const plan=climates[key]
 if(!plan)return null
 const [kind,base,alt,horizon,x,track,gain,hint]=plan
 const weather=({rain:1,snow:2,mist:5})[kind]||0
 return {key,kind,base,alt,horizon,x,track,gain,hint,weather:key==='bali'?6:weather}
}
function createWalkAtmosphere({captureView,plates,position,side,refresh,manorSources,manorError,enabled=()=>true}){
 let job,spec,art,view,plate,t=0,level=0,target=0,voice
 let fade,manorBase,shown='day',shownSeason='summer',requested='day-summer'
 function choose(key,on,period=on?'dusk':'day',season='summer',audioOnly=false){
  if(key!==spec?.key){
   if(spec?.key!=='walk')clearTimeout(job)
   job=fade=manorBase=null
   shown='day';shownSeason='summer';requested='day-summer'
   spec=climateSpec(key)
   t=level=0
   view=plate=art=null
  }
  if(audioOnly){
   shown=period;shownSeason=season
   level=t=target=Number(on)
   return
  }
  if(key==='walk'){
   if(period+'-'+season!==requested)selectManor(period,season)
   return
  }
  target=Number(!!spec&&on)
 }
 // Seasonal walks share the original animation coordinates. Keep the
 // rain mix and particles live when the registered source changes.
 function resetView(){
  clearTimeout(job)
  job=art=plate=view=null
  t=level=0
 }
 function setView(layers){
  const [outside,...frames]=layers
  if(!spec.weather){
   if(outside.period!==(spec.key==='lijiang'?'dawn':'dusk'))return
   plate=outside.img
  }else{
   // Only weather affects this copy. Keep near frames and the registered
   // time of day intact, especially when switching weather after dark.
   const {width,height}=outside.img
   const wet=surface(width,height)
   wet.drawImage(outside.img,0,0)
   const haze=wet.createLinearGradient(0,0,0,height)
   const night=outside.period==='night',fog=spec.kind==='mist',snow=spec.kind==='snow'
   const air=night?'#30445a':snow?'#b8ccd9':fog?'#d0d8d7':'#7894a9'
   haze.addColorStop(0,air+(fog?'85':'63'))
   haze.addColorStop(spec.horizon,air+(fog?'bf':snow?'99':'52'))
   haze.addColorStop(.82,air+(fog?'12':'24'))
   haze.addColorStop(1,fog?'#16253600':'#12243638')
   wet.fillStyle=haze
   wet.fillRect(0,0,width,height)
   plate=wet.canvas
   if(snow&&outside.season!=='winter')target=t=level=0
  }
  art=[{...outside,img:plate},...frames]
 }
 function surface(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
 }
 const clamp=x=>Math.max(0,Math.min(1,x))
 // Sky and distant haze use luminance, elevation and chroma. A cool
 // foreground preserves silhouettes even against the warmest sky.
 function* light(img,outside,sw=img.width,sh=img.height){
  const c=surface(sw,sh)
  c.drawImage(img,0,0)
  const px=c.getImageData(0,0,sw,sh),a=px.data
  const {kind,horizon:H,x:X,key}=spec
  const rain=kind==='rain',snow=kind==='snow',mist=kind==='mist',peak=kind==='peak'
  const warm=kind==='sea'||peak
  // In Kamakura the mountains rise above the waterline.
  const sea=kind==='sea',sun=H-({amalfi:.076,kamakura:.157}[key]??.04)
  for(let j=0;j<sh;j++){
   if(j%24===0)yield
   const y=j/sh,dy=y-H,depth=clamp(1.21-y*1.36)
   const band=Math.max(0,1-Math.abs(dy+.06)*3.4)
   for(let i=0,k=j*sw*4;i<sw;i++,k+=4){
    if(!a[k+3])continue
    const x=i/sw,r=a[k],g=a[k+1],b=a[k+2],l=.26*r+.6*g+.14*b
    const dx=x-X
    if(key==='westlake'){
     // Rain softens distant hills, while wet wood and lotus leaves keep
     // their colour. Keep the black point under the porch and canopy.
     const distance=outside?clamp((.48-y)*3.5):0
     const haze=distance*.14
     a[k]=r*(.84-.13*distance)+haze*156+2
     a[k+1]=g*(.87-.13*distance)+haze*184+3
     a[k+2]=b*(.89-.12*distance)+haze*192+5
     continue
    }
    if(key==='xindu'){
     // In plate coordinates, snow is bright and almost neutral. Exclude
     // clouds at both edges, blue sky, shaded rock and the river below.
     const ridge=outside?clamp((.235-y)*24)*clamp((y-.092)*180)*clamp((.21-Math.abs(x-.58))*20):0
     const sunlit=ridge*clamp((l-148)/77)*clamp((62-Math.abs(b-r))/42)
     const base=outside?.74:.81
     a[k]=r*base+sunlit*(113-.13*l)
     a[k+1]=g*.76+sunlit*11
     a[k+2]=b*(outside?.84:.74)+6-sunlit*108
     continue
    }
    if(!outside){
     const hot=clamp((r-b-32)/92)*clamp((l-75)/125)
     const dim=snow?.85:rain?.68:mist?.83:.53
     a[k]=r*(dim+(warm?.24:.02))+hot*64
     a[k+1]=g*dim+hot*29+4
     a[k+2]=b*(dim+(warm?0:.14))+(warm?10:6)
     continue
    }
    if(warm){
     const high=clamp((b-r+22)/54)*clamp((l-72)/92)
     const sky=clamp(-dy*54)*clamp(high+clamp((l-167)/66))
     const light=clamp(1-Math.abs(dx)*1.62)
     const glow=band*(.45+.55*light)
     const snowcap=peak?clamp((l-108)/104)*clamp((H+.16-y)*7):0
     const sunset=sea
     const water=sea&&dy>0?clamp((b-r+30)/74)*clamp((l-40)/60):0
     const flicker=Math.sin(y*431+Math.sin(y*301)*1.7+Math.sin(82*x+31*y))
     const glint=water*clamp(1-Math.abs(dx+.012*Math.sin(y*402))*9)*(.5+.27*flicker+.23*Math.sin(y*830+x*52))
     const shine=sky*glow
     const pool=glint*glint
     const ray=sunset?clamp(1-((dx*2)**2+(y-sun)**2)*19)**3:0
     const disk=sea?clamp((.014-Math.hypot(dx*2,y-sun))*650):0
     const flare=sky*(ray*70+disk*160)
     const amber=peak?snowcap*81:0
     a[k]=r*(.64+.19*light)+shine*185+flare+amber+water*28+pool*160+8
     a[k+1]=g*(.47+.09*light)+shine*65+flare+amber*.26+pool*105+water*7+7
     a[k+2]=b*(.58-.23*shine)+32+flare*.65+pool*19-snowcap*21
    }else{
     const drift=.055*Math.sin(13*x+19*y)+.034*Math.sin(31*x-27*y)+.016*Math.cos(74*x+49*y)
     const distance=clamp(.25+depth*.78+drift)
     if(mist){
      const ridge=clamp(1-Math.abs(dy+drift*.58)*3.5)
      const near=clamp((l-30)/115+.21)*clamp((b-r+90)/95)
      const f=clamp((.54*distance+.51*ridge)*near)*.93
      const gold=key==='tuscany'||key==='yangshuo'
      a[k]=r*.77*(1-f)+f*(gold?250:214)+9
      a[k+1]=g*.83*(1-f)+f*(gold?230:227)+6
      a[k+2]=b*.89*(1-f)+f*235+9
     }else{
      const f=snow?.54*depth:distance*.42*clamp((l+15)/142)
      const neutral=snow?l*.53:l*.22
      a[k]=(r*(snow?.26:.39)+neutral)*(1-f)+f*(snow?94:153)+4
      a[k+1]=(g*(snow?.27:.46)+neutral)*(1-f)+f*(snow?107:177)+7
      a[k+2]=(b*(snow?.44:.57)+neutral)*(1-f)+f*(snow?141:192)+12
     }
    }
   }
  }
  c.putImageData(px,0,0)
  return c.canvas
 }
 function* prepare(){
  if(spec.key==='tuscany'){
   art=[{img:yield* light(plates()[0].img,true)},{frame:yield* light(tuscanyFrames(plates()),false)}]
  }else{
   const [outside,room,porch]=plates()
   plate=yield* light(outside.img,true)
   // Keep both sets of frames on precisely the same camera path.
   const frames=[]
   for(const layer of [room,porch])frames.push({img:yield* light(layer.img,false),exit:exitScale(layer)})
   art=[{img:plate},...frames]
  }
 }
 // A single request owns the entire route. Never show partially decoded
 // layers or let a late response replace a more recent choice.
 // One live camera evaluates both complete stacks at the same instant.
 // On interruption blend from the visible frame instead of queuing
 // another entire dissolve. The destination camera continues to move.
 function startFade(next){
  if(fade&&captureView&&!reduce){
   next.still=captureView()
   next.from=level
   next.strength=manorStrength()
  }
  fade=next
  t=0;target=1
 }
 function selectManor(period,season){
  requested=period+'-'+season
  job=null
  if(period===shown&&season===shownSeason&&!fade?.still){
   if(fade)target=0
   return
  }
  if(fade?.period===period&&fade.season===season){target=1;return}
  function show(layers){
   job=null
   const next={layers,period,season}
   startFade(next)
   refresh('walk')
  }
  if(period==='day'&&season==='summer')return show(plates())
  const pending=job=Promise.all(manorSources(period,season).map(async (src,index)=>{
   if(!src)return {img:plates()[index].img,season,period}
   const img=typeof sceneImage==='function'?sceneImage():new Image()
   const url=await src
   if(job!==pending)return
   img.src=url
   await img.decode()
   return {img,period,season}
  }))
  pending.then(layers=>{
   if(job===pending)show(layers)
  },()=>{
   if(job!==pending)return
   job=null;requested=shown+'-'+shownSeason
   manorError(shown,shownSeason)
  })
 }
 // Relight only the active walk. Yield between scanline groups so a click
 // during a move never waits for all four full-size plates in one frame.
 function warm(){
  if(job!=null)return
  const owner=spec
  if(owner.key==='walk')return
  const work=prepare()
  function slice(){
   if(owner!==spec)return
   const end=performance.now()+4
   do{
    if(work.next().done){
     job=null
     if(target)refresh(owner.key)
     return
    }
   }while(performance.now()<end)
   job=setTimeout(slice,0)
  }
  job=setTimeout(slice,0)
 }
 function moving(){return !!fade||!!art&&t!==target}
 function tBlend(){return fade?t*t*(3-2*t):0}
 function advanceManor(dt){
  if(!fade)return false
  t=reduce||document.hidden?target:Math.max(t-dt/conditionMs,Math.min(target,t+dt/conditionMs))
  const f=t*t*(3-2*t)
  level=(fade.from??Number(shown==='dusk'))*(1-f)+(fade.period==='dusk'?f:0)
  if(t===target){
   if(target){
    manorBase=fade.layers
    shown=fade.period;shownSeason=fade.season
   }
   fade=null
  }
  return true
 }
 function particles(){return level>0&&!reduce&&['rain','snow'].includes(spec.kind)&&enabled(spec.kind)}
 function advance(dt){
  if(!spec)return false
  if(spec.key==='walk')return advanceManor(dt)
  if(!art){
   if(plates()?.[0]?.season)return false
   warm();return false
  }
  const old=t
  t=reduce||document.hidden?target:Math.max(t-dt/conditionMs,Math.min(target,t+dt/conditionMs))
  level=t*t*(3-2*t)
  return old!==t
 }
 function rain(c,time,left,right){
  const heavy=spec.key==='bali'||spec.key==='banna'
  const count=heavy?420:245
  c.save()
  c.strokeStyle='#deefff'
  for(let layer=0;layer<3;layer++){
   const speed=(heavy?460:300)+layer*180
   c.globalAlpha=(heavy?.19:.14)+.05*layer;c.lineWidth=.7+.19*layer
   c.beginPath()
   for(let i=layer;i<count;i+=3){
    const [u,v,z]=parts[i],y=(v*540+time*speed*(.8+.39*z))%540-25
    const x=u*1140-55-.09*y+8*Math.sin(time*.65+z)
    if(x<left-2||x>right+4)continue
    c.moveTo(x,y);c.lineTo(x-1-layer*.5,y+6+layer*4)
   }
   c.stroke()
  }
  if(spec.key==='wuzhen'||spec.key==='westlake'){
   for(let i=0;i<68;i++){
    const [u,v,z]=parts[i],t=(time*.96+z)%1
    const lake=spec.key==='westlake'
    const x=lake?230+510*u:370+345*u,y=lake?236+37*v:304+174*v
    c.globalAlpha=.36*(1-t);c.beginPath()
    c.ellipse(x,y,1+10*t,.3+1.65*t,0,0,Math.PI*2);c.stroke()
   }
  }
  c.restore()
 }
 function previousView(){
  return art&&plate?{layers:art,source:plate}:null
 }
 // Draw directly in the moving outdoor plane, before roof and room.
 function weather(c,now,opening){
  const left=opening?opening[0]*3.2:0,right=opening?opening[2]*3.2:1024
  c.scale(1/1024,1/500)
  if(spec.kind==='snow')fallingSnow(c,1024,500,now/1000,.94,0,left,right,parts,300)
  else rain(c,now/1000,left,right)
 }
 function draw(canvas,p,now,previous){
  drawView(canvas,p,now,previous?.layers||art,previous?.source||plate)
 }
 function drawView(canvas,p,now,art,plate){
  const weight=spec?.key==='walk'?tBlend():level
  if(!weight)return
  const W=canvas.width,H=canvas.height
  const detail=!reduce&&stayLife.on('motion')?now:null
  if(weight<1&&(!view||view.canvas.width!==W||view.canvas.height!==H))view=surface(W,H)
  const targetView=weight===1?canvas.getContext('2d'):view
  if(spec.key==='walk')residenceMedia.paintPergola(targetView.canvas,p,fade.layers,true,!reduce&&stayLife.on('motion'),now)
  else if(spec.key==='tuscany')drawTuscany(targetView,W,H,p,art,detail,true)
  else{
   art[0].img=plate
   art[0].still=plate
   const sky=spec.key==='lapland'&&plates()[0].sky
   art[0].sky=null
   art[0].hideAurora=!!sky
   if(sky)art[0].skyOpacity=plates()[0].skyOpacity??1
   if(spec.key==='westlake'&&!reduce&&(!art[0].season||art[0].season==='summer'))art[0].img=westLakeGarden.view(plate,now,enabled,art[0].period||plates()[0].period,true)
   art[0].sky=sky
   drawStayLayers(targetView,W,H,p,art,side(),spec.key,detail,true,enabled,particles()?weather:null)
  }
  if(weight===1)return
  const c=canvas.getContext('2d')
  if(fade?.still)c.drawImage(fade.still,0,0,W,H)
  c.save();c.globalAlpha=weight;c.drawImage(view.canvas,0,0);c.restore()
 }
 function manorStrength(){
  const dusk=(period,season)=>period!=='dusk'?0:season==='summer'?1:season==='winter'?0:.21
  const f=tBlend()
  return (fade?.strength??dusk(shown,shownSeason))*(1-f)+(fade?dusk(fade.period,fade.season)*f:0)
 }
 function mix(season){
  if(!spec||!bus||voice?.out!==bus||voice.key!==spec.key)return
  const p=position()/(spec.key==='walk'?3:2)
  const t=audio.currentTime
  let strength=level
  if(spec.key==='walk')strength=manorStrength()
  else if(spec.track==='crickets'&&season==='winter')strength=0
  voice.g.setTargetAtTime(strength*spec.gain*(.19+.81*p),t,.075)
  voice.pan.setTargetAtTime((spec.x-.5)*(1.3-p),t,.075)
  voice.filter.setTargetAtTime(1320+9600*p,t,.075)
 }
 function listen(out){
  if(!spec||!out||out.atmosphere===spec.key)return
  const {key,track}=spec,ctx=audio
  out.atmosphere=key
  const ready=out.ready
  // A missing accent must not resolve ready before the room's retry finishes.
  const accent=fieldLibrary().track(track).catch(()=>null)
  out.ready=Promise.all([ready,accent]).then(([,buffer])=>{
   if(bus!==out||spec?.key!==key||out.atmosphere!==key)return
   if(!buffer){out.partial=true;return}
   const src=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner(),filter=ctx.createBiquadFilter()
   src.buffer=buffer;src.loop=true;src.loopStart=2;g.gain.value=0
   src.connect(livingLayer(track,src,filter));filter.connect(pan).connect(g).connect(out)
   out.sources.push(src);src.start(0,2+Math.random()*(buffer.duration-2))
   voice={key,out,g:g.gain,pan:pan.pan,filter:filter.frequency}
   mix()
  }).catch(()=>{if(bus===out)out.failed=true})
 }
 function clear(){
  if(voice)voice.g.setTargetAtTime(0,voice.out.context.currentTime,.06)
  if(bus)delete bus.atmosphere
  voice=null;choose(null,false)
 }
 return {choose,setView,resetView,previousView,enabled,advance,moving,particles,draw,mix,listen,clear,get loadingManor(){return spec?.key==='walk'&&!!job},get manorBase(){return manorBase},get level(){return level},get active(){return !!spec}}
}

// One sheet carries the landscape, the room and the intermediate threshold.
const personalWalks=[
 ['alps','劳特布龙嫩山居',46.59,7.91,'壁灯书房 花廊 草甸小径','meadow ridge brook','看左侧瀑布，听水声在草地上变近。',-1,'rail'],
 ['westlake','西湖茶室',30.24,120.15,'花窗茶席 湖心亭 荷塘边','cup eaves lapping','听茶盏轻碰，沿亭柱望向远处的塔。',1],
 ['como','科莫湖庄园',46.01,9.28,'蓝门花房 紫藤廊 私人码头','terrace canopy lapping','看右岸钟楼，听船尾拍水。',1,'launch'],
 ['yangshuo','阳朔遇龙河',24.77,110.43,'竹椅客房 竹棚 竹筏旁','bamboo oar brook','看右侧竹筏，听水流经过浅滩。',1],
 ['cotswolds','科茨沃尔德石屋',51.75,-1.82,'石屋厨房 玫瑰拱门 花园小径','eaves canopy meadow','从石拱下看屋顶，听花园风声。',-1],
 ['lijiang','丽江白沙小院',26.96,100.22,'蓝染客房 山茶院门 雪山石巷','canopy meadow ridge','沿石板路看雪山，听院外的风。',-1,'steps'],
 ['kamakura','镰仓海边小屋',35.31,139.5,'榻榻米 木缘廊 海边道口','signal crossing swell','走出木廊，听左侧道口和海浪。',-1,'rail'],
 ['wuzhen','乌镇临水老宅',30.75,120.49,'临窗书案 水阁 河埠头','cup oar lapping','把石桥留在视线中，听木桨入水。',1],
 ['bali','巴厘岛乌布别墅',-8.48,115.27,'纱帐卧房 茅檐露台 梯田边','crickets eaves canopy','穿过茅檐，听树叶和雨滴。',-1],
 ['wuyuan','婺源徽派村落',29.25,117.86,'笔墨书房 天井 花田石径','cup eaves farmyard','听檐下滴水，走向白墙外的花田。',1],
 ['lapland','拉普兰玻璃屋',67.86,26.61,'炉边卧房 提灯木台 雪林空地','snowfall ridge canopy','走出炉边，看极光从屋檐上方展开。',-1,'frost'],
 ['gulangyu','鼓浪屿洋房',24.45,118.07,'琴房 红砖廊 榕树下','cup canopy swell','透过廊柱看渡轮，听海面上的船声。',1,'launch'],
 ['amalfi','阿马尔菲海景露台',40.63,14.49,'海景客房 柠檬花架 崖边露台','terrace canopy swell','穿过柠檬架，看左边山城，听崖下海浪。',-1,'gulls'],
 ['xindu','川西新都桥',30.04,101.49,'藏式暖房 石砌门廊 河谷边','ridge canopy brook','看金色杨树林和雪峰，听河谷里的水声。',1],
 ['maldives','马尔代夫水上屋',3.94,73.45,'海风卧房 茅顶木台 浅水台阶','ridge lapping swell','沿木阶望向水屋，听近处水声和远浪。',1],
 ['banna','西双版纳雨林竹楼',21.93,100.8,'竹楼内室 芭蕉长廊 林中小路','crickets eaves bamboo','从竹帘下看远处的竹楼，听雨林虫声。',1],
]
function layeredWalk(plan,atmosphere){
 const [id,group,lat,lon,names,keys,hint,side,event]=plan
 const beds=keys.split(' '),night=Number(id==='lapland'),spec=climateSpec(id)
 function mix(p,hour,season){
  const out=bus
  if(out?.key!==id)return
  out.indoorLevel?.(p)
  const now=audio.currentTime,u=Math.min(1,p),v=Math.max(0,p-1)
  if(out.hearth){
   out.hearth.gain.setTargetAtTime(season==='summer'?0:.43-.36*u-.07*v,now,.07)
   out.firePan.setTargetAtTime(.57+.25*u,now,.07)
  }
  if(!out.study)return
  const dark=hour?hour==='night':!!night
  const frozen=id!=='lapland'||!season||season==='winter'
  if(out.hasEvents&&(out.eventNight!==dark||out.eventEnabled!==frozen)){
   out.eventEnabled=frozen
   out.study.mix(dark,0,audio.currentTime,0,frozen)
   queueSoundEvents(out,dark)
  }
  const gains=[.39-.29*u-.09*v,.09+.43*u-.37*v,.12+.21*u+.41*v]
  for(const [i,key] of beds.entries()){
   const voice=out.study.positions[key]
   if(!voice)continue
   const daylight=hour==='night'?.12:hour==='dusk'?.55:1
   let presence=1
   if(key==='snowfall'&&season&&season!=='winter')presence=0
   if(key==='farmyard')presence=hour==='night'?0:hour==='dawn'?1:.23
   if(key==='bamboo')presence=hour==='night'?0:daylight
   if(key==='crickets')presence=hour==='night'?1:hour==='dusk'?.64:.12
   if(key==='lapping')presence=({westlake:.38,wuzhen:.47,como:.67,maldives:.53}[id]??.55)*(.46+.32*u+.22*v)
   if(key==='oar')presence=.28+.32*u+.2*v
   if(key==='ridge')presence=(id==='maldives'?.075:id==='lijiang'?.32:.61)*(season==='winter'?1:.76)
   if(key==='canopy')presence=daylight*(season==='winter'?.27:1)
   // A dry threshold should not already sound like a downpour. Bali
   // starts in light rain. The separate roof layer carries the storm.
   if(key==='eaves')presence=(id==='bali'?.38:0)+(spec.kind==='rain'?.55*atmosphere.level:0)
   voice.g.setTargetAtTime(presence*gains[i]*(1+atmosphere.level*(key==='eaves'?.65:key==='crickets'?-.48:spec.kind==='snow'?-.3:i===2?-.12:0)),now,.06)
   voice.pan.setTargetAtTime(side*[-.52-.29*u,.28-.58*v,.42-.13*u-.25*v][i],now,.06)
   voice.frequency.setTargetAtTime([6700-3100*u,2100+5300*u-2700*v,1300+3000*u+4300*v][i]*(1-atmosphere.level*(spec.kind==='mist'?.48:.19)),now,.06)
  }
 }
 function sound(position){
  const indoorDb={westlake:5,banna:10.5,wuzhen:7,wuyuan:7,cotswolds:9,bali:9,xindu:5,maldives:3,yangshuo:2}
  if(!startMix(id,.22,1,indoorDb[id]))return
  const out=bus,ctx=audio,bank=fieldLibrary(),events=event?[event]:[]
  const plan={manor:true,openAir:true,seed:Math.round(lon*100+lat),beds,events,levels:{}}
  async function track(key){
   const buffer=await bank.track(key).catch(error=>{
    if(bus!==out)throw error
    return bank.track(key)
   })
   if(bus!==out)return
   if(key==='cup')return teaSequence(ctx,buffer)
   return key==='signal'?bellInterval(ctx,buffer):buffer
  }
  // Keep the original spatial slots even when one recording is unavailable.
  const keys=[...beds,...events,'rain',...(night?['fire']:[])]
  out.ready=Promise.allSettled(keys.map(track)).then(results=>{
   if(bus!==out)return
   const buffers=Object.fromEntries(keys.map((key,i)=>[key,results[i].value]))
   if(night)manorHearth(out,buffers.fire)
   plan.beds=beds.filter(key=>buffers[key])
   plan.events=events.filter(key=>buffers[key])
   if(!plan.beds.length){out.failed=true;return}
   out.partial=plan.beds.length!==beds.length||plan.events.length!==events.length
   const trim=ctx.createGain()
   trim.gain.value=.34;trim.connect(out)
   out.study=soundStudy(ctx,trim,buffers,plan,false)
   if(id==='kamakura')stayLife.watchBell(out.study.positions.signal?.s)
   out.hasEvents=!!plan.events.length
   mix(position())
  }).catch(()=>{if(bus===out)out.failed=true})
 }
 return {id,name:group,lat,lon,stops:names.split(' '),mix,sound,side,
  draw:(c,w,h,p,art,now)=>drawStayLayers(c,w,h,p,art,side,id,now,false,atmosphere.enabled)}
}
// cup.mp3 contains four separate recordings in five-second slots after
// the two-second loop margin. Only the short source bank is cached.
// Build the pauses on the audio clock so background tabs keep the timing.
function teaSequence(ctx,bank){
 const rate=16000,seconds=340
 const result=ctx.createBuffer(1,rate*seconds,rate)
 const samples=bank.getChannelData(0),output=result.getChannelData(0)
 const step=bank.sampleRate/rate
 let previous=-1
 for(let time=4+4*Math.random();time<seconds-12;time+=18+31*Math.random()){
  const slot=previous<0?Math.floor(4*Math.random()):(previous+1+Math.floor(3*Math.random()))%4
  previous=slot
  const first=(2+slot*5)*bank.sampleRate,at=Math.round(time*rate)
  const level=1.2+.7*Math.random()
  // The recorded slots were low-passed below 8 kHz before encoding.
  for(let j=0;j<5*rate;j++){
   const x=first+j*step,i=Math.floor(x)
   output[at+j]=(samples[i]+(x-i)*(samples[i+1]-samples[i]))*level
  }
 }
 return result
}
// Keep the signal audible to the existing crossing-light analyser.
function bellInterval(ctx,bell){
 const rate=ctx.sampleRate,seconds=80+Math.random()*16
 const b=ctx.createBuffer(1,Math.floor(rate*seconds),rate)
 for(let t=3;t+bell.duration<seconds;t+=19+Math.random()*20)
  b.copyToChannel(bell.getChannelData(0),0,Math.floor(rate*t))
 return b
}
// Measure the clear centre once at low resolution. The two foreground
// plates already have alpha, so drawing never needs a full-frame pixel read.
function exitScale(layer){
 if(layer.exit&&layer.opening)return layer.exit
 const mask=document.createElement('canvas')
 mask.width=256;mask.height=144
 const c=mask.getContext('2d')
 c.drawImage(layer.img,0,0,256,144)
 const a=c.getImageData(0,0,256,144).data
 let radius=1,left=256,right=0,top=144,bottom=0
 for(let y=0;y<144;y++)for(let x=0;x<256;x++){
  const alpha=a[(256*y+x)*4+3]
  if(alpha<255){
   left=Math.min(left,x);right=Math.max(right,x)
   top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(alpha>10)
   radius=Math.min(radius,Math.max(Math.abs(x-127.5)/128,Math.abs(y-71.5)/72))
 }
 // Conservative bounds of every opening, including the carved lattice.
 // Only a resting, unscaled room can use these coordinates unchanged.
 layer.opening=[(left-3)*1.25,(top-3)*1.25,(right+4)*1.25,(bottom+4)*1.25]
 return layer.exit??=1.04/Math.max(.2,radius)
}
function drawStayLayers(c,W,H,p,[outside,room,porch],side,key,now,dim,enabled,weather){
 const w=outside.img.width,h=outside.img.height
 const u=Math.min(1,p),v=Math.max(0,p-1),scale=Math.max(W/w,H/h)
 c.save()
 c.translate(W/2,H/2);c.scale(scale,scale)
 // As the porch comes into view, use the spare width on the cropped
 // side to include the lantern / wind chime. Ease back before the exit.
 const anchor=key==='lapland'?1:key==='kamakura'?-1:0
 const reach=u-v
 c.translate(anchor*Math.max(0,(w-W/scale)/2)*reach*reach*(3-2*reach),0)
 if(p===0&&!room.opening)exitScale(room)
 const windowBox=p===0&&now!=null&&room.opening
 if(windowBox){
  const [l,t,r,b]=windowBox
  c.save();c.beginPath()
  c.rect((l/320-.5)*w,(t/180-.5)*h,(r-l)*w/320,(b-t)*h/180)
  c.clip()
 }
 function layer(frame,z,dx=0){
  const x=-w*z/2+dx,y=-h*z/2
  if(key==='kamakura'&&frame===porch&&now!=null&&stayLife.on('life1')){
   // Lift only the paper strip from the transparent opening. Its string stays put.
   c.save();c.translate(x,y);c.scale(w*z/320,h*z/180)
   const m=c.getTransform()
   stayLife.mark(m.e+297*m.a,m.f+49*m.d,22*m.a,32*m.d)
   c.save();c.beginPath();c.rect(0,0,320,180);c.rect(300,51,14,29)
   c.clip('evenodd');c.drawImage(frame.img,0,0,320,180);c.restore()
   c.translate(307,51)
   c.rotate(.082*Math.sin(now*.00151)+.036*Math.sin(now*.00273+.6)+.019*Math.sin(now*.00427))
   const a=frame.img.width/320,b=frame.img.height/180
   c.drawImage(frame.img,300*a,51*b,14*a,29*b,-7,0,14,29);c.restore()
  }else if(!(key==='maldives'&&frame===porch&&now!=null&&stayLife.on('life1'))){
   c.drawImage(frame.img,x,y,w*z,h*z)
  }
  stayLife.paint(c,key,frame===room?0:frame===porch?1:2,
   frame.still||frame.img,now,dim,x,y,w*z,h*z,0,(frame.still||frame.img).height,outside.season,p===0&&frame!==room?room.opening:null,outside.period)
 }
 const z=1+.046*u+.078*v,dx=-side*w*.014*p
 let photo=outside.img,still=outside.still||photo
 if(key==='westlake'&&!dim&&(!outside.season||outside.season==='summer')){
  still=photo=westLakeGarden.mist(photo)
  if(now!=null)photo=westLakeGarden.view(photo,now,enabled,outside.period,false)
 }
 layer(key==='westlake'&&!dim?{img:photo,still}:outside,z,dx)
 c.save();c.translate(-w*z/2+dx,-h*z/2);c.scale(w*z,h*z)
 if(outside.sky){
  c.save();c.globalAlpha=outside.skyOpacity??1
  c.drawImage(outside.sky,0,0,1,outside.sky.height/h);c.restore()
 }
 if(key==='westlake'){
  if(!dim&&now!=null){
   c.scale(1/w,1/h)
   const m=c.getTransform(),clip=new Path2D()
   for(const [x,y,width,height] of [[28,0,562,503],[380,420,836,141],[1208,370,204,153],[90,502,1575,439]]){
    clip.rect(Math.floor(m.e+x*m.a)-4,Math.floor(m.f+y*m.d)-4,Math.ceil(width*m.a)+8,Math.ceil(height*m.d)+8)
   }
   // At the tea table only the central window (404..1260, 90..795)
   // transmits the view. Keep a margin around the carved lattice.
   if(p===0)rememberDetail(c,396,82,873,722)
   else detailBounds.set(c.canvas,clip)
  }
 }else if(!outside.sky&&!outside.hideAurora){
  const dormant=key==='lijiang'&&outside.season&&outside.season!=='spring'||
   key==='lapland'&&outside.season&&(outside.period!=='night'||outside.season!=='winter')||
   key==='wuyuan'&&(outside.season==='winter'||outside.period==='night')
  if(!dormant){
   stayLife.paint(c,key,'daily',still,now,dim,0,0,1,1,0,still.height,outside.season,windowBox,outside.period)
   paintStayDetail(c,key,now,dim,outside.period,outside.season)
  }
 }
 if(weather&&now!=null){
  if(p===0&&room.opening){
   const [l,t,r,b]=room.opening
   const m=c.getTransform()
   stayLife.mark(m.e+l/320*m.a,m.f+t/180*m.d,(r-l)/320*m.a,(b-t)/180*m.d)
  }
  weather(c,now,windowBox)
 }
 c.restore()
 // Near objects depart faster. Interpolate in depth so acceleration builds
 // towards the opening, with identical poses when retracing the path.
 if(v<1)layer(porch,(1+.025*u)/(1-v+v*1.025/exitScale(porch)),anchor*.011*w*reach*reach)
 if(windowBox)c.restore()
 if(u<1)layer(room,1/(1-u+u/exitScale(room)))
 c.restore()
}

// Only the clear water below the bank and above the lotus leaves is sampled.
// Cache each light's unmodified crop, never the live rain composite.
const lakeCrops=new WeakMap()
function driftWestLake(c,photo,t){
 const X=384,Y=424,W=828,H=132
 let crop=lakeCrops.get(photo)
 if(!crop){
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const ink=canvas.getContext('2d')
  ink.drawImage(photo,X,Y,W,H,0,0,W,H)
  const source=ink.getImageData(0,0,W,H)
  crop={ink,source:source.data.slice(),frame:source,columns:new Float64Array(W/12*5)}
  lakeCrops.set(photo,crop)
 }
 const {ink,source,frame,columns}=crop,out=frame.data
 // Separate the horizontal and vertical phases of sin(depth + phase).
 // Each group of twelve pixels shares its phase across every scanline.
 for(let u=12,j=0;u<=W;u+=12,j+=5){
  const a=.029*u-1.72*t+.74*Math.sin(.013*u+t*.36)
  const b=-.018*u-1.07*t+.46*Math.sin(.034*u-t*.41)
  columns[j]=Math.sin(a);columns[j+1]=Math.cos(a)
  columns[j+2]=Math.sin(b);columns[j+3]=Math.cos(b)
  columns[j+4]=Math.max(0,Math.min(1,(u-6)/72,(W-7-u)/54))
 }
 // The ripple spacing opens towards the viewer. Two crossing wave
 // trains bend the reflection locally without moving the whole lake.
 for(let y=2;y<H-2;y++){
  const v=y/H,depth=y*(.55-.14*v)
  const edge=Math.min(1,(y-2)/24,(H-3-y)/21)*(.55+.45*v)
  const sa=Math.sin(depth),ca=Math.cos(depth),sb=Math.sin(depth*.61),cb=Math.cos(depth*.61)
  let dx=0,dy=0
  for(let x=0,k=0;x<W;x+=12,k+=5){
   const a=ca*columns[k]+sa*columns[k+1]
   const b=cb*columns[k+2]+sb*columns[k+3]
   const weight=edge*columns[k+4]
   const nextX=weight*(1.55*a-1.1*b),nextY=weight*(.91*a+.65*b)
   const stepX=(nextX-dx)/12,stepY=(nextY-dy)/12
   for(let j=x;j<x+12;j++,dx+=stepX,dy+=stepY){
    if(j<4||j>=W-4)continue
    const sx=j+dx,sy=y+dy,i=sx|0,k=sy|0,fx=sx-i,fy=sy-k
    const s=(k*W+i)*4,d=(y*W+j)*4
    for(let channel=0;channel<3;channel++){
     const p=s+channel,q=p+4*W
     const top=source[p]+fx*(source[p+4]-source[p])
     const bottom=source[q]+fx*(source[q+4]-source[q])
     out[d+channel]=top+fy*(bottom-top)
    }
   }
   dx=nextX;dy=nextY
  }
 }
 ink.putImageData(frame,0,0)
 c.drawImage(ink.canvas,X/photo.width,Y/photo.height,W/photo.width,H/photo.height)
}

// Local coordinates on the outdoor photo (320 × 180). Each patch travels
// under the same lens and foreground masks as the landmark it belongs to.
const stayDetails={
 amalfi:['崖下碎光'],
 westlake:['塔影与湖波'],
 maldives:['远水与屋脚倒影'],
 yangshuo:['竹筏旁的倒影'],
 wuzhen:['桥洞倒影'],
 kamakura:['白浪靠岸'],
 como:['船尾水纹'],
 gulangyu:['榕荫与尾波'],
 xindu:['溪流碎光'],
 lapland:['极光流转'],alps:['瀑布与草甸'],hemu:['屋顶炊烟'],lijiang:['花瓣落入石巷'],
 tuscany:['麦田光影'],wuyuan:['油菜花浪'],solo:['石泉与薰衣草'],
 cotswolds:['花园树影'],bali:['梯田云影'],banna:['林间漏光']
}
// Only an idle frame can reuse the previous camera's bounds. Never retain
// a plate or read pixels on the animation path.
const detailBounds=new WeakMap()
const stayGlowStamps=new Map()
function rememberDetail(c,x,y,w,h){
 const m=c.getTransform(),pad=4
 detailBounds.set(c.canvas,[Math.floor(m.e+x*m.a)-pad,Math.floor(m.f+y*m.d)-pad,
  Math.ceil(w*m.a)+2*pad,Math.ceil(h*m.d)+2*pad])
}
function paintStayDetail(c,key,now,mutedLight=false,period,season){
 if(now==null||!stayLife.on(key==='solo'?'fountain':'daily'))return
 const t=now*.001,sin=Math.sin
 c.save()
 c.scale(1/320,1/180)
 let left=320,top=180,right=0,bottom=0
 function region(x,y,w,h){
  left=Math.min(left,x);top=Math.min(top,y)
  right=Math.max(right,x+w);bottom=Math.max(bottom,y+h)
 }
 function glow(x,y,w,h,color,strength){
  let stamp=stayGlowStamps.get(color)
  if(!stamp){
   stamp=document.createElement('canvas')
   stamp.width=stamp.height=64
   const ink=stamp.getContext('2d'),g=ink.createRadialGradient(32,32,0,32,32,32)
   g.addColorStop(0,color);g.addColorStop(1,color.length===7?color+'00':color+'0')
   ink.fillStyle=g;ink.fillRect(0,0,64,64)
   stayGlowStamps.set(color,stamp)
  }
  c.globalAlpha=strength
  c.drawImage(stamp,x-w,y-h,2*w,2*h)
 }
 const light=(mutedLight?.56:1)*({night:.13,dusk:.64,dawn:.72}[period]??1)
 // Passing shafts of light stay inside the photographed crop or canopy.
 function breeze(x,y,w,h,color,pace){
  region(x-w*.24,y-h*.1,w*1.48,h*1.2)
  for(let i=0;i<7;i++){
   const f=(t*pace+i*.38197)%1
   const depth=.22+.55*(i*.62%1)
   const drift=.13*sin(6*f+i*.72)
   glow(x+w*f,y+h*(depth+drift),w*(.13+.12*depth),h*(.12+.16*depth),
    color,.13*light*sin(Math.PI*f)**2)
  }
 }
 switch(key){
 case 'solo':breeze(36,103,226,67,'#ffdbfd',.095);break
 case 'tuscany':breeze(207,97,48,30,'#ffe69d',.065);break
 case 'bali':breeze(85,94,164,57,'#133941',.068);break
 case 'wuyuan':breeze(144,118,142,52,season==='summer'?'#bed87c':'#fff5a3',.096);break
 case 'gulangyu':breeze(115,148,67,27,'#163633',.096);break
 case 'banna':
  region(66,56,130,100)
  for(let i=0;i<14;i++){
   const x=79+i*53%102,y=69+i*39%73
   glow(x+3*sin(i+t),y,9,6,'#ffed92',light*.22*(.5+.5*sin(i*19+t*1.5)))
  }
  break
 case 'alps':
  if(season!=='winter')breeze(200,144,89,29,'#fff2ac',.085)
  region(71,77,30,21)
  for(let j=0;j<3;j++){
   const age=(t*.57+j/3)%1
   glow(84+4*age,88-3*age,6+7*age,3+4*age,'#fff',light*.14*sin(Math.PI*age))
  }
  break
 case 'lijiang':
  region(16,0,169,145)
  for(let i=0;i<11;i++){
   // Petals leave the overhang at different heights and flutter edge-on.
   const f=(i*.618+t*(.071+.019*(i%3)))%1
   const start=28+i*31%64
   const x=start+(42+i%5*6)*f+8*sin(f*(9+i%6)+i)+3*sin(t*1.5)*f
   const y=20-start*.13+(109+i%4*5)*f**1.16+1.1*sin(t*3+i)
   c.globalAlpha=(.18+.68*light)*Math.min(1,f*6,(1-f)*11)
   c.fillStyle=i%2?'#ffd4d2':'#fff5e6'
   c.beginPath();c.ellipse(x,y,.85,.08+.38*Math.abs(sin(i+t*(3+i%3))),sin(i+t*2),0,Math.PI*2);c.fill()
  }
 }
 if(right>left)rememberDetail(c,left,top,right-left,bottom-top)
 c.restore()
}

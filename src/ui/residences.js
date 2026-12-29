// Residence walks are independent of geographic visits and their saved weather.
;(()=>{
 const places=[
  {id:'solo',name:'南法庄园',note:'普罗旺斯 · 单人度假',stops:[...manorNames.slice(0,3),'薰衣草花海'],
   cover:"../assets/images/manor/solo-cover.webp",
   paths:["../assets/images/manor/solo-vine.webp","../assets/images/manor/solo-round.webp","../assets/images/manor/solo-study.webp","../assets/images/manor/solo-lavender.webp"]},
  {id:'erhai',name:'洱海民宿',note:'大理 · 临湖晨光',stops:['窗边客房','临湖茶席','柳下露台'],
   cover:"../assets/images/manor/erhai-cover.webp",
   paths:["../assets/images/manor/erhai-door.webp","../assets/images/manor/erhai-tea.webp","../assets/images/manor/erhai-willow.webp"]},
  {id:'tuscany',name:'托斯卡纳乡间别墅',note:'意大利 · 丝柏斜阳',stops:['木门书房','石拱回廊','丝柏小径'],
   destination:[4,0,0,0,43.07,11.62,'farm'],draw:drawTuscany,mix:tuscanyMix,sound:tuscanySound,
   cover:"../assets/images/manor/tuscany-cover.webp",
   paths:["../assets/images/manor/tuscany-road.webp","../assets/images/manor/tuscany-frames.webp"]},
  {id:'hemu',name:'新疆禾木木屋',note:'阿勒泰 · 桦林雪晨',stops:['炉边暖屋','檐下木廊','白桦雪径'],
   destination:[4,0,0,0,48.57,87.44,'forest'],draw:drawHemu,mix:hemuMix,sound:hemuSound,
   cover:"../assets/images/manor/hemu-cover.webp",
   paths:["../assets/images/manor/hemu-path.webp","../assets/images/manor/hemu-cabin.webp"]}
 ]
 const canvas=homeBase
 let stay,art,goal,time,speed,position,lastFrame,frame,idle,serial=0
 let period,weatherOn=false
 const erhaiSunset="../assets/images/manor/erhai-dusk.webp"
 const hemuSnow="../assets/images/manor/hemu-snow.webp"
 const climate=createStayClimate({
  photos:{erhai:erhaiSunset,hemu:hemuSnow},
  plates:()=>art,position:()=>position,
  refresh(){
   if(!stay)return
   if(climate.failed){
    weatherOn=false;condition()
    dialog(stay.name,'<p>另一张照片未能载入，可继续在原景中行走。请重新进入住所后再试。</p>')
   }
   paint(performance.now())
  }
 })
 const manorPhotos={
  dawn:["../assets/images/manor/solo-vine-dawn.webp","../assets/images/manor/solo-round-dawn.webp",
   "../assets/images/manor/solo-study-dawn.webp","../assets/images/manor/solo-lavender-dawn.webp"],
  dusk:["../assets/images/manor/solo-vine-dusk.webp","../assets/images/manor/solo-round-dusk.webp",
   "../assets/images/manor/solo-study-dusk.webp","../assets/images/manor/solo-lavender-dusk.webp"],
  night:["../assets/images/manor/solo-vine-night.webp","../assets/images/manor/solo-round-night.webp",
   "../assets/images/manor/solo-study-night.webp","../assets/images/manor/solo-lavender-night.webp"]
 }
 const seasonalViews={
  spring:{
   day:["../assets/images/manor/solo-vine-spring.webp","../assets/images/manor/solo-lavender-spring.webp"],
   dawn:["../assets/images/manor/solo-vine-dawn-spring.webp","../assets/images/manor/solo-lavender-dawn-spring.webp"],
   dusk:["../assets/images/manor/solo-vine-dusk-spring.webp","../assets/images/manor/solo-lavender-dusk-spring.webp"],
   night:["../assets/images/manor/solo-vine-night-spring.webp","../assets/images/manor/solo-lavender-night-spring.webp"],
  },
  autumn:{
   day:["../assets/images/manor/solo-vine-autumn.webp","../assets/images/manor/solo-lavender-autumn.webp"],
   dawn:["../assets/images/manor/solo-vine-dawn-autumn.webp","../assets/images/manor/solo-lavender-dawn-autumn.webp"],
   dusk:["../assets/images/manor/solo-vine-dusk-autumn.webp","../assets/images/manor/solo-lavender-dusk-autumn.webp"],
   night:["../assets/images/manor/solo-vine-night-autumn.webp","../assets/images/manor/solo-lavender-night-autumn.webp"],
  },
  winter:{
   day:["../assets/images/manor/solo-vine-winter.webp","../assets/images/manor/solo-lavender-winter.webp"],
   dawn:["../assets/images/manor/solo-vine-dawn-winter.webp","../assets/images/manor/solo-lavender-dawn-winter.webp"],
   dusk:["../assets/images/manor/solo-vine-dusk-winter.webp","../assets/images/manor/solo-lavender-dusk-winter.webp"],
   night:["../assets/images/manor/solo-vine-night-winter.webp","../assets/images/manor/solo-lavender-night-winter.webp"],
  },
 }
 const seasons={spring:['春季','新叶与绿田'],summer:['夏季','薰衣草盛开'],autumn:['秋季','收割后的田野'],winter:['冬季','枯藤与银叶']}
 const scenesBySeason={
  solo:{initial:'summer',spring:'新叶与绿田',summer:'薰衣草盛开',autumn:'收割后的田野',winter:'枯藤与银叶'},
  xindu:{initial:'autumn',spring:'杨树新叶',summer:'河谷草甸',autumn:'金色杨林',winter:'雪岸疏林'},
  wuyuan:{initial:'spring',spring:'油菜花田',summer:'青绿稻田',autumn:'金稻与红叶',winter:'田垄与冬苗'}
 }

 const seasonalPlates={
  xindu:{
   spring:{day:"../assets/images/manor/view-xindu-spring-day.webp",
    dawn:"../assets/images/manor/view-xindu-spring-dawn.webp",
    dusk:"../assets/images/manor/view-xindu-spring-dusk.webp",
    night:"../assets/images/manor/view-xindu-spring-night.webp"},
   summer:{day:"../assets/images/manor/view-xindu-summer-day.webp",
    dawn:"../assets/images/manor/view-xindu-summer-dawn.webp",
    dusk:"../assets/images/manor/view-xindu-summer-dusk.webp",
    night:"../assets/images/manor/view-xindu-summer-night.webp"},
   autumn:{dawn:"../assets/images/manor/view-xindu-autumn-dawn.webp",
    dusk:"../assets/images/manor/view-xindu-autumn-dusk.webp",
    night:"../assets/images/manor/view-xindu-autumn-night.webp"},
   winter:{day:"../assets/images/manor/view-xindu-winter-day.webp",
    dawn:"../assets/images/manor/view-xindu-winter-dawn.webp",
    dusk:"../assets/images/manor/view-xindu-winter-dusk.webp",
    night:"../assets/images/manor/view-xindu-winter-night.webp"},
   room:{dawn:"../assets/images/manor/view-xindu-room-dawn.webp",
    dusk:"../assets/images/manor/view-xindu-room-dusk.webp",
    night:"../assets/images/manor/view-xindu-room-night.webp"},
   porch:{dawn:"../assets/images/manor/view-xindu-porch-dawn.webp",
    dusk:"../assets/images/manor/view-xindu-porch-dusk.webp",
    night:"../assets/images/manor/view-xindu-porch-night.webp"}
  },
  wuyuan:{
   spring:{dawn:"../assets/images/manor/view-wuyuan-spring-dawn.webp",
    dusk:"../assets/images/manor/view-wuyuan-spring-dusk.webp",
    night:"../assets/images/manor/view-wuyuan-spring-night.webp"},
   summer:{day:"../assets/images/manor/view-wuyuan-summer-day.webp",
    dawn:"../assets/images/manor/view-wuyuan-summer-dawn.webp",
    dusk:"../assets/images/manor/view-wuyuan-summer-dusk.webp",
    night:"../assets/images/manor/view-wuyuan-summer-night.webp"},
   autumn:{day:"../assets/images/manor/view-wuyuan-autumn-day.webp",
    dawn:"../assets/images/manor/view-wuyuan-autumn-dawn.webp",
    dusk:"../assets/images/manor/view-wuyuan-autumn-dusk.webp",
    night:"../assets/images/manor/view-wuyuan-autumn-night.webp"},
   winter:{day:"../assets/images/manor/view-wuyuan-winter-day.webp",
    dawn:"../assets/images/manor/view-wuyuan-winter-dawn.webp",
    dusk:"../assets/images/manor/view-wuyuan-winter-dusk.webp",
    night:"../assets/images/manor/view-wuyuan-winter-night.webp"},
   room:{dawn:"../assets/images/manor/view-wuyuan-room-dawn.webp",
    dusk:"../assets/images/manor/view-wuyuan-room-dusk.webp",
    night:"../assets/images/manor/view-wuyuan-room-night.webp"},
   porch:{dawn:"../assets/images/manor/view-wuyuan-porch-dawn.webp",
    dusk:"../assets/images/manor/view-wuyuan-porch-dusk.webp",
    night:"../assets/images/manor/view-wuyuan-porch-night.webp"}
  }
 }
 // Keep the original daylight frames for their camera geometry. The
 // active season and time are published only once all three layers decode.
 for(const [key,entry] of Object.entries(regionalStays))seasonalPlates[key]=entry.paths
 const usualLabels=Object.fromEntries(Object.entries(seasons).map(([key,value])=>[key,value[0]]))
 const seasonChoices=id=>regionalStays[id]?.labels||usualLabels
 let daylight,displayed,pending,transition
 function busy(value){
  for(const button of [light,seasonButton])button.setAttribute('aria-busy',String(value))
 }
 function captureView(){
  const still=document.createElement('canvas')
  still.width=canvas.width;still.height=canvas.height
  still.getContext('2d').drawImage(canvas,0,0)
  return still
 }
 // Some relit WebPs encode solid masonry and planks at alpha 250–252.
 // Seal only near-opaque pixels once on decode, preserving the feathered opening.
 function sealForeground(img,solidFloor=false){
  const plate=document.createElement('canvas')
  plate.width=img.width;plate.height=img.height
  const c=plate.getContext('2d')
  c.drawImage(img,0,0)
  const pixels=c.getImageData(0,0,plate.width,plate.height)
  const a=pixels.data
  // Wuyuan's original daytime porch also has isolated pinholes in the paving.
  const floor=solidFloor?Math.floor(plate.height*.90)*plate.width*4:a.length
  for(let i=3;i<a.length;i+=4)if(a[i]>=250||i>=floor)a[i]=255
  c.putImageData(pixels,0,0)
  return plate
 }
 // Only retain sealed, immutable foregrounds for the current visit.
 // Six typical frames cover dawn, dusk and night across both apertures.
 const foregrounds=new Map()
 let foregroundBytes=0
 function sealedView(src,img,floor){
  const plate=sealForeground(img,floor)
  const bytes=plate.width*plate.height*4
  foregrounds.set(src,plate)
  foregroundBytes+=bytes
  while(foregrounds.size>6||foregroundBytes>37*1024*1024){
   const [key,old]=foregrounds.entries().next().value
   foregrounds.delete(key)
   foregroundBytes-=old.width*old.height*4
  }
  return plate
 }
 function selectView(id){
  const request=season+'-'+period
  if(pending?.key===request)return
  pending=null
  if(displayed?.key===request){busy(false);return}
  const catalog=seasonalPlates[id],base=daylight
  const choice={key:request,season,period}
  // Dali is ordered from the room out. Tuscany and Hemu combine both
  // foregrounds on one keyed sheet. Other walks use two alpha frames.
  const foreground=key=>{
   const custom=catalog[season+'-'+key]?.[period]
   if(custom)return custom
   if(season!=='winter'&&catalog.bare&&key===(id==='hemu'?'room':'porch'))return catalog.bare[period]
   return catalog[key]?.[period]
  }
  const outside=catalog[season][period]||(id==='erhai'&&period==='dusk'?erhaiSunset:null)
  const sources=id==='erhai'?[foreground('room'),foreground('porch'),outside]:
   [outside,foreground('room'),foreground('porch')].slice(0,base.length)
  if(id==='hemu'&&season==='winter')sources.push(catalog.snow[period]||hemuSnow)
  function show(layers){
   const interrupted=transition&&!reduce&&!document.hidden
   pending=null
   // The signature light has its own dissolve and sound envelope.
   const peak=special()&&((last.period===special())!==(choice.period===special()))
   if(interrupted)transition={surface:captureView(),time:0}
   else if(!reduce&&!document.hidden&&!peak&&last.key!==request){
    transition={layers:last.layers,weather:atmosphere.previousView(),time:0,
     surface:document.createElement('canvas')}
   }
   const snow=id==='hemu'?layers[2]:null
   if(snow)layers=layers.slice(0,2)
   displayed={...choice,layers}
   if(choice.period!==special())art=layers
   if(stay.variant)atmosphere.setView(layers)
   else climate.setView(layers,snow)
   busy(false)
  }
  // Daylight also follows the completion path so leaving dusk resets
  // the blend target even when all three daylight layers are cached.
  const last=displayed
  pending=choice
  busy(true)
  Promise.all(sources.map(async (src,index)=>{
   if(!src)return base[index]
   if(last.layers[index]?.src===src)return last.layers[index]
   // The offline parser can still be streaming alternate views after first paint.
   if(pendingPlate(src)){
    await waitForPlate(src)
    if(pending!==choice)return
   }
   const alpha=id!=='erhai'&&base.length===3&&index>0
   let plate=alpha&&foregrounds.get(src)
   if(!plate){
    const img=typeof sceneImage==='function'?sceneImage():new Image()
    img.src=plateSource(src)
    await img.decode()
    if(pending!==choice)return
    plate=alpha?sealedView(src,img,id==='wuyuan'&&index===2):img
   }
   return {img:plate,src,season:choice.season,period:choice.period,exit:alpha?exitScale(base[index]):undefined}
  })).then(layers=>{
   if(pending!==choice)return
   show(layers)
   condition();paint(performance.now())
  }).catch(()=>{
   if(pending!==choice)return
   pending=null;busy(false)
   if(player.residence)manual()
   season=displayed.season;period=displayed.period
   condition();paint(performance.now())
   notify('新画面未能载入，已保留原景，可重新选择')
  })
 }
 const seasonButton=$('seasonButton')
 let season='summer'
 function manorSources(key,which){
  const [,table,room]=manorPhotos[key]||[]
  const [vine,field]=seasonalViews[which]?.[key]||[]
  return (vine?[vine,table,room,field]:manorPhotos[key]).map(src=>src&&plateSource(src))
 }
 const atmosphere=createWalkAtmosphere({
  captureView,
  manorSources,
  manorError(previous,previousSeason){
   if(player.residence)manual()
   period=previous;season=previousSeason;condition();paint(performance.now())
   notify('照片未能载入，已恢复之前的景色，请重试')
  },
  plates:()=>art,position:()=>position,side:()=>stay.side,
  refresh:()=>{if(stay?.id==='solo')mix();paint(performance.now())}
 })
 const additions={
  wuzhen:['浙江 · 石桥水巷','lake',"../assets/images/manor/wuzhen-cover.webp","../assets/images/manor/stay-wuzhen.webp","../assets/images/manor/stay-wuzhen-room.webp","../assets/images/manor/stay-wuzhen-porch.webp"],
  alps:['瑞士 · 瀑布山谷','forest',"../assets/images/manor/alps-cover.webp","../assets/images/manor/stay-alps.webp","../assets/images/manor/stay-alps-room.webp","../assets/images/manor/stay-alps-porch.webp"],
  kamakura:['日本 · 道口海风','sea',"../assets/images/manor/kamakura-cover.webp","../assets/images/manor/stay-kamakura.webp","../assets/images/manor/stay-kamakura-room.webp","../assets/images/manor/stay-kamakura-porch.webp"],
  wuyuan:['江西 · 白墙花田','farm',"../assets/images/manor/wuyuan-cover.webp","../assets/images/manor/stay-wuyuan.webp","../assets/images/manor/stay-wuyuan-room.webp","../assets/images/manor/stay-wuyuan-porch.webp"],
  como:['意大利 · 紫藤湖岸','lake',"../assets/images/manor/como-cover.webp","../assets/images/manor/stay-como.webp","../assets/images/manor/stay-como-room.webp","../assets/images/manor/stay-como-porch.webp"],
  gulangyu:['厦门 · 榕荫渡轮','sea',"../assets/images/manor/gulangyu-cover.webp","../assets/images/manor/stay-gulangyu.webp","../assets/images/manor/stay-gulangyu-room.webp","../assets/images/manor/stay-gulangyu-porch.webp"],
  cotswolds:['英国 · 玫瑰花园','farm',"../assets/images/manor/cotswolds-cover.webp","../assets/images/manor/stay-cotswolds.webp","../assets/images/manor/stay-cotswolds-room.webp","../assets/images/manor/stay-cotswolds-porch.webp"],
  bali:['印尼 · 雨中梯田','forest',"../assets/images/manor/bali-cover.webp","../assets/images/manor/stay-bali.webp","../assets/images/manor/stay-bali-room.webp","../assets/images/manor/stay-bali-porch.webp"],
  xindu:['四川 · 雪峰河谷','forest',"../assets/images/manor/xindu-cover.webp","../assets/images/manor/stay-xindu.webp","../assets/images/manor/stay-xindu-room.webp","../assets/images/manor/stay-xindu-porch.webp"],
  amalfi:['意大利 · 柠檬海岸','sea',"../assets/images/manor/amalfi-cover.webp","../assets/images/manor/stay-amalfi.webp","../assets/images/manor/stay-amalfi-room.webp","../assets/images/manor/stay-amalfi-porch.webp"],
  westlake:['杭州 · 荷塘茶香','lake',"../assets/images/manor/westlake-cover.webp","../assets/images/manor/stay-westlake.webp","../assets/images/manor/stay-westlake-room.webp","../assets/images/manor/stay-westlake-porch.webp"],
  lapland:['芬兰 · 极光雪林','forest',"../assets/images/manor/lapland-cover.webp","../assets/images/manor/stay-lapland.webp","../assets/images/manor/stay-lapland-room.webp","../assets/images/manor/stay-lapland-porch.webp"],
  lijiang:['云南 · 白沙雪山','farm',"../assets/images/manor/lijiang-cover.webp","../assets/images/manor/stay-lijiang.webp","../assets/images/manor/stay-lijiang-room.webp","../assets/images/manor/stay-lijiang-porch.webp"],
  maldives:['印度洋 · 碧水木台','sea',"../assets/images/manor/maldives-cover.webp","../assets/images/manor/stay-maldives.webp","../assets/images/manor/stay-maldives-room.webp","../assets/images/manor/stay-maldives-porch.webp"],
  yangshuo:['桂林 · 竹筏山水','lake',"../assets/images/manor/yangshuo-cover.webp","../assets/images/manor/stay-yangshuo.webp","../assets/images/manor/stay-yangshuo-room.webp","../assets/images/manor/stay-yangshuo-porch.webp"],
  banna:['云南 · 芭蕉雨林','forest',"../assets/images/manor/banna-cover.webp","../assets/images/manor/stay-banna.webp","../assets/images/manor/stay-banna-room.webp","../assets/images/manor/stay-banna-porch.webp"]
 }
 for(const plan of personalWalks){
  const walk=layeredWalk(plan,atmosphere)
  const [note,terrain,cover,...paths]=additions[walk.id]
  places.push({...walk,note,cover,paths,destination:[4,Number(walk.id==='lapland'),0,0,walk.lat,walk.lon,terrain]})
 }
 places.sort((a,b)=>residenceOrder.indexOf(a.id)-residenceOrder.indexOf(b.id))
 for(const item of places)item.variant=climateSpec(item.id==='solo'?'walk':item.id)
 const periods={dawn:'清晨',day:'白昼',dusk:'黄昏',night:'夜晚'}
 const originals={erhai:'dawn',hemu:'dawn',tuscany:'dusk',lapland:'night'}
 function original(){return originals[stay.id]||'day'}
 function special(){
  if(stay.id==='erhai')return 'dusk'
  if(stay.variant&&!stay.variant.weather)return stay.id==='lijiang'?'dawn':'dusk'
 }
 function weatherNames({id,variant:spec},season,period){
  const snowCountry=id==='lapland'||id==='hemu'
  const snowSeason=snowCountry&&season==='winter'
  const names=snowCountry&&!snowSeason?['晴朗']:id==='hemu'?['晴雪','飘雪']:spec?.weather?[spec.base,spec.alt]:['晴朗']
  if(id==='wuyuan')names[1]=({spring:'花田春雨',summer:'稻田夏雨',autumn:'山村秋雨',winter:'村巷冬雨'})[season]
  if(id==='lapland'&&period!=='night')names[0]='晴朗'
  if(id==='westlake'&&season!=='summer')names[1]='湖上细雨'
  if(id==='banna'&&season==='winter')names.splice(0,2,'晴朗')
  if(id==='banna'&&period==='night')names[0]='晴朗'
  if(period!=='dawn'&&names[1])names[1]=names[1].replace('晨雾','薄雾')
  return names
 }
 function condition(){
  const {id,variant:spec}=stay
  const snowCountry=id==='lapland'||id==='hemu'
  const snowSeason=snowCountry&&season==='winter'
  if((snowCountry&&!snowSeason)||(id==='banna'&&season==='winter'))weatherOn=false
  const accent=period===special()&&!climate.failed
  const paired=id!=='solo'
  if(spec)atmosphere.choose(spec.key,spec.weather?weatherOn:paired?displayed.period===special():accent,period,season)
  else climate.choose(id,id==='hemu'?weatherOn:displayed.period==='dusk')
  if(paired){
   if(displayed.initial){atmosphere.setView(art);displayed.initial=false}
   selectView(id)
  }
  player.classList.toggle('snowfield',(snowSeason||id==='alps'&&season==='winter')&&period!=='night')
  const labels=seasonChoices(id)
  seasonButton.hidden=seasonButton.disabled=Object.keys(labels).length<2
  seasonButton.textContent=labels[season]
  seasonButton.setAttribute('aria-label',labels[season]+'，切换到'+labels[nextCondition(labels,season)])
  seasonButton.onclick=()=>changeCondition(seasonButton)
  label()
  light.disabled=false
  light.textContent=periods[period]
  light.dataset.icon=period==='night'?'moon':'sun'
  const feature=accent&&(id==='solo'&&season!=='summer'?'田园暮色':spec?.alt)
  light.setAttribute('aria-label',light.textContent+(feature?'，'+feature:'')+'，切换到'+periods[nextCondition(periods,period)])
  const names=weatherNames(stay,season,period)
  sky.disabled=names.length===1||climate.failed
  sky.textContent=names[+weatherOn]
  sky.dataset.icon=weatherOn?({rain:'rain',mist:'cloud'})[spec?.kind]||'snow':
   id==='bali'?'rain':['westlake','wuzhen','wuyuan'].includes(id)?'cloud':'clear'
  sky.setAttribute('aria-label',sky.textContent+(sky.disabled?'':'，切换到'+names[+!weatherOn]))
  const notes={tuscany:'丝柏小径',hemu:weatherOn?'桦林飘雪':'白桦雪径',erhai:accent?'湖畔暮色':'临湖露台',lapland:'雪林木屋'}
  const detail=feature||(regionalStays[id]&&season!==regionalStays[id].initial&&labels[season])||id==='wuyuan'&&season!=='spring'&&scenesBySeason[id][season]||(period!==original()||weatherOn)&&notes[id]
  if(bus?.study&&bus.key===player.residence?.key)mix()
  credit.textContent=detail?stay.note.split(' · ')[0]+' · '+detail:stay.note
 }
 function changeCondition(button){
  if(trip||button.disabled)return
  foley.touch()
  if(button!==sky)manual()
  if(button===light)period=nextCondition(periods,period)
  else if(button===seasonButton){
   season=nextCondition(seasonChoices(stay.id),season)
  }
  else weatherOn=!weatherOn
  condition();paint(performance.now())
 }
 // The original room, threshold and landscape keep playing. These additional
 // outdoor voices share the same clock and bus, including in audio-only mode.
 const habitats={
  solo:'field',tuscany:'field',wuyuan:'field',cotswolds:'field',
  westlake:'pond',wuzhen:'pond',yangshuo:'pond',erhai:'lake',como:'lake',
  hemu:'snow',lapland:'snow',alps:'ridge',xindu:'ridge',lijiang:'ridge',
  kamakura:'coast',gulangyu:'coast',amalfi:'coast',maldives:'island',
  banna:'forest',bali:'forest'
 }
 function outdoorScore(item,hour,quarter,wet,p){
  const region=habitats[item.id],ice=region==='snow',high=ice||region==='ridge'
  const sea=region==='coast'||region==='island',lush=region==='forest',tropical=lush||region==='island'
  const lake=region==='pond'||region==='lake',winter=quarter==='winter'&&!tropical
  const cold=winter||ice&&wet,night=hour==='night'
  const wind=sea?'swell':'ridge',leaves=lush&&!night&&hour!=='dusk'?'bamboo':lake||lush?'canopy':'meadow'
  const near=item.id==='yangshuo'?'brook':sea||lake?'lapping':high?'brook':leaves
  const song=region==='pond'&&quarter==='summer'||lush?'pond':'crickets'
  const voices={}
  // Resolve overlaps before creating sources. Two independent loops of
  // the same recording would phase against each other on a reversal.
  function add(key,level,pan,cutoff=12500){
   const prev=voices[key],power=level*level,energy=power+(prev?.energy||0)
   voices[key]={energy,pan:((prev?.pan||0)*(energy-power)+pan*power)/energy,
    hz:((prev?.hz||0)*(energy-power)+cutoff*power)/energy}
  }
  if(hour==='dawn'){
   add(sea?'lapping':cold||high?'canopy':'garden',cold?.055:.19,-.65)
   add(high?'ridge':leaves,.065,.4)
  }else if(hour==='day'){
   add(near,.165,.52)
   add(wind,high||sea?.08:.035,-.46)
  }else if(hour==='dusk'){
   add(leaves,.135,-.53,6200)
   add(cold||high||sea?wind:song,song==='crickets'&&!cold&&!high&&!sea?.29:.16,.64)
  }else{
   add(wind,high||sea?.14:.048,-.28,1800)
   add(cold?(high?'snowfall':leaves):sea?'lapping':high?'ridge':song,
    cold||sea||high?.11:song==='pond'?.24:.37,.72,cold||sea||high?3100:10500)
  }
  if(quarter==='spring')add(night||cold||sea||high?near:'garden',.145,-.42,8500)
  if(quarter==='summer'){
   if(high)add('brook',.21,.38)
   else if(sea)add('lapping',.23,-.68,9800)
   else add(night||hour==='dusk'?'crickets':lush?'bamboo':'cicadas',night?.25:.13,.38)
  }
  if(quarter==='autumn')add(leaves,.19,-.68,5100)
  if(quarter==='winter')add(ice?'snowfall':tropical?wind:'ridge',.21,.58,3200)

  const kind=item.id==='hemu'?'snow':item.variant?.kind
  const mist=wet&&kind==='mist',rain=wet&&kind==='rain'
  const u=Math.min(1,p),v=Math.min(1,Math.max(0,p-1)),w=Math.max(0,p-2)
  const exposure=.44+.29*u+.27*v-(item.id==='solo'?.18*(v-w):0)
  const bearing=item.side||1
  for(const [key,voice] of Object.entries(voices)){
   const animal=['garden','bamboo','cicadas','crickets','pond'].includes(key)
   // Keep shore wash at the waterline and exposed gusts on high ground.
   const shore={westlake:.28,wuzhen:.35,erhai:.42,como:.52,maldives:.48}[item.id]??.61
   const local=key==='lapping'?shore*(.38+.32*u+.3*v):
    key==='ridge'&&!high?(winter?.52:.24):key==='swell'?.72:1
   voice.gain=Math.sqrt(voice.energy)*local*exposure*(wet?(animal?.32:.67):1)
   voice.hz=Math.min(voice.hz,2100+9700*u*.5+5100*v)*(mist?.32:wet?.72:1)
   voice.pan*=bearing*(.58+.42*u-.47*v+.17*w)
  }
  // Sheltered rooms need quiet air between sparse cup and paddle events.
  // Fade it out at the threshold. Raising the entire bus also boosts impacts.
  const air={westlake:.17,wuzhen:.13,maldives:.20}[item.id]
  if(air&&u<1)voices.interior={gain:air*(1-u),pan:0,hz:7200}
  // Rain on the roof peaks under cover, open rain beyond the threshold.
  if(rain){
   voices.eaves={gain:.095+.11*u-.17*v,pan:-.47*bearing,hz:4600+6200*u}
  }else if(mist||wet&&(kind==='snow'||item.id==='hemu')){
   const key=mist?'ridge':'snowfall'
   voices[key]={gain:Math.hypot(voices[key]?.gain||0,(mist?.014:.23)*exposure),pan:-.36*bearing,hz:mist?1300:2600+4700*u}
  }
  return voices
 }
 function mixOutdoors(){
  const out=bus
  if(!out?.study||!stay||out.key!==player.residence?.key)return
  if(out.outdoorPosition===position&&out.outdoorHour===period&&out.outdoorSeason===season&&out.outdoorWeather===weatherOn)return
  const changing=out.outdoorHour!==undefined&&(out.outdoorHour!==period||out.outdoorSeason!==season||out.outdoorWeather!==weatherOn)
  if(changing)out.conditionEnd=out.context.currentTime+(reduce?0:conditionMs/1000)
  out.outdoorPosition=position;out.outdoorHour=period;out.outdoorSeason=season;out.outdoorWeather=weatherOn
  const score=out.outdoors=outdoorScore(stay,period,season,weatherOn,position)
  const channels=out.outdoorChannels??=new Map()
  function tune(key,channel){
   const voice=out.outdoors[key],t=out.context.currentTime
   const remaining=(out.conditionEnd||0)-t
   if(remaining>0)conditionGain(channel.gain,voice?.gain||0,t,
    key==='eaves'&&!voice?remaining+3:remaining)
   else channel.gain.setTargetAtTime(voice?.gain||0,t,.16)
   if(!voice)return
   channel.pan.setTargetAtTime(voice.pan,t,.095)
   channel.frequency.setTargetAtTime(voice.hz,t,.1)
  }
  for(const [key,channel] of channels)if(channel)tune(key,channel)
  for(const key of Object.keys(score)){
   if(channels.has(key))continue
   channels.set(key,null)
   const bank=fieldLibrary()
   bank.track(key).catch(error=>{
    if(bus!==out)throw error
    return bank.track(key)
   }).then(buffer=>{
    if(bus!==out)return
    if(!out.outdoors[key]){channels.delete(key);return}
    // A position bed already owns playback. Route the seasonal send
    // from its clock so a change of weather cannot start a second loop.
    const shared=out.study.positions?.[key]?.s
    const ctx=out.context,src=shared||ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    const gain=ctx.createGain(),pan=ctx.createStereoPanner()
    gain.gain.value=0;filter.Q.value=-3
    if(shared){
     // The send bypasses the bed's distance fader and its motion.
     // Give it a slow independent swell before the weather mute.
     const air=ctx.createGain()
     air.gain.value=.88
     soundDepth(soundCurve(src,8),air.gain,key==='eaves'?.36:.24)
     src.connect(air).connect(filter)
    }
    else{
     src.buffer=buffer;src.loop=true;src.loopStart=2
     src.connect((out.weatherLayer??livingLayer)(key,src,filter))
     out.sources.push(src)
     src.start(0,2+Math.random()*(buffer.duration-2))
    }
    filter.connect(pan).connect(gain).connect(out)
    const channel={gain:gain.gain,pan:pan.pan,frequency:filter.frequency}
    channels.set(key,channel)
    tune(key,channel)
   }).catch(()=>{
    if(bus===out&&!out.partial){out.partial=true;notify('部分环境声未能加载，暂停后再播放可重试')}
   })
  }
 }
 function mix(){
  mixSpace()
  climate.mix(season);atmosphere.mix(season)
  mixOutdoors()
 }
 function mixSpace(){
  if(stay.mix)return stay.mix(position,period,season)
  if(stay.id==='erhai')return residenceMedia.lakeMix(position)
  if(!bus?.study?.positions.provence)return
  const climateIndex={summer:0,autumn:1,winter:2,spring:3}[season]
  const scene=[...provenceScene,0,0,climateIndex,period==='dawn'?1:period==='dusk'?2:0]
  mixManor(bus,scene,period==='night',0,residenceMedia.manorPose(position))
 }
 function startStaySound(item){
  if(item.sound){
   if(bus?.key!==item.id)item.sound(()=>stay===item?position:0)
   return
  }
  if(item.id==='erhai'){
   if(!bus?.lake)residenceMedia.lakeSound(()=>stay===item?position:0)
  }else if(bus?.key!==pointKey(provenceScene))listen(4,0,0,provenceScene)
 }
 function sound(){
  play.textContent=muted?'播放':'暂停'
  play.classList.toggle('paused',muted)
  updateSpeaker()
  if(muted||!+vol.value||document.hidden&&!longListen?.active||!window.AudioContext){stopSound();return}
  startStaySound(stay)
  const out=bus
  climate.listen(out);atmosphere.listen(out)
  out?.ready?.then(()=>{
   if(!stay||out!==bus)return
   if(out.failed&&!out.study)notify('声音加载失败，请暂停后再播放以重试')
   else if(out.partial||out.failed)notify('部分声音未能加载，其余声音继续播放')
   mix()
  })
 }
 function cancel(){
  cancelAnimationFrame(frame);clearTimeout(idle)
 }
 function paint(now,rest=false){
  cancel()
  if(!art||document.hidden||longListen?.active)return
  if(stay.id==='solo')for(const button of [light,seasonButton])button.setAttribute('aria-busy',String(atmosphere.loadingManor))
  // Do not slow a dissolve to the camera's physics step on low frame rates.
  const elapsedMs=Math.min(125,Math.max(0,now-lastFrame))
  const dt=Math.min(50,elapsedMs);lastFrame=Math.max(lastFrame,now)
  if(reduce){time=goal;speed=0}
  else [time,speed]=residenceMedia.advance(time,goal,speed,dt)
  const leg=Math.floor(time),p=leg+walkPosition(time-leg)
  if(transition){
   transition.time+=elapsedMs
   if(transition.time>=conditionMs||reduce||document.hidden){
    transition=null
   }
  }
  const changed=stay.variant?atmosphere.advance(elapsedMs):climate.advance(elapsedMs)
  if(p!==position)foley.walk(position,p,dt)
  if(p!==position||changed){position=p;mix()}
  const c=canvas.getContext('2d')
  const weather=climate.snowing()||atmosphere.particles()
  // Erhai's curved hand-cut masks antialias differently inside a nested
  // clip at the tea table. Keep the full lake composite for both lights.
  // Once the weather has settled inside a room, refresh its window
  // and foreground details together. The walk and blends still draw in full.
  const windowOnly=weather&&position===0&&atmosphere.level===1&&!transition
  const snowRoom=stay.id==='hemu'&&position===0&&climate.level===1&&weather&&!transition
  const local=!reduce&&(snowRoom||(!weather||windowOnly)&&!climate.level)&&stay.id!=='erhai'&&!(stay.id==='solo'&&position===1)
  const clip=rest&&local&&detailBounds.get(canvas)
  if(clip){c.save();if(clip instanceof Path2D)c.clip(clip);else{c.beginPath();c.rect(...clip);c.clip()}}
  if(local){detailBounds.delete(canvas);stayLife.begin()}
  if(climate.level<1&&(stay.id==='solo'||atmosphere.level<1))drawStop(canvas,p,now,!reduce)
  if(stay.variant)atmosphere.draw(canvas,stay.id==='solo'?p-1:p,now)
  else climate.draw(canvas.getContext('2d'),canvas.width,canvas.height,now)
  if(transition){
   const {surface,layers,weather,time:elapsed}=transition
   if(layers){
    if(surface.width!==canvas.width)surface.width=canvas.width
    if(surface.height!==canvas.height)surface.height=canvas.height
    if(stay.id==='erhai')residenceMedia.drawPassage(surface.getContext('2d'),surface.width,surface.height,now,layers,p,true)
    else stay.draw(surface.getContext('2d'),surface.width,surface.height,p,layers,now)
    if(weather&&stay.variant?.weather)atmosphere.draw(surface,p,now,weather)
   }
   const u=elapsed/conditionMs
   c.save();c.globalAlpha=1-u*u*(3-2*u);c.drawImage(surface,0,0,canvas.width,canvas.height);c.restore()
  }
  if(local)stayLife.finish(canvas)
  if(clip)c.restore()
  if(transition||time!==goal||climate.moving()||atmosphere.moving())frame=requestAnimationFrame(paint)
  else if(!reduce&&(stay.id==='maldives'||stay.id==='lapland'||(stay.id==='hemu'&&position===0&&displayed?.season==='winter'))){
   idle=setTimeout(()=>{frame=requestAnimationFrame(t=>paint(t,true))},Math.max(0,32-(performance.now()-now)))
  }
  else if(weather)idle=setTimeout(()=>{frame=requestAnimationFrame(t=>paint(t,true))},position===0?60:42)
  else if(!reduce){
   // Leave a frame of slack for audio and input. Slow devices spend
   // more time painting, so avoid adding a fixed delay after that work.
   const interval=position===0?64:50
   idle=setTimeout(()=>{frame=requestAnimationFrame(t=>paint(t,true))},Math.max(10,interval-(performance.now()-now)))
  }
 }
 function drawStop(canvas,p,now,animate){
  if(stay.draw)return stay.draw(canvas.getContext("2d"),canvas.width,canvas.height,p,art,animate?now:null)
  if(stay.id==='erhai')residenceMedia.drawPassage(canvas.getContext('2d'),canvas.width,canvas.height,now,art,p,animate)
  else residenceMedia.paintPergola(canvas,p-1,atmosphere.manorBase||art,true,animate,now)
 }
 function resize(){
  if(!art)return
  const w=innerWidth,h=innerHeight
  const scale=Math.min(2,devicePixelRatio||1,Math.sqrt(1800000/(w*h)))
  const width=Math.round(w*scale),height=Math.round(h*scale)
  if(canvas.width!==width)canvas.width=width
  if(canvas.height!==height)canvas.height=height
  paint(performance.now())
 }
 const stops=document.createElement('div')
 stops.id='stayStops'
 stops.tabIndex=-1
 stops.setAttribute('role','group')
 stops.setAttribute('aria-label','切换空间')
 stops.innerHTML='<button id="stayPrev"></button><span aria-live="polite" aria-atomic="true"></span><button id="stayNext"></button>'
 const [prev,current,next]=stops.children
 prev.onclick=e=>step(-1,e)
 next.onclick=e=>step(1,e)
 function stopName(i){
  return stationName(stay,season,i)
 }
 function stationName(stay,season,i){
  if(stay.id==='cotswolds'&&season!=='summer'&&i===1)return '花园石拱'
  if(stay.id==='lapland'&&season!=='winter'&&i===2)return '林间空地'
  if(stay.id==='hemu'&&season!=='winter'&&i===2)return '白桦小径'
  if(stay.id==='westlake'&&season!=='summer'&&i===2)return '西湖岸边'
  if(stay.id==='wuyuan'&&i===2&&season!=='spring')return season==='winter'?'田垄石径':'稻田石径'
  return stay.id==='solo'&&i===3&&season!=='summer'?'薰衣草田':stay.stops[i]
 }
 // @sound-lab
 // Snapshots stay separate from geographic pins and invitation payloads.
 const edition='stay-media-v1'
 const clockButton=$('localTime')
 let arrival,stamp='',clock,clockTimer,following=false,restoring
 function snapshotStay(){
  const current={id:stay.id,stop:goal,season,period,wet:weatherOn,stamp,edition}
  // A replaced edition is still removable from the view it opened.
  if(arrival&&arrival.edition!==edition&&identity({...arrival,edition})===identity(current))return arrival
  return current
 }
 function identity(s){
  return [s.id,s.stop,s.season,s.period,+s.wet,s.stamp,s.edition].join('/')
 }
 function valid(s){
  const item=places.find(p=>p.id===s?.id)
  return item&&Number.isInteger(s.stop)&&s.stop>=0&&s.stop<item.stops.length&&
   typeof s.season==='string'&&Object.hasOwn(seasonChoices(item.id),s.season)&&
   typeof s.period==='string'&&Object.hasOwn(periods,s.period)&&
   typeof s.wet==='boolean'&&(!s.wet||weatherNames(item,s.season,s.period).length>1)&&
   typeof s.edition==='string'&&typeof s.stamp==='string'&&(!s.stamp||/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s.stamp))
 }
 function stored(){
  const entries=read('stays',[])
  return Array.isArray(entries)?entries.filter(valid):[]
 }
 function reflectStay(){
  const key=identity(snapshotStay())
  const liked=stored().some(s=>identity(s)===key)
  heart.dataset.hint=liked?'取消收藏':'收藏'
  heart.setAttribute('aria-pressed',liked)
  clockButton.textContent=stamp?stamp.slice(-5):'当地时间'
  clockButton.setAttribute('aria-label',stamp?(following?'当地现在 ':'自定义时间 ')+stamp.replace('T',' '):'查看当地时间')
 }
 async function toggleStay(){
  const s=snapshotStay(),key=identity(s),add=heart.getAttribute('aria-pressed')!=='true'
  function update(){
   const rows=read('stays',null)
   if(rows!==null&&!Array.isArray(rows))return false
   const rest=(rows||[]).filter(r=>!valid(r)||identity(r)!==key)
   return save('stays',add?[s,...rest]:rest)
  }
  let ok=false
  try{ok=navigator.locks?await navigator.locks.request('elsewhere-stays',update):update()}catch{}
  if(!stay||identity(snapshotStay())!==key)return
  if(ok&&!add&&s.edition!==edition)arrival={...arrival,edition}
  reflectStay()
  if(!ok)return notify('无法更新收藏，请允许浏览器存储')
  foley.touch(add?910:540,.16,7,.052)
  notify(add?'已收藏到「我的地方」':'已取消收藏')
 }
 window.addEventListener('storage',e=>{
  if(e.key!==null&&e.key!=='elsestays')return
  if(stay&&arrival)reflectStay()
  else if(box.open&&box.querySelector('[data-memories]'))refreshFavorites()
 })
 saved.stayMemories=()=>stored().map(s=>{
  const item=places.find(p=>p.id===s.id)
  const b=document.createElement('button')
  b.className='favorite';b.dataset.stay=identity(s)
  b.innerHTML='<img alt="" loading="lazy"><span class="memoryText"><strong></strong><span></span></span>'
  b.firstChild.src=plateSource(item.cover)
  b.querySelector('strong').textContent=item.name
  const stop=document.createElement('span')
  stop.textContent=' · '+stationName(item,s.season,s.stop)
  b.querySelector('strong').append(stop)
  b.querySelector('.memoryText > span').textContent=[seasonChoices(item.id)[s.season],periods[s.period],
   weatherNames(item,s.season,s.period)[+s.wet],s.stamp.replace('T',' '),s.edition!==edition?'素材已更新，将使用新版':''].filter(Boolean).join(' · ')
  b.append(heart.querySelector('svg').cloneNode(true))
  b.onclick=()=>{box.close();openStay(item,saved,s)}
  return b
 })
 function localStamp(at=Date.now()){
  const date=new Date(at),now=clock(date.getTime())
  const year=date.getUTCFullYear(),utc=date.getUTCMonth()+1
  return (year+(utc-now.month>10?1:now.month-utc>10?-1:0))+'-'+now.date.replace(/\D+/g,'-').replace(/-$/,'')+'T'+now.time
 }
 function manual(){
  clearTimeout(clockTimer);following=false;stamp=''
 }
 function atTime(value){
  const month=Number(value.slice(5,7)),hour=Number(value.slice(11,13))
  const labels=seasonChoices(stay.id)
  const quarter=stay.id==='banna'?(month>=5&&month<=10?'summer':'winter'):
   ['winter','spring','summer','autumn'][Math.floor(month%12/3)]
  const nextSeason=Object.hasOwn(labels,quarter)?quarter:regionalStays[stay.id]?.initial||season
  // Convert a destination wall time to a solar position, including polar days.
  const wall=Date.parse(value+'Z')
  let at=wall
  for(let i=0;i<2;i++)at+=wall-Date.parse(localStamp(at)+'Z')
  const sun=clock(at)
  const nextPeriod=sun.night?'night':sun.elevation>Math.sin(10*rad)?'day':hour<12?'dawn':'dusk'
  stamp=value
  if(season!==nextSeason||period!==nextPeriod){
   season=nextSeason;period=nextPeriod
   condition();paint(performance.now())
  }else reflectStay()
 }
 function followClock(){
  clearTimeout(clockTimer)
  if(!stay||!following||document.hidden)return
  atTime(localStamp())
  clockTimer=setTimeout(followClock,60020-Date.now()%60000)
 }
 function timePanel(){
  if(trip||box.open)return
  showControl(null)
  dialog('住所时间',`<section id="nowPanel">
   <div id="nowHour"></div><div id="nowZone"></div>
   <button id="nowSync">跟随当地现在</button>
   <label for="stayDate">自定义当地日期和时间</label>
   <input type="datetime-local" id="stayDate" required min="1900-01-01T00:00" max="2100-12-31T23:59">
   <div>按当地日期和钟点选用已有季节与四个时段。天气为模拟，可单独调整。</div>
   <button id="stayApply">应用自定义时间</button>
   <button id="nowRestore">回到进入时的景色</button></section>`)
  $('nowHour').textContent=clock().time
  $('nowZone').textContent=clock().zone+' · 当地现在'
  $('stayDate').value=stamp||localStamp()
  $('nowSync').onclick=()=>{box.close();following=true;followClock()}
  $('stayApply').onclick=()=>{
   if(!$('stayDate').reportValidity())return
   const value=$('stayDate').value
   box.close();manual();atTime(value)
  }
  $('nowRestore').onclick=()=>{
   box.close();manual()
   ;({season,period,wet:weatherOn,stamp}=arrival)
   time=position=goal=arrival.stop;speed=0
   condition();mix();paint(performance.now())
  }
 }
 function label(){
  reflectStay()
  current.textContent=stopName(goal)
  for(const [button,delta,title] of [[prev,-1,'上一站'],[next,1,'下一站']]){
   const target=stopName(goal+delta)
   button.disabled=!target
   button.dataset.hint=target?title+' · '+target:title
   button.setAttribute('aria-label',button.dataset.hint)
  }
 }
 function step(delta,click){
  // Only explicit keyboard activation should hand focus to the opposite button.
  if(click?.detail||(!click&&(stops.contains(document.activeElement)||box.hasAttribute('data-pointer')||openControl))){
   stops.focus({preventScroll:true})
  }
  const i=goal+delta
  if(trip||i<0||i>=stay.stops.length||Math.abs(delta)!==1)return
  goal=i;lastFrame=performance.now()
  const focused=document.activeElement
  showControl(null);label();paint(lastFrame)
  if(focused===prev&&prev.disabled)next.focus({preventScroll:true})
  if(focused===next&&next.disabled)prev.focus({preventScroll:true})
 }
 function render(){
  if(!player.classList.contains('residence')){
   player.classList.remove('village')
   player.classList.add('residence','has-room')
   heart.hidden=clockButton.hidden=false
   clock=destinationClock(stay.destination[4],stay.destination[5])
   clockButton.onclick=timePanel
   invite.hidden=false
   companions.hidden=grip.hidden=true
   windowAvailable=false;showControl(null)
   look.hidden=true;look.after(stops)
   place.textContent=stay.name
   delete place.dataset.distance
   credit.title='AI 构景 · 想象取景'
   for(const b of [light,sky])b.removeAttribute('aria-description')
   season=regionalStays[stay.id]?.initial||scenesBySeason[stay.id]?.initial||'summer';period=original();weatherOn=false
   if(seasonalPlates[stay.id]){
    daylight=art
    for(const layer of art)Object.assign(layer,{season,period})
    displayed={season,period,key:season+'-'+period,layers:art}
    if(stay.variant?.weather)displayed.initial=true
    busy(false)
   }
   if(restoring){
    arrival=restoring
    ;({season,period,wet:weatherOn,stamp}=restoring)
    time=position=goal=restoring.stop
    restoring=null
   }
   arrival??=snapshotStay()
   condition()
   showPlate(null);canvas.hidden=false;fx.hidden=true
   if(fx.width>1||fx.height>1)fx.width=fx.height=1
   resize()
  }
  sound()
 }
 function close(){
  manual();arrival=restoring=null
  foregrounds.clear();foregroundBytes=0
  pending=daylight=displayed=transition=null
  cancel();climate.clear();atmosphere.clear();stops.remove();stay=art=player.residence=null
  player.classList.remove('residence','has-room','snowfield')
  canvas.style.filter=''
  light.removeAttribute('aria-busy')
  seasonButton.hidden=true;seasonButton.disabled=false;seasonButton.onclick=null;seasonButton.removeAttribute('aria-busy')
  sky.hidden=false
  light.disabled=sky.disabled=false
  fx.hidden=false
 }
 async function openStay(next,button,snapshot){
  if(state||trip)return
  resetSwipe()
  const token=++serial
  button.setAttribute('aria-busy','true')
  try{
   const plates=await Promise.all(next.paths.map(async path=>{
    const img=typeof sceneImage==='function'?sceneImage():new Image();img.src=plateSource(path);await img.decode();return {img}
   }))
   if(token!==serial||state||trip||box.open)return
   if(next.id==='wuyuan')plates[2].img=sealForeground(plates[2].img,true)
   restoring=snapshot
   stay=next;art=plates;time=goal=position=speed=0;lastFrame=performance.now()
   player.residence={key:next.id==='solo'?pointKey(provenceScene):next.id,render,sound,paint,resize,close,step,changeCondition,reflectStay,toggleStay,get climateLevel(){return climate.level||atmosphere.level},get position(){return position}}
   enter(next.destination,button)
  }catch{
   if(token===serial&&!state)dialog(next.name,'<p>照片未能载入，请关闭后重试。</p>')
  }finally{button.removeAttribute('aria-busy')}
 }
 document.addEventListener('visibilitychange',()=>{
  if(!stay)return
  if(document.hidden)cancel()
  else{followClock();lastFrame=performance.now();paint(lastFrame)}
 })
 for(const item of places){
  const b=document.createElement('button')
  b.className='row';b.id=item.id+'Stay'
  b.innerHTML='<img loading="lazy" alt=""><span>'+item.name+'<em>'+item.note+'</em></span>'+previewMark
  b.querySelector('img').src=plateSource(item.cover)
  item.destination??=item.id==='solo'?provenceScene:[4,0,0,0,25.8,100.25,'lake']
  b.stayName=item.name
  b.previewStay=()=>{
   startStaySound(item)
   // Match the featured preview. enter() returns the same mix to unity.
   if(bus&&item.sound)bus.gain.setTargetAtTime(1.85,audio.currentTime,.09)
  }
  b.openStay=()=>openStay(item,b)
  bindDestination(b,()=>item.destination,true,b.openStay)
  $('dreams').append(b)
  const pin=document.createElement('button')
  pin.className='pin stayPin'
  pin.hidden=true
  pin.innerHTML='<span></span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 10 12 3l9 7v10H3Z"/><path d="M10 20v-7h4v7"/></svg><i aria-hidden="true"></i>'
  pin.stayName=item.name
  pin.previewStay=b.previewStay
  item.card=b
  // Visual correspondence also works with muted or suspended audio.
  function highlight(){
   if(item.marker?.group.includes(item)){
    item.marker.dataset.highlight=item.name
    item.marker.firstChild.dataset.name=item.name
   }
  }
  function clearHighlight(){
   if(item.marker?.dataset.highlight===item.name)delete item.marker.dataset.highlight
  }
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')highlight()})
  b.addEventListener('pointerleave',clearHighlight)
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))highlight()})
  b.addEventListener('blur',clearHighlight)
  bindDestination(pin,()=>item.destination,true,()=>{
   stopSpin()
   if(pin.group.length===1)openStay(item,pin)
   else showStays(pin,pin.group)
  })
  earth.append(pin)
  stayPins.push({el:pin,item})
 }
 // Only playable stays above get audio, destinations and globe pins.
 const planned=[
  ['santorini','圣托里尼','悬崖洞穴屋','欧洲','#478cb3'],
  ['marrakech','马拉喀什','庭院宅邸','非洲','#b87453'],
  ['manhattan','纽约曼哈顿','高层公寓','北美洲','#53649a'],
  ['wanaka','瓦纳卡湖','湖畔住宅','大洋洲','#508886'],
  ['mara','马赛马拉','草原帐篷','非洲','#aa8348'],
  ['bigsur','大苏尔','悬崖别墅','北美洲','#397e91'],
  ['atacama','阿塔卡马','沙漠星空屋','南美洲','#786097'],
  ['rio','里约热内卢','山海公寓','南美洲','#388d85'],
  ['rockies','加拿大落基山','森林木屋','北美洲','#64859a'],
  ['namib','纳米比亚','红沙丘旅舍','非洲','#b65e40']
 ].map(([id,name,note,region,color])=>({id,name,note,region,color}))
 const catalog=places.concat(planned)
 function placeholder(item,grid){
  const card=document.createElement('button')
  card.disabled=true
  card.style.setProperty('--horizon',item.color)
  if(grid){
   card.dataset.stay=item.id
   card.innerHTML='<strong>'+item.name+' · '+item.note+'</strong><span>筹备中</span>'
  }else{
   card.id=item.id+'Stay'
   card.className='row'
   card.innerHTML='<span>'+item.name+'<em>'+item.note+'</em></span><small>筹备中</small>'
  }
  return card
 }
 for(const item of planned){
  item.card=placeholder(item,false)
  $('dreams').append(item.card)
 }
 const regions={
  '全部':catalog.map(item=>item.id),
  '中国':['westlake','erhai','lijiang','hemu','yangshuo','banna','wuzhen','wuyuan','gulangyu','xindu'],
  '亚洲其他':['maldives','kamakura','bali'],
  '欧洲':['solo','lapland','tuscany','alps','como','cotswolds','amalfi']
 }
 for(const item of planned)(regions[item.region]??=[]).push(item.id)
 let region='全部',gridTop=0
 const firstCards=new Map()
 function markRegion(filters){
  for(const button of filters.children){
   const active=button.value===region
   button.setAttribute('aria-pressed',active)
   button.textContent=button.value+(active?'（'+regions[region].length+'）':'')
  }
 }
 function regionButtons(id,choose){
  const filters=document.createElement('div')
  filters.id=id
  filters.setAttribute('role','group')
  filters.setAttribute('aria-label','按地区筛选住所')
  for(const [name,ids] of Object.entries(regions)){
   const option=document.createElement('button')
   option.value=name
   if(id==='stayRegions')option.dataset.region=name
   option.setAttribute('aria-label',name+' '+ids.length+' 处')
   if(id==='homeRegions'&&name==='全部'){
    option.id='dreamAll'
    option.setAttribute('aria-label','全部住所，已开放 '+places.length+' 处，筹备中 '+planned.length+' 处')
    option.setAttribute('aria-haspopup','dialog')
    option.title='查看全部住所'
   }
   option.onclick=()=>{
    if(option.id==='dreamAll'&&region===name)showStays(option)
    else choose(name)
   }
   filters.append(option)
  }
  markRegion(filters)
  filters.onkeydown=e=>{
   if(e.altKey||e.metaKey||e.ctrlKey)return
   const next=e.key==='ArrowLeft'?e.target.previousElementSibling:e.key==='ArrowRight'?e.target.nextElementSibling:null
   if(next){
    e.preventDefault()
    next.focus()
    choose(next.value)
   }
  }
  // Let a swipe scroll overflowing tabs without changing the selected region.
  if(id==='homeRegions')return filters
  let start
  filters.addEventListener('touchstart',e=>{
   start=e.touches.length===1?e.touches[0]:null
  },{passive:true})
  filters.addEventListener('touchcancel',()=>{start=null})
  filters.addEventListener('touchend',e=>{
   if(!start)return
   const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY
   start=null
   if(Math.abs(dx)<32||Math.abs(dx)<Math.abs(dy)*1.5)return
   const current=filters.querySelector('[aria-pressed=true]')
   const next=dx<0?current.nextElementSibling:current.previousElementSibling
   if(next)choose(next.value)
  },{passive:true})
  return filters
 }
 const homeRegions=regionButtons('homeRegions',selectRegion)
 $('destinationTabs').after(homeRegions)
 function selectRegion(name){
  if(name===region)return
  if(audition||hold)endPreview()
  resetSwipe()
  firstCards.set(region,Math.round(rail.scrollLeft/cardStride()))
  region=name
  markRegion(homeRegions)
  const selected=homeRegions.querySelector('[value="'+name+'"]')
  const view=homeRegions.getBoundingClientRect(),tab=selected.getBoundingClientRect()
  homeRegions.scrollLeft+=Math.min(0,tab.left-view.left)+Math.max(0,tab.right-view.right)
  gridTop=0
  for(const item of catalog)item.card.hidden=!regions[name].includes(item.id)
  rail.scrollTo({left:(firstCards.get(name)||0)*cardStride(),behavior:'instant'})
 }
 function showStays(origin,group){
  if(audition||hold)endPreview()
  // WebKit does not focus a clicked button before showModal saves the return target.
  origin.focus({preventScroll:true})
  dialog(group?'附近的梦想住所':'全部住所','<div id="stayGrid"></div>',{stickyHeader:true})
  const grid=$('stayGrid')
  const filters=group?null:regionButtons('stayRegions',name=>{
   selectRegion(name)
   showRegion()
  })
  if(filters)box.querySelector('.dialogHead').append(filters)
  function showRegion(top=0){
   markRegion(filters)
   for(const card of grid.children)card.hidden=!regions[region].includes(card.dataset.stay)
   grid.scrollTop=top
   gridTop=grid.scrollTop
  }
  for(const item of group||catalog){
   if(item.card.disabled){grid.append(placeholder(item,true));continue}
   const button=document.createElement('button')
   button.dataset.stay=item.id
   button.innerHTML='<img alt="" loading="lazy"><strong>'+item.name+'</strong><span>'+
    (item.variant?.alt||(item.id==='erhai'?'湖畔黄昏':'林间飘雪'))+'</span>'
   button.querySelector('img').src=plateSource(item.cover)
   button.onclick=()=>{
    box.close()
    openStay(item,origin)
   }
   grid.append(button)
  }
  if(!group)showRegion(gridTop)
  grid.addEventListener('focusin',event=>{
   if(event.target.matches('button:focus-visible'))event.target.scrollIntoView({block:'nearest'})
  })
  if(!group)grid.onscroll=()=>{if(box.open&&grid.isConnected)gridTop=grid.scrollTop}
 }
 const tabs=[...$('destinationTabs').children]
 function showTab(tab){
  if(tab.getAttribute('aria-selected')==='true')return
  resetSwipe()
  if(audition||hold)endPreview()
  earth.classList.toggle('showStays',tab===$('dreamTitle'))
  for(const button of tabs){
   const active=button===tab
   button.setAttribute('aria-selected',active)
   button.tabIndex=active?0:-1
   $(button.getAttribute('aria-controls')).hidden=!active
  }
 }
 tabs.forEach((tab,i)=>{
  tab.onclick=()=>showTab(tab)
  tab.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return
   const target={ArrowLeft:1-i,ArrowRight:1-i,Home:0,End:1}[e.key]
   if(target===undefined)return
   e.preventDefault()
   showTab(tabs[target])
   tabs[target].focus({preventScroll:true})
  }
 })
 function followLink(){
  if(location.hash==='#dreams')showTab($('dreamTitle'))
  if(location.hash==='#list')showTab($('placesTitle'))
 }
 const rail=$('dreams')
 // Use the actual rail height, including short landscapes and safe-area layouts.
 // Aim for 1.65:1, keeping three cards on phones and room for long names.
 new ResizeObserver(([{contentRect:{width,height}}])=>{
  if(!width||!height)return
  const gap=parseFloat(getComputedStyle(rail).columnGap)
  const columns=Math.max(3,Math.round((width+gap)/(Math.max(126,height*1.65)+gap)))
  rail.style.setProperty('--columns',columns)
 }).observe(rail)
 // Only gestures arm the feedback. Native scrolling still owns card snapping.
 let swipeOwner,touchStart,direction=0,lastInput=0,pulsed=false,edgeMotions=[]
 function cancelPulse(){
  if(edgeMotions.length)foley.damp('card')
  for(const animation of edgeMotions)animation.cancel()
  edgeMotions=[]
  pulsed=false
 }
 function resetSwipe(){
  cancelPulse()
  swipeOwner=touchStart=null
  direction=0
 }
 function pulseAtEdge(row){
  if(row!==swipeOwner||!direction||pulsed||reduce||row.hidden||performance.now()-lastInput>600)return
  if(!atEdge(row,direction))return
  pulsed=true
  const offset=-direction*Math.min(14,row.clientWidth*.028)
  // The featured grid also owns the separate Continue action. Keep it fixed.
  const cards=row===$('list')?row.querySelectorAll('.row:not(#recent)'):[row]
  edgeMotions=Array.from(cards,card=>card.animate([
   {transform:'translateX(0)',easing:'ease-out'},
   {transform:'translateX('+offset+'px)',offset:.28,easing:'cubic-bezier(.22,.65,.35,1)'},
   {transform:'translateX(0)'}
  ],{duration:320}))
  if(edgeMotions.length)foley.rebound('card',-.24*direction)
 }
 function swipe(row,dx){
  if(reduce)return
  if(row!==swipeOwner||direction!==Math.sign(dx)){
   swipeOwner=row
   cancelPulse()
   direction=Math.sign(dx)
  }
  lastInput=performance.now()
  pulseAtEdge(row)
 }
 for(const row of [$('list'),rail,homeRegions]){
  row.addEventListener('scroll',()=>pulseAtEdge(row))
  row.addEventListener('touchstart',e=>{
   resetSwipe()
   if(e.touches.length===1&&!e.target.closest('#recent'))touchStart=e.touches[0]
  },{passive:true})
  row.addEventListener('touchmove',e=>{
   if(!touchStart)return
   const point=e.touches[0],dx=touchStart.clientX-point.clientX,dy=touchStart.clientY-point.clientY
   if(Math.max(Math.abs(dx),Math.abs(dy))<10)return
   if(Math.abs(dy)>=Math.abs(dx))return resetSwipe()
   touchStart=point
   swipe(row,dx)
  },{passive:true})
  row.addEventListener('touchend',()=>{touchStart=null},{passive:true})
  row.addEventListener('touchcancel',resetSwipe)
  row.addEventListener('wheel',e=>{
   if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY)||e.target.closest('#recent'))return
   if(performance.now()-lastInput>160)resetSwipe()
   swipe(row,e.deltaX)
  },{passive:true})
 }
 motion.addEventListener('change',resetSwipe)
 function atEdge(row,direction){
  return direction<0?row.scrollLeft<1:row.scrollLeft>=row.scrollWidth-row.clientWidth-1
 }
 function cardStride(){
  const [first,second]=rail.querySelectorAll(':scope > button:not([hidden])')
  return second?second.offsetLeft-first.offsetLeft:1
 }
 followLink()
 window.addEventListener('hashchange',followLink)
})()

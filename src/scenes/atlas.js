// Descriptive sound design, not a claim about present-day street activity.
// Event recordings stay separate from the looping beds so night and weather
// can soften an event in flight without restarting its source.
Object.assign(tracks,{
 provence:"../assets/audio/world/provence.mp3",
 swell:"../assets/audio/world/swell.mp3",lapping:"../assets/audio/world/lapping.mp3",
 ridge:"../assets/audio/world/ridge.mp3",frost:"../assets/audio/world/frost.mp3",
 dunes:"../assets/audio/world/dunes.mp3",meadow:"../assets/audio/world/meadow.mp3",
 brook:"../assets/audio/world/brook.mp3",farmyard:"../assets/audio/world/farmyard.mp3",
 canopy:"../assets/audio/world/canopy.mp3",gulls:"../assets/audio/world/gulls.mp3",
 steps:"../assets/audio/world/steps.mp3",busride:"../assets/audio/world/busride.mp3",
 launch:"../assets/audio/world/launch.mp3",snowfall:"../assets/audio/world/snowfall.mp3",
 nightowl:"../assets/audio/world/nightowl.mp3",
 tower:"../assets/audio/world/tower.mp3",tram:"../assets/audio/world/tram.mp3",
 pigeons:"../assets/audio/world/pigeons.mp3",market:"../assets/audio/world/market.mp3"
})
const eventMix={
 // relative gain by day and night, then distance filter in Hz
 steps:[.33,.22,4800],cycle:[.4,.18,5200],busride:[.37,.23,3200],
 rail:[.24,.18,4000],launch:[.4,.29,2800],gulls:[.19,.015,4200],
 farmyard:[.23,0,4200],nightowl:[0,.23,3600],frost:[.32,.39,6400],
 tower:[.31,.17,3900],tram:[.32,.23,4300],pigeons:[.26,0,4400]
}
// City motifs are applied only near their own indexed city, never from a
// distant directional label. For other points sample two rings of land cover.
const cityMotifs={
 '大阪':['街巷人声与河水','market','steps','cycle'],
 '东京':['街灯与电车','crossing','rail','steps'],
 '京都':['庭院与远钟','canopy','tower','steps'],
 '札幌':['街车与脚步','crossing','tram','steps'],
 '上海':['江岸与渡船','lapping','launch','steps'],
 '北京':['胡同鸽声与单车','canopy','pigeons','cycle'],
 '广州':['街市与脚步','market','steps','busride'],
 '杭州':['湖岸与单车','lapping','cycle','pigeons'],
 '香港':['渡轮与电车','lapping','tram','launch'],
 '深圳':['林荫道与巴士','canopy','busride','cycle'],
 '成都':['露台与庭院','terrace','pigeons','steps'],
 '重庆':['江风与街市','market','launch','busride'],
 '苏州':['水巷与脚步','lapping','steps','cycle'],
 '台北':['街市与巴士','market','busride','steps'],
 '拉萨':['高原风与脚步','ridge','steps','pigeons'],
 '纽约':['街头与列车','market','rail','busride'],
 '芝加哥':['高架列车与街道','crossing','rail','steps'],
 '伦敦':['街道与远钟','crossing','tower','busride'],
 '罗马':['广场鸽声与钟','terrace','pigeons','tower'],
 '柏林':['街车与单车','terrace','tram','cycle'],
 '威尼斯':['水巷与远钟','lapping','tower','launch'],
 '阿姆斯特丹':['运河与单车','lapping','cycle','tram'],
 '新加坡':['林荫与巴士','bamboo','busride','steps'],
 '首尔':['街市与列车','market','rail','steps'],
 '旧金山':['街车与海鸟','crossing','tram','gulls'],
 '伊斯坦布尔':['渡船与海鸟','market','launch','gulls'],
 '岘港':['河岸与街巷','lapping','steps','busride']
}
function indexedCity(a,b){
 return pointCities.some(c=>c[1]===a&&c[2]===b)
}
// Chicago's indexed point is west of the Loop. Keep its rail mix and
// skyline together even when the user pins the downtown core directly.
function cityAnchor({city,km}){
 const name=city[0]
 return km<=(name==='芝加哥'?15:5)?name:null
}
function cityDistrict(a,b){
 const counts={}
 for(const radius of [.026,.078])for(let i=0;i<8;i++){
  const angle=i*Math.PI/4
  const lon=b+radius*Math.sin(angle)/Math.max(.1,Math.cos(a*rad))
  const k=matchPoint(a+radius*Math.cos(angle),(lon+540)%360-180)
  counts[k]=(counts[k]||0)+1
 }
 if(counts.sea>=2)return 'port'
 // A lake cell alone is weak evidence for an urban waterfront. Small
 // settlements keep their street or woodland ambience and no tower blocks.
 if(counts.lake&&counts.city>=4)return 'bank'
 if((counts.forest||0)+(counts.grass||0)>=5)return 'green'
 if(counts.desert>=5)return 'dry'
 if(counts.city>=7)return 'core'
 return 'street'
}
// Off the busy quays, leave the urban floor in the distance.
const coastMix={
 quayTown:['沿街水声与脚步','lapping','steps','launch'],
 greenInlet:['山湾与林风','lapping','gulls'],
 tidalCreek:['河口水声与林叶','lapping'],
 scrubBay:['岩湾与坡风','lapping','gulls'],
 portCoast:['港区与船声','lapping','launch','steps'],
 lowCoast:['沙岸与海风','lapping','gulls'],
 warmCoast:['椰岸与浅水','lapping','gulls'],
 pineCoast:['松林与水岸','lapping','gulls'],
 tundraCoast:['岩岸与寒风','lapping'],
 dryRidge:['山湾与风','lapping'],
 dryCoast:['石岸与脚步','lapping','steps']
}
function cityMix(seed,near,district,view){
 if(!near)return ['街道与脚步','crossing','steps','busride']
 const name=cityAnchor(near)
 if(cityMotifs[name])return cityMotifs[name]
 const coast=coastProfile(near)
 if(coast&&coastMix[coast.id])return coastMix[coast.id]
 const pick=options=>options[seed%options.length]
 if(view==='plateau'||view==='ridgecity')return ['山风与街巷脚步','ridge','steps']
 if(view==='bazaar'||view==='market')return ['街市人声与脚步','market','steps']
 if(district==='port'||view==='seafront')return ['港湾与街道','lapping',pick(['launch','gulls']),'steps']
 if(district==='bank')return ['水岸与街道','lapping',pick(['cycle','steps','pigeons']),'busride']
 if(district==='green')return ['林荫与街道','canopy',pick(['steps','cycle','pigeons']),'busride']
 if(district==='dry')return ['街市与脚步','market','steps','busride']
 if(district==='core'){
  const bed=pick(['market','terrace','crossing'])
  return [bed==='market'?'街市与车流':'街道与车流',bed,pick(['busride','steps','cycle']),'pigeons']
 }
 return ['街巷与车流',pick(['terrace','canopy','market']),pick(['cycle','steps','busride']),'steps'].filter((v,i,all)=>all.indexOf(v)===i)
}
function fieldSeed(s){
 // Stable variation on revisit. Only a generic environment crosses an invitation.
 let n=2166136261
 for(const c of [s[6],s[4],s[5]].join('/'))n=Math.imul(n^c.charCodeAt(0),16777619)
 return n>>>0
}
// Only the Andean pair shares this dry-season approximation. Don't infer
// drought from a cool temperature cell or apply it to other mountain towns.
function dryValley(s,id){
 if((id!=='hillRoom'&&id!=='ridgecity')||s[4]==null||s[4]<-22||s[4]>-10||s[5]<-75||s[5]>-65)return false
 const m=vegetationMonth(s)
 return m>=5&&m<=9
}
function fieldPlan(s){
 const [,,,,a,b,kind]=s
 const seed=fieldSeed(s),season=pointSeason(s)
 const cold=!warmSeason(season),winter=season==='winter'
 // Gains are [day,night]. Separate textures run at independent offsets.
 let label,levels,events=[],openAir=kind!=='city',distance,eaves
 const look=a==null?kind:pointLook(s)
 if(isProvence(s)){
  // One running set of loops for the entire house, including distant rooms.
  const levels={provence:[.87,.36],brook:[.24,.21],crickets:[.05,.48],canopy:[0,0],meadow:[0,0]}
  return {label:manorSounds[s[8]||0],levels,beds:Object.keys(levels),seed,events:[],kind,manor:true}
 }
 // A shallow marsh has neither a surf bed nor a summer frog chorus.
 const reviewed=a==null?null:reviewedView(s)
 if(reviewed==='sea'&&kind==='lake'){
  const mix={swell:[.46,.33],ridge:[.26,.3]}
  return {label:'水面风浪',levels:mix,beds:Object.keys(mix),seed,events:[],kind,openAir:true}
 }
 if(reviewed==='prairie'&&altitudeBand(a,b)>=3500){
  return {label:'高山草甸风声',levels:{ridge:[.54,.45]},
   beds:['ridge'],seed,events:[],kind,openAir:true}
 }
 if(reviewed==='tidalCreek'){
  const mix={lapping:[.55,.41],canopy:[.36,.27]}
  return {label:'潮水与林风',levels:mix,beds:Object.keys(mix),seed,events:[],kind,openAir:true}
 }
 if(reviewed==='mossland'||reviewed==='dryScrub'){
  const moss=reviewed==='mossland'
  return {label:moss?'苔原风声':'灌丛风声',levels:{ridge:moss?[.5,.39]:[.42,.33]},
   beds:['ridge'],seed,events:[],kind,openAir:true}
 }
 if(reviewed==='tundraMarsh'||reviewed==='tundraCoast'||reviewed==='shoal'){
  const marsh=reviewed==='tundraMarsh',sea=reviewed==='shoal'
  const mix=sea?{lapping:[.54,.43],swell:[.24,.17],ridge:[.14,.21]}:
   {ridge:[.42,.35],lapping:marsh?[.17,.12]:[.46,.39]}
  return {label:marsh?'湿地浅水与风':sea?'浅浪与海风':'岩岸水声与风',
   levels:mix,beds:Object.keys(mix),seed,events:[],kind,openAir:true}
 }
 if(reviewed==='dryPlain'){
  return {label:'旷野风声',levels:{ridge:[.53,.41]},beds:['ridge'],seed,events:[],kind,openAir:true}
 }
 if(a!=null&&(kind==='farm'||kind==='forest')){
  const vista=landscapeView(s)
  if(vista==='openFields'||vista==='broadleaf'){
   const field=vista==='openFields'
   const mix={canopy:field?[.18,.14]:[.52,.41],ridge:field?[.44,.39]:[.15,.12]}
   if(!cold){
    if(field)mix.meadow=[.35,.22]
    mix.crickets=[.13,.69]
   }
   return {label:(field?'田野':'阔叶林')+(cold?'风声':'风声与夜虫'),levels:mix,
    beds:Object.keys(mix),seed,events:field?[]:['nightowl'],kind,openAir:true}
  }
 }
 const shore=a==null?null:naturalShore(s)
 if(shore){
  const wooded=shore==='greenInlet'||shore==='pineCoast'
  const mix={lapping:[.64,.51],ridge:[.27,.32]}
  if(wooded)mix.canopy=[.31,.17]
  return {label:wooded?'岸边水声与林风':'拍岸水声与风',levels:mix,beds:Object.keys(mix),
   seed,events:[],kind,openAir:true}
 }
 switch(kind){
 case 'city':{
  if(s[7]==='streetRoom'){
   label='树影下的街声与脚步'
   levels={street:[.55,.34],canopy:[.27,.18]}
   events=['steps','cycle']
   break
  }
  if(s[7]==='hillRoom'){
   label='山风与远街'
   levels={street:[.31,.2],ridge:dryValley(s,look)?[.57,.44]:[.46,.34]}
   events=[]
   break
  }
  const near=a===null?null:nearestCity(a,b)
  const coast=near&&coastProfile(near)
  const district=near&&!coast&&!cityMotifs[cityAnchor(near)]?cityDistrict(a,b):null
  const view=near&&streetView(s,near,district)
  const [title,bed,...accents]=cityMix(seed,near,district,view)
  label=title
  const activity=.4+(seed%31)/100
  levels={street:[.68,.5],[bed]:[activity,bed==='market' ? .13:.28]}
  events=accents
  if(['river','seafront','harbor','baywalk','canal','shanghai','osaka'].includes(view))levels.lapping??=[.34,.27]
  if(view==='plateau'||view==='ridgecity')levels.street=[.36,.17]
  if(view==='ridgecity'&&dryValley(s,view))levels.ridge=[.54,.36]
  if(view==='city')levels.street=[.48,.29]
  if(levels.canopy&&winter)levels.canopy=[.12,.06]
  if(view==='osaka')levels.market=[.38,.1]
  if(view==='tokyoView')levels.crossing=[.23,.11]
  if(view==='shanghai')levels.lapping=[.31,.22]
  distance={city:{busride:.55},harbor:{gulls:.46},tokyoView:{rail:.53},shanghai:{launch:.58}}[view]
  openAir=!!coast||['river','canal','seafront'].includes(view)
  if(coastMix[coast?.id]){
   const id=coast.id
   levels.street=id==='portCoast'?[.45,.22]:[.055,.024]
   levels.lapping=id==='lowCoast'?[.71,.58]:[.55,.43]
   levels.ridge=id==='tundraCoast'?[.48,.43]:id==='dryRidge'?[.34,.27]:[.13,.11]
   if(id==='pineCoast'||id==='warmCoast')levels.canopy=[.22,.12]
   if(id==='quayTown')levels.street=[.31,.14]
   if(id==='greenInlet')levels.canopy=[.32,.21]
   if(id==='tidalCreek'){
    levels.street=[.025,.012]
    levels.canopy=[.16,.12]
    levels.lapping=[.69,.52]
   }
   const green=growingCoast(s,coast)
   if(id==='scrubBay')levels.ridge=green?[.19,.14]:[.35,.25]
   if(green&&!cold)levels.crickets=[0,id==='tidalCreek' ? .19 : .12]
  }
  break
 }
 case 'forest':
  label=cold?'林风与夜枭':'林鸟与夜枭'
  levels={canopy:[.48,.49],bamboo:[.42,0],...(cold?{ridge:[.12,.33]}:{crickets:[.05,.7]})}
  if(look==='boreal'){
   delete levels.bamboo
   levels.ridge=[.29,.33]
   levels.canopy=winter?[.28,.23]:[.54,.42]
  }else if(look==='forest'){
   levels.brook=[.26,.18]
   levels.bamboo=[.27,0]
  }
  events=['nightowl']
  break
 case 'farm':
  label=cold?'田间鸡鸣与晚风':'田间鸡鸣与夜虫'
  levels={meadow:[.39,.21],canopy:[.32,.2],crickets:[.05,.75],pond:[.06,.44]}
  if(look==='wheat')delete levels.pond
  else if(a!=null){openAir=false;eaves=.23}
  events=['farmyard']
  break
 case 'lake':
  if(look==='fjordlake'){
   label='湖湾与山风'
   levels={lapping:[.52,.39],ridge:[.37,.41]}
   break
  }
  label=cold?'湖水与岸风':'湖水与蛙声'
  levels={lapping:[.69,.55],canopy:[.25,.16],...(cold?{ridge:[.1,.31]}:{pond:[.05,.46]})}
  break
 case 'sea':
  if(look==='shoal'){
   label='礁盘与浅浪'
   levels={lapping:[.56,.44],swell:[.25,.17],ridge:[.14,.21]}
   break
  }
  label='涌浪与海风'
  levels={swell:[.73,.52],ridge:[.12,.33]}
  break
 case 'ice':
  label=reviewed==='polar'?'冰原风与冰裂':'极地风与冰裂'
  levels={ridge:[.55,.37],snowfall:[.33,.2]}
  events=['frost']
  break
 case 'mountain':
  label='山风与溪流'
  levels={ridge:[.49,.57],brook:[.23,.13]}
  if(look==='alpine'){label='碎石径与山风';levels={ridge:[.61,.53]}}
  break
 case 'grass':
  label=cold?'草浪与风':'草浪与夜虫'
  levels={meadow:[.59,.35],ridge:[.19,.36],...(cold?{}:{crickets:[.06,.76]})}
  break
 case 'desert':
  if(look==='canyon'){
   label='峡谷与岩间风'
   levels={ridge:[.52,.41],dunes:[.15,.08]}
   break
  }
  if(look==='sandveld'){
   label='灌丛与沙地风'
   levels={ridge:[.53,.45],dunes:[.27,.15]}
   break
  }
  label='沙粒与岩间风'
  levels={dunes:[.71,.38],ridge:[.15,.48]}
  break
 default:return null
 }
 // Avoid loading a chorus and merely turning it down. Meadow also contains
 // summer field detail, so use plain wind on harvested ground.
 if(cold){
  delete levels.crickets
  delete levels.pond
  if(levels.meadow){
   delete levels.meadow
   if(kind==='farm')levels.canopy=[.45,.4]
   else levels.ridge=look==='prairie'?[.46,.38]:[.49,.46]
  }
  if(winter&&kind==='forest')delete levels.bamboo
 }
 return {label,seed,levels,beds:Object.keys(levels),events,kind,openAir,distance,eaves}
}

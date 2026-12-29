// Slot 4 is a runtime route, never a legacy ticket or a data[] index.
const pointSites=[
 ['city','城市',35.68,139.69,'东京','远处车流'],
 ['forest','林地',30.62,119.68,'安吉','林间风声'],
 ['farm','农田',28.1,112.8,'湘江平原','田野风声'],
 ['sea','远洋',0,-140,'太平洋','缓慢涌浪'],
 ['ice','冰雪',75,-42,'格陵兰','冰原风声'],
 ['mountain','高山',null,null,'','山谷风声'],
 ['grass','草地',null,null,'','草浪与风声'],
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
function nearestCity(north,east,exclude){
 const lat=north*rad,cos=Math.cos(lat),sin=Math.sin(lat)
 let best=-Infinity,city
 for(const entry of pointCities){
  if(entry[0]===exclude)continue
  const a=entry[1]*rad
  const dot=sin*Math.sin(a)+cos*Math.cos(a)*Math.cos((east-entry[2])*rad)
  if(dot>best){best=dot;city=entry}
 }
 return {city,km:Math.round(6371*Math.acos(Math.min(1,best)))}
}
// A marine label can overlap an island or a strip of mainland. Require
// several water cells in the surrounding 5×5 grid before showing a shore.
function nearbyWater(a,b,water){
 let count=0
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){
  if(!x&&!y)continue
  if(matchPoint(a+y/24,(b+x/24+540)%360-180)===water&&++count>=4)return true
 }
 return false
}
function marineLabel(name){
 return /(?:海峡|海湾|海|洋|水道|湾)$/.test(name)&&!name.endsWith('沙海')
}
function desertLabel(name){
 return /(?:沙漠|沙海|盐漠|戈壁)$/.test(name)
}
// Distinguish polygon labels from city names and directional references.
function pointReference(s){
 if(isProvence(s))return [vistas.provence.name,'']
 const patch=reviewedPatch(s[4],s[5])
 if(patch?.[4]&&(s[6]===patch[0]||s[6]===patch[1]))return [patch[4],'','region']
 const site=pointSite(s)
 const region=site[2]===s[4]&&site[3]===s[5]?site[4]:''
 if(region)return [region,'']
 const {city,km}=nearestCity(s[4],s[5])
 const lat=s[4]*rad,cos=Math.cos(lat),sin=Math.sin(lat)
 if(km>350){
  if(Math.abs(s[4])===90)return [lat>0?'北极地区':'南极地区','']
  const label=geographicLabel(s[4],s[5])
  if(label){
   const kind=s[6]
   if(kind==='sea'&&/(?:岛|岛屿|环礁|環礁)$/.test(label))return [label+'附近海域','','region']
   if(kind==='lake'&&desertLabel(label))return [label+'一带湖泽','','region']
   if(marineLabel(label)&&kind!=='sea'&&kind!=='unknown'){
    if(kind==='ice')return [label+'附近冰雪区','','region']
    if(nearbyWater(s[4],s[5],'sea'))return [label+'沿岸','','shore']
    // A marine polygon alone cannot establish a shoreline. Fall through
    // to the nearest city and distance when the surrounding grid is land.
   }else return [label,'','region']
  }
 }
 const [name,a,b]=city
 const d=(s[5]-b)*rad
 const bearing=Math.atan2(Math.sin(d)*cos,Math.cos(a*rad)*sin-Math.sin(a*rad)*cos*Math.cos(d))
 const direction=['北','东北','东','东南','南','西南','西','西北'][(Math.round(bearing/(45*rad))+8)%8]
 return [name+(km<5?'':km<30?'附近':direction),km<5?'':'约 '+km+' 公里']
}
const pointName=s=>unlocated(s)?soundscapeCards[s[6]][0]:pointReference(s)[0]
const pointCoords=s=>+Math.abs(s[4]).toFixed(6)+'°'+(s[4]<0?'S':'N')+'  '+(+Math.abs(s[5]).toFixed(6))+'°'+(s[5]<0?'W':'E')
const sceneName=s=>isProvence(s)?'南法庄园 · '+manorNames[s[8]||0]:s[0]===4?pointName(s):s[0]?data[s[0]][0]:'东京'
// A named reference may be hundreds of kilometres away. Match the actual
// point, never the label. Unlocated invitations keep the generic environment.
const localSounds=[
 ['nagoya','city','道口铃与电车',pointCities.find(c=>c[0]==='名古屋').slice(1)],
 ['paris','city','露台杯碟与单车',pointCities.find(c=>c[0]==='巴黎').slice(1)],
 ['anji','forest','竹林鸟鸣与夜蛙',pointSites.find(c=>c[0]==='forest').slice(2,4)]
]
function localSound(s){
 if(unlocated(s))return -1
 return localSounds.findIndex(([,kind,,[a,b]])=>s[6]===kind&&
  Math.hypot(s[4]-a,(s[5]-b)*Math.cos(a*rad))*111.2<=6)
}
function pointKey(s){
 const sound=localSounds[localSound(s)]
 const base='4-'+s[6]+(s[7]?'-'+s[7]:'')
 if(sound)return base+'-'+sound[0]
 const site=pointSite(s)
 if(unlocated(s)||(site?.[2]===s[4]&&site?.[3]===s[5]))return base
 return base+'-'+fieldSeed(s)

}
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
// A row is specific to the currently bundled cover and urban layers. Keep
// coordinates out of this cache: two points in one cell are still two places.
const coverCache=new Map()
function decodeCoverRow(encoded,layer){
 const bytes=atob(encoded)
 // The editable source page uses the original, unpacked layer data.
 if(typeof coverTrees==='undefined'||!bytes)return bytes
 const root=coverTrees[layer]
 let node=root,result=''
 for(let i=0;i<bytes.length;i++){
  const value=bytes.charCodeAt(i)
  for(let bit=7;bit>=0;bit--){
   node=node[(value>>bit)&1]
   if(node===256)return result
   if(typeof node==='number'){
    result+=String.fromCharCode(node)
    node=root
   }
  }
 }
 throw Error('Incomplete cover row')
}
function coverRow(y){
 const source=coverRows[y],mask=urbanRows[y]
 if(!source)return null
 let row=coverCache.get(y)
 if(!row||row.source!==source||row.mask!==mask){
  try{
   row={source,mask,bytes:decodeCoverRow(source,0),urban:mask?decodeCoverRow(mask,1):''}
  }catch{return null}
 }
 coverCache.delete(y)
 coverCache.set(y,row)
 if(coverCache.size>16)coverCache.delete(coverCache.keys().next().value)
 return row
}
function matchPoint(lat,lon){
 // Decode just one latitude row. Treat ±180 as the same meridian.
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return 'unknown'
 const sx=Math.floor((lon+180)*120)%43200,sy=Math.min(21599,Math.floor((lat+90)*120))
 const row=coverRow(Math.floor(sy/5))
 if(!row)return 'unknown'
 let x=Math.floor(sx/5)
 // A small settlement can disappear in a 5×5 majority vote.
 if(row.urban){
  const urban=row.urban,bit=sy%5*5+sx%5
  for(let i=0;i<urban.length;i+=6){
   const col=urban.charCodeAt(i)+256*urban.charCodeAt(i+1)
   if(col>x)break
   if(col===x&&(urban.charCodeAt(i+2+(bit>>3))&(1<<(bit%8))))return 'city'
  }
 }
 return coverKinds[runAt(row.bytes,x)]||'unknown'
}
function runAt(bytes,x){
 for(let i=0;i<bytes.length;i++){
  const run=bytes.charCodeAt(i)
  x-=run<240?1+(run>>4):bytes.charCodeAt(++i)+256*bytes.charCodeAt(++i)
  if(x<0)return run&15
 }
 return 0
}
// WPS topo_5m, south to north. Only unpack the last requested latitude.
let altitudeRow
function altitudeBand(lat,lon){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return 0
 const y=Math.min(2159,Math.floor((lat+90)*12)),x=Math.floor((lon+180)*12)%4320
 if(altitudeRow?.y!==y)altitudeRow={y,bytes:atob(altitudeRows[y])}
 return runAt(altitudeRow.bytes,x)*500
}
// Half-degree temperature normals and quarter-degree FPAR, south to north.
// Cache the row, never the current month. A missing cell has a two-byte run.
let climateRow
function climateSignal(lat,lon,month){
 const y=Math.min(719,Math.floor((lat+90)*4))
 let x=Math.floor((lon+180)*4)%1440
 if(climateRow?.y!==y)climateRow={y,bytes:atob(climateRows[y])}
 const {bytes}=climateRow
 for(let i=0;i<bytes.length;){
  const run=bytes.charCodeAt(i++)
  x-=run||bytes.charCodeAt(i++)
  if(x<0){
   if(!run)return null
   const index=month-1
   return (bytes.charCodeAt(i+(index>>2))>>((index%4)*2))&3
  }
  if(run)i+=3
 }
 return null
}
function seasonAt(lat,lon,month){
 if(month==null){
  const fixed=localSession?.seasonFor?.(lat,lon)
  if(fixed)return fixed
  month=climateMonth(lat,lon)
 }
 const signal=climateSignal(lat,lon,month)
 if(signal===2)return 'winter'
 // High ridges may be colder than the surrounding temperature cell.
 if(signal===1||altitudeBand(lat,lon)>=3000)return 'cool'
 if(signal===3)return 'summer'
 // Missing or mild: keep the native canopy and leave summer sounds off.
 const local=(month-1+(lat<0?6:0))%12
 if(local===11||local<2)return 'cool'
 return local<6?'spring':'autumn'
}
function encodePoint(s){
 return {schemaVersion:1,id:'geo:'+s[4]+','+s[5],lat:s[4],lon:s[5],environment:s[6],
  source:'local-v1',resource:s[6]+'-v1',mode:'fixed',night:s[1],weather:s[2],...(isProvence(s)?{manor:manorVisit(s)}:{}),...(s[7]?{room:s[7],opening:s[3]}:{})}
}
function savedPoint(p){
 if(p?.schemaVersion!==1||p.mode!=='fixed'||p.source!=='local-v1'||
    !Number.isFinite(p.lat)||Math.abs(p.lat)>90||!Number.isFinite(p.lon)||Math.abs(p.lon)>180||
    p.id!=='geo:'+p.lat+','+p.lon||![0,1].includes(p.night)||![0,1,2].includes(p.weather)||
    !pointSites.some(a=>a[0]===p.environment)||p.resource!==p.environment+'-v1')return null
 // Only upgrade the old placeholder. Preserve every explicitly saved soundscape.
 const kind=p.environment==='unknown'?matchedEnvironment(p.lat,p.lon):p.environment
 const scene=[4,p.night,p.weather,0,p.lat,p.lon,kind]
 if(isProvence(scene))return restoreManor(scene,p.manor)
 if(p.room&&p.room===roomFor(scene)&&(!roomViews[p.room].outside||p.opening===0)&&Number.isInteger(p.opening)&&p.opening>=0&&p.opening<=100){
  scene[7]=p.room;scene[3]=p.opening
 }
 return scene
}
function decodePoint(p){
 const scene=savedPoint(p)
 return scene&&compatibleScene(scene)
}
// Weather eligibility changes with the month. It must never identify a record.
function readFavorites(){
 const featured=read('fav',[]),points=read('points',[])
 const scenes=Array.isArray(featured)?featured.filter(valid):[]
 if(Array.isArray(points))scenes.push(...points.map(savedPoint).filter(s=>s&&!isProvence(s)))
 return [...new Map(scenes.map(s=>[String(s),s])).values()]
}
function writeFavorite(scene,add){
 // Only change this snapshot. Keep other tabs' edits and unknown schema versions.
 const point=scene[0]===4,key=point?'points':'fav'
 const raw=read(key,null)
 if(!Array.isArray(raw)){
  try{if(localStorage.getItem('else'+key)!==null)return false}catch{return false}
 }
 const records=(raw||[]).filter(item=>{
  const s=point?savedPoint(item):valid(item)?item:null
  return !s||String(s)!==String(scene)
 })
 if(add)records.push(point?encodePoint(scene):scene)
 return save(key,records)
}
// All 19 bare highland cells here are predominantly ice in WorldCover 2021.
function glacialHighland(a,b){
 return a>=-55&&a<-53&&b>=-39&&b<-35&&altitudeBand(a,b)>=1000
}
// WorldCover 2020/21, tests/check-landcover-reference.py --detail.
// A 30″ patch has 25 six-arcsecond cells, SW first, west to east.
// Require both the reviewed input kind and the mask for new selections.
const reviewedPatches={
 // Mixed terrain survey: land.
 '15945,28685':['grass','farm','openFields','1111111111110011111111111'],
 '18921,10875':['grass','grass','mossland','1111111111111111111111111'],
 '18892,42884':['grass','grass','mossland','0000010010111111111111111'],
 '9752,36707':['farm','forest','broadleaf','0011100111111101111000111'],
 '13194,9088':['forest','grass','grass','0000000000000000000000001'],
 '17737,6194':['forest','grass','prairie','0111101111111111111111111'],
 '16168,29176':['grass','grass','dryScrub','0110111111111111101101111'],
 '10952,26896':['grass','grass','dryScrub','0111111111001110001100000'],
 '17201,21374':['farm','grass','prairie','1111111111111111111111111'],
 '16354,29978':['grass','desert','dryScrub','1111111111111111111111111'],
 '17948,25184':['forest','farm','openFields','1000000000000001000000000'],
 '18571,40761':['grass','grass','mossland','1111110111100111111111111'],
 '15943,24917':['farm','forest','boreal','1111111111111111111111111'],
 '19760,8133':['grass','grass','mossland','0111101111111111110011111'],
 '7348,35934':['grass','grass','dryScrub','0111110111111110111101111'],
 '17555,29933':['farm','grass','prairie','1111011100111101111111111'],
 '9430,23677':['forest','grass','grass','1110010100101011000010000'],
 '11786,27488':['desert','grass','dryScrub','1000010000111001111111101'],
 '15024,33319':['mountain','grass','prairie','1111111111111111111111111'],
 '16722,8743':['farm','grass','prairie','1111111111111111111100000'],
 '14978,32945':['mountain','grass','prairie','1111111111111111111111111'],
 '14526,33012':['mountain','grass','prairie','1111100001000110001000000'],
 '15123,28611':['desert','farm','openFields','0111011111111111111111111'],
 '8937,13293':['mountain','grass','prairie','1111111111111111111111111'],
 '13950,8571':['desert','grass','dryScrub','1111111111000011000000000'],
 '16775,9469':['farm','grass','prairie','0011111111111111111100111'],
 '8815,15684':['farm','forest','broadleaf','0000000000001000010000000'],
 '17176,30450':['farm','grass','prairie','0000011100110010111000000'],
 '15247,35773':['farm','city','city','0001100010000100001111111'],
 '14027,34905':['farm','forest','broadleaf','0000100000000010000000000'],
 '9171,12769':['mountain','grass','prairie','1111111111111111111111111'],
 '16006,7330':['lake','grass','prairie','1111111111111111111111111'],
 '14682,31452':['mountain','grass','prairie','0010001000110001100000000'],
 '15282,33565':['mountain','grass','prairie','1111111111111111111111111'],
 '18905,25344':['lake','forest','boreal','1111111111111111111111111'],
 '18245,26195':['lake','forest','boreal','1111111111111111111111111'],
 '14580,33173':['mountain','grass','prairie','1111111111111111111111111'],
 '14303,32430':['mountain','grass','prairie','1111111111111111111111111'],
 // Mixed terrain survey: water.
 '10166,36249':['forest','sea','shoal','1111111111111111111111111','班达海'],
 '7470,14773':['forest','lake','tundraMarsh','1111111111111111111111111'],
 '4875,12656':['forest','lake','fjordlake','1111111111111111111111111'],
 '18576,36536':['grass','lake','lake','1111111111111111111111111'],
 '16232,28789':['lake','desert','dryPlain','1111111111111111111111111'],
 '18781,27003':['grass','lake','tundraMarsh','1111111111011010000000000'],
 '16279,27764':['lake','lake','sea','1111111111111111111111111','里海'],
 '15949,27681':['lake','lake','sea','1111111111111111111111111','里海'],
 '15292,30617':['mountain','ice','polar','1111101111111111111111110'],
 '16397,25945':['lake','sea','sea','1111111111111111111111111','亚速海'],
 '16244,27331':['lake','lake','tundraMarsh','0000011000100001100011000','里海'],
 '12666,11504':['lake','forest','tidalCreek','0111111000000000000000000'],
 '16215,25457':['lake','sea','sea','1111111111111111111111111','黑海'],
 '17401,24090':['lake','lake','sea','1111111111111111111111111'],
 '15946,26102':['lake','sea','sea','1111111111111111111111111','黑海'],
 '15917,25366':['lake','sea','sea','1111111111111111111111111','黑海'],
 '15801,26534':['lake','sea','sea','1111111111111111111111111','黑海'],
 '15429,27906':['lake','lake','sea','1111111111111111111111111','里海'],
 '15914,25734':['lake','sea','sea','1111111111111111111111111','黑海'],
 '17948,4994':['lake','ice','polar','1111111111111111111111111'],
 '13417,32276':['lake','forest','tidalCreek','1110011110111101111011111'],
 // Second survey, see tests/fixtures/vegetation.json.
 '11531,26773':['grass','grass','dryScrub','1111011111111111111111111'],
 '19143,33272':['forest','grass','mossland','1100011010111111111111111'],
 '12000,27045':['grass','grass','dryScrub','0001111111111111111111111'],
 '11694,12914':['forest','grass','prairie','0000000010000110000000000'],
 '7508,24111':['grass','desert','sandveld','0011101110001110011001000'],
 '16416,24841':['farm','forest','boreal','0000010000110001111100001'],
 '8968,16310':['grass','forest','broadleaf','0000000000000000001101110'],
 '11939,30873':['forest','grass','grass','1111111111111111111111111'],
 '16993,6312':['forest','grass','mossland','0000010000111001110000110'],
 '15635,28639':['grass','desert','desert','1111111111111111111111111'],
 '8317,36669':['grass','desert','dryScrub','1111111111111111111111111'],
 '17147,31927':['farm','grass','prairie','0011111111111111111111111'],
 '14439,9254':['grass','desert','dryScrub','0010000100111000011000000'],
 '8546,27155':['forest','grass','grass','1111111111111111111111111'],
 '18532,23588':['forest','grass','prairie','1110110011111111111100111'],
 '15607,11517':['farm','grass','grass','0100010010100100000000000'],
 '16652,8001':['grass','forest','boreal','0000010000111001111111111'],
 '8863,25589':['grass','grass','dryScrub','1110011100001101111110111'],
 '17366,27817':['farm','grass','prairie','1111111111111111111100000'],
 '7586,37997':['grass','desert','dryScrub','1111111111111111111111111'],
 '16883,22219':['farm','forest','boreal','0000000101000100000000000'],
 '17559,35912':['forest','grass','mossland','1111011111001111001110011'],
 '18481,2896':['forest','grass','prairie','0011000001001110000000000'],
 '9587,23585':['forest','grass','grass','1111101111111111111111111'],
 '18616,13381':['grass','grass','mossland','1111111111111111111111111'],
 '7339,13490':['grass','grass','dryScrub','1111111111111111111111111'],
 '16861,38156':['grass','forest','boreal','0000000111111011001110011'],
 '19052,7288':['grass','grass','mossland','1111111111000000000000000'],
 '17322,8795':['forest','lake','lake','1111111111111111111111111'],
 '16142,10555':['farm','forest','boreal','1111111111111111111111111'],
 '18367,8414':['forest','grass','mossland','0000000000000000111000111'],
 '18241,38548':['grass','mountain','alpine','1111111111111111111111111'],
 '19218,10234':['grass','grass','mossland','1001111101101111001111111'],
 '16369,22699':['forest','grass','mossland','0110011000001101111111111'],
 '17325,24578':['farm','grass','prairie','0000000000010000000000100'],
 '8091,25051':['grass','grass','dryScrub','1111111111011111111111111'],
 '8317,39442':['forest','forest','tidalCreek','1111100111100000000100001'],
 '16838,26496':['farm','grass','prairie','0000000000000110000000000'],
 '17117,12279':['forest','grass','mossland','1000000110000110000000000'],
 '15388,28726':['grass','desert','desert','1111111111111111111111111'],
 '19066,11464':['grass','grass','mossland','1100011111111111111111111'],
 '6334,12977':['forest','farm','openFields','1001000000101110000011000'],
 '14898,29775':['grass','mountain','alpine','0111111111111111111111011'],
 '14774,22070':['grass','desert','desert','1111111111111111111111111'],
 '14087,28385':['grass','desert','dryPlain','1111111111111111111111111'],
 '15532,11464':['farm','grass','grass','0000011100001110111100100'],
 '8572,16066':['farm','grass','grass','1101111000110000100001001'],
 '16089,22384':['farm','forest','boreal','1100111110111101111111111'],
 '16871,31171':['farm','grass','prairie','1111111111111111010110001'],
 '15251,21119':['farm','grass','grass','1111111111111001110111111'],
 '14017,30569':['farm','grass','dryScrub','0011110000000100000000010'],
 '11760,11906':['farm','grass','grass','0000000000111001111011111'],
 '13473,35077':['farm','forest','forest','1111011111111111111111111'],
 '12155,36300':['farm','forest','broadleaf','1111111101010010111111111'],
 '16745,37916':['farm','lake','tundraMarsh','1111111111111111111111111'],
 '16107,22011':['farm','grass','prairie','1111111111111111111111111'],
 // Initial survey.
 '18483,28518':['grass','lake','lake','1100011111111111111100111'],
 '13693,27997':['desert','sea','shoal','1111111111111101100011110'],
 '19496,38838':['grass','lake','tundraMarsh','0011110001111111111111100'],
 '15937,31244':['farm','grass','prairie','1111111111111011111111111'],
 '13793,30876':['farm','grass','grass','1111111111111111111101111'],
 '18192,36442':['grass','forest','boreal','1111111111111111111111111'],
 '18693,3157':['forest','grass','prairie','1111111111111111111111111'],
 '15588,26926':['grass','desert','dryPlain','1111111111011110111100000'],
 '18111,33539':['grass','forest','boreal','0111110111111111000011101'],
 '15812,28780':['grass','desert','dryPlain','0011110111000101101111110'],
 '13193,9442':['lake','farm','wheat','0000000000000000001000000'],
 '16999,30318':['farm','grass','prairie','1111111111111111111111111'],
 '13791,31615':['farm','grass','grass','0000000000000000000000111'],
 '17422,13062':['lake','lake','lake','0000000000000000000010000'],
 '18714,42900':['lake','lake','tundraCoast','0110010000110001001000011']
}
function reviewedPatch(a,b){
 if(a==null||b==null)return
 const x=Math.floor((b+180)*600),y=Math.floor((a+90)*600)
 const patch=reviewedPatches[Math.floor(y/5)+','+Math.floor(x/5)]
 if(patch?.[3][y%5*5+x%5]==='1')return patch
}
function reviewedView([,,,,a,b,kind]){
 const patch=reviewedPatch(a,b)
 if(patch&&kind===patch[1])return patch[2]
}
const reviewedLabels={
 sea:'开阔水域',polar:'冰雪覆盖区',fjordlake:'湖湾',lake:'林岸水域',shoal:'近海',tundraMarsh:'湿地',dryPlain:'干旱平原',tundraCoast:'寒带水岸',
 mossland:'苔原',dryScrub:'干旱灌丛',tidalCreek:'红树林',sandveld:'沙地灌丛',alpine:'高地岩坡'
}
// The cover grid groups different vegetation types together. Refine the
// scene for a new selection, never rewrite the raw grid or a saved scene.
function previewEnvironment(ground,[name,,source],a,b){
 const patch=reviewedPatch(a,b)
 if(patch&&patch[0]===ground)return patch[1]
 return regionalEnvironment(ground,name,source,a,b)
}
function matchedEnvironment(a,b){
 const ground=matchPoint(a,b)
 return previewEnvironment(ground,pointReference([4,0,0,0,a,b,ground]),a,b)
}
function regionalEnvironment(ground,name,source,a,b){
 if(ground==='desert'&&glacialHighland(a,b))return 'ice'
 if(source!=='region'||!['grass','forest'].includes(ground))return ground
 if(desertLabel(name))return 'desert'
 if(name.endsWith('湖')&&nearbyWater(a,b,'lake'))return 'lake'
 return ground
}
function pointEvidence(id,ground=id,shore,review){
 if(review){
  // WorldCover can omit offshore tiles. Don't attribute those to satellite data.
  if(review==='sea'&&id==='sea')return 'Natural Earth 海陆边界和海域名称均指向海面，模拟开阔水域的风浪。'
  if(review==='prairie'&&ground==='mountain')return '高程网格至少 3,500 米。ESA WorldCover 2020 和 2021 均以低矮植被为主，模拟高山草甸。'
  const type=reviewedLabels[review]||pointSites.find(site=>site[0]===id)[1]
  const detail=review==='shoal'?'海陆边界另经 Natural Earth 核对。':review==='dryPlain'&&ground!=='lake'?'裸地和邻近农田用同一片干旱平原表现。':''
  return '根据 ESA WorldCover 2020 和 2021 两年数据，复核落点周围南北约 185 米的地表，模拟'+type+'。'+detail+'小范围内仍可能有其他地貌。'
 }
 if(shore)return '附近多个地表网格是海水，结合陆地植被和纬度，模拟岸边的风声与水声。'
 if(id==='ice'&&ground==='desert')return '南乔治亚岛这片高地在原始网格中为裸地。经 ESA WorldCover 2021 复核，冰雪覆盖占主导，采用模拟冰雪声景。'
 if(id==='unknown')return '这里缺少可用的地表数据，使用示意画面和基础风声。'
 const basis={
  mountain:'草地或裸地所在的地形网格海拔至少 3,500 米，推断为高山。',
  desert:ground!=='desert'?'网格分类为'+(ground==='forest'?'林地':'草地或灌丛')+'，位于 Natural Earth 标注的沙漠范围内。这里用风沙声和荒漠画面表现周边环境。':'裸地或稀疏植被采用荒漠声景，实地也可能是岩地。',
  grass:'草地、灌丛等开阔植被采用草地声景。',
  lake:ground!=='lake'?'落点位于湖区标注内，周围多格为水域或湿地，选用湖岸声景。':'湖泊和湿地共用湖泽声景。',
  sea:'海洋水域采用远洋声景，未区分海岸和季节性海冰。',
  ice:'常年冰雪覆盖区采用冰雪声景，不代表今天有降雪。',
  forest:'林地等树木较密的区域采用林地声景。',
  farm:'耕地及农田与自然植被混合区采用农田声景。',
  city:'建成区采用城市声景。'
 }[id]
 const scale=id==='city'?'约 0.9 公里':'约 4.6 公里'
 return basis+'依据 NCAR WPS 离线 MODIS 地表分类，南北网格宽度'+scale+
  (id==='mountain'?'，另用约 9 公里的高程网格':'')+'。观测年份未统一标注。画面和声音为模拟，边界附近可能误配。'
}
async function resolveLocalPoint(lat,lon,signal){
 if(signal.aborted)throw signal.reason
 return matchPoint(lat,lon)
}
function choosePoint(pair,journey){
 if(state||box.open)return
 stopSpin()
 endPreview()
 const restoreOrbit=bus?.key==='orbit'
 // A globe tap has a destination already. Examples are separate destinations.
 const examples=pair?'':pointSites.filter(site=>site[2]!==null).map(([id,label,,,name])=>
  '<button type="button" aria-pressed="false" data-sample="'+id+'"><canvas width="240" height="184" aria-hidden="true"></canvas><span>'+name+'</span><small>'+label+'</small></button>').join('')
 dialog(journey?.title||(pair?'选中地点':'地球选点'),`<form id="pointForm" class="${pair?'pointDirect':'pointBrowse'}">
  <div class="pointVista" tabindex="-1" autofocus>
   <canvas id="pointMap" width="1260" height="480" aria-hidden="true"></canvas>
   <span id="pointTime"></span>
   <div id="pointResult" role="status" aria-atomic="true"></div>
  </div>
  ${pair?'':`<div class="pointPicker">
   <div class="placeLine">
    <div><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input id="placeSearch" aria-label="搜索地名" placeholder="搜索城市或地名" maxlength="80" autocomplete="off" spellcheck="false" enterkeyhint="search"><button type="button" id="clearPlace" aria-label="清空搜索" hidden>×</button></div>
    <button type="button" id="refinePin">故乡落针</button>
   </div>
   <div id="placeStatus" role="status"></div>
   <div id="placeResults" role="group" aria-label="地名搜索结果"></div>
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
  <div class="pointInfo">
   <div class="matchLine"><div id="pointMatch" role="status"></div>
    <button id="matchInfo" type="button" aria-label="查看匹配依据" aria-expanded="false" aria-controls="matchBasis" hidden>ⓘ</button>
   </div>
   <div id="matchBasis" hidden></div>
   <div id="artWarning" role="status"></div>
  </div>
  ${journey?.html||''}
  <div class="pointActions"><button type="button" id="pointListen" disabled>试听</button><button type="button" id="pointGo" disabled>前往这里</button></div>
 </form>`)
 box.scrollTop=0
 const form=$('pointForm')
 const describe=journey?.attach(form,select)
 const samples=$('pointSamples')?.children||[],match=$('pointMatch')
 const lat=$('pointLat'),lon=$('pointLon'),go=$('pointGo'),hear=$('pointListen'),result=$('pointResult')
 const info=$('matchInfo'),basis=$('matchBasis'),warning=$('artWarning'),map=$('pointMap')
 let stopClock,candidate,request,leaving=false,paused=false,detailTimer
 info.onclick=()=>toggleEvidence(basis.hidden)
 function toggleEvidence(open){
  basis.hidden=!open
  info.setAttribute('aria-expanded',String(!basis.hidden))
  info.setAttribute('aria-label',basis.hidden?'查看匹配依据':'收起匹配依据')
 }
 function resetVista(){
  pointDraws.delete(map)
  delete map.dataset.art
  map.getContext('2d').clearRect(0,0,map.width,map.height)
  warning.textContent=''
 }
 function rainName(){
  const report=journey?.pick.report
  return report&&freshWeather(report)?report.name:undefined
 }
 function showVista(scene,title,detail){
  pointPlate(map,scene,scene[1],true,scene[2]?()=>
   pointWeather(map.getContext('2d'),map.width,map.height,3,weatherTarget(scene[2]),rainIntensity(rainName())):null)
  const heading=document.createElement('strong')
  heading.textContent=title
  result.replaceChildren(heading,detail)
  if(!reduce)map.animate([{opacity:.66},{opacity:1}],{duration:220,easing:'ease-out'})
 }
 let clearQuery
 function home(searching=false){
  if(searching){
   pointPlate(map,[4,0,0,0,0,-140,'sea'],0,true)
   result.innerHTML='<strong>想去哪里？</strong>选择城市，再微调故乡位置'
   return
  }
  showVista([4,0,0,0,0,-140,'sea'],'想去哪里？','搜地名、选示例或输入坐标')
  match.textContent='离线搜索主要城市，未收录的地方可手动落针'
 }
 if(!pair){
  home()
  clearQuery=placeSearch({lat,lon,select,home,coordinates,reset:cancel})
 }

 function cancel(){
  clearTimeout(detailTimer)
  stopClock?.()
  form.querySelector('#pointTime').textContent=''
  request?.abort()
  if(bus?.key.startsWith('4-'))stopSound()
  candidate=null
  resetVista()
  toggleEvidence(false)
  if(!pair)for(const input of [lat,lon]){
   input.removeAttribute('aria-invalid')
   input.removeAttribute('aria-describedby')
  }
  info.hidden=true
  match.textContent=''
  for(const b of samples)b.setAttribute('aria-pressed','false')
  go.disabled=hear.disabled=true
  hear.textContent='试听'
 }
 function preview(){
  if(!candidate||document.hidden||paused)return
  if(!window.AudioContext){hear.textContent='声音不可用';hear.disabled=true;return}
  if(muted||!+vol.value){hear.textContent='开启声音';return}
  listen(4,candidate[2],candidate[1],candidate)
  if(journey?.pick.report)bus?.intensity?.(rainIntensity(rainName()))
  if(!audio||!bus){hear.textContent='重试试听';return}
  hear.textContent=audio.state==='running'?'停止试听':'重试试听'
  const key=request,track=bus
  audio.resume().then(()=>{
   if(candidate&&request===key&&track===bus&&box.open&&bus?.key===pointKey(candidate))hear.textContent=audio.state==='running'?'停止试听':'重试试听'
  }).catch(()=>{if(request===key&&track===bus)hear.textContent='重试试听'})
 }
 hear.onclick=()=>{
  if(bus?.key===pointKey(candidate)&&audio?.state==='running'){
   paused=true;stopSound();hear.textContent='试听';return
  }
  paused=false
  muted=false
  if(!+vol.value){vol.value=vol.defaultValue;vol.oninput()}
  preview()
 }
 async function select(a,b,example=false,named=false){
  cancel()
  const token=request=new AbortController()
  // A candidate stays local to this dialog. Only enter() moves the real globe.
  match.textContent='正在匹配本地声景…'
  result.textContent=pointCoords([4,0,0,0,a,b])
  try{
   const ground=await resolveLocalPoint(a,b,token.signal)
   const city=(named||journey?.pick.city)&&indexedCity(a,b)
   if(request!==token||token.signal.aborted||!box.open||!form.isConnected)return
   const stargazing=journey?.mode==='stars'
   const followLight=!stargazing&&(!!journey||skyMode!=='preset')
   const night=followLight?destinationClock(a,b)().night:Number(stargazing)
   candidate=[4,night,journey?.weather??0,0,a,b,city?'city':ground]
   const reference=pointReference(candidate)
   const id=previewEnvironment(candidate[6],reference,a,b)
   candidate[6]=id
   // Only a named destination chooses a new gallery by default. Preserve
   // manual terrain pins and explicit outdoor favorites at the same coordinates.
   const viewId=named&&roomFor(candidate)
   if(roomViews[viewId]?.outside)candidate[7]=viewId
   const [,type,,,,sound]=pointSite(candidate)
   for(const b of samples)b.setAttribute('aria-pressed',String(example&&b.dataset.sample===id))
   const [name,distance]=reference
   const local=localSounds[localSound(candidate)]
   const voice=document.createElement('span')
   function describeSound(){
    const plan=pointSoundPlan(candidate)
    voice.textContent=(plan?.label||local?.[2]||sound)+'（模拟）'
    return plan
   }
   const plan=describeSound()
   const shore=naturalShore(candidate)
   const review=reviewedView(candidate)
   const explanation=city?'这里选中的是城市代表点。周边地表只作配声参考，手动落针仍按实际网格匹配。':pointEvidence(id,ground,shore,review)
   basis.textContent=explanation+(local?'此处选用附近 6 公里内的地域声景，含生成音效，并非实录。':plan?'声音由环境素材分层模拟，并非当地实录。':'')
   info.hidden=false
   const title=candidate[7]?name+' · '+roomViews[viewId].title:example?name+' · '+type:[name,distance].filter(Boolean).join(' ')
   showVista(candidate,title,pointCoords(candidate))
   const look=pointLook(candidate)
   let lastRain=rainName(),lastMonth=climateMonth(a,b),phase=flowerPhase(look)
   stopClock=previewClock(candidate,$('pointTime'),(clock,night,month)=>{
    describe?.(clock)
    const nowNight=followLight?night:candidate[1]
    const nextRain=rainName(),nextPhase=flowerPhase(look)
    const changedMonth=lastMonth!==month
    if(changedMonth||phase!==nextPhase||nowNight!==candidate[1]||lastRain!==nextRain){
     phase=nextPhase;lastMonth=month
     if(lastRain!==nextRain&&bus?.key===pointKey(candidate))bus.intensity?.(rainIntensity(nextRain))
     lastRain=nextRain
     candidate[1]=nowNight
     if(changedMonth){
      describeSound()
      // Rebuild only a playing preview. A hidden tab or manual pause stays quiet.
      if(bus?.key===pointKey(candidate))preview()
     }else if(bus?.key===pointKey(candidate))bus.mix(candidate[2],nowNight)
     showVista(candidate,title,pointCoords(candidate))
    }
   })
   if(id==='unknown')match.textContent='暂无当地声景，提供模拟风声'
   else{
    const label=document.createElement('span')
    label.append((example?'示例声景':'自动匹配 · '+(shore?'海岸':reviewedLabels[review]||type))+' · ',voice)
    match.replaceChildren(label)
   }
   go.disabled=hear.disabled=false
   preview()
   if(!journey&&!paused)foley.locate()
   // Start on a settled preview, never on search input or the home screen.
   // The maps are shared across suggestions. Going immediately never waits.
   if(!reduce&&globeZoom===1&&!navigator.connection?.saveData){
    detailTimer=setTimeout(()=>{
     if(box.open&&form.isConnected&&!leaving&&!reduce&&!document.hidden&&!$('pinEditor'))loadDetail()
    },250)
   }
  }catch{
   if(token.signal.aborted||request!==token||!form.isConnected||!box.open)return
   stopSound()
   const retry=document.createElement('button')
   retry.type='button';retry.textContent='重试';retry.onclick=()=>select(a,b,example,named)
   match.replaceChildren('匹配失败 ',retry)
  }
 }
 function coordinates(){
  for(const input of [lat,lon])input.value=input.value.normalize('NFKC').trim().replace(/^−/,'-')
  const a=Number(lat.value),b=Number(lon.value)
  for(const [input,v,max] of [[lat,a,90],[lon,b,180]]){
   if(!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(input.value.trim())||Math.abs(v)>max){
    cancel()
    match.textContent=(max===90?'纬度':'经度')+'请输入 −'+max+' 到 '+max+' 之间的数字'
    input.setAttribute('aria-invalid','true')
    input.setAttribute('aria-describedby','pointMatch')
    input.focus();return
   }
  }
  return [a,b]
 }
 form.onsubmit=e=>{
  e.preventDefault()
  if(pair)return
  clearQuery()
  const point=coordinates()
  if(point)select(...point)
 }
 form.oninput=e=>{if(e.target!==lat&&e.target!==lon)return;clearQuery();cancel();match.textContent='确认坐标后点「落针」自动匹配';result.textContent='输入坐标'}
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
  journey?.cancel()
  if(journey&&journey.mode!=='stars')candidate[1]=destinationClock(candidate[4],candidate[5])().night
  enter(candidate,journey?.origin||$('pointEntry'),journey?.pick.sun,journey?.weather!=null?'preset':skyMode,!!journey,rainName())
 }
 function pausePreview(){
  if(!document.hidden)return
  paused=true
  if(bus?.key.startsWith('4-')||bus?.key==='orbit')stopSound()
  if(candidate&&!hear.disabled)hear.textContent='试听'
 }
 document.addEventListener('visibilitychange',pausePreview)
 function cleanup(){
  // Native close events can arrive after another point has already opened.
  if(box.open&&form.isConnected)return
  journey?.cancel()
  box.removeEventListener('close',cleanup)
  document.removeEventListener('visibilitychange',pausePreview)
  clearTimeout(detailTimer)
  if(detailTimer&&(!leaving||reduce)&&globeZoom===1)releaseDetail()
  request?.abort()
  stopClock?.()
  // A delayed close must not mute another scene or steal its focus.
  if(leaving||box.open||state||audition)return
  // Stop the preview without resetting the still-visible form or clearing its canvas.
  if(bus?.key.startsWith('4-'))stopSound()
  pointDraws.delete(map)
  releasePointArt()
  if(restoreOrbit)playOrbit()
  else reflectOrbit()
  restoreButtonFocus(journey?.origin||(globeZoom>1&&(pair||$('homeRow').inert)?overview:$('pointEntry')))
 }
 box.addEventListener('close',cleanup)
 if(pair)select(...pair)
}
$('pointEntry').onclick=()=>choosePoint()

// Coordinate-only views and asset failures retain the offline procedural landscape.
// @recipient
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
function pointWeather(c,W,H,t,levels,previewStrength){
 const live=liveLayer(c),draw=pointDraws.get(live?homeBase:c.canvas)
 if(draw?.visit&&draw.crop){
  pointPrecipitation(c,W,H,t,levels)
  paintManor(c,W,H,t,draw,levels)
  return
 }
 if(typeof roomViews==='undefined'||!roomViews[draw?.id])return pointPrecipitation(c,W,H,t,levels,previewStrength)
 if(!draw.crop)return
 if(roomViews[draw.id].outside)return shelterWeather(c,W,H,t,levels,draw,live?homeBase:c.canvas)
 const sash=roomSash(draw.id,W,H,live?state[3]:draw.opening)
 const {a,b,u,v}=sash
 c.save()
 c.beginPath();c.rect(a,u,b-a,v-u);c.clip()
 if(levels[1]||levels[2]){
  c.fillStyle='rgba(35,52,68,'+(levels[1]*.27+levels[2]*.16)+')'
  c.fillRect(a,u,b-a,v-u)
  pointPrecipitation(c,W,H,t,levels)
 }
 roomGlass(c,draw.id,sash,t,levels[1],draw.night)
 c.restore()
}
// One soft, motion-blurred drop. Keep the highlight near the falling end.
let rainBead
function fallingRain(c,W,H,t,rain,count,left=0,right=W,scale=Math.min(1.35,Math.max(.8,H/800))){
 if(!rainBead){
  rainBead=document.createElement('canvas')
  rainBead.width=16;rainBead.height=40
  const g=rainBead.getContext('2d')
  g.transform(1,0,-.1,1,10,0)
  function glow(y,rx,ry,alpha){
   g.save();g.translate(0,y);g.scale(rx,ry)
   const fade=g.createRadialGradient(0,0,0,0,0,1)
   fade.addColorStop(0,'rgba(225,240,255,'+alpha+')')
   fade.addColorStop(1,'rgba(202,224,246,0)')
   g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore()
  }
  glow(19,4,19,.54)
  glow(31,6,8,.94)
 }
 c.save()
 const gust=.032*Math.sin(t*.73)+.015*Math.sin(t*1.31)
 const motion=Math.min(1.35,H/740)
 for(let i=0;i<count;i++){
  const [x,y,z]=parts[i],depth=z*z
  // Reject only particles whose entire possible path misses the pane.
  const column=x*(W+H*.15)
  if(column<left-8||column>right+8+.16*(H+12))continue
  const speed=(225+540*depth+90*x)*motion
  const b=(y*(H+24)+t*speed)%(H+24)-12
  const drift=.085+gust*(.56+.44*z)+.044*(y-.5)
  const a=column-b*drift
  if(a<left-5||a>right+5)continue
  const w=(2.6+3.6*depth)*scale,h=(4+10*depth)*(.72+.54*y)*scale
  c.globalAlpha=Math.min(1,rain*(.22+.42*z)*(.74+.26*Math.sin(i*7+b*.018)))
  c.drawImage(rainBead,a-w/2,b-h*.78,w,h)
 }
 c.restore()
}
// One phase for the falling tip, the small crown and the spreading ring.
// Call only at surveyed wet surfaces, under the same clip as the rain.
function rainImpact(c,x,y,phase,size,rain){
 c.fillStyle=c.strokeStyle='#e4f3ff'
 if(phase<.16){
  const f=phase/.16,h=size*(1-f)*2.8
  c.globalAlpha=rain*.46*f
  c.fillRect(x+h*.1,y-h-size*.48,size*.13,size*.48)
  return
 }
 const u=(phase-.16)/.84,r=size*Math.sqrt(u)
 c.globalAlpha=rain*.5*(1-u)**2
 if(u<.25){
  const lift=size*.26*Math.sin(u*4*Math.PI)
  c.fillRect(x-r*.53,y-lift,size*.13,size*.12)
  c.fillRect(x+r*.48,y-lift*.68,size*.1,size*.1)
 }
 c.lineWidth=Math.max(.48,size*.064)
 c.beginPath();c.ellipse(x,y,r,.19*r,0,.5,2.9)
 c.moveTo(x+r*Math.cos(3.6),y+.19*r*Math.sin(3.6))
 c.ellipse(x,y,r,.19*r,0,3.6,5.8);c.stroke()
}
// An aggregate of uneven ice flakes, seen at different angles. Avoid a
// radial white core: portrait zoom turns even a small disk into a light.
let snowTiles
function snowTile(kind){
 const tile=document.createElement('canvas')
 tile.width=tile.height=32
 const g=tile.getContext('2d')
 g.translate(16,16)
 g.fillStyle='#f3f8fc'
 const lobes=[[-7,1,6,3,-.45],[0,-1,7,5,.27],[7,1,5,2.8,-.8],[-2,-5,3,3,.6],[3,4,4,2,.4]]
 for(let i=0;i<lobes.length;i++){
  const [x,y,rx,ry,angle]=lobes[i]
  g.globalAlpha=i===1?.88:.57
  g.beginPath()
  g.ellipse(x,y*Math.cos(kind+i*.82),rx,ry,angle+kind*.41,0,Math.PI*2)
  g.fill()
 }
 return tile
}
function fallingSnow(c,W,H,t,snow,dark=0,left=0,right=W,seeds=parts,count=seeds.length){
 snowTiles??=[0,1,2,3].map(snowTile)
 const scale=Math.min(1.36,H/530),gust=22*Math.sin(t*.49)+9*Math.sin(t*.91)
 const margin=scale*68
 c.save()
 // A second, finer layer adds distance without enlarging foreground flakes.
 const fine=seeds===parts?Math.floor(count*.85):0
 for(let i=-fine;i<count;i++){
  const [a,b,z,k=(Math.abs(i)*.618034)%1]=seeds[i<0?-i-1:i]
  const far=i<0,depth=far?.18*z:z*z
  const column=(far?1-a:a)*(W+2*margin)-margin
  const reach=scale*(44*(.26+depth)+9)+.068*(H*.5+10*scale)
  if(column<left-reach||column>right+reach)continue
  const speed=scale*(22+67*depth)*(.67+.68*k)
  const phase=t*(.72+k)+a*63
  const y=((far?1-b:b)*(H+20*scale)+t*speed)%(H+20*scale)-10*scale
  const sway=gust+Math.sin(phase)*10+Math.sin(phase*1.86+b*51)*3
  const x=column+scale*sway*(.26+depth)+(y-H*.5)*.068
  if(x<left-9*scale||x>right+9*scale)continue
  const near=depth>.94,roll=phase*(1.45+b)+k*31,face=Math.abs(Math.cos(roll))
  const r=scale*(near?3.35+1.95*k:(1.33+1.98*depth)*(.84+.36*k))
  c.globalAlpha=snow*(near?.42:far?.54:.62+.31*depth)*(.63+.37*face)*(1-.15*dark)
  const ry=r*(.51+.63*face)
  const tile=snowTiles[i&3]
  if(depth<.28){c.drawImage(tile,x-r,y-ry,2*r,2*ry);continue}
  c.save();c.translate(x,y);c.rotate(.74*Math.sin(phase)+.48*Math.sin(roll))
  c.drawImage(tile,-r,-ry,2*r,2*ry)
  c.restore()
 }
 c.restore()
}
function pointPrecipitation(c,W,H,t,[,rain,snow],strength=liveLayer(c)?localSession?.intensity??.62:.62){
 if(!rain&&!snow)return
 const plate=liveLayer(c)?homeBase:c.canvas
 const draw=pointDraws.get(plate)
 const terrace=draw?.id==='anji'
 const masked=typeof rainOpenings!=='undefined'&&rainOpenings[draw?.id]
 if((terrace||masked)&&!draw.crop)return
 c.save()
 if(masked){
  const {x,y,w,h}=draw.crop
  clipRainOpening(c,draw.id,x*W/plate.width,y*H/plate.height,w*W/plate.width,h*H/plate.height)
 }
 if(terrace)clipTeaTerrace(c,plate,draw.crop,W,H)
 // Keep the standard simulation unchanged. Scale contrast as well as count
 // so a large viewport at the particle cap can still show a downpour.
 const delta=strength-.62
 rain*=1+delta*.72
 const haze=c.createLinearGradient(0,0,0,H)
 haze.addColorStop(0,'rgba(32,53,76,'+rain*.37+')')
 haze.addColorStop(.5,'rgba(142,163,177,'+(rain*.12+snow*.15)+')')
 haze.addColorStop(1,'rgba(70,90,105,0)')
 c.fillStyle=haze;c.fillRect(0,0,W,H)
 const count=Math.min(parts.length,Math.ceil(W*H/(terrace?1150:2000)))
 if(rain){
  const density=Math.min(parts.length,W*H/(terrace?1150:1250))
  fallingRain(c,W,H,t,rain*(terrace&&draw.night?.82:1),Math.min(parts.length,Math.ceil(density*(1+delta*1.2))))
 }
 if(snow)fallingSnow(c,W,H,t,snow,draw?.night,0,W,parts,count)
 c.restore()
}
let fieldBuffers
function fieldLibrary(){
 return fieldBuffers??=library(audio,decode)
}
// @end-recipient
function rainIntensity(name){
 if(['毛毛雨','冻毛雨'].includes(name))return .18
 if(['小雨','阵雨'].includes(name))return .38
 if(['大雨','强阵雨','雷雨','雷雨冰雹'].includes(name))return 1
 return .62
}
// @recipient
function pointSoundPlan(s,id=localSound(s)){
 if(s[7]&&roomViews[s[7]].outside)return shelterPlan(s)
 // Anji's dedicated summer mix includes a frog pond and crickets. Use
 // bamboo and ridge wind in the cool season, even after nightfall.
 return id===2&&!warmSeason(pointSeason(s))?
  {label:'竹林与晚风',kind:'forest',seed:fieldSeed(s),beds:['canopy','ridge'],levels:{canopy:[.36,.14],ridge:[.11,.16]},events:[]}:
  id<0?fieldPlan(s):null
}
// One pending wakeup per mix. If a tab was suspended, schedule from the
// current audio time instead of replaying everything missed in the meantime.
function queueSoundEvents(out,dark){
 if(out.eventNight===!!dark)return
 out.eventNight=!!dark
 out.jobs?.forEach(clearTimeout)
 function tick(){
  if(bus!==out)return
  const delay=out.study.schedule()
  out.jobs=delay==null?[]:[setTimeout(tick,Math.max(100,(delay-.75)*1000))]
 }
 tick()
}
function pointAudio(s){
 const id=localSound(s),plan=pointSoundPlan(s,id)
 if(id<0&&!plan)return genericPointAudio(s)
 const out=bus
 const street=typeof roomFor==='function'&&roomFor(s)==='streetRoom'
 if(street){
  // Load both perspectives once. Walking indoors changes gains, never the
  // start time or pan of a footstep or bicycle already passing the window.
  const outside=fieldPlan(s.slice(0,7)),inside=fieldPlan([...s.slice(0,7),'streetRoom'])
  plan.beds=[...new Set([...inside.beds,...outside.beds])]
  plan.events=[...new Set([...inside.events,...outside.events])]
  plan.openAir=false
  out.streetView=scene=>{
   out.key=pointKey(scene)
   out.inside=scene[7]==='streetRoom'
   out.opening=out.inside?(scene[3]||0)/100:1
   const view=out.inside?inside:outside
   plan.levels=Object.fromEntries(plan.beds.map(key=>[key,view.levels[key]||[0,0]]))
   plan.distance=Object.fromEntries(plan.events.map(key=>[key,view.events.includes(key)?view.distance?.[key]??1:inside.events.includes(key) ? .8 : 0]))
   out.perspective?.()
  }
  out.streetView(s)
 }
 out.season=pointSeason(s)
 let dark=s[1],levels=weatherTarget(s[2]),strength=state===s?localSession?.intensity??.62:.62
 out.intensity=value=>{
  strength=value
  out.mix(s[2],dark,levels)
 }
 // Preserve changes made between preview and the end of asynchronous decoding.
 out.mix=(weather,night,weights=weatherTarget(weather))=>{
  dark=night;levels=weights
  out.study?.mix(dark,levels[1]*strength,audio.currentTime,levels[2])
  if(out.study)queueSoundEvents(out,dark)
  if(plan?.manor&&out.study)mixManor(out,state&&isProvence(state)?state:s,dark,levels[1]*strength)
 }
 out.ready=fieldLibrary()(plan||id,false).then(buffers=>{
  if(bus!==out)return
  const trim=audio.createGain()
  const roomGain={seaRoom:.39,hillRoom:.52,streetRoom:.44}
  trim.gain.value=roomGain[s[7]]??(plan ? .33:[.34,.3,.38][id])
  if(street){
   const glass=audio.createBiquadFilter(),echo=audio.createDelay(.1),wall=audio.createGain()
   glass.Q.value=-3;echo.delayTime.value=.027;wall.gain.value=0
   trim.connect(glass).connect(out)
   glass.connect(echo).connect(wall).connect(out)
   function tuneStreet(v){
    const t=audio.currentTime
    glass.frequency.setTargetAtTime(out.inside?1700+12800*v*v:19000,t,.065)
    trim.gain.setTargetAtTime(out.inside ? .44*(.58+.25*v) : .33,t,.065)
    wall.gain.setTargetAtTime(out.inside ? .09-.05*v : 0,t,.065)
   }
   out.perspective=()=>{
    out.roomTune=out.inside?tuneStreet:undefined
    tuneStreet(out.opening)
   }
   if(state?.[0]===4&&pointKey(state)===out.key)out.streetView(state)
   else out.perspective()
  }else if(s[7]&&!roomViews[s[7]].outside){
   const glass=audio.createBiquadFilter()
   glass.type='lowpass';glass.Q.value=-3
   trim.connect(glass).connect(out)
   const full=trim.gain.value
   out.roomTune=(v=(s[3]||0)/100)=>{
    glass.frequency.setTargetAtTime(1950+14000*v*v,audio.currentTime,.065)
    trim.gain.setTargetAtTime(full*(.68+.32*v),audio.currentTime,.065)
   }
   // A preview can finish decoding after entry and a window gesture.
   // In that case the playing scene owns the opening, not the saved copy.
   out.roomTune(state?.[0]===4&&pointKey(state)===out.key?(state[3]||0)/100:undefined)
  }else trim.connect(out)
  out.study=soundStudy(audio,trim,buffers,plan||id,false)
  if(plan?.manor){
   manorHearth(out,buffers.fire)
   out.roomTune=()=>out.mix(s[2],dark,levels)
  }
  out.mix(s[2],dark,levels)
 }).catch(()=>{
  if(bus!==out)return
  out.study?.stop(true)
  out.intensity=null
  genericPointAudio(s)
  out.mix(s[2],dark,levels)
  notify('地域声音暂不可用，已切回基础声景')
 })
}
function genericPointAudio(s){
 const out=bus,kind=s[6]
 const key=({city:'street',forest:'canopy',farm:'meadow',sea:'swell',ice:'snowfall',mountain:'ridge',grass:'meadow',desert:'dunes',lake:'lapping'})[kind]||'ridge'
 const base=recordedBed(out,key,'air'),rain=recordedBed(out,'rain','airRain')
 const snow=key==='snowfall'?null:recordedBed(out,'snowfall','airSnow')
 let previousNight=s[1]
 out.mix=(weather,night,levels=weatherTarget(weather))=>{
  const [,wet,flakes]=levels
  const level=(night?.135:.2)*(1-.35*wet-.45*flakes)
  lightGain(base.gain,level+(snow?0:.16*flakes),audio.currentTime,.45,previousNight!==night)
  previousNight=night
  rain.gain.setTargetAtTime(.18*wet,audio.currentTime,.08)
  snow?.gain.setTargetAtTime(.16*flakes,audio.currentTime,.08)
 }
 out.mix(s[2],s[1])
}
// @end-recipient

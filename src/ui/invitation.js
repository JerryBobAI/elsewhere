// Only the pristine boot document is eligible for sharing. Never serialize live forms.
// A shared soundscape has no geographic position. Only these preset names
// and the two public controls may cross the offline invitation boundary.
// @recipient
const soundscapeCards={
 city:['城市灯影','想和你听一会儿远处的车声。','#ffdaaa'],
 forest:['林间小径','风穿过树梢，想让你也听见。','#d6f2c3'],
 farm:['田野时光','在田埂边，陪我坐一会儿吧。','#ffe6a1'],
 sea:['远洋航迹','送你一阵海风。','#c7eeff'],
 ice:['冰原回声','想和你看看冰面上的光。','#d1eeff'],
 mountain:['山间远眺','把山谷里的风捎给你。','#ffe4c7'],
 grass:['草浪之间','等风经过这一片草地。','#e5f8b8'],
 desert:['沙丘远影','想和你听风掠过沙丘。','#ffdeae'],
 lake:['湖畔微澜','陪我看一会儿湖面的涟漪吧。','#bdeeee'],
 unknown:['远方来风','有一阵风，想和你一起听。','#def1ff']
}
const unlocated=s=>s?.[0]===4&&s[4]===null&&s[5]===null
// Shared with the anonymous player. A location-free invitation only knows
// its terrain; never recover a private coordinate from a regional illustration.
function pointSeason(s){
 if(unlocated(s))return 'neutral'
 if(typeof isProvence==='function'&&isProvence(s))return manorSeasonKeys[s[9]||0]
 return seasonAt(s[4],s[5])
}
function warmSeason(season){
 return season==='summer'
}
// January in the north and July in the south are the centres of the
// simulated snow windows. Elevation extends the shoulders, never summer.
function snowSeason(lat,month,metres){
 const offset=Math.abs(month-(lat<0?7:1))
 const distance=Math.min(offset,12-offset)
 const width=Math.abs(lat)>=50?3:Math.abs(lat)>=35?2:1
 return distance<=Math.min(4,width+Math.floor(metres/1500))
}
function allowsWeather(s,w){
 if(!w)return true
 if(s[0]===3)return roomWeatherAllowed(w)
 if(s[0]!==4){
  if(w!==2)return true
  const [,,lon,lat]=data[s[0]]
  // The portable scene has no time-zone grid. Its three public locations
  // still have known zones. No private coordinates travel with the player.
  const selectedMonth=typeof localSession==='undefined'?undefined:localSession?.featuredMonth?.(s)
  const month=typeof climateMonth==='function'?climateMonth(lat,lon):
   Number(new Intl.DateTimeFormat('en',{month:'numeric',timeZone:['Asia/Tokyo','Europe/Oslo','Asia/Shanghai'][s[0]]}).format(Date.now()))
  return snowSeason(lat,selectedMonth??month,0)
 }
 const kind=s[6]
 if(kind==='ice'&&w===1)return false
 if(kind==='desert')return w===1
 if(unlocated(s))return true
 return localWeatherAllowed(s,w)
}
function nextWeather(s){
 for(let step=1;step<3;step++){
  const w=(s[2]+step)%3
  if(allowsWeather(s,w))return w
 }
 return 0
}
function updateWeatherButton(s,label){
 const next=nextWeather(s)
 sky.disabled=next===s[2]
 sky.setAttribute('aria-label',sky.disabled?label:label+'，切换到'+['晴朗','雨天','雪天'][next])
}
function compatibleScene(s){
 if(allowsWeather(s,s[2]))return s
 const copy=[...s]
 copy[2]=0
 return copy
}
function invitationCode(scene){
 const [id,n,w,open,,,kind]=scene
 if(id!==4)return scene.slice(0,3).join('')+(open?'-'+open:'')
 if(!Object.hasOwn(soundscapeCards,kind)||![0,1].includes(n)||![0,1,2].includes(w))throw Error('Invalid soundscape')
 return 'g1-'+kind+'-'+n+w
}
function readInvitation(code){
 const point=/^g1-([a-z]+)-([01])([012])$/.exec(code)
 if(point&&Object.hasOwn(soundscapeCards,point[1]))return compatibleScene([4,+point[2],+point[3],0,null,null,point[1]])
 if(!/^[012][01][012](-([1-9][0-9]?|100))?$/.test(code))return
 const scene=[...code.slice(0,3)].map(Number)
 if(!scene[0]&&code.includes('-'))scene.push(Number(code.slice(4)))
 return scene
}
// @end-recipient
// Only public player code and explicitly selected media can enter a new file.
const recipientTemplate=""
async function invitationTemplate(){
 if(recipientTemplate)return recipientTemplate
 if(webAssets){
  const response=await fetch('recipient.json')
  if(!response.ok)throw Error('Missing invitation player')
  return response.json()
 }
 // The editable source page shares the same generated player as the local build.
 const response=await fetch('../Elsewhere.html')
 if(!response.ok)throw Error('Missing offline build')
 const line=(await response.text()).match(/^const recipientTemplate=(.+)$/m)
 if(!line)throw Error('Missing invitation player')
 return JSON.parse(line[1])
}
async function portableMedia(url){
 if(url.startsWith('#')){
  if(pendingPlate(url))await waitForPlate(url)
  url=plateSource(url)
 }
 if(!url.startsWith('data:')){
  const response=await fetch(url)
  if(!response.ok)throw Error('Missing scene media')
  const blob=await response.blob()
  url=await new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result)
   reader.onerror=reject
   reader.readAsDataURL(blob)
  })
 }
 if(!/^data:(?:image\/(?:webp|png|jpeg)|audio\/(?:mpeg|mp3));base64,[A-Za-z0-9+/=]+$/.test(url))throw Error('Invalid scene media')
 if(!url.startsWith('data:image/png')||url.length<100000)return url
 const image=new Image()
 image.src=url
 await image.decode()
 const canvas=document.createElement('canvas')
 canvas.width=image.naturalWidth;canvas.height=image.naturalHeight
 const ctx=canvas.getContext('2d')
 ctx.drawImage(image,0,0)
 let encoded=canvas.toDataURL('image/webp',.91)
 if(encoded.startsWith('data:image/png')){
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
  let opaque=true
  for(let k=3;k<pixels.length;k+=4)if(pixels[k]!==255){opaque=false;break}
  if(opaque)encoded=canvas.toDataURL('image/jpeg',.93)
 }
 canvas.width=0
 return encoded.length>100&&encoded.length<url.length?encoded:url
}
const invitationAudio={
 street:"../assets/audio/invite/street.mp3",
 snowfall:"../assets/audio/invite/snowfall.mp3",
 ridge:"../assets/audio/invite/ridge.mp3",
 eaves:"../assets/audio/invite/eaves.mp3",
 fire:"../assets/audio/invite/fire.mp3",
 embers:"../assets/audio/invite/embers.mp3",
 canopy:"../assets/audio/invite/canopy.mp3",
 leaves:"../assets/audio/invite/leaves.mp3",
 drops:"../assets/audio/invite/drops.mp3",
 cicadas:"../assets/audio/invite/cicadas.mp3",
 paddy:"../assets/audio/invite/paddy.mp3",
 porchCrickets:"../assets/audio/invite/crickets.mp3",
 river:"../assets/audio/invite/river.mp3",
 garden:"../assets/audio/invite/garden.mp3",
}
async function portableInvitation(scene){
 const [id,,,,,,kind]=scene
 const anonymous=readInvitation(invitationCode(scene))
 if(!anonymous)throw Error('Invalid invitation')
 const media={}
 if(id===2)media.season=porchSeason
 if(id!==4||kind==='unknown'){
  const keys=id===0?['street','snowfall']:id===4?['ridge','rain','snowfall']:Object.values(landscapeTracks(id===1,media.season))
  await Promise.all(keys.map(async key=>{media[key]=await portableMedia(invitationAudio[key]||tracks[key])}))
 }
 if(id===4){
  if(kind!=='unknown'){
   media.art=await Promise.all(pointArt[kind].map(pair=>Promise.all(pair.map(portableMedia))))
  }
  // Resolve the anonymous environment, never the sender's coordinates or city motif.
  const plan=fieldPlan(anonymous)
  if(plan){
   media.plan=plan
   media.events=Object.fromEntries(plan.events.map(key=>[key,eventMix[key]]))
   const keys=studyTracks(plan,true)
   media.audio=Object.fromEntries(await Promise.all(keys.map(async key=>[key,await portableMedia(tracks[key])])))
  }
  media.sound=pointSite(scene)[5]
 }else{
  media.plates=await Promise.all([0,1].map(n=>portableMedia(plate([id,n]).src)))
  if(id===0){
   media.rain=await portableMedia(tracks.rain)
   media.rail=await portableMedia(tracks.rail)
  }
 }
 const template=await invitationTemplate()
 if(!template.includes('@@MEDIA@@')||/\b(?:personalEdition|profileStore|girlAsset|presets|(?:girl|original)(?:Stay|Grass|Cozy|Outdoor|Deck|View))\s*=/.test(template))throw Error('Invalid player')
 return template.replace('@@MEDIA@@',()=>JSON.stringify(media).replaceAll('<','\\u003c'))
}
// @recipient
let portableCopy
function prepareInvitation(scene){
 const button=$('download'),label=button.querySelector('strong'),detail=button.querySelector('span')
 const code=invitationCode(scene)
 const reply=typeof envelope!=='undefined'
 const filename='Elsewhere-'+(scene[0]===4?soundscapeCards[scene[6]][0]:['东京','峡湾木屋','江南'][scene[0]])+'.html'
 async function prepare(){
  button.disabled=true
  label.textContent='正在准备互动邀请…'
  try{
   portableCopy=portableInvitation(scene)
   const html=await portableCopy
   if(!button.isConnected)return
   if(!/^const ticket=.{1,40}$/m.test(html))throw Error('Missing ticket')
   const file=new Blob([html.replace(/^const ticket=.{1,40}$/m,"const ticket='"+code+"'")],{type:'text/html'})
   label.textContent=reply?'下载回寄邀请':'下载互动邀请'
   detail.textContent='HTML · '+(file.size/1048576).toFixed(1)+' MiB · '+(reply?'保存后发给对方':'仅此场景，可回寄')
   button.onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(file);a.download=filename;a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   }
  }catch{
   portableCopy=null
   label.textContent='重试生成邀请'
   detail.textContent='生成失败，请重新打开分享重试'
   button.onclick=prepare
  }finally{button.disabled=false}
 }
 prepare()
}
function receiveInvitation(scene){
 scene=compatibleScene(scene)
 const card=soundscapeCards[scene[6]]
 const [i,n,w]=scene
 const here=card?card[0]:['东京','峡湾木屋','江南'][i]
 const invitation=card?card[1]:[
  ['陪我在东京看电车吧。','一起在东京窗边听雨吧。','一起看雪落在东京吧。'],
  ['来峡湾烤会儿火吧。','来炉边一起听雨吧。','来峡湾，围着炉火看雪吧。'],
  [porchSeason==='summer'?(n?'陪我在江南看萤火吧。':'陪我在廊下听蝉吧。'):'一起到江南廊下听风吧。','来江南，听雨落在屋檐上。','一起在江南廊下看雪吧。']
 ][i][w]
 const moment=['白昼','夜晚'][n]+' · '+['晴朗','雨天','雪天'][w]+(i?'':' · 开窗 '+(scene[3]||0)+'%')
 dialog('来自别处的邀请',`<div class="arrival" role="group" aria-labelledby="invitationTitle" tabindex="-1" autofocus>
  <canvas width="960" height="540" aria-label="${here}，${moment}"></canvas>
  <h3 id="invitationTitle">${invitation}</h3>
  <p>${here} · ${moment}</p>
  <button id="join">一起听 →</button>
  <small>${card?'只分享声景，未附地点。':'点开后各自播放。'}换个天气，也可以回寄给我。</small>
 </div>`)
 drawSavedPreview(box.querySelector('canvas'),scene)
 $('join').onclick=()=>enter(scene,card?$('pointEntry'):$('row'+i))
}
// @end-recipient

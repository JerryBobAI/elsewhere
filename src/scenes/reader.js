// The private sheet is removed entirely when building a recipient's copy.
const readerAsset=""
const readerSheet=new Image(),seat=new Image()
const readerButton=document.getElementById('reader')
// Keep hair and the outstretched hand clear of the two posts (x=180, 312).
// The reader and seat share one world anchor through both camera angles.
const readerX=266,readerY=374,readerSize=134
const pageButton=document.getElementById("pageTurn")
let turning=0,pageTimer=0
let greeting=0,restTimer=0
const litReader=document.createElement('canvas')
litReader.width=litReader.height=627
const ink=litReader.getContext('2d')
const glanceAsset=""
const gestureAsset=""
const sheets=[readerSheet,new Image(),new Image()]
let companionOn=true,companionFade=null
// One reversible timeline for all three seats. Preserve the current action
// until the character is gone, including a greeting in mid-wave.
function companionProgress(now){
 if(!companionFade)return Number(companionOn)
 const {start,from}=companionFade
 const u=from+(now-start)/(companionOn?560:-440)
 if(reduce||(companionOn?u>=1:u<=0)){
  companionFade=null
  if(!companionOn){resetReader();resetGuestActions()}
  return Number(companionOn)
 }
 return u
}
function companionOpacity(){
 if(!profile.activeId)return 0
 const u=companionProgress(performance.now())
 return u*u*(3-2*u)
}
function toggleCompanion(){
 const now=performance.now()
 const from=companionProgress(now)
 companionOn=!companionOn
 companionFade={start:now,from}
}
let nextBlink=0,nextPage=0,nextLook=0,looking=0,blinking=0,pending=''
const laterThan=(now,min,span)=>now+min+Math.random()*span
function scheduleIdle(now){
 nextBlink=laterThan(now,2600,3400)
 nextPage=laterThan(now,12000,10000)
 nextLook=laterThan(now,23000,14000)
 looking=blinking=0
}
function idle(now){
 if(!nextBlink)scheduleIdle(now)
 if(greeting||turning||reduce||document.hidden||box.open)return
 if(looking&&now-looking>=3800)looking=0
 if(!looking&&!blinking&&pending){
  const action=pending;pending=''
  if(action==='wave')meetReader();else turnPage()
  return
 }
 if(blinking&&now-blinking>=190)blinking=0
 if(looking||blinking)return
 if(now>=nextPage){turnPage();return}
 if(now>=nextLook){looking=now;nextLook=laterThan(now,31000,27000);return}
 if(now>=nextBlink){blinking=now;nextBlink=laterThan(now,3200,4800)}
}
// Each key specifies arrival time and pose. Hold the gaze longer than the turn.
const waveKeys=[[0,0],[135,8],[295,1],[515,1],[635,9],[730,10],[810,2],
 [955,11],[1065,3],[1180,11],[1310,2],[1440,11],[1550,3],[1670,11],[1800,2],
 [1900,10],[2010,9],[2140,1],[2360,1],[2510,8],[2690,0]]
const lookKeys=[[0,0],[165,8],[345,5],[535,6],[800,7],[3000,7],[3260,6],[3450,5],[3640,8],[3800,0]]
const blinkKeys=[[0,0],[55,4],[108,4],[190,0]]
function samplePose(now){
 if(reduce)return [greeting?3:0,0,0]
 const [keys,start]=greeting?[waveKeys,greeting]:looking?[lookKeys,looking]:[blinkKeys,blinking]
 if(!start)return [0,0,0]
 const elapsed=now-start
 for(let i=1;i<keys.length;i++){
  const [end,b]=keys[i],[begin,a]=keys[i-1]
  if(elapsed<=end){
   const u=Math.max(0,Math.min(1,1-(end-elapsed)/Math.min(86,end-begin)))
   return [a,b,u*u*(3-2*u)]
  }
 }
 return [0,0,0]
}
function paintPose(now){
 const actor=profile.actors[1]
 const [a,b,u]=actor?.still?[0,0,0]:samplePose(now)
 ink.setTransform(1,0,0,1,0,0);ink.clearRect(0,0,627,627)
 function pose(id,weight){
  if(!weight)return
  const frames=actor?.frames||sheets
  if(!actor&&!frames[id>>2].naturalWidth)id=0
  const cell=id%4
  ink.globalAlpha=weight
  const [dx,dy]=actor?.offsets[id]||[0,0]
  ink.drawImage(frames[id>>2],cell%2*627,Math.floor(cell/2)*627,627,627,dx,dy,627,627)
 }
 ink.globalCompositeOperation='lighter'
 pose(a,1-u);pose(b,u)
 ink.globalAlpha=1;ink.globalCompositeOperation='source-over'
 ink.setTransform(627/384,0,0,627/384,0,0)
}
// Only the resting pose is reusable. Keep four levels of firelight for the
// current actor/exposure, never a cache of arbitrary transition frames.
let restingActor,restingNight
const restingFrames=[]
function readerFrame(now,night,pulse){
 const actor=profile.actors[1]
 const stable=!turning&&!greeting&&!looking&&!blinking&&(night===0||night===1)
 if(!stable){
  paintPose(now)
  if(turning)drawPage(now)
  lightCharacter(ink,1,night,pulse)
  return litReader
 }
 if(actor!==restingActor||night!==restingNight){
  restingFrames.length=0
  restingActor=actor
  restingNight=night
 }
 const level=Math.round(pulse*3)
 if(!restingFrames[level]){
  paintPose(now)
  lightCharacter(ink,1,night,level/3)
  const frame=document.createElement('canvas')
  frame.width=frame.height=627
  frame.getContext('2d').drawImage(litReader,0,0)
  restingFrames[level]=frame
 }
 return restingFrames[level]
}
function resetReader(){
 restingFrames.length=0
 restingActor=null
 pending='';nextBlink=looking=blinking=0
 clearTimeout(pageTimer);turning=0;pageButton.hidden=true
 clearTimeout(restTimer)
 readerButton.classList.remove('greeting');greeting=0;readerButton.hidden=true
}
function meetReader(){
 if(!reduce&&looking){
  pending='wave'
  looking=Math.min(looking,performance.now()-3000)
  return
 }
 if(!reduce&&turning){pending='wave';return}
 if(greeting)return
 looking=blinking=0
 if(readerButton.hidden||box.open)return
 clearTimeout(restTimer)
 readerButton.classList.add('greeting')
 turning=0;clearTimeout(pageTimer);greeting=performance.now()
 paint()
 restTimer=setTimeout(()=>{
  readerButton.classList.remove('greeting');greeting=0;
  if(pending==='page'){pending='';turnPage()}
  if(state?.[0]===1)paint()
 },reduce?1450:2700)
}
readerButton.onclick=meetReader
pageButton.onclick=()=>turnPage()
function turnPage(){
 if(!reduce&&looking){pending='page';looking=Math.min(looking,performance.now()-3000);return}
 if(!reduce&&greeting){pending='page';return}
 looking=blinking=0
 nextPage=laterThan(performance.now(),18000,16000)
 if(turning||box.open)return
 clearTimeout(restTimer);greeting=0;
 readerButton.classList.remove('greeting')
 turning=performance.now()
 if(bus&&!muted){
  const src=audio.createBufferSource(),gain=audio.createGain(),f=audio.createBiquadFilter(),t=audio.currentTime
  src.buffer=noise;f.type='bandpass';f.frequency.value=2150
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.049,t+.16)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.52)
  src.connect(f).connect(gain).connect(bus);src.start(t,1,.53)
 }
 paint()
 pageTimer=setTimeout(()=>{turning=0;if(pending==='wave'){pending='';meetReader()}if(state?.[0]===1)paint()},760)
}
function drawPage(now){
 const u=reduce?.48:Math.min(1,(now-turning)/740)
 const custom=!!profile.actors[1]
 const x=179+69*Math.cos(Math.PI*u),y=custom?269-24*Math.sin(Math.PI*u):248-46*Math.sin(Math.PI*u)
 ink.fillStyle=u<.5?'#f7dfb6':'#d3ac7a'
 ink.beginPath();ink.moveTo(180,custom?298:272);ink.quadraticCurveTo(183,y-4,x,y)
 ink.lineTo(x+14,y-8);ink.quadraticCurveTo(208,y-17,198,custom?290:264);ink.closePath();ink.fill()
}
function loadReaderSheets(){
 if(!readerAsset||readerSheet.src)return
 readerSheet.src=readerAsset
 sheets[1].src=glanceAsset;sheets[2].src=gestureAsset
}
function loadCushion(){
 if(!seat.src)seat.src="../assets/images/characters/fjord-cushion.png"
}
function drawReader(c,box,t,night){
 if(!profile.actors[1])return
 loadCushion()
 const scale=box.w/800,px=box.x+readerX*scale,py=box.y+readerY*box.h/450
 const width=Math.max(44,readerSize*.59*scale),height=readerSize*box.h/450
 const hidden=px<width*.4||px>innerWidth-width*.4
 companions.hidden=hidden||!profile.activeId
 const opacity=companionOpacity()
 if(opacity&&!profile.actors[1])loadReaderSheets()
 const inactive=hidden||!companionOn||opacity<.25||!!profile.actors[1]?.still
 if(readerButton.hidden!==inactive)readerButton.hidden=pageButton.hidden=inactive
 if(!opacity||!profile.actors[1]&&!readerSheet.naturalWidth)return
 const rect=[px-width/2,py-height,width,height].map(Math.round)
 if(readerButton.dataset.rect!==rect.join()){
  readerButton.dataset.rect=rect.join()
  const [x,y,w,h]=rect
  Object.assign(readerButton.style,{left:x+'px',top:y+'px',width:w+'px',height:h*.6+'px'})
  Object.assign(pageButton.style,{left:x+'px',top:y+h*.6+'px',width:w+'px',height:Math.max(38,h*.29)+'px'})
 }
 const now=performance.now(),pulse=firePulse(t)
 if(hidden&&px-width>innerWidth)return
 if(!inactive)idle(now)
 const readerFrameImage=readerFrame(now,night,pulse)
 c.save();c.globalAlpha*=opacity;c.translate(readerX,readerY)
 c.imageSmoothingQuality='high'
 c.save();c.translate(5,11);c.scale(1,.26)
 pool(c,5,0,76,'#110805f2');c.restore()
 if(seat.naturalWidth)c.drawImage(seat,-53,-15,106,36)
 c.save();c.scale(1,.21)
 pool(c,13,-14,69,'#1e0d0cd6');pool(c,-3,-13,47,'#10090af7')
 c.restore()
 const breath=reduce?0:Math.sin(t*1.85)*.65
 const h=readerSize+breath
 c.drawImage(readerFrameImage,-readerSize/2,-h*.978,readerSize,h)
 c.restore()
}
document.addEventListener('DOMContentLoaded',()=>{
 readerSheet.onload=()=>{if(state?.[0]===1)paint()}
 seat.onload=readerSheet.onload
 if(webAssets)seat.crossOrigin="anonymous"
 sheets[2].onload=()=>{if(stayKind()==='front'||state?.[0]===1)paint()}
 sheets[1].onload=readerSheet.onload
 if(!webAssets){loadCushion();loadReaderSheets()}
})

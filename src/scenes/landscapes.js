// Both plates use the same 800 × 450 reference, including on cards.
let framing=.5,nearView=false,panFrame=0
function landscapeBox(W,H,im,still=false,scene=state){
 const cabin=scene[0]===1,aspect=im.naturalWidth/im.naturalHeight||1672/941
 const near=still?0:(.5-framing)/(cabin?.5:.4)
 const ratio=W/H
 // A portrait close-up isolates the hearth. Wider shots can keep both subjects.
 const closeScale=cabin&&ratio<.76?Math.max(1.1,450*ratio/194):
  1+(cabin?.36:.44)*Math.min(1,Math.max(0,(ratio-.85)/.8))
 const zoom=1+near*(closeScale-1)
 const w=Math.max(W,H*aspect)*zoom,h=Math.max(H,W/aspect)*zoom
 const center=cabin?Math.min(.31,Math.max(.045,(1.8-ratio)*.48)):.5
 const focus=center*(1-near)+(cabin?0:ratio<.8?.17:.1)*near
 return {x:(W-w)*focus,y:(H-h)*(.86+.1*near),w,h}
}
function aim(){
 const {x,y,w,h}=landscapeBox(innerWidth,innerHeight,plate(state))
 view.style.backgroundSize=w+'px '+h+'px'
 view.style.backgroundPosition=x+'px '+y+'px'
 syncDuskCamera()
 const cabin=state[0]===1
 look.hidden=false
 const label=nearView?'回到远景':(cabin?'靠近炉火':'走到廊下')
 look.classList.toggle('returning',nearView)
 if(look.textContent!==label)look.dataset.hint=look.textContent=label
}
function resetLook(){
 resetGuest()
 resetReader()
 cancelAnimationFrame(panFrame)
 nearView=false;framing=.5
 look.hidden=true
}
function shiftLook(){
 cancelAnimationFrame(panFrame)
 nearView=!nearView
 const from=framing,to=nearView?(state[0]===1?0:.1):.5,start=performance.now()
 function step(now){
  if(!state?.[0])return
  const u=reduce?1:Math.max(0,Math.min(1,(now-start)/680))
  framing=from+(to-from)*u*u*(3-2*u)
  aim();paint()
  if(u<1)panFrame=requestAnimationFrame(step)
 }
 step(start)
}
function outside(c,cabin){
 c.beginPath()
 if(cabin){
  // Separate panes, leaving the mullions, basket, vase and couch dry.
  c.moveTo(184,122);c.lineTo(312,52);c.lineTo(312,332);c.lineTo(198,331);c.lineTo(198,302);c.lineTo(184,286);c.closePath()
  c.moveTo(336,39);c.lineTo(411,0);c.lineTo(659,0);c.lineTo(659,282)
  c.lineTo(649,310);c.lineTo(598,316);c.lineTo(591,334);c.lineTo(554,334)
  c.lineTo(551,319);c.lineTo(507,316);c.lineTo(507,334);c.lineTo(336,332);c.closePath()
  c.moveTo(689,0);c.lineTo(800,0);c.lineTo(800,254);c.lineTo(754,249);c.lineTo(726,282);c.lineTo(689,282);c.closePath()
 }else{
  c.moveTo(322,0);c.lineTo(800,0);c.lineTo(800,450);c.lineTo(254,450)
  c.lineTo(276,369);c.lineTo(278,307);c.lineTo(224,272);c.lineTo(224,112);c.lineTo(330,124);c.closePath()
 }
 c.clip()
}
function pool(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,'transparent')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function firePulse(t){return .52+.2*Math.sin(t*5)+.14*Math.sin(t*8.3)+.1*Math.sin(t*14.7)}
function hearth(c,t,night,flare,first){
 const pulse=firePulse(t)+.19*flare
 c.save();c.globalCompositeOperation='screen'
 c.globalAlpha=(.45+.35*night)*pulse
 pool(c,34,314,205,'#ff802b');pool(c,497,374,57,'#ffac44');pool(c,35,121,32,'#ffa441')
 c.globalAlpha=.24*pulse
 pool(c,185,390,174,'#fc8321')
 // Portrait crops can see the firelight without seeing the fireplace.
 if(first>89){c.restore();return}
 c.beginPath();c.rect(0,240,89,114);c.clip()
 for(let j=0;j<8;j++){
  const x=j*8,y=318+Math.abs(j-4)*4,h=(18+14*flare+34*(.5+.5*Math.sin(4*t+j*5)))*(1-Math.abs(x-30)/65)
  const sway=5*Math.sin(t*4.6+j)
  const flame=c.createLinearGradient(x,y,x,y-h)
  flame.addColorStop(0,'#fffbc800');flame.addColorStop(.26,'#fff5bc');flame.addColorStop(.58,'#ffae3d');flame.addColorStop(1,'#f5480900')
  c.globalAlpha=.66;c.fillStyle=flame;c.beginPath();c.moveTo(x-7,y)
  c.bezierCurveTo(x-10,y-h*.45,x+sway,y-h*.5,x+sway*2,y-h)
  c.quadraticCurveTo(x+10,y-h*.3,x+6,y);c.quadraticCurveTo(x,y+4,x-7,y);c.fill()
 }
 c.restore()
}
function garden(c,t,night,clear,breeze){
 c.save()
 if(night<1&&clear&&porchSeason!=='winter'){
  c.globalCompositeOperation='screen';c.globalAlpha=clear*(1-night)*(.28+.07*Math.sin(t*.8))
  pool(c,619,85,108,'#ffce65')
  c.globalCompositeOperation='source-over'
  // Soft-edged leaf clusters drift across the existing sun patches.
  c.save();c.translate(0,280);c.scale(1,.44)
  for(const [a,b,z] of parts.slice(0,72)){
   const x=294+a*416+Math.sin(t*1.1+b*10)*9+breeze*(6+8*z),y=105+b*295+Math.sin(t*.73+a*8)*5
   pool(c,x,y,12+z*24,'#392910a0')
  }
  c.restore()
 }
 if(night){
  c.globalCompositeOperation='screen'
  c.globalAlpha=night;pool(c,127,95,94,'#ffac4824')

  if(clear&&porchSeason==='summer')for(const [x,y,z] of parts.slice(0,19)){
   c.globalAlpha=clear*night*Math.max(0,Math.sin(t*(.8+z)+57*x))**3
   const a=310+480*x+10*Math.sin(t*.7+y*65),b=247+110*y+6*Math.cos(t*.65+x*90)
   pool(c,a,b,5,'#ffeb7580');c.fillStyle='#fff6ac';c.fillRect(a,b,1.4,1.4)
  }
 }
 c.restore()
}
function landscapeTint(i,n,w){
 if(n)return ['transparent','transparent']
 return w===1?['#10234062','#11233a36']:w===2?['#26395438','#30486514']:['transparent','transparent']
}
// Drops collect under the tile lip, then hit the paving beside the chair.
function porchRain(c,t,rain,first,last){
 c.save()
 porchDrips(c,t,rain,first,last)
 porchSplashes(c,t,rain,first,last)
 c.restore()
}
function porchDrips(c,t,rain,first,last){
 for(const [a,b,end,rate] of [[289,121,394,.61],[298,122,370,.79],[312,123,409,.53],[319,124,386,.91]]){
  if(a<first-12||a>last+12)continue
  const phase=(t*rate+a*.37)%1
  if(phase<.68){
   const f=Math.max(0,(phase-.3)/.38),r=.45+.75*Math.min(1,phase/.3)
   const x=a-4*f,y=b+(end-b)*f*f
   c.globalAlpha=rain*(.2+.25*f)
   c.fillStyle='#dbefff';c.beginPath();c.ellipse(x,y,r*.78,r*(1+2.2*f),.07,0,7);c.fill()
  }else rainImpact(c,a-4,end,.16+.84*(phase-.68)/.32,8,rain)
 }
}
function porchSplashes(c,t,rain,first,last){
 for(let i=0;i<54;i++){
  const [a,b,z]=parts[i],x=430+a*366,y=380+27*a+b*43
  if(x>=first&&x<=last)rainImpact(c,x,y,(t*(.9+.6*z)+b)%1,2+4*b,rain*.66)
 }
}
function landscapeFrame(c,W,H,t,still=false,scene=state,clean=false){
 const [i,n,w]=scene,im=plate(scene),cabin=i===1
 const box=landscapeBox(W,H,im,still,scene)
 c.save();c.translate(box.x,box.y);c.scale(box.w/800,box.h/450)
 const exposure=still?n:nightLevel()
 const first=-box.x*800/box.w-6,last=(W-box.x)*800/box.w+6
 const levels=still?weatherTarget(w):weatherLevels
 if(still)c.drawImage(im,0,0,800,450)
 for(let kind=1;kind<=2;kind++){
  if(!levels[kind]||exposure===1)continue
  const g=c.createLinearGradient(0,0,0,450)
  landscapeTint(i,0,kind).forEach((color,k)=>g.addColorStop(k,color))
  c.globalAlpha=levels[kind]*(1-exposure)
  c.fillStyle=g;c.fillRect(0,0,800,450)
 }
 c.globalAlpha=1
 const swell=!still&&!reduce&&bus?.swell?bus.swell():0
 if(cabin){
  hearth(c,t,exposure,swell,first)
  // The last vine starts at 160, with room for its sway and leaf tips.
  if(first<176)cabinDetails(c,t,exposure>.5)
 }
 else{
  if(n&&(still||!view.querySelector('.dusk')))porchLamp(c,t,im,swell)
  garden(c,t,exposure,levels[0]*(still?1:1-(localSession?.shade||0)),swell)
 }
 c.save();outside(c,cabin)
 if(!still&&localSession?.shade)localSession.drawSky(c,0,0,800,cabin?342:450)
 for(let w=1;w<=2;w++){
  if(!levels[w])continue
  c.globalAlpha=levels[w]*(1-exposure)
  c.fillStyle=w===1?'#32486338':'#bdd9ee24';c.fillRect(0,0,800,450)
  c.globalAlpha=levels[w]*exposure
  c.fillStyle='#1b38501a';c.fillRect(0,0,800,450)
  c.globalAlpha=1
  if(w===1){
   fallingRain(c,800,450,t,levels[1]*(cabin?.72:1),parts.length,first,last)
   if(cabin)glassRain(c,t,levels[1],184,0,616,336,first,last,im,800,450)
   else porchRain(c,t,levels[1],first,last)
  }else fallingSnow(c,800,450,t,levels[2],exposure,first,last)
 }
 c.restore()
 if(!cabin&&!still&&!clean)drawGuest(c,2,t,box.x,box.y,box.w/800,box.h/450)
 if(cabin&&!still&&!clean)drawReader(c,box,t,exposure)
 c.restore()
}

// One source per recording. Weather and daylight set gains even while decoding.
function recordedBed(out,key,strip,level=0,to=out,pan=0){
 const ctx=out.context,g=ctx.createGain(),p=ctx.createStereoPanner()
 g.gain.value=level;p.pan.value=pan
 g.connect(p).connect(to)
 const ready=fieldLibrary().track(key).then(buffer=>{
  if(bus!==out)return
  const src=ctx.createBufferSource()
  src.buffer=buffer;src.loop=true;src.loopStart=2
  if(key==='street')out.traffic=src
  src.connect(g)
  const variation=soundCurve(src,5)
  soundDepth(variation,src.playbackRate,.008)
  src.start(0,2+Math.random()*(buffer.duration-2))
  out.sources.push(src)
 }).catch(()=>{if(bus===out)out.failed=true})
 out.ready=Promise.all([out.ready,ready])
 return g
}
function landscapeAudio(out,i,w,night){
 const cabin=i===1,season=cabin?null:porchSeason
 const tracksForScene=landscapeTracks(cabin,season)
 if(!cabin)out.season=season
 out.insects=season==='summer'
 const voices={}
 const pan={fjordWind:.35,hearthNear:-.42,hearthFar:-.18,porchRustle:.38,drops:-.37,insectFar:.27}
 for(const [strip,key] of Object.entries(tracksForScene))
  voices[strip]=recordedBed(out,key,strip,0,out,pan[strip]||0).gain
 // The picture follows a slow breeze or fire flare. The recording keeps
 // its own short-term dynamics, including pauses between calls.
 const span=cabin?2.8:5.4
 let start=-Infinity
 out.swell=()=>{
  const u=(audio.currentTime-start)/span
  return u>0&&u<1?Math.sin(Math.PI*u)**2:0
 }
 function accent(){
  if(bus!==out)return
  start=audio.currentTime-.1
  out.jobs=[setTimeout(accent,23000+Math.random()*43000)]
 }
 out.jobs=[setTimeout(accent,9000+Math.random()*9000)]
 out.mix=(weather,dark,levels=weatherTarget(weather))=>{
  const [clear,wet,snow]=levels,changed=dark!==night
  w=weather;night=dark;out.key=i+'-'+w
  const summer=season==='summer',spring=season==='spring',winter=season==='winter'
  const breeze=summer?(dark?.04:.09):spring?(dark?.18:.15):winter?.16:dark?.21:.32
  // The summer night cricket stem is preprocessed. Keep distant frogs independent.
  const foliage=summer&&dark?.5:1
  const gains=cabin?{
   fjordWind:.053+.052*snow,fjordRustle:.15*snow,roofRain:.25*wet,hearthNear:.31,hearthFar:.14
  }:{
   porchWind:breeze*foliage*clear+.062*wet,porchRustle:(winter?.025:summer&&!dark?.018:.16)*foliage*clear,
   gardenRain:.32*wet,drops:.052*wet,snowfall:.39*snow,
   garden:dark?0:.31*clear,cicadas:dark?0:.32*clear,insectNear:dark?0:.125*clear,
   chirp:dark?.49*clear:0,insectFar:dark?.114*clear:0
  }
  for(const [name,param] of Object.entries(voices))
   lightGain(param,gains[name],audio.currentTime,.16,changed)
 }
 out.mix(w,night)
}

// The hook stays fixed. A slow draft drives the pendant and its pool of light.
function porchLamp(c,t,im,swell){
 if(!im.naturalWidth)return
 const a=.017*swell+.026*Math.sin(1.58*t)+.011*Math.sin(2.23*t+.5)
 const luminance=.5+.24*Math.sin(2.1*t)+.12*Math.sin(5.8*t)+.06*Math.sin(9.1*t)
 c.save()
 c.translate(128,25);c.rotate(a);c.translate(-128,-25)
 c.beginPath();c.moveTo(122,25);c.lineTo(134,25);c.lineTo(134,62)
 c.bezierCurveTo(178,72,169,131,127,131)
 c.bezierCurveTo(83,131,83,70,122,62);c.closePath();c.clip()
 c.drawImage(im,0,0,800,450)
 c.globalCompositeOperation='multiply';c.globalAlpha=.28*(1-luminance)
 c.fillStyle='#8c4a24';c.fillRect(83,61,93,74)
 c.restore()
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=luminance*.45
 pool(c,127-74*a,97,47,'#ffac36aa')
 pool(c,112-160*a,159,126,'#ff943750')
 c.restore()
}
function cabinDetails(c,t,night){
 cabinLantern(c,t)
 cabinVines(c,t,night)
}
function cabinLantern(c,t){
 c.save()
 // Small wick flame and its lantern glass use a different clock from the logs.
 const flutter=.5+.21*Math.sin(11*t)+.18*Math.sin(6.7*t)+.08*Math.sin(17.5*t)
 c.globalCompositeOperation='screen'
 c.globalAlpha=.36+flutter*.58
 pool(c,35,118,17,'#ff9518ae')
 const tip=34+1.8*Math.sin(7*t),top=116-flutter*8
 c.fillStyle='#ffeb91';c.beginPath();c.moveTo(33,122)
 c.quadraticCurveTo(30,119,tip,top);c.quadraticCurveTo(40,120,36,122);c.fill()
 c.globalAlpha=.14+flutter*.14;pool(c,38,130,36,'#ff8d1c')
 c.restore()
}
function cabinVines(c,t,night){
 // Trailing vines bend cumulatively from the hanging tips of the plant.
 for(const [x,y,count,phase] of [[127,163,6,0],[147,200,8,1.1],[160,174,6,2.7]]){
  c.save();c.translate(x,y)
  for(let k=0;k<count;k++){
   c.rotate(.025*Math.sin(1.63*t+phase-k*.21)+.013*Math.sin(2.7*t+k))
   c.strokeStyle='#48361c';c.lineWidth=.65;c.beginPath();c.moveTo(0,0);c.lineTo(0,7);c.stroke()
   c.translate(0,7);c.save();c.scale(k%2?1:-1,1)
   c.rotate(.13*Math.sin(2.4*t+phase+k))
   const leaf=c.createLinearGradient(0,0,5,4)
   leaf.addColorStop(0,night?'#80551b':'#72712e');leaf.addColorStop(1,night?'#32250d':'#29331a')
   c.fillStyle=leaf;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(7,-3,5,8)
   c.quadraticCurveTo(0,6,0,0);c.fill();c.restore()
  }
  c.restore()
 }
}

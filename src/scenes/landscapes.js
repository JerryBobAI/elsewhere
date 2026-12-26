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
function hearth(c,t,night,flare){
 const pulse=firePulse(t)+.19*flare
 c.save();c.globalCompositeOperation='screen'
 c.globalAlpha=(.45+.35*night)*pulse
 pool(c,34,314,205,'#ff802b');pool(c,497,374,57,'#ffac44');pool(c,35,121,32,'#ffa441')
 c.globalAlpha=.24*pulse
 pool(c,185,390,174,'#fc8321')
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
 if(night<1&&clear){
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

  if(clear)for(const [x,y,z] of parts.slice(0,19)){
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
function landscapeFrame(c,W,H,t,still=false,scene=state){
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
 if(cabin){hearth(c,t,exposure,swell);cabinDetails(c,t,exposure>.5)}
 else{
  if(n&&(still||!view.querySelector('.dusk')))porchLamp(c,t,im,swell)
  garden(c,t,exposure,levels[0],swell)
 }
 c.save();outside(c,cabin)
 for(let w=1;w<=2;w++){
  if(!levels[w])continue
  c.globalAlpha=levels[w]*(1-exposure)
  c.fillStyle=w===1?'#32486338':'#bdd9ee24';c.fillRect(0,0,800,450)
  c.globalAlpha=levels[w]*exposure
  c.fillStyle='#1b38501a';c.fillRect(0,0,800,450)
  c.globalAlpha=levels[w]
  for(const [a,b,z] of parts){
   const rain=w===1
   const x=a*800+Math.sin(t*(rain?.53:.74)+b*28)*(rain?8:15)
   if(x<first||x>last)continue
   const y=(b*470+t*(rain?322:29)*(.5+z))%470-10
   c.fillStyle='rgba(231,244,255,'+((rain?.26:.86)*z)+')'
   if(rain){c.save();c.translate(x,y);c.rotate(.13);c.fillRect(0,0,.46+z*.35,5+z*9);c.restore()}
   else{c.beginPath();c.arc(x,y,.32+1.5*z*z,0,7);c.fill()}
  }
 }
 c.restore()
 if(!cabin&&!still)drawGuest(c,2,t,box.x,box.y,box.w/800,box.h/450)
 if(cabin&&!still)drawReader(c,box,t,exposure)
 c.restore()
}

// Keep the bed running while weather and insect activity crossfade.
function landscapeAudio(out,i,w,night){
 const cabin=i===1
 // A log flares on the left, or a breeze crosses the porch from the right.
 // Share an audio clock with the drawing, without starting another timer.
 const accent=audio.createGain(),panorama=audio.createStereoPanner()
 panorama.pan.value=cabin?-.51:.68
 accent.connect(panorama).connect(out)
 let start=-Infinity,next=audio.currentTime+9+Math.random()*9
 const span=cabin?2.8:5.4
 out.swell=()=>{
  const u=(audio.currentTime-start)/span
  return u>0&&u<1?Math.sin(Math.PI*u)**2:0
 }
 function scheduleAccent(){
  const now=audio.currentTime
  if(now<next)return
  next=now+23+Math.random()*43
  start=now
  const curve=Float32Array.from({length:33},(_,k)=>1+(cabin?.32:.85)*Math.sin(Math.PI*k/32)**2)
  accent.gain.setValueCurveAtTime(curve,now,span)
  if(!cabin){
   panorama.pan.setValueAtTime(.68,now)
   panorama.pan.linearRampToValueAtTime(-.55,now+span)
   panorama.pan.linearRampToValueAtTime(.68,next)
  }
 }
 function bed(hz,q,pan,rate,depth,destination=out){
  const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),p=audio.createStereoPanner()
  const mod=audio.createGain(),m=audio.createOscillator(),d=audio.createGain()
  s.buffer=noise;s.loop=true;s.playbackRate.value=.88+.24*Math.random()
  f.type='bandpass';f.frequency.value=hz;f.Q.value=q;p.pan.value=pan
  g.gain.value=0;m.frequency.value=rate;d.gain.value=depth
  m.connect(d).connect(mod.gain);s.connect(f).connect(mod).connect(g).connect(p).connect(destination)
  m.start();s.start(0,Math.random()*8);out.sources.push(s,m)
  return level=>g.gain.setTargetAtTime(level,audio.currentTime,.32)
 }
 const wind=bed(cabin?145:530,1,.35,.087,.45)
 const rustle=bed(cabin?340:1830,1,cabin?-.36:0,.16,.53,cabin?out:accent)
 const rain=bed(cabin?1200:2540,.85,.27,.19,.21)
 const close=bed(cabin?148:4010,cabin?1:9,cabin?0:-.59,cabin?.51:14,cabin?.25:.8,cabin?accent:out)
 const far=bed(cabin?470:3310,cabin?1.4:13,.6,cabin?.13:19,.62)
 const cicadas=cabin?null:audio.createGain()
 if(cicadas)cicadas.connect(out)
 out.mix=(weather,dark,levels=weatherTarget(weather))=>{
  const [clear,wet,snow]=levels
  // Fade the current phrase as soon as rain, snow or darkness arrives.
  if(cicadas){
   cicadas.gain.setTargetAtTime(dark?0:clear,audio.currentTime,.16)
   if(out.jobs&&(weather!==w||dark!==night)){
    out.jobs.forEach(clearTimeout)
    out.jobs=[setTimeout(event,320)]
   }
  }
  w=weather;night=dark;out.key=i+'-'+w
  wind((cabin?.042:.077)*(1+.35*snow))
  rustle(cabin?.006:night?.014:.026)
  rain(wet*(cabin?.023:.11))
  close(cabin ? .214 : night ? .006*(1-snow) : .013*wet+.012*clear)
  far(cabin ? .046 : night ? .026*(1-snow) : .009*wet+.017*clear)
 }
 out.mix(w,night)
 function event(){
  if(out!==bus)return
  scheduleAccent()
  const drip=w===1&&(!cabin||Math.random()<.21)
  // Daytime cicadas emerge in short, uneven phrases on either side of the porch.
  if(!cabin&&!w&&!night){
   const t=audio.currentTime,d=1.2+Math.random()*1.8
   const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),p=audio.createStereoPanner()
   s.buffer=noise;f.type='bandpass';f.Q.value=23;p.pan.value=Math.random()*1.3-.65
   const hz=3500+Math.random()*760
   f.frequency.setValueAtTime(hz,t);f.frequency.linearRampToValueAtTime(hz*1.06,t+d*.72)
   const period=.042+Math.random()*.022
   g.gain.value=0
   for(let a=0;a+period<d;a+=period){
    const level=.12*Math.sin(Math.PI*a/d)**1.4
    g.gain.linearRampToValueAtTime(level,t+a+period*.3)
    g.gain.linearRampToValueAtTime(level*.18,t+a+period)
   }
   g.gain.linearRampToValueAtTime(0,t+d)
   s.connect(f).connect(g).connect(p).connect(cicadas);s.start(t,Math.random()*5,d)
   out.sources.push(s);s.onended=()=>out.sources=out.sources.filter(x=>x!==s)
   out.jobs=[setTimeout(event,(d+.45+Math.random()*1.9)*1000)]
   return
  }
  if(cabin||drip||(!w&&night)){
   const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),p=audio.createStereoPanner()
   const t=audio.currentTime,d=drip?.093:cabin?.018+Math.random()**2*.074:.24
   s.buffer=noise;f.type='bandpass';f.frequency.value=drip?1200+1700*Math.random():cabin?650+Math.random()**2*3200:3180
   f.Q.value=drip?3:cabin?1.3:26;p.pan.value=drip?Math.random()*1.4-.7:cabin?-.56+Math.random()*.27:Math.random()-.5
   g.gain.setValueAtTime(0,t);const amplitude=cabin&&!drip ? .081+.315*Math.random()**2 : (.042+Math.random()*.05)*(state?.[0]===i?weatherLevels[drip?1:0]:1)
   g.gain.linearRampToValueAtTime(amplitude,t+(drip||cabin?.001:.055))
   g.gain.exponentialRampToValueAtTime(.0001,t+d)
   s.connect(f).connect(g).connect(p).connect(out);s.start(t,Math.random()*8,d)
   out.sources.push(s);s.onended=()=>out.sources=out.sources.filter(x=>x!==s)
  }
  const delay=cabin?22+Math.random()**2*363:(w===1?110:860)*(.45+Math.random()*2.6)
  out.jobs=[setTimeout(event,delay)]
 }
 event()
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

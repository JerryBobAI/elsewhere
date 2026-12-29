// Coordinates below are measured on a 520 × 293 reference plate.
const dayPlate=featuredPlate("../assets/images/scenes/tokyo-day.png")
const nightPlates=[null,featuredPlate("../assets/images/scenes/fjord-night.png"),featuredPlate("../assets/images/scenes/jiangnan-night.png")]
// Only the selected season's full plates are requested by the web player.
const porchWinter=["../../assets/images/winter/jiangnan-day.webp","../../assets/images/winter/jiangnan-night.webp"]
const winterPorchImages=porchWinter.map(()=>sceneImage())
const featuredSeasons=[
 {
  spring:["../assets/images/seasons/tokyo-spring-day.webp","../assets/images/seasons/tokyo-spring-night.webp"],
  autumn:["../assets/images/seasons/tokyo-autumn-day.webp","../assets/images/seasons/tokyo-autumn-night.webp"],
  winter:["../assets/images/seasons/tokyo-winter-day.webp","../assets/images/seasons/tokyo-winter-night.webp"]
 },
 {
  spring:["../assets/images/seasons/fjord-spring-day.webp","../assets/images/seasons/fjord-spring-night.webp"],
  summer:["../assets/images/seasons/fjord-summer-day.webp","../assets/images/seasons/fjord-summer-night.webp"],
  autumn:["../assets/images/seasons/fjord-autumn-day.webp","../assets/images/seasons/fjord-autumn-night.webp"]
 },
 {
  spring:["../assets/images/seasons/jiangnan-spring-day.webp","../assets/images/seasons/jiangnan-spring-night.webp"],
  autumn:["../assets/images/seasons/jiangnan-autumn-day.webp","../assets/images/seasons/jiangnan-autumn-night.webp"]
 }
]
const seasonalImages=new Map()
let porchSeason
function refreshPorch(){
 const row=data[2]
 const season=seasonAt(row[3],row[2])
 if(porchSeason===season)return
 porchSeason=season
 row[0]={winter:'江南冬日',summer:'江南夏日',spring:'江南春日',autumn:'江南秋日'}[season]||'江南廊下'
 row[1]=season==='summer'?'中国 · 蝉鸣与微风':'中国 · 田野与微风'
 const item=$('row2')
 if(item){
  const label=item.querySelector('span')
  label.firstChild.data=row[0]
  label.querySelector('em').textContent=row[1]
  item.querySelector('img').src=porchPreview()
 }
}
function porchPreview(){
 return porchSeason==='winter'?"../../assets/images/winter/jiangnan-day-small.webp":webAssets?.previews[2]||files[2]
}
function featuredSource(s){
 const season=typeof localSession==='undefined'?undefined:localSession?.featuredSeason?.(s[0])
 return featuredSeasons[s[0]]?.[season]?.[s[1]]
}
function plate(s){
 const source=featuredSource(s)
 if(source){
  let im=seasonalImages.get(source)
  if(!im){
   im=sceneImage()
   seasonalImages.set(source,im)
   // Limit decoded plates to one day/night pair. A late load cannot change the current view.
   if(seasonalImages.size>2)seasonalImages.delete(seasonalImages.keys().next().value)
   im.onload=im.onerror=()=>{
    if(state&&featuredSource(state)===source&&seasonalImages.get(source)===im){
     if(!im.naturalWidth){
      clearDusk()
      render()
      return
     }
     if(!state[0])positionWindow()
     else aim()
     paint()
    }
   }
   im.src=plateSource(source)
  }
  if(!im.complete||im.naturalWidth)return im
 }
 if(s[0]===2&&porchSeason==='winter'){
  const im=winterPorchImages[s[1]]
  if(!im.src)im.src=porchWinter[s[1]]
  return im
 }
 const im=s[0]===0?(s[1]?images[0]:dayPlate):(s[1]?nightPlates[s[0]]:images[s[0]])
 if(im&&!im.src&&im.dataset.source)im.src=im.dataset.source
 return im
}
// @recipient
const hasWindow=i=>i===0||i===3||i===4&&(!!state?.[7]&&!roomViews[state[7]].outside||typeof isProvence==='function'&&isProvence(state)&&!state[8])
const aperture=()=>hasWindow(state?.[0])?(state[3]||0)/100:0
const samples=new Map()
function decode(url){
 if(!samples.has(url))samples.set(url,fetch(url).then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)).catch(error=>{
  samples.delete(url)
  throw error
 }))
 return samples.get(url)
}
function tune(v=aperture()){
 if(bus?.roomTune)return bus.roomTune(v)
 if(!bus?.glass)return
 const t=audio.currentTime
 bus.glass.frequency.setTargetAtTime(1550+14500*v*v,t,.055)
 bus.street.gain.setTargetAtTime(.6+.55*v,t,.055)
 bus.near.gain.setTargetAtTime((bus.rainLevel??Number(bus.key.endsWith('-1')))*.42*(1-v),t,.055)
}
async function windowAudio(out,weather,home=false){
 const glass=out.glass=audio.createBiquadFilter(),street=out.street=audio.createGain(),near=out.near=audio.createGain()
 glass.Q.value=-3;glass.connect(street).connect(out);near.connect(out)
 near.gain.value=0
 out.rain=audio.createGain();out.rain.connect(glass)
 out.rain.gain.value=weather===1?1:0
 tune()
 function later(task,delay){
  const id=setTimeout(()=>{out.jobs=out.jobs.filter(j=>j!==id);task()},delay)
  out.jobs.push(id)
 }
 function voice(buffer,pan,destination,level){
  let src=audio.createBufferSource(),p=audio.createStereoPanner(),g=audio.createGain()
  src.buffer=buffer;p.pan.value=pan;g.gain.value=level
  src.connect(level===0?livingLayer('rain',src,p):p)
  p.connect(g).connect(destination)
  out.sources.push(src)
  return {src,p,g}
 }
 // The shared library blends the tail into the first two seconds once.
 // Keep each layer running on the audio clock even if page timers stall.
 out.ready=fieldLibrary().track('rain').then(buffer=>{
  if(out!==bus)return
  const start=audio.currentTime
  function rain(pan,to,gain,rate){
   const {src,g}=voice(buffer,pan,to,0)
   src.loop=true;src.loopStart=2
   src.playbackRate.value=rate
   g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(gain,start+1)
   src.start(start,2+Math.random()*(buffer.duration-2))
  }
  // Leave the pane audible while keeping open-window rain below a hard jump.
  rain(-.74,out.rain,.31,.92);rain(.74,out.rain,.31,1.035);rain(-.25,near,.34,1.16)
 }).catch(()=>{out.failed=true;if(out===bus&&out.key==='0-1')notify('雨声载入失败，请重新播放')})
 if(home)return
 const buffer=await decode(tracks.rail).catch(()=>null)
 if(!buffer||out!==bus)return
 function pass(){
  if(out!==bus)return
  let {src,p,g}=voice(buffer,-.48,glass,0),t=out.depart=audio.currentTime
  p.pan.setValueAtTime(-.48,t);p.pan.linearRampToValueAtTime(.9,t+15)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.32,t+5);g.gain.linearRampToValueAtTime(.85,t+11);g.gain.linearRampToValueAtTime(0,t+17)
  src.playbackRate.value=.97+.06*Math.random()
  src.start(t,.3+1.35*Math.random(),18)
  src.onended=()=>out.sources=out.sources.filter(x=>x!==src)
  later(pass,48000+Math.random()*42000)
 }
 later(pass,1600+3200*Math.random())
}
const drops=Array.from({length:1500},()=>[Math.random(),Math.random(),Math.random(),Math.random()]).sort((a,b)=>b[2]-a[2])
// The caller clips the pane. Seeds move with the sash, the refracted
// sample stays registered to the landscape behind it.
// Both the display and the clean film use the live window and weather.
function liveLayer(c){return c.canvas===fx||c.canvas.filmLayer===true}
function glassRain(c,t,rain,left,top,width,height,lo,hi,image,W,H){
 if(!rain||width<=0||height<=0||hi<=left||lo>=left+width)return
 const unit=Math.min(height/280,width/280),runs=new Map()
 const base=image||(liveLayer(c)?homeBase:null)
 const matrix=base&&!image?c.getTransform():null
 const stride=Math.max(1,Math.min(6,Math.floor(165000/(width*height))))
 c.save()
 const opacity=c.globalAlpha*rain
 for(let i=0;i<drops.length;i+=stride){
  const [a,b,z,k]=drops[i]
  let x=left+a*width,y=top+b*height,r=(.27+1.48*z**6)*unit,stretch=1
  if(x<lo-4*unit||x>hi+4*unit)continue
  const column=Math.floor(a*width/(3*unit))
  if(z>.965){
   const phase=(t*(.105+.13*k)+b)%1,f=Math.max(0,(phase-.54)/.46)
   const travel=(height*(1-k)+6*unit)*f*f
   y=top+k*height+travel
   x+=unit*(.6*Math.sin(y*.19/unit+a*12)+.32*Math.sin(y*.41/unit))
   r*=Math.min(1,phase*7)*(1+.4*f)
   stretch+=.65*f
   if(f>0){
    const len=Math.min(travel,unit*(5+24*f))
    runs.set(column,[y,len])
    c.globalAlpha=opacity*.105;c.strokeStyle='#d8ebff';c.lineWidth=r*.4
    c.beginPath();c.moveTo(x,y)
    for(let j=3*unit;j<len;j+=3*unit)c.lineTo(left+a*width+.6*unit*Math.sin((y-j)*.19/unit+a*12),y-j)
    c.stroke()
   }
  }else{
   const sweep=runs.get(column)
   if(sweep&&y<sweep[0]&&y>sweep[0]-sweep[1])continue
  }
  if(r<=0)continue
  const ry=r*1.18*stretch
  c.globalAlpha=opacity
  if(r>unit*.89&&base?.width&&base.height){
   const sx=matrix?(matrix.a*x+matrix.e)*base.width/c.canvas.width:x*base.width/W
   const sy=matrix?(matrix.d*y+matrix.f)*base.height/c.canvas.height:y*base.height/H
   const span=unit*9*(matrix?matrix.a*base.width/c.canvas.width:base.width/W)
   c.save();c.beginPath();c.ellipse(x,y,r,ry,0,0,7);c.clip()
   c.translate(x,y);c.scale(-1,-1)
   c.drawImage(base,sx-span,sy-span,2*span,2*span,-r,-ry,2*r,2*ry);c.restore()
  }
  c.fillStyle='#06132788';c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI);c.fill()
  c.fillStyle='#e0f4ffab';c.fillRect(x-r*.5,y-ry*.7,r*.87,.38*unit)
 }
 c.restore()
}
// Coordinates measured at both ends of the rail on the two 520 × 293 plates.
// Weather stops at the glass. The stile seats inside the dark channel below it.
const sillY=x=>216+(x-136)*.161
function trainTime(){
 return bus?.depart?audio.currentTime-bus.depart:Infinity
}
function tokyoFrame(c,W,H,t,live=false,scene=state){
 const im=plate(scene)
 if(!im.naturalWidth)return
 const {scale,scaleY,x,y,edge,railWidth}=windowGeometry(W,H,im,live,(scene[3]||0)/100)
 c.save();c.translate(x,y);c.scale(scale,scaleY)
 c.save();c.beginPath();c.moveTo(136,0);c.lineTo(486,0)
 c.lineTo(486,sillY(486));c.lineTo(136,sillY(136));c.closePath();c.clip()
 const visibleLeft=-x/scale-5,visibleRight=(W-x)/scale+5
 const n=scene[1],levels=live?weatherLevels:weatherTarget(scene[2])
 if(!reduce){
  const time=trainTime()
  if(time<18)trainFrame(c,time,n,im)
 }
 if(n){c.fillStyle='rgba(255,72,32,'+(.38+.3*Math.sin(t*3))+')';c.beginPath();c.arc(407,9,1.2,0,7);c.fill()}
 if(live&&localSession?.shade)localSession.drawSky(c,136,0,352,280)
 c.save();c.translate(136,0)
 if(levels[1])fallingRain(c,352,280,t,levels[1]*.49,parts.length,visibleLeft-136,visibleRight-136,.52)
 if(levels[2])fallingSnow(c,352,280,t,levels[2],n,visibleLeft-136,visibleRight-136)
 c.restore()
 c.globalAlpha=1
 c.save();c.beginPath();c.rect(edge,0,352,280);c.clip()
 c.fillStyle=n?'#7798bd0d':'#aaccee12';c.fillRect(edge,0,352,280)
 glassRain(c,t,levels[1],edge,0,351,280,visibleLeft,Math.min(490,visibleRight),im,520,293)
 c.restore()
 c.restore()
 const l=edge-railWidth/2,r=edge+railWidth/2,seat=n?1.85:2.35
 const g=c.createLinearGradient(l,0,r,0)
 const metal=n?['#121824','#77604e','#3e342f','#161d28','#090e17','#202b39']:
               ['#20262b','#90887c','#69645d','#454442','#23272a','#55595c']
 ;[0,.08,.18,.55,.9,1].forEach((pos,i)=>g.addColorStop(pos,metal[i]))
 c.beginPath();c.moveTo(l,0);c.lineTo(r,0)
 c.lineTo(r,sillY(r)+seat);c.lineTo(l,sillY(l)+seat);c.closePath()
 c.fillStyle=g;c.fill()
 c.beginPath();c.moveTo(l,sillY(l)+seat-.4);c.lineTo(r,sillY(r)+seat-.4)
 c.strokeStyle='#050912bf';c.lineWidth=.9;c.stroke()
 c.restore()
}
// Keep the entire sash travel accessible even when the plate is cropped.
function windowGeometry(W,H,im=plate(state),live=true,opening=aperture()){
 const aspect=im.naturalWidth/im.naturalHeight||520/293
 const scale=Math.max(W,H*aspect)/520,scaleY=Math.max(H,W/aspect)/293
 const x=(W-520*scale)*(live?cityFocus(W/H):.5),y=(H-293*scaleY)/2
 const left=Math.max(136,(32-x)/scale),right=Math.min(468,(W-32-x)/scale)
 return {scale,scaleY,x,y,left,right,railWidth:10,edge:left+(right-left)*opening}
}
function sashGeometry(){
 if(typeof isProvence==='function'&&isProvence(state))return manorSash(innerWidth,innerHeight,state[3])
 if(state[0]===4)return roomSash(state[7],innerWidth,innerHeight,state[3]||0)
 return state[0]===3?homeWindow(innerWidth,innerHeight):windowGeometry(innerWidth,innerHeight)
}
function positionWindow(){
 const {scale,x,edge,top,railWidth}=sashGeometry()
 grip.style.setProperty('--rail-width',railWidth*scale+'px')
 grip.style.top=top===undefined?"":top+"px"
 const value=state[3]||0
 grip.style.left=(x+edge*scale)+'px'
 grip.dataset.side=value===0?'left':value===100?'right':'middle'
 grip.setAttribute('aria-label',value?'关闭窗户':'打开窗户')
 slide.value=value;amount.textContent=value+'%'
 slide.style.setProperty('--level',value+'%')
}
let windowDrag=null,glide=0
function moveWindow(value,feedback=true){
 if(!hasWindow(state?.[0]))return
 const before=state[3]||0
 if(feedback&&value!==before){
  foley.sweep('sash',350+value*3,state[2]===1 ? .21+.001*value : .135,.12)
  if(!value||value===100){foley.rest();foley.touch(value?380:310,.32,2,.047,.12)}
 }
 if(value||state[0]===4)state[3]=value;else state.length=3
 tune();reflect();paint()
}
function stopGlide(){
 cancelAnimationFrame(glide);glide=0
 player.classList.remove('adjusting')
}
function toggleWindow(){glideWindow(state[3]?0:100,480)}
function glideWindow(to,duration){
 stopGlide()
 const start=performance.now(),from=state[3]||0
 if(from===to){remember();return}
 duration??=150+Math.abs(to-from)*2.8
 function frame(now){
  const t=reduce?1:Math.min(1,Math.max(0,(now-start)/duration))
  moveWindow(Math.round(from+(to-from)*t*t*(3-2*t)))
  if(t<1)glide=requestAnimationFrame(frame)
  else{stopGlide();remember()}
 }
 frame(start)
}
// Wait for movement before distinguishing a track tap from a drag.
function startWindowDrag(e){
 if(windowDrag||!e.isPrimary||e.button!==0)return
 stopGlide()
 const control=e.currentTarget,value=state[3]||0
 let width,target=value
 if(control===slide){
  e.preventDefault()
  slide.focus({preventScroll:true})
  const rect=slide.getBoundingClientRect(),thumb=13
  width=Math.max(1,rect.width-thumb)
  const offset=e.clientX-rect.left-thumb/2
  if(Math.abs(offset-width*value/100)>thumb/2)target=100*offset/width
 }else{
  const sash=sashGeometry()
  width=(sash.right-sash.left)*sash.scale
 }
 windowDrag={control,id:e.pointerId,x:e.clientX,value,target,width,moved:false}
 control.setPointerCapture(e.pointerId)
}
function windowPercent(value){return Math.max(0,Math.min(100,Math.round(value)))}
function dragWindow(e){
 const d=windowDrag
 if(!d||e.pointerId!==d.id)return
 const dx=e.clientX-d.x
 if(!d.moved&&Math.abs(dx)<4)return
 d.moved=true;player.classList.add('adjusting')
 moveWindow(windowPercent(d.target+100*dx/d.width))
}
function endWindowDrag(e){
 const d=windowDrag
 if(d?.id!==e.pointerId)return
 windowDrag=null;stopGlide()
 if(d.moved)remember()
 else if(d.control===slide)glideWindow(windowPercent(d.target))
 else toggleWindow()
}
function cancelDrag(){
 if(!windowDrag)return
 const d=windowDrag;windowDrag=null;stopGlide()
 foley.rest()
 moveWindow(d.value,false)
 if(d.control.hasPointerCapture(d.id))d.control.releasePointerCapture(d.id)
}
for(const control of [grip,slide]){
 control.onpointerdown=startWindowDrag
 control.onpointermove=dragWindow
 control.onpointerup=endWindowDrag
 control.onlostpointercapture=control.onpointercancel=cancelDrag
}
grip.onclick=e=>{if(!e.detail&&!windowDrag)toggleWindow()}
// Rigid cars follow the track by their two bogies. The visible near side,
// roof and cab share the same perspective at each coupling.
function trainFrame(c,time,n,im){
 function track(q){
  if(q<.28){
   const u=q/.28,v=1-u
   return [234*v*v+2*182*u*v+216*u*u,155*v*v+2*165*u*v+179*u*u]
  }
  const d=q-.28,run=250*d+155*d*d
  return [216+run,179+.416*run]
 }
 function panel(color,...pts){
  c.fillStyle=color;c.beginPath();c.moveTo(...pts[0])
  for(let j=1;j<pts.length;j++)c.lineTo(...pts[j])
  c.closePath();c.fill()
 }
 c.save()
 for(let j=6;j>=0;j--){
  const q=time/11-j*.099
  if(q<=0||q>1.09)continue
  const [a,b]=track(Math.max(0,q-.096)),[x,y]=track(q)
  const h=3.5+7.4*q,dx=h*.85,dy=-h*.34*Math.tanh((q-.215)*22)
  const side=(u,v)=>[a+(x-a)*u,b+(y-b)*u-v*(h-.63*(1-u))]
  const roof=(u,v)=>{const [l,k]=side(u,1);return [l+v*dx,k+v*dy]}
  function stripe(color,left,right,top,bottom){
   panel(color,side(left,top),side(right,top),side(right,bottom),side(left,bottom))
  }
  c.globalAlpha=Math.min(1,q*14)*(.72+.28*Math.min(1,q*1.5))
  stripe('#0e1828',0,1,1,-.06)
  stripe(n?'#72839c':'#c9d0d1',.02,.98,.99,.17)
  stripe(n?'#e49c44':'#de7c28',.02,.98,.4,.29)
  stripe('#142334',.02,.98,.87,.46)
  for(let k=0;k<10;k++){
   const u=.04+k*.094,door=k===1||k===5||k===8
   if(door)stripe(n?'#414e63':'#88949f',u,u+.087,.92,.19)
   stripe(n?((k+j)%4?'#ffe4a9':'#e2ac72'):'#365066',u+.008,u+(door?.059:.085),.82,.52)
  }
  panel(n?'#465269':'#8e9da9',roof(0,0),roof(1,0),roof(1,1),roof(0,1))
  for(const u of [.16,.59])panel(n?'#5e6b7d':'#adb7bd',roof(u,.24),roof(u+.2,.24),roof(u+.2,.76),roof(u,.76))
  if(!j){
   const front=(u,v)=>[x+dx*u,y+dy*u-h*v]
   panel('#101927',front(0,1),front(1,1),front(1,.06),front(0,.06))
   panel('#405568',front(.1,.87),front(.9,.87),front(.9,.52),front(.1,.52))
   c.save();c.shadowColor='#ffb75c';c.shadowBlur=n?7:0
   for(const u of [.16,.82]){
    c.beginPath();c.arc(...front(u,.32),h*.095,0,Math.PI*2);c.fillStyle='#fff5ce';c.fill()
   }
   c.restore()
  }
 }
 c.restore()
 // Foreground catenary pillars from the original plate occlude passing cars.
 for(const [x,y,w,h] of [[252,171,2,32],[298,185,2.1,43],[334.5,194,2.4,52],[379,206,3,52]]){
  c.drawImage(im,x*im.width/520,y*im.height/293,w*im.width/520,h*im.height/293,x,y,w,h)
 }
}
// @end-recipient
// One small, stable alpha field. Moving through it reveals different
// cloud lobes at different times without resampling the live scene.
let cloudOpening
function cloudMask(){
 if(cloudOpening)return cloudOpening
 const tile=document.createElement('canvas')
 const n=tile.width=tile.height=160
 const ctx=tile.getContext('2d'),pixels=ctx.createImageData(n,n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5)*2/n-1,y=(j+.5)*2/n-1
  let d=Math.hypot(x+.05,y-.03)
  for(let f=5;f<=80;f*=2){
   d+=(Math.sin(f*(x+.6*y)+2)*Math.cos(f*(y-.45*x))+.5*Math.sin(f*(y+x)-1))/f
  }
  pixels.data[4*(j*n+i)+3]=255*smoothPhase(.21,.76,d)
 }
 ctx.putImageData(pixels,0,0)
 cloudOpening=tile
 return cloudOpening
}

// Compose the mask and cloud once. A live CSS mask on the moving layer
// can lose tiles on consecutive frames in high-DPI Chromium.
function prepareMist(){
 const mist=$('mist'),texture=$('cloudTexture')
 const length=texture.naturalWidth||1024
 const scale=length/Math.max(innerWidth,innerHeight)
 const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale))
 const ready=texture.naturalWidth>0
 if(mist.width===w&&mist.height===h&&mist.dataset.ready===String(ready))return
 mist.width=w;mist.height=h
 const c=mist.getContext('2d')
 c.fillStyle='#637d96'
 c.fillRect(0,0,w,h)
 if(ready)c.drawImage(texture,(w-length)/2,(h-length)/2,length,length)
 c.globalCompositeOperation='destination-in'
 c.drawImage(cloudMask(),0,0,w,h)
 mist.dataset.ready=String(ready)
}

// Sample only the surrounding colours once, so thinning mist reveals
// matching tones beyond the moving frame instead of a blue rectangle.
function sceneMargin(){
 const edge=document.createElement('canvas')
 edge.className='sceneMargin'
 edge.setAttribute('aria-hidden','true')
 const W=innerWidth,H=innerHeight,k=48/Math.max(W,H)
 edge.width=Math.ceil(W*k);edge.height=Math.ceil(H*k)
 const c=edge.getContext('2d'),im=state[0]>=3?homeBase:plate(state)
 c.scale(edge.width/W,edge.height/H)
 if(!state[0]){
  const b=windowGeometry(W,H,im)
  c.drawImage(im,b.x,b.y,520*b.scale,293*b.scaleY)
 }else if(state[0]<3){
  const b=landscapeBox(W,H,im)
  c.drawImage(im,b.x,b.y,b.w,b.h)
 }else c.drawImage(im,0,0,W,H)
 c.drawImage(fx,0,0,W,H)
 view.before(edge)
 return edge
}

// The globe and the destination share one clock through the cloud crossing.
let trip=null
function flyScene(outbound,staged=false){
 const air=$('air'),skip=$('skipTrip'),body=document.body
 const [mist,far,near]=air.children
 if(!near.src)near.src=far.src
 const index=state[0],lat=index===4?state[4]:data[index][3],centerLat=index>=3?lat:43
 const target=unlocated(state)?oldPose:facing(index===4?state[5]:data[index][2],centerLat)
 const marker=index===4?pointMarker:$('pin'+index)
 // A temporary pin exists only for the approach. On the way home
 // permanent places return together, once the mist is clear.
 if(!outbound)marker.classList.add('destination')
 else if(index===4){
  markedPoint=null
  pointMarker.hidden=true
 }
 // Carry the same camera through the flight, including the part after
 // rotation stops but the globe continues to grow underneath the clouds.
 // On touch screens the destination is hidden during the approach. Keep
 // audio in the tap handler, then split GPU setup and the first effects pass.
 let needsDetail=staged&&!unlocated(state)
 let needsPaint=staged
 if(!staged&&!unlocated(state))loadDetail()
 function paintArrival(){
  needsPaint=false
  paint()
 }
 let lastTurn,margin,globeVisible=false
 // A close globe has less distance left before the clouds.
 const proximity=outbound?0:Math.min(1,Math.log(globeZoom)/Math.log(maxGlobeZoom()))
 // Only a suggested destination gets a temporary marker and a pause.
 const locate=!outbound&&markedPoint===state
 let aimMs=0
 if(locate){
  const [lon,north]=globeCenter(oldPose)
  const arc=Math.hypot((state[5]-lon+540)%360-180,lat-north)
  aimMs=520+Math.min(1,arc/180)*560
 }
 const diveAt=locate?aimMs+560:0
 const diveMs=locate?1500:outbound?1620:2000-460*proximity
 const cloudMs=outbound?0:diveMs*.10
 // Only direct geographic picks take longer to approach. At 42% of
 // diveMs the mist is opaque. Ease back to normal speed under cover.
 const direct=!outbound&&!locate&&!unlocated(state)&&(index===4||origin===marker)
 const stretch=direct?1.30:1
 const approachEnd=.42*diveMs*stretch
 const blendMs=.08*diveMs*stretch
 const delayRate=1-1/stretch
 const duration=diveAt+diveMs+cloudMs+delayRate*(approachEnd+blendMs/2)
 const start=performance.now()
 let previous=start,ms=0,located=!locate&&origin===$('pointEntry')
 foley.clear()
 // Keep frame writes local. Inheriting changing variables from body
 // would invalidate the player, dialogs and all other descendants.
 const globe=earth.style,scene=view.style
 let raf,settled=false
 function finish(){
  cancelAnimationFrame(raf)
  foley.clear()
  if(needsPaint)paintArrival()
  trip=null
  margin?.remove()
  marker.classList.remove("destination")
  air.hidden=true
  skip.onclick=null
  skip.style.removeProperty("opacity")
  skip.style.removeProperty("pointer-events")
  if(outbound){
   releaseDetail()
   leavePlace()
  }
  else{
   pose=target
   if(lastTurn!==1)draw()
   if(bus)bus.gain.setTargetAtTime(1,audio.currentTime,.08)
  }
  // Commit the endpoint before restoring the normal page transitions.
  body.classList.replace('flying','settling')
  void view.offsetWidth
  body.classList.remove('settling')
  if(!outbound)revealPlayer()
  for(const key of ['feather','city','street'])scene.removeProperty('--'+key)
  for(const key of ['dx','dy','zoom'])globe.removeProperty('--'+key)
  globePage.style.removeProperty('--labels')
  marker.style.removeProperty('--target')
  marker.style.removeProperty('--counter')
  if(locate)marker.style.removeProperty('--pulse')
 }
 trip={finish}
 player.inert=true
 cancelAnimationFrame(panTokyo)
 body.classList.remove('panning')
 body.classList.add('flying')
 air.hidden=false
 skip.onclick=finish
 function frameAt(now){
  if(!trip.layout){
   prepareMist()
   const rect=earth.offsetParent.getBoundingClientRect()
   trip.layout={w:innerWidth,h:innerHeight,size:earth.offsetWidth,
    cx:rect.left+earth.offsetLeft,cy:rect.top+earth.offsetTop}
  }
  const {w,h,size,cx,cy}=trip.layout
  // A missed display frame must not fast-forward both the cloud cover
  // and the globe underneath it. Keep one shared clock, and discard the
  // excess during the crossing and location cue. A normal 30 Hz frame still fits.
  const step=Math.max(0,now-previous)
  previous=Math.max(previous,now)
  // Bound the inbound handoff too. A late GPU upload or first paint
  // should not jump straight past the mist or skip the destination reveal.
  const crossing=outbound?ms<1060&&ms+step>280:
   ms<duration-.10*diveMs&&ms+step>diveAt+.30*diveMs&&
   (step>=120||mobileViewport.matches&&trip.obscured===false)
  // A delayed first paint must not consume the entire location cue.
  ms+=crossing?Math.min(34,step):ms<diveAt?Math.min(80,step):step
  if(ms>=duration)return finish()
  const elapsed=ms/duration
  // Shorten only the departure. After 700 ms the remaining globe flight
  // follows the same timeline as before, including the overview bounce.
  const departure=(ms+230*(1-Math.max(0,1-ms/700)**2))/1850
  let descent=Math.max(0,ms-diveAt)
  if(direct){
   // Integrate the linear speed ramp so the camera never jumps or stops.
   const blend=Math.min(blendMs,Math.max(0,descent-approachEnd))
   descent-=delayRate*(Math.min(descent,approachEnd)+blend*(1-blend/(2*blendMs)))
  }
  const dive=descent-cloudMs*smoothPhase(.30,.91,descent/diveMs)
  const lead=outbound?departure:dive/diveMs*(1-(locate?1:.55-.35*proximity)*Math.max(0,1-dive/170)**3)
  const progress=lead+(outbound ? .22 : .46+.18*proximity)*lead*(1-lead)
  const t=outbound?1-progress:progress
  if(needsDetail&&ms>=48){
   needsDetail=false
   loadDetail()
  }else if(needsPaint&&ms>=120)paintArrival()
  if(needsPaint&&t>=.47)paintArrival()
  trip.obscured=t<.47
  trip.hidePins=t>=(outbound ? .15 : .39)
  const ease=(a,b,at=t)=>smoothPhase(a,b,at)
  // UI follows elapsed time in both directions, before the next view takes focus.
  const visibility=ease(.025,.205,elapsed)*(1-ease(.755,.955,elapsed))
  skip.style.opacity=visibility
  skip.style.pointerEvents=visibility>.06?'auto':'none'
  // Scale the entire live scene in both directions. Clouds cover the
  // margins while the incoming camera decelerates to its native framing.
  const glide=Math.min(1,Math.max(0,(1-t)/.53))
  const street=1-.12*glide*(outbound ? .65+.35*glide:glide)
  if(t>=.47)margin??=sceneMargin()
  scene.setProperty('--feather',125*(1-street)+'%')
  // Keep the bank moving while it fills the frame, through the handoff to the globe.
 const opening=ease(outbound ? .18 : .51,1)
  const spread=1+.58*opening
  // On return the near wisps clear first and a thinner bank lingers.
  mist.style.opacity=ease(outbound ? .22 : .38,outbound ? .57 : .52)*(1-ease(.67,.98))
  mist.style.transform=`translate(${-6*opening*spread}%,${4*opening*spread}%) scale(${spread*(1+1.08*opening)})`
  const remaining=duration*(1-elapsed)
  if(outbound&&!settled&&remaining<=260){
   settled=true
   foley.rebound('home')
  }
  const arrival=outbound?smoothPhase(260,overviewDuration,remaining):1
  const aimTime=Math.min(1,t/.405)
  const turn=locate?ease(0,aimMs,ms):outbound?ease(0,.405)*arrival:aimTime*(1+aimTime*(1-aimTime))
  const turned=lastTurn!==turn
  if(turned){
   pose=turn===0?oldPose:turn===1?target:approach(target,turn)
   lastTurn=turn
  }
  // Finish aiming before maximum magnification. The log-scale speed
  // rises towards the cloud crossing instead of peaking during rotation.
  const pan=turn
  const depth=Math.min(1,t/.55)
  const farZoom=Math.max(7,3*Math.max(w,h)/size)
  const travel=outbound?depth*depth*(1.8-.8*depth):depth*(1-.44*(1-proximity)*(1-depth))
  const overviewZoom=Math.min(1.35,.88*Math.min(w,h)/size)
  const baseZoom=locate?globeZoom*(overviewZoom/globeZoom)**turn:globeZoom
  const approachZoom=baseZoom*(farZoom/baseZoom)**travel
  const zoom=outbound?overviewScale(approachZoom,remaining):approachZoom
  const latitude=Math.sin((centerLat-lat)*rad)*size/2
  const dx=zoomX*(1-pan)+(w/2-cx)*pan
  const dy=zoomY*(1-pan)+(h/2-cy-latitude*zoom)*pan
  const city=ease(.47,.55)
  scene.setProperty('--city',city)
  scene.setProperty('--street',street)
  if(margin)margin.style.opacity=city
  globePage.style.setProperty('--labels',locate?1-ease(0,280,ms):1-ease(0,.15))
  if(!outbound){
   if(locate){
    const pulse=ease(0,160,ms-aimMs)*(1-ease(160,560,ms-aimMs))
    marker.style.setProperty('--pulse',pulse)
   }
   marker.style.setProperty('--target',(locate?ease(.55,.95,turn):1)*(1-ease(.27,.39)))
   marker.style.setProperty('--counter',1/zoom)
  }
  globe.setProperty('--dx',dx+'px')
  globe.setProperty('--dy',dy+'px')
  globe.setProperty('--zoom',zoom)
  const camera={size:globeSize*zoom,x:cx+dx,y:cy+dy}
  const previousCamera=trip.camera
  const moved=!previousCamera||camera.size!==previousCamera.size||camera.x!==previousCamera.x||camera.y!==previousCamera.y
  trip.camera=camera
  // Submit the first return frame while the scene still covers the globe.
  const prime=outbound&&!globeVisible&&t<.68
  if(prime||city<1&&(!globeVisible||turned||moved&&globeGPU&&!detailMap)){
   draw(turn!==0&&turn!==1)
   globeVisible=true
  }
  far.style.opacity=ease(outbound ? .19 : .31,outbound ? .57 : .53)*(1-ease(.53,.91))
  far.style.transform='scale('+(1+1.65*ease(.26,.83))+')'
  near.style.opacity=ease(outbound ? .34 : .38,.55)*(1-ease(.53,.70))
  near.style.transform='scale('+(-1-3.8*ease(.35,.78))+')'
  // Hide the layer switch under the textured mist, with a short plateau
  // instead of a single bright peak on the way back.
  const cover=outbound?ease(.22,.49)*(1-ease(.53,.69)):.78*ease(.38,.51)*(1-ease(.51,.65))
  air.style.backgroundColor=outbound?'rgba(65,88,112,'+cover+')':'rgba(90,115,143,'+cover+')'
  if(!outbound&&!located&&ms>=aimMs){
   located=true
   foley.locate()
  }
  const wind=ease(0,.49)*(1-ease(.53,.94))
  foley.sweep('cloud',280+720*(outbound?1-t:t),wind*(outbound ? .19 : .16),.22*(2*t-1))
  if(bus)bus.gain.setTargetAtTime((.015+.985*ease(.16,.82))*(1-.36*wind),audio.currentTime,.07)
  raf=requestAnimationFrame(frameAt)
 }
 frameAt(start)
}

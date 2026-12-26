// Coordinates below are measured on a 520 × 293 reference plate.
const dayPlate=new Image()
dayPlate.src="../assets/images/scenes/tokyo-day.png"
const nightPlates=[null,new Image(),new Image()]
nightPlates[1].src="../assets/images/scenes/fjord-night.png"
nightPlates[2].src="../assets/images/scenes/jiangnan-night.png"
const plate=s=>s[0]===0?(s[1]?images[0]:dayPlate):(s[1]?nightPlates[s[0]]:images[s[0]])
const hasWindow=i=>i===0||i===3
const aperture=()=>hasWindow(state?.[0])?(state[3]||0)/100:0
const samples=new Map()
function decode(url){
 if(!samples.has(url))samples.set(url,fetch(url).then(r=>r.arrayBuffer()).then(b=>audio.decodeAudioData(b)))
 return samples.get(url)
}
function tune(v=aperture()){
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
  src.connect(p).connect(g).connect(destination)
  out.sources.push(src)
  return {src,p,g}
 }
 decode("../assets/audio/rain.mp3").then(buffer=>{
  if(out!==bus)return
  // Overlap tails at independent offsets to avoid a common loop boundary.
  function rain(pan,to,gain,rate){
   let start=audio.currentTime,offset=Math.random()*11
   function segment(){
    if(out!==bus)return
    let {src,g}=voice(buffer,pan,to,0),duration=(buffer.duration-offset)/rate
    src.playbackRate.value=rate
    g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(gain,start+(offset?1:3))
    g.gain.setValueAtTime(gain,start+duration-3);g.gain.linearRampToValueAtTime(0,start+duration)
    src.start(start,offset);start+=duration-3;offset=0
    src.onended=()=>out.sources=out.sources.filter(x=>x!==src)
    later(segment,Math.max(50,(start-audio.currentTime-5)*1000))
   }
   segment()
  }
  rain(-.74,out.rain,.66,.92);rain(.74,out.rain,.66,1.035);rain(-.25,near,.52,1.16)
 }).catch(()=>{out.failed=true;if(out===bus&&out.key==='0-1')notify('雨声载入失败 · 合成底声')})
 if(home)return
 const buffer=await decode("../assets/audio/rail.mp3").catch(()=>null)
 if(!buffer||out!==bus)return
 function pass(){
  if(out!==bus)return
  let {src,p,g}=voice(buffer,-.48,glass,0),t=out.depart=audio.currentTime
  p.pan.setValueAtTime(-.48,t);p.pan.linearRampToValueAtTime(.9,t+15)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.32,t+5);g.gain.linearRampToValueAtTime(.85,t+11);g.gain.linearRampToValueAtTime(0,t+17)
  src.start(t,1,17)
  src.onended=()=>out.sources=out.sources.filter(x=>x!==src)
  later(pass,48000+Math.random()*42000)
 }
 later(pass,2200)
}
const drops=Array.from({length:1500},()=>[Math.random(),Math.random(),Math.random(),Math.random()]).sort((a,b)=>b[2]-a[2])
// Coordinates measured at both ends of the rail on the two 520 × 293 plates.
// Weather stops at the glass. The stile seats inside the dark channel below it.
const sillY=x=>216+(x-136)*.161
function tokyoFrame(c,W,H,t,live=false,scene=state){
 const im=plate(scene)
 if(!im.naturalWidth)return
 const {scale,scaleY,x,y,edge,railWidth}=windowGeometry(W,H,im,live,(scene[3]||0)/100)
 c.save();c.translate(x,y);c.scale(scale,scaleY)
 c.save();c.beginPath();c.moveTo(136,0);c.lineTo(486,0)
 c.lineTo(486,sillY(486));c.lineTo(136,sillY(136));c.closePath();c.clip()
 const visibleLeft=-x/scale-5,visibleRight=(W-x)/scale+5
 const n=scene[1],levels=live?weatherLevels:weatherTarget(scene[2])
 if(!reduce&&bus?.depart){
  const time=audio.currentTime-bus.depart
  if(time<18)trainFrame(c,time,n,im)
 }
 if(n){c.fillStyle='rgba(255,72,32,'+(.38+.3*Math.sin(t*3))+')';c.beginPath();c.arc(407,9,1.2,0,7);c.fill()}
 for(let w=1;w<=2;w++){
  if(!levels[w])continue
  c.globalAlpha=levels[w]
  for(let [a,b,z] of parts){
   if(136+a*352<visibleLeft-6||136+a*352>visibleRight+6)continue
   let h=(b*300+t*(w===1?200:15)*(z+.4))%300
   c.fillStyle='rgba(230,240,255,'+(w===1?.16:.75)*z+')'
   if(w===1)c.fillRect(136+a*352,h,.43,3+z*6)
   else{c.beginPath();c.arc(136+a*352+6*Math.sin(t+a*40),h,z*1.2,0,7);c.fill()}
  }
 }
 c.globalAlpha=1
 c.save();c.beginPath();c.rect(edge,0,352,280);c.clip()
 c.fillStyle=n?'#7798bd0d':'#aaccee12';c.fillRect(edge,0,352,280)
 if(levels[1]){
  c.globalAlpha=levels[1]
  const rivulets=new Map()
  for(let [a,b,z,k] of drops){
   let dx=edge+a*351
   if(dx<visibleLeft||dx>visibleRight)continue
   let r=.27+z**6*1.48,dy=b*280
   if(z>.965){
    let cycle=(t*(.13+k*.12)+b)%1,f=Math.max(0,(cycle-.55)/.45)
    dy=(dy+f*f*280)%280;dx+=Math.sin(dy*.23+a)*.6
    r*=1+f*.55
    // Clear small beads as the moving drop sweeps through its column.
    if(f>0)rivulets.set(Math.floor(dx/3),[dy,dy-60*f])
    if(f>0){c.fillStyle='#ddedff29';c.fillRect(dx-.28,dy-20*f,.54,20*f)}
   }
   if(dx<edge||dx>490)continue
   let sweep=rivulets.get(Math.floor(dx/3))
   if(z<=.965&&sweep&&dy<sweep[0]&&dy>sweep[1])continue
   if(r>.8){
    c.save();c.beginPath();c.ellipse(dx,dy,r,r*1.22,0,0,7);c.clip()
    c.translate(dx,dy);c.scale(-1,-1)
    c.drawImage(im,dx*im.width/520-26,dy*im.height/293-26,52,52,-r,-r*1.3,2*r,2.6*r);c.restore()
   }
   c.fillStyle='#06132788';c.beginPath();c.arc(dx,dy,r,0,Math.PI);c.fill()
   c.fillStyle='#e0f4ffab';c.fillRect(dx-r*.48,dy-r*.8,r*.85,.4)
  }
 }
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
function movie(button){
 if(!window.MediaRecorder||!fx.captureStream||muted||!master||!+vol.value){
  button.textContent=muted?'请先恢复播放':!+vol.value?'请先调高音量':'此浏览器不支持录制';return
 }
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=1280;canvas.height=720
 const dest=audio.createMediaStreamDestination(),stream=canvas.captureStream(24)
 master.connect(dest);stream.addTrack(dest.stream.getAudioTracks()[0])
 const type=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))
 const rec=new MediaRecorder(stream,type?{mimeType:type}:{}),chunks=[],start=performance.now()
 let canceled=false
 const cleanup=()=>{canceled=true;if(rec.state==='recording')rec.stop()}
 box.addEventListener('close',cleanup,{once:true})
 rec.ondataavailable=e=>chunks.push(e.data)
 rec.onstop=()=>{
  master.disconnect(dest);stream.getTracks().forEach(t=>t.stop());box.removeEventListener('close',cleanup)
  if(canceled)return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}))
  a.download='Elsewhere-Tokyo.'+(rec.mimeType.includes('mp4')?'mp4':'webm')
  a.textContent='保存有声短片 · '+a.download.split('.').pop().toUpperCase();button.replaceWith(a);a.focus()
  box.addEventListener('close',()=>URL.revokeObjectURL(a.href),{once:true})
 }
 button.disabled=true;rec.start()
 function frame(){
  if(canceled)return
  const elapsed=(performance.now()-start)/1000
  const {x,y,scale,scaleY}=windowGeometry(1280,720)
  ctx.drawImage(plate(state),x,y,520*scale,293*scaleY)
  tokyoFrame(ctx,1280,720,reduce?0:performance.now()/1000)
  let g=ctx.createLinearGradient(0,435,0,720);g.addColorStop(0,'transparent');g.addColorStop(1,'#020919df')
  ctx.fillStyle=g;ctx.fillRect(0,435,1280,285)
  ctx.fillStyle='white';ctx.font='38px serif';ctx.fillText('想和你在东京待一会儿。',70,600)
  ctx.font='21px system-ui';ctx.fillText(sceneCaption(),70,655)
  ctx.font='italic 38px Georgia';ctx.fillText('Elsewhere',1030,651)
  button.querySelector('strong').textContent='制作中 · 还需 '+Math.max(0,Math.ceil(8-elapsed))+' 秒'
  if(elapsed>=8)rec.stop();else requestAnimationFrame(frame)
 }
 frame()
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
function moveWindow(value){
 if(!hasWindow(state?.[0]))return
 if(value)state[3]=value;else state.length=3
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
 moveWindow(d.value)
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

// Both directions sample the same camera path from orbit (0) to street (1).
let trip=null
function flyScene(outbound){
 const air=$('air'),skip=$('skipTrip'),body=document.body
 const [far,near]=air.children
 const index=state[0],lat=index===4?state[4]:data[index][3],centerLat=index>=3?lat:43
 const target=unlocated(state)?oldPose:facing(index===4?state[5]:data[index][2],centerLat)
 const marker=index===4?pointMarker:$('pin'+index)
 marker.classList.add('destination')
 let lastTurn,softGlobe
 const start=performance.now(),duration=outbound?1850:2350
 const vars=body.style
 let raf
 function finish(){
  cancelAnimationFrame(raf)
  trip=null
  softGlobe?.remove()
  marker.classList.remove("destination")
  air.hidden=true
  skip.onclick=null
  skip.style.removeProperty("opacity")
  skip.style.removeProperty("pointer-events")
  if(outbound)leavePlace()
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
  for(const key of ['labels','target','counter','dx','dy','zoom','city','street'])vars.removeProperty('--'+key)
 }
 trip={finish}
 player.inert=true
 cancelAnimationFrame(panTokyo)
 body.classList.remove('panning')
 body.classList.add('flying')
 air.hidden=false
 skip.onclick=finish
 function frameAt(now){
  const elapsed=Math.max(0,(now-start)/duration)
  if(elapsed>=1)return finish()
  // Ease travel time before reversing the route so both trips start briskly.
  const progress=elapsed+.46*elapsed*(1-elapsed)*(.6+.4*elapsed)
  const t=outbound?1-progress:progress
  trip.obscured=t<.48
  function ease(a,b,at=t){
   const u=Math.max(0,Math.min(1,(at-a)/(b-a)))
   return u*u*(3-2*u)
  }
  // UI follows elapsed time in both directions, before the next view takes focus.
  const visibility=ease(.025,.205,elapsed)*(1-ease(.755,.955,elapsed))
  skip.style.opacity=visibility
  skip.style.pointerEvents=visibility>.06?'auto':'none'
  // Ease into both destinations. Finish the rotation slightly before the
  // camera settles so the sharp globe is already visible at rest.
  const street=ease(.53,1)
  const turn=outbound?ease(.085,.41):ease(0,.34)
  if(lastTurn!==turn){
   // Blend the last moving frame into the sharp texture during the final glide.
   if(outbound&&turn===0&&sphere.width===moving.frame.width){
    softGlobe=document.createElement('canvas')
    softGlobe.width=softGlobe.height=sphere.width
    softGlobe.getContext('2d').drawImage(sphere,0,0)
    sphere.after(softGlobe)
   }
   pose=turn===0?oldPose:turn===1?target:approach(target,turn)
   if(turn!==0||outbound)draw(turn!==0&&turn!==1)
   lastTurn=turn
  }
  if(softGlobe)softGlobe.style.opacity=ease(.018,.085)
  const rect=earth.offsetParent.getBoundingClientRect()
  const size=earth.offsetWidth
  const pan=ease(0,.41)
  const zoom=globeZoom*Math.pow(Math.max(7,3*Math.max(innerWidth,innerHeight)/size)/globeZoom,ease(0,.64))
  const cx=rect.left+earth.offsetLeft
  const cy=rect.top+earth.offsetTop
  const latitude=Math.sin((centerLat-lat)*rad)*size/2
  const values={
   dx:zoomX*(1-pan)+(innerWidth/2-cx)*pan+'px',dy:zoomY*(1-pan)+(innerHeight/2-cy-latitude*zoom)*pan+'px',
   zoom,counter:1/zoom,labels:1-ease(0,.15),target:1-ease(.27,.39),
   city:ease(.49,.62),street:1.18-.18*street
  }
  for(const [key,value] of Object.entries(values))vars.setProperty('--'+key,value)
  far.style.opacity=ease(.31,.53)*(1-ease(.56,.77))
  far.style.transform='scale('+(1+1.65*ease(.26,.83))+')'
  near.style.opacity=ease(.38,.55)*(1-ease(.56,.76))
  near.style.transform='scale('+(-1-3.8*ease(.35,.78))+')'
  air.style.backgroundColor='rgba(90,115,143,'+(.84*ease(.38,.54)*(1-ease(.56,.8)))+')'
  if(bus)bus.gain.setTargetAtTime(.015+.985*ease(.16,.82),audio.currentTime,.07)
  raf=requestAnimationFrame(frameAt)
 }
 frameAt(start)
}

// Shared by the personal player and review. Decoded foregrounds belong to their photo sets.
function tuscanyFrames(art){
 if(art[1].frame)return art[1].frame
 const img=art[1].img
 const frame=document.createElement('canvas')
 frame.width=img.naturalWidth;frame.height=img.naturalHeight
 const c=frame.getContext('2d')
 c.drawImage(img,0,0)
 // Restrict the white matte to the doorway and arch, away from sunlit walls.
 for(const [x,y,w,h] of [[310,62,642,511],[220,652,790,541]]){
  const pixels=c.getImageData(x,y,w,h),a=pixels.data
  for(let i=0;i<a.length;i+=4){
   const lo=Math.min(a[i],a[i+1],a[i+2])
   a[i+3]=255-(lo-211)*7
  }
  c.putImageData(pixels,x,y)
 }
 return art[1].frame=frame
}
function drawTuscany(c,W,H,p,art,now,dim){
 const u=Math.min(1,p),v=Math.max(0,p-1)
 const scale=Math.max(W/1254,H/618)
 const bias=Math.min(1,(1254-W/scale)/760)
 c.save()
 c.translate(W/2,H/2)
 c.scale(scale,scale)
 c.translate(bias*(235+80*u-315*v),0)
 const z=1+.045*u+.115*v
 c.drawImage(art[0].img,-627*z,-353*z,1254*z,706*z)
 c.save();c.translate(-627*z,-353*z);c.scale(1254*z,706*z)
 if(art[0].season!=='autumn')paintStayDetail(c,"tuscany",now,dim,art[0].period)
 stayLife.paint(c,"tuscany",2,art[0].img,now,dim,0,0,1,1,0,art[0].img.height,art[0].season)
 c.restore()
 const frame=tuscanyFrames(art)
 const a=1+.052*u+1.32*v
 if(v<1){
  c.drawImage(frame,0,625,1254,628,-627*a,-314*a,1254*a,628*a)
  stayLife.paint(c,'tuscany',1,frame,now,dim,-627*a,-314*a,1254*a,628*a,625,628)
 }
 if(u<1){
  const d=1+1.26*u
  c.drawImage(frame,0,0,1254,620,-627*d,-310*d,1254*d,620*d)
  stayLife.paint(c,'tuscany',0,frame,now,dim,-627*d,-310*d,1254*d,620*d,0,620)
 }
 c.restore()
}
function tuscanyMix(p){
 const voices=bus?.tuscany&&bus.study?.positions
 if(!voices)return
 bus.indoorLevel?.(p)
 const u=Math.min(1,p),v=Math.max(0,p-1)
 function place(key,gain,pan,hz){
  const voice=voices[key],now=audio.currentTime
  voice.g.setTargetAtTime(gain,now,.055)
  voice.pan.setTargetAtTime(pan,now,.055)
  voice.frequency.setTargetAtTime(hz,now,.055)
 }
 place('meadow',.22+.29*u+.23*v,.26-.24*u-.24*v,1350+4100*u+4300*v)
 place('canopy',.06+.14*u+.32*v,-.22-.3*u+.45*v,1800+3700*u+5400*v)
 place('gravel',.48*Math.sin(Math.PI*v)**2,0,5100)
}
function tuscanySound(position){
 if(!startMix('tuscany',.22,1,10))return
 const out=bus,ctx=audio,bank=fieldLibrary()
 out.tuscany=true
 out.ready=Promise.all(['gravel','meadow','canopy','rain'].map(bank.track)).then(([gravel,meadow,canopy,rain])=>{
  if(bus!==out)return
  const trim=ctx.createGain()
  trim.gain.value=.34;trim.connect(out)
  const plan={manor:true,openAir:true,seed:4307,beds:['meadow','canopy','gravel'],events:[]}
  out.study=soundStudy(ctx,trim,{meadow,canopy,rain,gravel},plan,false)
  tuscanyMix(position())
 }).catch(()=>{if(bus===out)out.failed=true})
}
function cabinForeground(art){
 if(art[1].frame)return art[1].frame
 const frame=document.createElement('canvas')
 const img=art[1].img
 frame.width=img.naturalWidth;frame.height=img.naturalHeight
 const c=frame.getContext('2d')
 c.drawImage(img,0,0)
 // All eight upper plates have their key within x=352..903, y=36..515.
 // Keep a feather margin and leave the opaque stove outside the key.
 // The lower porch still needs all the gaps below the bench.
 for(const [x,y,w,h] of [[344,28,568,496],[0,626,frame.width,frame.height-626]]){
  const pixels=c.getImageData(x,y,w,h),a=pixels.data
  for(let i=0;i<a.length;i+=4){
   const limit=Math.max(a[i],a[i+2])
   const excess=a[i+1]-limit
   if(excess>0){
    a[i+1]=limit
    a[i+3]=255-3*excess
   }
  }
  c.putImageData(pixels,x,y)
 }
 return art[1].frame=frame
}
// The room occupies the upper half of the keyed atlas. Include all
// translucent pixels, even separate gaps in seasonal foregrounds.
const cabinWindows=new WeakMap()
function cabinWindow(frame){
 let box=cabinWindows.get(frame)
 if(box)return box
 const mask=document.createElement('canvas')
 mask.width=314;mask.height=157
 const ink=mask.getContext('2d')
 ink.drawImage(frame,0,0,1254,626,0,0,314,157)
 const a=ink.getImageData(0,0,314,157).data
 let l=314,t=157,r=0,b=0
 for(let y=0;y<157;y++)for(let x=0;x<314;x++){
  if(a[(314*y+x)*4+3]===255)continue
  l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1)
 }
 box=r>l?[(l-2)*1254/314-627,(t-2)*626/157-313,(r-l+4)*1254/314,(b-t+4)*626/157]:[-627,-313,1254,626]
 cabinWindows.set(frame,box)
 return box
}
function drawHemu(c,W,H,p,art,now,dim,snowTime){
 const u=Math.min(1,p),v=Math.max(0,p-1)
 const scale=Math.max(W/1254,H/624)
 const bias=Math.min(1,(1254-W/scale)/800)
 c.save()
 c.translate(W/2,H/2)
 c.scale(scale,scale)
 c.translate(bias*(300*(1-u)+405*(u-v)),0)
 // Keep the chimney and the mountain peak in one coordinate system.
 const frame=cabinForeground(art)
 const box=p===0&&snowTime!=null&&cabinWindow(frame)
 // Keep the opaque background draw. A nested canvas clip here costs
 // more than drawing the atlas. Cull texture samples and flakes instead.
 const opening=box?[320*(.5+box[0]/1254),180*(.5+box[1]/706),
  320*(.5+(box[0]+box[2])/1254),180*(.5+(box[1]+box[3])/706)]:null
 if(box){
  const m=c.getTransform()
  stayLife.mark(m.e+box[0]*m.a,m.f+box[1]*m.d,box[2]*m.a,box[3]*m.d)
 }
 const z=1+.055*u+.115*v
 c.drawImage(art[0].img,-627*z,-353*z,1254*z,706*z)
 c.save();c.translate(-627*z,-353*z);c.scale(1254*z,706*z)
 if(now!=null&&stayLife.on('daily')&&(!art[0].season||art[0].season==='winter')){
  c.save();c.scale(1/320,1/180)
  stayElements.smoke(c,art[0].still||art[0].img,now*.001)
  rememberDetail(c,52,52,98,41)
  c.restore()
 }
 stayLife.paint(c,'hemu',2,art[0].still||art[0].img,now,dim,0,0,1,1,0,art[0].img.height,art[0].season,opening,art[0].period)
 if(snowTime!=null){
  const width=1672/1.55,height=941/1.55
  c.scale(1/width,1/height)
  const left=box?width*(.5+box[0]/1254):0
  const right=box?width*(.5+(box[0]+box[2])/1254):width
  fallingSnow(c,width,height,snowTime/1000,1,0,left,right,parts,320)
 }
 c.restore()
 // The porch is inset behind the open door. Expand the deck until the
 // nearest log and the bottom edge of the bench both leave the viewport.
 if(v<1){
  // Keep the eave overhead while the visible deck grows beyond the sill.
  const x=.76+.27*u+.99*v,y=1.035-.14*(1-u)**4+.53*v
  c.drawImage(frame,0,628,1254,626,-627*x,-313*(1+.565*v),1254*x,626*y)
  stayLife.paint(c,'hemu',1,frame,now,dim,-627*x,-313*(1+.565*v),1254*x,626*y,628,626,art[0].season,null,art[0].period)
 }
 if(u<1){
  const d=1+1.33*u
  c.drawImage(frame,0,0,1254,626,-627*d,-313*d,1254*d,626*d)
  stayLife.paint(c,'hemu',0,frame,now,dim,-627*d,-313*d,1254*d,626*d,0,626,art[0].season)
 }
 c.restore()
}
// Four soft compressions per crossing. The same footprints work in reverse.
// No delayed events after a turn, no sound when resting or skipping motion.
function hemuMix(p,hour,season='winter'){
 const out=bus
 if(!out?.hemu||!out.hearth)return
 const u=Math.min(1,p),v=Math.max(0,p-1),now=audio.currentTime
 out.hearth.gain.setTargetAtTime(season==='winter'?.48-.415*u-.065*v:0,now,.065)
 out.firePan.setTargetAtTime(-.58-.26*u,now,.065)
 const voices=out.study?.positions
 if(!voices)return
 function place(key,gain,pan,hz){
  const voice=voices[key]
  voice.g.setTargetAtTime(gain,now,.045)
  voice.pan.setTargetAtTime(pan,now,.065)
  voice.frequency.setTargetAtTime(hz,now,.065)
 }
 place('ridge',.10+.31*u+.22*v,.32-.17*u-.24*v,1150+3300*u+3700*v)
 place('snowfall',season==='winter'?.04+.13*u+.23*v:0,-.13+.42*v,1600+3600*u+5400*v)
 const stride=Math.max(0,(v-.16)/.84)
 place('crunch',season==='winter'?.76*Math.sin(Math.PI*4*stride)**6:0,.1*Math.sin(Math.PI*4*stride),3900)
}
function hemuWeather(out){
 const ctx=out.context
 const gust=audioEnvelope(out,211,32,(a,hz)=>{
  for(let t=.4;t<a.length/hz;){
   const rise=1+Math.random()*4,fall=2+Math.random()*7
   const strength=.28+.72*Math.random()
   if(t+rise+fall>=a.length/hz)break
   for(let i=Math.ceil(t*hz);i<(t+rise+fall)*hz;i++){
    const x=i/hz-t
    a[i]=strength*Math.sin(Math.PI*.5*(x<rise?x/rise:1-(x-rise)/fall))**2
   }
   t+=rise+fall+.5+Math.random()**2*12
  }
 })
 // Stretch individual gusts and shift the timing of the field recording.
 const drift=audioEnvelope(out,136,8,(a,hz)=>{
  for(let i=0;i<a.length;i+=hz*4){
   const n=hz*4,level=Math.random()*2-1
   for(let j=0;j<n&&i+j<a.length;j++)a[i+j]=level*Math.sin(Math.PI*j/n)**2
  }
 })
 soundDepth(drift,gust.playbackRate,gust.playbackRate.value*.38)
 return (key,source,destination)=>{
  if(key!=='ridge'&&key!=='snowfall')return livingLayer(key,source,destination)
  const wind=key==='ridge',level=ctx.createGain()
  level.gain.value=wind?.34:.68
  soundDepth(gust,level.gain,wind?1.03:.4)
  soundDepth(drift,source.playbackRate,wind?.066:-.035)
  level.connect(destination)
  return level
 }
}
function hemuSound(position){
 if(!startMix('hemu',.22))return
 const out=bus,ctx=audio,bank=fieldLibrary()
 out.hemu=true
 out.weatherLayer=hemuWeather(out)
 out.ready=Promise.all(['crunch','ridge','snowfall','rain','fire'].map(bank.track)).then(([crunch,ridge,snowfall,rain,fire])=>{
  if(bus!==out)return
  const trim=ctx.createGain()
  trim.gain.value=.34;trim.connect(out)
  manorHearth(out,fire)
  const plan={manor:true,openAir:true,seed:1+Math.floor(Math.random()*0x7fffffff),weatherLayer:out.weatherLayer,beds:['ridge','snowfall','crunch'],events:[]}
  out.study=soundStudy(ctx,trim,{ridge,snowfall,crunch,rain},plan,false)
  hemuMix(position())
 }).catch(()=>{if(bus===out)out.failed=true})
}

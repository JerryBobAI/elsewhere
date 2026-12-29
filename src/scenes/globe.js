// Earth-fixed axes: 90°E, north pole, Greenwich. NOAA fractional-year approximation.
function solarDirection(now){
 const year=now.getUTCFullYear(),start=Date.UTC(year,0)
 const f=2*Math.PI*(now-start-43200000)/(Date.UTC(year+1,0)-start)
 const C=Math.cos,S=Math.sin
 const eq=229.18*(.000075+.001868*C(f)-.032077*S(f)-.014615*C(2*f)-.040849*S(2*f))
 const dec=.006918-.399912*C(f)+.070257*S(f)-.006758*C(2*f)+.000907*S(2*f)-.002697*C(3*f)+.00148*S(3*f)
 const lon=(180-(now-start)%86400000/240000-eq/4)*Math.PI/180
 return [C(dec)*S(lon),S(dec),C(dec)*C(lon)]
}

const globeContext=sphere.getContext('2d')
const mobileViewport=matchMedia('(pointer: coarse) and (max-width: 960px)')
let pixels,terrain,lights,clouds,still,moving,dragFrame=0,globeTimer=0
let cloudOffset=0,cloudTime=0,litMinute=-1

// Move the entire sphere. The DOM rect is also the picking surface.
let zoomLimit,globeZoom=1,zoomGoal=1,zoomFrame=0,lastZoomFrame=0,zoomX=0,zoomY=0
const globePage=earth.closest('main'),overview=document.getElementById('overview')
// The portrait intro includes the space reserved for the globe. Only test
// the visible content inside it, and exclude the empty strip above the cards.
const landing=globePage.querySelector('article')
const landingGroups=[
 ['.intro','.intro > *'],
 ['#homeRow','#homeRow button'],
 ['#discover','#discover button'],
 ['.destinations','.placesHeading,#homeRegions,#list,#recent,#dreams']
].map(([root,parts])=>({root:landing.querySelector(root),parts}))
let landingLayout
function measureLanding(){
 const page=globePage.getBoundingClientRect()
 const x=page.left+earth.offsetLeft,y=page.top+earth.offsetTop
 const brand=globePage.querySelector('.wordmark').getBoundingClientRect()
 const tools=globePage.querySelector('header > div').getBoundingClientRect()
 const groups=landingGroups.map(({root,parts})=>[...root.querySelectorAll(parts)]
  .map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height))
 return {x,y,groups,space:tools.left-brand.right,middle:(brand.right+tools.left)/2,top:tools.top+tools.height/2}
}
function syncLanding(expanded){
 if(expanded&&!landingLayout){
  landingLayout=measureLanding()
  const {space,middle,top}=landingLayout
  overview.classList.toggle('compact',space<160)
  overview.style.setProperty('--return-x',middle+'px')
  overview.style.setProperty('--return-y',top+'px')
 }
 const x=(landingLayout?.x??0)+zoomX,y=(landingLayout?.y??0)+zoomY,radius=globeSize*globeZoom/2
 for(const [i,{root}] of landingGroups.entries()){
  const covered=expanded&&landingLayout.groups[i].some(r=>{
   const dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom)
   return dx*dx+dy*dy<radius*radius
  })
  if(root.inert===covered)continue
  if(covered&&root.contains(document.activeElement))overview.focus({preventScroll:true})
  root.inert=covered
 }
 const full=landingGroups.every(({root})=>root.inert)
 if(landing.inert!==full)landing.inert=full
 overview.classList.toggle('byHeader',expanded&&!full)
 if(!expanded)landingLayout=null
}
// Re-measure after a tab switch, a wrapped subtitle or a viewport change.
// A fade keeps the original boxes in layout, so it cannot retrigger itself.
const landingResize=new ResizeObserver(()=>{
 landingLayout=null
 if(globePage.classList.contains('expanded'))syncLanding(true)
})
for(const {root,parts} of landingGroups){
 landingResize.observe(root)
 for(const el of root.querySelectorAll(parts))landingResize.observe(el)
}
function globePointer(x,y){
 const r=earth.getBoundingClientRect()
 x=2*(x-r.left)/r.width-1
 y=1-2*(y-r.top)/r.height
 if(x*x+y*y<=1)return {x,y}
}
function maxGlobeZoom(){
 return Math.max(4,1.01*Math.hypot(innerWidth,innerHeight)/globeSize)
}
function globeOffset(scale){
 const t=Math.min(1,(scale-1)/(maxGlobeZoom()-1))
 return [(pinWidth/2-pinCenter)*t,(pinHeight/2-pinCenterY)*t]
}
// Read viewport geometry once per resize, before any marker style writes.
let pinWidth,pinHeight,pinCenter,pinCenterY,globeClientWidth
function resizeGlobe(){
 landingLayout=null
 if(trip)trip.layout=null
 const wasFull=globeZoom>1&&globeZoom===zoomLimit
 globeSize=parseFloat(getComputedStyle(earth).width)
 globeClientWidth=earth.clientWidth
 const page=globePage.getBoundingClientRect()
 pinWidth=innerWidth;pinHeight=innerHeight
 pinCenter=earth.offsetLeft+page.left;pinCenterY=earth.offsetTop+page.top
 zoomLimit=maxGlobeZoom()
 if(globeZoom!==1||zoomFrame){
  finishZoom()
  zoomGoal=wasFull?zoomLimit:Math.min(globeZoom,zoomLimit)
  placeGlobe(zoomGoal)
  if(zoomGoal>1)loadDetail()
 }
 sizeGlobe()
}
function placeGlobe(scale,positionScale=scale){
 if(scale===1&&zoomGoal===1)releaseDetail()
 globeZoom=scale
 ;[zoomX,zoomY]=globeOffset(positionScale)
 const expanded=positionScale>1
 if(overview.hidden===expanded)overview.hidden=!expanded
 if(expanded||globePage.classList.contains('expanded'))syncLanding(expanded)
 earth.style.setProperty('--orbit-x',zoomX+'px')
 earth.style.setProperty('--orbit-y',zoomY+'px')
 earth.style.setProperty('--orbit-scale',scale)
 earth.style.setProperty('--orbit-inverse',1/scale)
 globePage.classList.toggle('rebounding',!expanded&&scale!==1)
 globePage.classList.toggle('expanded',expanded)
}
function resetGlobeZoom(){
 finishZoom()
 zoomGoal=1
 placeGlobe(1)
}
const limitStatus=document.getElementById('globeLimit')
let limitMotion,limitTimer=0,pendingLimit=false
function clearLimit(){
 pendingLimit=false
 if(limitMotion)foley.damp('limit')
 limitMotion?.cancel()
 limitMotion=null
 clearTimeout(limitTimer)
 limitTimer=0
 limitStatus.textContent=''
}
function signalLimit(){
 // Coalesce input during a pulse. Never restart it or build a backlog.
 if(limitMotion){pendingLimit=true;return}
 if(reduce){
  if(!limitTimer)limitStatus.textContent='已放到最大'
  clearTimeout(limitTimer)
  limitTimer=setTimeout(clearLimit,1100)
  return
 }
 bounceGlobe([1,1.022,1],340)
}
function bounceGlobe(scales,duration){
 const transform=getComputedStyle(earth).transform
 limitMotion=earth.animate(scales.map(scale=>({
  transform:transform+' scale('+scale+')',easing:'cubic-bezier(.22,.65,.35,1)'
 })),{duration})
 foley.rest('zoom')
 foley.rebound('limit')
 const pulse=limitMotion
 pulse.onfinish=()=>{
  if(limitMotion!==pulse)return
  limitMotion=null
  if(pendingLimit){pendingLimit=false;signalLimit()}
 }
}
// One clock for the inward glide and both settling arcs. Interpolate
// magnification in log space so equal time steps change apparent size evenly.
function smoothPhase(a,b,t){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return u*u*(3-2*u)
}
const overviewDuration=560
// Follow wall time, but don't let a late callback skip a whole turn of
// the curve. Catch up on the next frame instead of accumulating delay.
function overviewTime(previous,elapsed){
 for(const turn of [overviewDuration-260,overviewDuration-118]){
  if(previous<turn&&elapsed>turn+32)return turn
 }
 return Math.min(elapsed,overviewDuration)
}
function overviewScale(approach,remaining){
 const dip=.952,peak=1.015
 if(remaining>=overviewDuration)return approach
 if(remaining>260){
  const mix=smoothPhase(overviewDuration,260,remaining)
  return approach*(dip/approach)**mix
 }
 if(remaining>118)return dip+(peak-dip)*smoothPhase(260,118,remaining)
 return peak+(1-peak)*smoothPhase(118,0,remaining)
}
function finishZoom(){
 clearLimit()
 foley.damp('home')
 foley.rest('zoom')
 if(!zoomFrame)return
 cancelAnimationFrame(zoomFrame)
 zoomFrame=0
 if(zoomGoal===1&&globeZoom<1.02)placeGlobe(1)
 zoomGoal=globeZoom
 draw()
}
function zoomGlobe(scale,anchor){
 clearLimit()
 foley.damp('home')
 // Don't decode the 8K pair for a wheel gesture reversed mid-approach.
 if(scale>1)prepareGlobeGPU()
 stopSpin()
 cancelAnimationFrame(zoomFrame)
 endPreview()
 zoomGoal=scale
 // Wheel events can precede every animation frame on a trackpad. Continue
 // from the last painted timestamp instead of restarting at zero each time.
 const now=performance.now(),initial=globeZoom
 const start=zoomFrame&&lastZoomFrame?Math.max(lastZoomFrame,now-32):now
 const returning=scale===1&&initial>1
 // Returning to overview no longer needs an unfinished 8K map. Keep
 // already resident textures visible until the final overview frame.
 if(returning&&detailLoad){
  detailLoad.worker?.terminate()
  detailLoad=null
  globeGPU?.cancelUpload()
 }
 let returnTime=0
 let settled=false
 const duration=returning?overviewDuration:230
 const [lon,lat]=globeCenter(pose)
 let dx=0,dy=0
 if(anchor){
  // Solve for the north-up orientation putting the selected latitude and
  // longitude back under the pointer after the sphere has moved to centre.
  const [a,b]=globeOffset(scale)
  const x=(anchor.x*initial+2*(zoomX-a)/globeSize)/scale
  const y=(anchor.y*initial-2*(zoomY-b)/globeSize)/scale
  const z=Math.sqrt(Math.max(0,1-x*x-y*y))
  const [north,east]=anchor.pair
  const sin=Math.sin(north*rad)
  const forward=Math.sqrt(Math.max(0,1-x*x-sin*sin))
  const targetLat=(Math.atan2(sin,forward)-Math.atan2(y,z))/rad
  const targetLon=east-Math.atan2(x,forward)/rad
  dx=(targetLon-lon+540)%360-180
  dy=targetLat-lat
  // A polar point can be beyond the visible meridian. Avoid a sudden flip.
  if(Math.abs(dx)>90||Math.abs(targetLat)>90||Math.abs(x)>Math.cos(north*rad))dx=dy=0
 }
 function step(now){
  const elapsed=Math.max(0,now-Math.max(start,lastZoomFrame))
  const dt=Math.max(8,elapsed)
  const before=globeZoom
  lastZoomFrame=now
  if(returning)returnTime=overviewTime(returnTime,Math.max(0,now-start))
  const t=reduce?1:Math.max(0,Math.min(1,(returning?returnTime:now-start)/duration))
  const eased=1-(1-t)**3
  if(returning&&t<1){
   const remaining=duration*(1-t)
   const position=1+(initial-1)*smoothPhase(260,duration,remaining)
   placeGlobe(overviewScale(initial,remaining),position)
  }else placeGlobe(t===1?scale:initial+(scale-initial)*eased)
  // Follow the painted change in scale. A wheel burst retargets the
  // same air stream, including when it changes direction mid-glide.
  if(returning&&duration*(1-t)<=260){
   if(!settled&&t<1)foley.rebound('home')
   settled=true
   foley.rest('zoom')
  }else if(globeZoom!==before&&t<1&&!reduce){
   const rate=Math.log(globeZoom/before)*1000/dt
   const depth=Math.log(Math.max(1,globeZoom))/Math.log(zoomLimit)
   const speed=Math.min(1,Math.abs(rate)/5)
   foley.sweep('zoom',290+410*depth+105*Math.tanh(rate),.174*Math.sqrt(speed))
  }else if(t===1)foley.rest('zoom')
  if(dx||dy)pose=northUp(lon+dx*eased,lat+dy*eased)
  zoomFrame=t===1?0:requestAnimationFrame(step)
  draw(t!==1)
  if(t===1&&scale>1)loadDetail()
  if(t===1&&pendingLimit){pendingLimit=false;signalLimit()}
 }
 zoomFrame=requestAnimationFrame(step)
}
earth.addEventListener('wheel',e=>{
 if(state||drag||box.open||e.ctrlKey||e.metaKey||!e.deltaY)return
 const cursor=globePointer(e.clientX,e.clientY)
 if(!cursor)return
 e.preventDefault()
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1)
 const scale=Math.min(maxGlobeZoom(),Math.max(1,zoomGoal*Math.exp(-delta*.0025)))
 const limit=scale===maxGlobeZoom()&&delta<0
 if(scale===zoomGoal){
  if(limit){
   if(zoomFrame)pendingLimit=true
   else signalLimit()
  }
  return
 }
 if(scale>1&&scale>globeZoom)cursor.pair=pointFromScreen(e.clientX,e.clientY)
 zoomGlobe(scale,cursor.pair?cursor:null)
},{passive:false})
overview.onclick=()=>{
 zoomGlobe(1)
 restoreButtonFocus(document.getElementById('saved'))
}

const earthSurface="../assets/images/globe/earth-bmng.webp"
const earthNight="../assets/images/globe/earth-black-marble.webp"
// Keep the overview buffers independent of the zoomed, visible rectangle.
let detailMap,detailLights,detailFrame,detailLoad,activeSurface
// Decode both hosted and embedded maps away from the animation thread.
// Transfer the buffers rather than copying a 128 MiB surface back to the UI.
async function decodeGlobeMaps({data}){
 try{
  const maps=[]
  for(const url of data){
   const blob=await (await fetch(url)).blob()
   const bitmap=await createImageBitmap(blob)
   const {width,height}=bitmap
   const canvas=new OffscreenCanvas(width,height)
   const context=canvas.getContext('2d',{willReadFrequently:true})
   context.drawImage(bitmap,0,0)
   bitmap.close()
   const rgba=context.getImageData(0,0,width,height).data
   canvas.width=canvas.height=1
   if(!maps.length)maps.push(rgba)
   else{
    const red=new Uint8Array(width*height)
    for(let i=0;i<red.length;i++)red[i]=rgba[4*i]
    maps.push(red)
   }
  }
  postMessage(maps,maps.map(m=>m.buffer))
 }catch{postMessage(null)}
}
function loadDetail(){
 if(detailMap||detailLoad||globeGPU?.ready)return
 prepareGlobeGPU()
 const day=earthSurface,night=earthNight
 const task=detailLoad={}
 async function install(maps){
  task.worker?.terminate()
  if(detailLoad!==task)return
  if(!maps){
   try{maps=await Promise.all([globeTexture(day,8192),globeTexture(night,4096,0)])}
   catch{if(detailLoad===task)detailLoad=null;return}
  }
  if(detailLoad!==task)return
  const gpu=globeGPU
  if(gpu)await gpu.upload(...maps)
  if(detailLoad!==task)return
  if(!gpu?.ready)[detailMap,detailLights]=maps
  detailLoad=null
  if(!state&&!drag&&!zoomFrame&&spinFrame===null&&!document.hidden)draw()
 }
 if(window.Worker&&window.OffscreenCanvas&&window.createImageBitmap){
  const url=URL.createObjectURL(new Blob(['self.onmessage=',decodeGlobeMaps.toString()],{type:'text/javascript'}))
  try{
   const worker=task.worker=new Worker(url)
   worker.onmessage=e=>install(e.data)
   worker.onerror=()=>install(null)
   // A blob worker has no document base for relative web asset paths.
   worker.postMessage([day,night].map(src=>src.startsWith('data:')?src:new URL(src,document.baseURI).href))
   return
  }catch{task.worker?.terminate()} // Restricted readers use the regular decoder.
  finally{URL.revokeObjectURL(url)}
 }
 install(null)
}
function releaseDetail(){
 detailLoad?.worker?.terminate()
 globeGPU?.release()
 if(activeSurface===detailFrame)activeSurface=null
 if(detailFrame)sphere.style.cssText=''
 detailLoad=detailMap=detailLights=detailFrame=null
}
function globeCamera(){
 if(trip?.camera)return trip.camera
 return {size:globeSize*globeZoom,x:pinCenter+zoomX,y:pinCenterY+zoomY}
}
function detailProjection(){
 const {size:diameter,x:cx,y:cy}=globeCamera()
 const left=cx-diameter/2,top=cy-diameter/2
 const x=Math.max(0,-left-4),y=Math.max(0,-top-4)
 const w=Math.min(diameter,innerWidth-left+4)-x,h=Math.min(diameter,innerHeight-top+4)-y
 if(w<=0||h<=0)return still
 // Bound frame memory on large or high-DPI displays.
 const density=Math.min(devicePixelRatio,2600/diameter,Math.sqrt(1800000/(w*h)))
 const size=Math.ceil(diameter*density),i=Math.floor(x*density),j=Math.floor(y*density)
 const width=Math.min(size-i,Math.ceil(w*density)+1),height=Math.min(size-j,Math.ceil(h*density)+1)
 const key=[size,i,j,width,height].join('/')
 if(detailFrame?.key!==key){
  detailFrame=projection(size,true,i,j,width,height)
  detailFrame.key=key
  detailFrame.style='border-radius:0;left:'+100*i/size+'%;top:'+100*j/size+'%;width:'+100*width/size+'%;height:'+100*height/size+'%'
 }
 return detailFrame
}
function projection(size,cache,left=0,top=0,width=size,height=size){
 const samples=new Float32Array(width*height*5)
 const frame=globeContext.createImageData(width,height)
 // Coverage belongs to the projection. Both shading and cloud updates
 // can reuse the same alpha without another circular CSS clip.
 const rgba=frame.data
 // Full discs have mirror symmetry. Compute depth and rim light once per
 // quadrant, retaining raster order for flight clipping and cloud updates.
 const mirror=width===size&&height===size&&!left&&!top
 const half=mirror?Math.ceil(size/2):height
 const rows=new Uint32Array(height+1)
 let k=0
 for(let j=0;j<half;j++){
  const y=1-(2*(j+top)+1)/size
  for(let i=0;i<(mirror?half:width);i++){
   const x=(2*(i+left)+1)/size-1,zz=1-x*x-y*y
   const coverage=.5+zz*size/4
   if(coverage<=0)continue
   const z=Math.sqrt(Math.max(0,zz)),scale=zz<0?1/Math.sqrt(1-zz):1
   const p=(width*j+i)*4
   rgba[p+3]=255*coverage
   samples[k++]=p
   samples[k++]=x*scale;samples[k++]=y*scale;samples[k++]=z
   samples[k++]=(1-z)**2.45
  }
  if(mirror)for(let n=k-5-(size%2)*5;n>=rows[j];n-=5){
   const p=(width*(2*j+1)-1)*4-samples[n]
   rgba[p+3]=rgba[samples[n]+3]
   samples[k++]=p
   samples[k++]=-samples[n+1];samples[k++]=samples[n+2]
   samples[k++]=samples[n+3];samples[k++]=samples[n+4]
  }
  rows[j+1]=k
 }
 for(let j=half;j<height;j++){
  const source=height-j-1,delta=(j-source)*width*4
  for(let n=rows[source];n<rows[source+1];n+=5){
   rgba[samples[n]+delta+3]=rgba[samples[n]+3]
   samples[k++]=samples[n]+delta
   samples[k++]=samples[n+1];samples[k++]=-samples[n+2]
   samples[k++]=samples[n+3];samples[k++]=samples[n+4]
  }
  rows[j+1]=k
 }
 // Keep only the settled surface. Cloud motion reuses its UVs and lighting.
 return {samples:samples.subarray(0,k),rows,frame,
  base:cache?new Uint8ClampedArray(frame.data.length):null,
  uv:cache?new Uint32Array(k/5):null}
}
function sizeGlobe(){
 const diameter=mobileViewport.matches?Math.min(320,Math.max(224,earth.offsetWidth)):450
 if(still?.frame.width===diameter*2)return draw()
 still=projection(diameter*2,true)
 moving=projection(mobileViewport.matches?Math.round(diameter*.76):diameter,false)
 draw()
}

async function globeTexture(url,width,channel){
 const image=sceneImage()
 image.src=url
 await image.decode()
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=width/2
 const context=canvas.getContext('2d',{willReadFrequently:true})
 context.drawImage(image,0,0,width,width/2)
 const rgba=context.getImageData(0,0,width,width/2).data
 canvas.width=canvas.height=1
 if(channel===undefined)return rgba
 const plane=new Uint8Array(rgba.length/4)
 for(let i=0;i<plane.length;i++)plane[i]=rgba[i*4+channel]
 return plane
}
async function loadGlobe(){
 const maps=await Promise.allSettled([
  globeTexture(webAssets?.surface||earthSurface,2048),
  globeTexture(webAssets?.lights||earthNight,2048,0)
 ])
 ;[pixels,lights]=maps.map(m=>m.value)
 if(!pixels)return
 draw()
 scheduleGlobe()
 const warm=()=>{
  if(state||document.hidden||drag||spinFrame)return
  prepareMist()
  prepareGlobeGPU()
 }
 if(window.requestIdleCallback)requestIdleCallback(warm)
 else setTimeout(warm,350)
}

function scheduleGlobe(){
 clearTimeout(globeTimer);globeTimer=0
 if(!pixels||document.hidden||state)return
 const drift=clouds&&!reduce
 globeTimer=setTimeout(()=>{
  if(!zoomFrame&&!drag&&spinFrame===null&&!box.open&&!document.hidden&&!state){
   if(globeGPU&&activeSurface===globeGPU){
    const now=performance.now()
    if(drift&&cloudTime)cloudOffset=(cloudOffset+Math.min(600,now-cloudTime)*.00104)%2048
    cloudTime=now
    draw()
   }else if(litMinute!==Math.floor(Date.now()/60000))draw()
   else if(drift&&activeSurface?.base)paintClouds(activeSurface)
  }
  scheduleGlobe()
 },drift?500:60010-Date.now()%60000)
}
function paintClouds({frame,base,uv,samples}){
 const a=frame.data,now=performance.now()
 if(!reduce&&!state&&!document.hidden&&cloudTime)cloudOffset=(cloudOffset+Math.min(600,now-cloudTime)*.00104)%2048
 cloudTime=now
 const shift=Math.floor(cloudOffset),frac=cloudOffset-shift
 for(let n=0,i=0;n<samples.length;n+=5,i++){
  const p=samples[n],code=uv[i],row=code&~2047,x=code-shift
  const alpha=(clouds[row+(x&2047)]*(1-frac)+clouds[row+((x-1)&2047)]*frac)*.00224
  const white=base[p+3]
  a[p]=base[p]+alpha*(white-base[p])
  a[p+1]=base[p+1]+alpha*(white+4-base[p+1])
  a[p+2]=base[p+2]+alpha*(white+12-base[p+2])
 }
 globeContext.putImageData(frame,0,0)
}

function overviewKey(matrix,now){
 return [...matrix,pixels,terrain,lights,clouds,Math.floor(+now/60000)]
}
function matchesView(previous,key){
 return previous&&key.every((value,i)=>previous[i]===value)
}
function pendingOverview(key){
 const job=still.pendingView
 return job&&job.offset===cloudOffset&&matchesView(job.key,key)?job:null
}
// During a return or coast the GPU or moving CPU surface is presenting.
// Fill the unused overview buffer in batches. Never publish a partial
// image or mix two orientations, cloud phases or solar minutes.
function prepareOverview(matrix){
 const now=new Date(),key=overviewKey(matrix,now)
 if(matchesView(still.lastView,key))return
 let job=pendingOverview(key)
 if(!job){
  still.lastView=null
  job=still.pendingView={key,now,offset:cloudOffset,cursor:0}
 }
 const count=still.samples.length
 const end=Math.min(count,job.cursor+5*Math.ceil(count/(5*24)))
 rasterGlobe(still,false,null,matrix,job.now,job.cursor,end)
 job.cursor=end
 if(end===count){
  still.lastView=key
  still.pendingView=null
 }
}
function shadeGlobe(motion,matrix){
 const flight=trip?.camera
 const spin=motion&&!state&&!trip&&!zoomFrame&&globeZoom===1
 if(motion&&zoomFrame&&zoomGoal===1&&!trip&&!state)prepareOverview(matrix)
 if(globeGPU&&!detailMap&&(spin||flight||globeZoom!==1&&(!state||pose===oldPose))){
  globeGPU.render(matrix,spin)
  activeSurface=globeGPU
  return
 }
 if(globeGPU?.canvas.isConnected){globeGPU.canvas.remove();sphere.hidden=false}
 const detailed=detailMap&&(flight||globeZoom!==1)
 // Keep the same full-resolution backing store during a turn.
 const crop=detailed&&!zoomFrame&&(flight?!motion:!state||pose===oldPose)
 const target=crop?detailProjection():motion&&!flight?moving:still
 // A centred zoom changes the CSS transform, not the CPU disc. Keep the
 // pixels already on screen, but always reproject labels in draw().
 if(target===moving){
  const key=zoomFrame?[...matrix,!!detailed,pixels,terrain,lights,clouds,cloudOffset,Math.floor(Date.now()/60000)]:null
  if(key&&activeSurface===moving&&matchesView(moving.zoomView,key))return
  moving.zoomView=key
 }
 if(activeSurface!==target){
  if(target.style||activeSurface?.style)sphere.style.cssText=target.style||''
  activeSurface=target
 }
 const {frame}=target
 if(sphere.width!==frame.width)sphere.width=frame.width
 if(sphere.height!==frame.height)sphere.height=frame.height
 const now=new Date()
 // A landing may project its pins again after the camera reaches home.
 // Reuse only the same overview surface, orientation, maps and solar minute.
 const key=target===still&&!detailed&&!motion?overviewKey(matrix,now):null
 if(!key||!matchesView(target.lastView,key)){
  // Even a short or interrupted return can reuse its completed samples.
  const job=key&&pendingOverview(key)
  rasterGlobe(target,detailed,motion&&flight&&target===still?flight:null,matrix,job?.now??now,job?.cursor??0,target.samples.length)
  target.lastView=key
 }
 if(target===still)target.pendingView=null
 if(!motion){litMinute=Math.floor(+now/60000);cloudTime=performance.now()}
 globeContext.putImageData(frame,0,0)
}

function surfaceChannel(map,i,right,down,fx,fy){
 const top=map[i]+fx*(map[i+right]-map[i])
 i+=down
 return top+fy*(map[i]+fx*(map[i+right]-map[i])-top)
}
function rasterGlobe(target,detailed,flight,matrix,now,from,to){
 const [xx,xy,xz,yx,yy,yz,zx,zy,zz]=matrix
 const {frame,samples:s,base,uv}=target
 const a=frame.data,[sx,sy,sz]=solarDirection(now)
 const viewSun=zx*sx+zy*sy+zz*sz
 const cache=target.base&&clouds
 const filter=target===still&&!flight&&!detailed
 const shift=Math.floor(cloudOffset),frac=cloudOffset-shift
 // During a flight every turn redraws the disc. Skip offscreen samples
 // with a filtering margin. The final stationary frame restores the full cache.
 const rows=flight?target.rows:null
 const viewport=rows&&trip.layout
 const scale=rows?frame.width/flight.size:0
 const left=rows?Math.floor(frame.width/2-(flight.x+8)*scale)-2:0
 const right=rows?Math.ceil(frame.width/2+((viewport?.w??innerWidth)-flight.x+8)*scale)+2:0
 const top=rows?Math.max(0,Math.floor(frame.height/2-(flight.y+8)*scale)-2):0
 const bottom=rows?Math.min(frame.height,Math.ceil(frame.height/2+((viewport?.h??innerHeight)-flight.y+8)*scale)+2):1
 for(let line=top;line<bottom;line++){
  let start=from,end=to
  if(rows){
   start=rows[line];end=rows[line+1]
   if(start===end)continue
   const first=s[start]/4-line*frame.width
   end=Math.min(end,start+5*(right-first))
   start+=5*Math.max(0,left-first)
  }
  for(let n=start;n<end;n+=5){
   const p=s[n],x=s[n+1],y=s[n+2],z=s[n+3]
   const X=xx*x+yx*y+zx*z,Y=xy*x+yy*y+zy*z,Z=xz*x+yz*y+zz*z
   const U=1024+Math.atan2(X,Z)*1024/Math.PI
   const V=Math.min(1023.99999,512-Math.asin(Math.max(-1,Math.min(1,Y)))*1024/Math.PI)
   const u=U&2047,v=V|0
   const index=v*2048+u,q=index*4
   const mu=X*sx+Y*sy+Z*sz,m=Math.min(1,Math.max(0,(mu+.13)/.23)),day=m*m*(3-2*m)
   const light=.098+day*(.42+.62*Math.sqrt(Math.max(0,mu)))
   const r=s[n+4]*(.18+.82*day),warm=day*Math.max(0,1-Math.abs(mu)/.26)
   const map=detailed?detailMap:pixels
   const texel=detailed?(((V*4|0)*8192+((U*4)&8191))*4):q
   let R=map[texel],G=map[texel+1],B=map[texel+2]
   if(filter){
    // Sample between texel centres as the GPU does. Longitude wraps at
    // the date line, while the polar rows must never blend together.
    const col=Math.floor(U-.5),row=Math.max(0,Math.min(1023,V-.5))
    const i=((row|0)*2048+(col&2047))*4
    const right=(col&2047)===2047?-2047*4:4,down=row>=1023?0:8192
    const fx=U-.5-col,fy=row-(row|0)
    R=surfaceChannel(map,i,right,down,fx,fy)
    G=surfaceChannel(map,i+1,right,down,fx,fy)
    B=surfaceChannel(map,i+2,right,down,fx,fy)
   }
   // Blue Marble uses nearly black open water. Restore the overview ocean
   // palette without coloring the fine coastlines from the new map.
   const sea=R<16&&G<19&&B<38
   if(sea){G+=29;B+=59}
   let l=light,spec=0
   if(sea){
    let h=Math.max(0,2*z*mu-viewSun)
    h*=h;h*=h;h*=h
    spec=h*h*82
   }else if(terrain&&day){
    // Resolve sunlight along the local east and north tangent directions.
    const horizontal=Math.sqrt(Math.max(.000001,X*X+Z*Z))
    const east=(Z*sx-X*sz)/horizontal,north=(sy-Y*mu)/horizontal
    const slope=((terrain[q]-128)*east+(terrain[q+1]-128)*north)/128
    l+=day*Math.max(-.32,Math.min(.32,slope*.86))
   }
   const night=detailed?Math.max(0,detailLights[(V*2|0)*4096+((U*2)&4095)]-23)*1.02*(1-day):lights?Math.max(0,lights[index]-30)*.93*(1-day):0
   const red=(sea?R*.32:R*.88+23)*l+65*r+22*warm+spec+night+2
   const green=(sea?G*1.02:G*.94+31)*(l+.028*(1-day))+126*r+6+spec+night*.72
   const blue=(sea?B*1.32:B*.87+16)*(l+.07*(1-day))+190*r+15-12*warm+spec+night*.39
   if(cache){
    uv[n/5]=index
    base[p]=red;base[p+1]=green;base[p+2]=blue;base[p+3]=light*247
   }
   const row=v*2048,col=u-shift
   const alpha=clouds?(clouds[row+(col&2047)]*(1-frac)+clouds[row+((col-1)&2047)]*frac)*.00224:0
   a[p]=red+alpha*(light*247-red)
   a[p+1]=green+alpha*(light*247+4-green)
   a[p+2]=blue+alpha*(light*247+12-blue)
  }
 }
}

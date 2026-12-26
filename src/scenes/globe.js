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
let zoomLimit,globeZoom=1,zoomGoal=1,zoomFrame=0,zoomX=0,zoomY=0
const globePage=earth.closest('main'),overview=document.getElementById('overview')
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
 const r=globePage.getBoundingClientRect()
 const t=Math.min(1,(scale-1)/(maxGlobeZoom()-1))
 return [(innerWidth/2-r.left-earth.offsetLeft)*t,(innerHeight/2-r.top-earth.offsetTop)*t]
}
function resizeGlobe(){
 const wasFull=globeZoom>1&&globeZoom===zoomLimit
 globeSize=parseFloat(getComputedStyle(earth).width)
 zoomLimit=maxGlobeZoom()
 if(globeZoom>1){
  finishZoom()
  zoomGoal=wasFull?zoomLimit:Math.min(globeZoom,zoomLimit)
  placeGlobe(zoomGoal)
 }
 sizeGlobe()
}
function placeGlobe(scale){
 if(scale===1&&zoomGoal===1)releaseDetail()
 globeZoom=scale
 ;[zoomX,zoomY]=globeOffset(scale)
 earth.style.setProperty('--orbit-x',zoomX+'px')
 earth.style.setProperty('--orbit-y',zoomY+'px')
 earth.style.setProperty('--orbit-scale',scale)
 earth.style.setProperty('--orbit-inverse',1/scale)
 const expanded=scale>1
 if(globePage.classList.contains('expanded')===expanded)return
 globePage.classList.toggle('expanded',expanded)
 globePage.querySelector('article').inert=expanded
 overview.hidden=!expanded
}
function resetGlobeZoom(){
 finishZoom()
 zoomGoal=1
 placeGlobe(1)
}
const limitStatus=document.getElementById('globeLimit')
let limitMotion,limitTimer=0,lastLimit=-Infinity,pendingLimit=false
function clearLimit(){
 pendingLimit=false
 limitMotion?.cancel()
 limitMotion=null
 clearTimeout(limitTimer)
 limitTimer=0
 limitStatus.textContent=''
}
function signalLimit(){
 const now=performance.now()
 const repeated=now-lastLimit<450
 lastLimit=now
 if(repeated||limitMotion||limitTimer)return
 if(reduce){
  limitStatus.textContent='已放到最大'
  limitTimer=setTimeout(clearLimit,1100)
  return
 }
 const transform=getComputedStyle(earth).transform
 limitMotion=earth.animate([1,1.022,1].map(scale=>({
  transform:transform+' scale('+scale+')',easing:'cubic-bezier(.22,.65,.35,1)'
 })),{duration:340})
 limitMotion.onfinish=()=>{limitMotion=null}
}
function finishZoom(){
 clearLimit()
 if(!zoomFrame)return
 cancelAnimationFrame(zoomFrame)
 zoomFrame=0
 zoomGoal=globeZoom
 draw()
}
function zoomGlobe(scale,anchor){
 clearLimit()
 if(scale>1)loadDetail()
 else lastLimit=-Infinity
 stopSpin()
 cancelAnimationFrame(zoomFrame)
 endPreview()
 zoomGoal=scale
 const start=performance.now(),initial=globeZoom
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
  const t=reduce?1:Math.max(0,Math.min(1,(now-start)/230))
  const eased=1-(1-t)**3
  placeGlobe(t===1?scale:initial+(scale-initial)*eased)
  if(dx||dy)pose=northUp(lon+dx*eased,lat+dy*eased)
  zoomFrame=t===1?0:requestAnimationFrame(step)
  draw(t!==1)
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
 if(scale>globeZoom)cursor.pair=pointFromScreen(e.clientX,e.clientY)
 zoomGlobe(scale,cursor.pair?cursor:null)
},{passive:false})
overview.onclick=()=>{
 zoomGlobe(1)
 document.getElementById('saved').focus({preventScroll:true})
}

const earthSurface="../assets/images/globe/earth-bmng.webp"
const earthNight="../assets/images/globe/earth-black-marble.webp"
// Keep the overview buffers independent of the zoomed, visible rectangle.
let detailMap,detailLights,detailFrame,detailLoad,activeSurface
function loadDetail(){
 if(detailMap||detailLoad)return
 const task=Promise.all([
  globeTexture(earthSurface,8192),
  globeTexture(earthNight,4096,0)
 ])
 detailLoad=task
 task.then(([surface,night])=>{
  if(detailLoad!==task)return
  detailMap=surface;detailLights=night;detailLoad=null
  if(!state&&!drag&&!zoomFrame&&spinFrame===null&&!document.hidden)draw()
 }).catch(()=>{/* The original textures remain usable if decoding fails. */})
}
function releaseDetail(){
 if(activeSurface===detailFrame)activeSurface=null
 if(detailFrame)sphere.style.cssText=''
 detailLoad=detailMap=detailLights=detailFrame=null
}
function detailProjection(){
 const diameter=globeSize*globeZoom
 const box=globePage.getBoundingClientRect()
 const left=box.left+earth.offsetLeft+zoomX-diameter/2
 const top=box.top+earth.offsetTop+zoomY-diameter/2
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
 let k=0
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const x=(2*(i+left)+1)/size-1,y=1-(2*(j+top)+1)/size,z=Math.sqrt(1-x*x-y*y)
  if(!z)continue
  samples[k++]=(width*j+i)*4
  samples[k++]=x;samples[k++]=y;samples[k++]=z
  samples[k++]=(1-z)**2.45
 }
 const frame=globeContext.createImageData(width,height)
 // Keep only the settled surface. Cloud motion reuses its UVs and lighting.
 return {samples:samples.subarray(0,k),frame,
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
 const image=new Image()
 image.src=url
 await image.decode()
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=width/2
 const context=canvas.getContext('2d')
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
  globeTexture(earthSurface,2048),
  globeTexture(earthNight,2048,0)
 ])
 ;[pixels,lights]=maps.map(m=>m.value)
 if(!pixels)return
 draw()
 scheduleGlobe()
}

function scheduleGlobe(){
 clearTimeout(globeTimer);globeTimer=0
 if(!pixels||document.hidden||state)return
 const drift=clouds&&!reduce
 globeTimer=setTimeout(()=>{
  if(!zoomFrame&&!drag&&spinFrame===null&&!box.open&&!document.hidden&&!state){
   if(litMinute!==Math.floor(Date.now()/60000))draw()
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

function shadeGlobe(motion,xx,xy,xz,yx,yy,yz,zx,zy,zz){
 const detailed=detailMap&&globeZoom>1
 const target=motion?moving:detailed&&(!state||pose===oldPose)?detailProjection():still
 if(activeSurface!==target){
  if(target.style||activeSurface?.style)sphere.style.cssText=target.style||''
  activeSurface=target
 }
 const {frame,samples:s,base,uv}=target
 if(sphere.width!==frame.width)sphere.width=frame.width
 if(sphere.height!==frame.height)sphere.height=frame.height
 const a=frame.data,now=new Date(),[sx,sy,sz]=solarDirection(now)
 const viewSun=zx*sx+zy*sy+zz*sz
 const cache=!motion&&clouds
 const shift=Math.floor(cloudOffset),frac=cloudOffset-shift
 for(let n=0;n<s.length;n+=5){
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
  a[p+3]=255
 }
 if(!motion){litMinute=Math.floor(+now/60000);cloudTime=performance.now()}
 globeContext.putImageData(frame,0,0)
}

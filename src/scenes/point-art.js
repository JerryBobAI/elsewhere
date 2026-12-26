// Each exposure shares the same framing. Tiny catalog covers never request full plates.
const pointArt={
 lake:[
  ["../../assets/images/points/lake-day-small.webp","../../assets/images/points/lake-day.webp"],
  ["../../assets/images/points/lake-night-small.webp","../../assets/images/points/lake-night.webp"],
 ],
 desert:[
  ["../../assets/images/points/desert-day-small.webp","../../assets/images/points/desert-day.webp"],
  ["../../assets/images/points/desert-night-small.webp","../../assets/images/points/desert-night.webp"],
 ],
 grass:[
  ["../../assets/images/points/grass-day-small.webp","../../assets/images/points/grass-day.webp"],
  ["../../assets/images/points/grass-night-small.webp","../../assets/images/points/grass-night.webp"],
 ],
 mountain:[
  ["../../assets/images/points/mountain-day-small.webp","../../assets/images/points/mountain-day.webp"],
  ["../../assets/images/points/mountain-night-small.webp","../../assets/images/points/mountain-night.webp"],
 ],
 city:[
  ["../../assets/images/points/city-day-small.webp","../../assets/images/points/city-day.webp"],
  ["../../assets/images/points/city-night-small.webp","../../assets/images/points/city-night.webp"],
 ],
 forest:[
  ["../../assets/images/points/forest-day-small.webp","../../assets/images/points/forest-day.webp"],
  ["../../assets/images/points/forest-night-small.webp","../../assets/images/points/forest-night.webp"],
 ],
 farm:[
  ["../../assets/images/points/farm-day-small.webp","../../assets/images/points/farm-day.webp"],
  ["../../assets/images/points/farm-night-small.webp","../../assets/images/points/farm-night.webp"],
 ],
 sea:[
  ["../../assets/images/points/sea-day-small.webp","../../assets/images/points/sea-day.webp"],
  ["../../assets/images/points/sea-night-small.webp","../../assets/images/points/sea-night.webp"],
 ],
 ice:[
  ["../../assets/images/points/ice-day-small.webp","../../assets/images/points/ice-day.webp"],
  ["../../assets/images/points/ice-night-small.webp","../../assets/images/points/ice-night.webp"],
 ],
}
const pointFocus={mountain:.51,grass:.5,desert:.5,lake:.62,city:.62,forest:.55,farm:.66,sea:.37,ice:.45}
const pointImages=new Map(),pointDraws=new WeakMap()
function pointImage(id,night,large){
 const key=id+night+(large?'-full':'-small')
 let image=pointImages.get(key)
 if(!image){
  image=new Image()
  image.decoding='async'
  image.ready=new Promise(resolve=>{
   image.onload=image.onerror=()=>{image.onload=image.onerror=null;resolve()}
  })
  image.src=pointArt[id][night][+large]
 }
 pointImages.delete(key)
 pointImages.set(key,image)
 // Retain at most the active pair of full-resolution exposures.
 if(large){
  const full=[...pointImages.keys()].filter(k=>k.endsWith('-full'))
  if(full.length>2)pointImages.delete(full[0])
 }
 return image
}
function releasePointArt(){
 pointDraws.delete(homeBase)
 delete homeBase.dataset.art
 for(const key of pointImages.keys())if(key.endsWith('-full'))pointImages.delete(key)
}
function pointCrop(id,W,H,aspect){
 const w=Math.max(W,H*aspect),h=w/aspect
 const x=Math.min(0,Math.max(W-w,W/2-w*pointFocus[id]))
 return {x,y:(H-h)*.5,w,h}
}
function pointPlate(canvas,s,night=s[1],thumb=false,finish){
 const id=s[6],ticket={}
 pointDraws.set(canvas,ticket)
 delete canvas.dataset.art
 if(!pointArt[id]){
  proceduralPoint(canvas,s,night,thumb)
  finish?.()
  return
 }
 const large=!thumb||canvas.width>384
 const small=pointImage(id,night,false)
 const full=large?pointImage(id,night,true):small
 if(!thumb){
  const scale=Math.min(devicePixelRatio||1,2,1920/Math.max(innerWidth,innerHeight))
  canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale)
 }
 function draw(image){
  if(pointDraws.get(canvas)!==ticket||!image.naturalWidth)return
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  const crop=pointCrop(id,W,H,image.naturalWidth/image.naturalHeight)
  c.imageSmoothingQuality='high'
  c.drawImage(image,crop.x,crop.y,crop.w,crop.h)
  canvas.dataset.art=id+night+(image===full?'':'-preview')
  ticket.crop=crop
  finish?.()
 }
 if(full.naturalWidth){draw(full);return}
 if(small.naturalWidth)draw(small)
 if(small!==full&&!small.naturalWidth)small.ready.then(()=>{if(!full.naturalWidth)draw(small)})
 function fallback(){
  if(pointDraws.get(canvas)!==ticket)return
  if(small.naturalWidth)draw(small)
  else{proceduralPoint(canvas,s,night,thumb);finish?.()}
 }
 full.ready.then(()=>full.naturalWidth?draw(full):fallback())
}

// Normalized coordinates in the photograph, before the portrait crop.
// Each band describes the visible water between two banks at a given depth.
const pointWater={
 lake:[[.45,.27,.5],[.57,.28,.49],[.68,.41,.48],[.8,.46,.73]],
 city:[[.544,.54,.61],[.60,.525,.643],[.64,.473,.61],[.68,.432,.472]],
 forest:[[.58,.45,.49],[.625,.38,.427],[.66,.355,.401],[.69,.375,.46],[.73,.312,.388],[.765,.266,.35],[.79,.32,.416],[.84,.261,.364]],
 sea:[[.457,.26,1],[.735,.31,1],[1,.535,1]],
 ice:[[.59,.29,.88],[.65,.31,.89],[.735,.38,.62],[.86,.38,.57]],
 farm:[[.615,.794,.82],[.677,.734,.765],[.77,.77,.805],[.895,.868,.94]]
}
function pointAmbient(c,W,H,t){
 const draw=pointDraws.get(homeBase)
 if(!draw?.crop||reduce||view.querySelector('.dusk'))return
 const id=state[6],night=state[1],bands=pointWater[id]
 if(!bands)return
 const crop=draw.crop,scale=W/homeBase.width
 const w=crop.w*scale,h=crop.h*scale,x=crop.x*scale,y=crop.y*scale
 const clear=weatherLevels[0]
 c.save()
 c.translate(x,y)
 // Refract narrow strips of the cached water only. The sky and shore stay fixed.
 const sea=id==='sea',brook=id==='forest',speed=sea?1.65:brook?3.2:.95
 const count=sea?84:brook?30:22
 for(let j=0,k=1;j<count;j++){
  const d=j/count,v=bands[0][0]+d*(bands.at(-1)[0]-bands[0][0])
  while(v>bands[k][0])k++
  const [v0,l0,r0]=bands[k-1],[v1,l1,r1]=bands[k],f=(v-v0)/(v1-v0)
  const left=Math.max(-x,(l0+f*(l1-l0))*w),right=Math.min(W-x,(r0+f*(r1-r0))*w)
  const top=v*h
  if(right-left<3||top+y<0||top+y>H)continue
  const phase=d*39-t*speed+Math.sin(13*d+t*.65)
  const dy=Math.sin(phase)*(.4+d)*(sea?2.5:1.25)
  const size=Math.max(1,(bands.at(-1)[0]-bands[0][0])*h/count)
  c.globalAlpha=(sea?.51:.36)*Math.sin(d*Math.PI)**.55
  c.drawImage(homeBase,(left+x)/scale,(top+y+dy)/scale,(right-left)/scale,size/scale,left,top,right-left,size)
  if(!clear)continue
  c.fillStyle=id==='city'?'#ffd595':'#eefaff'
  for(let i=0;i<3;i++){
   const seed=parts[j*3+i],glint=Math.sin(phase+seed[1]*17+t*seed[2])
   if(glint<.62)continue
   c.globalAlpha=(glint-.62)*clear*(night?.42:.83)
   c.fillRect(left+(right-left)*seed[0],top+dy,1+seed[2]*(sea?7:3),.5+seed[2]*.7)
  }
 }
 // Broken sunlight crossing the rice, and low mist between bamboo trunks.
 if(!night&&clear&&(brook||id==='farm')){
  const v=brook?.39:.595,span=brook?.135:.086
  c.save()
  c.translate(w*(.5+.42*Math.sin(t*.16)),h*v)
  c.scale(w*.32,h*span)
  const light=c.createRadialGradient(0,0,0,0,0,1)
  light.addColorStop(0,brook?'#dbf8ff':'#ffe982')
  light.addColorStop(1,'rgba(255,255,255,0)')
  c.globalAlpha=clear*(.08+.04*Math.sin(t*.87))
  c.fillStyle=light;c.fillRect(-1,-1,2,2)
  c.restore()
 }
 if((brook||id==='farm')&&clear){
  // Tiny motes drifting through sun shafts, intermittent fireflies at night.
  for(let i=0;i<36;i++){
   const [a,b,z]=parts[i],p=a*w+Math.sin(t*.32+i)*18,q=(.34+b*.48)*h+Math.sin(t*.45+13*i)*10
   if(p+x<0||p+x>W||q+y<0||q+y>H)continue
   const pulse=Math.max(0,Math.sin(i*63+t*(.83+z)))**3
   if(pulse<.03)continue
   c.globalAlpha=clear*pulse*(night?.95:.52)
   c.fillStyle=night?'#f7ff95':'#fff2c1'
   if(night){c.shadowBlur=8;c.shadowColor='#dfff56'}
   c.beginPath();c.arc(p,q,.46+z*.95,0,Math.PI*2);c.fill()
  }
 }
 if(id==='city'||id==='farm'&&night){
  const lamps=id==='city'?[[.888,.296],[.353,.618],[.423,.58],[.488,.551],[.752,.558]]:[[.72,.465],[.851,.472],[.592,.47]]
  c.globalCompositeOperation='screen'
  for(const [a,b] of lamps){
   const r=h*.038,g=c.createRadialGradient(a*w,b*h,0,a*w,b*h,r)
   g.addColorStop(0,'#ffc071');g.addColorStop(1,'#ffa03500')
   c.globalAlpha=.17+.066*Math.sin(t*1.2+41*a)+.022*Math.sin(t*3.7+85*b)
   c.fillStyle=g;c.fillRect(a*w-r,b*h-r,r*2,r*2)
  }
 }
 c.restore()
}

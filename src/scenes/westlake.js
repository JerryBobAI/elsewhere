// Anchors on the 1672 × 941 West Lake photograph, before the two door masks.
// The same clock drives the clear and rainy plates during a weather blend.
const westLakeGarden=(()=>{
 const controls=[['lotus','荷花轻颤'],['pads','荷叶起伏'],['dew','叶上露珠'],['petal','落瓣'],['willow','柳枝'],['boat','小船与倒影']]
 const patches=new WeakMap()
 const {sin,cos,PI}=Math
 // Centre, radii and pivot for a flower, leaf or hanging shoot. The soft
 // margins are outside the moving silhouette, never at the petal tips.
 const flowers=[[254,703,139,90,787],[264,591,86,61,667],[421,604,61,45,661],
  [485,569,47,30,619],[645,606,53,35,674],[882,645,57,35,684],[997,690,78,51,769],[1542,758,98,65,820]]
 const pads=[[534,814,194,96,883],[703,754,97,46,787],[894,716,92,50,743],
  [1135,659,83,47,704],[1055,834,156,90,884],[1280,791,149,83,869],[579,705,67,41,735]]
 const willow=[[376,246,47,190,51],[446,145,46,144,4],[529,119,50,110,1],[174,247,47,155,86],[83,317,44,174,125]]
 function patch(photo,anchor){
  let set=patches.get(photo)
  if(!set){set=new Map();patches.set(photo,set)}
  if(set.has(anchor))return set.get(anchor)
  const [x,y,w,h]=anchor
  const tile=document.createElement('canvas')
  tile.width=2*w;tile.height=2*h
  const ink=tile.getContext('2d')
  ink.drawImage(photo,w-x,h-y)
  ink.globalCompositeOperation='destination-in'
  ink.translate(w,h);ink.scale(w,h)
  const edge=ink.createRadialGradient(0,0,.8,0,0,1)
  edge.addColorStop(0,'#fff');edge.addColorStop(1,'transparent')
  ink.fillStyle=edge;ink.fillRect(-1,-1,2,2)
  set.set(anchor,tile)
  return tile
 }
 // The cabin windows are open. Leave the far bank visible through them,
 // and extend nearby colours only a few pixels under the moving outline.
 const hull=new Path2D('M1250 391L1267 382H1359L1373 391V395H1250Z M1261 392H1266V424H1261Z M1281 392H1286V424H1281Z M1322 392H1326V424H1322Z M1339 392H1345V424H1339Z M1356 392H1361V424H1356Z M1289 420V411H1297V420Z M1309 420V412H1314V420Z M1230 418Q1245 422 1262 423V417H1361V423Q1377 423 1390 417Q1386 431 1368 437H1252Q1238 434 1230 418Z')
 const boats=new WeakMap()
 function launch(photo){
  if(boats.has(photo))return boats.get(photo)
  const sprite=document.createElement('canvas')
  sprite.width=192;sprite.height=64
  const ink=sprite.getContext('2d')
  ink.translate(-1214,-376)
  ink.fill(hull)
  ink.globalCompositeOperation='source-in'
  ink.drawImage(photo,0,0)
  const base=document.createElement('canvas')
  base.width=192;base.height=64
  const bg=base.getContext('2d')
  bg.drawImage(photo,-1214,-376)
  const mask=ink.getImageData(0,0,192,64).data,pixels=bg.getImageData(0,0,192,64),a=pixels.data
  for(let y=3;y<61;y++)for(let x=3;x<189;x++){
   const i=4*(192*y+x)
   if(!mask[i+3])continue
   for(const d of [-768,768,4,-4]){
    const j=i+3*d
    if(mask[j+3])continue
    for(let k=0;k<3;k++)a[i+k]=a[j+k]
    break
   }
  }
  bg.putImageData(pixels,0,0)
  const boat={base,sprite}
  boats.set(photo,boat)
  return boat
 }
 function rock(c,photo,t){
  const {base,sprite}=launch(photo)
  const heave=.78*sin(1.72*t)+.36*sin(.91*t+.6),drift=1.15*sin(.67*t)
  const roll=.006*sin(1.72*t+.84)+.002*sin(2.31*t)
  c.drawImage(base,1214,376)
  // The photograph already contains the reflection. Let it follow the
  // waterline, attenuating the displacement with distance below the hull.
  for(let i=0;i<38;i++){
   const d=i/38,f=1-d
   const dx=f*(drift+1.09*sin(.65*i-t*1.72+.25*sin(i*.28+t))+
    .73*sin(i*.29+t*1.22)*sin(i*.35-t*.89))
   c.globalAlpha=Math.min(1,f*4)
   c.drawImage(photo,1227,436+i*2,168,2.2,1227+dx,436+i*2+heave*f,168,2.3)
  }
  c.globalAlpha=1
  c.save();c.translate(1310+drift,436+heave);c.rotate(roll)
  c.drawImage(sprite,-96,-60);c.restore()
 }
 // A short gust travels across the pond. Droplets share the inclination
 // of their particular leaf, including the impact recoil during rain.
 function draw(c,photo,t,enabled,period,wet){
  if(enabled('boat'))rock(c,photo,t)
  const wind=x=>.65*sin(t*1.29-x*.008)+.28*sin(t*2.13-x*.013)+.18*sin(t*.67+x*.019)
  const light=({dawn:1,day:.81,dusk:.58,night:.27})[period]??.86
  function sway(anchor,kind){
   const [x,y,w,h,pivot]=anchor
   const f=wind(x),reed=kind==='willow',leaf=kind==='pads'
   const bend=reed?.017*f:leaf?.012*f:.023*f+.004*sin(4.7*t+x)
   c.translate(x,pivot);c.rotate(bend)
   if(leaf)c.scale(1,1+.018*sin(t*1.43-x*.016))
   c.translate(-x,-pivot)
   c.drawImage(patch(photo,anchor),x-w,y-h)
  }
  function bead(x,y,r,shine){
   c.save();c.translate(x,y);c.scale(r,r*.74)
   c.fillStyle='rgba(4,42,28,.48)'
   c.beginPath();c.ellipse(.18,.4,1,.84,0,0,2*PI);c.fill()
   const g=c.createLinearGradient(0,-1,0,1)
   g.addColorStop(0,'#eaffffce');g.addColorStop(.36,'#4e908864')
   g.addColorStop(.68,'#23554486');g.addColorStop(1,'#ddffeda6')
   c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,2*PI);c.fill()
   c.fillStyle='#fff';c.globalAlpha*=light*(.55+.45*shine)
   c.beginPath();c.ellipse(-.32,-.46,.27+.19*shine,.21+.09*shine,-.45,0,2*PI);c.fill()
   c.restore()
  }
  for(const anchor of willow)if(enabled('willow')){
   c.save();sway(anchor,'willow');c.restore()
  }
  for(const [i,anchor] of pads.entries()){
   c.save()
   const [x,y,w,h,pivot]=anchor
   const impact=wet&&enabled('splash')
   const age=(t+i*1.37)%(2.17+i*.19)
   const hitX=x+.2*w*sin(13*i+t-age),hitY=y-.12*h
   if(enabled('pads')){
    if(impact&&age<.55)c.translate(0,2.5*sin(age*21)*Math.exp(-age*6))
    sway(anchor,'pads')
   }
   if(enabled('dew')){
    const phase=(t+4.81*i)%15
    for(let j=0;j<4;j++){
     const u=sin(i*87+j*4.8)*.48,v=cos(j*17+i*9)*.28
     if(i===1&&u<0||i===2&&v>.1||i===3&&Math.abs(u)<.2)continue
     const size=(j===0?4.2:1.7+j*.33)*(i===1||i===6?.74:1)
     const flash=Math.max(0,sin(1.63*t+i*4+j*1.7))**8
     bead(x+u*w,y+v*h,size,flash)
    }
    // Roll down the vein into the cupped centre, then settle behind its fold.
    if(phase<4.5&&[0,4,5,6].includes(i)){
     const f=phase/4.5,u=f*f*(3-2*f)
     c.save();c.globalAlpha=Math.min(1,phase*2,(4.5-phase)*2)
     bead(x+w*(.43-.4*u)+1.6*sin(PI*u),y-h*.43+(pivot-y+h*.43)*u,3.3+u,1-u)
     c.restore()
    }
   }
   if(impact&&age<.42){
    const f=age/.42
    c.globalAlpha=1-f*f
    for(let j=0;j<5;j++){
     const a=j*2.4+i
     bead(hitX+cos(a)*f*21,hitY+sin(a)*f*6-(45+26*sin(j+i))*f*(1-f),1.55-.7*f,.85)
    }
   }
   c.restore()
  }
  if(enabled('lotus'))for(const anchor of flowers){
   c.save();sway(anchor,'lotus');c.restore()
  }
  if(enabled('petal')){
   const cycle=Math.floor(t/13),age=t%13
   const [x,y,w]=flowers[[4,6,2,5][cycle%4]]
   if(age<3.7){
    const f=age/3.7
    c.save()
    c.translate(x+w*.46+47*f+10*sin(9*f),y+7+77*f**1.45+3*sin(14*f))
    c.rotate(.7+.96*sin(11*f));c.scale(1,.26+.74*Math.abs(cos(10*f)))
    c.globalAlpha=Math.min(1,age*3,(3.7-age)*2)*(wet?.76:1)
    const pink=c.createLinearGradient(-6,0,6,0)
    pink.addColorStop(0,'#ffefd8');pink.addColorStop(1,'#e96691')
    c.fillStyle=pink;c.beginPath();c.moveTo(-6,0);c.bezierCurveTo(-2,-5,6,-5,7,-2)
    c.quadraticCurveTo(6,5,-6,0);c.fill();c.restore()
   }
  }
 }
 // Two layers of lake haze. Cache at photo resolution so the far bank
 // remains continuous through the water crop, boat windows and willow.
 const foggy=new WeakMap()
 function mist(photo){
  if(foggy.has(photo))return foggy.get(photo)
  const canvas=document.createElement('canvas')
  canvas.width=photo.width;canvas.height=photo.height
  const c=canvas.getContext('2d')
  c.drawImage(photo,0,0)
  const haze=document.createElement('canvas')
  haze.width=420;haze.height=128
  const ink=haze.getContext('2d'),pixels=ink.createImageData(420,128)
  const clamp=v=>Math.max(0,Math.min(1,v))
  // Deterministic, elongated eddies. Keep the tower roof legible and
  // leave clear water around the launch and the suspended willow tips.
  const lattice=Float32Array.from({length:1024},(_,i)=>sin(i*71.27+cos(i*39.44)*8))
  function noise(u,v){
   const x=Math.floor(u),y=Math.floor(v),i=x+y*61
   const a=(u-x)**2*(3-2*(u-x)),b=(v-y)**2*(3-2*(v-y))
   const row=j=>lattice[j&1023]*(1-a)+lattice[(j+1)&1023]*a
   return row(i)*(1-b)+row(i+61)*b
  }
  for(let j=0;j<128;j++)for(let i=0;i<420;i++){
   const x=i*4,y=j*4,k=(420*j+i)*4
   const n=noise(x/240,y/70)+.42*noise(x/87,y/21)+.17*noise(x/40,y/9)
   const band=(mid,r)=>Math.exp(-(((y-mid)/r)**2))
   const valley=band(260+42*sin(x*.006)+26*n,90)*(.36+.13*n)
   const bank=band(397+12*n,39+11*n)*(.57+.16*n)
   const low=band(426+6*n,13)*(.16+.095*n)
   const willow=clamp((x-348)/210)*.85+.15
   const tower=1-.75*clamp((96-Math.abs(x-1010))/45)*clamp((300-y)/70)
   const boat=1-.52*clamp((186-Math.abs(x-1310))/125)*clamp((y-324)/72)
   const alpha=clamp(valley*tower+bank+low)*willow*boat*clamp((504-y)/43)
   pixels.data[k]=218;pixels.data[k+1]=232;pixels.data[k+2]=229;pixels.data[k+3]=alpha*255
  }
  ink.putImageData(pixels,0,0)
  c.drawImage(haze,0,0,1680,512)
  c.clip(hull);c.drawImage(photo,0,0)
  foggy.set(photo,canvas)
  return canvas
 }
 // Camera, rain streaks and the weather blend still run every frame.
 // Reuse the slower garden between ticks, including on a reversal.
 const frames=new WeakMap()
 const keys=['daily',...controls.map(([key])=>key),'splash']
 function view(photo,now,enabled,period,wet){
  const tick=Math.floor(now/50)
  const mask=keys.reduce((bits,key,i)=>bits|(enabled(key)?1<<i:0),0)
  if(!mask)return photo
  let frame=frames.get(photo)
  if(!frame){
   const canvas=document.createElement('canvas')
   canvas.width=photo.width;canvas.height=photo.height
   frame={c:canvas.getContext('2d')}
   frames.set(photo,frame)
  }
  const {c}=frame
  if(frame.tick!==tick||frame.mask!==mask||frame.period!==period){
   const t=tick*.05
   c.drawImage(photo,0,0)
   if(enabled('daily')){
    c.save();c.scale(photo.width,photo.height)
    driftWestLake(c,photo,t)
    c.restore()
   }
   draw(c,photo,t,enabled,period,wet)
   Object.assign(frame,{tick,mask,period})
  }
  return c.canvas
 }
 return {controls,view,mist}
})()

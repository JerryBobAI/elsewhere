// Texture-space coordinates. Each plane is painted directly after its photo,
// under the same transform and masks. All planes sample one continuous clock.
const stayLife=(()=>{
 const {sin,cos,PI}=Math
 const crops=new WeakMap(),signals=new WeakMap()
 let dirty
 function begin(){dirty=new Path2D()}
 function finish(canvas){
  const base=detailBounds.get(canvas)
  if(base instanceof Path2D)dirty.addPath(base)
  else if(base)dirty.rect(...base)
  detailBounds.set(canvas,dirty)
  dirty=null
 }
 function crop(photo,part,x,y,w,h,sy,sh){
  let bank=crops.get(photo)
  if(!bank)crops.set(photo,bank=new Map())
  if(bank.has(part))return bank.get(part)
  const tile=document.createElement('canvas')
  tile.width=Math.ceil(2*w*photo.width/320)
  tile.height=Math.ceil(2*h*sh/180)
  const ink=tile.getContext('2d')
  ink.drawImage(photo,(x-w)*photo.width/320,sy+(y-h)*sh/180,2*w*photo.width/320,2*h*sh/180,0,0,tile.width,tile.height)
  ink.translate(tile.width/2,tile.height/2)
  ink.scale(tile.width/2,tile.height/2)
  const g=ink.createRadialGradient(0,0,.59,0,0,1)
  g.addColorStop(0,'black');g.addColorStop(1,'transparent')
  ink.globalCompositeOperation='destination-in'
  ink.fillStyle=g;ink.fillRect(-1,-1,2,2)
  bank.set(part,tile)
  return tile
 }
 // Sample an immutable piece of the source once. A displacement field
 // inside that piece leaves the frame, stem and edges in place. The sample
 // coordinates are in the original image, even for a two-storey atlas.
 function material(photo,part,sy,sh){
  let bank=crops.get(photo)
  if(!bank)crops.set(photo,bank=new Map())
  if(bank.has(part))return bank.get(part)
  const [kind,X,Y,W,H,,gain=1,outline]=part
  const sx=photo.width/320,scale=sh/180
  const x=Math.max(0,Math.floor((X-W)*sx)),y=Math.max(0,Math.floor((Y-H)*scale))
  const w=Math.min(photo.width-x,Math.ceil((X+W)*sx)-x)
  const h=Math.min(sh-y,Math.ceil((Y+H)*scale)-y)
  const tile=document.createElement('canvas')
  tile.width=w;tile.height=h
  const ctx=tile.getContext('2d')
  ctx.drawImage(photo,x,sy+y,w,h,0,0,w,h)
  const frame=ctx.getImageData(0,0,w,h),dst=frame.data,src=dst.slice()
  const boat=kind==='hull',swell=kind==='swell',fire=kind==='fire',fall=kind==='fall'
  // Rasterise the contour once, in the same 320 × 180 coordinates as
  // the stop. Keep a soft sampling margin at the edges of the crop.
  let mask
  if(outline){
   ctx.clearRect(0,0,w,h);ctx.save()
   ctx.translate(-x,-y);ctx.scale(sx,scale)
   ctx.shadowColor='black';ctx.shadowBlur=boat?3:5
   ctx.fill(new Path2D(outline));ctx.restore()
   mask=ctx.getImageData(0,0,w,h).data
  }
  const grain=kind==='grain',stream=kind==='stream',surf=kind==='foam'
  const water=swell||stream||surf||kind==='mirror'||kind==='liquid'
  const upright=kind==='flower'||grain||fire
  const highlight=kind==='glint',shadow=kind==='shade',lightOnly=highlight||shadow
  const plant=grain||kind==='leaf'||kind==='flower'
  const textile=kind==='cloth'
  const vertical=boat||swell||fall||surf
  const stride=vertical?w*4:4
  // Bound sampling once. Skip the transparent margins of each scanline.
  const start=new Int32Array(h).fill(w),end=new Int32Array(h)
  const grip=new Float32Array(w*h)
  for(let r=0,i=0;r<h;r++)for(let u=0;u<w;u++,i++){
   const a=(u+.5)/w*2-1,b=(r+.5)/h*2-1
   const edge=mask?mask[4*i+3]/255*Math.min(1,u/6,r/6,(w-u-1)/6,(h-r-1)/6):
    Math.min(1,Math.max(0,(1-a*a-b*b)*2.7))
   // Keep cutout boundaries transparent. Only the body of a flame
   // shimmers, never the stove's bars or the wall beyond it.
   const opacity=src[4*i+3]/255
   dst[4*i+3]*=edge*opacity
   const height=upright?(1-b)*.5:(1+b)*.5
   const free=boat||water||fall||lightOnly?1:plant||textile?height*(.48+.72*height):height
   const lit=fire?Math.max(0,Math.min(1,(src[4*i]-src[4*i+2]-55)/90)):1
   const margin=stream?Math.min(r,h-1-r,u,w-1-u):vertical?Math.min(r,h-1-r):Math.min(u,w-1-u)
   grip[i]=Math.min(edge*free*opacity*lit*gain,margin/10)
   if(grip[i]){if(start[r]===w)start[r]=u;end[r]=u+1}
  }
  // The waterline is in photo coordinates and can slope along a raft.
  // Keep the hull rigid. Below it the reflected image gradually loses
  // coherence as successive wave crests cross it.
  const surface=boat||swell||surf||stream||kind==='mirror'
  const line=boat?new Float32Array(w):null
  if(boat){
   const [height,slope=0]=part[8]
   for(let u=0;u<w;u++)line[u]=(height+slope*((x+u)/sx-X))*scale-y
  }
  // Interpolate both axes along the creek, including subpixel movement
  // around the bend. The eight-pixel margin is reserved in grip.
  function channel(k,d,ch){
   const a=k+ch,dx=-d,dy=-d*part[9],u=Math.floor(dx),v=Math.floor(dy)
   const j=a+4*(u+v*w),l=j+4*w,f=dx-u
   const top=src[j]+f*(src[j+4]-src[j])
   return top+(dy-v)*(src[l]+f*(src[l+4]-src[l])-top)
  }
  const across=surface||grain||lightOnly?new Float32Array(w):null
  let last,lastWindow
  const wave=new Float32Array(w)
  function draw(c,t,hit=2,opening){
   const rate=fire||fall?22:surface?24:lightOnly?16:18
   const tick=Math.floor(t*rate)
   if(tick!==last||lastWindow!==opening){
    // In a stationary room only the opening sees the outer two planes.
    // The sampling source remains intact, including neighbours outside it.
    const x0=opening?Math.max(0,Math.floor(opening[0]*sx)-x-3):0
    const y0=opening?Math.max(0,Math.floor(opening[1]*scale)-y-3):0
    const x1=opening?Math.min(w,Math.ceil(opening[2]*sx)-x+3):w
    const y1=opening?Math.min(h,Math.ceil(opening[3]*scale)-y+3):h
    if(x1<=x0||y1<=y0)return
    last=tick;lastWindow=opening
    const s=tick/rate
    const kick=hit<.6?2.6*sin(hit*22)*Math.exp(-hit*6):0
    const gust=(.61*sin(1.43*s-X*.021)+.26*sin(2.36*s-X*.032)+.13*sin(3.8*s))*
     (.82+.23*sin(.57*s-X*.008)+.15*cos(.32*s+Y*.04))
    // Small craft respond sooner than the raft. Phase is shared with
    // the first few reflected rows, then disperses in the surface chop.
    const pitch=s*(1.29+11/(W+18))
    const heave=boat?1.48*sin(pitch)+.58*sin(.91*s+.7)+.24*sin(2.49*s):0
    const roll=boat?1.84*sin(pitch+.96)+.58*sin(2.12*s):0
    for(let u=0;u<w;u++){
     const a=u/w-.5
     if(surface){
      const a=(x+u)/sx
      wave[u]=sin(a*.123-1.07*s+.39*sin(a*.051+s*.45))
      across[u]=sin(a*.37+1.41*s+.7)
      continue
     }
     if(lightOnly||grain){
      const pos=(x+u)/sx
      // Dappled light shifts around the same branches. A travelling
      // band of brightness belongs on the crop, not on a solid wall.
      wave[u]=shadow?sin(pos*.31+1.2*gust)*cos(pos*.077+gust):
       sin(pos*(highlight?.28:.135)-2.17*s+Y*.06)
      across[u]=shadow?cos(pos*.19-.68*gust):cos(pos*.056-1.03*s+.4*gust)
      continue
     }
     wave[u]=textile?1.8*sin(a*11-1.36*s)+.6*cos(a*23+s):
      plant?.8*sin(a*7-1.7*s)+.41*cos(a*21+s*2.4):
      water?.44*sin(u*.077-2.63*s):
      fall?.36*sin(u*.46+3*s):.38*sin(a*9-2.53*s)+.21*sin(a*18-3.1*s)
    }
    for(let r=y0;r<y1;r++){
     const left=Math.max(start[r],x0),right=Math.min(end[r],x1)
     if(left>=right)continue
     const b=r/h,travel=fall?4*Math.sqrt(1+r):0
     // Two crossing wave trains, compressed into the distance. Reuse
     // column and row phases instead of taking sines for every pixel.
     const phase=surface?(y+r)/scale*(2.53-.0056*(y+r)/scale):0
     const crest=surface?sin(phase-2.14*s):0
     const cross=surface?.52*sin(phase*1.63+1.68*s):0
     const breaker=surf?sin((y+r)/scale*.89-s*2.55):0
     const push=surface?.63*cos(phase-2.14*s):
      fire?2.4*sin(7*s+b*5)+1.1*sin(12*s-b*7):
      fall?2.3*sin(travel-10*s)+1.5*sin(travel*.53-5*s):
      grain?2.7*gust+1.5*sin(2*s-b*5):
      textile?5*gust+1.62*sin(2.25*s-b*5):
      plant?4.2*gust+1.24*sin(1.76*s-b*4):
      water?1.25*sin(r*.38-2.1*s)+.72*sin(r*.23+3.2*s):
      3.8*gust+1.29*sin(2*s-b*5)
     const rowWind=grain||lightOnly?sin((y+r)/scale*.38+s*1.04):0
     const flicker=fire?1+.16*sin(8*s+b*6)+.09*cos(11*s-b*4):
      fall?1+.095*sin(travel-10*s):1
     for(let u=left,i=r*w+u;u<right;u++,i++){
      if(!grip[i])continue
      const k=i*4
      if(lightOnly){
       // Vary existing reflected light along the grain of timber, metal
       // or tile. Never draw an independent bright line across a prop.
       const field=shadow?wave[u]*rowWind+.57*across[u]*gust:
        wave[u]*(.76+.24*rowWind)+.48*across[u]+.3*rowWind
       const factor=1+grip[i]*(highlight?.15:.089)*field
       dst[k]=src[k]*factor;dst[k+1]=src[k+1]*factor;dst[k+2]=src[k+2]*factor
       continue
      }
      // Maximum combined displacement is below ten source pixels.
      let displacement
      if(surface){
       const ripple=push+crest*wave[u]+cross*across[u]
       if(boat){
        const depth=Math.min(1,Math.max(0,(r-line[u])/(scale*5)))
        displacement=(heave+roll*(u/w-.5))*(1-depth)+depth*(1.3*ripple+.26*heave)
       }else if(stream){
        // Advect the current along the bend between the rocks. The
        // return stroke fades while a second parcel takes over.
        const cycle=s*part[8]+.12*wave[u]+.056*crest
        const f=cycle-Math.floor(cycle),g=f<.5?f+.5:f-.5
        const weight=1-Math.abs(f*2-1),travel=grip[i]*10
        for(let ch=0;ch<3;ch++){
         const a=channel(k,(f-.5)*travel,ch),b=channel(k,(g-.5)*travel,ch)
         dst[k+ch]=b+weight*(a-b)
        }
        continue
       }else if(surf)displacement=-1.36*breaker+.47*ripple
       else displacement=ripple*(.57+.97*b)+.32*crest*across[u]
      }else if(grain)displacement=push+wave[u]*(2.5+rowWind)+1.2*across[u]
      else displacement=push+wave[u]+kick
      const d=Math.max(-9,Math.min(9,displacement*grip[i]))
      const n=Math.floor(d),f=d-n
      const j=k+n*stride,l=j+stride
      if(src[j+3]!==255||src[l+3]!==255){dst[k]=src[k];dst[k+1]=src[k+1];dst[k+2]=src[k+2];continue}
      dst[k]=(src[j]+(src[l]-src[j])*f)*flicker
      dst[k+1]=(src[j+1]+(src[l+1]-src[j+1])*f)*flicker
      dst[k+2]=(src[j+2]+(src[l+2]-src[j+2])*f)*flicker
     }
    }
    ctx.putImageData(frame,0,0,x0,y0,x1-x0,y1-y0)
   }
   c.drawImage(tile,x/sx,y/scale,w/sx,h/scale)
  }
  bank.set(part,draw)
  return draw
 }
 // Observe the existing loop, including its random offset and slow pitch drift.
 // No new sound path to the speakers and no wall-clock imitation of the bell.
 function watchBell(source){
  if(!source)return
  const meter=source.context.createAnalyser()
  meter.fftSize=1024
  source.connect(meter)
  signals.set(source,{meter,data:new Float32Array(meter.fftSize)})
 }
 function ringing(){
  const probe=signals.get(bus?.study?.positions.signal?.s)
  if(!probe)return false
  probe.meter.getFloatTimeDomainData(probe.data)
  return probe.data.some(x=>Math.abs(x)>.002)
 }
 function paint(c,id,plane,photo,now,alt,x,y,w,h,sy=0,sh=photo.height,season,opening,period){
  const daily=plane==='daily'
  const parts=daily?details[id]:plane===2&&season?landscapes[id]?.[season]:
   plane===1&&season&&porches[id]?.[season]||rooms[id]?.[plane]
  if(!parts||now==null)return
  const active=api.on(daily?'daily':'life'+plane)
  const reflection=id==='maldives'&&plane===2&&api.on('daily')
  if(!active&&!reflection)return
  c.save()
  c.translate(x,y);c.scale(w/320,h/180)
  const m=c.getTransform(),t=now*.001
  const wet=alt&&climates[id]?.[0]==='rain'
  const shower=wet||id==='bali'
  function area(x,y,w,h){
   if(dirty)dirty.rect(Math.floor(m.e+(x-w)*m.a)-3,Math.floor(m.f+(y-h)*m.d)-3,
    Math.ceil(2*w*m.a)+6,Math.ceil(2*h*m.d)+6)
  }
  function light(x,y,w,h,color,a){
   c.save();c.translate(x,y);c.scale(w,h)
   const g=c.createRadialGradient(0,0,0,0,0,1)
   g.addColorStop(0,color);g.addColorStop(1,color+'00')
   c.globalAlpha=a;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  if(daily){
   if(id==='yangshuo'||id==='wuzhen'||id==='amalfi')stayElements.river(c,photo,t,area,opening,id)
   if(id==='cotswolds'&&!alt&&season!=='winter'&&period!=='night')stayElements.dapple(c,photo,t,area,period)
  }
  if(id==='maldives'){
   if(plane===2)stayElements.lagoon(c,photo,t,area,opening,active,reflection)
   if(plane===1)stayElements.eaves(c,photo,t,area)
  }
  if(id==='lapland'&&(!season||season==='winter')){
   if(plane===2)stayElements.spruce(c,photo,t,area,period==='night'||!period)
   if(daily)stayElements.northernLights(c,photo,t,area)
  }
  for(const part of parts){
   const [kind,X,Y,W,H,phase=0,strength=1]=part
   // Review pages without season metadata retain their original cues.
   if(season){
    if(kind==='powder'&&season!=='winter')continue
    if(id==='cotswolds'&&season!=='summer'&&kind==='petal')continue
    if((id==='lapland'&&season==='summer'&&(plane===0||period==='night')||id==='hemu'&&season!=='winter')&&(kind==='fire'||kind==='lamp'||kind==='hearth'))continue
   }
   if(id==='xindu'&&season&&season!=='autumn'&&kind==='gold')continue
   if(opening&&(X+W+3<opening[0]||Y+H+3<opening[1]||X-W-3>opening[2]||Y-H-3>opening[3]))continue
   const px=m.e+m.a*X,py=m.f+m.d*Y
   const rx=(W+3)*m.a,ry=(H+3)*m.d
   if(px+rx<0||py+ry<0||px-rx>c.canvas.width||py-ry>c.canvas.height)continue
   const s=t-phase,wind=.69*sin(s*1.51)+.23*sin(2.73*s+.6)+.08*sin(4.27*s)
   const wave=sin(s*1.94)*.68+sin(s*3.37)*.32
   area(X,Y,W+3,H+3)
   switch(kind){
   case 'hearth':stayHearth.paint(c,id,photo,s,area);break
   case 'glint':case 'shade':case 'cloth':case 'leaf':case 'flower':case 'hull':case 'mirror':case 'grain':
   case 'fire':case 'fall':case 'foam':case 'swell':case 'stream':
    if(id==='solo'){
     // Historical comparison only. Keep the original motion here.
     const boat=kind==='hull'||kind==='mirror'
     const dy=boat?wave*(kind==='mirror'?.52:.33):wet&&kind!=='cloth'?.32*(1+sin(4*s)):.07*wind
     const dx=boat?.18*wind:strength*wind*(kind==='cloth'?.36:.56)
     const pivot=kind==='flower'||kind==='grain'?H:-H
     const tile=crop(photo,part,X,Y,W,H,sy,sh)
     c.save()
     c.translate(X+dx,Y+dy)
     if(boat)c.rotate(wave*.006)
     else c.transform(1,0,-dx/pivot,1,0,0)
     c.drawImage(tile,-W,-H,2*W,2*H)
     c.restore()
    }else{
     const exposed=shower&&plane!==0&&(kind==='flower'||kind==='leaf')
     const interval=(wet?2.2:3.8)+.31*sin(X)
     const hit=exposed?(s+10+X*.33)%interval:2
     material(photo,part,sy,sh)(c,s,hit,opening)
     if(wet&&kind==='leaf'&&part[8]){
      // Include the whole drop path even between drops.
      const [tx,ty]=part[8],age=(hit-.29)/.43
      area(tx,ty+7,2,9)
      if(hit>.29&&hit<.72)light(tx,ty+14*age*age,.47,.65+age,'#e1faff',.84*sin(PI*age))
     }
    }
    break
   case 'liquid':
    material(photo,part,sy,sh)(c,s)
    c.save()
    c.lineWidth=.22;c.strokeStyle='#fff7df'
    for(let j=0;j<2;j++){
     const a=.7*sin(s*1.71+j*.88)+PI*j
     c.globalAlpha=.31+.22*sin(s*2.15+j)
     c.beginPath();c.ellipse(X,Y+.16*wave,W*.79,H*.61,0,a,a+1.13);c.stroke()
    }
    c.restore()
    break
   case 'sun':
    if(!alt)light(X+W*.18*wind,Y,W,H,'#432607',.23-.2*wind)
    break
   case 'mist':{
    // Wisps travel along the distant ridge. Fade at both ends of the
    // valley, before the same parcel starts again behind the trees.
    for(let j=0;j<7;j++){
     const f=(s*.048+j*.38197+1)%1
     light(X+W*1.46*(f-.5),Y+H*(.38*sin(j*7)+.12*sin(s*.8+j)),
      W*.27,H*(.34+.12*cos(j*5)),'#e4edf3',.16*sin(PI*f)**2)
    }
    break
   }
   case 'lamp':{
    const hearth=id==='hemu'||id==='lapland'
    const pulse=hearth?(.075+.32*stayHearth.heat(s))*strength:.16+.05*wind
    light(X+W*.07*wind,Y,W*.8,H,'#ff9d32',pulse)
    break
   }
   case 'bell':
    if(ringing())light(X,Y,W,H,'#ff3c0b',.56+.42*sin(t*12))
    break
   case 'shower':case 'drip':{
    if(!shower)break
    // Fade under the eaves before the foreground sill or tiled floor.
    const count=wet?12:7
    const roof=Y-H
    area(X,(roof+170)/2,W+4,(170-roof)/2+3)
    c.save();c.fillStyle=c.strokeStyle=period==='night'?'#b6cbd5':'#e0f3f7'
    for(let j=0;j<count;j++){
     const x=X+W*.87*sin(j*17.71+X)
     const floor=138+4*sin(13.7*j+X)
     const interval=(wet?1.07:1.56)+.58*(1+sin(j*33+X))
     const age=((s+j*1.83+30)%interval)/.69
     if(age>=1)continue
     const a=x+1.35*age
     const b=roof+(floor-roof)*age*age
     c.globalAlpha=.58*Math.min(1,age*8,(1-age)*12)
     c.beginPath();c.ellipse(a,b,.16,.28+1.45*age,.015,0,PI*2);c.fill()
    }
    c.restore()
    break
   }
   case 'powder':{
    // Each eave or birch releases a short, separate flurry. Fine snow
    // drifts farther and lingers after the denser grains have fallen.
    const age=(s+23+X*.073)%(6.8+X*.009)
    if(age>2.6)break
    c.save();c.fillStyle=period==='night'?'#b3cce1':'#f1f8ff'
    for(let i=0;i<42;i++){
     const a=age-(i%9)*.045
     if(a<0)continue
     const z=a*a*(.24+.2*(1+sin(i*5)))
     if(z>1)continue
     const dx=.18*sin(i*37)+.22*a+.071*a*cos(i*7)
     c.globalAlpha=.72*Math.min(1,a*8,(1-z)*3)
     c.beginPath();c.ellipse(X+W*dx,Y-H+2*H*z,.13+.064*sin(i),.18+.1*a,.23,0,PI*2);c.fill()
    }
    c.restore()
    break
   }
   case 'petal':case 'gold':{
    c.save()
    for(let j=0;j<4;j++){
     const f=(s*(.082+.012*j)+10+j*.382)%1
     const k=f*(1.52+.36*sin(j+X))
     if(k>=1)continue
     const a=X+W*(.29*sin(j*12)+.36*k+.16*sin(k*10+j))
     const b=Y-H+2*H*k
     c.globalAlpha=sin(PI*k)*(period==='night'?.32:.86)
     c.fillStyle=kind==='gold'?(j%2?'#f1ac39':'#da882c'):(j%2?'#ffb1bc':'#ffd5cc')
     c.beginPath();c.ellipse(a,b,.9,.12+.35*Math.abs(sin(j+5*s)),sin(s*3+j),0,2*PI);c.fill()
    }
    c.restore()
    break
   }
   }
  }
  c.restore()
 }
 // Rows correspond to room, threshold and landscape, plus the lavender field.
 // Within a row a shared phase couples a shadow or reflection to its source.
 const rooms={
  lapland:[
   [['hearth',298,108,13,13],['lamp',276,149,22,7,.08],['lamp',195,151,51,5,.17],['lamp',8,90,11,18]],
   [['fire',18,137,4,7],['lamp',18,144,12,15],['lamp',29,157,28,8,.09]],
   []],
  lijiang:[
   [['cloth',30,141,9,16,0,.42],['flower',30,77,19,16,.3,1.12],['cloth',24,43,16,30,.11,.56],['leaf',270,25,7,23,.63,.62]],
   [['flower',22,88,19,21],['leaf',19,19,16,17,.36,.83],['leaf',28,112,18,14,.27]],
   [['flower',296,103,16,14,.4],['flower',284,113,9,10,.75,.72],['leaf',44,14,26,12,.53,.68,'M20 2H71L54 14L63 23L35 20Z'],['flower',54,91,10,20,.62,.68]]],
  maldives:[
   [['cloth',273,87,24,73,0,1.5,'M255 14H302L290 121V157L250 151Z'],['flower',47,82,13,14,.55]],
   [],
   []],
  yangshuo:[
   [['leaf',44,47,9,20],['flower',54,89,12,14,.44],['cloth',263,98,10,44,.34,.86],['leaf',39,29,8,11,.24,.5]],
   [['shade',298,59,16,17,.34,.67],['shade',289,124,14,27,.32]],
   [['leaf',105,13,37,13,.16,.72],['leaf',36,71,16,32,.7],['leaf',56,29,24,17,.35,.66],
    ['hull',268,143,52,37,.33,1.06,'M217 123L268 119V108H298L315 115H320V176L219 150Z',[142,.21]]]],
  banna:[
   [['cloth',270,74,4,12,.03,1.45],['flower',302,83,14,17,.18],['lamp',271,40,16,25]],
   [['leaf',17,65,14,30],['leaf',182,19,47,6,.38,.52],['drip',156,53,102,31]],
   [['leaf',108,80,43,25,.3,1,'M68 64Q103 47 147 101Q99 85 68 64Z',[146,100]],['leaf',79,109,26,30,.7,1,'M56 83Q90 86 102 135Q73 119 56 83Z',[101,134]],['leaf',31,151,31,26,.56,.86,'M1 129Q30 125 57 173Q23 142 1 135Z'],['leaf',262,104,26,25,.17],['sun',80,9,19,10]]],
  wuzhen:[
   [['flower',19,59,16,17],['glint',35,96,9,1.4]],
   [['drip',140,52,89,21]],
   [['hull',274,119,43,50,.19,1,'M239 92L245 88V76Q276 66 304 75L306 104L310 110V127L299 126L307 157H250L241 114Z',[116,.22]],
    ['leaf',233,33,12,27,.27,.75],['leaf',221,55,7,23,.8,.58],['leaf',252,27,10,21,.43,.61]]],
  alps:[
   [['lamp',24,46,24,22],['flower',305,78,14,12],['leaf',50,20,7,17,.48,.54]],
   [['flower',300,49,20,18,0,.73,'M281 49L313 32H320V60L299 56L283 66Z']],
   [['grain',246,154,74,26,0,.87,'M175 131L320 147V180H197L194 142H186L186 158L175 146Z'],['grain',52,154,52,26,.8,.8,'M0 137L98 139L95 145H85L80 180H0Z'],['fall',82,45,9,45,0,1,'M78 0H83L84 52L90 88L76 87L80 53Z'],['foam',84,88,11,5]]],
  kamakura:[
   [['flower',305,80,12,16],['shade',43,84,30,20,.3]],
   [['glint',307,34,5,4,.25]],
   [['bell',49,42,8,8],['foam',136,112,16,4],['foam',183,112,22,4,.4],['foam',245,112,29,4,.72],['foam',294,112,9,4,1.15],['glint',106,63,7,1.2],['glint',66,64,11,1.6,.3]]],
  wuyuan:[
   [['flower',276,54,15,17],['glint',55,115,16,2]],
   [['drip',162,60,103,44],['leaf',16,41,15,26]],
   [['leaf',66,16,39,14,0,.68,'M27 4H100L91 18L47 25Z'],['grain',208,145,112,35,0,1,'M101 126L158 111L252 112L268 122L320 116V180H148Z']]],
  como:[
   [['flower',23,78,19,15],['leaf',301,54,16,28,.4],['shade',50,55,11,38]],
   [['leaf',26,19,10,13],['leaf',294,16,22,15,.4],['leaf',244,10,13,9,.68],['shade',30,87,10,44],['leaf',32,17,9,14,.14,.76]],
   [['hull',63,110,14,11,.09,.86,null,[109]]]],
  gulangyu:[
   [['shade',39,123,30,8],['leaf',18,21,16,12],['flower',289,84,12,10,.55],['glint',44,112,19,1.2]],
   [['flower',309,75,10,38],['leaf',302,38,12,24,.47],['leaf',283,9,16,8,.78,.85],['shade',276,103,10,32]],
   [['leaf',198,25,26,15,.4],['flower',158,156,35,16],['flower',115,107,12,12,.62,.69,'M103 98L123 102L125 112L111 117L103 111Z'],['hull',273,78,19,10,.41,.73,null,[80]]]],
  cotswolds:[
   [['flower',17,74,14,16],['glint',38,116,9,1.6],['cloth',272,116,7,10,.42,.5]],
   [['flower',18,71,17,28],['flower',307,61,12,26,.41],['petal',80,103,29,53],['petal',242,102,23,57,3.5]],
   [['flower',55,107,16,15],['flower',272,142,32,22,.51],['leaf',218,25,17,12,.33,.79,'M202 17L232 13L231 28L220 35L208 27Z'],['leaf',206,12,48,11,.77]]],
  bali:[
   [['cloth',54,140,11,27],['cloth',28,63,12,35,.38,.66],['lamp',282,86,13,19]],
   [['shower',102,55,48,30],['shower',217,70,39,46,.85],['flower',15,62,14,15],['leaf',307,64,12,36,.31,.7]],
   [['leaf',41,105,41,49,0,.83,'M0 63Q60 77 78 150Q32 98 0 94Z'],['leaf',269,134,51,24,.52,.79,'M218 153Q257 103 320 116V123Q265 114 218 153Z'],['leaf',114,33,22,14,.76,.63,'M92 34Q113 12 136 38L129 44L113 36L100 43Z'],['shade',192,101,51,9,1.1]]],
  xindu:[
   [['cloth',303,60,12,15,.17,.52],['glint',281,99,9,6,.6],['flower',50,56,18,14]],
   [['cloth',294,134,5,11,.27,.66]],
   [['leaf',93,21,21,16,0,.73],['gold',98,66,42,48],['gold',132,69,21,38,4],['foam',166,142,19,4,.24],['foam',243,168,27,5,.53]]],
  amalfi:[
   [['cloth',299,132,14,26,.3,1.17],['leaf',10,65,8,24,.43,.75],['leaf',13,109,9,20,.1,.81]],
   [['leaf',87,23,18,11],['leaf',63,16,14,12,.81,.68],['leaf',206,16,23,10,.31],['flower',16,94,14,12,.68]],
   [['flower',58,142,58,38,0,.85,'M0 108L29 126L51 133L62 147L84 142L111 174V180H0Z'],['leaf',282,69,19,33],['leaf',288,117,16,20,.39,.62],...stayElements.amalfiBoats]],
  westlake:[
   [['flower',18,61,15,18],['leaf',301,74,17,13,.47],['liquid',31,137,6,1]],
   [['cloth',304,57,2,11,.13,.81]],
   [['mirror',195,94,28,8],['mirror',102,91,17,7,.5]]],
  solo:[
   [['cloth',21,61,15,44]],
   [['glint',122,104,4,10],['glint',131,111,2,4,.33]],
   [['leaf',177,32,25,15],['leaf',238,26,29,17,.6]],
   [['grain',68,148,48,27],['grain',111,136,24,21,.52],['grain',217,144,33,24,.96],['grain',269,152,39,22,1.4]]],
  erhai:[
   [['cloth',20,60,17,43],['flower',40,85,14,13,.52]],
   [['shade',73,128,49,8,.5],['liquid',41,127,10,2],['liquid',69,127,10,2,.3],['glint',115,115,14,3,.45],['glint',81,102,9,4,.76,.58]],
   [['leaf',121,18,27,17],['leaf',199,30,33,26,.51,.83,'M166 5H228L225 51L213 42L193 49L178 34Z'],['hull',116,86,11,8,.13,1,'M106 79H126V93H106Z',[83]],['cloth',220,127,6,11,.5,.48,'M215 122L223 119L225 136H215Z']]],
  tuscany:[
   [['flower',21,74,20,19],['leaf',16,45,15,16,.47]],
   [['flower',305,102,14,25],['shade',31,96,19,43],['flower',278,143,10,9,.6,.7],['leaf',13,46,12,24,.21]],
   [['flower',189,78,4,21,0,.42],['grain',70,147,23,33,0,.75,'M56 133L75 122L82 132L52 178Z'],['grain',192,134,66,31,.7,.83,'M138 113L179 110L180 127L196 129L198 110L257 114L257 152L186 130Z']]],
  hemu:[
   [['hearth',51,106,14,15],['lamp',58,68,7,6,.04,.69],['cloth',282,92,13,23,.45,.8],['lamp',73,156,22,5,.05,.62]],
   [['powder',62,51,22,37],['powder',240,51,19,36,4],['powder',48,137,10,11,1.3],['glint',33,125,24,4,.42]],
   [['powder',62,69,20,25,5],['powder',236,86,15,22,2.3],['leaf',250,44,19,32,0,.4],['leaf',94,20,26,18,.4,.52]]]
 }
 // Outdoor additions use the same photo coordinates at every stop.
 // Share the descriptors across frames so material() retains its cached mask.
 // Remove the seasonal props with their photo. A bare arch, timber
 // post or wicker basket must never inherit the flower's displacement.
 const ivy=[['leaf',15,59,14,35,.3,.64],['leaf',305,48,11,23,.88,.63]]
 const vine=[['leaf',9,20,8,17,.3,.69],['leaf',278,15,14,13,.7,.62],['shade',30,87,10,44]]
 const porches={
  cotswolds:{spring:ivy,autumn:ivy,winter:[['glint',290,142,6,1,.6]]},
  alps:{winter:[]},
  como:{summer:vine,autumn:vine}
 }
 // These are in the outdoor photo's coordinates. The daily switch
 // isolates the water from the vessel, the shore and foreground props.
 const details={
  kamakura:[['swell',215,95,99,10,.39,.89,'M118 86H316V102H118Z']],
  yangshuo:[], // continuous river surface in stayElements
  wuzhen:[],
  como:[['swell',25,110,25,6,.16,.98],['mirror',160,143,160,37,.35,1.14,
   'M1 114H46L50 122H77V108L101 109L235 112L319 114V180H1Z']],
  gulangyu:[['swell',303,79,17,7,.87,1,'M286 74H320V85H296L286 81Z'],
   ['mirror',230,76,21,7,.32,.7,'M211 71H251V76L228 82Z']],
  amalfi:[],
  xindu:[['stream',132,106,29,8,.5,.76,'M119 100L146 101L158 105L121 113H106L138 105Z',-.67,-.32],
   ['stream',89,120,44,12,.2,1,'M65 118L123 110L128 115L89 121L109 125L89 125L78 124L53 126Z',-.86,-.18],
   ['stream',161,141,85,22,0,1.14,'M105 125L136 126L182 136L228 148L233 156L170 153L143 139L125 136L116 131L107 130Z',.86,.28],
   ['stream',230,164,90,16,.31,1.18,'M148 151L183 154L201 152L267 159L265 164L320 169V180H177Z',.77,.24]],
  cotswolds:[],lapland:[]
 }
 const landscapes={}
 for(const [id,planes] of Object.entries(rooms)){
  const base=planes[2]
  const evergreen=id==='banna'||id==='yangshuo'
  landscapes[id]={spring:base,summer:base,
   autumn:id==='tuscany'?base.filter(([kind])=>kind!=='grain'):base,
   winter:base.filter(([kind])=>(evergreen||kind!=='leaf')&&kind!=='grain'&&!(kind==='flower'&&id==='cotswolds'))}
 }
 function landscape(id,seasons,...parts){
  const views=landscapes[id]
  for(const season of seasons)views[season]=views[season].concat(parts)
 }
 // The summer garden already has its own cut-out boat and wake.
 landscape('westlake',['spring','autumn','winter'],
  ['hull',251,81,21,13,.21,.82,null,[83]])
 landscape('westlake',['spring','autumn'],['leaf',55,32,30,31,.25,.63])
 landscape('westlake',['autumn'],['flower',90,143,41,22,.62,.57])
 landscape('westlake',['spring','winter'],['swell',158,133,67,24,.44,.68])
 // The lotus pond opens to water in spring. Stay above the exposed
 // stems in winter and below the boat silhouette in both seasons.
 landscape('westlake',['spring','winter'],
  ['mirror',156,111,146,12,.48,.86],['swell',249,133,50,8,.6,.63])
 landscape('westlake',['autumn'],['leaf',65,17,14,14,.2,.63],
  ['flower',97,139,26,15,.7,.72],['flower',226,152,35,19,.26,.82])
 landscape('erhai',['winter'],['leaf',174,20,8,16,.54,.52],['leaf',236,25,9,19,.22,.41])
 landscape('erhai',['summer'],['flower',315,81,5,29,.16,.74])
 landscape('yangshuo',['summer','winter'],['leaf',26,61,13,19,.4,.7])
 landscape('banna',['summer','winter'],['flower',51,93,8,23,.33,.78],
  ['leaf',46,36,13,31,.65,.67,'M36 54L43 15L53 7L57 22L45 65Z'])
 landscape('wuzhen',['spring','summer','autumn'],['flower',53,60,9,18,.77,.8])
 // The same breeze reaches the hedge behind the lawn. In frost only
 // the tips of the bare shrubs above the dry stone wall's foot flex.
 landscape('cotswolds',['spring','summer','autumn'],
  ['flower',167,90,14,8,.5,.87],['flower',198,86,15,8,.23,.82])
 landscape('cotswolds',['winter'],['flower',164,92,11,6,.34,.54],['flower',192,91,8,5,.16,.47])
 landscape('cotswolds',['spring'],['flower',257,155,18,15,.44,.64])
 landscape('cotswolds',['summer'],['flower',19,55,17,25,.4,.83])
 landscape('cotswolds',['autumn'],['flower',37,114,16,16,.54,.78])
 landscape('cotswolds',['winter'],['flower',74,113,11,12,.15,.42])
 landscape('alps',['autumn','summer'],['flower',132,115,6,8,.53,.64])
 landscape('bali',['summer','autumn'],['leaf',157,62,15,11,.64,.61],
  ['grain',187,146,29,7,.43,.72,'M158 141L213 146L209 151L165 146Z'])
 landscape('xindu',['spring','summer','autumn'],['leaf',55,44,18,19,.45,.72],
  ['grain',230,115,39,4,.14,.7])
 landscape('gulangyu',['summer'],['leaf',135,18,22,12,.6,.71])
 landscape('amalfi',['spring','summer'],['leaf',269,41,14,9,.13,.81])
 const green=['summer','autumn']
 landscape('lapland',green,
  ['flower',173,94,5,13,.21,.5],['flower',202,94,5,10,.76,.46],
  ['grain',123,126,28,11,.12,.72],['grain',195,134,41,13,.59,.84])

 landscape('hemu',green,
  ['leaf',236,44,21,23,.4,.77],['leaf',72,19,23,16,.66,.71],
  ['grain',116,126,26,14,.35,.78],['grain',178,115,23,10,.74,.71])
 // Evergreen shrubs along the lane, clear of tiled roofs and paving.
 landscape('lijiang',['spring','summer','winter'],
  ['flower',99,91,12,11,.1,.75],['flower',130,100,6,8,.6,.59],
  ['flower',202,100,6,9,1.2,.55],['flower',223,95,15,12,.84,.76])
 landscape('tuscany',['summer','spring','autumn'],
  ['flower',38,46,13,44,.25,.76],['flower',263,40,14,38,.69,.82])
 landscape('tuscany',['autumn'],
  ['flower',101,93,4,17,.8,.54],['flower',136,98,6,24,.35,.76],
  ['grain',210,137,24,9,.7,.42,'M189 130L234 141V145L189 135Z'])
 landscape('wuyuan',['spring','summer','autumn'],
  ['grain',132,147,25,18,.51,.68,'M108 131H154L145 161H126Z'])
 landscape('wuyuan',['winter'],['mist',171,36,78,17,.2],
  ['grain',180,133,50,7,.13,.42,'M130 133L230 126V131L130 138Z'])
 landscape('alps',['winter'],['mist',163,66,49,12,.56],
  // Snow weighs down the outer twigs. Keep the trunk and chalet roofs fixed.
  ['flower',119,90,10,16,.21,.57,'M109 92L117 79L126 75L128 87L124 91L127 99L121 105L112 99Z'],
  ['flower',142,89,12,16,.48,.65,'M132 74L143 77L153 88L152 99L145 103L136 98L139 90L134 87Z'])
 function mark(x,y,w,h){
  if(dirty)dirty.rect(Math.floor(x)-3,Math.floor(y)-3,Math.ceil(w)+6,Math.ceil(h)+6)
 }
 // Follow the edge of the chair, armrest and stone parapet. This
 // layer sits behind the boat and uses only the light in the photo.
 const lakeSurface=['swell',115,99,115,20,0,.85,
  'M1 80H223L211 99L169 101L168 108L171 109L165 112L163 117H1Z']
 const terrace=[lakeSurface]
 function lake(c,photo,now,parts=terrace){
  c.save();c.scale(photo.width/320,photo.height/180)
  for(const part of parts)material(photo,part,0,photo.height)(c,now*.001)
  c.restore()
 }
 const api={paint,lake,begin,finish,mark,watchBell,on:()=>true}
 return api
})()

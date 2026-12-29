// Provence, photo coordinates (1672 x 941). The review player can switch
// the rendering treatment without replacing the camera, plates or audio.
const manorLife=(()=>{
 const {sin,cos,min,max}=Math
 const cache=new WeakMap()
 const clamp=x=>min(1,max(0,x))
 const gust=(t,x)=>.56*sin(1.32*t-.006*x)+.28*sin(2.08*t-.011*x+.7)+.16*sin(3.21*t-.018*x)
 const daylight=({period})=>({night:.17,dawn:.62,dusk:.72}[period]??1)
 function mark(c,x,y,w,h){
  const m=c.getTransform()
  stayLife.mark(m.e+x*m.a,m.f+y*m.d,w*m.a,h*m.d)
 }
 // A moving sample replaces its original texel rather than painting a
 // second, translucent leaf on top. Only the leaf tips have alpha.
 function patch(photo,x,y,w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  ctx.drawImage(photo,x,y,w,h,0,0,w,h)
  const src=ctx.getImageData(0,0,w,h).data,dst=ctx.createImageData(w,h)
  const a=dst.data
  // Interpolate at subpixel offsets. Row endpoints remain fixed. A grid
  // is shared by adjacent samples so there are no hard patch boundaries.
  let last
  const row=new Float32Array(w),prev=new Float32Array(w)
  return (c,time,offset,target)=>{
   mark(c,x,y,w,h)
   const tick=Math.floor(time*20)
   if(last!==tick){
    last=tick
    for(let r=0;r<h;r+=12){
     prev.set(row)
     const bottom=min(r+12,h),end=bottom===h
     for(let j=0;j<w;j+=12){
      const limit=min(j+12,w),l=j?row[j]:0
      const b=end||limit===w?0:offset(x+limit,y+bottom,tick/20)
      for(let i=j;i<limit;i++)row[i]=l+(b-l)*(i-j)/(limit-j)
      if(limit<w)row[limit]=b
     }
     for(let v=r;v<bottom;v++){
      const f=(v-r)/(bottom-r)
      for(let u=0,k=4*v*w;u<w;u++,k+=4){
       const d=prev[u]+(row[u]-prev[u])*f
       const n=Math.floor(d),b=d-n,l=k+4*n
       if(!b){for(let j=0;j<4;j++)a[k+j]=src[l+j];continue}
       a[k]=src[l]+(src[l+4]-src[l])*b
       a[k+1]=src[l+1]+(src[l+5]-src[l+1])*b
       a[k+2]=src[l+2]+(src[l+6]-src[l+2])*b
       a[k+3]=src[l+3]+(src[l+7]-src[l+3])*b
      }
     }
    }
    if(target)target.putImageData(dst,x,y)
    else ctx.putImageData(dst,0,0)
   }
   if(!target)c.drawImage(canvas,x,y)
  }
 }
 function sample(img,name,...box){
  let set=cache.get(img)
  if(!set)cache.set(img,set={})
  return set[name]??=patch(img,...box)
 }
 // Follow the branch below the sloping beam. The bunches at x=710 and
 // x=980 stay attached. Bare winter canes have no flutter.
 function canopy(c,img,back,t){
  if(back.season==='winter'){c.drawImage(img,0,0);return}
  const boxes=[[747,153,194,142],[1037,115,297,131]]
  // Join the moving tips to the beam before camera scaling. Complementary
  // antialiased clips leave a bright one-pixel seam under fractional zoom.
  let set=cache.get(img)
  if(!set)cache.set(img,set={})
  if(!set.vine){
   const canvas=document.createElement('canvas')
   canvas.width=img.width;canvas.height=img.height
   set.vine=canvas.getContext('2d')
   set.vine.drawImage(img,0,0)
  }
  for(const box of boxes){
   const [left,top,w]=box
   sample(img,left,...box)(c,t,(x,y,s)=>{
    const free=clamp((y-top-18)/85)*clamp(min(x-left,left+w-x)/30)
    return free*(3.3*gust(s,x)+1.25*sin(s*2.9-x*.049+y*.021))
   },set.vine)
  }
  c.drawImage(set.vine.canvas,0,0)
 }
 function field(c,photo,t){
  const {img,season}=photo
  const scale=({winter:.19,autumn:.39,spring:.78}[season]??1)
  // Paths widen toward the viewer. Allow the narrow stubble to move
  // less than flowering stems. Near and distant rows meet the gust at
  // different times, and close spikes bend independently at their tips.
  function bend(x,y,s){
   const z=clamp((y-523)/404)
   const path=clamp((Math.abs(x-785)-122-z*119)/62)
   // A gust reaches the far rows first and travels diagonally.
   // A lull lets the short stems settle before the next front.
   const phase=s-.0026*y-.001*x
   const envelope=.77+.19*sin(phase*.76)+.18*cos(phase*1.21)
   const tip=.67+.21*sin(x*.084+y*.031)+.12*cos(x*.12-y*.053)
   return envelope*scale*path*z*tip*(5.9*gust(phase,x)+1.8*sin(phase*2.3+x*.052+y*.023))
  }
  sample(img,'west',0,520,686,421)(c,t,bend)
  sample(img,'east',885,520,787,421)(c,t,bend)
 }
 function desk(c,room,t){
  sample(room.img,'linen',0,38,175,530)(c,t,(x,y,s)=>
   clamp((155-x-y*.18)/45)*clamp(y/280)*3.1*gust(s-.4-y*.0007,y*.28))
  // Soft daylight follows the edge of the open book and dies away at night.
  mark(c,155,657,333,98)
  c.save()
  c.clip(new Path2D('M159 741L225 665Q305 641 358 665Q391 643 486 667L487 750Q383 731 320 747Q242 731 159 741'))
  const x=266+12*gust(t,937)
  const g=c.createLinearGradient(x,650,x+108,710)
  g.addColorStop(0,'transparent');g.addColorStop(.52,'#613811');g.addColorStop(1,'transparent')
  c.globalAlpha=daylight(room)*(.11+.055*gust(t,864))
  c.fillStyle=g;c.fillRect(155,657,333,98);c.restore()
 }
 // Keep the moving table on the same camera path. Recover local contrast
 // before magnification, once per plate, without sharpening the matte.
 const tables=new WeakMap()
 function table(img){
  if(tables.has(img))return tables.get(img)
  const surface=document.createElement('canvas')
  surface.width=550;surface.height=490
  const ctx=surface.getContext('2d')
  ctx.drawImage(img,-503,-440)
  const frame=ctx.getImageData(0,0,550,490),out=frame.data,src=out.slice()
  for(let y=2;y<250;y++)for(let x=2;x<548;x++){
   const i=4*(550*y+x),k=.61*clamp((250-y)/42)
   for(let j=i;j<i+3;j++){
    const blur=(src[j-8]+src[j+8]+src[j-4400]+src[j+4400])*.25
    out[j]+=max(-16,min(16,k*(src[j]-blur)))
   }
  }
  ctx.putImageData(frame,0,0)
  tables.set(img,surface)
  return surface
 }
 // The original breakfast plate contains a second sun centred just
 // below its beam. Continue the neighbouring wood through that flare.
 const beams=new WeakMap()
 function beam(c,img){
  let wood=beams.get(img)
  if(!wood){
   wood=document.createElement('canvas')
   wood.width=201;wood.height=83
   const ink=wood.getContext('2d')
   ink.drawImage(img,1049,51,201,83,0,0,201,83)
   ink.globalCompositeOperation='destination-in'
   for(const [x,y] of [[85,0],[0,26]]){
    const g=ink.createLinearGradient(0,0,x,y)
    g.addColorStop(0,'transparent');g.addColorStop(1,'black')
    ink.fillStyle=g;ink.fillRect(0,0,201,83)
   }
   beams.set(img,wood)
  }
  c.drawImage(wood,1248,51)
 }
 let shadeTile
 function leafShadow(){
  if(!shadeTile){
   shadeTile=document.createElement('canvas')
   shadeTile.width=shadeTile.height=68
   const ctx=shadeTile.getContext('2d'),g=ctx.createRadialGradient(34,34,0,34,34,34)
   g.addColorStop(0,'#35230d');g.addColorStop(1,'rgba(53,35,13,0)')
   ctx.fillStyle=g;ctx.fillRect(0,0,68,68)
  }
  return shadeTile
 }
 function breeze(c,terrace,back,t){
  const winter=back.season==='winter'
  const wind=gust(t,1545)
  // The folded top and tassels resting on the ground stay anchored.
  sample(terrace,'throw',1160,634,230,248)(c,t,(x,y,s)=>{
   const drop=clamp((y-656)/157)*clamp((862-y)/41)
   const hem=clamp(min(x-1184+(y-790)*.26,1330-x-(y-750)*.31)/32)
   return hem*drop*(4.3*gust(s-.26-(y-670)*.002,1350)+1.32*sin(3*s-.032*y+.064*x))
  })
  if(winter){
   // The vine is bare. Olive tips and low silver shrubs catch the wind.
   sample(terrace,'olive',420,174,184,181)(c,t,(x,y,s)=>{
    const edge=clamp(1-((x-508)/90)**2-((y-261)/86)**2)
    return edge*2.8*gust(s-y*.002,x)
   })
   sample(terrace,'silver',996,546,128,54)(c,t,(x,y,s)=>{
    const tip=clamp(1-((x-1060)/62)**2-((y-570)/23)**2)
    return tip*1.85*gust(s-.4,x)
   })
   return
  }
  if(back.period==='night')return
  c.save()
  const m=c.getTransform()
  if((!back.period||back.period==='day')&&m.e+1410*m.a<c.canvas.width){
   // Attenuate the photographed rays as foliage shades the opening.
   // Keep the centre fixed, and move the leaf shadow across it.
   mark(c,1410,0,262,215)
   const x=1550+wind*33,y=80+gust(t,1410)*12
   const shade=c.createRadialGradient(x,y,3,x,y,95)
   shade.addColorStop(0,'#2e270b');shade.addColorStop(.39,'#5c4115');shade.addColorStop(1,'rgba(84,54,10,0)')
   c.globalAlpha=.32-.27*wind
   c.fillStyle=shade;c.fillRect(1410,0,262,215)
  }
  // Foliage moves across the sun before the shadow crosses the stone.
  mark(c,550,735,530,184)
  c.translate(790,826);c.transform(1,-.15,.36,.48,0,0)
  for(let i=0;i<12;i++){
   const d=.74*gust(t-.12,1545)+.26*gust(t-.19,1450+i*21)
   const x=-178+i*32+16*d,y=67*sin(i*13.2)+8*wind
   c.globalAlpha=daylight(back)*(.16-.115*d)
   c.drawImage(leafShadow(),x-34,y-34)
  }
  c.restore()
 }
 function carafe(c,front,t){
  const bottle=table(front.img)
  c.save();c.translate(503,440)
  // Refract only the submerged reflections. Keep the glass rim rigid.
  c.save();c.clip(new Path2D('M105 108Q141 119 174 108Q180 142 146 149Q104 151 105 108'))
  sample(bottle,'water',101,99,80,55)(c,t,(x,y,s)=>
   clamp((151-y)/14)*(1.8*gust(s,915)+.9*sin(.36*y-3.8*s+.093*x)))
  c.restore()
  mark(c,98,91,83,64)
  const light=daylight(front),d=gust(t,915)
  c.lineCap='round'
  for(let i=0;i<3;i++){
   c.globalAlpha=light*(.37+.22*sin(t*2.2+i))
   c.strokeStyle=i===1?'#574221':'#ffffed'
   c.lineWidth=i===1?.62:1.14
   const a=.25+i*1.91+.39*gust(t,i*123)
   c.beginPath();c.ellipse(140,107+.52*d,34-i*3,5.9-i*.7,0,a,a+1.25);c.stroke()
  }
  const x=126+7*d
  const g=c.createLinearGradient(x-5,0,x+6,0)
  g.addColorStop(0,'rgba(255,248,185,0)');g.addColorStop(.52,'#fffada');g.addColorStop(1,'rgba(255,248,185,0)')
  c.globalAlpha=light*(.33+.17*d);c.fillStyle=g
  c.beginPath();c.ellipse(x,127,5,14,-.19,0,Math.PI*2);c.fill()
  c.restore()
 }
 // Refract the stream itself. Its cross-section narrows as it falls.
 // Pixels outside the jet (especially the metal lip) remain untouched.
 const jets=new WeakMap()
 function fountain(c,back,t){
  let jet=jets.get(back.img)
  if(!jet){
   const canvas=document.createElement('canvas')
   canvas.width=48;canvas.height=120
   const ctx=canvas.getContext('2d')
   ctx.drawImage(back.img,-438,-464)
   const frame=ctx.getImageData(0,0,48,120)
   jet={ctx,frame,src:frame.data.slice()}
   jets.set(back.img,jet)
  }
  const {ctx,frame,src}=jet,out=frame.data
  mark(c,407,459,150,140)
  for(let y=0;y<120;y++){
   const u=y/114,fall=Math.sqrt(.12+u)-.3464
   const center=9+54*u-23*u*u
   const phase=fall*47-t*28
   const f=clamp((y-1)/7)*clamp((117-y)/9)
   const wobble=f*(.81*sin(phase)+.54*sin(phase*1.61+1.4))
   for(let x=0;x<48;x++){
    const r=x-center,edge=clamp((6.2-2.1*u-Math.abs(r))*.75)*f
    if(!edge)continue
    const shift=wobble*edge,n=Math.floor(shift),b=shift-n
    const i=4*(48*y+x),l=i+4*n
    const shine=edge*(32*sin(phase+.86*r)+19*cos(phase*1.41-r*.52))
    for(let j=0;j<3;j++)out[i+j]=src[l+j]+b*(src[l+j+4]-src[l+j])+shine
   }
  }
  ctx.putImageData(frame,0,0)
  c.drawImage(ctx.canvas,438,464)
  c.save()
  c.beginPath();c.ellipse(478,579,67,10,0,0,Math.PI*2);c.clip()
  sample(back.img,'pool',408,566,140,28)(c,t,(x,y,s)=>
   1.35*sin(Math.hypot(x-478,(y-579)*5)*.55-s*9)+.6*gust(s,x))
  c.restore()
  c.save();c.lineCap='round'
  for(let i=0;i<12;i++){
   const f=(t*(2.3+.31*(i%4))+i*.618)%1
   const side=(i%2?1:-1)*(4+i*1.45)
   c.globalAlpha=(.54+.36*daylight(back))*sin(Math.PI*f)
   c.fillStyle='#fffef4'
   c.beginPath();c.arc(478+side*f,579-(6+i%5)*4*f*(1-f),.5+.25*(i%3),0,Math.PI*2);c.fill()
  }
  for(let i=0;i<5;i++){
   const f=(t*(.68+.027*i)+i*.21)%1,a=i*3.76+.26*f
   c.globalAlpha=.49*(1-f);c.lineWidth=.83;c.strokeStyle='#ebfaff'
   c.beginPath();c.ellipse(478,579,6+55*f,1+7*f,0,a,a+2.34);c.stroke()
  }
  c.restore()
 }
 return {canopy,desk,table,beam,breeze,carafe,field,fountain,classic:false}
})()

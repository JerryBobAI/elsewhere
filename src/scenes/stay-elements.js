// Coordinates follow the photographed layers, before the walk transform.
// Cache immutable samples per exposure. Never sample a previous animation frame.
const stayElements=(()=>{
 const {sin,cos,min,max,exp}=Math
 const clamp=v=>min(1,max(0,v))
 const tiles=new WeakMap()
 function tile(photo,x,y,width,height){
  let map=tiles.get(photo)
  if(!map)tiles.set(photo,map=new Map())
  const key=[x,y,width,height].join()
  if(map.has(key))return map.get(key)
  const canvas=document.createElement('canvas'),w=canvas.width=width*4,h=canvas.height=height*4
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(photo,-x*4,-y*4,1280,720)
  const frame=ctx.getImageData(0,0,w,h),src=frame.data.slice()
  const item={ctx,w,h,src,dst:frame.data,show(c){
   ctx.putImageData(frame,0,0);c.drawImage(canvas,x,y,width,height)
  }}
  map.set(key,item)
  return item
 }
 // Use the same silhouettes for rigid motion and water occlusion. Leave
 // openings between the stays and mast so the sea continues behind them.
 const amalfiBoats=[
  ['hull',214,96,13,8,.27,.78,
   'M205 99.4V97H207L207.6 94.6H211V92.5H212V91.4H213.4V93.5L218.8 95L221.5 96.7L225.5 97.5L222.7 100.6Z',[100,.05]],
  ['hull',245,100,8,11,1.4,.86,
   'M239.7 106.7L240 103.7L243.6 92H244.3L240.9 103.6L243.6 104V91.4H245L248.9 104L250.8 105L249.7 107.6Z M245 95L245 103.3L247.9 103.6Z',[107,.07]],
  ['hull',258,89,10,8,.76,.53,
   'M251.2 91.6V89.5L253 89L254 88L256.2 87V84H257.8V87L260.6 88L262.3 89.4L265.4 90L263.3 92.3Z',[92,.04]]
 ]
 // Exclude banks, foreground vegetation, boats and oars before sampling.
 // Bounds and contours are in the original 320 × 180 landscape coordinates.
 const waters={
  yangshuo:[40,96,280,84,'M46 101H215L320 104V107H267V118H216V135L320 158V180H97V161H84L76 157L73 151L54 142L46 129Z'],
  wuzhen:[0,72,320,108,'M0 138L15 132L30 127L35 122L55 115L77 113L78 102L102 101L109 97L117 92L132 89L149 88L151 76L194 82L196 88L239 96L246 112L276 123L291 124L301 130L310 127L320 128V180H0Z'],
  // Follow the inlet between the two domes, then the stepped rooftops.
  // Separate cutouts for each boat leave the water between them connected.
  amalfi:[136,72,152,108,
   'M140 91L147 89L147 87L176 86L185 85L178 82L193 80L217 78L249 77L253 74H275V96L267 101L264 109L271 106L263 115V131L268 139L281 149L267 174L255 166L239 161L232 155L222 153L216 144L209 139L207 134L200 133L198 122L190 119L186 119L185 114L178 111L173 111L166 109L166 104L163 104L162 101L159 95L157 97L156 101L154 102L152 104L150 104Q148 98 145 97L140 94Z']
 }
 function river(c,photo,t,area,opening,id){
  const [ox,oy,width,height,path]=waters[id]
  if(opening&&opening[3]<oy)return
  const patch=tile(photo,ox,oy,width,height)
  const {src,dst,w,h,ctx}=patch
  const canal=id==='wuzhen',sea=id==='amalfi'
  if(!patch.masked){
   ctx.clearRect(0,0,w,h);ctx.save()
   ctx.setTransform(4,0,0,4,-4*ox,-4*oy)
   ctx.fill(new Path2D(path))
   ctx.restore()
   const mask=ctx.getImageData(0,0,w,h).data
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4
    let a=mask[k+3]
    for(let r=3;r<=9&&a;r+=3){
     const l=4*min(i,r),b=4*min(w-i-1,r),q=w*r*4
     if(j<r||!mask[k-l-q+3]||!mask[k+b-q+3]||
       (j+r<h&&(!mask[k-l+q+3]||!mask[k+b+q+3]))){a=(r-3)*28;break}
    }
    dst[k+3]=a
   }
   if(sea){
    // The bank needs a broad safety margin. At the boats use a much
    // narrower feather and shorten the sampling offset towards the hull.
    ctx.clearRect(0,0,w,h);ctx.save()
    ctx.setTransform(4,0,0,4,-4*ox,-4*oy)
    ctx.lineJoin='round'
    for(const boat of amalfiBoats){
     const hull=new Path2D(boat[7])
     for(const [width,alpha] of [[3,.09],[2.3,.2],[1.65,.38],[1.1,.65],[.65,1]]){
      ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.stroke(hull)
     }
     ctx.fill(hull)
    }
    ctx.restore()
    const hulls=ctx.getImageData(0,0,w,h).data
    const freedom=patch.freedom=new Uint8Array(w*h)
    for(let k=3;k<dst.length;k+=4){
     freedom[k>>2]=255-hulls[k]
     dst[k]*=freedom[k>>2]/255
    }
   }
   patch.masked=true
  }
  const left=opening?max(0,Math.floor((opening[0]-ox-2)/2)*8):0
  const right=opening?min(w,(opening[2]-ox+2)*4):w
  const bottom=opening?min(h,(opening[3]-oy+2)*4):h
  t*=canal?.73:sea?1.23:1
  for(let j=0;j<bottom;j++){
   const d=j/4,z=clamp(d/65),v=(sea?3.34:1.74)*d/(1+.009*d)
   // Only the shallow river reveals a stationary gravel bed.
   const depth=canal||sea?1:clamp((h-1-j)/64),scale=.18-.09*z
   let dx,dy,gain
   for(let i=left;i<=right+7;i+=8){
    const u=(i/4-120)*scale
    // Break up long parallel bands on open water. Short wind ripples
    // cross the slower swell, with different phases along the coast.
    const ripple=sea?sin(2.84*u+.67*v-1.92*t+sin(1.34*u-.41*v+t)):0
    const phase=sea?1.4*ripple+.82*sin(1.27*u-.24*v+1.16*t):0
    const a=sin(v+phase+.48*u-2.65*t+.65*sin(.38*v-.81*u+.87*t))
    const b=sin(1.62*v-.72*phase-.71*u-3.27*t+.42*a)
    const cross=sin(.73*v+.48*phase+.79*u+1.83*t)
    const nx=(canal?.54+1.18*z:1.1+2.2*z)*(a+.73*b+.6*cross)
    const ny=depth*(canal?.61+1.03*z:sea?.58+.94*z:.85+1.6*z)*(.86*a+.51*b+.33*cross)
    const slope=sea?.39*a+.26*b+.21*cross+.14*ripple:.49*a+.31*b+.2*cross
    const light=1+depth*((sea?.145:.04)*slope+(sea?.23:.06)*max(0,slope)**3)
    if(i>left)for(let x=i-8;x<i&&x<right;x++){
     const k=(j*w+x)*4
     if(!dst[k+3])continue
     const f=(x-i+8)/8,free=sea?patch.freedom[k>>2]/255:1
     const px=max(0,min(w-2,x+free*(dx+(nx-dx)*f)))
     const py=max(0,min(h-2,j+free*(dy+(ny-dy)*f)))
     const ix=px|0,iy=py|0,fx=px-ix,fy=py-iy
     const l=(iy*w+ix)*4,r=l+w*4,g=gain+(light-gain)*f
     for(let n=0;n<3;n++){
      const top=src[l+n]+fx*(src[l+n+4]-src[l+n])
      const low=src[r+n]+fx*(src[r+n+4]-src[r+n])
      dst[k+n]=g*(top+fy*(low-top))
     }
    }
    dx=nx;dy=ny;gain=light
   }
  }
  area(ox+width/2,oy+height/2,width/2,height/2)
  patch.show(c)
 }
 // Move only the low-frequency luminance of the photographed leaf shadows.
 // A moving canopy shifts the sunlit gaps, not the grass texture or path.
 function dapple(c,photo,t,area,period){
  const patch=tile(photo,128,96,160,84)
  const {w,h,src,dst}=patch
  if(!patch.light){
   const field=patch.light=new Float32Array(w*h)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,X=128+x/4,Y=96+y/4
    const path=134+max(0,110-Y)*1.65+max(0,Y-122)*1.26
    const flowers=min(273,272-(Y-125)*.97)
    dst[i*4+3]=255*clamp(min(X-path,flowers-X,Y-100,176-Y,X-136)/6)
    if(x<8||y<4||x>=w-8||y>=h-4)continue
    let sum=0
    for(let v=-4;v<=4;v+=2)for(let u=-8;u<=8;u+=4)sum+=src[(i+v*w+u)*4+1]
    field[i]=sum/25
   }
  }
  const field=patch.light,amount=period==='dusk'?.46:period==='dawn'?.72:1
  for(let y=0;y<h;y++){
   const s=t-.33-y*.002
   const gust=sin(1.51*s)+.36*sin(2.73*s+.6)+.17*sin(4.27*s)
   for(let x=0;x<w;x++){
    const i=y*w+x,k=i*4
    if(!dst[k+3])continue
    const dx=14*gust+6*sin(x*.038+y*.054-1.83*t)
    const dy=4.5*gust+4*sin(x*.024-y*.077+2.11*t)
    const j=i+Math.floor(dx)+w*Math.floor(dy)
    const a=dx-Math.floor(dx),b=dy-Math.floor(dy)
    const upper=field[j]+a*(field[j+1]-field[j])
    const lower=field[j+w]+a*(field[j+w+1]-field[j+w])
    const delta=(upper+b*(lower-upper)-field[i])*amount
    const gain=1+max(-.38,min(.68,delta/max(52,field[i])))
    for(let n=0;n<3;n++)dst[k+n]=src[k+n]*gain
   }
  }
  area(208,138,80,42)
  patch.show(c)
 }
 // Separate excess brightness in the existing smoke from the distant forest.
 // Advect density through a widening plume, keeping the mouth fixed.
 function smoke(c,photo,t){
  for(const [x,y,phase] of [[63,79,0],[127,91,1.7]]){
   const patch=tile(photo,x-7,y-22,26,22)
   const {w,h,src,dst}=patch
   if(!patch.density){
    const density=patch.density=new Float32Array(w*h)
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const k=(j*w+i)*4,f=(h-j)/h
     const axis=28+31*f*f
     const mask=clamp((8+25*f-Math.abs(i-axis))/6)*clamp(j/12)*clamp((h-j-1)/5)
     const edge=j*w*4+1
     const background=(src[edge+16]+src[edge+28]+src[edge+368]+src[edge+388])/4
     // Ignore isolated bright needles behind the dissipating tip.
     const radius=min(i,w-i-1,3)
     const mean=(src[k+1]*2+src[k+1-radius*4]+src[k+1+radius*4])/4
     density[j*w+i]=mask*max(0,mean-background-15)
    }
   }
   const density=patch.density
   for(let j=0;j<h;j++){
    const f=(h-j)/h,s=t-f*4.6
    const drift=f*(14*sin(s*.82)+6*sin(s*1.44+phase)+4*sin(s*3.6))
    const pulse=.82+.21*sin(s*2.36+phase)+.15*sin(s*4.3)
    for(let i=0;i<w;i++){
     const k=(j*w+i)*4
     const u=i-drift,v=j+f*5*sin(s*2+i*.11+phase)
     let moving=0
     if(u>=0&&u<w-1&&v>=0&&v<h-1){
      const l=(v|0)*w+(u|0),a=u%1,b=v%1
      moving=pulse*((1-b)*((1-a)*density[l]+a*density[l+1])+b*((1-a)*density[l+w]+a*density[l+w+1]))
     }
     const delta=.84*(moving-density[j*w+i])
     dst[k+3]=255*clamp(min(i,w-1-i,j,h-1-j)/6)
     for(let n=0;n<3;n++)dst[k+n]=src[k+n]+delta
    }
   }
   patch.show(c)
  }
 }
 // Isolate the bright network on the bed from low-frequency sand and
 // fine dark grains. Farther out the moving signal is the reflection itself.
 function caustics({src,w,h}){
  const light=new Float32Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const p=j*w+i,k=p*4
   const d=min(9,i,w-1-i,j,h-1-j)
   const a=d*4,b=a*w
   const base=(src[k-a+1]+src[k+a+1]+src[k-b+1]+src[k+b+1]+
    src[k-a-b+1]+src[k+a+b+1]+src[k+a-b+1]+src[k-a+b+1])/8
   light[p]=max(0,src[k+1]-base+3)*clamp((j-60)/120)
  }
  return light
 }
 function lagoon(c,photo,t,area,opening,bed,far){
  const water=tile(photo,0,63,320,117)
  const {w,h,src,dst}=water,light=water.light??=caustics(water)
  area(160,121.5,160,58.5)
  const left=opening?max(0,opening[0]*4-8):0,right=opening?min(w,opening[2]*4+8):w
  const bottom=opening?min(h,(opening[3]-63)*4+8):h
  // Evaluate crossing swells on the water plane, projecting wavelengths
  // toward the horizon. Interpolate slopes between neighbouring rays.
  const [dx,dy,focus]=water.rays??=Array.from({length:3},()=>new Float32Array(w+8))
  for(let j=0;j<bottom;j++){
   const z=j/h,q=1/(.31+z),v=-q*19,near=clamp((j-55)/132)
   const amp=1+z*6.6
   for(let i=left;i<=right+7;i+=8){
    const u=(i-640)*q*.012
    const a=v+u*.43-1.54*t+.4*sin(u*.7+v*.41-.8*t)
    const b=.68*v-.64*u-1.13*t,cross=1.62*v+u*1.38-2.21*t
    const A=sin(a),B=sin(b),C=sin(cross)
    dx[i]=amp*(.82*B-.47*A+.31*C)
    dy[i]=(amp+.45+near*.85)*(A+.52*B+.21*C)
    focus[i]=.31*cos(a)+.26*cos(b)+.18*cos(cross)
   }
   for(let i=left;i<right;i+=8){
    const ax=(dx[i+8]-dx[i])/8,ay=(dy[i+8]-dy[i])/8,af=(focus[i+8]-focus[i])/8
    let x=dx[i],y=dy[i],f=focus[i]
    for(let r=i;r<min(right,i+8);r++,x+=ax,y+=ay,f+=af){
     const edge=clamp((j-(r<740?3:10+(r-740)*.055))/15)*clamp(min(r,w-1-r,h-1-j)/16)
     if(!edge)continue
     const X=min(w-1.001,r+x*edge),Y=min(h-1.001,j+y*edge),u=X|0,v=Y|0
     const a=X-u,b=Y-v,p=v*w+u,k=j*w+r
     const ray=(light[p]*(1-a)+light[p+1]*a)*(1-b)+(light[p+w]*(1-a)+light[p+w+1]*a)*b
     const gain=bed?edge*(ray*(1+f)-light[k])*.88:0
     const reflection=far?(1-near)*edge*.79:0
     for(let d=0;d<3;d++){
      const l=k*4+d,m=p*4+d
      if(!reflection){dst[l]=src[l]+gain;continue}
      const sample=(src[m]*(1-a)+src[m+4]*a)*(1-b)+(src[m+4*w]*(1-a)+src[m+4*w+4]*a)*b
      dst[l]=src[l]+reflection*(sample*(1+.055*f)-src[l])+gain
     }
    }
   }
  }
  water.show(c)
 }
 // Green emission is advected independently of the star field. Taper at
 // the treeline, including the two tall spruces breaking the horizon.
 function northernLights(c,photo,t,area){
  const sky=tile(photo,66,0,230,95)
  const {src,dst,w,h}=sky
  // Fade displacement itself to zero before the silhouette. Moving an
  // already masked image would move its cut edge into the light curtain.
  if(!sky.limit){
   sky.limit=new Float32Array(w)
   for(let i=3;i<dst.length;i+=4)dst[i]=0
   for(let i=0;i<w;i++){
    const x=i/4+66
    sky.limit[i]=4*min(88,70+Math.abs(x-91)*1.45,78+Math.abs(x-171)*1.7,
     82+Math.abs(x-230),77+Math.abs(x-245),74+Math.abs(x-271),42+(296-x)*1.3)
   }
  }
  for(let i=0;i<w;i++){
   const a=i*.012-.48*t,b=i*.022+.33*t
   const lift=12*sin(a)+6*sin(b)+3*sin(i*.043-.68*t)
   const drift=10*cos(a*.61)+6*sin(b)
   const glow=1+.18*cos(a)+.11*sin(i*.089-.86*t+sin(b))
   for(let j=0;j<h-1;j++){
    const p=j*w+i,k=p*4
    const edge=clamp(min(i,w-1-i)/66)*clamp((sky.limit[i]-j)/55)
    if(!edge)continue
    const x=i+drift*edge,y=max(0,j+lift*edge),u=x|0,v=y|0
    const f=x-u,g=y-v,r=(v*w+u)*4
    // Discard achromatic pinpoints from the moving component, keeping
    // the photographed stars fixed. Resample all colours of the bright core.
    const mask=edge*clamp((max(src[k+1]-src[k+2],src[r+1]-src[r+2])+12)/46)
    const starSource=src[r]>80&&src[r+1]-src[r]<22&&src[r+2]>src[r+1]-10
    dst[k+3]=mask&&!starSource?255:0
    if(!dst[k+3])continue
    const star=clamp((src[k]-src[k+1]+36)/28)*clamp((src[k]-65)/55)
    for(let d=0;d<3;d++){
     const m=r+d
     const moved=(src[m]*(1-f)+src[m+4]*f)*(1-g)+(src[m+4*w]*(1-f)+src[m+4*w+4]*f)*g
     dst[k+d]=src[k+d]+(moved*glow-src[k+d])*mask*(1-star)
    }
   }
  }
  sky.show(c);area(181,47.5,115,47.5)
 }
 // Individual loaded tips: position, reach, release phase, fall distance.
 const tips=[[64,47,10,1,42],[98,101,5,2.4,21],[280,84,10,5.8,46],
  [166,96,4,7,16],[68,79,12,9.5,49],[109,118,4,11,14],
  [24,88,11,14.1,47],[224,102,5,15.7,15],[84,94,5,18,25],[289,57,8,20.6,38]]
 const mist=[]
 function powder(night){
  const stamp=document.createElement('canvas')
  stamp.width=stamp.height=48
  const ink=stamp.getContext('2d'),g=ink.createRadialGradient(24,24,0,24,24,24)
  g.addColorStop(0,night?'#aec9ee':'#f4faff')
  g.addColorStop(1,night?'#aec9ee00':'#f4faff00')
  ink.fillStyle=g;ink.fillRect(0,0,48,48)
  return stamp
 }
 function spruce(c,photo,t,area,night){
  for(const [x,y,w,phase,fall] of tips){
   const age=(t+23-phase)%23
   const gust=exp(-4*((age>20?age-23:age)+.18)**2)
   const spring=age<2?exp(-age*3)*sin(age*11):0
   const bend=.21*sin(1.48*t-.022*x)+.09*sin(2.6*t-y)+.7*gust
   const branch=tile(photo,x-w,y-w,2*w,2*w)
   const {src,dst,w:n}=branch
   const lift=(.28*bend-.93*spring)*w*.4,drift=bend*w*.34
   if(!branch.flex){
    const flex=branch.flex=new Float32Array(n*n)
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const f=max(0,1-((i-n/2)**2+(j-n/2)**2)*4/(n*n))
     flex[j*n+i]=f*f
    }
   }
   for(let p=0;p<n*n;p++){
    const f=branch.flex[p]
    if(!f||p>=n*(n-1)||p%n===n-1)continue
    const a=drift*f,b=lift*f,u=Math.floor(a),v=Math.floor(b)
    const r=(p-u-v*n)*4,l=a-u,m=b-v
    for(let d=0;d<3;d++){
     const k=r+d
     dst[p*4+d]=(src[k]*(1-l)+src[k-4]*l)*(1-m)+(src[k-n*4]*(1-l)+src[k-n*4-4]*l)*m
    }
   }
   branch.show(c)
   area(x+6,y+fall/2,w+18,fall/2+w+3)
   if(age>3.4)continue
   c.save();c.fillStyle=night?'#b4d8f8':'#f7fbff'
   const haze=mist[+night]??=powder(night)
   // A loaded clump fragments quickly. Fine powder falls more slowly
   // and travels farther downwind than the dense fragments.
   for(let i=0;i<96;i++){
    const grain=i<42,s=age-(i%11)*.023
    if(s<=0)continue
    const seed=i*1.718+phase,spread=sin(4.3*seed)
    const gravity=grain?13+4*cos(seed):(5+3*cos(seed))/(1+.56*s)
    const distance=gravity*s*s+(2.3+sin(seed))*s
    if(distance>=fall)continue
    const dx=spread*(w*.105+s*1.68)+s*(grain?1.6:3.2)+sin(s*3+i)*s*.6
    const px=x+dx,py=y+distance+sin(i)
    const fade=clamp(s*14)*clamp((1-distance/fall)*3)*clamp(3.4-age)
    if(grain){
     const size=(.125+.064*sin(seed))*Math.sqrt(w/8)
     c.globalAlpha=.78*fade
     c.beginPath();c.ellipse(px,py,size,size*(1.3+s*.67),spread*.6,0,Math.PI*2);c.fill()
    }else{
     const size=.94+1.3*s
     c.globalAlpha=.17*fade/(1+s)
     c.drawImage(haze,px-size,py-size,size*2,size*2)
    }
   }
   c.restore()
  }
 }
 // Replace the transparent thatch edge in its own layer so a displaced
 // strand exposes the actual sky. Leave beams and upright supports fixed.
 function eaves(c,photo,t,area){
  c.save();c.beginPath();c.rect(0,0,320,180)
  const spans=[[0,26],[46,272],[293,320]]
  for(const [l,r] of spans)c.rect(l,14,r-l,23)
  c.clip('evenodd');c.drawImage(photo,0,0,320,180);c.restore()
  for(const [l,r] of spans){
   const patch=tile(photo,l,14,r-l,23)
   const {src,dst,w,h}=patch
   for(let i=1;i<w-1;i++){
    const x=l+i/4
    const wind=3.3*sin(t*1.53-x*.051)+1.6*sin(t*2.72-x*.11)+.7*cos(x*.74-t*3)
    for(let j=1;j<h;j++){
     const f=clamp(j/62)**2*clamp(min(i,w-1-i)/10)
     const a=wind*f,u=Math.floor(a),p=(j*w+i)*4,k=p-u*4
     for(let d=0;d<4;d++)dst[p+d]=src[k+d]*(1-a+u)+src[k+d-4]*(a-u)
    }
   }
   patch.show(c);area((l+r)/2,26,(r-l)/2,13)
  }
 }
 return {amalfiBoats,dapple,smoke,river,lagoon,northernLights,spruce,eaves}
})()

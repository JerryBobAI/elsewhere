// Fire is behind the door. Each path follows the inner edge of a pane
// on the native photo, including the iron tracery and the top of the logs.
// Never infer the door from its colour: brass also reflects orange light.
const stayHearth=(()=>{
 const {min,max,sin,exp,floor}=Math
 const clamp=x=>max(0,min(1,x))
 const stoves={
  hemu:{
   box:[151,323,96,94],base:392,scale:1,
   panes:[
    'M154 354L174 355Q178 356 178 361V388Q165 390 154 397Z',
    'M155 342Q170 346 175 353L155 352Z',
    'M156 339Q160 334 169 331L174 346Z',
    'M171 330Q181 327 197 326V340Q186 345 180 354L176 348Z',
    'M182 360Q188 350 201 345Q215 349 219 361V394L192 387L187 397L182 400Z',
    'M205 326Q219 326 230 329L220 352Q215 344 205 341Z',
    'M223 350L233 331L242 337Z',
    'M223 357L242 341V351Z',
    'M223 359L242 355V398L223 394Z'
   ],
   // Distance along the ember bed, height, width and relative strength.
   jets:[[10,15,4,.66],[18,30,5,.92],[25,49,6,1],[34,36,5,.88],
    [41,46,5,1],[51,27,4,.87],[60,20,4,.76],[70,14,4,.52]]
  },
  lapland:{
   box:[1498,502,118,122],base:598,scale:1.32,
   panes:['M1501 504H1614V598L1591 586L1582 567L1572 571L1563 593L1558 583L1567 569L1562 567L1518 593L1511 611H1501Z'],
   jets:[[24,18,4,.7],[32,36,5,.91],[40,48,6,1],[48,61,6,1],
    [54,51,5,.96],[62,38,5,.93],[73,26,4,.8],[81,19,3,.6]]
  }
 }
 const frames=new WeakMap()
 // Smooth, reproducible turbulence advected upwards. The same instant
 // renders identically when switching between full and clipped paints.
 const field=new Float32Array(256*256)
 for(let i=0,seed=7981;i<field.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  field[i]=seed/2147483648-1
 }
 function noise(x,y){
  const u=floor(x),v=floor(y),a=x-u,b=y-v
  const f=a*a*(3-2*a),g=b*b*(3-2*b)
  const j=(v&255)<<8,k=((v+1)&255)<<8,l=u&255,r=(u+1)&255
  return (field[j+l]*(1-f)+field[j+r]*f)*(1-g)+(field[k+l]*(1-f)+field[k+r]*f)*g
 }
 function heat(t){
  return .47+.25*noise(18,t*2.3)+.19*noise(36,t*5.5)+.09*sin(11*t)
 }
 function prepare(photo,spec){
  const [x,y,w,h]=spec.box
  const layer=document.createElement('canvas')
  layer.width=w;layer.height=h
  const ctx=layer.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(photo,-x,-y)
  const src=ctx.getImageData(0,0,w,h).data
  ctx.clearRect(0,0,w,h);ctx.translate(-x,-y)
  for(const path of spec.panes)ctx.fill(new Path2D(path))
  const frame=ctx.getImageData(0,0,w,h)
  const pixels=[]
  for(let i=0;i<w*h;i++){
   const k=i*4
   if(!frame.data[k+3])continue
   const u=(i%w)/spec.scale,z=(spec.base-y-floor(i/w))/spec.scale
   // Attenuate baked flame cores, keeping the texture of the glass.
   const bed=clamp((z+10)/12),edge=clamp((src[k]-src[k+2]-28)/56)
   frame.data[k+3]*=bed*edge
   if(frame.data[k+3])pixels.push(k,u,z)
  }
  const entry={ctx,src,frame,pixels:new Float32Array(pixels)}
  frames.set(photo,entry)
  return entry
 }
 function paint(c,id,photo,t,area){
  const spec=stoves[id],{box:[x,y,w,h],jets}=spec
  const item=frames.get(photo)||prepare(photo,spec)
  const {ctx,src,frame,pixels}=item,out=frame.data
  const tick=floor(t*30)
  if(item.tick!==tick){
   item.tick=tick
   const s=tick/30,pulse=heat(s)
   // A flame front rises faster than its base wanders. Neighbouring
   // plumes merge at the foot and separate as the hot gases thin.
   for(let i=0;i<pixels.length;i+=3){
    const k=pixels[i],u=pixels[i+1],z=pixels[i+2]
    const v=z-62*s,high=clamp(z/46)
    const curl=noise(u*.066,v*.049)
    const fine=noise(u*.175+.6*curl,(v-17*s)*.093)
    const sx=u+(1.1+5.3*high)*curl+(1+high)*fine+high*2.4*sin(.11*v+1.6*s)
    let flame=0
    for(let n=0;n<jets.length;n++){
     const jet=jets[n],d=sx-jet[0]
     if(Math.abs(d)>jet[2]*2.8)continue
     const length=jet[1]*(.83+.26*pulse+.34*noise(n*4.27,s*3.6-z*.04))
     const f=clamp(1-z/length+.16*fine+.1*curl)
     const q=d/(jet[2]*(.29+.8*f))
     flame+=jet[3]*exp(-q*q)*Math.sqrt(f)
    }
    const glow=clamp((src[k]-src[k+2])/180)*(.46+.27*pulse+.12*curl)
    const fire=clamp(flame*.88+.09*fine+.04*curl)
    const light=clamp(glow+fire*1.2)
    out[k]=src[k]*.22+193*light+46*fire
    out[k+1]=src[k+1]*.13+64*glow+213*fire
    out[k+2]=src[k+2]*.26+8*glow+99*fire**3
   }
   ctx.putImageData(frame,0,0)
  }
  const a=320/photo.width,b=180/(id==='hemu'?626:photo.height)
  area((x+w/2)*a,(y+h/2)*b,w*a/2,h*b/2)
  c.drawImage(ctx.canvas,x*a,y*b,w*a,h*b)
 }
 return {paint,heat}
})()

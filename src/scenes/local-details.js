// Measured in the source photograph (280 × 158), never in viewport coordinates.
// Street: pavement centre and safe radii, then the overhead source of drips.
const streetDetails={
 bazaar:[141,142,31,9,111,48],beijing:[117,140,52,13,151,54],
 city:[132,139,55,10,101,21],garden:[109,139,19,12,121,58],
 grove:[182,145,45,9,178,63],lane:[148,140,56,13,94,55],
 market:[140,138,38,15,110,61],metro:[199,134,13,6,193,83],
 nagoya:[127,138,40,12,81,55],oldtown:[159,145,68,8,86,61],
 paris:[135,134,56,8,76,45],plateau:[135,146,25,8,110,81],
 plaza:[157,136,60,12,123,42],square:[147,137,48,12,203,65],
 tram:[153,143,52,13,96,48],tropical:[141,145,38,10,144,64]
}
// Banks of vapour in open saddles, or windborne powder along a ridge.
// Keep the motion below the skyline and behind the foreground.
const driftDetails={
 openFields:[132,61,78,4],broadleaf:[149,68,38,12],dryScrub:[144,75,74,4],mossland:[144,77,80,5],
 tundraMarsh:[146,65,73,4],dryPlain:[137,83,81,4],
 alpine:[138,74,69,13],anji:[120,64,58,9],boreal:[161,73,43,12],
 canyon:[149,80,86,10],desert:[131,68,76,4],sandveld:[157,92,70,5],farm:[123,68,55,8],
 forest:[140,71,45,17],fjordlake:[146,67,62,7],ice:[128,72,19,4],
 mountain:[151,67,75,14],polar:[137,92,91,5],plateau:[129,63,40,7],
 seafront:[92,50,52,5],baywalk:[127,55,52,5],lake:[137,56,59,5]
}
function regionalDetails(c,id,t,night,clear,rain,snow,light,ring,details){
 const {sin,cos,PI}=Math
 const scale=1600/280
 function haze(a,b,rx,ry,color,alpha){
  light(a*scale,b*scale,rx*scale,ry*scale,color,alpha)
 }
 function line(a,b,x,y,width,color,alpha){
  if(!details)return
  c.lineWidth=width;c.strokeStyle=color;c.globalAlpha=alpha
  c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()
 }
 const draw=pointDraws.get(homeBase)
 const dormant=draw?.phase==='winter'||draw?.season==='winter'
 const drift=driftDetails[id]
 if(drift){
  const [cx,cy,span,height]=drift
  const dry=id==='dryPlain'||id==='sandveld'||id==='desert'||id==='canyon'&&!rain,fast=dry||id==='polar'
  const color=dry&&!snow&&!night?'#ffe0b1':'#e2f1fd'
  for(let i=0;i<8;i++){
   const u=(i*.38197+t*(fast?.074:.022)*(1+.07*i))%1
   haze(cx+span*(2*u-1),cy+height*.48*sin(i*13.1+t*.29),
    span*(.37+.16*cos(i)),height*(.68+.22*sin(i*3+t*.44)),color,
    (id==='canyon'?.024*clear+.046*rain:id==='alpine'?.045+.034*snow:
     id==='mountain'?.064+.028*rain:(.085+.04*rain+.024*snow))*sin(PI*u)**2*(night?.66:1))
  }
 }
 c.save()
 c.scale(scale,scale)
 const street=streetDetails[id]
 if(street){
  const [cx,cy,rx,ry,source,top]=street
  if(rain){
   c.save();c.scale(1/scale,1/scale)
   for(let i=0;i<16;i++){
    const u=(i*.694+t*(1.13+.13*(i%4)))%1
    const a=cx+rx*sin(i*9.32),b=cy+ry*cos(i*4.37)
    ring(a*scale,b*scale,u,5+i%5)
   }
   c.restore()
   for(let i=0;i<4;i++){
    const u=(i*.29+t*(.58+i*.08))%1
    if(u>.49)continue
    const a=source+i*1.57+u*4,b=top+(cy-top)*4*u*u
    line(a,b,a+.12,b+u*6,.23,'#def3ff',rain*.52*sin(u*6.36))
   }
  }
  // Broken light from the canopy. At night a narrow pool of reflected
  // window light shifts as the branches uncover it. Snow softens the edge.
  if(clear||snow){
   c.save();c.scale(1/scale,1/scale)
   for(let i=0;i<13;i++){
    const gust=sin(t*1.37+i*.27)+.4*sin(t*2.83+i*.6)
    haze(cx+rx*.87*sin(i*7.71)+gust*1.35,cy+ry*.8*cos(i*4.78)+gust*.46,
     rx*(.14+.05*cos(i)),ry*(.23+.1*sin(i*4)),night?'#ffca80':snow?'#6487aa':'#fff1c4',
     (.105+.053*sin(t*1.7+i*4))*(clear+.56*snow)*(dormant?.28:1))
   }
   c.restore()
  }
 }
 if(details&&(id==='farm'||id==='grass'||id==='prairie')&&!(id==='farm'&&dormant)){
  // Blades bend around fixed roots. Leave the footpath, boulder and terrace clear.
  const farm=id==='farm',prairie=id==='prairie'
  for(let i=0;i<150;i++){
   const x=(farm?72:prairie?12:2)+(farm?112:prairie?72:275)*((i*.618034)%1)
   const y=(farm?119:106)+((i*19.71)%38)
   const length=(dormant?.44:1)*(y-85)*(.085+.105*(.5+.5*cos(i)))
   const wind=sin(1.97*t-x*.072+y*.09)+.28*sin(4*t-x*.11+i)
   const tip=x+length*(.36+wind*(dormant?.14:.32))
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.19*(tip-x),y-length*.7,tip,y-length+.44*wind)
   c.lineWidth=.15+.11*(i%2);c.strokeStyle=snow?'#fafbff':night?'#acbdcb':farm?'#fff3ae':'#fbf2c3'
   c.globalAlpha=(night?.18:.3)*(1-.6*snow);c.stroke()
  }
 }
 // Reflected ripples spread from impacts only inside the surveyed water bands.
 const bands=pointWater[id]
 if(rain&&bands){
  c.save();c.scale(1/scale,1/scale)
  for(let i=0;i<24;i++){
   const k=i%(bands.length-1),[y0,a,b]=bands[k],[y1,d,e]=bands[k+1]
   const beat=t*(.85+.04*(i%8))+i*.63,cycle=Math.floor(beat)
   const f=.5+.41*sin(i*8.4+cycle*2.31),u=.5+.39*cos(i*3.78+cycle*4.26)
   const l=a+(d-a)*f,r=b+(e-b)*f
   const radius=Math.min(12,(r-l)*140,(y1-y0)*280)
   if(radius>1)ring(1600*(l+u*(r-l)),900*(y0+f*(y1-y0)),beat%1,radius)
  }
  c.restore()
 }
 if(id==='sea'||id==='shoal'){
  // Flecks break and disperse in groups as the wave crest advances.
  for(let i=0;i<9;i++){
   const u=(t*((id==='shoal'?.32:.21)+.017*(i%4))+i*.382)%1
   const x=93+(i*71)%158+6*u
   const y=id==='shoal'?73+(i*23)%17+u*5:76+(i*23)%56+u*(6+i%5)
   for(let j=0;j<12;j++){
    const a=x+j*1.2,b=y+sin(i+j*.42+u*3)*.56+u*sin(j*17)
    line(a,b,a+.85+sin(j)*.55,b+.2*cos(j),.24+u*.24,'#ebfaff',sin(PI*u)**2*(night?.29:.57))
   }
  }
 }
 c.restore()
}

// Coordinates follow the original frame; portrait crops share the same anchors.
// The water leaves the brass spout horizontally and accelerates into the basin.
function fountain(c,w,h,t,night){
 c.save()
 c.scale(w/1672,h/941)
 c.strokeStyle=night?'#bcdeff':'#fffce6'
 c.lineCap='round'
 for(let i=0;i<12;i++){
  const u=(t*2.3+i*.0833)%1,v=Math.min(1,u+.043)
  c.globalAlpha=.32+.24*Math.sin(i*5+t*8)
  c.lineWidth=1.6
  c.beginPath()
  c.moveTo(704+22*u,459+14*u+111*u*u)
  c.lineTo(704+22*v,459+14*v+111*v*v)
  c.stroke()
 }
 for(let i=0;i<5;i++){
  const u=(t*.89+i/5)%1
  c.globalAlpha=.55*(1-u)
  c.lineWidth=1.5
  c.beginPath()
  c.ellipse(726,585,5+74*u,1+10*u,0,0,2*Math.PI)
  c.stroke()
 }
 c.restore()
}
function localDetails(c,id,w,h,x,y,W,H,t,night,[clear,rain,snow],details=true){
 if(id==='provence')return fountain(c,w,h,t,night)
 c.save()
 c.scale(w/1600,h/900)
 const sin=Math.sin,tau=Math.PI*2
 const left=-x*1600/w,right=(W-x)*1600/w,top=-y*900/h,bottom=(H-y)*900/h
 function light(a,b,rx,ry,color,alpha){
  if(!details||a+rx<left||a-rx>right||b+ry<top||b-ry>bottom||alpha<=0)return
  c.save()
  c.translate(a,b);c.scale(rx,ry)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,color+'00')
  c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(-1,-1,2,2);c.restore()
 }
 function ring(a,b,u,size){
  if(a<left||a>right||b<top||b>bottom)return
  rainImpact(c,a,b,u,size,rain)
 }
 const draw=pointDraws.get(homeBase)
 const mist=draw?.dry&&!rain?.22:1
 if(id==='hillRoom'){
  for(let i=0;i<4;i++){
   light(450+i*204+65*sin(.09*t+i),370+i*12,190,20,'#e1efff',mist*(.05+.016*sin(.24*t+i)))
  }
  if(night)light(1092,497,35,25,'#ffbe76',.12+.04*sin(.72*t))
 }else if(id==='streetRoom'){
  if(night)light(893,482,68,93,'#ffbd68',.12+.03*sin(.86*t))
  else for(let i=0;i<6;i++){
   light(640+i*69+10*sin(.81*t+i),245+39*sin(i*1.7+t*.26),45,57,'#fff4cf',clear*(.09+.06*sin(.85*t+i)))
  }
 }else if(id==='seaRoom'){
  if(night)light(610,488,63,9,'#d9e7fc',.06+.03*sin(.35*t))
 }else if(id==='wheat'&&(draw?.phase==='winter'||snow||draw?.season==='winter')){
  // After harvest only the distant haze moves. No ears or swallows.
  for(let i=0;i<3;i++){
   light(430+380*i+62*sin(t*.21+i),346+i*13,232,19,'#d8e3ed',.065+.025*sin(t*.37+i))
  }
 }else if(id!=='wheat'&&id!=='ridgecity'&&id!=='osaka'){
  regionalDetails(c,id,t,night,clear,rain,snow,light,ring,details)
  c.restore()
  return
 }else if(id==='ridgecity'){
  // Two banks of mist stay behind the church and below the peaks.
  c.save()
  c.beginPath();c.moveTo(407,184);c.lineTo(1090,197);c.lineTo(966,363)
  c.lineTo(870,389);c.lineTo(827,317);c.lineTo(711,381);c.lineTo(580,420)
  c.lineTo(410,352);c.clip()
  for(let i=0;i<9;i++){
   const a=725+215*sin(.071*t+i*4.2)+48*sin(.23*t+i)
   light(a,253+38*sin(i*3.7+t*.091)+i*8,138+i*7,16+i*2,'#ddecfa',mist*(.07+.04*sin(i+.29*t)+rain*.045))
  }
  c.restore()
  if(night){
   light(1548,450,91,97,'#ffad42',.13+.025*sin(t*3)+.019*sin(t*7))
   light(639,623,44,58,'#ffba53',.14+.05*sin(t*2))
   light(249,343,36,78,'#ffb555',.14+.12*sin(t*.36))
  }
  if(rain){
   for(const [a,b,end] of [[426,272,827],[561,465,818],[1126,511,808],[1162,508,811],[1307,491,807],[1078,113,727]]){
    const u=(a*.23+t*(.65+a%5*.09))%1
    if(!details||u>.61)continue
    const v=u/.61
    c.fillStyle='#dfefff';c.globalAlpha=rain*.63
    c.fillRect(a-4*v,b+(end-b)*v*v,1.35,2+13*v)
   }
   for(let i=0;i<32;i++){
    const u=(t*1.45+i*.371)%1,d=(i*.618)%1
    ring(781+sin(i*72)*(80+270*d),757+137*d,u,6+13*d)
   }
  }
 }else if(id==='wheat'){
  if(!night&&warmSeason(pointDraws.get(homeBase)?.season))wheatFlight(c,t,clear,left,right,top,bottom)
  if(!details){c.restore();return}
  // A travelling wind front bends the tips first. Each stem stays rooted.
  const gust=(a,b)=>sin(a*.017+b*.03-t*2.2)+.42*sin(a*.035-t*3.6+b*.05)
  c.save()
  c.beginPath();c.moveTo(615,900);c.lineTo(590,630);c.lineTo(800,470)
  c.lineTo(1600,470);c.lineTo(1600,900);c.clip()
  for(let i=0;i<6;i++){
   const a=(t*59+i*246)%1476+340
   light(a,518+i*51,228,40,'#3e341f',(.07+.06*clear)*(1-.6*snow))
   light(a+104,533+i*51,168,27,'#ffeaba',.075*(1-.6*snow))
  }
  c.restore()
  // Fine awns and ears in the front rows catch the moving light.
  for(let i=0;i<230;i++){
   const a=646+(i*83.71)%1000,d=i/230,b=577+d*374+42*sin(i*14)
   if(a<left-80||a>right+80||b<top||b>bottom+170)continue
   const length=(40+d*106)*(1+.2*sin(i*97)),bend=(.17+.102*gust(a,b)+.15*sin(i))*length
   const tip=a+bend,peak=b-length+Math.abs(bend)*.2
   c.globalAlpha=(.19+d*.25)*(night?.7:1)*(1-snow*.65)
   c.strokeStyle=i%3?'#f3d092':'#886036';c.lineWidth=.7+d
   c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(a,b-length*.61,tip,peak);c.stroke()
   c.save();c.translate(tip,peak);c.rotate(Math.atan2(bend,length*.4))
   const grain=1+d*1.65
   c.fillStyle=c.strokeStyle;c.beginPath()
   for(let j=0;j<10;j++){
    const side=j%2?1:-1
    c.moveTo(0,-j*grain)
    c.ellipse(side*grain*.65,-j*grain,grain*.62,grain*1.65,side*.5,0,tau)
   }
   c.fill();c.restore()
  }
  if(clear&&!night){
   light(860+570*sin(.106*t),473,470,76,'#1a2735',.105*clear)
   light(376+183*sin(.15*t),543,180,65,'#ffdfa4',.085*clear)
  }
  if(night)light(791,363,32,38,'#ffaf54',.19+.09*sin(t*.54))
 }else{
  if(night){
   for(const [a,b,color] of [[480,294,'#448aff'],[1178,336,'#ff4326'],[1380,69,'#ff7128'],[1017,266,'#ff6060']]){
    light(a,b,78,52,color,.12+.064*sin(.84*t+a)+.03*sin(2.3*t+b))
   }
  }
  if(rain)for(let i=0;i<85;i++){
   const d=(i*.618)%1,u=(t*(1.1+d*.52)+i*.36)%1
   ring(800-171*d+sin(62*i)*(80+198*d),555+335*d,u,6+d*19)
  }
 }
 c.restore()
}

// Swallows cross the opening below the canopy in short bursts, then glide.
// Keep time relative to the visit, so even a brief first look sees the flock.
function wheatFlight(c,t,clear,left,right,top,bottom){
 const plate=pointDraws.get(homeBase)
 if(!plate||plate.weather||!clear)return
 plate.flightStart??=t
 const elapsed=Math.max(0,t-plate.flightStart)
 const pass=Math.floor(elapsed/17),time=elapsed%17
 if(time>8)return
 const {sin,cos}=Math
 for(const [i,speed,delay,scale] of [[2,209,1.17,.38],[1,234,.76,.47],[0,277,0,.84]]){
  const u=time-delay
  const x=1650-u*speed
  if(u<0||x<180||x+44<left||x-44>right)continue
  // A shallow dive, then a bank towards the tree. Keep clear of the roofline.
  const phase=i*2.3+pass*1.4
  const p=Math.max(0,(1120-x)/740)
  const y=207-75*Math.max(0,(x-1120)/530)+8*sin(phase+u*2.1)+
   (i-1)*(9+22*Math.max(0,(x-1100)/550))-84*p**5
  if(y<25||y+42<top||y-42>bottom)continue
  const burst=Math.max(0,Math.min(1,.4+1.5*cos(u*3.7+phase)))
  const beat=u*(28+i*2)+phase
  const stroke=sin(beat)*burst
  const bank=.42+.23*sin(u*2+phase)+.15*p
  const size=scale*(.66+.36*sin(u*.61+.27))
  c.save()
  if(x<590){
   plate.skyOpening??=wheatOpening(plate.crop)
   c.clip(plate.skyOpening)
  }
  c.translate(x,y-.96*stroke)
  c.rotate(-.12+.13*sin(phase+u*2)+.56*p**4)
  c.scale(-size,size)
  c.globalAlpha=clear*(1-i*.09)
  function wing(side){
   // Project each wing independently. The wrist folds on the recovery stroke.
   const fold=burst*Math.max(0,cos(beat))
   const span=side*bank-.82*stroke
   const wrist=span*19,tip=span*(45-9*fold)-4*stroke
   c.fillStyle=side<0?'#29374a':'#172536'
   c.beginPath();c.moveTo(6,-1)
   c.quadraticCurveTo(5,wrist*.7,1-4*fold,wrist)
   c.lineTo(-24-6*fold,tip)
   c.quadraticCurveTo(-11,wrist,-13,wrist*.64)
   c.lineTo(-7,2);c.closePath();c.fill()
  }
  wing(-1)
  c.fillStyle='#112338'
  c.beginPath();c.moveTo(-8,0);c.lineTo(-34,-6);c.lineTo(-19,.5)
  c.lineTo(-35,9);c.lineTo(-7,3);c.fill()
  c.beginPath();c.moveTo(-21,1);c.quadraticCurveTo(0,-8,11,-5)
  c.lineTo(18,-2);c.lineTo(12,-1);c.quadraticCurveTo(7,8,-21,1);c.fill()
  c.fillStyle='#ece0c5';c.beginPath();c.moveTo(-15,1)
  c.quadraticCurveTo(3,0,9,-1);c.quadraticCurveTo(5,7,-15,1);c.fill()
  c.fillStyle='#a7492a';c.beginPath();c.ellipse(10,-1,2.7,2,0,0,Math.PI*2);c.fill()
  wing(1)
  c.restore()
 }
}

// Only trace the left edge of the opening once, when a bird reaches the oak.
// Paths are stored with the current crop and discarded with its draw ticket.
function wheatOpening({x,y,w,h}){
 const sample=document.createElement('canvas')
 sample.width=620;sample.height=300
 const g=sample.getContext('2d')
 g.drawImage(homeBase,x*1600/w,y*900/h,homeBase.width*1600/w,homeBase.height*900/h)
 const pixels=g.getImageData(0,0,620,300).data
 const path=new Path2D()
 path.rect(620,0,980,300)
 for(let row=0;row<300;row++){
  let start=-1
  for(let col=0;col<=620;col++){
   const k=(row*620+col)*4
   const sky=col<620&&pixels[k+2]>158&&pixels[k+2]>pixels[k+1]
   if(sky&&start<0)start=col
   if(!sky&&start>=0){path.rect(start,row,col-start,1);start=-1}
  }
 }
 return path
}

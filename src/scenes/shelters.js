// Open galleries have no glass. Each polygon traces visible outdoor space
// in full-plate coordinates, inset from the common dry edge of BOTH exposures.
Object.assign(roomSites,{
 '35.0319,135.7481':'kyotoEngawa',
 '31.3024,120.6181':'suzhouGallery',
 '1.295,103.8539':'singaporeArcade'
})
Object.assign(roomViews,{
 kyotoEngawa:{title:'寺院缘侧',action:'到寺院缘侧',back:'回到街巷',focus:0.334,
  outside:[[[.042,0],[1,0],[1,.902],[.042,.83]]],
  winterOutside:[[[.042,0],[1,0],[1,.897],[.042,.835]]],
  images:[
   ["../../assets/images/rooms/kyotoEngawa-day-small.webp","../../assets/images/rooms/kyotoEngawa-day.webp"],
   ["../../assets/images/rooms/kyotoEngawa-night-small.webp","../../assets/images/rooms/kyotoEngawa-night.webp"]]},
 suzhouGallery:{title:'园林水廊',action:'到水廊',back:'回到江边',focus:0.35,
  outside:[[[0,0],[.742,0],[.829,.113],[.829,.735],[.663,1],[0,1]]],
  winterOutside:[[[0,0],[.738,0],[.83,.135],[.83,.713],[.647,1],[0,1]]],
  // The far bank sits lower and dry lotus stems cross the left reflection.
  winterWater:[[.594,.23,.63],[.63,.14,.78],[.739,.13,.78],[.97,.065,.635]],
  images:[
   ["../../assets/images/rooms/suzhouGallery-day-small.webp","../../assets/images/rooms/suzhouGallery-day.webp"],
   ["../../assets/images/rooms/suzhouGallery-night-small.webp","../../assets/images/rooms/suzhouGallery-night.webp"]]},
 singaporeArcade:{title:'骑楼下',action:'到骑楼下',back:'回到街上',focus:0.377,
  outside:[[[.324,.183],[.426,0],[1,0],[1,1],[.688,1],[.324,.7]],[[.2,.354],[.216,.316],[.216,.638],[.2,.626]]],
  images:[
   ["../../assets/images/rooms/singaporeArcade-day-small.webp","../../assets/images/rooms/singaporeArcade-day.webp"],
   ["../../assets/images/rooms/singaporeArcade-night-small.webp","../../assets/images/rooms/singaporeArcade-night.webp"]]}
})
function shelterPlan(s){
 const season=pointSeason(s),warm=warmSeason(season)
 const winter=winterPlate(s[7],0,season)
 let label,levels,events=[],eaves
 switch(s[7]){
 case 'kyotoEngawa':
  label=winter?'寺院缘侧 · 冬松与风':'寺院缘侧 · 树声与檐雨'
  levels=winter?{canopy:[.24,.16],ridge:[.37,.29]}:
   {canopy:[.48,.26],ridge:[.12,.18],...(warm?{crickets:[0,.14]}:{})}
  eaves=.54
  break
 case 'suzhouGallery':
  label=winter?'园林水廊 · 冬池与微风':'园林水廊 · 池水与柳风'
  levels=winter?{canopy:[.19,.12],brook:[.33,.24],ridge:[.22,.18]}:
   {canopy:[.35,.22],brook:[.27,.21],...(warm?{pond:[0,.21]}:{})}
  eaves=.46
  break
 case 'singaporeArcade':
  label='骑楼下 · 脚步与街声'
  levels={street:[.43,.27],canopy:[.18,.13]}
  events=['steps','cycle']
  eaves=.31
  break
 }
 return {label,levels,beds:Object.keys(levels),kind:'city',events,eaves,seed:fieldSeed(s)}
}
function clipShelter(c,draw,x,y,w,h){
 const room=roomViews[draw.id]
 const openings=draw.phase==='winter'&&room.winterOutside||room.outside
 c.beginPath()
 for(const polygon of openings){
  polygon.forEach(([a,b],i)=>i?c.lineTo(x+a*w,y+b*h):c.moveTo(x+a*w,y+b*h))
  c.closePath()
 }
 c.clip()
}
function shelterWeather(c,W,H,t,levels,draw,plate){
 const [,rain,snow]=levels
 if(!rain&&!snow)return
 // Live overlays use CSS pixels, cards and previews their own backing store.
 const {x,y,w,h}=draw.crop,sx=W/plate.width,sy=H/plate.height
 c.save()
 clipShelter(c,draw,x*sx,y*sy,w*sx,h*sy)
 c.fillStyle='rgba(28,47,67,'+(rain*(draw.night?.12:.26)+snow*.14)+')'
 c.fillRect(0,0,W,H)
 pointPrecipitation(c,W,H,t,levels)
 c.restore()
}
// Coordinates are fractions of the uncropped photo. The caller clips to
// outdoor surfaces before any highlights, ripples or refracted strips.
function shelterLight(c,id,w,h,t,night,[clear,rain,snow],winter){
 function pool(u,v,rx,ry,alpha,color){
  if(alpha<=0)return
  c.save();c.translate(u*w,v*h);c.scale(rx*w,ry*h)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,color+'00')
  c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 if(winter&&id==='kyotoEngawa'){
  // Moving light stays on the evergreen crown and on the sand between
  // the rock groups. No summer leaf shimmer on the bare maple.
  for(let i=0;i<5;i++){
   const wind=Math.sin(.36*t+i*1.6)
   pool(.63+i*.078+.006*wind,.11+.044*Math.cos(i*2),.068,.052,
    (.046+.021*wind)*(night?.42:1)*(1-.65*snow-.45*rain),night?'#9db3cd':'#fff3d1')
   // On a narrow screen the pine is off frame. Keep a little reflected
   // veranda light on the sand above the sill, even on a clear night.
   if(night)pool(.115+i*.092+.004*wind,.815+.005*Math.sin(i),.094,.023,
    clear*(.036+.009*wind),'#ffcc92')
   else pool(.155+i*.146+.009*wind,.785+.016*Math.sin(i*2),.084,.018,
    clear*(.062+.019*wind),'#655f59')
  }
 }else if(id==='kyotoEngawa'){
  for(let i=0;i<9;i++){
   const sway=Math.sin(t*.48+i*1.8)
   pool(.15+.087*i+.009*sway,.14+.082*Math.cos(i*4+t*.21),.057,.07,
    (.052+.024*sway)*(night?.4:1),night?'#97bddb':'#ffe694')
   if(!night)pool(.5+.056*i+.013*sway,.764+.066*Math.sin(i*3.8+t*.23),.047,.023,
    clear*(.092+.06*sway),'#fff3ca')
  }
 }else if(id==='suzhouGallery'){
  if(winter){
   if(night){
    pool(.268,.707,.058,.136,.068+.016*Math.sin(t*.94),'#ffc887')
    pool(.749,.71,.027,.089,.052+.014*Math.sin(t*.73),'#ffc887')
   }else pool(.079+.007*Math.sin(.41*t),.284,.05,.14,clear*.04,'#e2d8bd')
  }else if(night)pool(.32,.69,.066,.17,.08+.025*Math.sin(t*1.7),'#ffc887')
  else pool(.135+.017*Math.sin(.65*t),.29,.074,.15,.07,'#efefb2')
 }else{
  for(let i=0;i<6;i++){
   const wave=Math.sin(.88*t+i)
   pool(.35+i*.084+.012*wave,.64+.035*i,night?.016:.053,night?.115:.035,
    (.08+.044*wave)*(rain+.22*clear)*(night?1:.8),night?'#ffbb78':'#ffffd2')
  }
 }
}
function shelterMotion(c,id,w,h,t,night,levels,winter){
 shelterLight(c,id,w,h,t,night,levels,winter)
 const rain=levels[1]
 if(!rain||id==='kyotoEngawa')return
 const pond=id==='suzhouGallery'
 c.save()
 for(let i=0;i<36;i++){
  const beat=i*.618+t*(pond?.64:1.49),cycle=Math.floor(beat)
  const a=(i*.753+cycle*.381)%1,b=(i*.513+cycle*.643)%1
  const u=pond?.145+.51*a:.34+.64*a
  const v=pond?(winter?.626:.6)+.35*b:.586+(u-.34)*.36+.091*b
  rainImpact(c,w*u,h*v,beat%1,(pond?.019:.004)*h,rain)
 }
 c.restore()
}

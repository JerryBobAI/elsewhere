// A single geographic record, with a local-only, versioned visit. Slots 0–7
// retain the ordinary point format. Do not put these choices in a public ticket.
const manorIds=['provence','masTable','masVine','masField','masFire']
const manorNames=['窗边书桌','庭院餐桌','葡萄藤凉棚','薰衣草田边','壁炉客厅']
// One reversible circuit. Keep the original numeric IDs for saved visits.
function manorNeighbour(space,step){
 return (space+step+manorIds.length)%manorIds.length
}
const manorSeasons=['夏日','秋日','冬日','春日']
const manorHours=['午后','清晨','黄昏','深夜']
const manorSeasonKeys=['summer','autumn','winter','spring']
const manorHour=s=>s[1]?3:s[10]||0
function manorVisit(s){
 return {version:1,space:s[8]||0,season:s[9]||0,light:s[10]||0,opening:s[3],page:s[11]||0,cups:s[12]||0}
}
function restoreManor(s,p){
 s[3]=100
 if(p?.version!==1)return s
 const values=[p.opening,p.space,p.season,p.light,p.page,p.cups]
 if(values.some((n,i)=>!Number.isInteger(n)||n<0||n>[100,4,3,2,99,3][i]))return s
 s[3]=p.opening
 if(values.slice(1).some(Boolean))s.splice(7,6,null,...values.slice(1))
 return s
}
function manorResume(){
 const visit=decodePoint(read('manor',null))
 return isProvence(visit)?visit:[...provenceScene]
}
function manorLabel(s){
 return manorNames[s[8]||0]+' · '+manorSeasons[s[9]||0]+manorHours[manorHour(s)]
}
function manorControls(){
 player.classList.add('has-room')
 look.hidden=false
 look.textContent=manorNames[state[8]||0]
 look.classList.remove('returning')
 look.setAttribute('aria-haspopup','dialog')
 look.setAttribute('aria-label',look.textContent+'，切换空间、时段或季节')
 grip.hidden=!hasWindow(4)
}
function manorPanel(){
 if(box.open||trip)return
 showControl(null)
 const scene=state,visit=manorVisit(scene)
 const choices=(name,values,selected)=>(name==='hour'?[1,0,2,3]:name==='season'?[3,0,1,2]:[manorNeighbour(selected,-1),selected,manorNeighbour(selected,1)]).map((i,index)=>{
  const label=values[i]
  const active=i===selected
  const id=manorIds[i]
  const thumb=name==='space'?'<img alt="" src="'+plateSource((visit.season?manorHarvest:manorImages)[id][scene[1]][0])+'">':''
  const position=name==='space'?'<small>'+['← 上一站','当前位置','下一站 →'][index]+'</small>':''
  return '<button data-'+name+'="'+i+'" aria-pressed="'+active+'"'+(position&&active?' disabled':'')+'>'+thumb+'<span>'+position+label+'</span></button>'
 }).join('')
 const book=visit.space===0,coffee=book||visit.space===1
 dialog('南法庄园',`<section id="manorPanel">
 <div class="manorSpaces" role="group" aria-label="换个位置">${choices('space',manorNames,visit.space)}</div>
 <div class="manorRow" role="group" aria-label="时段">${choices('hour',manorHours,manorHour(scene))}</div>
 <div class="manorRow" role="group" aria-label="季节">${choices('season',manorSeasons,visit.season)}</div>
 ${coffee?'<div class="manorLife">'+(book?'<button id="leafPage">翻一页书</button>':'')+'<button id="drinkCup">'+(visit.cups===3?'续咖啡':'喝口咖啡')+'</button></div>':''}
 <p role="status">${['拖动窗把手，听庭院里的水声。','石泉就在桌前。','橄榄树旁，泉水在左边。','沿着小径，走到花田深处。','炉火在右，窗外是庭院。'][visit.space]}</p></section>`,{stickyHeader:true})
 const panel=$('manorPanel')
 box.scrollTop=0
 let serial=0
 box.addEventListener('close',()=>{
  serial++
  if(state===scene&&!box.open)restoreButtonFocus(look)
 },{once:true})
 panel.onclick=async e=>{
  const b=e.target.closest('button')
  if(!b||state!==scene)return
  const {space,hour,season}=b.dataset
  const token=++serial,v={...visit},target=scene.slice(0,7)
  if(space!=null){
   if(![-1,1].some(step=>manorNeighbour(visit.space,step)===+space))return
   v.space=+space
  }
  if(season!=null)v.season=+season
  if(hour!=null){target[1]=Number(+hour===3);v.light=target[1]?0:+hour}
  const page=b.id==='leafPage',cup=b.id==='drinkCup'
  if(page)v.page=(v.page+1)%100
  if(cup)v.cups=(v.cups+1)%4
  restoreManor(target,v)
  const id=pointLook(target),period=pointSeason(target)
  const im=pointImage(id,target[1],true,target[2],period,seasonalPlate(id,target[2],period,target))
  panel.setAttribute('aria-busy','true')
  panel.querySelector('p').textContent='正在准备'+manorNames[v.space]+'…'
  const blend=space!=null&&useManorTerrace(scene,v.space)
  const [terrace]=await Promise.all([blend?prepareTerrace():null,
   decodedManorImage(im),finishOtherLeg(v.space),prepareGate(v.space,target[1])])
  if(token!==serial||state!==scene||trip||!box.open||!panel.isConnected||longListen?.active)return
  panel.removeAttribute('aria-busy')
  if(!im.naturalWidth){panel.querySelector('p').textContent='画面载入失败，请重试';return}
  if(hour!=null)localSession?.override('light')
  box.close()
  moveManor(target,'walk',page?'page':cup?'cup':'',terrace)
 }
}

const manorSounds=['庭院泉水与虫鸣','近处落水与树声','左侧石泉与藤叶','田间风与虫声','壁炉与窗外远泉']
// Low-rate control signals run on the audio clock, even when background
// timers stall. Independent lengths and rates keep the layers out of step.
function audioEnvelope(out,seconds,hz,fill){
 const ctx=out.context,src=ctx.createBufferSource()
 src.buffer=ctx.createBuffer(1,seconds*hz,ctx.sampleRate)
 fill(src.buffer.getChannelData(0),hz)
 src.playbackRate.value=hz/ctx.sampleRate
 src.loop=true
 out.sources.push(src)
 src.start()
 return src
}
function manorHearth(out,buffer){
 const ctx=out.context,pan=ctx.createStereoPanner()
 out.hearth=ctx.createGain();out.hearth.gain.value=0
 out.firePan=pan.pan
 const trim=ctx.createGain();trim.gain.value=.61
 pan.connect(trim).connect(out.hearth).connect(out)
 if(!buffer)return
 const fire=ctx.createBufferSource()
 fire.buffer=buffer;fire.loop=true;fire.loopStart=2
 fire.connect(livingLayer('fire',fire,pan))
 fire.start(0,2+Math.random()*(buffer.duration-2))
 out.sources.push(fire)
}
function mixManor(out,s,dark,wet,walk=manorWalk){
 const pos=s[8]||0,open=s[3]/100
 const first=out.manorWet==null
 out.manorWet=wet
 const p=walk?.position
 const start=walk?.left??pos,end=walk?.right??pos
 const blend=values=>walk?values[start]+(values[end]-values[start])*p:values[pos]
 // Compute the room attenuation at each endpoint. Multiplying two
 // interpolated gains would briefly amplify water on a closed-window exit.
 // The original window mix has no additional outdoor bed. Retain glass
 // filtering without losing the spring at the desk when it is shut.
 const indoor=.58+.42*open,glass=2100+11450*open*open
 const air=blend([indoor,1,1,1,indoor])
 const water=blend([.76*indoor,1.18,.38,.045,.34*indoor])
 const wind=blend([.14*indoor,.21,.41,.77,.13*indoor])
 const pan=walk?.waterPan??blend([-.14,.13,-.72,-.86,-.64])
 const winter=s[9]===2,dawn=!dark&&s[10]===1,dusk=!dark&&s[10]===2
 const insects=winter?0:s[9]?.21:1
 const t=audio.currentTime
 function layer(key,level,bearing,cutoffs){
  const limit=i=>Math.min(i===0||i===4?glass:14500,cutoffs?.[i]??14500)
  const h=limit(start)*(limit(end)/limit(start))**(p??0)
  const voice=out.study.positions[key]
  voice.g.setTargetAtTime(level,t,p==null?.18:.045)
  if(first)voice.pan.setValueAtTime(bearing,t)
  else voice.pan.setTargetAtTime(bearing,t,p==null?.16:.045)
  voice.frequency.setTargetAtTime(h,t,walk?.06:.14)
 }
 layer('provence',water*(dark?.48:1)*(1-wet*.3),pan,[10800,10800,10800,1400,10800])
 layer('brook',water*.38,pan,[4500,12500,4500,4500,4500])
 layer('meadow',wind*(dark?.32:winter?.5:1),.3,Array(5).fill(winter?1200:7600))
 layer('canopy',wind*blend([.65,.65,1.8,.65,.65])*(dark||winter?.14:dawn?1.6:1),-.29)
 layer('crickets',insects*air*(dark?.66:dusk?.42:.05)*(1-.7*wet),.43)
 layer('rain',wet*blend([.44*indoor,.44,.44,.75,.44*indoor]),0)
 layer('eaves',Math.sqrt(wet)*blend([.32,.08,.49,0,.17]),-.35)
 out.firePan.setTargetAtTime(blend([.66,.66,.66,.66,.27]),t,walk?.06:.2)
 out.hearth.gain.setTargetAtTime(blend([.082,.001,.001,.001,.49])*(winter?1.2:1),t,walk?.06:.2)
}

let manorGesture
function manorAction(scene,page){
 manorGesture={scene,page,at:performance.now()}
 notify(page?'书签移到第 '+((scene[11]||0)+1)+' 页':scene[12]?'喝了一口咖啡':'续了一杯热咖啡')
 if(!bus||muted||!audio)return
 const out=bus
 function sound(delay,length,frequency,loudness,q){
  const src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain()
  src.buffer=noise;f.type='bandpass';f.frequency.value=frequency;f.Q.value=q
  src.connect(f).connect(g).connect(out)
  const at=audio.currentTime+delay
  g.gain.setValueAtTime(0,at)
  g.gain.linearRampToValueAtTime(loudness,at+length*.19)
  g.gain.exponentialRampToValueAtTime(.00001,at+length)
  src.start(at,Math.random()*4);src.stop(at+length)
  out.sources.push(src);src.onended=()=>out.sources=out.sources.filter(v=>v!==src)
 }
 if(page){sound(.04,.59,2300,.105,1);sound(.35,.38,980,.13,1.7)}
 else{sound(.06,.24,2100,.15,32);sound(.37,.66,730,.15,4);sound(.99,.19,1850,.17,25)}
}

// Coordinates are in the same 384 × 216 system as other rain masks.
// The two interiors look through the same opening at different distances.
Object.assign(pointFocus,{masTable:.529,masVine:.666,masField:.54,masFire:.574})
Object.assign(rainOpenings,{
 masTable:[[43,0],[384,0],[384,202],[295,188],[252,171],[194,177],[99,164],[99,157],[58,157],[58,140],[33,140]],
 masVine:[[23,45],[103,51],[147,42],[200,60],[257,40],[344,32],[353,105],[306,115],[289,148],[240,162],[23,162]],
 masFire:[[39,38],[132,38],[132,91],[115,109],[109,118],[39,119]]
})
for(const id of manorIds.slice(1)){
 weatherViews.add(id);layeredWeather.add(id);omittedWeather[id]=2
}
// As in the other regional views, only the built-in personal profiles have
// suitable standing poses. Feet are anchored on the path, never in a crop.
Object.assign(outdoorPlaces,{masVine:['stand',190,161,64],masField:['vista',181,157,52],masFire:['stand',149,176,95]})
function manorSash(W,H,value){
 const crop=pointCrop('provence',W,H,1672/941)
 const a=Math.max(0,crop.x+crop.w*.215),b=W
 const u=0,v=Math.min(H,crop.y+crop.h*.824)
 const railWidth=Math.max(7,Math.min(20,W*.018)),left=a+railWidth/2,right=b-railWidth/2
 return {a,b,u,v,left,right,edge:left+(right-left)*value/100,railWidth,scale:1,x:0,top:v*.48}
}
function manorGrade(c,crop,{visit,night,weather,id}){
 const {x,y,w,h}=crop
 c.save()
 c.translate(x,y);c.scale(w/1672,h/941)
 function wash(color,blend='source-over'){
  c.globalCompositeOperation=blend;c.fillStyle=color;c.fillRect(0,0,1672,941)
 }
 if(visit.season===1)wash('#dc7f283b','soft-light')
 if(visit.season===2)wash('#789bb82c','color')
 if(visit.season===3)wash('#9ace7040','soft-light')
 if(!night&&visit.light){
  const dawn=visit.light===1
  wash(dawn?'#5875a949':'#532a5857','multiply')
  const sky=c.createLinearGradient(0,0,0,870)
  sky.addColorStop(0,dawn?'#91abc64d':'#59457555')
  sky.addColorStop(.4,dawn?'#ffe4c455':'#ff864a99')
  sky.addColorStop(.9,'#ff963400')
  wash(sky,'soft-light')
  const g=c.createRadialGradient(1450,295,0,1450,295,1180)
  g.addColorStop(0,dawn?'#edc5bb55':'#ff924672')
  g.addColorStop(1,'#ffb77700')
  wash(g,'screen')
 }
 if(weather&&visit.season&&id==='provence')wash('#37476245')
 c.restore()
}
function manorWater(c,id,t,night){
 const water={provence:[704,459,726,585,75],masTable:[893,343,943,533,105],masVine:[373,509,386,572,31],masFire:[299,422,309,478,24]}[id]
 if(!water)return
 const [x,y,X,Y]=water
 c.save();c.translate(x,y);c.scale((X-x)/22,(Y-y)/126);c.translate(-704,-459)
 fountain(c,1672,941,t,night)
 c.restore()
}
function manorFlames(c,t,night){
 c.save()
 c.globalCompositeOperation='screen'
 const pulse=firePulse(t)
 const halo=c.createRadialGradient(1034,550,8,1034,550,night?320:195)
 halo.addColorStop(0,'#ff902e');halo.addColorStop(1,'#fe660000')
 c.globalAlpha=.12+pulse*.27;c.fillStyle=halo;c.fillRect(706,220,675,675)
 for(let i=0;i<11;i++){
  const u=(t*(.7+i*.035)+i*.618)%1
  const x=990+i*8+9*Math.sin(i+t*4),y=554-12*Math.sin(i*.4)
  const top=y-28-70*u
  c.globalAlpha=(1-u)*.72;c.fillStyle=i%3?'#ff8824':'#ffed82'
  c.beginPath();c.moveTo(x-8,y)
  c.bezierCurveTo(x-16,y-24,x+15,top+15,x+Math.sin(i+t*6)*18,top)
  c.quadraticCurveTo(x+16,y-16,x+6,y);c.fill()
 }
 c.restore()
}
function manorBreeze(c,id,t,opening,night,season){
 const desk=id==='provence',room=id==='masFire'
 if(desk||room){
  c.save()
  if(room){c.translate(0,102);c.scale(.68,.67)}
  const wind=opening*.01*(18+14*Math.sin(t*1.15)+12*Math.sin(t*.71))
  c.beginPath();c.moveTo(70,0);c.lineTo(192,0)
  c.bezierCurveTo(124,360,260+wind,558,77+wind*1.4,941)
  c.lineTo(0,941);c.closePath()
  const cloth=c.createLinearGradient(0,0,208+wind,30)
  for(const [u,a] of [[0,0],[.28,.06],[.46,.29],[.59,.05],[.83,.35],[1,.1]])cloth.addColorStop(u,'rgba(255,235,205,'+a+')')
  c.fillStyle=cloth;c.fill();c.restore()
 }
 if(night||season===2||id==='masField'||room)return
 c.save()
 c.globalAlpha=.13*weatherLevels[0]
 c.fillStyle='#162416'
 const wave=t*.62
 for(let i=0;i<48;i++){
  const x=50+(i*427%1610)+11*Math.sin(wave+i)
  const y=635+(i*69%196)+6*Math.sin(i*2+t*.82)
  c.beginPath();c.ellipse(x,y,12+i%5*3,4,.32*Math.sin(i+t*.53),0,Math.PI*2);c.fill()
 }
 c.restore()
}
function manorBook(c,t,v){
 const {page}=v
 if(page){
  c.fillStyle='#90402b';c.beginPath();c.moveTo(656,852);c.lineTo(671,854)
  c.lineTo(710,905);c.lineTo(697,900);c.lineTo(694,907);c.fill()
  c.fillStyle='#603c25';c.font='italic 11px Georgia';c.fillText(String(page+1),726,855)
 }
 if(t<=0||t>=1)return
 c.save()
 const x=185*Math.cos(Math.PI*t),rise=155*Math.sin(Math.PI*t)
 c.beginPath();c.moveTo(572,804)
 c.quadraticCurveTo(565+x*.63,780-rise*.63,570+x,797-rise)
 c.lineTo(610+x,873-rise)
 c.quadraticCurveTo(610+x*.47,855-rise*.36,605,878);c.closePath()
 const g=c.createLinearGradient(560,812,607+x,875-rise)
 g.addColorStop(0,'#aa8962');g.addColorStop(.42,'#efe3cd');g.addColorStop(1,'#cab598')
 c.fillStyle=g;c.fill();c.restore()
}
function manorCup(c,t,v){
 const table=v.space===1
 c.save()
 c.translate(table?1014:346,table?784:794)
 if(v.cups){
  c.fillStyle='#a88968';c.beginPath();c.ellipse(0,0,table?57:43,7,0,0,Math.PI*2);c.fill()
  c.fillStyle='#462517';c.beginPath();c.ellipse(0,2,Math.max(12,(table?56:42)-v.cups*9),5,0,0,Math.PI*2);c.fill()
 }
 if(!t){c.restore();return}
 c.strokeStyle='#fffbeb66';c.lineWidth=2
 for(let i=0;i<3;i++){
  const u=(t*.26+.33*i)%1,x=i*13-14
  c.globalAlpha=(1-v.cups/4)*Math.sin(Math.PI*u)
  c.beginPath();c.moveTo(x,-6-u*55)
  c.bezierCurveTo(x+16,-35-u*64,x-18,-53-u*66,x+9*Math.sin(t),-78-u*62);c.stroke()
 }
 c.restore()
}
function paintManor(c,W,H,t,draw,levels,travel=false,departure=0){
 const {crop,night,id}=draw,v=draw.visit
 const live=liveLayer(c),base=live?homeBase:c.canvas
 const sx=W/base.width,sy=H/base.height
 const opening=live?state[3]:draw.opening
 const action=live&&manorGesture?.scene===state?manorGesture:null
 const elapsed=action&&!reduce?(performance.now()-action.at)/1000:10
 c.save()
 c.translate(crop.x*sx,crop.y*sy);c.scale(crop.w*sx/1672,crop.h*sy/941)
 if(!reduce&&(live||travel)){
  manorWater(c,id,t,night)
  manorBreeze(c,id,t,opening,night,v.season)
  if(v.space===4)manorFlames(c,t,night)
 }
 if(!v.space)manorBook(c,action?.page?elapsed/.92:0,v)
 if(v.space<=1)manorCup(c,reduce?0:t,v)
 if(v.space===4&&opening<100){
  const edge=165+411*opening/100
  roomGlass(c,id,{edge,a:165,b:576,u:165,v:529,railWidth:9,top:347},t,levels[1],night)
 }
 c.restore()
 if(!v.space&&departure<1){
  c.save()
  const sash=manorSash(W,H,opening+(100-opening)*departure)
  c.globalAlpha=1-departure
  roomGlass(c,id,sash,t,levels[1],night)
  c.restore()
 }
}
const manorImages={provence:vistas.provence.images,
 "masTable": [
  [
   "../assets/images/manor/table-day-small.webp",
   "../assets/images/manor/table-day.webp"
  ],
  [
   "../assets/images/manor/table-night-small.webp",
   "../assets/images/manor/table-night.webp"
  ]
 ],
 "masVine": [
  [
   "../assets/images/manor/vine-day-small.webp",
   "../assets/images/manor/vine-day.webp"
  ],
  [
   "../assets/images/manor/vine-night-small.webp",
   "../assets/images/manor/vine-night.webp"
  ]
 ],
 "masField": [
  [
   "../assets/images/manor/field-day-small.webp",
   "../assets/images/manor/field-day.webp"
  ],
  [
   "../assets/images/manor/field-night-small.webp",
   "../assets/images/manor/field-night.webp"
  ]
 ],
 "masFire": [
  [
   "../assets/images/manor/fire-day-small.webp",
   "../assets/images/manor/fire-day.webp"
  ],
  [
   "../assets/images/manor/fire-night-small.webp",
   "../assets/images/manor/fire-night.webp"
  ]
 ]
},manorHarvest={
 "provence": [
  [
   "../assets/images/manor/desk-winter-small.webp",
   "../assets/images/manor/desk-winter.webp"
  ],
  [
   "../assets/images/manor/desk-cold-small.webp",
   "../assets/images/manor/desk-cold.webp"
  ]
 ],
 "masTable": [
  [
   "../assets/images/manor/table-winter-small.webp",
   "../assets/images/manor/table-winter.webp"
  ],
  [
   "../assets/images/manor/table-cold-small.webp",
   "../assets/images/manor/table-cold.webp"
  ]
 ],
 "masVine": [
  [
   "../assets/images/manor/vine-winter-small.webp",
   "../assets/images/manor/vine-winter.webp"
  ],
  [
   "../assets/images/manor/vine-cold-small.webp",
   "../assets/images/manor/vine-cold.webp"
  ]
 ],
 "masField": [
  [
   "../assets/images/manor/field-winter-small.webp",
   "../assets/images/manor/field-winter.webp"
  ],
  [
   "../assets/images/manor/field-cold-small.webp",
   "../assets/images/manor/field-cold.webp"
  ]
 ],
 "masFire": [
  [
   "../assets/images/manor/fire-winter-small.webp",
   "../assets/images/manor/fire-winter.webp"
  ],
  [
   "../assets/images/manor/fire-cold-small.webp",
   "../assets/images/manor/fire-cold.webp"
  ]
 ]
};

// Every pair has one fixed orientation. Both directions sample the same
// camera path, masks and audio endpoints. Texture rectangles are fractions
// of the original uncropped plate, so a portrait crop cannot lose a jamb.
const walkSurfaces={
 shutter:[0,.163,.24,.044,.42],
 linen:[0,.014,.045,.079,.43],
 oak:[2,.004,.17,.043,.70],
 stone:[4,.433,.425,.032,.15],
 cypress:[3,.791,.308,.013,.15],
 arch:[1,.033,.38,.058,.20],
 frame:[4,.36,.19,.016,.32]
}
const walkRoutes={
 '01':['shutter','linen'],'02':['linen','oak'],'03':['shutter','cypress'],'04':['linen','frame'],
 '12':['oak','oak'],'13':['arch','cypress'],'14':['arch','stone'],
 '23':['oak','cypress'],'24':['oak','stone'],'34':['stone','frame']
}
const walkDepths=[5.1,5.6,7.5,10,4.8]
// A third destination starts when the current leg settles. A direct
// reversal always takes precedence and reuses the live camera.
function finishOtherLeg(to){
 if(!manorWalk||to===(manorWalk.direction>0?manorWalk.left:manorWalk.right))return
 return manorWalk.settled
}
let manorWalk=null
// Start the neighbour only after the visible full plate is available. Reuse
// pointImage's two-entry cache; a late decode never owns a scene or canvas.
function decodedManorImage(im){
 if(!im.walkReady)im.walkReady=im.ready.then(async()=>{
  if(!im.naturalWidth)return false
  try{await im.decode()}catch{/* A loaded image can still be drawn synchronously. */}
  return !!im.naturalWidth
 })
 return im.walkReady
}
function warmWalk(scene,draw){
 if(reduce||document.hidden||manorWalk)return
 requestAnimationFrame(()=>{
  if(state!==scene||pointDraws.get(homeBase)!==draw||document.hidden||reduce||manorWalk)return
  const id=manorIds[[1,2,1,2,0][scene[8]||0]]
  decodedManorImage(pointImage(id,draw.night,true,draw.weather,draw.season))
 })
}
// Cosine acceleration at either end, constant walking pace in the middle.
function walkPosition(t){
 const ramp=.22,u=Math.min(t,1-t)
 const distance=u>=ramp?u-ramp/2:(u-ramp*Math.sin(Math.PI*u/ramp)/Math.PI)/2
 const p=distance/(1-ramp)
 return t<.5?p:1-p
}
// In the two local camera frames, aim into the turn. The vanishing point
// is on the trailing edge, so every projected plane always covers the
// viewport. The moving post clips the planes but never drives their poses.
function walkProjection(W,H,depth,offset){
 const advance=.53*Math.abs(offset)
 const scale=depth/(depth-advance)
 return [(offset>0?W:0)*(1-scale),H*.42*(1-scale),scale]
}
// Silhouettes use the same 384 × 216 coordinates as the weather masks.
// Leave a small margin of ground behind the furniture as it moves.
const walkLayers={
 provence:[
  [42,[[113,42],[127,41],[128,74],[118,74]]],
  [16,[[213,60],[271,56],[287,38],[302,38],[306,100],[208,101]]],
  [3.7,[[0,176],[56,170],[94,174],[181,173],[202,188],[384,191],[384,216],[0,216]]]
 ],
 masField:[
  [42,[[0,41],[183,41],[180,96],[0,99]]],
  [16,[[185,62],[283,49],[302,32],[323,32],[333,109],[185,109]]],
  [4.9,[[0,147],[86,160],[118,216],[0,216]]],
  [5.2,[[253,161],[384,137],[384,216],[216,216]]]
 ],
 masFire:[
  [24,[[62,67],[113,60],[127,67],[126,96],[74,95]]],
  [2.95,[[195,153],[248,152],[254,127],[285,128],[294,152],[325,154],[345,216],[193,216]]]
 ],
 masTable:[
  [42,[[106,42],[138,38],[139,78],[107,78]]],
  [16,[[211,37],[272,37],[290,20],[315,22],[315,89],[222,89],[211,76]]],
  [3.6,[[0,180],[25,173],[27,131],[72,131],[79,153],[116,153],[122,163],[173,165],[259,171],[353,199],[365,216],[0,216]]]
 ],
 masVine:[
  [42,[[153,73],[194,63],[223,66],[224,111],[127,111],[126,84]]],
  [16,[[225,75],[295,76],[306,46],[329,46],[333,112],[222,112]]],
  [4.2,[[241,154],[279,141],[311,110],[361,110],[384,151],[384,216],[229,216]]]
 ]
}
// Bake the small edge masks once per passage. Drawing a cropped bitmap
// avoids re-clipping a full Retina frame for every depth on every tick.
function walkLayer(c,draw,W,H,offset,layer){
 const [depth,outline]=layer
 const {crop,image}=draw
 draw.layers??=new Map()
 if(!draw.layers.has(depth)){
  const points=outline.map(([u,v])=>[crop.x+u*crop.w/384,crop.y+v*crop.h/216])
  const pad=Math.ceil(crop.w/90)
  const xs=points.map(a=>a[0]),ys=points.map(a=>a[1])
  const x=Math.max(0,Math.floor(Math.min(...xs))-pad)
  const y=Math.max(0,Math.floor(Math.min(...ys))-pad)
  const w=Math.min(W,Math.ceil(Math.max(...xs))+pad)-x
  const h=Math.min(H,Math.ceil(Math.max(...ys))+pad)-y
  if(w<=0||h<=0){draw.layers.set(depth,null);return}
  const patch=document.createElement('canvas')
  patch.width=w;patch.height=h
  const mask=patch.getContext('2d')
  mask.beginPath()
  for(const [px,py] of points)mask.lineTo(px-x,py-y)
  mask.closePath()
  mask.shadowColor='black';mask.shadowBlur=pad*.68
  mask.fill()
  mask.shadowBlur=0;mask.shadowColor='transparent'
  mask.globalCompositeOperation='source-in'
  mask.drawImage(image,-x,-y)
  draw.layers.set(depth,{patch,x,y})
 }
 const part=draw.layers.get(depth)
 if(!part)return
 const [x,y,s]=walkProjection(W,H,depth,offset)
 const {patch}=part
 c.drawImage(patch,x+part.x*s,y+part.y*s,patch.width*s,patch.height*s)
}
function walkFrame(legacy,separateVisitor){
 const image=document.createElement('canvas')
 // Only the temporary travel surfaces are capped. Leave both resting
 // plates at native resolution and the previous comparison path unchanged.
 const pixels=legacy?2200000:Math.min(1600000,innerWidth*innerHeight*2.56)
 const ratio=Math.min(1,Math.sqrt(pixels/(homeBase.width*homeBase.height)))
 image.width=Math.round(homeBase.width*ratio);image.height=Math.round(homeBase.height*ratio)
 const c=image.getContext('2d')
 c.drawImage(homeBase,0,0,image.width,image.height)
 // Keep the visitor in the same place, but animate rain and water live.
 // Do not cut a visitor in half with the wall mask or project them
 // through the ground strips. Keep their silhouette on its own plane.
 let visitorLayer
 if(separateVisitor&&typeof companionOn!=='undefined'&&companionOn&&[2,3].includes(state[8])){
  visitorLayer=document.createElement('canvas')
  visitorLayer.width=image.width;visitorLayer.height=image.height
 }
 const people=visitorLayer?.getContext('2d')||c
 people.scale(image.width/innerWidth,image.height/innerHeight)
 drawStay(people,innerWidth,innerHeight,performance.now()/1000)
 const draw=pointDraws.get(homeBase),{x,y,w,h}=draw.crop
 const sx=image.width/homeBase.width,sy=image.height/homeBase.height
 return {image,visitorLayer,...draw,crop:{x:x*sx,y:y*sy,w:w*sx,h:h*sy}}
}
function walkCamera(W,H,t,legacy){
 const p=legacy?t*t*(3-2*t):walkPosition(t)
 // World units in metres. The camera passes just in front of the post.
 const span=Math.min(W*1.42,Math.max(W,H*.86)),lens=span*.86
 const eye=(p-.5)*(legacy?1.8:1.68),near=legacy ? .89+.17*Math.cos(p*Math.PI*2) : .935
 const project=(x,z)=>W*.5+(x-eye)*lens/z
 const edges=[[-.145,near+.083],[.055,near],[.148,near+.17]]
 const [a,b,d]=edges.map(([x,z])=>project(x,z))
 const left=Math.min(a,b),right=Math.max(b,d)
 const join=Math.max(0,Math.min(W,(left+right)/2))
 const rise=legacy?H*.007*Math.sin(p*Math.PI)**2:0
 function projection(from,to,depth,offset){
  if(!legacy)return walkProjection(W,H,depth,offset)
  // Keep the old boundary clamp only as the comparison control.
  const z=depth-.4*Math.abs(offset),scale=depth/z
  const x=Math.max(to-W*scale,Math.min(from,(1-scale)*W/2-offset*lens/z))
  return [x,Math.min(0,(1-scale)*H/2+rise),scale]
 }
 return {p,span,edges,a,b,d,join,rise,projection}
}
// Every pair has one physical path. Labels follow the direction, geometry
// follows the canonical coordinate even when the user turns halfway.
const manorShots={
 '01':['fountain','穿窗推近石泉','沿石泉退回窗边'],
 '02':['arc','绕过石泉入藤荫','绕过石泉回窗边'],
 '03':['rise','越过窗台望向远山','从远山落回窗台'],
 '04':['window','退离书桌向右转','向左转近书桌'],
 '12':['trellis','沿池边转入藤荫','绕过木柱回餐桌'],
 '13':['pool','绕过泉池走向花田','沿花径绕回泉池'],
 '14':['gate','向右穿过石拱门','退出拱门向左转'],
 '23':['path','沿小径走出藤荫','沿小径退入藤荫'],
 '24':['gate','向左斜入石拱门','斜退回葡萄藤下'],
 '34':['gate','走近庄园穿过拱门','退出拱门望向花田']
}
const manorGates=["../assets/images/manor/arch-day.webp","../assets/images/manor/arch-night.webp","../assets/images/manor/return-wall.webp"]
// The intermediate photograph matches the two clear summer afternoon plates.
function useManorTerrace(scene,to){
 const from=scene[8]
 return !reduce&&!manorHour(scene)&&!scene[2]&&!scene[9]&&
  ((from===1&&to===2)||(from===2&&to===1))
}
let terracePhoto
async function prepareTerrace(){
 if(!terracePhoto){
  const im=terracePhoto=sceneImage()
  im.ready=new Promise(resolve=>{im.onload=im.onerror=resolve})
  im.src=plateSource("../assets/images/manor/terrace-day.webp")
 }
 const im=terracePhoto
 if(await decodedManorImage(im))return im
 // A missing optional plate leaves the two-photo walk intact. Retry next trip.
 if(terracePhoto===im)terracePhoto=null
 return null
}
const gateImages=[]
function prepareGate(to,night,style='walk'){
 const from=state[8]||0
 if(reduce||!['walk','previous'].includes(style)||manorShots[''+Math.min(from,to)+Math.max(from,to)]?.[0]!=='gate')return
 return Promise.all([gateImage(night),gateImage(2)])
}
function gateImage(night){
 let im=gateImages[night]
 if(!im){
  im=gateImages[night]=sceneImage()
  im.ready=new Promise(resolve=>{im.onload=im.onerror=()=>{if(!im.naturalWidth)delete gateImages[night];resolve()}})
  im.src=plateSource(manorGates[night])
 }
 return decodedManorImage(im)
}
function manorEntrance(W,H,left,p,revised=true){
 const side=left===2?-1:1
 const unit=Math.max(W/1630,H/914)
 if(revised){
  const smooth=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)))
  const reach=[0,.66,.71,.765][left]
  const turn=smooth(p/reach)
  const approach=[0,.19,.24,.32][left]
  const advance=smooth((p-approach)/(1-approach))
  const span=Math.min(766,Math.max(354,W*.49/unit))
  const size=unit*1.035*Math.pow(Math.max(W/(396*unit),H/(635*unit)),advance)
  const depth=(left===2?.38:.32)*(1-turn)
  const wall=Math.min(W*(left===2?.32:.27),420*unit)
  const width=wall*Math.cos(turn*Math.PI/2)
  const X=W*.5+side*(W*.5+span*unit*1.035+wall)*(1-turn)
  const corner=X-side*span*size,edge=corner-side*width
  const Y=H*(.5+(left===3?.047:.018)*(1-turn)-.014*Math.sin(advance*Math.PI))
  return {side,turn,X,Y,size,edge,advance,corner,depth,span}
 }
 const turnEnd=left===3?.68:.62
 const turn=.5-.5*Math.cos(Math.PI*Math.min(1,p/turnEnd))
 const advance=.5-.5*Math.cos(Math.PI*Math.max(0,(p-.26)/.74))
 const size=unit*Math.pow(Math.max(W/(390*unit),H/(640*unit)),advance)
 const span=Math.min(805,Math.max(396,W*.52/unit))
 const depth=.31*Math.sin((1-turn)*1.22)
 const width=Math.min(W*.42,540*size)*Math.sin((1-turn)*1.15)
 const edge=W*.5+side*((W*.5+span*unit)*(1-turn)-span*size)
 const corner=edge+side*width
 const X=corner+side*span*size,Y=H*(.51-.01*advance)
 return {side,turn,X,Y,size,edge,advance,corner,depth,span}
}
const manorOpenings={
 // Inner contour of the trellis, olive canopy, low stone wall and chair.
 path:{aim:[.55,.432],outline:[[.30,.52],[.316,.421],[.37,.413],[.404,.345],[.446,.239],[.485,.222],[.552,.291],[.585,.208],[.634,.19],[.694,.136],[.73,.225],[.814,.166],[.875,.204],[.899,.317],[.89,.502],[.837,.531],[.788,.631],[.654,.618],[.489,.6],[.405,.565],[.342,.6],[.293,.565]]},
 pool:{aim:[.661,.35],outline:[[.562,.369],[.54,.167],[.605,.18],[.715,.206],[.797,.246],[.845,.356],[.804,.458],[.698,.483],[.577,.47]]},
 rise:{aim:[.65,.385],outline:[[.439,.456],[.467,.271],[.564,.24],[.738,.263],[.814,.329],[.793,.504],[.684,.542],[.539,.563]]},
 fountain:{aim:[.377,.36],outline:[[.228,.02],[.89,.02],[.932,.752],[.7,.851],[.47,.894],[.392,.818],[.236,.817]]},
 arc:{aim:[.377,.36],outline:[[.229,.018],[.84,.026],[.886,.78],[.61,.845],[.454,.853],[.373,.805],[.231,.823]]}
}
// A portrait turn reveals pixels outside the resting snapshot. Carry
// the same season and rain over the full plate, once per crossing.
function deskPlate(d){
 if(d.extended)return d.extended
 const plate=document.createElement('canvas')
 const scale=Math.min(1,d.crop.w/d.source.naturalWidth)
 const w=plate.width=Math.round(d.source.naturalWidth*scale)
 const h=plate.height=Math.round(d.source.naturalHeight*scale)
 const c=plate.getContext('2d')
 c.drawImage(d.source,0,0,w,h)
 c.save();c.globalCompositeOperation='saturation'
 c.fillStyle='rgba(128,128,128,.06)';c.fillRect(0,0,w,h);c.restore()
 if(d.weather&&layeredWeather.has(d.id)){
  const tint=d.night?'#091523':'#24394b',g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,tint+'77');g.addColorStop(.47,tint+'55');g.addColorStop(1,tint+'28')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 }
 if(d.weather===1&&!layeredWeather.has(d.id)&&d.phase&&d.phase!=='hydrangea'){
  c.fillStyle='#19354e36';c.fillRect(0,0,w,h)
 }
 manorGrade(c,{x:0,y:0,w,h},d)
 return d.extended=plate
}
function deskLayer(walk){
 if(!walk.opening){
  const layer=document.createElement('canvas')
  layer.width=walk.canvas.width;layer.height=walk.canvas.height
  walk.opening={layer}
 }
 return walk.opening
}
function drawManorShot(walk){
 const {canvas,views,left,right,kind,revised}=walk
 const W=canvas.width,H=canvas.height,c=canvas.getContext('2d')
 const a=views[left],b=views[right],p=walk.position=walkPosition(walk.t),clock=performance.now()/1000
 const ease=(lo,hi,t=p)=>{
  const x=Math.max(0,Math.min(1,(t-lo)/(hi-lo)))
  return x*x*(3-2*x)
 }
 // Project landmarks from the uncropped plate. Keep the anchor inside
 // the viewport for portrait crops unless explicitly turning off screen.
 function focus(d,x,y){
  return [Math.min(.92*W,Math.max(.08*W,d.crop.x+x*d.crop.w)),Math.min(.92*H,Math.max(.08*H,d.crop.y+y*d.crop.h))]
 }
 function rain(ctx,d,extend){
  if(extend&&weatherLevels[1]){
   // The rain haze is viewport-sized. Continue it beyond the resting
   // crop while panning, keeping each tile clipped to the same window.
   const t=ctx.getTransform(),r=d.crop
   const dx=t.a*innerWidth,dy=t.d*innerHeight
   for(let i=Math.floor(-t.e/dx);i<Math.ceil((W-t.e)/dx);i++){
    for(let j=Math.floor(-t.f/dy);j<Math.ceil((H-t.f)/dy);j++){
     ctx.save();ctx.translate(i*innerWidth,j*innerHeight)
     ctx.beginPath();ctx.rect(0,0,innerWidth,innerHeight);ctx.clip()
     pointDraws.set(ctx.canvas,{...d,crop:{...r,x:r.x-i*W,y:r.y-j*H}})
     pointPrecipitation(ctx,innerWidth,innerHeight,clock,weatherLevels)
     ctx.restore()
    }
   }
   pointDraws.set(ctx.canvas,d)
  }else pointPrecipitation(ctx,innerWidth,innerHeight,clock,weatherLevels)
 }
 function plane(d,s=1,x=0,y=0,alpha=1,extend=false,ctx=c){
  if(!alpha)return
  ctx.save()
  ctx.translate(x,y);ctx.scale(s,s)
  const graded=walk.desk||revised, single=graded&&extend&&d===a&&!d.visitorLayer
  if(extend){
   const r=d.crop
   if(single||!graded||r.x<-.5||r.y<-.5||r.w>W+.5)ctx.drawImage(graded?deskPlate(d):d.source,r.x,r.y,r.w,r.h)
  }
  ctx.globalAlpha=alpha
  if(!single)ctx.drawImage(d.image,0,0,W,H)
  if(d.visitorLayer&&ctx===c){
   // The terrace mask crosses the visitor's feet before the upper body.
   // Reveal the whole figure once the moving pool clears the standing spot.
   ctx.save()
   if(walk.terrace&&d===b)ctx.globalAlpha*=ease(.755,.955)
   ctx.drawImage(d.visitorLayer,0,0,W,H)
   ctx.restore()
  }
  pointDraws.set(ctx.canvas,d)
  ctx.scale(W/innerWidth,H/innerHeight)
  rain(ctx,d,graded&&extend)
  paintManor(ctx,innerWidth,innerHeight,clock,d,weatherLevels,true,walk.desk&&d===a?ease(0,.135):0)
  ctx.restore()
 }
 function push(d,s,[x,y],alpha=1){plane(d,s,(1-s)*x,(1-s)*y,alpha)}
 // Use full plate coordinates, including landmarks outside a phone crop.
 // All poses are evaluated from p alone so a reversal retraces the shot.
 if(walk.desk||kind==='trellis'){
  const A=a.crop,B=b.crop
  const mix=(x,y,t)=>x+(y-x)*t
  const limit=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
  const lens=(d,s,X,Y,u,v,ctx=c)=>{
   const r=d.crop
   const x=limit(X-s*u*r.w,W-s*r.w,0),y=limit(Y-s*v*r.h,H-s*r.h,0)
   plane(d,s,x-s*r.x,y-s*r.y,1,true,ctx)
   return {x,y}
  }
  // Use one registered courtyard. Keep the basin on the near layer
  // while the distant orchard yields to the view from the table.
  if(kind==='fountain'){
   const cap=[.377,.36],target=[.458,.154]
   if(revised){
    // Clear the sill before the breakfast enters. The window is closer
    // than the basin, so its shutter passes the lens considerably faster.
    const advance=ease(0,.68),settle=ease(.34,1)
    const sx=mix(1,1.69*B.w/A.w,advance),sy=mix(1,1.59*B.h/A.h,advance)
    const X=mix(A.x+.377*A.w,B.x+.458*B.w,ease(0,.61))
    const Y=mix(A.y+.36*A.h,B.y+.154*B.h,settle)
    const x=limit(X-.377*A.w*sx,W-sx*A.w,0)
    const y=limit(Y-.36*A.h*sy,H-sy*A.h,0)
    function study(ctx){
     ctx.save();ctx.translate(x,y);ctx.scale(sx,sy)
     plane(a,1,-A.x,-A.y,1,true,ctx);ctx.restore()
    }
    if(p===0){plane(a);return}
    if(p>=1){plane(b);return}
    const cache=deskLayer(walk),{layer}=cache,near=layer.getContext('2d')
    // The table and crockery move together, with no stretching at the
    // bottom of the frame. Only the canopy above the cap needs overrun.
    const top=B.y+.154*B.h,dy=Y-top
    if(p>.32){
     // Ultra-wide crops may already put the cap above the viewport.
     if(top<=0&&dy>0)plane(b)
     plane(b,1,0,dy)
     if(dy>0&&top>0){
      c.save();c.beginPath();c.rect(0,0,W,top+dy+.25);c.clip()
      c.scale(1,(top+dy)/top);plane(b);c.restore()
     }
    }
    if(p>=.70)return
    near.clearRect(0,0,W,H)
    study(near)
    // Keep the distant farmhouse on the far hillside while the near
    // basin grows. Join the two depths along the hedge above the rim.
    const orchard=ease(0,.095)
    const farX=mix(A.x+.655*A.w,B.x+.674*B.w,advance)
    const farY=mix(A.y+.318*A.h,B.y+.24*B.h+dy,advance)
    const farScale=1+.121*advance
    const hedge=Y+.186*A.h*sy
    const boundary=X+.088*A.w*sx
    if(boundary<W&&orchard){
     const sky=cache.orchard??=canvas.cloneNode(false)
     const back=sky.getContext('2d')
     back.clearRect(0,0,W,H)
     lens(a,farScale,farX,farY,.655,.318,back)
     back.save();back.globalCompositeOperation='destination-in'
     for(const g of [back.createLinearGradient(boundary,Y+.11*A.h, boundary+.111*A.w,Y-.024*A.h),
                     back.createLinearGradient(0,hedge,0,hedge-.104*A.h)]){
      g.addColorStop(0,'transparent');g.addColorStop(1,'white')
      back.fillStyle=g;back.fillRect(0,0,W,H)
     }
     back.restore()
     near.globalAlpha=orchard;near.drawImage(sky,0,0);near.globalAlpha=1
    }
    if(p<=.32){c.drawImage(layer,0,0);return}
    // Register the expanding cap, spout and rim before changing the
    // stone texture. The left reveal stays behind the moving shutter.
    const edge=x+.216*A.w*sx,slide=.25*A.w*ease(.392,.69)
    const cut=Math.max(0,edge-slide)
    if(cut>0){
     c.save()
     c.beginPath();c.rect(0,0,cut+.5,H);c.clip()
     c.drawImage(layer,-slide,0);c.restore()
    }
    // Peel away the garden at its perimeter, not along a straight wipe
    // across the skyline. Keep the crown in register until the last pass.
    near.save();near.globalCompositeOperation='destination-out'
    const retreat=ease(.385,.645)
    const l=edge+retreat*.107*A.w
    const feather=.061*A.w
    const g=near.createLinearGradient(l,0,l+feather,0)
    g.addColorStop(0,'white');g.addColorStop(1,'transparent')
    near.globalAlpha=ease(.32,.392)
    near.fillStyle=g;near.fillRect(0,0,W,H)
    near.globalAlpha=1
    near.translate(X,Y+.282*B.h)
    near.scale(B.w,B.h*1.84)
    const r=mix(2,.135,ease(.32,.67)**.42)
    const fade=near.createRadialGradient(0,0,r*.48,0,0,r)
    fade.addColorStop(0,'transparent');fade.addColorStop(1,'white')
    near.globalAlpha=ease(.32,.43)
    near.fillStyle=fade;near.fillRect(-2,-2,4,4)
    near.restore()
    c.save();c.globalAlpha=1-ease(.55,.70);c.drawImage(layer,0,0);c.restore()
    return
   }
   const slide=ease(0,.41),settle=1-ease(.46,1)
   const X=mix(A.x+A.w*cap[0],B.x+B.w*target[0]+.026*W*settle,slide)
   const Y=mix(A.y+A.h*cap[1],B.y+B.h*target[1]-.018*H*settle,slide)
   const k=1+.10*settle
   const scale=mix(1,1.74*k,ease(0,.46)),height=mix(1,1.57*k,ease(0,.46))
   if(p>=.64){lens(b,k,X,Y,...target);return}
   const x=limit(X-scale*A.w*cap[0],W-scale*A.w,0)
   const y=limit(Y-height*A.h*cap[1],H-height*A.h,0)
   function approach(ctx){
    ctx.save()
    ctx.translate(x,y);ctx.scale(scale,height)
    plane(a,1,-A.x,-A.y,1,true,ctx)
    ctx.restore()
   }
   if(p<=.33){approach(c);return}
   const {layer}=deskLayer(walk)
   const near=layer.getContext('2d')
   near.clearRect(0,0,W,H)
   approach(near)
   lens(b,k,X,Y,...target)
   near.save()
   near.translate(x,y);near.scale(scale*A.w,height*A.h)
   near.globalCompositeOperation='destination-out'
   const cut=.99-1.32*ease(.33,.64)
   const band=near.createLinearGradient(cut,0,cut+.32,0)
   band.addColorStop(0,'transparent');band.addColorStop(1,'white')
   near.fillStyle=band
   // A single silhouette for the cap, spout and basin. Do not let
   // a travelling blend cut through the column or its water stream.
   // Soften the edge of the silhouette without blurring the water.
   const keep=walk.keep??=document.createElement('canvas')
   if(keep.width!==768){
    keep.width=768;keep.height=432
    const m=keep.getContext('2d')
    m.translate(-900,0);m.scale(768,432)
    m.shadowOffsetX=900;m.shadowBlur=18;m.shadowColor='black'
    m.beginPath();m.moveTo(.206,.58);m.lineTo(.319,.552);m.lineTo(.319,.349)
    m.quadraticCurveTo(.376,.3,.435,.35)
    m.lineTo(.449,.53);m.lineTo(.58,.57);m.lineTo(.58,.8)
    m.quadraticCurveTo(.39,.825,.213,.792);m.closePath();m.fill()
   }
   const reveal=walk.reveal??=document.createElement('canvas')
   if(reveal.width!==768){reveal.width=768;reveal.height=432}
   const m=reveal.getContext('2d')
   m.save();m.scale(768,432)
   m.globalCompositeOperation='copy';m.fillStyle=band;m.fillRect(0,0,1,1)
   m.globalCompositeOperation='destination-out'
   m.globalAlpha=1-ease(.46,.54)
   m.drawImage(keep,0,0,1,1);m.restore()
   near.drawImage(reveal,0,0,1,1)
   near.restore()
   c.drawImage(layer,0,0)
   return
  }
  if(kind==='trellis'){
   if(p===0){plane(a);return}
   if(p===1){plane(b);return}
   // The house is at (.665,.24) and (.707,.375) on the two plates.
   // Begin the pan there. The real pergola posts enter from the margins
   // of the second plate, never across the middle of the courtyard.
   const shift=.8*ease(.14,.84)+.2*ease(.14,1),retreat=ease(.085,.84)
   const wide=1+.243*(1-shift)
   const pan=.028*Math.sin(p*Math.PI)*(1-ease(.49,.83))
   const cx=mix(A.x+.665*A.w,B.x+.707*B.w,shift)-pan*B.w
   const cy=mix(A.y+.24*A.h,B.y+.375*B.h,shift)
   const bx=limit(cx-.707*B.w*wide,W-B.w*wide,0)
   const by=limit(cy-.375*B.h*wide,H-B.h*wide,0)
   plane(b,wide,bx-wide*B.x,by-wide*B.y,1,true)
   if(p>=.86)return

   // Follow one stone cap on its way to the far end of the pool.
   // The breakfast exits earlier than the basin, which settles into
   // the distant fountain before the last layer is released.
   const scale=mix(1,.262*wide*B.w/A.w,retreat)
   const turn=ease(.042,.755)
   const cap=mix(A.x+.458*A.w-pan*A.w,mix(B.x+.205*B.w,bx+.205*B.w*wide,ease(.61,.78)),turn)-.046*A.w*ease(.09,.35)*(1-ease(.36,.74))
   const foot=mix(A.y+.823*A.h,by+.676*B.h*wide,ease(.31,.82))
   const x=cap-.458*A.w*scale
   const y=foot-.823*A.h*scale
   const cache=deskLayer(walk),{layer}=cache,near=layer.getContext('2d')
   // The vine plate already contains a distant spout. Hold a patch
   // of the neighbouring hedge over it until both fountain axes meet.
   const bw=B.w*wide,bh=B.h*wide
   if(bx+.32*bw>0&&p<.815){
    if(!cache.hedge){
     const tile=cache.hedge=document.createElement('canvas')
     tile.width=320;tile.height=320
     const g=tile.getContext('2d'),garden=deskPlate(b)
     g.translate(320,0);g.scale(-1,1)
     g.drawImage(garden,.323*garden.width,.389*garden.height,.173*garden.width,.339*garden.height,0,0,320,320)
     g.globalCompositeOperation='destination-in'
     for(const horizontal of [true,false]){
      const grad=g.createLinearGradient(0,0,horizontal?320:0,horizontal?0:320)
      for(const [offset,colour] of [[0,'transparent'],[.19,'black'],[.68,'black'],[1,'transparent']])grad.addColorStop(offset,colour)
      g.fillStyle=grad;g.fillRect(0,0,320,320)
     }
    }
    c.save();c.globalAlpha=1-ease(.735,.815)
    c.drawImage(cache.hedge,bx+.098*bw,by+.389*bh,.216*bw,.339*bh);c.restore()
   }
   near.clearRect(0,0,W,H)
   plane(a,scale,x-scale*A.x,y-scale*A.y,1,true,near)
   // Surveyed in 800 x 450 reference pixels for both seasons. Use the
   // silhouette of the stone instead of cutting through open sky.
   const w=scale*A.w,h=scale*A.h
   near.save();near.translate(x,y);near.scale(w/800,h/450)
   const pool=cache.pool??=new Path2D('M187 260 Q186 231 318 224 L326 217 L326 113 L314 104 L312 94 L331 88 L334 80 Q367 60 400 80 L403 88 L421 94 L419 105 L407 114 L407 149 L423 150 Q440 158 450 226 Q627 225 630 260 L622 278 L620 340 Q601 376 425 380 Q245 372 196 345 L194 277 Z M407 161 L407 222 L443 223 Q433 166 422 161 Z')
   const breakfast=cache.breakfast??=new Path2D('M-1 388 L68 373 Q66 354 81 326 L82 305 Q63 294 97 294 Q133 294 114 305 L114 325 Q126 344 130 364 L138 363 L147 357 Q143 343 176 344 Q208 344 203 361 Q333 360 455 374 Q455 366 485 365 Q515 365 515 379 Q521 377 531 383 Q663 399 719 422 Q734 428 741 452 H-1 Z')
   if(!cache.outside){
    cache.outside=new Path2D(pool)
    cache.outside.rect(-2,-2,804,454)
   }
   // Fill only the ground revealed when the table slides away. Keep
   // the legs of the chair occluded until its seat rounds the bend.
   if(!cache.gravel){
    const tile=cache.gravel=document.createElement('canvas')
    tile.width=800;tile.height=220
    const g=tile.getContext('2d'),garden=deskPlate(b)
    g.drawImage(garden,.24*garden.width,.749*garden.height,.38*garden.width,.244*garden.height,0,0,800,220)
    g.globalCompositeOperation='destination-in'
    const falloff=g.createLinearGradient(0,0,0,65)
    falloff.addColorStop(0,'transparent');falloff.addColorStop(1,'white')
    g.fillStyle=falloff;g.fillRect(0,0,800,220)
   }
   near.save();near.clip(cache.outside,'evenodd')
   near.globalAlpha=ease(0,.097)
   near.drawImage(cache.gravel,0,230)
   near.globalCompositeOperation='destination-out'
   near.globalAlpha=ease(.008,.18)
   const sky=near.createLinearGradient(0,110,0,246)
   sky.addColorStop(0,'white');sky.addColorStop(1,'transparent')
   near.fillStyle=sky;near.fillRect(-1,-1,802,250)
   near.globalAlpha=ease(.04,.20)
   const front=mix(811,260,ease(.165,.54))
   const side=near.createLinearGradient(front-71,0,front+60,0)
   side.addColorStop(0,'transparent');side.addColorStop(1,'white')
   near.fillStyle=side;near.fillRect(0,0,802,452)
   // Fade the edges of the shrinking plate before they cross the floor.
   near.globalAlpha=ease(.015,.105)
   for(const [x0,y0,x1,y1] of [[0,0,90,0],[800,0,718,0],[0,450,0,388]]){
    const edge=near.createLinearGradient(x0,y0,x1,y1)
    edge.addColorStop(0,'white');edge.addColorStop(1,'transparent')
    near.fillStyle=edge;near.fillRect(-1,-1,802,452)
   }
   near.globalAlpha=ease(.21,.405);near.fillStyle='white'
   near.fillRect(-1,-1,802,452)
   near.restore()
   // Back edge of the breakfast table hides part of the stonework.
   // Fill that narrow strip of stone from the course directly above.
   const plate=deskPlate(a)
   near.save();near.clip(pool,'evenodd')
   near.globalAlpha=ease(.01,.16)
   near.drawImage(plate,.241*plate.width,.725*plate.height,.454*plate.width,.066*plate.height,193,326,363,57)
   near.restore()
   // Feather just the foot of the basin along the curved contact line.
   // Leave the rim, spout and water sharp against the distant orchard.
   near.globalCompositeOperation='destination-out'
   near.globalAlpha=ease(.018,.155)
   near.clip(pool,'evenodd')
   const sole=near.createRadialGradient(408,319,0,408,319,223)
   sole.addColorStop(.80,'transparent');sole.addColorStop(.93,'#0007');sole.addColorStop(1,'black')
   near.translate(408,319);near.scale(1,.265);near.translate(-408,-319)
   near.fillStyle=sole;near.fillRect(170,319,474,250)
   near.restore()
   c.save()
   c.translate(x+.486*w,foot-.029*h);c.scale(.397*w,.113*h)
   const contact=c.createRadialGradient(0,0,0,0,0,1)
   contact.addColorStop(0,'#221304eb');contact.addColorStop(.61,'#291907a1');contact.addColorStop(1,'#25160300')
   c.fillStyle=contact;c.globalAlpha=ease(.03,.19)*(1-ease(.68,.86));c.fillRect(-1,-1,2,2);c.restore()
   c.save();c.globalAlpha=1-ease(.735,.86);c.drawImage(layer,0,0);c.restore()

   // Match the intermediate exposure by the pillar and basin foot.
   // The mask belongs to this trip, including an in-flight reversal.
   if(walk.terrace&&p>.105&&p<.785){
    if(!cache.terrace){
     const tile=cache.terrace=document.createElement('canvas')
     tile.width=Math.min(walk.terrace.naturalWidth,Math.ceil(A.w*1.25))
     tile.height=Math.round(tile.width*9/16)
     const g=tile.getContext('2d')
     g.drawImage(walk.terrace,0,0,tile.width,tile.height)
     g.globalCompositeOperation='destination-in'
     for(const vertical of [true,false]){
      const grad=g.createLinearGradient(0,0,vertical?0:tile.width,vertical?tile.height:0)
      const stops=vertical?[[0,0],[.206,0],[.285,1],[.85,1],[1,0]]:
       [[0,0],[.136,1],[.561,1],[.65,0],[1,0]]
      for(const [offset,a] of stops)grad.addColorStop(offset,'rgba(0,0,0,'+a+')')
      g.fillStyle=grad;g.fillRect(0,0,tile.width,tile.height)
     }
     // Keep the original skyline. The cap and water jet are the only
     // parts of the new exposure that rise above the flower border.
     g.scale(tile.width,tile.height)
     g.globalCompositeOperation='destination-out'
     const sky=g.createLinearGradient(0,.402,0,.575)
     sky.addColorStop(0,'black');sky.addColorStop(1,'transparent')
     g.fillStyle=sky
     g.fill(new Path2D('M0 0H1V.58H.42Q.41 .43 .373 .43V.371L.385 .345V.33L.367 .323L.365 .31Q.33 .274 .291 .31L.29 .323L.272 .33V.345L.285 .371V.58H0Z'))
    }
    const span=1.287*w,rise=1.226*h
    c.save()
    c.globalAlpha=ease(.105,.26)*(1-ease(.61,.785))
    c.drawImage(cache.terrace,cap-.328*span,foot-.834*rise,span,rise)
    c.restore()
   }
   // The table is near the lens. It drops out before the chair settles.
   const leave=ease(.064,.51)
   if(leave<1){
    const tx=A.x-(pan+.47*leave)*A.w,ty=A.y+.38*leave*A.h
    c.save();c.translate(tx,ty);c.scale(A.w/800,A.h/450)
    c.clip(breakfast)
    c.scale(800/A.w,450/A.h)
    plane(a,1,-A.x,-A.y,1,true)
    c.restore()
   }
   return
  }
  if(kind==='arc'){
   // The leading upright is a near plane. Reveal the right-hand chair
   // first and the distant fountain last, after the near one has gone.
   const turn=ease(.09,.89)
   const z=1+.35*ease(0,.84)
   const width=B.w*.054*(1+.33*(1-turn))
   const end=Math.max(B.x,-width*1.1)
   const edge=mix(W,end,turn)
   if(edge>0)lens(a,z,mix(W*.5,W*.38,turn),H*.48,(W*.5-A.x)/A.w,(H*.48-A.y)/A.h)
   if(edge<W){
    const k=1+.19*(1-ease(.12,1))
    c.save();c.beginPath();c.rect(Math.max(0,edge),0,W,H);c.clip()
    plane(b,k,W*(1-k)*.63,(1-k)*H*.44)
    c.restore()
    if(edge+width>0){
     const h=B.h*(1+.38*(1-turn))
     c.save()
     c.globalAlpha=1-ease(.94,1)
     const wood=deskPlate(b)
     const bevel=.24*(1-turn)
     const face=width*bevel
     const top=B.y+(B.h-h)*.44
     c.drawImage(wood,0,0,wood.width*.054,wood.height,edge+face-1,top,width-face+1,h)
     if(face>.1)c.drawImage(wood,wood.width*.018,0,wood.width*.021,wood.height,edge-1,top,face+1,h)
     const shade=c.createLinearGradient(edge,0,edge+width,0)
     shade.addColorStop(0,'#1c0f04a0');shade.addColorStop(.32,'#26170414');shade.addColorStop(1,'#20140677')
     c.fillStyle=shade;c.fillRect(edge,0,width,H)
     c.restore()
    }
   }
   return
  }
  if(kind==='window'){
   // Pull away from the whole writing alcove (including the tabletop).
   // The room is one full plate: no miniature desktop inside the glass.
   const pan=ease(.26,1),back=ease(0,.91)
   const s=Math.pow(3.32,1-back)
   const cx=mix(.037+.301*(W*.5-A.x)/A.w,(W*.5-B.x)/B.w,pan)
   const cy=mix(.174+.424*(H*.5-A.y)/A.h,(H*.5-B.y)/B.h,back)
   const {x,y}=lens(b,s,W*.5,H*.5,cx,cy)
   if(p>=.68)return
   const {layer}=deskLayer(walk),near=layer.getContext('2d')
   near.clearRect(0,0,W,H)
   // Pin the fountain cap to its counterpart in the room's window.
   const moon=a.night&&a.visit.season
   const lock=ease(0,moon?.32:.46)
   const k=mix(1,.395*B.w*s/A.w,lock)
   const X=mix(A.x+.377*A.w,x+(moon?.155:.16)*B.w*s,lock)
   const Y=mix(A.y+.36*A.h,y+.39*B.h*s,lock)
   const project=()=>plane(a,k,X-(A.x+.377*A.w)*k,Y-(A.y+.36*A.h)*k,1,true,near)
   if(moon){
    // The harvest moon and the fountain sit at different depths.
    // Match the horizon above the cap without stretching the basin.
    near.save()
    near.beginPath();near.rect(0,0,W,Y);near.clip()
    near.translate(0,Y);near.scale(1,mix(1,.584/.395,lock));near.translate(0,-Y)
    project();near.restore()
    near.save();near.beginPath();near.rect(0,Y,W,H);near.clip()
    project();near.restore()
   }else project()
   near.save()
   near.globalCompositeOperation='destination-in'
   const l=mix(-.1*W,x+.098*B.w*s,ease(0,.52))
   const r=mix(W*1.1,x+.345*B.w*s,ease(0,.52))
   const top=mix(-.12*H,y+(moon?.179:.246)*B.h*s,ease(0,.48))
   const bottom=mix(1.12*H,y+.56*B.h*s,ease(0,.54))
   const mask=(lo,hi,horizontal)=>{
    if(hi<=lo){near.clearRect(0,0,W,H);return}
    const g=near.createLinearGradient(horizontal?lo:0,horizontal?0:lo,horizontal?hi:0,horizontal?0:hi)
    g.addColorStop(0,'transparent');g.addColorStop(.085,'white')
    g.addColorStop(.915,'white');g.addColorStop(1,'transparent')
    near.fillStyle=g;near.fillRect(0,0,W,H)
   }
   mask(l,r,true);mask(top,bottom,false)
   near.restore()
   c.save();c.globalAlpha=1-ease(.51,.68);c.drawImage(layer,0,0);c.restore()
   return
  }
 }
 if(kind==='window'){
  // The study sits in the left window of the hearth plate. First aim at
  // the opening, then advance through its near plane into the study.
  const q=1-p,r=b.crop,turn=ease(0,.68,q),through=ease(.28,1,q)
  const cx=r.x+.222*r.w,cy=r.y+.37*r.h
  const end=Math.max(W/(.237*r.w),H/(.382*r.h))
  const s=Math.pow(end,through),X=cx+(.5*W-cx)*turn,Y=cy+(.5*H-cy)*turn
  const x=Math.min(0,Math.max(W-s*r.w,X-s*(cx-r.x)))-s*r.x
  const y=Math.min(0,Math.max(H-s*r.h,Y-s*(cy-r.y)))-s*r.y
  const w=.244*r.w*s,h=.39*r.h*s
  plane(b,s,x,y,1,true)
  c.save();c.beginPath();c.rect(x+s*cx-w/2,y+s*cy-h/2,w,h);c.clip()
  const k=Math.min(1,Math.max(w/W,h/H))
  plane(a,k,x+s*cx-k*W/2,y+s*cy-k*H/2,ease(.24,.62,q))
  c.restore()
  return
 }
 if(kind==='gate'){
  const {side,turn,X,Y,size,edge,advance,corner,depth,span}=manorEntrance(W,H,left,p,revised)
  if(side>0?edge+10*size>0:edge-10*size<W){
   const s=1+(revised?[0,.64,.49,1.14][left]:(.34+(left===3?.23:0)))*turn
   push(a,s,[side>0?W:0,H*(revised?[0,.39,.56,.345][left]:.44)])
  }
  if(side>0?edge>=W:edge<=0)return
  // Perspective divides for the two planes meet at the same vertical
  // arris. The outer wall recedes from it, the facade turns into view.
  const front=u=>{
   const scale=size/(1+side*u*depth/span)
   return [X+u*scale*(1-depth),scale]
  }
  function surface(im,start,end,project,steps){
   const step=(end-start)/steps
   for(let i=0;i<steps;i++){
    const u=start+i*step,[x]=project(u),[right]=project(u+step)
    if(Math.max(x,right)<0||Math.min(x,right)>W)continue
    const h=project(u+step*.5)[1]*941
    c.drawImage(im,u,0,step,im.naturalHeight,Math.min(x,right),Y-h*.5,Math.abs(right-x)+.75,h)
   }
  }
  c.save()
  // Small mortar recesses follow fixed courses on the outer silhouette.
  const outside=side>0?W:0
  c.beginPath();c.moveTo(outside,0);c.lineTo(outside,H)
  for(let i=15;i>=0;i--){
   const v=Y+(i*64-480)*size
   const inset=side*size*(1-turn)
   c.lineTo(edge+inset*(2+2*Math.sin(i*15)),v+size*12)
   c.lineTo(edge+inset*(6+3*Math.cos(i*9)),v)
   c.lineTo(edge+inset*(1+Math.sin(i*8)),v-size*5)
  }
  c.closePath();c.clip()
  surface(walk.gate,0,1672,u=>front(u-831),depth>0?192:1)
  // Trace the projected opening twice. Expose a textured vault between
  // its front and recessed edges, with the lamp light falling off inside.
  function portal(inset){
   c.beginPath()
   function point(u,v){
    const [x,s]=front(u*(1-inset)+side*inset*310*(1-turn))
    c.lineTo(x,Y+(v-470)*s*(1-inset*.64))
   }
   point(-230,840)
   for(let i=0;i<=48;i++){
    const t=Math.PI*i/48
    point(-230*Math.cos(t),322-225*Math.sin(t))
   }
   point(230,840);c.closePath();c.clip()
  }
  c.save()
  portal(0)
  c.drawImage(walk.masonry,X-350*size,Y-470*size,700*size,941*size)
  const shade=c.createLinearGradient(X-232*size,0,X+232*size,0)
  shade.addColorStop(0,b.night?'#26150999':'#431e0966')
  shade.addColorStop(.5,'#170e06ed')
  shade.addColorStop(1,b.night?'#170e06c9':'#30160799')
  c.fillStyle=shade;c.fillRect(0,0,W,H)
  portal(.096)
  const k=1+.11*(1-advance)
  const lead=Math.max(0,W*.5-229*size)
  if(revised){
   // The opening and the hearth share a sightline; the closer stone
   // arch grows faster than the room beyond the threshold.
   const scale=.74+.26*ease(.25,1)
   const floor=H*(1-scale)*.5
   const x=(X-W*.5)*.71+(1-scale)*W*.5+side*Math.max(0,b.crop.w-W)*.105*(1-ease(.36,1))
   const y=floor+(Y-H*.5)*.55*(1-ease(.28,.54))
   const s=Math.max(scale,Math.min(1,825*size/H),Math.min(1,540*size/W))
   const l=Math.max(0,X-267*size),r=Math.min(W,X+267*size)
   const dx=Math.min(l-s*b.crop.x,Math.max(r-s*(b.crop.w+b.crop.x),x-W*(s-scale)*.5))
   plane(b,s,dx,y-H*(s-scale)*.5,1,true)
  }else plane(b,k,(1-k)*W*.5+side*Math.min(lead,Math.abs(X-W*.5)*.46),H*(1-k)*.5)
  c.fillStyle='rgba(25,14,8,'+(.34*(1-advance))+')';c.fillRect(0,0,W,H)
  c.restore()
  if(Math.abs(corner-edge)>.25&&(side>0?corner>0:corner<W)){
   const width=walk.masonry.naturalWidth
   const extent=revised?width*Math.min(1,Math.abs(corner-edge)/(size*430)):width
   surface(walk.masonry,0,extent,u=>{
    const t=u/extent,z=1-depth*t
    return [edge+(corner-edge)*t*(1-depth)/z,size/z]
   },96)
   const shadow=c.createLinearGradient(edge,0,corner,0)
   shadow.addColorStop(.02,b.night?'#0a0e1bd9':'#26160e99')
   shadow.addColorStop(0,b.night?'#0a1327c9':'#25170d70')
   shadow.addColorStop(.93,b.night?'#17182bbd':'#38200d40')
   shadow.addColorStop(1,b.night?'#422a1f99':'#48250e24')
   c.fillStyle=shadow;c.fillRect(edge,0,corner-edge,H)
   const bevel=side*Math.min(7*size,Math.abs(corner-edge)*.13)
   const light=c.createLinearGradient(corner-bevel,0,corner+bevel,0)
   light.addColorStop(0,'#160e0800')
   light.addColorStop(.45,'#160e0866')
   light.addColorStop(.57,b.night?'#ffd6a421':'#fff2bd63')
   light.addColorStop(1,'#fff2bd00')
   c.fillStyle=light;c.fillRect(corner-bevel,0,2*bevel,H)
  }
  c.restore()
  return
 }
 // The view beyond each opening travels independently of its frame.
 // Apertures are in the uncropped photograph's coordinates, so portrait
 // cameras can turn towards an opening initially outside their viewport.
 const orchard=revised&&right===3,fromPool=kind==='pool'
 const meadow=walk.desk&&kind==='rise'
 const route=orchard?(fromPool?{
  aim:[.688,.35],
  outline:[[.53,.318],[.535,.145],[.63,.125],[.785,.169],[.858,.252],[.817,.407],[.754,.49],[.588,.486],[.558,.428],[.54,.326]]
 }:{
  aim:[.56,.438],
  outline:[[.287,.525],[.317,.413],[.388,.387],[.452,.237],[.55,.291],[.64,.185],[.73,.221],[.824,.154],[.883,.206],[.895,.492],[.788,.63],[.562,.606],[.37,.566]]
 }):meadow?{
  aim:[.639,.393],
  // Open sky between the olive boughs, cypress and garden wall.
  outline:[[.344,.317],[.407,.198],[.501,.198],[.62,.238],[.747,.172],[.833,.206],[.855,.411],[.766,.488],[.716,.545],[.617,.56],[.563,.585],[.461,.519],[.444,.394]]
 }:manorOpenings[kind],r=a.crop
 const {aim:[u,v],outline}=route
 const field=right===3,arc=kind==='arc',path=kind==='path'
 const ax=r.x+u*r.w,ay=r.y+v*r.h
 const move=orchard?ease(.08,1):meadow?ease(.09,.96):ease(0,field?.94:.89)
 const turn=orchard?ease(0,fromPool?.76:.83):meadow?ease(0,.57):ease(0,field?.62:.49)
 const zoom=orchard?1/(1-(fromPool?.875:.854)*move):field?1/(1-.91*move):arc?1+.2*ease(0,.5)+3*ease(.54,.94):1+.88*ease(0,.5)+2*ease(.52,.94)
 const X=ax+(W*(field?.5:arc?.275:.455)-ax)*turn
 const Y=orchard?ay+(H*(fromPool?.472:.486)-ay)*turn:meadow?ay+H*(.116*ease(.08,.56)-.084*ease(.56,.94)):ay+(H*(field?.438:arc?.43:.17)-ay)*turn
 const x=orchard||meadow?Math.max(W-(r.x+r.w)*zoom,Math.min(-r.x*zoom,X-ax*zoom)):X-ax*zoom
 const y=Math.min(0,Y-ay*zoom)
 const open=orchard?ease(.035,.33):meadow?ease(.14,.37):field?ease(.04,.265):ease(.27,.67)
 // A temporary near layer carries the water, cup, rain and glass. Its
 // cutout grows with the camera, never with a full-screen opacity ramp.
 if(!open){plane(a,zoom,x,y,1,true);return}
 if(!walk.opening){
  const mask=document.createElement('canvas'),layer=document.createElement('canvas')
  mask.width=768;mask.height=432
  layer.width=W;layer.height=H
  const m=mask.getContext('2d')
  m.fillStyle='#fff'
  // Feather only the contour where leaves and distant hills touch.
  m.shadowOffsetX=900
  m.translate(-900,0)
  m.beginPath()
  for(const [px,py] of outline)m.lineTo(px*768,py*432)
  m.closePath()
  m.shadowColor='white';m.shadowBlur=meadow?24:field?16:9
  m.fill()
  walk.opening={mask,layer}
 }
 const {mask,layer}=walk.opening
 const rest=1-ease(.08,1)
 let fieldBounds
 if(field){
  // Lock the distant house to the horizon as the ground flows under
  // the camera. The path and close rows move faster than the ridge.
  const horizon=Math.round(focus(b,.39,.49)[1])
  const depth=H-horizon
  const approach=1-ease(.08,.78)
  const drift=meadow?Math.min(.06*W,Math.max(-.08*W,X-(b.crop.x+.66*b.crop.w)))*approach:(path?.06:kind==='pool'?-.045:0)*W*approach
  const lift=meadow?.104*H*Math.sin(Math.PI*p):(path?.078:kind==='pool'?-.05:.015)*H*approach
  c.save()
  // Keep enough overscan for the lateral offset, including portrait
  // crops. Filling the gap with a static duplicate leaves a moving seam.
  const margin=Math.max(Math.abs(drift)/W,Math.abs(lift)/H)
  if(orchard){
   // Track the roof chimney in full-plate coordinates. The vineyard
   // wall and the basin pass the lens before the far rows reach us.
   const q=ease(.045,.645),growth=ease(.06,.62)
   const k=1-(fromPool?.41:.385)*(1-growth)
   const bx=b.crop.x+.661*b.crop.w,by=b.crop.y+.298*b.crop.h
   const tx=r.x+(fromPool?.666:.707)*r.w,ty=r.y+(fromPool?.241:.375)*r.h
   const dx=(tx-bx)*(1-q)+bx*(1-k)
   const dy=(ty-by)*(1-q)+by*(1-k)
   const plate=deskPlate(b),R=b.crop
   if(q<1){
    const l=Math.ceil(dx+k*R.x)+1,t=Math.ceil(dy+k*R.y)+1
    fieldBounds=[l,t,Math.floor(dx+k*(R.x+R.w))-l-1,Math.floor(dy+k*(R.y+R.h))-t-1]
   }
   c.translate(dx,dy);c.scale(k,k)
   const fold=.49,ground=1-fold
   c.drawImage(plate,0,0,plate.width,plate.height*fold,R.x,R.y,R.w,R.h*fold+1.6/k)
   const line=t=>R.y+R.h*(fold+ground*t/(1+1.08*rest*(1-t)))
   for(let i=0;i<40;i++){
    const top=line(i/40),bottom=line((i+1)/40)
    c.drawImage(plate,0,plate.height*(fold+ground*i/40),plate.width,plate.height*ground/40,R.x,top,R.w,bottom-top+1.6/k)
   }
  }else{
   c.translate(drift-W*margin,lift-H*margin)
   c.scale(1+2*margin,1+2*margin)
   c.drawImage(b.image,0,0,W,horizon,0,0,W,horizon+(meadow?1.6:0))
   const boundary=t=>horizon+depth*t/(1+.58*rest*(1-t))
   for(let i=0;i<48;i++){
    const top=boundary(i/48),bottom=boundary((i+1)/48)
    c.drawImage(b.image,0,horizon+i*depth/48,W,depth/48,0,top,W,bottom-top+(meadow?1.6:.65))
   }
  }
  if(b.visitorLayer){
   c.save();c.globalAlpha=ease(.61,.83)
   c.drawImage(b.visitorLayer,0,0,W,H);c.restore()
  }
  pointDraws.set(canvas,b)
  c.scale(W/innerWidth,H/innerHeight)
  rain(c,b,orchard)
  paintManor(c,innerWidth,innerHeight,clock,b,weatherLevels,true)
  c.restore()
 }else{
  const [bx,by]=focus(b,arc?.205:.456,arc?.48:.154)
  const k=1+(arc?1.47:.035)*(1-ease(.48,1))
  plane(b,k,Math.min(0,Math.max(W*(1-k),X-bx*k)),Math.min(0,Math.max(H*(1-k),Y-by*k)))
 }
 if(field?move===1:p>=.94)return
 const front=layer.getContext('2d')
 front.clearRect(0,0,W,H)
 plane(a,zoom,x,y,1,true,front)
 front.save()
 front.globalCompositeOperation='destination-out'
 if(field){
  if(fieldBounds){
   front.beginPath();front.rect(...fieldBounds);front.clip()
  }
  front.globalAlpha=open
  front.drawImage(mask,x+zoom*r.x,y+zoom*r.y,zoom*r.w,zoom*r.h)
 }else{
  // Cross the courtyard behind the window, keeping the shutter, sill
  // and book in front until the camera has actually passed them.
  const reveal=walk.reveal??=document.createElement('canvas')
  if(reveal.width!==768){reveal.width=768;reveal.height=432}
  const g=reveal.getContext('2d')
  g.globalCompositeOperation='copy'
  g.drawImage(mask,0,0)
  g.globalCompositeOperation='destination-in'
  const at=1.17-1.34*open
  const band=g.createLinearGradient(768*(at-.165),0,768*(at+.165),0)
  band.addColorStop(0,'transparent');band.addColorStop(1,'white')
  g.fillStyle=band;g.fillRect(0,0,768,432)
  front.drawImage(reveal,x+zoom*r.x,y+zoom*r.y,zoom*r.w,zoom*r.h)
 }
 front.restore()
 c.drawImage(layer,0,0)
 if(a.visitorLayer){
  c.save();c.globalAlpha=1-ease(.31,.59)
  c.drawImage(a.visitorLayer,x,y,W*zoom,H*zoom);c.restore()
 }
}
function drawWalk(walk){
 if(walk.kind==='slide')drawManorSlide(walk)
 else drawManorShot(walk)
 if(bus?.study?.positions.provence)mixManor(bus,state,state[1],bus.manorWet)
}
function drawManorSlide(walk){
 const {canvas,views,left,right,t,legacy}=walk
 const W=canvas.width,H=canvas.height,c=canvas.getContext('2d')
 const {p,span,edges,a,b,d,join,rise,projection}=walkCamera(W,H,t,legacy)
 walk.position=p
 const clock=performance.now()/1000
 function plane(draw,from,to,depth,offset){
  if(to<=from)return
  const [x,y,scale]=projection(from,to,depth,offset)
  c.save()
  c.beginPath();c.rect(from,0,to-from,H);c.clip()
  c.save()
  c.translate(x,y);c.scale(scale,scale)
  c.drawImage(draw.image,0,0,W,H)
  c.restore()
  if(!legacy)for(const layer of walkLayers[draw.id])walkLayer(c,draw,W,H,offset,layer)
  c.save()
  c.translate(x,y);c.scale(scale,scale)
  pointDraws.set(canvas,draw)
  c.save()
  c.scale(W/innerWidth,H/innerHeight)
  pointPrecipitation(c,innerWidth,innerHeight,clock,weatherLevels)
  c.restore()
  const crop=draw.crop
  c.translate(crop.x,crop.y);c.scale(crop.w/1672,crop.h/941)
  manorWater(c,draw.id,clock,draw.night)
  manorBreeze(c,draw.id,clock,draw.opening,draw.night,draw.visit.season)
  if(draw.visit.space===4){
   manorFlames(c,clock,draw.night)
   if(draw.opening<100)roomGlass(c,draw.id,{edge:165+411*draw.opening/100,a:165,b:576,u:165,v:529,railWidth:9,top:347},clock,weatherLevels[1],draw.night)
  }
  c.restore()
  if(!draw.visit.space){
   c.save()
   c.translate(x,y);c.scale(scale*W/innerWidth,scale*H/innerHeight)
   roomGlass(c,draw.id,manorSash(innerWidth,innerHeight,draw.opening),clock,weatherLevels[1],draw.night)
   c.restore()
  }
  if(draw.visit.space<=1){
   const [cx,cy,cs]=legacy?[x,y,scale]:walkProjection(W,H,walkLayers[draw.id][2][0],offset)
   c.translate(cx+crop.x*cs,cy+crop.y*cs)
   c.scale(cs*crop.w/1672,cs*crop.h/941)
   if(!draw.visit.space)manorBook(c,0,draw.visit)
   manorCup(c,clock,draw.visit)
  }
  c.restore()
 }
 plane(views[left],0,join,walkDepths[left],p)
 plane(views[right],join,W,walkDepths[right],p-1)
 // Project the two faces at their own depths, sampling the current
 // exposure of the window, garden or doorway from its original plate.
 function face(i,x0,x1,shade){
  if(x1<=x0||x0>=W||x1<=0)return
  if(legacy)return texture(c,i,x0,x1,shade)
  // At constant depth only the projected width changes. Bake the grain
  // once, avoiding moving seams between separately rounded timber strips.
  walk.faces??=[]
  if(!walk.faces[i]){
   const face=document.createElement('canvas')
   face.width=Math.ceil(span*.3);face.height=H
   texture(face.getContext('2d'),i,0,face.width,shade)
   walk.faces[i]=face
  }
  c.drawImage(walk.faces[i],x0,0,x1-x0+1,H)
 }
 function texture(c,i,x0,x1,shade){
  const z0=edges[i][1],z1=edges[i+1][1]
  const step=16
  const material=walk.surfaces[i]
  const [owner,tx,ty,tw,th]=walkSurfaces[material]
  const surface=views[owner].source
  const sw=surface.naturalWidth,sh=surface.naturalHeight
  for(let j=0;j<step;j++){
   const u=j/step,v=(j+1)/step
   const x=x0+(x1-x0)*u
   const h=H*1.48*((1-u)/z0+u/z1)
   const s=u*z0/(z1*(1-u)+u*z0),end=v*z0/(z1*(1-v)+v*z0)
   c.drawImage(surface,(tx+s*tw)*sw,ty*sh,(end-s)*tw*sw,th*sh,x,(H-h)/2+rise,(x1-x0)/step+1,h)
  }
  if(material==='shutter'||material==='frame'){
   c.fillStyle='#26190566';c.fillRect(x0,0,(x1-x0)*.09,H)
   c.fillStyle='#fff6d830';c.fillRect(x0+(x1-x0)*.09,0,(x1-x0)*.027,H)
  }
  const light=c.createLinearGradient(x0,0,x1,0)
  light.addColorStop(0,'rgba(19,10,4,'+shade+')')
  light.addColorStop(.95,'rgba(19,10,4,'+(shade*.35)+')')
  light.addColorStop(1,'#25150885')
  c.fillStyle=light;c.fillRect(x0,0,x1-x0,H)
 }
 face(0,a,b,.29);face(1,b,d,.58)
}
function stopWalk(){
 const walk=manorWalk
 if(!walk)return
 cancelAnimationFrame(walk.frame)
 manorWalk=null
 if(homeBase.weatherCover===walk.canvas)delete homeBase.weatherCover
 if(walk.opening)pointDraws.delete(walk.opening.layer)
 if(walk.opening?.orchard)pointDraws.delete(walk.opening.orchard)
 pointDraws.delete(walk.canvas)
 walk.canvas.remove()
 walk.arrive()
 if(bus?.study?.positions.provence&&isProvence(state))mixManor(bus,state,state[1],bus.manorWet)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stopWalk()
})
function stepWalk(now){
 const walk=manorWalk
 if(!walk)return
 const dt=Math.min(walk.legacy?Infinity:1000/30,Math.max(0,now-walk.time))
 walk.time=now
 // Ease through zero velocity on a reversal. Integrate the linear ramp
 // between frames so a slow frame cannot skip the turning point.
 const delta=walk.direction-walk.speed
 const ramp=Math.min(dt,Math.abs(delta)*70)
 const speed=walk.speed+Math.sign(delta)*ramp/70
 walk.t+=((walk.speed+speed)*.5*ramp+walk.direction*(dt-ramp))/walk.duration
 walk.speed=speed
 walk.t=Math.min(1,Math.max(0,walk.t))
 if(walk.t<=0&&walk.direction<0||walk.t>=1&&walk.direction>0||reduce||document.hidden||longListen?.active){
  stopWalk();paint();return
 }
 const previous=walk.position
 drawWalk(walk)
 foley.walk(walk.left+previous,walk.left+walk.position,dt)
 walk.frame=requestAnimationFrame(stepWalk)
}
function moveManor(target,style='walk',action='',terrace=null){
 const from=state[8]||0,to=target[8]||0
 const left=Math.min(from,to),right=Math.max(from,to),surfaces=walkRoutes[String(left)+right]
 const travel=!reduce&&pointDraws.get(homeBase)?.crop&&style!=='fade'&&!!surfaces
 const reverse=travel&&manorWalk?.left===left&&manorWalk.right===right
 stopGlide();cancelDrag();clearDusk()
 if(!reverse)clearWeatherCover()
 const legacy=style==='legacy'&&left===1&&right===2
 const separateVisitor=!!terrace||((style==='walk'||style==='previous')&&right===3)
 const before=travel&&!reverse?walkFrame(legacy,separateVisitor):null
 if(before)before.opening=state[3]
 if(!action){
  resetGuest()
  if(!travel)fadeOldView()
 }
 state.splice(0,state.length,...target)
 if(action)manorAction(state,action==='page')
 if(travel){
  if(!reverse){
   const canvas=document.createElement('canvas')
   canvas.width=before.image.width;canvas.height=before.image.height
   canvas.style.pointerEvents='none'
   const t=Number(from===right)
   let arrive
   const settled=new Promise(resolve=>{arrive=resolve})
   const gate=gateImages[target[1]],masonry=gateImages[2]
   const revised=style==='walk'&&(left!==0||right===1)
   const desk=left===0&&(style==='walk'||style==='previous'&&right===1)
   let kind=style==='walk'||style==='previous'?manorShots[''+left+right][0]:'slide'
   if(kind==='trellis'&&!revised)kind='slide'
   if(kind==='gate'&&(!gate?.naturalWidth||!masonry?.naturalWidth))kind='slide'
   manorWalk={canvas,desk,revised,kind,gate,masonry,left,right,surfaces,t,position:t,speed:Math.sign(to-from),legacy,duration:legacy?1650:2300,settled,arrive}
   if(kind==='trellis'&&terrace)manorWalk.terrace=terrace
  }
  manorWalk.direction=Math.sign(to-from)
  if(manorWalk.legacy)manorWalk.speed=manorWalk.direction
  manorWalk.time=performance.now()
 }
 render()
 if(!travel||reverse)return
 const walk=manorWalk
 walk.views={[from]:before,[to]:walkFrame(legacy,separateVisitor)}
 if(!before.source?.naturalWidth||!walk.views[to].source?.naturalWidth){stopWalk();return}
 fx.after(walk.canvas)
 homeBase.weatherCover=walk.canvas
 drawWalk(walk)
 walk.time=performance.now()
 walk.frame=requestAnimationFrame(stepWalk)
}

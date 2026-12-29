// A study is an independent mix. Its caller owns start, crossfade and disposal.
const tracks={
 porchCrickets:"../assets/audio/field/porchCrickets.mp3",
 cicadas:"../assets/audio/field/cicadas.mp3",
 crunch:"../assets/audio/field/crunch.mp3",
 cup:"../assets/audio/field/cup.mp3",
 drops:"../assets/audio/field/drops.mp3",
 embers:"../assets/audio/field/embers.mp3",
 fire:"../assets/audio/field/fire.mp3",
 garden:"../assets/audio/field/garden.mp3",
 gravel:"../assets/audio/field/gravel.mp3",
 interior:"../assets/audio/field/interior.mp3",
 jetty:"../assets/audio/field/jetty.mp3",
 leaves:"../assets/audio/field/leaves.mp3",
 linen:"../assets/audio/field/linen.mp3",
 oar:"../assets/audio/field/oar.mp3",
 paddy:"../assets/audio/field/paddy.mp3",
 river:"../assets/audio/field/river.mp3",
 street:"../assets/audio/street.mp3", rail:"../assets/audio/rail.mp3", rain:"../assets/audio/rain.mp3",
 crossing:"../assets/audio/studies/crossing.mp3",
 signal:"../assets/audio/studies/signal.mp3", terrace:"../assets/audio/studies/terrace.mp3",
 cycle:"../assets/audio/studies/cycle.mp3", bamboo:"../assets/audio/studies/bamboo.mp3",
 crickets:"../assets/audio/studies/crickets.mp3", pond:"../assets/audio/studies/pond.mp3",
 eaves:"../assets/audio/studies/eaves.mp3"
}
const scenes=[
 {name:'名古屋',hint:'街角的道口铃响起，电车从左向右经过。',beds:['street','crossing'],events:['signal','rail']},
 {name:'巴黎',hint:'露台上杯碟轻碰，骑车的人穿过街巷。',beds:['street','terrace'],events:['cycle']},
 {name:'安吉',hint:'白昼听竹叶和鸟鸣，入夜听虫声和池边的蛙。',beds:['bamboo','crickets','pond'],events:[]}
]
// @recipient
function landscapeTracks(cabin,season){
 if(cabin)return {fjordWind:'ridge',fjordRustle:'snowfall',roofRain:'eaves',hearthNear:'fire',hearthFar:'embers'}
 const common={porchWind:'canopy',porchRustle:'leaves',gardenRain:'eaves',drops:'drops',snowfall:'snowfall'}
 if(season==='summer')return {...common,cicadas:'cicadas',insectNear:'paddy',chirp:'porchCrickets',insectFar:'river'}
 if(season==='spring')return {...common,garden:'garden'}
 return common
}
// Linear time on the horizontal axis makes the CSS curve match smoothstep.
const conditionMs=3200
// A weather or movement update can supersede a scheduled daylight ramp.
const lightRamps=new WeakMap()
function lightGain(param,value,now,lag,changed){
 const reduceMotion=typeof reduce!=='undefined'?reduce:matchMedia('(prefers-reduced-motion: reduce)').matches
 const last=lightRamps.get(param)
 if(changed&&!reduceMotion){
  conditionGain(param,value,now)
  lightRamps.set(param,{value,end:now+conditionMs/1000})
  return
 }
 if(last){
  if(last.end>now&&last.value===value&&!reduceMotion)return
  const held=param.value
  param.cancelScheduledValues(now)
  param.setValueAtTime(held,now)
  lightRamps.delete(param)
 }
 param.setTargetAtTime(value,now,lag)
}
function conditionGain(param,target,now,seconds=conditionMs/1000){
 const start=param.value
 param.cancelScheduledValues(now)
 param.setValueAtTime(start,now)
 for(let i=1;i<=32;i++){
  const u=i/32
  param.linearRampToValueAtTime(start+(target-start)*u*u*(3-2*u),now+seconds*u)
 }
}
function studyTracks({beds,events,openAir},includeSnow){
 return [...new Set([...beds,...events,'rain',...(openAir?[]:['eaves']),...(includeSnow?['snowfall']:[])])]
}
function library(ctx,shared){
 const decoded=new Map(),sizes=new WeakMap()
 // Bound retained PCM as long takes vary widely in size. Pending loads
 // stay shared. Sources already playing keep their own buffer references.
 function trimCache(){
  let bytes=0
  for(const job of decoded.values())bytes+=sizes.get(job)||0
  for(const [key,job] of decoded){
   if(bytes<=128*1024*1024&&decoded.size<=14)break
   if(key==='street'||!sizes.has(job))continue
   decoded.delete(key)
   bytes-=sizes.get(job)
  }
 }
 async function load(key){
  let b
  if(shared&&(key==='street'||key==='rail'))b=await shared(tracks[key])
  else{
   const response=await fetch(tracks[key])
   if(!response.ok)throw Error(key)
   b=await ctx.decodeAudioData(await response.arrayBuffer())
  }
  // Equal-power blend after decoding, beyond any encoder padding.
  if(!['rail','signal','cycle'].includes(key)&&!(shared&&eventMix[key]&&key!=='farmyard')){
   const n=ctx.sampleRate*2
   for(let c=0;c<b.numberOfChannels;c++){
    const a=b.getChannelData(c),j=a.length-n
    for(let i=0;i<n;i++){
     const phase=Math.PI*.5*i/(n-1)
     a[j+i]=a[j+i]*Math.cos(phase)+a[i]*Math.sin(phase)
    }
   }
  }
  return b
 }
 function track(key){
  let job=decoded.get(key)
  if(job)decoded.delete(key)
  else job=load(key).then(buffer=>{
   sizes.set(job,buffer.length*buffer.numberOfChannels*4)
   trimCache()
   return buffer
  }).catch(e=>{
   if(decoded.get(key)===job)decoded.delete(key)
   throw e
  })
  decoded.set(key,job)
  // Evict cold entries without detaching active sources. Street is folded
  // in place on the shared buffer, and must never be folded twice.
  const owner=typeof bus==='undefined'?null:bus
  if(owner&&(key==='bamboo'&&['banna','bali'].includes(owner.key)||key==='meadow'&&owner.key==='tuscany')){
   // The room owns one processed bed, shared by its position and weather sends.
   owner.shelteredBed??=job.then(b=>bus===owner?shelterGusts(ctx,b):b).catch(error=>{
    delete owner.shelteredBed
    throw error
   })
   return owner.shelteredBed
  }
  return job
 }
 async function buffers(id,old){
  const keys=old?[id===2?'legacy':'street']:studyTracks(typeof id==='object'?id:scenes[id],shared)
  if(id?.manor)keys.push('fire')
  return Object.fromEntries(await Promise.all(keys.map(async key=>[key,await track(key)])))
 }
 return Object.assign(buffers,{track})
}
// A fixed gust every lap is more conspicuous than the leaf texture.
// Follow local energy on the loop, including the wrap from end to 2s.
// Keep the shared recording untouched for other sites and invitations.
const shelteredWind=new WeakSet()
function shelterGusts(ctx,buffer){
 const rate=buffer.sampleRate,start=rate*2,n=buffer.length-start
 if(n<rate*4)return buffer
 const count=Math.round(4*n/rate),step=n/count
 const power=new Float64Array(count),gain=new Float64Array(count)
 const out=ctx.createBuffer(buffer.numberOfChannels,buffer.length,rate)
 // Follow the low and mid band heard through the window, not the
 // individual high chirps. One envelope preserves the stereo image.
 const alpha=1-Math.exp(-2*Math.PI*1600/rate)
 for(let c=0;c<buffer.numberOfChannels;c++){
  const src=buffer.getChannelData(c)
  let low=src[start]
  for(let j=0;j<count;j++){
   const end=start+Math.round((j+1)*step)
   let sum=0
   for(let i=start+Math.round(j*step);i<end;i++){
    low+=alpha*(src[i]-low)
    sum+=low*low
   }
   power[j]+=sum/(step*buffer.numberOfChannels)
  }
 }
 // Aim for the quiet part of the recording. Never lift the noise floor.
 const target=power.slice().sort()[Math.floor(count*.16)]
 for(let j=0;j<count;j++){
  const avg=(power[(j+count-1)%count]+2*power[j]+power[(j+1)%count])/4
  gain[j]=Math.max(.1,Math.min(1,Math.sqrt(target/Math.max(avg,1e-10))))
 }
 for(let c=0;c<buffer.numberOfChannels;c++){
  const src=buffer.getChannelData(c),dst=out.getChannelData(c)
  dst.set(src.subarray(0,start))
  for(let j=0;j<count;j++){
   const left=Math.round((j+.5)*step),right=Math.round((j+1.5)*step)
   const a=gain[j],delta=(gain[(j+1)%count]-a)/(right-left)
   for(let i=left;i<right;i++){
    const k=start+(i<n?i:i-n)
    dst[k]=src[k]*(a+delta*(i-left))
   }
  }
 }
 shelteredWind.add(out)
 return out
}
// A few KB of low-rate control data per voice. Smooth independent changes
// continue on the audio clock. The parent source owns the control's lifetime.
function soundCurve(source,pace=4){
 const ctx=source.context,curve=ctx.createBufferSource(),hz=16
 const seconds=173+Math.floor(79*Math.random())
 curve.buffer=ctx.createBuffer(1,hz*seconds,ctx.sampleRate)
 const a=curve.buffer.getChannelData(0)
 let last=0
 for(let i=0;i<a.length;){
  const n=Math.min(a.length-i,Math.ceil(hz*pace*(.35+Math.random()*1.45)))
  const next=i+n===a.length?0:Math.random()*2-1
  for(let j=0;j<n;j++){
   const u=j/n
   a[i+j]=last+(next-last)*u*u*(3-2*u)
  }
  last=next;i+=n
 }
 curve.loop=true
 curve.playbackRate.value=hz/ctx.sampleRate
 curve.start(0,curve.buffer.duration*Math.random())
 source.addEventListener('ended',()=>curve.stop(),{once:true})
 return curve
}
function soundDepth(control,param,depth){
 const scale=control.context.createGain()
 scale.gain.value=depth
 control.connect(scale).connect(param)
}
// Place this *inside* the spatial and weather fades. An inactive layer
// must stay silent even when a gust or wave is at its loudest.
function livingLayer(key,source,to,breeze){
 if(key==='gravel'||key==='crunch')return to
 const ctx=source.context,level=ctx.createGain()
 const wind=['ridge','wind','rustle','dunes','canopy','meadow','bamboo','air'].includes(key)
 const water=['lapping','swell','brook','eaves','rain','snowfall','frost'].includes(key)
 const detail=['cup','oar','linen','signal','fire','crickets','pond','insects','farmyard'].includes(key)
 const streetDetail=['crossing','terrace','market'].includes(key)
 const motion=soundCurve(source,streetDetail?2.5:wind?3.8:water?2.7:detail?2:5)
 if(wind&&breeze){
  // Wind and foliage move together, retaining independent local detail.
  breeze.control??=soundCurve(source,5)
  soundDepth(breeze.control,level.gain,.13)
 }
 level.gain.value=.96
 soundDepth(motion,level.gain,streetDetail?.21:wind?.18:water?.12:detail?.09:.08)
 const speed=wind||water?.015:.006
 soundDepth(soundCurve(source,5),source.playbackRate,source.playbackRate.value*speed)
 if(shelteredWind.has(source.buffer)){
  // Stretch the independent audio-clock curve without changing pitch
  // or consuming extra random draws before the next layer starts.
  motion.playbackRate.value*=.42
  const lift=ctx.createGain()
  soundDepth(motion,lift.gain,.36)
  level.connect(lift).connect(to)
 }else level.connect(to)
 return level
}
function soundStudy(ctx,destination,buffers,id,old){
 const plan=typeof id==='object'?id:null
 let variation=(plan?.seed||1)^Math.floor(Math.random()*0xffffffff)
 function vary(){
  variation=(Math.imul(variation,1664525)+1013904223)>>>0
  return variation/4294967296
 }
 const master=ctx.createGain(),voices=new Set(),layers={}
 const start=ctx.currentTime+.04
 master.gain.value=0
 master.gain.setTargetAtTime(1,start,.16)
 master.connect(destination)
 function voice(key,to,rate,pan,hz){
  const s=ctx.createBufferSource(),g=ctx.createGain()
  const p=ctx.createStereoPanner(),f=ctx.createBiquadFilter()
  s.buffer=buffers[key];s.playbackRate.value=rate
  p.pan.value=pan;f.frequency.value=hz;f.Q.value=-3
  s.connect(f).connect(p).connect(g).connect(to)
  voices.add(s)
  s.onended=()=>voices.delete(s)
  return {s,g:g.gain,pan:p.pan,frequency:f.frequency}
 }
 const positions={},breeze={}
 function bed(key,rate=1,pan=0,hz=15000,offset){
  const distance=ctx.createGain()
  const control=voice(key,distance,rate,pan,hz),{s,g}=control
  const target=old?master:plan?.weatherLayer?.(key,s,master)??livingLayer(key,s,master,breeze)
  distance.connect(target)
  if(plan?.manor){
   positions[key]=control
   // Slow drift changes the spacing of recurring foreground details.
   // Leave pitched bells and cups at the original subtle variation.
   if(!['cup','signal'].includes(key)){
    const drift=soundCurve(s,19)
    soundDepth(drift,s.playbackRate,rate*(key==='eaves'||key==='swell'?.035:.022))
    soundDepth(drift,distance.gain,.22)
   }
  }
  g.value=0;layers[key]=g;s.loop=true;s.loopStart=2
  s.start(start,old?2:offset??2+Math.random()*(s.buffer.duration-2))
 }
 const detail=ctx.createGain()
 detail.connect(master)
 if(old)bed(id===2?'legacy':'street')
 else{
  if(plan){
   for(const key of plan.beds){
    const offset=key==='cup'?2:2+vary()*(buffers[key].duration-2)
    bed(key,.93+.14*vary(),.64*vary()-.32,8000+vary()*3000,offset)
   }
  }else if(id===0){
   bed('street',.93,-.18,4400)
   bed('crossing',1,.16,6500)
  }else if(id===1){
   bed('street',1.06,.24,3200)
   bed('terrace',1,-.14,8200)
  }else{
   bed('bamboo',.97,-.1,8200)
   bed('crickets',.9,.28,7900)
   bed('pond',1,-.16,7600)
  }
  if(buffers.snowfall&&!layers.snowfall)bed('snowfall',.87,.18,4900)
  if(buffers.rain)bed('rain',1,.08,4200)
  if(!plan?.openAir)bed('eaves',id===2 ? .94:1.04,-.24,8500)
 }
 const eventGains={}
 if(plan)for(const key of plan.events){
  const channel=ctx.createGain()
  channel.gain.value=0
  channel.connect(detail)
  eventGains[key]=channel
 }
 let dark=false,mixed=false
 function mix(night,rain,time=ctx.currentTime,snow=0,eventsEnabled=true){
  const changed=mixed&&dark!==!!night
  mixed=true
  dark=!!night
  const daylightIndex=Number(dark)
  if(plan){
   for(const [key,level] of Object.entries(plan.levels)){
    const animal=['crickets','pond','bamboo'].includes(key)
    const target=level[daylightIndex]*(animal?(1-snow)*(1-.84*rain):1-.32*rain-.45*snow)
    lightGain(layers[key],target,time,.53,changed)
   }
   for(const [key,channel] of Object.entries(eventGains))
    lightGain(channel.gain,eventsEnabled?eventMix[key][daylightIndex]*(plan.distance?.[key]??1)*(1-.24*rain-.4*snow):0,time,.33,changed)
  }
  const levels=old?{street:.84,legacy:.68}:{
   street:(id===0 ? .44:.51)*(night ? .76:1),
   crossing:night ? .57:.72,terrace:night ? .28:.53,
   bamboo:night?0:.74,crickets:night?.78:.08,pond:night ? .69:0
  }
  if(!plan)for(const [key,level] of Object.entries(levels))
   if(layers[key])lightGain(layers[key],level*(id===2?(1-snow)*(1-.84*rain):1-.26*rain-.38*snow),time,.53,changed)
  const snowBase=plan?.levels.snowfall?.[daylightIndex]||0
  layers.snowfall?.setTargetAtTime(snowBase*(1-.32*rain)+(.56-snowBase)*snow,time,.38)
  lightGain(detail.gain,(!plan&&night ? .75:1)*(1-.18*rain-.45*snow),time,.44,changed)
  layers.rain?.setTargetAtTime(.49*rain,time,.52)
  const eaves=plan?.eaves??(id===2 ? .62:plan&&plan.kind!=='city' ? .27:.39)
  layers.eaves?.setTargetAtTime(eaves*Math.sqrt(rain),time,.46)
 }
 function passing(key,at,duration,level,rate,left,right,hz,offset=0){
  const {s,g,pan}=voice(key,eventGains[key]||detail,rate,left,hz)
  g.value=0
  g.setValueAtTime(0,at)
  g.linearRampToValueAtTime(level,at+duration*.17)
  g.setValueAtTime(level,at+duration*.63)
  g.linearRampToValueAtTime(0,at+duration)
  pan.setValueAtTime(left,at)
  pan.linearRampToValueAtTime(right,at+duration)
  s.start(at,offset);s.stop(at+duration)
 }
 // Only continuous recordings can be sampled mid-take. Keep complete
 // passes for trams, bicycles and buses, including approach and departure.
 const windows={gulls:9,steps:12,farmyard:10,frost:15,launch:16,nightowl:16}
 const previous={}
 let next=start,index=0,crossingAt=-Infinity
 function schedule(){
  if(closed||old||id===2)return
  const keys=plan?.events.filter(key=>eventMix[key][Number(dark)]>0&&plan.distance?.[key]!==0)
  if(keys&&!keys.length)return
  if(next>ctx.currentTime+1)return next-ctx.currentTime
  const t=Math.max(next,ctx.currentTime+.04)
  if(plan){
   const key=keys[Math.floor(vary()*keys.length)]
   const rate=.94+.1*vary(),side=vary()<.5?1:-1
   const length=buffers[key].duration
   const span=Math.min(windows[key]||length,length)
   const count=Math.floor(length/span)
   let offset=0
   if(count>1){
    const last=previous[key]
    const pick=last==null?Math.floor(vary()*count):(last+1+Math.floor(vary()*(count-1)))%count
    previous[key]=pick
    offset=(length-span)*pick/(count-1)
   }
   const duration=span/rate
   passing(key,t+(index===0?1.2:0),duration,.78+.29*vary(),rate,-.51*side,.48*side,eventMix[key][2],offset)
   next=t+duration+(dark?28:14)+vary()**1.4*(dark?57:37)
   index++
   return next-ctx.currentTime
  }
  if(id===0){
   crossingAt=t+1
   passing('signal',crossingAt,8,.29+.05*vary(),.74,-.32,-.32,2900)
   passing('rail',t+3,18,.30+.06*vary(),.98+.04*vary(),-.7,.7,5400)
  }else passing('cycle',t+8,9,.44+.12*vary(),.9+.05*vary(),.56+.18*vary(),-.62,6400)
  next=t+(dark?64:46)+Math.random()*37
  return next-ctx.currentTime
 }
 let closed=false
 // The first mix supplies the actual day/night state for geographic plans.
 if(!plan)schedule()
 function stop(immediate=false){
  if(closed)return
  closed=true
  master.gain.setTargetAtTime(0,ctx.currentTime,.11)
  for(const s of voices)s.stop(ctx.currentTime+(immediate?0:.65))
 }
 return {mix,schedule,stop,positions,get crossingAge(){return ctx.currentTime-crossingAt},get sourceCount(){return voices.size}}
}
// @end-recipient

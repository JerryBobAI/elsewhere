// Main player only. The timer belongs to this visit, never to a saved scene or invitation.
longListen=(()=>{
 const tools=document.createElement('div')
 tools.id='listenTools'
 tools.innerHTML=`
  <div id="listenActions">
   <button id="sleepButton" aria-expanded="false" aria-controls="sleepChoices">
    <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M10 2h4m-2 3V2m6 5 2-2m-8 4v4l3 2"/></svg>
    <span id="sleepLabel">定时关闭</span>
   </button>
   <button id="listenMode">
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 13v-2a9 9 0 0 1 18 0v2M3 13h4v7H5a2 2 0 0 1-2-2zm18 0h-4v7h2a2 2 0 0 0 2-2z"/></svg>
    <span>纯音频</span>
   </button>
  </div>
  <div id="sleepChoices" hidden>
   <div role="group" aria-label="定时关闭，单位为分钟">
    ${[15,30,60,120].map(m=>'<button data-minutes="'+m+'" aria-label="'+m+' 分钟" aria-pressed="false">'+m+'</button>').join('')}
   </div>
   <small>分钟 · 暂停时继续计时</small>
   <button id="sleepCancel" hidden>取消定时</button>
  </div>`
 soundBar.append(tools)
 const intro=document.createElement('div')
 intro.id='listenIntro'
 intro.innerHTML=`<svg aria-hidden="true" viewBox="0 0 88 34"><path d="M5 19h78M16 24h56M30 29h28M25 19a19 19 0 0 1 38 0"/></svg>
  <h2></h2><p></p>`
 soundBar.prepend(intro)
 const timer=$('sleepButton'),label=$('sleepLabel'),choices=$('sleepChoices')
 const mode=$('listenMode'),cancel=$('sleepCancel')
 let active=false,deadline=0,alarm,displayTick,gate,previousType
 const clock=seconds=>[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
  .slice(seconds<3600?1:0).map(n=>String(n).padStart(2,'0')).join(':')
 function expand(on){
  choices.hidden=!on
  timer.setAttribute('aria-expanded',String(on))
 }
 function display(){
  clearTimeout(displayTick)
  if(!deadline){label.textContent='定时关闭';return}
  const left=deadline-Date.now()
  if(left<=0)return expire()
  label.textContent=clock(Math.ceil(left/1000))
  if(!soundBar.hidden&&!document.hidden)displayTick=setTimeout(display,(left-1)%1000+1)
 }
 // Wall time handles suspension. The audio clock also fades to silence if JS timers are throttled.
 function schedule(){
  clearTimeout(alarm)
  const left=deadline-Date.now()
  if(deadline&&left<=0)return expire()
  if(deadline)alarm=setTimeout(expire,left)
  if(deadline&&master&&!gate){
   gate=audio.createGain()
   master.disconnect(audio.destination)
   master.connect(gate).connect(audio.destination)
   audio.addEventListener('statechange',()=>{
    if(audio.state==='running'&&deadline)schedule()
   })
  }
  if(gate){
   const now=audio.currentTime,g=gate.gain
   g.cancelScheduledValues(now)
   g.setValueAtTime(g.value,now)
   if(deadline){
    const end=now+left/1000
    g.linearRampToValueAtTime(Math.min(1,left/5000),Math.min(now+.06,end))
    if(left>5060)g.setValueAtTime(1,end-5)
    g.linearRampToValueAtTime(0,end)
   }else g.linearRampToValueAtTime(1,now+.08)
  }
  display()
 }
 function setTimer(value){
  deadline=value?Date.now()+value*60000:0
  for(const b of choices.querySelectorAll('[data-minutes]'))b.setAttribute('aria-pressed',String(+b.dataset.minutes===value))
  cancel.hidden=!value
  soundToggle.classList.toggle('timed',!!value)
  timer.setAttribute('aria-label',value?'定时关闭，已设 '+value+' 分钟，点按调整':'定时关闭')
  expand(false)
  schedule()
 }
 function expire(){
  if(!deadline)return
  if(Date.now()<deadline)return schedule()
  muted=true
  // Disconnect before resetting the fade, including when waking well after the deadline.
  bus?.disconnect()
  stopSound()
  const returnFocus=choices.contains(document.activeElement)
  setTimer(0)
  if(returnFocus)restoreButtonFocus(timer)
  play.textContent='播放'
  play.classList.add('paused')
  updateSpeaker()
  if(active)queueMicrotask(()=>{if(active&&muted)intro.querySelector('p').textContent='定时结束 · 已暂停'})
  else notify('定时结束，声音已暂停')
 }
 // Only take over system playback controls while the user has chosen audio-only.
 function reflectMedia(){
  if(!navigator.mediaSession)return
  try{navigator.mediaSession.playbackState=active?(muted?'paused':'playing'):'none'}catch{}
 }
 function mediaControls(on){
  try{
   const session=navigator.audioSession
   if(session){
    if(on){previousType=session.type;session.type='playback'}
    else if(session.type==='playback')session.type=previousType
   }
  }catch{}
  if(!navigator.mediaSession)return
  for(const action of ['play','pause']){
   try{
    navigator.mediaSession.setActionHandler(action,on?()=>{
     if(active&&muted===(action==='play'))play.click()
    }:null)
   }catch{}
  }
  reflectMedia()
 }
 function describe(){
  if(!active)return
  reflectMedia()
  intro.querySelector('h2').textContent=place.textContent
  intro.querySelector('p').textContent=[light.textContent,sky.textContent,muted?'已暂停':+vol.value?'纯音频':'静音'].join(' · ')
 }
 function restore(){
  if(!active)return
  active=false
  mediaControls(false)
  document.body.classList.remove('audioOnly')
  mode.lastElementChild.textContent='纯音频'
  expand(false)
  showControl(null)
  paint();resumeScene()
  restoreButtonFocus(soundToggle)
 }
 mode.onclick=()=>{
  if(active)return restore()
  dismissHint();cancelDrag();stopGlide()
  // A hidden view must resume at the exposure already heard in the mix.
  if(weatherFade)finishWeather()
  clearDusk()
  clearWeatherCover()
  foley.clear()
  active=true
  mediaControls(true)
  cancelAnimationFrame(sceneFrame);sceneFrame=0
  expand(false)
  mode.lastElementChild.textContent='恢复画面'
  document.body.classList.add('audioOnly')
  describe()
  restoreButtonFocus(mode)
 }
 timer.onclick=e=>{
  expand(choices.hidden)
  const selected=choices.querySelector('[aria-pressed=true]')||choices.querySelector('button')
  restoreButtonFocus(!choices.hidden&&!e.detail?selected:timer)
 }
 choices.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  setTimer(+b.dataset.minutes||0)
  restoreButtonFocus(timer)
 }
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!soundBar.hidden&&!choices.hidden){
   e.stopPropagation();e.preventDefault()
   expand(false);restoreButtonFocus(timer)
  }
 },true)
 new MutationObserver(()=>{
  if(soundBar.hidden)expand(false)
  display()
 }).observe(soundBar,{attributes:true,attributeFilter:['hidden']})
 const observer=new MutationObserver(describe)
 for(const el of [play,sky,place,light])observer.observe(el,{childList:true})
 vol.addEventListener('input',describe)
 function wake(){
  if(deadline)schedule()
  if(active&&!document.hidden&&!muted&&+vol.value&&audio?.state==='suspended')audio.resume().catch(()=>{})
 }
 document.addEventListener('visibilitychange',wake,true)
 window.addEventListener('pageshow',wake)
 return {connect(){if(deadline)schedule()},get active(){return active},restore,reset(){
  if(deadline)setTimer(0)
  restore()
  expand(false)
 }}
})()

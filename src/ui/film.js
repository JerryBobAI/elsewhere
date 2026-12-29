// Read scenery before private actors and interface layers. The residence
// renderer already composites all its stops on homeBase, independently of fx.
function filmFrame(ctx,W,H){
 const w=innerWidth,h=innerHeight
 ctx.save()
 ctx.setTransform(W/w,0,0,H/h,0,0)
 if(player.residence||state[0]>=3){
  if(homeBase.width<2||homeBase.height<2)throw Error('plate')
  ctx.drawImage(homeBase,0,0,w,h)
 }else{
  const im=plate(state)
  if(!im.naturalWidth)throw Error('plate')
  if(state[0]===0){
   const {x,y,scale,scaleY}=windowGeometry(w,h,im,true)
   ctx.drawImage(im,x,y,520*scale,293*scaleY)
  }else{
   const box=landscapeBox(w,h,im)
   ctx.drawImage(im,box.x,box.y,box.w,box.h)
  }
 }
 if(!player.residence)sceneLayers(ctx,w,h,reduce?0:performance.now()/1000,true)
 ctx.restore()
 // Never use a point name, coordinates, a signature or user-supplied caption.
 const size=Math.min(W,H)/720
 ctx.save()
 ctx.scale(size,size)
 const right=W/size,bottom=H/size
 const city=!player.residence&&state[0]===0
 const glow=ctx.createLinearGradient(0,bottom-(city?260:125),0,bottom)
 glow.addColorStop(0,'transparent');glow.addColorStop(1,city?'#020919c9':'#02091980')
 ctx.fillStyle=glow;ctx.fillRect(0,bottom-260,right,260)
 ctx.fillStyle='white'
 if(city){
  ctx.font='38px serif';ctx.fillText('想和你在东京待一会儿。',46,bottom-108)
  ctx.font='20px system-ui';ctx.fillText(sceneCaption(),46,bottom-54,right-290)
 }
 ctx.font='italic 34px Georgia';ctx.textAlign='right'
 ctx.fillText('Elsewhere',right-44,bottom-48)
 ctx.restore()
}

function filmOption(){
 const travel=typeof envelope==='undefined'?'<button id="journey"><strong>制作 45 秒旅行短片</strong><span>精选镜头随机组合 · 回到峡湾木屋 · 有声 MP4</span></button>':''
 return travel+'<button id="film"><strong>录下此刻 · 8 秒</strong><span>当前场景与环境声 · 保持前台</span></button>'
}
function setupFilm(){
 if(typeof envelope==='undefined')setupJourney($('journey'))
 let recordingDraft=''
 draftChecks.push(()=>recordingDraft)
 const button=$('film'),title=button.querySelector('strong'),note=button.querySelector('span')
 const types=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm']
 const type=types.find(m=>window.MediaRecorder?.isTypeSupported?.(m))
 const label=title.textContent
 note.setAttribute('role','status')
 if(!type||!HTMLCanvasElement.prototype.captureStream||!window.AudioContext?.prototype.createMediaStreamDestination){
  button.disabled=true;note.textContent='此浏览器不支持有声录制';return
 }
 const hint=(type.includes('mp4')?'MP4':'WebM')+' · '+note.textContent
 note.textContent=hint
 button.onclick=start
 function start(){
  if(muted||!+vol.value||!bus||!master||audio?.state!=='running'){
   note.textContent=muted?'请先关闭分享并恢复播放':!+vol.value?'请先关闭分享并调高音量':'请等声音开始播放后重试'
   return
  }
  if(view.querySelector('.dusk')||homeBase.weatherCover||light.getAttribute('aria-busy')==='true'){
   note.textContent='请等场景切换完成后重试';return
  }
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false})
  canvas.filmLayer=true
  const ratio=innerWidth/innerHeight,scale=Math.min(1280/Math.max(innerWidth,innerHeight),Math.sqrt(1280*720/(innerWidth*innerHeight)))
  const W=canvas.width=2*Math.max(1,Math.round(innerWidth*scale/2))
  const H=canvas.height=2*Math.max(1,Math.round(innerHeight*scale/2))
  const chunks=[],scene=state,source=master
  let dest,stream,rec,frame,timeout,closed=false,finished=false,heard=false,meter,samples
  function release(){
   closed=true
   recordingDraft=''
   recordingScene=false
   if($('journey'))$('journey').disabled=false
   clearTimeout(frame);clearTimeout(timeout)
   box.removeEventListener('close',cancel)
   document.removeEventListener('visibilitychange',visibility)
   window.removeEventListener('pagehide',cancel)
   if(rec&&rec.state!=='inactive')try{rec.stop()}catch{}
   for(const target of [dest,meter])if(target)try{source.disconnect(target)}catch{}
   for(const track of new Set([...(stream?.getTracks()||[]),...(dest?.stream.getTracks()||[])]))track.stop()
   canvas.width=canvas.height=1
  }
  function cancel(message){
   if(closed)return
   release()
   if(!box.open||!button.isConnected)return
   button.onclick=start;title.textContent=label
   note.textContent=typeof message==='string'?message:hint
  }
  function visibility(){if(document.hidden)cancel('已停止录制，请保持前台后重试')}
  const fail=()=>cancel('录制失败，请重试或更换浏览器')
  try{
   filmFrame(ctx,W,H)
   stream=canvas.captureStream()
   dest=audio.createMediaStreamDestination()
   meter=audio.createAnalyser();samples=new Float32Array(meter.fftSize)
   source.connect(dest);source.connect(meter)
   stream.addTrack(dest.stream.getAudioTracks()[0])
   rec=new MediaRecorder(stream,{mimeType:type})
   rec.onerror=fail
   rec.ondataavailable=e=>{if(!closed&&e.data.size)chunks.push(e.data)}
   rec.onstop=()=>{
    if(closed)return
    if(!finished||!chunks.length||!box.open||!button.isConnected)return fail()
    if(!heard)return cancel('没有录到声音，请确认播放正常后重试')
    release()
    const link=document.createElement('a'),mime=rec.mimeType||chunks[0].type||type
    link.href=URL.createObjectURL(new Blob(chunks,{type:mime}))
    const ext=mime.includes('mp4')?'mp4':'webm'
    link.download='Elsewhere-'+(scene[0]===0?'Tokyo':'Moment')+'.'+ext
    link.textContent='保存有声短片 · '+ext.toUpperCase()
    recordingDraft='录制的短片还没保存，退出后将无法下载。'
    link.onclick=()=>{recordingDraft=''}
    button.replaceWith(link);link.focus()
    box.addEventListener('close',()=>URL.revokeObjectURL(link.href),{once:true})
   }
   box.addEventListener('close',cancel,{once:true})
   window.addEventListener('pagehide',cancel)
   document.addEventListener('visibilitychange',visibility)
   button.onclick=()=>cancel('已取消，可以重新制作')
   title.textContent='取消录制'
   rec.start()
   recordingDraft='正在录制，退出会中断录制并丢失这段视频。'
   if($('journey'))$('journey').disabled=true
   // The scene behind the modal can rest. Only residences need their
   // independent compositor running while the film clock owns the effects.
   recordingScene=!player.residence
   const begin=performance.now()
   let next=0,remaining=0
   timeout=setTimeout(fail,12000)
   function draw(){
    if(closed)return
    if(document.hidden||!box.open||!button.isConnected||state!==scene||!bus||muted||!+vol.value||audio.state!=='running')return cancel('录制中断，请重试')
    if(Math.abs(innerWidth/innerHeight/ratio-1)>.04)return cancel('画幅已变化，请重新制作')
    const elapsed=performance.now()-begin
    if(elapsed>=8000){
     finished=true
     try{rec.stop()}catch{fail()}
     return
    }
    if(elapsed>=next){
     next=(Math.floor(elapsed*24/1000)+1)*1000/24
     try{
      if(recordingScene){advanceWeather();localSession?.sampleSky?.()}
      filmFrame(ctx,W,H)
      if(!heard){
       meter.getFloatTimeDomainData(samples)
       heard=samples.some(v=>Math.abs(v)>.00001)
      }
     }catch{return fail()}
     const left=Math.ceil((8000-elapsed)/1000)
     if(left!==remaining){remaining=left;note.textContent='制作中 · 还需 '+left+' 秒'}
    }
    frame=setTimeout(draw,Math.max(1,begin+next-performance.now()))
   }
   draw()
  }catch{fail()}
 }
}

// Stroke underneath the fill. No blur or dark layer outside the lettering.
function postcardText(ctx,...args){
 ctx.strokeText(...args)
 ctx.fillText(...args)
}

// A single frozen, character-free scene feeds both the preview and the JPG.
function setupPostcard(preview){
 const frozen=[...state]
 const [scene,night,weather,,,,kind]=frozen
 const art=scene===4?soundscapeCards[kind]:null
 const note=$('cardNote'),caption=box.querySelector('figcaption span:last-child')
 if(art)note.value=art[1]
 const date=new Date(),pad=n=>String(n).padStart(2,'0')
 const stamp=[date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join(' . ')
 const title=place.textContent,locationText=credit.textContent
 const conditions=light.textContent+'  ·  '+sky.textContent
 const defaultLine=art?art[1]:[
  ['一起看看东京的天际线。','想和你听一场东京的雨。','东京下雪了，想给你看看。'][weather],
  '给你留了一个炉边的位置。',
  night?'想和你在屋檐下听一夜虫鸣。':'想和你在树荫下坐一会儿。'
 ][scene]
 const accent=art?art[2]:[['#ffe1b4','#ffdcaa'],['#d4eeff','#ffe2bf'],['#fff0b9','#ffdc91']][scene][night]
 // Shared left margin for every scene and both editions.
 const edge=60
 // Leave the moon and its halo above the writing, on the same left axis.
 const noteOffset=night&&['lake','grass','desert'].includes(kind)?104:0
 const base=document.createElement('canvas'),card=document.createElement('canvas')
 base.width=card.width=1200;base.height=card.height=800
 const g=card.getContext('2d'),save=$('card'),name=$('senderName'),ink=$('ink')
 const outline=night?'rgba(5,12,22,.38)':'rgba(5,12,22,.48)'
 const editor=$('signature'),share=$('signedCard'),keep=$('plainCard')
 // Sample once per exposure. Never darken the photograph or read pixels on keystrokes.
 const lightPaper={}
 function samplePaper(){
  const sample=document.createElement('canvas')
  sample.width=12;sample.height=5
  const ctx=sample.getContext('2d',{willReadFrequently:true})
  for(const [key,x,y,w,h] of [['note',60,42+noteOffset,290,130],['title',60,602,270,138],['logo',948,703,192,40]]){
   ctx.drawImage(base,x,y,w,h,0,0,12,5)
   const pixels=ctx.getImageData(0,0,12,5).data
   let luminance=0
   for(let i=0;i<pixels.length;i+=4)luminance+=.21*pixels[i]+.72*pixels[i+1]+.07*pixels[i+2]
   lightPaper[key]=luminance/60>148
  }
 }
 function pen(zone,color){
  g.strokeStyle=art?(lightPaper[zone]?'#fff9eb88':'#050c16b0'):outline
  g.fillStyle=lightPaper[zone]?'#102334':color
 }
 const hand=$('writeName'),clear=$('clearName')
 let ready=false,sharing=false,writing=!!profile.script
 name.value=profile.signature
 const padState=signaturePad(ink,clear,draw,profile.script)
 if(writing)update()
 function draw(){
  if(!ready)return
  const line=art?note.value.trim():defaultLine
  const privateCard=art&&!sharing&&!unlocated(frozen)
  const heading=art&&!privateCard?art[0]:title
  const detail=art?(privateCard?pointCoords(frozen):pointSite(frozen)[5]+'  ·  模拟声景'):locationText
  if(art)caption.textContent=privateCard?'含精确坐标':'未附地点'
  g.save()
  g.drawImage(base,0,0)
  g.lineJoin='round';g.lineWidth=art?2.2:1.6
  pen('title',accent);g.font='500 18px system-ui';postcardText(g,conditions,edge,622)
  pen('title','#fffdf8');g.font='52px serif';postcardText(g,heading,edge,691,855)
  g.font='17px system-ui';pen('title','#fffffff0');postcardText(g,detail,edge,735)
  pen('logo','#fffffff0');g.textAlign='right';g.font='italic 26px Georgia,serif';postcardText(g,'Elsewhere',1140,735)
  // Outlines of the sail and wave from assets/images/brand/elsewhere.svg.
  g.save();g.translate(1097-g.measureText('Elsewhere').width,706);g.scale(.5,.5)
  const mark=new Path2D('M19 3Q18 1 21 2.4C39 10 54 27 51 46Q50.8 48 49 47C36 41 25 40 14 42Q12 42 13.5 40C22 28 27 14 19 3Z M3 56C15 28 37 66 60 44Q62 42 61 45C40 80 24 44 4 57Q2 58 3 56Z')
  g.lineWidth=5.4;g.stroke(mark)
  g.strokeStyle=g.fillStyle;g.lineWidth=2.6;g.stroke(mark)
  g.restore()
  g.translate(0,noteOffset)
  g.textAlign='left';g.font='500 18px Georgia,serif';pen('note',accent)
  postcardText(g,stamp,edge,68)
  if(sharing){
   pen('note','#fffdf8');g.font='24px "Kaiti SC",KaiTi,serif';postcardText(g,line,edge,111,600)
   const bounds=padState.bounds
   if(writing&&bounds){
    const [x,y,r,b]=bounds,w=r-x,h=b-y,k=Math.min(1,230/w,57/h)
    g.save();g.translate(edge,128);g.scale(k,k);g.lineCap='round'
    g.beginPath()
    for(const [px,py,start] of padState.points){
     if(start)g.moveTo(px-x,py-y)
     g.lineTo(px-x,py-y)
    }
    g.lineWidth=5+1.6/k;g.stroke()
    g.strokeStyle=g.fillStyle;g.lineWidth=5;g.stroke();g.restore()
   }else if(!writing&&name.value.trim()){
    g.font='italic 28px "Kaiti SC",KaiTi,Georgia,serif'
    postcardText(g,name.value.trim(),edge,161,320)
   }
  }
  g.restore()
  preview.src=card.toDataURL('image/jpeg',.95)
  preview.alt=heading+' · '+(sharing?'分享版，'+line:'收藏版')+' '+stamp
  if(art)save.querySelector('span').textContent=privateCard?'JPG · 含地名和精确坐标':sharing?'JPG · 仅保存预览中的内容':'JPG · 未附地点'
  save.disabled=false
 }
 function update(){
  keep.setAttribute('aria-pressed',!sharing);share.setAttribute('aria-pressed',sharing)
  editor.inert=!sharing;editor.classList.toggle('expanded',sharing)
  name.hidden=writing;ink.hidden=clear.hidden=!writing
  hand.textContent=writing?'打字':'手写'
  save.querySelector('strong').textContent='保存'+(sharing?'分享版':'收藏版')
  draw()
 }
 keep.onclick=()=>{sharing=false;update()}
 share.onclick=()=>{sharing=true;update()}
 hand.onclick=()=>{writing=!writing;update();if(!writing)name.focus()}
 if(note)note.oninput=draw
 name.oninput=draw
 save.onclick=()=>{
  const a=document.createElement('a')
  a.href=preview.src;a.download='Elsewhere-'+(sharing&&art?art[0]:title)+'-'+(sharing?'分享版':'收藏版')+'.jpg';a.click()
 }
 function prepare(){
  if(!preview.isConnected||!box.open)return
  if(art){
   pointPlate(base,frozen,night,true,()=>{
    if(!preview.isConnected||!box.open)return
    pointWeather(base.getContext('2d'),1200,800,3,weatherTarget(weather))
    samplePaper();ready=true;draw()
   })
   return
  }
  snapshot(base.getContext('2d'),1200,800,frozen)
  ready=true;draw()
 }
 if(art){
  // Freeze once at the requested exposure, never export the loading thumbnail.
  const img=pointArt[kind]&&pointImage(kind,night,true)
  if(img&&!img.complete)img.ready.then(prepare)
  else prepare()
  return
 }
 const image=plate(state)
 if(image.naturalWidth)prepare()
 else image.decode().then(prepare).catch(()=>preview.alt='暂时无法生成明信片，请重新打开分享')
}

// Capture normalized strokes for both the settings draft and one-off cards.
function signaturePad(ink,clear,draw,initial){
 const pen=ink.getContext('2d')
 let bounds=null,pointer=null,points=[]
 function point(x,y,start){
  const [l,t,r,b]=bounds||[x,y,x,y]
  bounds=[Math.min(l,x-4),Math.min(t,y-4),Math.max(r,x+4),Math.max(b,y+4)]
  if(start){pen.beginPath();pen.moveTo(x,y)}
  pen.strokeStyle='#fffdf8';pen.lineWidth=5;pen.lineCap='round'
  pen.lineTo(x,y);pen.stroke();pen.beginPath();pen.moveTo(x,y)
 }
 function stroke(e,start){
  const rect=ink.getBoundingClientRect()
  const x=Math.max(4,Math.min(ink.width-4,(e.clientX-rect.left)*ink.width/rect.width))
  const y=Math.max(4,Math.min(ink.height-4,(e.clientY-rect.top)*ink.height/rect.height))
  points.push([x,y,start])
  point(x,y,start)
 }
 clear.onclick=()=>{pen.clearRect(0,0,ink.width,ink.height);points=[];bounds=null;draw()}
 ink.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return
  pointer=e.pointerId;ink.setPointerCapture(pointer);stroke(e,true)
 }
 ink.onpointermove=e=>{if(pointer===e.pointerId)stroke(e,false)}
 ink.onlostpointercapture=e=>{if(pointer===e.pointerId){pointer=null;draw()}}
 if(initial){points=initial.slice();for(const args of points)point(...args)}
 return {get bounds(){return bounds},get points(){return points}}
}

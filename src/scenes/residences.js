// Both personal stays and the comparison player draw in photo coordinates.
const residenceMedia=(()=>{
const doorway=new Path2D('M0 0H1672V941H0Z M336 187L1446 184L1446 769L474 773Q438 698 336 699Z')
const eaves=new Path2D('M0 0H1672V57L1556 60L1543 79H1516L1523 59H1406L1395 79H1369L1375 59H1252L1240 80H1217L1221 59H1104L1097 80H1073L1076 59H976L972 80H948L949 58H834L831 80H809V60H686V81H663L660 61H522L524 82H503L495 62H380L382 81H358L349 63H289V104Q251 106 255 137L256 212Q258 240 301 239Q346 240 347 209V140Q347 107 291 104V64H228L231 83H207L195 65H0Z')
const tray=new Path2D('M0 630L479 627Q472 594 451 586Q454 581 474 576Q486 576 505 600L514 603L534 588Q528 580 540 576Q550 563 590 561L590 557C567 532 617 519 615 547L609 558Q645 560 661 576Q673 578 665 588L677 597C716 550 756 589 758 624L758 627L858 626L939 806Q944 819 940 859Q939 872 928 873L896 875V941H697V914L0 917Z M694 615Q696 593 716 592Q738 593 743 626H699Z')
function lakeMix(lakePos){
 const parts=bus?.lake&&bus.study?.positions
 if(!parts)return
 bus.indoorLevel?.(lakePos)
 const u=Math.min(1,lakePos),v=Math.min(1,Math.max(0,lakePos-1)),q=Math.max(0,lakePos-2)
 function place(key,gain,pan,hz){
  const voice=parts[key],now=audio.currentTime
  voice.g.setTargetAtTime(gain,now,.055)
  voice.pan.setTargetAtTime(pan,now,.055)
  voice.frequency.setTargetAtTime(hz,now,.055)
 }
 place('lapping',.12+.26*u+.18*v+.15*q,.44-.37*u-.42*v+.39*q,1800+7200*u+4100*v)
 place('canopy',.055+.12*u+.36*v-.47*q,.73-.12*u-.31*v,2200+3800*u+5900*v)
 if(parts.jetty)place('jetty',.32*q,.17,4300)
 place('linen',.27-.22*u-.05*v,-.48-.32*u,4100-1800*u)
}
function lakeSound(position,woodSound){
 if(!startMix('erhai',.22,1,3))return
 const out=bus,ctx=audio
 out.lake=true
 const plan={manor:true,openAir:true,seed:2580,beds:['lapping','canopy','linen'],events:[]}
 const bank=fieldLibrary()
 const keys=['lapping','canopy','rain','linen']
 if(woodSound)keys.push('jetty')
 out.ready=Promise.all(keys.map(bank.track)).then(([lapping,canopy,rain,linen,jetty])=>{
  if(bus!==out)return
  if(jetty)plan.beds.push('jetty')
  const trim=ctx.createGain()
  trim.gain.value=.34;trim.connect(out)
  out.study=soundStudy(ctx,trim,{lapping,canopy,linen,jetty,rain},plan,false)
  lakeMix(position())
 }).catch(()=>{if(bus===out)out.failed=true})
}
// The distant photo stays behind the terrace for the whole walk. Cut the
// opening once per decoded foreground, keeping fine leaves against the sky.
const frames=new WeakMap()
function terraceFrame(img,lake,period){
 if(frames.has(img))return frames.get(img)
 const frame=document.createElement('canvas')
 frame.width=1672;frame.height=941
 const c=frame.getContext('2d')
 c.drawImage(img,0,0)
 const pixels=c.getImageData(0,0,1672,410),d=pixels.data
 for(let y=0;y<410;y++){
  for(let x=lake?0:350;x<(lake?1410:1480);x++){
   const i=(1672*y+x)*4,r=d[i],g=d[i+1],b=d[i+2]
   if(lake&&x>1050&&y<Math.max(0,(x-1200)*.9))continue
   if(!lake&&y>310)continue
   // The night sky is darker than the foliage highlights. Key its
   // blue chroma so the distant sky moves continuously behind the vine.
   const sky=lake?b-r-4:period==='night'?Math.min(b-r-7,2*(b-g-3)):Math.min(b-121,b-r+18)
   d[i+3]*=Math.max(0,Math.min(1,1-sky/22))
  }
 }
 c.putImageData(pixels,0,0)
 c.globalCompositeOperation='destination-out'
 c.fill(new Path2D(lake?
  'M0 205H380L494 240L744 207L842 286L1050 388L1180 342L1255 404L1340 292L1400 277L1427 379L1270 383L1236 426L1194 422Q1180 422 1109 556L1027 563L917 534L896 538L896 550L916 559L910 591L875 603L870 624L738 623V677H241V623L160 625L83 622L0 623Z':
  'M590 248L680 225L720 245L788 221L873 287L933 289L1072 201L1130 166L1202 233L1332 225L1419 282L1440 355L1436 406L1407 437L1380 490L1317 580L1216 575L1158 541L1120 533L1090 540L1052 528L1008 548L928 536L917 567L821 570L817 537L781 542L744 526L691 525L662 541L587 545L558 519L564 476L549 451L545 419L515 399L524 365L529 340L559 325L592 304Z'))
 if(period){
  // Blend the two paths inside the gap between walls. At the closest
  // approach a single hard matte edge would span the entire viewport.
  const fade=c.createLinearGradient(0,566,0,586)
  fade.addColorStop(0,'#000')
  fade.addColorStop(1,'transparent')
  c.fillStyle=fade
  c.fill(new Path2D('M821 563L917 563L922 586H813Z'))
 }
 frames.set(img,frame)
 return frame
}
function drawPassage(c,W,H,now,passage,lakePos,animate,dock){
 const [room,tea,willow,pier]=passage.map(p=>p.img)
 const view=dock?terraceFrame(willow,true):willow
 const u=Math.min(1,lakePos),v=Math.min(1,Math.max(0,lakePos-1)),q=Math.max(0,lakePos-2)
 const cover=Math.max(W/1672,H/941)
 c.save()
 c.translate((W-1672*cover)/2+stayOffset(W,cover,344+245*u+510*v-263*q),(H-941*cover)/2)
 c.scale(cover,cover)
 // Keep a single skyline and boat. The left margin under the pavilion
 // extends only empty water and stone, without mirroring any landmarks.
 const z=.79+.09*u+.218*v,dx=410-118*u-382*v,dy=95-50*u-82*v
 c.save()
 const grow=1+2.6*q*q
 dock?.(c,pier,q,animate,now,dx,dy,z,grow)
 c.translate(dx+377*q,dy);c.scale(z,z)
 c.translate(500,402);c.scale(grow,grow);c.translate(-500,-402)
 c.drawImage(view,0,0)
 const bottom=(941-dy)/z-941
 if(dy>0)c.drawImage(view,0,0,1672,30,0,-dy/z-1,1672,dy/z+32)
 if(bottom>0)c.drawImage(view,0,900,1672,41,0,900,1672,42+bottom)
 if(dx>0){
  c.drawImage(view,0,0,325,941,-dx/z-1,0,dx/z+327,941)
  if(dy>0)c.drawImage(view,0,0,325,30,-dx/z-1,-dy/z-1,dx/z+327,dy/z+32)
  if(bottom>0)c.drawImage(view,0,900,325,41,-dx/z-1,900,dx/z+327,42+bottom)
 }
 if(animate&&!dock){
  if(stayLife.on('lake'))stayLife.lake(c,willow,now)
  stayLife.paint(c,'erhai',2,willow,now,false,0,0,1672,941,0,willow.height,passage[2].season)
 }
 c.restore()
 function layer(img,mask,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  c.clip(mask,'evenodd');c.drawImage(img,0,0)
  if(animate&&!dock&&mask!==eaves)stayLife.paint(c,'erhai',mask===tray?1:0,img,now,false,0,0,1672,941)
  c.restore()
 }
 // The lintel passes overhead before the table clears the left edge.
 const arc=Math.sin(Math.PI*v)
 layer(tea,eaves,-48*u-470*v,-162*v-83*arc,1.04+.33*v)
 // From the bed the entire tea setting is farther away. Anchor the
 // scale at the pot's foot, clearing the crop before the jamb exits.
 const setback=.41*Math.max(0,1-u/.58)**1.5
 const size=.81+.23*u+.64*v-setback
 layer(tea,tray,600*setback-24*u-1630*v-114*arc,941*(1-size)-285*setback+500*v+78*arc,size)
 if(u<1){
  const s=1+.96*u
  layer(room,doorway,836-836*s-99*u,470-470*s+18*u,s)
 }
 c.restore()
}
// Starting from rest adds half the linear acceleration ramp to each leg.
const rampMs=70,cruiseMs=1600-rampMs/2
function advance(lakeTime,lakeGoal,lakeSpeed,dt){
 if(lakeTime!==lakeGoal){
  const dir=Math.sign(lakeGoal-lakeTime),ramp=Math.min(dt,rampMs*Math.abs(dir-lakeSpeed))
  const speed=lakeSpeed+Math.sign(dir-lakeSpeed)*ramp/rampMs
  lakeTime+=((speed+lakeSpeed)*.5*ramp+(dt-ramp)*dir)/cruiseMs
  lakeTime=Math.max(0,Math.min(3,lakeTime))
  lakeSpeed=speed
  if(dir*(lakeGoal-lakeTime)<=0){lakeTime=lakeGoal;lakeSpeed=0}
 }
 return [lakeTime,lakeSpeed]
}
const clearDesk=new Path2D('M0 0H1672V941H0Z M434 104H1430L1402 125V693L1419 704H731L736 674Q735 666 725 666L491 664L462 657L460 126Z')
// A complete silhouette, including the curved cloth, the handle opening
// and iron feet. No straight image boundary can cross the walking path.
const bistro=new Path2D('M518 850Q545 704 567 605Q571 586 608 578Q598 555 615 517Q631 488 620 469Q623 463 644 464Q665 463 667 469Q654 492 670 519Q682 544 681 563L704 559Q737 532 766 556L782 562Q786 542 800 539Q824 538 827 563Q848 552 857 568L885 566L884 546Q894 533 936 539Q959 539 954 553C976 538 977 566 961 575Q978 580 975 588Q990 593 995 607Q1021 727 1044 853Q1041 862 1009 864L1012 882Q989 897 945 883L945 901Q929 909 890 890L875 867L821 838L796 825L754 830L726 849L697 858V869L665 882Q646 905 615 902V884Q572 893 551 882L553 861Q523 862 518 850Z M952 556Q972 544 964 563L951 575Z M754 830Q743 861 685 887Q667 909 694 912Q703 914 702 901Q756 865 767 829Z M775 829L776 853Q764 870 791 866L793 856L788 826Z M801 826Q813 858 869 901Q864 914 888 911Q902 901 878 886Q835 858 817 829Z')
// The outside foliage belongs to the frame, past the bottom of the near field.
const studyEdge=new Path2D('M0 0H1672V941H0Z M434 104H1431L1402 125V693L1419 704H731L739 674Q738 665 723 665H644Q638 658 627 662L626 650Q599 638 555 650L556 665H494L462 663L460 126Z')
const trellisEdge=new Path2D('M0 0H1672V941H1449L1448 134L700 132L693 159L678 162L666 133L574 133L567 141L557 132L217 137V941H0Z')
const linenEdge=new Path2D('M0 753L145 749Q144 722 166 685Q183 652 164 620Q151 604 206 608Q262 606 241 623Q231 650 242 669Q267 710 267 748L287 747Q291 725 308 733L308 721Q319 710 361 711Q411 710 411 724L410 746L499 745Q531 725 568 748L642 749Q663 741 681 750L853 754Q847 736 903 737Q966 733 958 755L1029 757Q1051 758 1059 777L1150 941H0Z')
// Coordinate -1 = study, 0 = breakfast, 1 = vines, 2 = lavender. The exact same
// courtyard is drawn at the join in both directions.
function paintPergola(pergolaCanvas,location,art,soloView,animate,now=performance.now()){
 const p=Math.min(1,Math.max(0,location)),q=Math.max(0,location-1),inside=Math.max(0,-location)
 const c=pergolaCanvas.getContext('2d'),W=pergolaCanvas.width,H=pergolaCanvas.height
 const cover=Math.max(W/1672,H/941),arc=Math.sin(Math.PI*p)
 c.save();c.translate((W-cover*1672)/2+stayOffset(W,cover,690-155*inside+512*p-366*q),(H-cover*941)/2);c.scale(cover,cover)
 const [back,front,room,field]=art
 const natural=animate&&soloView&&!manorLife.classic
 const seconds=now*.001
 c.save()
 const inset=Math.max(0,2*inside-1)**2
 c.translate(300*inset,61*inset)
 c.scale(1-.22*inset,1-.22*inset)
 const z=1.005+.085*p,x=98*(1-p)**3-142*p,y=-45*p
 if(soloView){
  c.save()
  c.translate(836,470);c.scale(1+.08*q,1+.08*q);c.translate(-836,-470)
  c.drawImage(field.img,0,0)
  if(natural){
   if(q>0&&stayLife.on('life3'))manorLife.field(c,field,seconds)
  }else if(animate&&q>0){
   stayLife.paint(c,'solo',3,field.img,now,false,0,0,1672,941)
   c.scale(1672,941);paintStayDetail(c,'solo',now)}
  c.restore()
 }
 c.save();c.translate(x+51*q,y);c.scale(z,z)
 const near=1+6.4*q*q
 c.translate(850,470);c.scale(near,near);c.translate(-850,-470)
 const terrace=soloView?terraceFrame(back.img,false,back.period):back.img
 const leaves=natural&&stayLife.on('life2')
 if(leaves&&q<.4)manorLife.canopy(c,terrace,back,seconds)
 else c.drawImage(terrace,0,0)
 if(natural){
  if(leaves&&q<.4)manorLife.breeze(c,terrace,back,seconds)
  if(stayLife.on('fountain')&&q<.6)manorLife.fountain(c,back,seconds)
 }else if(animate&&soloView)stayLife.paint(c,'solo',2,terrace,now,false,0,0,1672,941)
 if(animate&&!natural&&stayLife.on('fountain')){
  if(!q)rememberDetail(c,429,459,100,136)
  const t=now/1000
  c.fillStyle='#fff'
  for(let i=0;i<18;i++){
   const k=(t*1.46+i*.277)%1
   c.globalAlpha=.25+.48*k
   c.fillRect(446+25*k+8*k*k+i%4,463+114*k*k,1.6,1+4*k)
   c.globalAlpha=.38*(1-k)
   c.fillRect(476+Math.sin(i*17)*k*45,581+Math.cos(i*21)*k*9,6,1.4)
  }
 }
 c.restore()
 function layer(path,x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,scale)
  if(path===trellisEdge&&back.season&&back.season!=='summer'){
   // Fill the near frame with clean wood from this time of day. Its
   // original beam carries summer fruit, even in front of bare canes.
   c.drawImage(front.img,105,267,108,420,0,117,218,824)
   c.drawImage(front.img,1452,243,122,452,1448,117,224,824)
   c.drawImage(front.img,735,56,560,75,0,0,1672,133)
   c.restore()
   return
  }
  c.clip(path)
  if(path===trellisEdge){
   // Continue clean timber below the carafe, so the post cannot appear
   // to stand on the legs of the distant stool.
   c.drawImage(front.img,0,0,1672,602,0,0,1672,602)
   if(soloView&&(!back.period||back.period==='day'))manorLife.beam(c,front.img)
   c.drawImage(front.img,0,354,1672,248,0,601,1672,340)
  }else c.drawImage(front.img,0,0)
  c.restore()
 }
 const gate=.78*p
 layer(trellisEdge,-840*gate-73*arc,-496*gate,1+gate)
 if(soloView){
  // Track ground contact, not the tabletop. A shallow arc takes the
  // viewer to the right of the table before the posts pass overhead.
  const approach=1-inside,depth=approach/(2.2-1.2*approach)
  const scale=.54+1.01*depth+1.12*p
  const cx=860-218*depth-1520*p-182*arc,foot=755+445*depth+765*p
  c.save()
  c.translate(cx,foot);c.scale(scale,scale);c.translate(-780,-910)
  c.save();c.translate(696,875);c.scale(1,.18)
  const shadow=c.createRadialGradient(0,0,20,0,0,380)
  shadow.addColorStop(0,'rgba(52,27,9,.8)')
  shadow.addColorStop(.7,'rgba(53,29,12,.52)')
  shadow.addColorStop(1,'rgba(50,28,10,0)')
  c.fillStyle=shadow;c.fillRect(-380,-380,760,760);c.restore()
  c.clip(bistro,'evenodd')
  if(manorLife.classic)c.drawImage(front.img,0,0)
  else c.drawImage(manorLife.table(front.img),503,440)
  if(natural){
   if(stayLife.on('life1'))manorLife.carafe(c,front,seconds)
  }else if(animate)stayLife.paint(c,'solo',1,front.img,now,false,0,0,1672,941)
  c.restore()
 }else layer(linenEdge,-1390*p-122*arc+280*inset,90*p+40*arc+130*inside-70*inset,1+.44*p-.138*inside)
 c.restore()
 if(inside){
  const u=1-inside,grow=1.55*u*(.35+.65*u)
  c.translate(-930*grow-110*u,-404*grow+46*u)
  c.scale(1+grow,1+grow)
  c.clip(soloView?clearDesk:studyEdge,'evenodd')
  c.drawImage(room.img,0,0)
  if(natural){
   if(stayLife.on('life0'))manorLife.desk(c,room,seconds)
  }else if(animate&&soloView)stayLife.paint(c,'solo',0,room.img,now,false,0,0,1672,941)
 }
 c.restore()
}
// Landscape keeps the full framing. On portrait screens, follow the
// book, breakfast and chair instead of cropping all three at the centre.
function stayOffset(width,cover,focus){
 const margin=Math.max(0,836-width/(2*cover))
 return (836-focus)*cover*Math.min(1,margin/500)
}
function manorPose(space){
 const left=Math.min(2,Math.floor(space)),position=space-left
 const pan=[-.14,-.31,-.72,-.86]
 return {left,right:left+1,position,waterPan:pan[left]+(pan[left+1]-pan[left])*position}
}
return {manorPose,drawPassage,paintPergola,lakeMix,lakeSound,advance}
})()

// A separate lighting coordinate. Neither a change of light nor a reversal
// replaces the camera, live voices, or the frame clock of the current walk.
function createStayClimate({photos,plates,position,refresh,enabled=()=>true}){
 let scene=null
 function clear(){
  if(!scene)return
  scene.img.onload=scene.img.onerror=null
  scene=null
 }
 function choose(key,target,audioOnly=false){
  if(scene?.key!==key){
   clear()
   if(!photos[key])return
   const img=typeof sceneImage==='function'?sceneImage():new Image()
   const s=scene={key,img,target,t:0,level:0,ready:false,failed:false}
   img.onload=()=>{if(scene===s)refresh()}
   img.onerror=()=>{if(scene===s){s.failed=true;s.target=0;refresh()}}
   if(!audioOnly)img.src=plateSource(photos[key])
  }
  scene.target=scene.failed?0:Number(target)
  if(audioOnly)scene.level=scene.t=scene.target
 }
 function surface(w,h){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  return el.getContext('2d')
 }
 // Derive light on the foreground from its own pixels, retaining the exact
 // silhouettes of door, cup handles, timber bench and keyed openings.
 function relight(source,kind){
  const w=source.width,h=source.height,c=surface(w,h)
  c.drawImage(source,0,0)
  const pixels=c.getImageData(0,0,w,h),a=pixels.data
  const wood=kind==='wood'
  for(let y=0;y<h;y++){
   const outside=wood&&y>=627
   for(let x=0,i=y*w*4;x<w;x++,i+=4){
    if(!a[i+3])continue
    const r=a[i],g=a[i+1],b=a[i+2]
    if(wood){
     // Clouds soften the sun on the snow and logs. The stove stays lit.
     const fire=outside?0:Math.max(0,1-((x-182)/420)**2-((y-370)/336)**2)**2
     const l=(r+g+b)/3
     a[i]=r*(.53+.55*fire)+l*.1+10
     a[i+1]=g*(.61+.42*fire)+l*.1+12
     a[i+2]=b*(.74+.25*fire)+l*.13+18
    }else{
     const lamp=kind==='tea'?Math.max(0,1-((x-300)/148)**2-((y-164)/168)**2)**3:0
     const light=(r+g+b)/765
     a[i]=r*(.52+.39*light)+lamp*155+11
     a[i+1]=g*(.50+.25*light)+lamp*100+6
     a[i+2]=b*(.55+.05*light)+lamp*35+16
    }
   }
  }
  c.putImageData(pixels,0,0)
  return c.canvas
 }
 // The personal player supplies complete time-specific frames. Legacy
 // comparison walks can still derive their two exposures in prepare().
 function setView(layers,snow){
  const s=scene
  if(s.key==='erhai'){
   if(layers[2].period!=='dusk')return
   s.art=layers
  }else{
   if(!snow){s.target=s.level=s.t=0;return}
   s.img=snow.img
   s.art=[{img:s.img},layers[1]]
  }
  s.ready=true
 }
 function prepare(s){
  const original=plates(s.key)
  if(s.key==='erhai'&&original?.[0]?.season)return false
  if(!original||!s.img.naturalWidth||original.some(p=>!p.img.naturalWidth))return false
  if(s.key==='hemu'){
   s.art=[{img:s.img},original[0].season?original[1]:{frame:relight(cabinForeground(original),'wood')}]
  }else{
   s.art=[{img:relight(original[0].img,'room')},{img:relight(original[1].img,'tea')},{img:s.img}]
  }
  return s.ready=true
 }
 function advance(dt){
  const s=scene
  if(!s||s.failed||!s.ready&&!prepare(s))return false
  const prev=s.t
  const step=dt/conditionMs
  s.t=reduce||document.hidden?s.target:Math.min(prev+step,Math.max(prev-step,s.target))
  s.level=s.t*s.t*(3-2*s.t)
  return prev!==s.t
 }
 function moving(){
  return scene?.ready&&scene.t!==scene.target
 }
 function snowing(){
  return scene?.key==='hemu'&&scene.level>0&&!reduce&&enabled('snow')
 }
 function draw(c,W,H,now){
  const s=scene,lakePos=position()
  if(!s?.level)return
  // Composite the complete alternative view once. Per-layer alpha would
  // make the deck and door see-through halfway through a lighting change.
  const blend=s.level<1
  if(blend&&(!s.view||s.view.canvas.width!==W||s.view.canvas.height!==H))s.view=surface(W,H)
  const dest=blend?s.view:c
  const animate=!reduce&&stayLife.on('motion')
  if(s.key==='erhai')residenceMedia.drawPassage(dest,W,H,now,s.art,lakePos,animate)
  else drawHemu(dest,W,H,lakePos,s.art,animate?now:null,true,snowing()?now:null)
  if(blend){c.save();c.globalAlpha=s.level;c.drawImage(s.view.canvas,0,0);c.restore()}
 }
 function mix(season){
  const s=scene,out=bus,lakePos=position()
  if(!s||s.key!==out?.key||!out.study)return
  const voices=out.study.positions,t=audio.currentTime,b=s.level
  const u=Math.min(lakePos,1),v=Math.min(1,Math.max(0,lakePos-1))
  if(s.key==='erhai'){
   if(out.dusk){
    out.dusk.gain.setTargetAtTime(season==='winter'?0:b*(.018+.039*u+.04*v),t,.08)
    out.dusk.pan.setTargetAtTime(.72-.31*u-.21*v,t,.08)
   }
   if(b){
    voices.canopy.g.setTargetAtTime((.055+.12*u+.36*v)*(1-.43*b),t,.06)
    voices.lapping.frequency.setTargetAtTime((1800+7200*u+4100*v)*(1-.25*b),t,.06)
   }
  }else if(b){
   voices.ridge.frequency.setTargetAtTime((1150+3300*u+3700*v)*(1-.58*b),t,.06)
   voices.ridge.g.setTargetAtTime((.1+.31*u+.22*v)*(1-.34*b),t,.06)
   voices.snowfall.g.setTargetAtTime(.04+.13*u+.23*v+b*(.04+.18*u+.16*v),t,.06)
   voices.crunch.frequency.setTargetAtTime(3900-1450*b,t,.06)
   out.hearth.gain.setTargetAtTime((.48-.415*u-.065*v)*(1+.13*b),t,.06)
  }
 }
 function listen(out){
  if(!scene||scene.key!==out?.key||out.climateAttached)return
  out.climateAttached=true
  const ctx=audio
  const insect=out.lake?fieldLibrary().track('crickets'):null
  const ready=out.ready
  out.ready=Promise.all([ready,insect]).then(([,buffer])=>{
   if(bus!==out)return
   if(buffer){
    const src=ctx.createBufferSource(),pan=ctx.createStereoPanner(),g=ctx.createGain()
    src.buffer=buffer;src.loop=true;src.loopStart=2;g.gain.value=0
    src.connect(livingLayer('crickets',src,pan));pan.connect(g).connect(out)
    out.dusk={gain:g.gain,pan:pan.pan}
    out.sources.push(src);src.start(0,2+Math.random()*(buffer.duration-2))
   }
   mix()
  }).catch(()=>{if(bus===out)out.failed=true})
 }
 return {choose,setView,clear,advance,moving,snowing,draw,mix,listen,get level(){return scene?.level||0},get failed(){return scene?.failed||false}}
}

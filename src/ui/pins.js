// Only the transparent hit disc is clipped. Keep the visible dot and name intact.
function pinHitRegion(pin,visible){
 let polygon
 for(const other of visible){
  if(other===pin)continue
  const dx=other.x-pin.x,dy=other.y-pin.y,d2=dx*dx+dy*dy
  if(d2>=44*44)continue
  // At a shared anchor the heart owns the center. The original label remains clickable.
  if(d2<14*14&&pin.el.classList.contains('memoryPin'))continue
  // Cut the overlap at the perpendicular bisector in button-local coordinates.
  // At the same coordinate split the disc toward the two names.
  const side=([x,y])=>d2<.01?(pin.el.id==='pin3'?y:-y):dx*x+dy*y-d2/2
  const points=polygon||[[-22,-22],[22,-22],[22,22],[-22,22]]
  polygon=[]
  let a=points.at(-1),fa=side(a)
  for(const b of points){
   const fb=side(b)
   if((fa>0)!==(fb>0)){
    const t=fa/(fa-fb)
    polygon.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])
   }
   if(fb<=0)polygon.push(b)
   a=b;fa=fb
  }
 }
 return polygon?'polygon('+polygon.map(([x,y])=>(22+x).toFixed(2)+'px '+(22+y).toFixed(2)+'px').join(',')+')':'none'
}

function setPinName(button,name){
 const label=document.createElement('span')
 label.textContent=name
 button.replaceChildren(label)
}

function layoutPins(visible,size){
 const names=[]
 for(const pin of visible){
  const {el,x,y}=pin
  const memory=el.classList.contains('memoryPin')
  // Fixed type size, conservative bounds. Avoid per-frame text measurement.
  const half=el.firstElementChild.textContent.length*6.5+5
  const paired=visible.some(p=>p!==pin&&Math.hypot(x-p.x,y-p.y)<14)
  el.toggleAttribute('data-paired',paired)
  const vertical=(memory||el.id==='pin3'?-1:1)*(paired||memory?26:21)
  const horizontal=(x>size/2?-1:1)*(half+(memory?21:paired?16:10))
  let best=Infinity,position
  const candidates=[[0,vertical],[0,-vertical],[horizontal,0],[-horizontal,0],[horizontal,vertical],[-horizontal,-vertical],[horizontal,-vertical],[-horizontal,vertical]]
  // At compact sizes a paired home name can span half the globe.
  if(size<240)for(const sign of [1,-1]){
   const side=sign*(half+28)
   candidates.push([side,0],[side,vertical],[side,-vertical],[0,sign*53])
  }
  for(const [dx,dy] of candidates){
   const u=x+dx,v=y+dy
   const overlap=visible.some(p=>p!==pin&&Math.abs(u-p.x)<half+11&&Math.abs(v-p.y)<20)
   const clash=names.some(p=>Math.abs(u-p.x)<half+p.half+2&&Math.abs(v-p.y)<26)
   const cost=(overlap?1000:0)+(clash?2000:0)+Math.max(0,half-u-12,u+half-size-12,10-v,v+10-size)
   if(cost<best){best=cost;position={x:u,y:v,half}}
   if(!cost)break
  }
  names.push(position)
  el.firstElementChild.style.left=(22+position.x-x).toFixed(1)+'px'
  el.firstElementChild.style.top=(22+position.y-y).toFixed(1)+'px'
 }
 return names
}

// Cache labels and group saved weather variants once per successful storage edit.
// The globe keeps its own projection and uses CSS pixels for hit testing.
const memoryPins=new Map()
function syncMemoryPins(){
 const next=new Map()
 for(const scene of fav){
  const [lon,lat]=scene[0]===4?[scene[5],scene[4]]:data[scene[0]].slice(2,4)
  const key=lon+','+lat
  if(!next.has(key)){
   let pin=memoryPins.get(key)
   if(!pin){
    const el=document.createElement('button')
    el.className='pin memoryPin'
    el.hidden=true
    el.innerHTML='<span></span><b aria-hidden="true">♥</b>'
    el.onclick=()=>{
     if(state||box.open)return
     stopSpin()
     endPreview()
     if(el.group.length===1)enter(el.group[0],el)
     else showMemories(el.group,el)
    }
    earth.append(el)
    pin={el,lon,lat}
   }
   pin.name=sceneName(scene)
   pin.scenes=[]
   next.set(key,pin)
  }
  next.get(key).scenes.push(scene)
 }
 for(const [key,pin] of memoryPins)if(!next.has(key))pin.el.remove()
 memoryPins.clear()
 for(const [key,pin] of next)memoryPins.set(key,pin)
}

function projectMemories(project,visible){
 if(!memoryPins.size)return
 const groups=[]
 for(const pin of memoryPins.values()){
  const {el,lon,lat,scenes}=pin
  const point=project(el,lon,lat)
  if(!point)continue
  const near=groups.find(g=>Math.hypot(g.x-point.x,g.y-point.y)<34)
  if(near){
   near.multiple=true
   near.el.group.push(...scenes)
   el.hidden=true
  }else{
   el.group=scenes.slice()
   point.name=pin.name
   groups.push(point)
  }
 }
 for(const {el,name,multiple} of groups){
  const count=el.group.length
  const title=multiple?name+'等':name
  const label=count>1?title+' · '+count+' 条收藏':'收藏 · '+name
  if(el.getAttribute('aria-label')!==label){
   el.setAttribute('aria-label',label)
   el.firstElementChild.textContent=title
   el.lastElementChild.textContent=count>1?'♥ '+count:'♥'
  }
 }
 visible.push(...groups)
}

// Group in screen pixels, so zoom naturally separates destinations. Keep
// the original geographic coordinates for landing and the flight camera.
const stayPins=[]
function projectStays(project,visible,labels,size,bounds){
 const groups=[]
 for(const {el,item} of stayPins){
  const point=project(el,item.destination[5],item.destination[4],true)
  if(!point)continue
  const near=groups.find(g=>(g.x-point.x)**2+(g.y-point.y)**2<40*40)
  if(near){
   near.el.group.push(item)
   el.hidden=true
  }else{
   el.group=[item]
   groups.push(point)
  }
 }
 for(const point of groups){
  const {el,x,y}=point,n=el.group.length
  el.hidden=false
  for(const item of el.group)item.marker=el
  if(el.dataset.highlight&&!el.group.some(item=>item.name===el.dataset.highlight))delete el.dataset.highlight
  const title=el.stayName+(n>1?'等 '+n+' 处':'')
  if(el.firstChild.textContent!==title){
   el.firstChild.textContent=title
   el.lastChild.textContent=n>1?n:''
   el.setAttribute('aria-label','梦想住所 · '+title)
   el.setAttribute('aria-description',usesTouch()?'长按试听，轻点'+(n>1?'选择':'进入'):'聚焦试听，按回车'+(n>1?'选择':'进入'))
  }
  // Keep nearby hearts, featured names and their taps usable, even at
  // coincident coordinates. Only displace a house when there is a clash.
  let best=Infinity
  for(const [dx,dy,radius] of stayOffsets){
   if(radius>=best)break
   const u=x+dx,v=y+dy
   let gap2=40*40
   for(const p of visible)gap2=Math.min(gap2,(u-p.x)**2+(v-p.y)**2)
   const clash=labels.some(p=>Math.abs(u-p.x)<p.half+17&&Math.abs(v-p.y)<24)
   const edge=bounds?Math.max(0,18-u-bounds.left,18-v-bounds.top,u+bounds.left-pinWidth+18,v+bounds.top-pinHeight+18):0
   const outside=Math.max(0,Math.hypot(u-size/2,v-size/2)-size/2+6)
   const cost=radius+Math.max(0,(size<220?26:37)-Math.sqrt(gap2))*5+(clash?100:0)+(edge+outside)*5
   if(cost<best){best=cost;point.x=u;point.y=v}
   if(!cost)break
  }
  el.style.left=100*point.x/size+'%'
  el.style.top=100*point.y/size+'%'
  const left=(bounds?.left??pinCenter-size/2)+point.x
  const shift=Math.max(0,78-left)-Math.max(0,left-pinWidth+78)
  el.style.setProperty('--label-shift',shift+'px')
  el.classList.toggle('below',!!bounds&&bounds.top+point.y<50)
  visible.push(point)
 }
 for(const pin of visible)pin.el.style.setProperty('--hit',pinHitRegion(pin,visible))
}
const stayOffsets=[[0,0,0]]
for(const radius of [18,34,48])for(let i=0;i<8;i++)
 stayOffsets.push([radius*Math.cos(i*Math.PI/4),radius*Math.sin(i*Math.PI/4),radius])

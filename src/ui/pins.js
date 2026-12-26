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
  el.style.setProperty('--hit',pinHitRegion(pin,visible))
  const memory=el.classList.contains('memoryPin')
  // Fixed type size, conservative bounds. Avoid per-frame text measurement.
  const half=el.firstElementChild.textContent.length*6.5+5
  const paired=visible.some(p=>p!==pin&&Math.hypot(x-p.x,y-p.y)<14)
  el.toggleAttribute('data-paired',paired)
  const vertical=(memory||el.id==='pin3'?-1:1)*(paired||memory?26:21)
  const horizontal=(x>size/2?-1:1)*(half+(memory?21:10))
  let best=Infinity,position
  for(const [dx,dy] of [[0,vertical],[0,-vertical],[horizontal,0],[-horizontal,0],[horizontal,vertical],[-horizontal,-vertical],[horizontal,-vertical],[-horizontal,vertical]]){
   const u=x+dx,v=y+dy
   const overlap=visible.some(p=>p!==pin&&Math.abs(u-p.x)<half+11&&Math.abs(v-p.y)<20)
   const clash=names.some(p=>Math.abs(u-p.x)<half+p.half+2&&Math.abs(v-p.y)<23)
   const cost=(overlap?1000:0)+(clash?1000:0)+Math.max(0,half-u-12,u+half-size-12,10-v,v+10-size)
   if(cost<best){best=cost;position={x:u,y:v,half}}
   if(!cost)break
  }
  names.push(position)
  el.firstElementChild.style.left=(22+position.x-x).toFixed(1)+'px'
  el.firstElementChild.style.top=(22+position.y-y).toFixed(1)+'px'
 }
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

// The search term and draft pin belong only to the current point dialog.
function findPlaces(text){
 const query=text.normalize('NFKC').replace(/\s/g,'').replace(/(.+)市$/,'$1').toLowerCase()
 if(!query)return []
 const prefix=[],other=[],exact=[]
 for(const city of pointCities){
  const name=city[0].toLowerCase()
  if(name===query)exact.push(city)
  else if(name.startsWith(query))prefix.push(city)
  else if(name.includes(query))other.push(city)
 }
 for(const [, ,a,b,name] of pointSites){
  if(a!==null&&name.includes(query)&&!pointCities.some(c=>c[0]===name))
   (name===query?exact:other).push([name,a,b])
 }
 return [...exact,...prefix,...other]
}
function placeSearch({lat,lon,select,reset,home,coordinates}){
 const input=$('placeSearch'),list=$('placeResults'),status=$('placeStatus'),samples=$('pointSamples')
 const refine=$('refinePin'),clear=$('clearPlace')
 function dismiss(){
  list.replaceChildren()
  status.textContent=''
  samples.hidden=false
 }
 function clearQuery(){
  input.value=''
  clear.hidden=true
  dismiss()
 }
 function use(a,b,named=false){
  lat.value=a;lon.value=b
  clearQuery()
  select(a,b,false,named)
  box.scrollTop=0
  restoreButtonFocus(refine)
 }
 function search(){
  reset()
  lat.value=lon.value=''
  dismiss()
  clear.hidden=!input.value
  if(!input.value.trim())return home()
  home(true)
  samples.hidden=true
  const results=findPlaces(input.value)
  status.textContent=results.length?'找到 '+results.length+' 处 · 选择后试听':'未收录此地。可搜索附近城市，再到地球上落针，或直接输入坐标。'
  const names=new Set(),duplicates=new Set()
  for(const [name] of results){
   if(names.has(name))duplicates.add(name)
   names.add(name)
  }
  for(const [name,a,b] of results){
   const item=document.createElement('button'),coord=document.createElement('span')
   item.type='button'
   coord.textContent=pointCoords([4,0,0,0,a,b])
   const title=document.createElement('div')
   title.textContent=name
   if(duplicates.has(name)){
    const {city,km}=nearestCity(a,b,name)
    const near=document.createElement('small')
    near.textContent='距'+city[0]+'约 '+km+' 公里'
    title.append(near)
   }
   item.append(title,coord)
   item.onclick=()=>use(a,b,true)
   list.append(item)
  }
  list.scrollTop=0
 }
 input.oninput=e=>{if(!e.isComposing)search()}
 input.oncompositionend=search
 clear.onclick=()=>{input.value='';search();input.focus()}
 input.onkeydown=e=>{
  if(e.isComposing||!['ArrowDown','Enter'].includes(e.key))return
  e.preventDefault()
  if(e.key==='Enter'&&list.childElementCount===1)list.firstChild.click()
  else list.firstChild?.focus()
 }
 list.onkeydown=e=>{
  if(!['ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault()
  if(e.key==='ArrowUp')(e.target.previousElementSibling||input).focus()
  else e.target.nextElementSibling?.focus()
 }
 refine.onclick=()=>{
  if(list.childElementCount>1){
   status.textContent='先选择一个地点，再微调位置'
   list.firstChild.focus()
   return
  }
  if(list.childElementCount===1)return adjustPin(findPlaces(input.value)[0].slice(1),use)
  if(!lat.value&&!lon.value)return adjustPin(null,use)
  const point=coordinates()
  if(point)adjustPin(point,use)
 }
 return clearQuery
}

// Reuse the actual globe and its projection. No temporary point enters storage.
function adjustPin(point,use){
 finishZoom()
 const original=pose,scroll=box.scrollTop
 const layer=document.createElement('div')
 layer.id='pinEditor'
 layer.innerHTML=`<div id="pinSurface" aria-hidden="true"></div><div class="pinHint">轻点或拖动地球，调整故乡位置</div><div class="pinTools"><output id="pinPosition"></output>
 <div class="nudges" role="group" aria-label="微调位置，每次 0.01 度">
  <button aria-label="向西微调" data-key="ArrowLeft">←</button><button aria-label="向北微调" data-key="ArrowUp">↑</button><button aria-label="向南微调" data-key="ArrowDown">↓</button><button aria-label="向东微调" data-key="ArrowRight">→</button>
 </div><div><button id="pinCancel">取消</button><button id="pinAccept" aria-description="方向键微调，每次 0.01 度">在此落针</button></div></div>`
 box.append(layer)
 const surface=$('pinSurface'),position=$('pinPosition'),accept=$('pinAccept')
 let current=point||globeCenter(pose).reverse().map(v=>+v.toFixed(4)),pointer,frame=0
 function update(a,b,moving=false){
  if(b>180||b< -180)b=((b+180)%360+360)%360-180
  current=[+Math.max(-90,Math.min(90,a)).toFixed(6),+b.toFixed(6)]
  pose=northUp(current[1],current[0])
  position.textContent=pointCoords([4,0,0,0,...current])
  if(!moving){
   const {city,km}=nearestCity(...current)
   layer.querySelector('.pinHint').textContent=km<5?city[0]+' · 轻点或拖动地球':('距'+city[0]+'约 '+km+' 公里')
  }
  if(moving){
   if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw(true)})
  }else{
   cancelAnimationFrame(frame);frame=0
   draw()
  }
 }
 function finish(confirm){
  cancelAnimationFrame(frame)
  box.removeEventListener('cancel',escape,true)
  box.removeEventListener('close',closed)
  layer.remove()
  pose=original
  resetGlobeZoom()
  draw()
  box.scrollTop=scroll
  if(!box.open)return
  if(confirm)use(...current)
  else restoreButtonFocus($('refinePin'))
 }
 function escape(e){e.preventDefault();e.stopImmediatePropagation();finish(false)}
 function closed(){if(!box.open)finish(false)}
 box.addEventListener('cancel',escape,true)
 box.addEventListener('close',closed)
 $('pinCancel').onclick=()=>finish(false)
 accept.onclick=()=>finish(true)
 const steps={ArrowUp:[1,0],ArrowDown:[-1,0],ArrowRight:[0,1],ArrowLeft:[0,-1]}
 function nudge(key){
  const step=steps[key]
  update(current[0]+step[0]*.01,current[1]+step[1]*.01)
 }
 for(const button of layer.querySelectorAll('[data-key]'))button.onclick=()=>nudge(button.dataset.key)
 layer.onkeydown=e=>{
  if(!Object.hasOwn(steps,e.key))return
  e.preventDefault()
  nudge(e.key)
 }
 surface.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  surface.setPointerCapture(e.pointerId)
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:current}
 }
 surface.onpointermove=e=>{
  if(pointer?.id!==e.pointerId)return
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
  if(!pointer.moved&&Math.hypot(dx,dy)<4)return
  pointer.moved=true
  const scale=2/(rad*globeSize*globeZoom)
  update(pointer.start[0]+dy*scale,pointer.start[1]-dx*scale/Math.max(.05,Math.cos(pointer.start[0]*rad)),true)
 }
 surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=e=>{
  if(pointer?.id!==e.pointerId)return
  const next=e.type!=='pointerup'?pointer.start:pointer.moved?current:pointFromScreen(e.clientX,e.clientY)
  pointer=null
  update(...(next||current))
 }
 loadDetail()
 zoomGoal=maxGlobeZoom()
 placeGlobe(zoomGoal)
 update(...current)
 restoreButtonFocus(accept)
}

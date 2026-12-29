const assert=require('node:assert/strict')
const {chromium}=require('./quiet-browser.js')
const {pathToFileURL}=require('node:url')

;(async()=>{
 const browser=await chromium.launch()
 try{
  const errors=[]
  for(const [width,height] of [[320,568],[390,844],[1440,900]]){
   const p=await browser.newPage({offline:true,viewport:{width,height},hasTouch:width<500})
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(6000)
   await p.goto(pathToFileURL(process.argv[2]||require('./offline.js')).href)
   await p.waitForFunction(()=>pixels)
   const checkFocus=async id=>{
    // A drag starting on a house leaves the browser in pointer modality.
    await p.keyboard.press('Tab')
    // The first key can unlock audio. While the guide is leaving it
    // restores focus to orbitSound and unblocks the pins underneath.
    await p.waitForSelector('#wakeVeil',{state:'detached'})
    await p.focus('#'+id)
    assert(await p.evaluate(id=>{
     const b=document.getElementById(id),dot=getComputedStyle(b,'::before')
     const r=b.getBoundingClientRect(),label=b.firstElementChild.getBoundingClientRect()
     const radius=parseFloat(dot.width)/2+parseFloat(dot.outlineWidth)+parseFloat(dot.outlineOffset)
     const x=r.left+r.width/2,y=r.top+r.height/2
     const gap=Math.hypot(Math.max(0,label.left-x,x-label.right),Math.max(0,label.top-y,y-label.bottom))-radius
     return b.matches(':focus-visible')&&getComputedStyle(b).outlineStyle==='none'&&
      dot.outlineStyle==='solid'&&gap>=1&&r.width===44&&r.height===44
    },id),'focus ring must clear the label for '+id)
   }
   await checkFocus('pin0')
   await p.keyboard.press('Escape')
   // Invert the actual displayed position, independent of button CSS or label placement.
   const check=async()=>assert.deepEqual(await p.evaluate(()=>{
    const bad=[],labels=[]
    const [w,i,j,k]=pose
    // Project the geographic north axis independently of the marker positions.
    if(Math.abs(2*(i*j-w*k))>1e-7||1-2*(i*i+k*k)<-1e-7)bad.push('tilted globe')
    for(const b of earth.querySelectorAll('button.pin:not(.stayPin):not([hidden])')){
     const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
     const [lat,lon]=pointFromScreen(x,y)||[]
     const [,,east,north]=data[+b.id.slice(3)]
     if(!(Math.abs(lat-north)<.35&&Math.abs(lon-east)<.35))bad.push([b.id,lat,lon,north,east])
     const label=b.firstElementChild.getBoundingClientRect()
     if(labels.some(o=>o.left<label.right&&label.left<o.right&&o.top<label.bottom&&label.top<o.bottom))bad.push('overlap '+b.id)
     labels.push(label)
     if(label.top>0&&label.bottom<innerHeight&&document.elementFromPoint(label.x+label.width/2,label.y+label.height/2)?.closest('button')!==b)bad.push('label '+b.id)
    }
    return bad
   }),[])
   await check()
   // Negative control: a vertically mirrored projection still has clickable buttons.
   await p.evaluate(()=>{pin0.style.top=(100-parseFloat(pin0.style.top))+'%'})
   await assert.rejects(check,/pin0/)
   await p.evaluate(()=>draw())
   await p.evaluate(()=>scrollTo(0,85))
   await check()
   await p.evaluate(()=>scrollTo(0,0))
   const box=await p.locator('#earth').boundingBox()
   const x=box.x+box.width/2,y=box.y+box.height/2
   await p.mouse.move(x,y);await p.mouse.down()
   await p.mouse.move(x-35,y+33,{steps:8})
   await p.waitForFunction(()=>!dragFrame)
   await check()
   await p.mouse.up()
   await p.waitForFunction(()=>!drag&&spinFrame===null)
   await check()
   await p.emulateMedia({reducedMotion:'reduce'})
   for(const dy of [2,-2]){
    const pole=await p.evaluate(dy=>{
     rotateGlobe(pose,0,dy,2*earth.clientWidth)
     rotateGlobe(pose,1,0,earth.clientWidth/3)
     draw()
     const r=earth.getBoundingClientRect()
     return pointFromScreen(r.x+r.width/2,r.y+r.height/2)[0]
    },dy)
    assert.equal(pole,Math.sign(dy)*90)
    await check()
   }
   await p.evaluate(()=>{pose=facing(105,43);draw()})
   await check()
   await p.evaluate(()=>showHome({lon:121.47,lat:31.23,index:1,night:1,weather:0,preview:true}))
   await check()
   assert(await p.evaluate(()=>{
    const r=pin2.getBoundingClientRect(),s=pin3.getBoundingClientRect()
    const hit=t=>document.elementFromPoint(22+r.x*(1-t)+s.x*t,22+r.y*(1-t)+s.y*t)?.closest('button')
    return hit(-.25)===pin2&&hit(1.25)===pin3
   }))
   await p.evaluate(()=>showHome({lon:120,lat:29,index:0,night:1,weather:0,restored:true}))
   await check()
   await checkFocus('pin3')
   await p.keyboard.press('Escape')
   for(const i of [2,3]){
    await p[width<500?'tap':'click']('#pin'+i+' span')
    await p.waitForFunction(i=>state?.[0]===i,i)
    await p.click('#back')
    await p.waitForFunction(()=>!state)
    await check()
   }
   await p.close()
   console.log('Pins OK',width)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

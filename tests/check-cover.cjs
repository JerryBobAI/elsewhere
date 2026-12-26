// Run only against the packed page, with an isolated browser profile.
const assert=require('node:assert/strict')
const {chromium,webkit}=require(process.env.PW||'playwright')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'else-cover-'))
const file=path.join(dir,'Elsewhere.html')
fs.copyFileSync('Elsewhere.html',file)
const cases=[
 [35.8682,85.5737,'mountain'],[48.85,2.35,'city'],[-3,-62,'forest'],
 [42,-93,'farm'],[22,15,'desert'],[47,108,'grass'],[47.8,-87,'lake'],
 [-90,0,'ice'],[0,180,'sea'],[0,-180,'sea'],[39.9,116.4,'city']
]
;(async()=>{
 const browser=await (process.env.ENGINE==='webkit'?webkit:chromium).launch()
 try{
  console.log(dir)
  for(const [width,height] of [[390,844],[1280,720],[320,568],[740,360]]){
   const p=await browser.newPage({offline:true,viewport:{width,height},hasTouch:width<800,reducedMotion:'reduce'})
   p.setDefaultTimeout(6000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   const click=sel=>width<800?p.tap(sel):p.click(sel)
   const shot=id=>p.screenshot({path:path.join(dir,width+id+'.png')})
   const val=fn=>p.evaluate(fn)
   await p.goto(pathToFileURL(file).href)
   await p.waitForFunction(()=>pixels&&still)
   assert.deepEqual(await p.evaluate(c=>c.map(([a,b])=>matchPoint(a,b)),cases),cases.map(c=>c[2]))
   assert(await val(()=>pointSites.every(([kind,,a,b])=>a===null||matchPoint(a,b)===kind)))
   assert(await val(()=>matchPoint(91,0)==='unknown'&&matchPoint(0,181)==='unknown'&&matchPoint(NaN,0)==='unknown'))
   assert(await val(()=>decodePoint(encodePoint([4,1,2,0,35.8682,85.5737,'unknown']))[6]==='mountain'))
   if(width===390){
    for(const [a,b,id] of cases){
     await p.evaluate(pair=>choosePoint(pair),[a,b])
     await p.waitForFunction(id=>pointMap.dataset.art===id+'0'&&bus?.key==='4-'+id,id)
     if(id==='city')assert(!/东京/.test(await p.innerText('#pointResult')))
     await click('#pointGo')
     await p.waitForFunction(id=>state?.[6]===id&&homeBase.dataset.art===id+'0',id)
     await click('#light')
     await p.waitForFunction(id=>homeBase.dataset.art===id+'1',id)
     await click('#back')
    }
   }
   await click('#pointEntry')
   await p.fill('#pointLat','35.8682')
   await p.fill('#pointLon','85.5737')
   await p.press('#pointLon','Enter')
   await p.waitForFunction(()=>pointMap.dataset.art==='mountain0')
   assert.match(await p.innerText('#pointMatch'),/高山.*山谷风声/)
   await shot('preview')
   await click('#pointGo')
   await click('#sky')
   await click('#heart')
   await click('#back')
   await p.reload()
   const marker='.memoryPin:not([hidden])'
   await p.waitForSelector(marker)
   await shot('map')
   assert(await val(()=>{
    const b=earth.querySelector('.memoryPin'),r=b.getBoundingClientRect()
    const [a,c]=pointFromScreen(r.x+22,r.y+22)
    return Math.abs(a-35.8682)<.1&&Math.abs(c-85.5737)<.1&&b.getAttribute('aria-label').includes('昆仑山脉')
   }))
   await val(()=>{pose=facing(-95,-36);draw()})
   assert.equal(await p.locator(marker).count(),0)
   await val(()=>{pose=facing(91);draw()})
   assert.equal(await p.innerText(marker+' span'),'昆仑山脉')
   await p.focus(marker);await p.keyboard.press('Enter')
   await p.waitForFunction(()=>state&&!box.open)
   assert.deepEqual(await val(()=>state),[4,0,1,0,35.8682,85.5737,'mountain'])
   await click('#back')
   await p.waitForFunction(()=>!box.open&&document.activeElement.classList.contains('memoryPin'))
   await click(marker+' span')
   assert.deepEqual(await val(()=>state),[4,0,1,0,35.8682,85.5737,'mountain'])
   await click('#light');await click('#heart');await click('#back')
   await click(marker)
   assert.equal(await p.locator('#savedList button').count(),2)
   await click('#savedList button:last-child')
   assert.equal(await val(()=>state[1]),1)
   await click('#heart');await click('#back')
   await click(marker)
   assert(await val(()=>state?.[2]===1&&!box.open))
   await click('#heart');await click('#back')
   assert.equal(await p.locator('.memoryPin').count(),0)
   assert(await val(()=>last&&!fav.length))
   await val(()=>{
    fav=[[0,1,1],[4,0,0,0,36.01,140.01,'city']]
    syncMemoryPins();draw()
   })
   await shot('pair')
   await click(marker)
   assert.equal(await p.locator('#savedList button').count(),2)
   await p.keyboard.press('Escape')
   await click('#pin0 span')
   await p.waitForFunction(()=>state?.[0]===0)
   assert.deepEqual(errors,[])
   console.log('Cover and saved globe pins OK',width)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

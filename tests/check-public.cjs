const {chromium}=require('./quiet-browser.js')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch()
 try{
  const errors=[]
  const page=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1280,height:800}})
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(6000)
  await page.goto(pathToFileURL('Elsewhere.html').href)
  await page.waitForFunction(()=>pixels&&lights)
  assert(await page.evaluate(()=>!profile.activeId&&!readerAsset&&!passengerAsset&&!glanceAsset&&!gestureAsset&&!porchAsset&&!girlAsset))
  // Derive expected blocks from the live scene catalogue, including whole
  // weather groups that might otherwise disappear from the manifest unnoticed.
  assert.deepEqual(await page.evaluate(async()=>{
   const actual=new Set([...document.querySelectorAll('script[type="image/webp"]')].map(el=>el.id))
   const failures=[]
   for(const id of weatherViews)for(const w of [1,2]){
    if(!plateWeather(id,w))continue
    for(const n of [0,1])for(const large of [false,true]){
     const block='weather-'+id+'-'+(n?'night':'day')+'-'+(w===1?'rain':'snow')+(large?'':'-small')
     // Procedural rain and snow share a base image. Check that the actual
     // resolver reuses a decodable embedded plate, without a separate block.
     if(layeredWeather.has(id)){
      const image=pointImage(id,n,large,w,'summer',null)
      await image.ready
      if(!image.naturalWidth||!image.src.startsWith('data:image/')||
         image!==pointImage(id,n,large,0,'summer',null))failures.push(block)
      continue
     }
     if(!actual.delete(block)||!weatherSource(id,n,large,w).startsWith('data:image/webp;base64,'))failures.push(block)
    }
   }
   for(const [group,views] of Object.entries({winter:winterViews,flowers:flowerViews}))for(const [id,pair] of Object.entries(views)){
    for(const night of [0,1])for(const size of [0,1]){
     const block=group+'-'+id+'-'+(night?'night':'day')+(size?'':'-small')
     if(!actual.delete(block)||pair[night][size]!=='#'+block||
        !document.getElementById(block)?.textContent.startsWith('data:image/webp;base64,'))failures.push(block)
    }
   }
   return [...failures,...actual]
  }),[])
  if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS})
  await page.click('#settings')
  await page.fill('#nick','Local demo')
  // Synthetic test object, never a user image.
  const png=await page.evaluate(()=>{
   const c=document.createElement('canvas')
   c.width=560;c.height=720
   c.getContext('2d').fillRect(80,65,380,565)
   return c.toDataURL().split(',')[1]
  })
  await page.setInputFiles('#actorFile',{name:'test.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
  await page.waitForFunction(()=>!saveProfile.disabled&&personName.value)
  await page.click('#saveProfile')
  await page.waitForFunction(()=>!box.open&&profile.actors[0])
  await page.reload()
  await page.waitForFunction(()=>profile.actors[0]&&profile.nickname==='Local demo')
  await page.click('#row0')
  assert(await page.isVisible('#companions'))
  await page.click('#back')
  await page.click('#row1')
  assert(!await page.isVisible('#companions'))
  assert.deepEqual(errors,[])
  console.log('Empty public defaults and local import OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

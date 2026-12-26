const {chromium}=require(process.env.PW||'playwright')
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

const pw=require(process.env.PW||'playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
;(async()=>{
 const engine=process.env.ENGINE||'chromium'
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'elsewhere-invite-'))
 const browser=await pw[engine].launch()
 try{
  const errors=[]
  async function open(file,width,height){
   const p=await browser.newPage({offline:true,viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
   p.setDefaultTimeout(15000)
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))})
   await p.goto(pathToFileURL(file).href)
   return p
  }
  async function send(p,id){
   await p.click('#invite')
   await p.waitForSelector('#download:enabled')
   const label=await p.innerText('#download')
   assert.match(label,/MiB/)
   if(process.env.SHOTS)await p.screenshot({path:path.join(dir,id+'-share.jpg')})
   const download=p.waitForEvent('download')
   await p.click('#download')
   const file=path.join(dir,id+'.html')
   await (await download).saveAs(file)
   const bytes=fs.statSync(file).size
   console.log(engine,id,bytes)
   assert(label.includes((bytes/1048576).toFixed(1)+' MiB'))
   // The personal pack is optional. Compare to the original shared plates,
   // not a fraction of a changing number of private costumes.
   const scenes='assets/images/scenes'
   const raw=fs.readdirSync(scenes).filter(f=>f.endsWith('.png'))
    .reduce((sum,f)=>sum+fs.statSync(path.join(scenes,f)).size,0)
   assert(bytes<raw,'Invitation must be smaller than the uncompressed source package')
   await p.close()
   return file
  }
  const from=await open('Elsewhere.html',1280,720)
  await from.click('#row0')
  await from.click('#windowToggle')
  await from.focus('#slide');await from.keyboard.press('End')
  let file=await send(from,'tokyo')
  for(const [id,width,height] of [[0,320,568],[1,390,844],[2,1280,720]]){
   const p=await open(file,width,height)
   await p.waitForFunction(()=>box.open&&box.querySelector('canvas')?.getContext('2d').getImageData(480,270,1,1).data[3])
   assert(await p.evaluate(()=>!bus&&!girlAsset&&!readerAsset&&!passengerAsset&&!porchAsset&&!glanceAsset&&!gestureAsset&&settingsButton.hidden&&box.scrollWidth<=box.clientWidth))
   if(process.env.SHOTS)await p.screenshot({path:path.join(dir,id+'-arrival.jpg')})
   assert(await p.evaluate(()=>{
    const bounds=selector=>box.querySelector(selector).getBoundingClientRect()
    const rect=bounds('canvas')
    return rect.top>=bounds('.closeDialog').bottom&&rect.bottom<=bounds('.arrival h3').top&&
     Math.abs(rect.width/rect.height-16/9)<.01
   }),'Keep the invitation image between the close button and message')
   await p.focus('#join');await p.keyboard.press('Enter')
   await p.waitForFunction(()=>bus&&audio.state==='running')
   assert.deepEqual(await p.evaluate(()=>state),[[0,1,1,100],[1,0,2],[2,0,0]][id])
   await p.click('#heart');await p.click('#back')
   await p.reload();await p.keyboard.press('Escape')
   await p.click('#saved');await p.click('#savedList .resume')
   assert(await p.evaluate(()=>String(state)===String(fav[0])))
   await p.click('#back')
   if(id===2){await p.close();break}
   await p.click('#row'+(id+1))
   file=await send(p,'reply'+id)
  }
  assert.deepEqual(errors,[])
 }finally{
  await browser.close()
  if(process.env.SHOTS)console.log(dir)
  else fs.rmSync(dir,{recursive:true,force:true})
 }
})().catch(e=>{console.error(e);process.exitCode=1})

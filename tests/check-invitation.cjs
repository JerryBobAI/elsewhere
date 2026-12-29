const pw=require('./quiet-browser.js')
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
  async function send(p,id,pass){
   await p.click('#invite')
   await p.waitForSelector('#download:enabled')
   const label=await p.innerText('#download')
   assert.match(label,/MiB/)
   if(process.env.SHOTS)await p.screenshot({path:path.join(dir,id+'-'+pass+'-share.jpg')})
   const download=p.waitForEvent('download')
   await p.click('#download')
   const file=path.join(dir,id+'-'+pass+'.html')
   await (await download).saveAs(file)
   const bytes=fs.statSync(file).size
   console.log(engine,id,pass,bytes)
   assert(label.includes((bytes/1048576).toFixed(1)+' MiB'))
   // Only the selected plates and recordings for this scene and season.
   const html=fs.readFileSync(file,'utf8')
   assert(!/coverRows=|pointCities=|id="earth"|id="settings"|profileStore|girlAsset=/.test(html))
   assert.equal((html.match(/data:audio\/mpeg;base64,(?=[A-Za-z0-9+/])/g)||[]).length,id===0?4:id===1?5:html.includes('"season":"summer"')?9:html.includes('"season":"spring"')?6:5)
   assert.equal((html.match(/data:image\/(?:webp|png|jpeg);base64,(?=[A-Za-z0-9+/])/g)||[]).length,2)
   assert(bytes<3*1048576)
   if(pass)await p.close()
   return file
  }
  const from=await open(process.argv[2]||require('./offline.js'),1280,720)
  for(const [id,width,height] of [[0,320,568],[1,390,844],[2,1280,720]]){
   await from.click('#row'+id)
   if(id===0){
    await from.click('#windowToggle')
    await from.focus('#slide');await from.keyboard.press('End')
   }
   let file=await send(from,id,0)
   await from.keyboard.press('Escape');await from.click('#back')
   const expected=[[0,1,1,100],[1,0,2],[2,0,0]][id]
   for(const pass of [0,1,2]){
    const p=await open(file,width,height)
    await p.waitForFunction(()=>box.open&&box.querySelector('canvas')?.getContext('2d').getImageData(480,270,1,1).data[3])
    assert(await p.evaluate(()=>!bus&&!readerAsset&&!document.querySelector('#settings,#earth')&&box.scrollWidth<=box.clientWidth))
    if(process.env.SHOTS)await p.screenshot({path:path.join(dir,id+'-arrival.jpg')})
    assert(await p.evaluate(()=>{
     const bounds=selector=>box.querySelector(selector).getBoundingClientRect()
     const rect=bounds('canvas')
     return rect.top>=bounds('.closeDialog').bottom&&rect.bottom<=bounds('.arrival h3').top&&
      Math.abs(rect.width/rect.height-16/9)<.01
    }),'Keep the invitation image between the close button and message')
    await p.focus('#join');await p.keyboard.press('Enter')
    await p.waitForFunction(()=>bus&&audio.state==='running')
    assert.deepEqual(await p.evaluate(()=>state),expected)
    assert(await p.evaluate(async()=>{await bus.ready;return !bus.failed&&bus.sources.length>0}))
    assert(await p.isHidden('#heart'))
    if(process.env.SHOTS&&!pass)await p.screenshot({path:path.join(dir,id+'-player.jpg')})
    await p.click('#soundToggle');await p.click('#play')
    assert(await p.evaluate(()=>muted&&!bus))
    await p.click('#play');await p.click('#soundToggle')
    if(pass===0){
     await p.click('#back');await p.keyboard.press('Escape')
     await p.click('#reopen');await p.click('#join')
     await p.click('#look:visible',{timeout:3000})
     await p.keyboard.press('i');await p.keyboard.press('Escape')
     assert(await p.evaluate(()=>!player.inert))
    }
    await p.click('#light');await p.click('#sky')
    expected[1]^=1;expected[2]=(expected[2]+1)%3
    if(!id&&!pass){
     await p.click('#windowToggle');await p.focus('#slide');await p.keyboard.press('Home')
     expected.length=3
    }
    assert.deepEqual(await p.evaluate(()=>state),expected)
    if(pass<2)file=await send(p,id,pass+1)
    else await p.close()
   }
  }
  await from.close()
  assert.deepEqual(errors,[])
 }finally{
  await browser.close()
  if(process.env.SHOTS)console.log(dir)
  else fs.rmSync(dir,{recursive:true,force:true})
 }
})().catch(e=>{console.error(e);process.exitCode=1})

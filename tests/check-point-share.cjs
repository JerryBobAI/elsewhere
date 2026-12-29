// Run the distributed product and its downloaded replies in separate offline profiles.
const pw=require('./quiet-browser.js')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
;(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'elsewhere-point-share-'))
 const browser=await pw[process.env.ENGINE||'chromium'].launch()
 const errors=[]
 console.log(dir)
 async function open(file,width,height,motion='reduce'){
  const p=await browser.newPage({offline:true,viewport:{width,height},reducedMotion:motion})
  p.setDefaultTimeout(15000)
  if(process.env.ENGINE==='webkit')p.setDefaultNavigationTimeout(60000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,180))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL(file).href)
  return p
 }
 async function exportFile(p,button,name){
  const wait=p.waitForEvent('download')
  await p.click(button)
  const download=await wait,file=path.join(dir,name)
  await download.saveAs(file)
  if(name!=='keep.jpg')assert(!download.suggestedFilename().includes(privateTitle))
  return file
 }
 async function send(p,name,code){
  await p.waitForSelector('#download:enabled')
  const file=await exportFile(p,'#download',name+'.html')
  const html=fs.readFileSync(file,'utf8')
  assert.equal(html.match(/^const ticket='([^']+)'$/m)?.[1],code)
  for(const secret of ['22.734567','110.345678','private-note-593','private-sig','private-nick']){
   assert(!html.includes(secret),'leaked '+secret)
  }
  assert(!/coverRows=|pointCities=|id="earth"|id="settings"|profileStore|girlAsset=|originalOutdoor=|girlOutdoor=|originalDeck=|girlDeck=|originalView=|girlView=|passengerAsset=/.test(html))
  return file
 }
 async function shot(p,name){
  if(process.env.SHOTS){
   await p.waitForTimeout(450)
   await p.screenshot({path:path.join(dir,name+'.jpg')})
  }
 }
 async function share(p){
  await p.click('#invite');await p.waitForSelector('#card:enabled')
  assert(await p.evaluate(()=>!film.hidden&&copy.hidden&&box.scrollWidth<=box.clientWidth+1))
 }
 const privateScene=[4,1,1,0,22.734567,110.345678]
 let privateTitle
 try{
  const p=await open(require('./offline.js'),1280,800)
  await p.evaluate(()=>{
   profile.signature='private-sig';profile.nickname='private-nick'
   const proto=CanvasRenderingContext2D.prototype,write=proto.fillText,draw=proto.drawImage
   proto.drawImage=function(...args){
    if(this.canvas.width===1200&&this.canvas.height===800)window.captions=[]
    return draw.apply(this,args)
   }
   proto.fillText=function(...args){
    if(this.canvas.width===1200&&this.canvas.height===800)window.captions.push(args[0])
    return write.apply(this,args)
   }
  })
  await p.click('#pointEntry')
  await p.fill('#pointLat',String(privateScene[4]));await p.fill('#pointLon',String(privateScene[5]))
  await p.press('#pointLon','Enter');await p.click('#pointGo:enabled')
  await p.click('#light');await p.click('#sky')
  const kind=await p.evaluate(()=>state[6])
  privateTitle=await p.innerText('#place')
  assert.deepEqual(await p.evaluate(()=>state),[...privateScene,kind])
  await share(p)
  const text=()=>p.evaluate(()=>captions.join(' '))
  const original=await p.getAttribute('.share img','src')
  assert.match(await text(),/22\.734567°N/);assert(!(await text()).includes('private-sig'))
  for(const [edition,name] of [['plainCard','keep.jpg'],['signedCard','send.jpg']]){
   await p.click('#'+edition)
   if(edition==='signedCard'){
    await p.fill('#cardNote','private-note-593')
    assert.match(await text(),/private-note-593 private-sig/)
    assert(!(await text()).includes(privateTitle)&&!(await text()).includes('°'))
    await shot(p,'desktop')
   }
   const file=await exportFile(p,'#card',name)
   const src=await p.getAttribute('.share img','src')
   assert.equal(fs.readFileSync(file).toString('base64'),src.split(',')[1])
   assert(await p.evaluate(async()=>{const im=box.querySelector('img');await im.decode();return im.naturalWidth===1200&&im.naturalHeight===800}))
  }
  await p.click('#plainCard');assert.equal(await p.getAttribute('.share img','src'),original)
  await p.click('#signedCard')
  await p.click('#writeName')
  const rect=await p.locator('#ink').boundingBox()
  await p.mouse.move(rect.x+12,rect.y+15);await p.mouse.down()
  await p.mouse.move(rect.x+40,rect.y+28);await p.mouse.up()
  assert(!(await text()).includes('private-sig'))
  let file=await send(p,'invitation','g1-'+kind+'-11')
  await p.keyboard.press('Escape');await p.click('#back')
  assert(await p.evaluate(()=>['g1-city-20','g1-__proto__-00','g1-bogus-00','g1-ice-13','g1-city-00-12','400'].every(v=>!readInvitation(v))))
  await p.evaluate(()=>{profile.signature=''})
  for(const id of await p.evaluate(()=>pointSites.map(site=>site[0]))){
   for(const night of [0,1]){
    await p.evaluate(([id,n])=>enter([4,n,0,0,22.734567,110.345678,id],pointEntry),[id,night])
    await share(p)
    await p.click('#signedCard')
    assert(!(await text()).includes('°'))
    if(!night){
     const path=await send(p,id,'g1-'+id+'-00')
     const r=await open(path,390,844)
     await r.click('#join')
     await r.waitForFunction(()=>bus&&audio.state==='running')
     assert.deepEqual(await r.evaluate(()=>state),[4,0,0,0,null,null,id])
     assert(await r.evaluate(async()=>{
      await bus.ready
      if(state[6]==='unknown')return !media.audio&&!media.art
      const keys=studyTracks(media.plan,true)
      return !!bus.study&&media.plan.kind===state[6]&&media.art.length===2&&
       keys.length===Object.keys(media.audio).length&&keys.every(k=>media.audio[k].startsWith('data:audio/'))
     }),'Missing or unrelated scene resources for '+id)
     await r.click('#light');await r.click('#sky')
     if(id!=='unknown')await r.waitForFunction(()=>homeBase.dataset.art===state[6]+'1')
     assert.deepEqual(await r.evaluate(()=>state.slice(1,3)),[1,id==='ice'?2:1])
     console.log(id,fs.statSync(path).size)
     await r.close()
    }
    if(process.env.SHOTS)fs.writeFileSync(path.join(dir,id+night+'.jpg'),Buffer.from((await p.getAttribute('.share img','src')).split(',')[1],'base64'))
    await p.keyboard.press('Escape');await p.click('#back')
   }
  }
  await p.close()
  for(const pass of [0,1]){
   const r=await open(file,pass?390:320,pass?844:568,pass?'reduce':'no-preference')
   await r.waitForSelector('#join')
   await r.waitForFunction(()=>box.querySelector('canvas').getContext('2d').getImageData(480,270,1,1).data[3])
   assert(await r.evaluate(()=>!bus&&!readerAsset&&!document.querySelector("#settings")&&box.scrollWidth<=box.clientWidth+1))
   await shot(r,'arrival'+pass)
   await r.focus('#join');await r.keyboard.press('Enter')
   await r.waitForFunction(()=>state&&!trip&&audio.state==='running'&&bus)
   assert.deepEqual(await r.evaluate(()=>state),[4,1,pass?2:1,0,null,null,kind])
   const onset=await r.evaluate(async()=>{
    const output=bus,meter=audio.createAnalyser(),signal=new Float32Array(meter.fftSize)
    const start=performance.now()
    output.connect(meter)
    try{
     while(performance.now()-start<3000){
      await new Promise(resolve=>setTimeout(resolve,60))
      meter.getFloatTimeDomainData(signal)
      if(output===bus&&signal.some(n=>Math.abs(n)>.00001))return performance.now()-start
     }
     return null
    }finally{output.disconnect(meter)}
   })
   console.log('Received audio probe ms',pass,onset)
   assert(onset!==null,'No output from received soundscape')
   assert(await r.evaluate(()=>heart.hidden&&!document.querySelector("#earth")&&bus.key==='4-'+state[6]&&!credit.textContent.includes('°')))
   await r.click('#sky')
   await share(r);await r.click('#signedCard')
   await shot(r,'mobile'+pass)
   if(!pass)file=await send(r,'reply','g1-'+kind+'-12')
   await r.keyboard.press('Escape');await r.click('#back')
   await r.waitForFunction(()=>!state&&!trip)
   assert(await r.evaluate(()=>!localStorage.getItem('elselast')))
   // Same invitation and light, but restore the sender's weather, not the
   // last weather chosen by the recipient before returning to the letter.
   await r.click('#join')
   await r.waitForFunction(()=>state&&bus&&!trip)
   assert(await r.evaluate(()=>pointDraws.has(homeBase)),'missing plate on reopen')
   await r.waitForFunction(()=>pointDraws.get(homeBase)?.crop)
   assert.deepEqual(await r.evaluate(()=>[state[2],pointDraws.get(homeBase).night]),[pass?2:1,1])
   await r.close()
  }
  assert.deepEqual(errors,[])
  console.log('Point JPG, all environments, private invitation and independent return trip passed')
 }finally{
  await browser.close()
  if(!process.env.SHOTS)fs.rmSync(dir,{force:true,recursive:true})
 }
})().catch(e=>{console.error(String(e).slice(0,400),e.stack?.slice(-300));process.exitCode=1})

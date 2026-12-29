// Run only against the packed page, with an isolated browser profile.
const assert=require('node:assert/strict')
const {chromium,webkit}=require('./quiet-browser.js')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'else-cover-'))
const file=path.join(dir,'Elsewhere.html')
fs.copyFileSync(process.argv[2]||require('./offline.js'),file)
process.on('exit',()=>fs.rmSync(file,{force:true}))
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
    // Compare every decoded byte, including mixed city cells and empty rows.
    const original=fs.readFileSync('src/scenes/cover.js','utf8')
    const rows=Array.from(original.matchAll(/^"([^"]*)",$/gm),m=>m[1])
    assert.equal(rows.length,10800+720)
    const mismatch=await p.evaluate(expected=>{
     for(let y=0;y<4320;y++){
      const row=coverRow(y)
      if(!row||btoa(row.bytes)!==expected[y]||btoa(row.urban)!==expected[4320+y])return y
     }
     for(let y=0;y<2160;y++){
      if(altitudeRows[y]!==expected[8640+y])return 4320+y
      const bytes=atob(altitudeRows[y])
      let width=0
      for(let i=0;i<bytes.length;i++){
       const run=bytes.charCodeAt(i)
       width+=run<240?1+(run>>4):bytes.charCodeAt(++i)+256*bytes.charCodeAt(++i)
      }
      if(width!==4320)return 4320+y
     }
     for(let y=0;y<720;y++){
      if(climateRows[y]!==expected[10800+y])return 6480+y
      const bytes=atob(climateRows[y])
      let width=0,i=0
      while(i<bytes.length){
       const run=bytes.charCodeAt(i)
       width+=run||bytes.charCodeAt(i+1)
       i+=run?4:2
      }
      if(i!==bytes.length||width!==1440)return 6480+y
     }
     return -1
    },rows)
    assert.equal(mismatch,-1,'Packed geography differs at latitude row '+mismatch)
    assert(await val(()=>coverCache.size===16))
    for(const [a,b,id] of cases){
     await p.evaluate(pair=>choosePoint(pair),[a,b])
     await p.waitForFunction(([id,key])=>pointMap.dataset.art===id+'0'&&bus?.key===key,
      [id,await p.evaluate(([x,y,k])=>pointKey([4,0,0,0,x,y,k]),[a,b,id])])
     if(id==='city')assert(!/东京/.test(await p.innerText('#pointResult')))
     await click('#pointGo')
     await p.waitForFunction(id=>state?.[6]===id&&homeBase.dataset.art===id+'0',id)
     await click('#light')
     await p.waitForFunction(id=>homeBase.dataset.art===id+'1',id)
     await click('#back')
    }
   }
   if(width===390||width===1280){
    assert.deepEqual(await val(()=>{
     const ref=pointReference([4,0,0,0,-24.5863,21.4745,'grass'])
     return [matchPoint(-24.5863,21.4745),ref[0],previewEnvironment('lake',ref),
      previewEnvironment('farm',ref),previewEnvironment('city',ref),
      previewEnvironment('grass',[ref[0],'']),previewEnvironment('grass',['草原','','region'])]
    }),['grass','喀拉哈里沙漠','lake','farm','city','grass','grass'])
    await val(()=>choosePoint([-24.5863,21.4745]))
    await p.waitForFunction(()=>pointMap.dataset.look==='sandveld'&&!pointGo.disabled)
    assert.match(await p.innerText('#pointMatch'),/荒漠.*灌丛与沙地风/)
    await shot('kalahari')
    await click('#matchInfo')
    assert.match(await p.innerText('#matchBasis'),/灌丛.*沙漠/)
    await click('#pointGo')
    await p.waitForFunction(()=>!trip&&homeBase.dataset.look==='sandveld')
    assert(await val(()=>state[6]==='desert'&&decodePoint(encodePoint(state))[6]==='desert'&&
     pointSoundPlan(state).beds.includes('dunes')))
    await click('#heart')
    await click('#back')
    await p.reload()
    await click('#saved')
    await click('#savedList button:has-text("喀拉哈里沙漠")')
    await p.waitForFunction(()=>!trip&&homeBase.dataset.look==='sandveld')
    assert.deepEqual(await val(()=>state.slice(4,7)),[-24.5863,21.4745,'desert'])
    await click('#heart')
    await click('#back')
   }
   await click('#pointEntry')
   await p.fill('#pointLat','35.8682')
   await p.fill('#pointLon','85.5737')
   await p.press('#pointLon','Enter')
   await p.waitForFunction(()=>pointMap.dataset.art==='mountain0'&&pointMap.dataset.look==='alpine')
   assert.match(await p.innerText('#pointMatch'),/高山.*碎石径与山风/)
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

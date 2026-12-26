const {chromium}=require(process.env.PW||'playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')

;(async()=>{
 const browser=await chromium.launch()
 try{
  const p=await browser.newPage({offline:true,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(5000)
  await p.goto(pathToFileURL('Elsewhere.html').href)
  // Compare with an unlabelled JPG of the same frozen frame, outside text.
  await p.evaluate(()=>{
   const original=snapshot
   snapshot=function(ctx,...args){
    original(ctx,...args)
    if(ctx.canvas.width===1200)window.beforeLabels=ctx.canvas.toDataURL('image/jpeg',.95)
   }
  })
  const click=id=>p.click('#'+id)
  const preview=()=>p.evaluate(async()=>{
   const img=box.querySelector('img')
   await img.decode()
   if(img.naturalWidth!==1200||img.naturalHeight!==800)throw Error('Wrong dimensions')
   return img.src.split(',')[1]
  })
  async function checkDownload(label,file){
   const data=await preview(),pending=p.waitForEvent('download')
   await click('card')
   const download=await pending
   assert(download.suggestedFilename().endsWith(label+'.jpg'))
   const bytes=fs.readFileSync(await download.path())
   assert(bytes.equals(Buffer.from(data,'base64')))
   if(process.env.CARD_SAMPLES)fs.writeFileSync(path.join(process.env.CARD_SAMPLES,file+'.jpg'),bytes)
   return data
  }
  for(const i of [0,1,2]){
   await click('row'+i)
   for(const j of [0,1]){
    const [width,height]=[[1366,860],[390,844],[740,360],[320,568],[1024,768],[390,844]][2*i+j]
    await p.setViewportSize({width,height})
    if(j)await click('light')
    await click('invite')
    assert.equal(await p.inputValue('#senderName'),'')
    const plain=await checkDownload('收藏版',i+'-'+j+'-plain')
    await p.focus('#signedCard');await p.keyboard.press('Enter')
    const note=await preview()
    assert(note!==plain)
    await p.fill('#senderName','小舟')
    const signed=await checkDownload('分享版',i+'-'+j+'-signed')
    assert(signed!==note)
    assert(await p.evaluate(async()=>{
     const original=new Image();original.src=window.beforeLabels;await original.decode()
     const c=document.createElement('canvas');c.width=1200;c.height=800
     const ctx=c.getContext('2d',{willReadFrequently:true})
     function region(img){
      ctx.drawImage(img,0,0)
      return [[0,0,480,32],[400,32,128,200],[0,208,480,96],[0,512,1200,64],[320,576,560,224]]
       .map(rect=>ctx.getImageData(...rect).data)
     }
     const before=region(original),after=region(box.querySelector('img'))
     return before.every((bytes,k)=>bytes.every((v,i)=>v===after[k][i]))
    }),'no backdrop or glow beyond caption bounds')
    assert(await p.evaluate(()=>box.scrollWidth<=box.clientWidth&&
     [...box.querySelectorAll('.options,figure')].every(el=>el.scrollWidth<=el.clientWidth+1)))
    await click('writeName')
    const {x,y}=await p.locator('#ink').boundingBox()
    await p.mouse.move(x+15,y+24);await p.mouse.down()
    await p.mouse.move(x+84,y+12,{steps:10});await p.mouse.up()
    const ink=await preview()
    assert(ink!==note&&ink!==signed)
    await click('clearName');assert(await preview()===note)
    await click('writeName');assert(await preview()===signed)
    await click('plainCard');assert(await preview()===plain)
    await p.keyboard.press('Escape')
   }
   await click('back')
  }
  assert.deepEqual(errors,[])
  console.log('Postcards passed: 3 scenes × 2 light settings × 2 JPG editions')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

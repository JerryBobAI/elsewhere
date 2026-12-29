// Exercise a same-origin Pages build and a separate, anonymous media origin.
const {chromium}=require('./quiet-browser.js')
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'elsewhere-web-'))
const mime={mp4:'video/mp4',m4s:'video/iso.segment',jpg:'image/jpeg',js:'text/javascript',html:'text/html',css:'text/css',mp3:'audio/mpeg',webp:'image/webp',png:'image/png',svg:'image/svg+xml',json:'application/json'}
const servers=[]
async function serve(root,prefix='/'){
 const base=path.resolve(root)
 const server=http.createServer((req,res)=>{
  const route=new URL(req.url,'http://localhost').pathname
  const file=path.resolve(base,route.slice(prefix.length)||'index.html')
  if(!route.startsWith(prefix)||!file.startsWith(base+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
   res.writeHead(404);res.end();return
  }
  res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)]||'application/octet-stream',
   'Cache-Control':'public, max-age=300','Access-Control-Allow-Origin':'*'})
  fs.createReadStream(file).pipe(res)
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 servers.push(server)
 return 'http://127.0.0.1:'+server.address().port+prefix
}
async function check(browser,separate){
 const output=separate?tmp:'dist'
 let media
 if(separate){
  media=await serve(path.join(output,'media'),'/public/')
  execFileSync(process.env.PYTHON||'python3',['-B','scripts/build_web.py','--output',output],
   {env:{...process.env,ASSET_BASE_URL:media}})
  assert(!fs.existsSync(path.join(output,'web/assets')))
 }
 const site=await serve(path.join(output,'web'))
 media??=site+'assets/'
 const p=await browser.newPage({viewport:separate?{width:390,height:844}:{width:1280,height:720},reducedMotion:'reduce'})
 await p.addInitScript(()=>{Date.now=()=>Date.UTC(2026,6,15,4)})
 p.setDefaultTimeout(20000)
 const errors=[],requests=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 await p.goto(site)
 await p.waitForFunction(()=>pixels&&lights&&still)
 const first=requests.slice()
 assert.equal(first.filter(url=>url.startsWith(media+'previews/')).length,5)
 assert(!first.some(url=>/\/(scenes\/[^/]+\.(png|webp)|audio\/|weather\/|points\/|vistas\/|regional\/|rooms\/|winter\/|recipient.json|Elsewhere.html)/.test(url)),first)
 assert(!first.some(url=>url.includes('/film/')))
 assert(!first.some(url=>url.includes('/images/globe/')||url.includes('fjord-cushion')))
 assert(await p.evaluate(()=>!profile.activeId&&!girlAsset&&!readerAsset&&!images.some(i=>i.src)))
 const bytes=await p.evaluate(()=>performance.getEntriesByType('resource').reduce((n,e)=>n+e.encodedBodySize,performance.getEntriesByType('navigation')[0].encodedBodySize))
 console.log(separate?'cross-origin':'same-origin',first.length,'initial requests',bytes,'visible response bytes')
 if(await p.isVisible('#wakeGuide'))await p.click('#wakeGuide')
 await p.waitForSelector('#wakeVeil',{state:'detached'})
 await p.mouse.move(0,0)
 if(process.env.WEB_SHOTS)await p.screenshot({path:path.join(process.env.WEB_SHOTS,'web-'+separate+'.png')})
 await p.click('#row0')
 await p.waitForFunction(()=>!trip&&state?.[0]===0&&plate(state).naturalWidth>0)
 assert(requests.includes(media+'images/scenes/tokyo-night.webp'))
 assert(!requests.some(url=>url.includes('/scenes/tokyo-day.')||url.includes('/scenes/fjord-')))
 await p.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/rain.mp3')))
 await p.click('#invite')
 await p.waitForSelector('#download:enabled')
 await p.waitForSelector('#card:enabled')
 assert(requests.includes(site+'recipient.json'))
 const card=p.waitForEvent('download')
 await p.click('#card')
 const jpg=await (await card).path()
 assert(fs.readFileSync(jpg).subarray(0,2).equals(Buffer.from([255,216])))
 const waiting=p.waitForEvent('download')
 await p.click('#download')
 const invitation=path.join(tmp,'invite-'+separate+'.html')
 await (await waiting).saveAs(invitation)
 const html=fs.readFileSync(invitation,'utf8')
 assert(!html.includes(media)&&!html.includes(site)&&!html.includes('profileStore'))
 const recipient=await browser.newPage({offline:true,reducedMotion:'reduce'})
 recipient.on('pageerror',e=>errors.push(e.message))
 await recipient.goto(pathToFileURL(invitation).href)
 await recipient.click('#join')
 await recipient.waitForFunction(()=>!!state&&plate(state).naturalWidth>0)
 await recipient.close()
 await p.keyboard.press('Escape')
 await p.click('#back')
 await p.waitForFunction(()=>!state&&!trip)
 await p.evaluate(()=>enter([4,0,1,0,43.4,11.3,'farm'],pointEntry))
 await p.waitForFunction(()=>!trip&&homeBase.dataset.look==='wheat'&&pointDraws.get(homeBase)?.crop)
 await p.waitForFunction(()=>pointImages.get('wheat0-1-full')?.naturalWidth>0)
 assert(requests.includes(media+'images/weather/wheat-day-rain.webp'))
 assert(!requests.some(url=>url.includes('/weather/')&&!url.includes('wheat-day-rain')))
 assert(await p.evaluate(()=>homeBase.toDataURL().length>5000))
 // Both hosting modes must serve the real window views and winter substitutions.
 for(const id of ['seaRoom','hillRoom','streetRoom','kyotoEngawa','suzhouGallery','singaporeArcade']){
  const winter=['kyotoEngawa','suzhouGallery'].includes(id)
  const sources=await p.evaluate(async({id,winter})=>{
   const urls=[]
   for(const season of winter?['summer','winter']:['summer']){
    const image=pointImage(id,1,true,1,season)
    await image.ready
    if(!image.naturalWidth)throw Error('Missing '+id+' '+season)
    urls.push(image.src)
   }
   return urls
  },{id,winter})
  assert.deepEqual(sources,(winter?['rooms','winter']:['rooms']).map(dir=>media+'images/'+dir+'/'+id+'-night.webp'))
 }
 await p.click('#back')
 await p.waitForFunction(()=>!state&&!trip)
 await p.click('#row0')
 await p.waitForFunction(()=>!trip&&state?.[0]===0&&plate(state).naturalWidth>0)
 assert(!requests.some(url=>url.includes('Elsewhere.html')||!url.startsWith(site)&&!url.startsWith(media)))
 await p.click('#back')
 await p.waitForFunction(()=>!state&&!trip)
 await p.click('#homeJourney')
 await p.waitForFunction(()=>{
  const v=document.querySelector('.journeyPreview>video')
  return v?.readyState>=2&&Math.abs(v.duration-45)<.2
 })
 assert.equal(new Set(requests.filter(u=>u.startsWith(media+'film/')&&u.endsWith('.m4s'))).size,10)
 await p.locator('.shotSwap').first().focus()
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>document.querySelector('.motionFeed')?.currentTime>.1)
 assert(await p.locator('.scenePicker canvas').first().evaluate(c=>c.toDataURL().length>5000))
 await p.keyboard.press('Escape')
 await p.keyboard.press('Escape')
 await p.waitForFunction(()=>!box.open)
 await p.click('#dreamTitle')
 await p.click('#dreamAll')
 await p.click('#stayGrid [data-stay=amalfi]')
 await p.waitForFunction(()=>player.residence&&!trip)
 assert(await p.evaluate(()=>homeBase.toDataURL().length>5000))
 assert(requests.some(u=>u.startsWith(media+'images/manor/')))
 assert.deepEqual(errors,[])
 console.log('45s movie, picker and residence OK')
 await p.close()
}
;(async()=>{
 const browser=await chromium.launch()
 try{for(const separate of [false,true])await check(browser,separate)}
 finally{await browser.close();for(const server of servers)server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

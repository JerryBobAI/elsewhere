// Keep the real audio graph and its probes running. Only the final connection
// to the speakers is silent. Never load this helper in the product itself.
const pw=require(process.env.PW||'playwright')

function silenceOutput(){
 const proto=globalThis.AudioContext?.prototype
 if(!proto||Object.hasOwn(proto,'__elsewhereQuiet'))return
 const sinks=new WeakMap()
 const parent=Object.getPrototypeOf(proto)
 const destination=Object.getOwnPropertyDescriptor(proto,'destination')?.get
  ||Object.getOwnPropertyDescriptor(parent,'destination').get
 Object.defineProperty(proto,'destination',{configurable:true,get(){
  if(!sinks.has(this)){
   const silent=this.createGain()
   silent.gain.value=0
   // Meter hooks may read ctx.destination again during connect().
   sinks.set(this,silent)
   silent.connect(destination.call(this))
  }
  // Stable identity matters for disconnect(destination) and sleep timers.
  return sinks.get(this)
 }})
 Object.defineProperty(proto,'__elsewhereQuiet',{value:true})
}

function engine(type){
 return {async launch(options={}){
  const browser=await type.launch(options)
  if(process.env.ELSEWHERE_TEST_AUDIO==='1')return browser
  const configured=new WeakSet()
  // Cover both browser.newPage() and explicit multi-page contexts, including
  // their child frames and popups, before any application code runs.
  for(const method of ['newContext','newPage']){
   const create=browser[method].bind(browser)
   browser[method]=async options=>{
    const result=await create(options)
    const context=method==='newPage'?result.context():result
    if(!configured.has(context)){
     await context.addInitScript(silenceOutput)
     configured.add(context)
    }
    return result
   }
  }
  return browser
 }}
}
module.exports={chromium:engine(pw.chromium),webkit:engine(pw.webkit),firefox:engine(pw.firefox)}

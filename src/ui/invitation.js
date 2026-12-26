// Only the pristine boot document is eligible for sharing. Never serialize live forms.
// A shared soundscape has no geographic position. Only these preset names
// and the two public controls may cross the offline invitation boundary.
const soundscapeCards={
 city:['城市灯影','想和你听一会儿远处的车声。','#ffdaaa'],
 forest:['林间小径','风穿过树梢，想让你也听见。','#d6f2c3'],
 farm:['田野时光','在田埂边，陪我坐一会儿吧。','#ffe6a1'],
 sea:['远洋航迹','送你一阵海风。','#c7eeff'],
 ice:['冰原回声','想和你看看冰面上的光。','#d1eeff'],
 mountain:['山间远眺','把山谷里的风捎给你。','#ffe4c7'],
 grass:['草浪之间','等风经过这一片草地。','#e5f8b8'],
 desert:['沙丘远影','想和你听风掠过沙丘。','#ffdeae'],
 lake:['湖畔微澜','陪我看一会儿湖面的涟漪吧。','#bdeeee'],
 unknown:['远方来风','有一阵风，想和你一起听。','#def1ff']
}
const unlocated=s=>s?.[0]===4&&s[4]===null&&s[5]===null
function invitationCode(scene){
 const [id,n,w,open,,,kind]=scene
 if(id!==4)return scene.slice(0,3).join('')+(open?'-'+open:'')
 if(!Object.hasOwn(soundscapeCards,kind)||![0,1].includes(n)||![0,1,2].includes(w))throw Error('Invalid soundscape')
 return 'g1-'+kind+'-'+n+w
}
function readInvitation(code){
 const point=/^g1-([a-z]+)-([01])([012])$/.exec(code)
 if(point&&Object.hasOwn(soundscapeCards,point[1]))return [4,+point[2],+point[3],0,null,null,point[1]]
 if(!/^[012][01][012](-([1-9][0-9]?|100))?$/.test(code))return
 const scene=[...code.slice(0,3)].map(Number)
 if(!scene[0]&&code.includes('-'))scene.push(Number(code.slice(4)))
 return scene
}
let portableCopy
async function portableInvitation(){
 let html=source
 if(!files[0].startsWith('data:')){
  const response=await fetch('../Elsewhere.html')
  if(!response.ok)throw Error('Missing offline build')
  html=await response.text()
 }
 html=html.replace(/^const personalEdition=true$/m,'const personalEdition=false')
 let stripped=0
 html=html.replace(/^const (reader|glance|gesture|passenger|porch|girl)Asset="[^"]*"$/gm,(_,id)=>{
  stripped++
  return 'const '+id+'Asset=""'
 })
 if(stripped!==6||!/^const ticket=.{1,40}$/m.test(html))throw Error('Unexpected invitation format')
 // Keep alpha and original dimensions. Already compressed images survive forwarding intact.
 const chunks=[]
 let cursor=0
 for(const match of html.matchAll(/data:image\/png;base64,[A-Za-z0-9+/=]+/g)){
  const url=match[0]
  if(url.length<100000)continue
  const image=new Image()
  image.src=url
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=image.naturalWidth;canvas.height=image.naturalHeight
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  let encoded=canvas.toDataURL('image/webp',.91)
  if(encoded.startsWith('data:image/png')){
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
   let opaque=true
   for(let k=3;k<pixels.length;k+=4)if(pixels[k]!==255){opaque=false;break}
   if(opaque)encoded=canvas.toDataURL('image/jpeg',.93)
  }
  canvas.width=0
  chunks.push(html.slice(cursor,match.index),encoded.length>100&&encoded.length<url.length?encoded:url)
  cursor=match.index+url.length
  await new Promise(resolve=>setTimeout(resolve,0))
 }
 return chunks.join('')+html.slice(cursor)
}
function prepareInvitation(scene){
 const button=$('download'),label=button.querySelector('strong'),detail=button.querySelector('span')
 const code=invitationCode(scene)
 const filename='Elsewhere-'+(scene[0]===4?soundscapeCards[scene[6]][0]:place.textContent)+'.html'
 async function prepare(){
  button.disabled=true
  label.textContent='正在准备互动邀请…'
  try{
   portableCopy??=portableInvitation()
   const html=await portableCopy
   if(!button.isConnected)return
   const file=new Blob([html.replace(/^const ticket=.{1,40}$/m,"const ticket='"+code+"'")],{type:'text/html'})
   label.textContent='下载互动邀请'
   detail.textContent='HTML · '+(file.size/1048576).toFixed(1)+' MiB · 电脑打开，听声换景'
   button.onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(file);a.download=filename;a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   }
  }catch{
   portableCopy=null
   label.textContent='重试生成邀请'
   detail.textContent='生成失败，请从本机完整版重试'
   button.onclick=prepare
  }finally{button.disabled=false}
 }
 prepare()
}
function receiveInvitation(scene){
 const card=soundscapeCards[scene[6]]
 const [i,n,w]=scene
 const here=card?card[0]:['东京','峡湾木屋','江南'][i]
 const invitation=card?card[1]:[
  ['陪我在东京看电车吧。','一起在东京窗边听雨吧。','一起看雪落在东京吧。'],
  ['来峡湾烤会儿火吧。','来炉边一起听雨吧。','来峡湾，围着炉火看雪吧。'],
  [n?'陪我在江南看萤火吧。':'陪我在廊下听蝉吧。','来江南，听雨落在屋檐上。','一起在江南廊下看雪吧。']
 ][i][w]
 const moment=['白昼','夜晚'][n]+' · '+['晴朗','雨天','雪天'][w]+(i?'':' · 开窗 '+(scene[3]||0)+'%')
 dialog('来自别处的邀请',`<div class="arrival">
  <canvas width="960" height="540" aria-label="${here}，${moment}"></canvas>
  <h3>${invitation}</h3>
  <p>${here} · ${moment}</p>
  <button id="join">一起听 →</button>
  <small>${card?'只分享声景，未附地点。':'点开后各自播放。'}换个天气，也可以回寄给我。</small>
 </div>`)
 drawSavedPreview(box.querySelector('canvas'),scene)
 $('join').onclick=()=>enter(scene,card?$('pointEntry'):$('row'+i))
}

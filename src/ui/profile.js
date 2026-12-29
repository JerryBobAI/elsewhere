// Only the personal edition reads this store. Never serialize it into invitations.
// Stable IDs decouple saved artwork from the order of destinations on the globe.
const basicPack=['tokyo-window-v1','fjord-reading-v1','jiangnan-fan-v1']
const girlAsset=""
const personalEdition=true
const presets=[]
function availablePresets(){return []}
async function personFrames(person){
 if(!person)return [null,null,null]
 return Promise.all(basicPack.map((id,i)=>{
  const actor=person.artwork[id]
  return actor?loadActor(actor,i):null
 }))
}
function serializeActors(actors,previous={}){
 const artwork={...previous}
 actors.forEach((a,i)=>{
  if(a)artwork[basicPack[i]]={files:a.files,still:a.still}
  else delete artwork[basicPack[i]]
 })
 return artwork
}
let profile={people:[],activeId:null,nickname:'',signature:'',script:null,actors:[null,null,null]}
const settingsButton=$('settings')
function profileStore(value){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('Elsewhere-personal',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('profiles')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('profiles',value?'readwrite':'readonly')
   const store=tx.objectStore('profiles')
   const op=value?store.put(value,location.pathname):store.get(location.pathname)
   tx.oncomplete=()=>resolve(op.result)
   tx.onabort=()=>reject(tx.error)
   db.close()
  }
 })
}
function showProfile(){
 settingsButton.title=profile.nickname?profile.nickname+' · 设置':'设置'
 if(state)paint()
}
async function loadProfile(){
 if(!personalEdition){settingsButton.hidden=true;return}
 try{
  const saved=await profileStore()
  if(saved){
   // Migrate the previous single-character profile without replacing either preset.
   const people=saved.people??(Object.keys(saved.artwork||{}).length?
    [{id:'legacy',name:'我的人物',artwork:saved.artwork}]:[])
   const activeId=saved.activeId??people[0]?.id
   const roster=[...availablePresets(saved.presetNames),...people]
   const selected=roster.find(p=>p.id===activeId)||roster[0]
   profile={...saved,people,activeId:selected?.id??null,actors:await personFrames(selected)}
  }
 }catch{settingsButton.dataset.temporary='true'}
 showProfile()
}
const poseTips=['抱膝坐，向右转约 45° 看窗外','盘腿读书，正面坐姿','面向右侧坐在椅上，双脚垂下']
const atlasFiles=['tokyo-passenger.png','fjord-reader.png、fjord-glance.png、fjord-gesture.png','jiangnan-porch.png']
async function decodePose(file){
 if(file.size>12*1024*1024)throw Error('每张 PNG 请控制在 12 MB 以内。')
 const info=new DataView(await file.slice(0,24).arrayBuffer())
 if(info.byteLength<24||info.getUint32(0)!==0x89504e47||info.getUint32(4)!==0x0d0a1a0a)throw Error('请选择透明背景的 PNG 图片。')
 if(Math.max(info.getUint32(16),info.getUint32(20))>4096)throw Error('图片长边请控制在 4096 像素以内。')
 const image=new Image(),url=URL.createObjectURL(file)
 try{image.src=url;await image.decode();return image}
 catch{throw Error('图片无法读取，请换一张 PNG。')}
 finally{URL.revokeObjectURL(url)}
}
function poseBounds(ctx,x,y,w,h){
 const data=ctx.getImageData(x,y,w,h).data
 let left=w,top=h,right=-1,bottom=-1,transparent=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const alpha=data[(j*w+i)*4+3]
  if(alpha<16)transparent++
  if(alpha<64)continue
  left=Math.min(i,left);top=Math.min(j,top);right=Math.max(right,i);bottom=Math.max(bottom,j)
 }
 if(transparent<w*h*.08||right-left<12||bottom-top<16)throw Error('请检查透明背景和人物轮廓，图集的每一格都需要人物。')
 return [left,top,right-left+1,bottom-top+1]
}
// Register poses against the lower body, so a raised hand or ponytail
// doesn't shift the sitting position. Keep all opaque pixels in the cell.
function actorAnchor(ctx,x,y,scene){
 const [l,t,w,h]=poseBounds(ctx,x,y,627,627)
 const strip=ctx.getImageData(x,y+t+Math.floor(h*(scene===2?.72:.84)),627,Math.ceil(h*.08)).data
 let sum=0,count=0
 for(let k=3;k<strip.length;k+=4)if(strip[k]>128){sum+=(k>>2)%627;count++}
 const cx=count?sum/count:l+w/2
 // Sample the lower edge behind the knees, excluding hanging legs and hair.
 if(scene===2){
  const mask=ctx.getImageData(x,y,627,627).data,edge=[]
  const end=t+Math.floor(h*.9)
  for(let col=Math.max(0,Math.round(cx-h*.14));col<cx;col++){
   let row=end
   while(row>t+h*.64&&mask[(row*627+col)*4+3]<128)row--
   if(row<end&&row>t+h*.65)edge.push([col,row])
  }
  if(edge.length>h*.025){
   const hip=edge[Math.floor(edge.length*.65)][0]
   const contact=edge.map(a=>a[1]).sort((a,b)=>a-b)[Math.floor(edge.length*.7)]
   return {l,t,w,h,cx:hip,contact}
  }
 }
 return {l,t,w,h,cx,contact:t+h}
}
function poseOffsets(anchors,scene){
 if(!anchors.length)return [[0,0]]
 const center=scene===1?313:anchors[0].cx
 const floor=anchors[0].contact
 return anchors.map(({l,t,w,h,cx,contact})=>[
  Math.max(-l,Math.min(627-l-w,Math.round(center-cx))),
  Math.max(-t,Math.min(627-t-h,floor-contact))
 ])
}
async function loadActor({files,still},scene){
 const anchors=[]
 const frames=[],buffer=document.createElement('canvas'),ctx=buffer.getContext('2d',{willReadFrequently:true})
 for(const file of files){
  const image=await decodePose(file)
  const {width:w,height:h}=image
  if(!still&&(w!==h||w<1024))throw Error('动作图集须为正方形，每行两格，建议 1254 × 1254，最小 1024 × 1024。')
  buffer.width=still?w:1254;buffer.height=still?h:1254
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(image,0,0,buffer.width,buffer.height)
  if(!still){
   for(let k=0;k<4;k++)anchors.push(actorAnchor(ctx,k%2*627,(k>>1)*627,scene))
   frames.push(w===1254?image:await decodePose(await sheetBlob(buffer)))
  }else{
   const [x,y,width,height]=poseBounds(ctx,0,0,w,h)
   const normalized=document.createElement('canvas')
   normalized.width=normalized.height=627
   const scale=Math.min(495/width,578/height)
   const bottom=[616,613,605][scene]
   normalized.getContext('2d').drawImage(image,x,y,width,height,(627-width*scale)/2,bottom-height*scale,width*scale,height*scale)
   anchors.push(actorAnchor(normalized.getContext("2d"),0,0,scene))
   frames.push(normalized)
  }
 }
 return actorFromFrames(files,still,frames,anchors,scene)
}
function actorFromFrames(files,still,frames,anchors,scene){
 const first=anchors[0]
 const seat=scene===2&&first.contact<first.t+first.h?first:null
 return {files,still,frames,seat,offsets:poseOffsets(anchors,scene)}
}
function previewActor(canvas,scene,actor){
 const ctx=canvas.getContext('2d'),plate=images[scene]
 const source=actor?.frames[0]||(scene===1?readerSheet:guests[scene])
 const [w,h]=scene===0?[520,293]:[800,450]
 const [x,y,size]=scene===1?[266,374,134]:guestLayout(scene,actor)
 const scale=canvas.height/(size*1.3)
 ctx.save()
 ctx.translate(canvas.width/2-x*scale,canvas.height*.87-y*scale)
 ctx.scale(scale,scale)
 ctx.drawImage(plate,0,0,w,h)
 if(scene===1&&seat.naturalWidth)ctx.drawImage(seat,x-53,y-15,106,36)
 const layer=document.createElement('canvas')
 layer.width=layer.height=627
 const c=layer.getContext('2d')
 const [dx,dy]=actor?.offsets[0]||[0,0]
 c.drawImage(source,0,0,627,627,dx,dy,627,627)
 lightCharacter(c,scene,scene===0?1:0)
 ctx.drawImage(layer,x-size/2,y-size*(scene===1?.978:1),size,size)
 ctx.restore()
}
const portraitPrompt=`请将我上传的照片转化为一个精致的 3D 卡通公仔，作为 Elsewhere 的人物定妆图。只画一个人，保持本人年龄特征、脸型、发型、笑容、眼镜和服装配色。明确采用 Q 版造型，头部约占身高的一半，圆润的玩具比例，短四肢，明亮有神的卡通眼睛，简化的雕塑感发束，柔和的哑光材质。不要写实照片或真人皮肤纹理。全身站立，略朝画面右侧看向观众，双手空空自然垂下。头发到鞋底完整入画，去掉手持物、背景、投影、光晕和文字。柔和中性光，输出一张真实透明背景 PNG。`
const poseStyle='风格为细腻的立体卡通人物，柔和中性光。保留参考人物的脸型、发型、眼镜等特征，衣服、鞋子、体型及比例全图一致。人物居中，高度约占单格 92%，鞋底距离格底约 3%，动作间头部大小、臀部位置和脚底高度稳定。'
const poseRows=[
 '东京。抱膝坐，身体和脸从正面向画面右侧转约 45°，镜头看见前侧四分之三脸，双眼可见，勿画背影或纯侧面。①视线朝右上方窗外远处，不看镜头 ②垂眼看右下方列车 ③转头看镜头 ④保持坐姿对镜头微笑挥手。',
 '木屋。正面盘腿坐，膝上始终有一本摊开的棕色书。①低头阅读 ②抬头微笑 ③右手举至脸侧 ④右手向画面左侧挥出。',
 '木屋。正面盘腿坐，膝上始终有一本摊开的棕色书。①低头闭眼眨眼 ②眼神瞥向画面右侧 ③微抬头向右看 ④抬头看右上方窗外。',
 '木屋。正面盘腿坐，膝上始终有一本摊开的棕色书。①从书页上抬眼 ②右手刚离开书本 ③右手举到肩膀 ④挥手到中间位置。',
 '江南。面朝画面右侧，坐在隐形竹椅上，小腿自然垂下，臀部接触面距格底约 28%。①蒲扇放在腿上 ②抬手摇蒲扇 ③闭眼仰头休息 ④回头朝镜头挥手，另一手握扇。'
]
const actorPrompt=`请以我上传的单张人物参考图为身份参考，若参考是照片，先将人物转化为头身比约 1:2 的立体 Q 版卡通公仔；若是卡通定妆图，严格保持已有造型。为 Elsewhere 人物基础包 v1 制作一张可直接裁切的透明 PNG 人物动作总图。只输出一张图片。
画布严格为宽高比 4:5，建议 2508 × 3135 像素，最小 1024 × 1280。严格按 4 列 × 5 行等分为 20 个正方形格子。每格一个完整人物，透明 alpha 背景，不画底色、棋盘、文字、网格、边框、投影、椅子、坐垫、地板或环境。不可跨格、裁掉手脚或头发。
${poseStyle}
每一行从左到右的四个动作如下，严格按顺序绘制：
${poseRows.map((pose,i)=>'第 '+(i+1)+' 行，'+pose).join('\n')}
请检查 20 格动作无遗漏，尤其木屋三行书页、腿脚和服装对齐。导出真实透明 PNG。`
const sheetNames=atlasFiles.join('、').split('、')
function sheetPrompt(row){
 return `以所附卡通定妆图为准，制作一张 1254 × 1254 像素透明 PNG，文件名 ${sheetNames[row]}。严格按 2 列 × 2 行等分，每格 627 × 627，四个完整人物按左上、右上、左下、右下排列。格间留透明空隙，不画背景、阴影、文字、网格、家具。\n${poseStyle}\n${poseRows[row]}`
}
async function identifyImport(files,scene){
 if(files.length===5)return {pack:true}
 if(files.length===3)return {scene:1,still:false}
 if(files.length!==1)throw Error('请选择一张 PNG、木屋三张图集或整套五张图集。')
 const image=await decodePose(files[0]),{width:w,height:h}=image
 // A single cutout can also be square or 4:5. Check transparent gutters.
 const ctx=document.createElement('canvas').getContext('2d')
 ctx.canvas.width=ctx.canvas.height=200
 ctx.drawImage(image,0,0,200,200)
 const pixels=ctx.getImageData(0,0,200,200).data
 function grid(cols,rows){
  for(let k=1;k<rows;k++){
   let covered=0
   for(let x=0;x<200;x++)if(pixels[(200*(200*k/rows)+x)*4+3]>128)covered++
   if(covered>20)return false
  }
  for(let k=1;k<cols;k++){
   let covered=0
   for(let y=0;y<200;y++)if(pixels[(200*y+200*k/cols)*4+3]>128)covered++
   if(covered>20)return false
  }
  return true
 }
 if(grid(4,5))return {pack:true}
 const named=atlasFiles.findIndex(group=>group.split('、').includes(files[0].name))
 if(named>=0||grid(2,2))return {scene:named<0?scene:named,still:false}
 return {scene,still:true}
}

// The bundled preset is already persistent. Preview its slices directly.
// Only make new PNGs if the user creates an editable copy.
async function sheetBlob(canvas){
 const blob=canvas.convertToBlob?await canvas.convertToBlob({type:'image/png'}):
  await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error('切分失败，请尝试更小的图片。')
 return blob
}
async function editableActors(actors){
 const copy=[]
 for(const actor of actors){
  if(!actor||actor.files){copy.push(actor);continue}
  const files=[]
  for(const frame of actor.frames)files.push(await sheetBlob(frame))
  copy.push({...actor,files})
 }
 return copy
}
async function splitActorPack(files,preset=false){
 const names=sheetNames
 let ordered
 if(files.length===1){
  const image=await decodePose(files[0]),size=image.width/4,step=image.height/5
  if(Math.min(size,step)<256||Math.abs(size-step)>1)throw Error('总图需要 4 列 × 5 行正方形，建议 2508 × 3135 或 1024 × 1280。')
  ordered=[]
  for(let row=0;row<5;row++){
   const c=typeof OffscreenCanvas!=='undefined'&&OffscreenCanvas.prototype.convertToBlob?
    new OffscreenCanvas(1254,1254):document.createElement('canvas')
   c.width=c.height=1254
   const ctx=c.getContext('2d',{willReadFrequently:preset})
   ctx.imageSmoothingQuality='high'
   // Round grid boundaries, never the step, so rounding errors cannot accumulate.
   for(let col=0;col<4;col++){
    const x=Math.round(col*size),y=Math.round(row*step)
    ctx.drawImage(image,x,y,Math.round((col+1)*size)-x,Math.round((row+1)*step)-y,
     (col%2)*627,(col>>1)*627,627,627)
   }
   ordered.push(preset?c:await sheetBlob(c))
  }
  if(preset)return [[ordered[0]],ordered.slice(1,4),[ordered[4]]].map((frames,i)=>{
   const anchors=[]
   for(const frame of frames){
    const ctx=frame.getContext('2d')
    for(let k=0;k<4;k++)anchors.push(actorAnchor(ctx,k%2*627,(k>>1)*627,i))
   }
   return actorFromFrames(null,false,frames,anchors,i)
  })
 }else{
  ordered=names.map(name=>files.find(file=>file.name===name))
  if(files.length!==5||ordered.includes(undefined))throw Error('请选择一张总图，或按规格命名的五张图集。')
 }
 return Promise.all([[ordered[0]],ordered.slice(1,4),[ordered[4]]].map((files,i)=>loadActor({files,still:false},i)))
}

function setupSettingsTabs(){
 const list=$('settingsTabs')
 box.querySelector('.dialogHead').prepend(list)
 list.tabIndex=-1
 list.focus({preventScroll:true})
 const tabs=[...list.querySelectorAll('[role=tab]')]
 const positions=new Map()
 function select(tab){
  const current=list.querySelector('[aria-selected=true]')
  if(tab===current)return
  positions.set(current,box.scrollTop)
  // Keep the header in place when changing to a shorter panel.
  const height=box.offsetHeight
  for(const button of tabs){
   const active=button===tab
   button.setAttribute('aria-selected',active)
   button.tabIndex=active?0:-1
   $(button.getAttribute('aria-controls')).hidden=!active
  }
  box.style.setProperty('--settings-height',height+'px')
  tab.focus({preventScroll:true})
  box.scrollTop=positions.get(tab)||0
 }
 tabs.forEach((tab,i)=>{
  tab.onclick=()=>select(tab)
  tab.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return
   const next={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:tabs.length-1}[e.key]
   if(next===undefined)return
   e.preventDefault()
   select(tabs[(next+tabs.length)%tabs.length])
  }
 })
 box.scrollTop=0
 $('aboutBrand').prepend(document.querySelector('.wordmark img').cloneNode())
}

function openProfile(){
 let actors=profile.actors.slice()
 const people=profile.people.map(person=>({...person}))
 const presetNames={...profile.presetNames}
 const builtins=availablePresets(presetNames)
 const allPeople=()=>[...builtins,...people]
 let selected=allPeople().find(p=>p.id===profile.activeId)
 const cache=new Map(selected?[[selected.id,actors]]:[])
 dialog('设置',`<div id="settingsTabs" role="tablist" aria-label="设置">
   <button id="personalTab" role="tab" aria-controls="personalPanel" aria-selected="true">个人设置</button>
   <button id="aboutTab" role="tab" aria-controls="aboutPanel" aria-selected="false" tabindex="-1">关于</button>
  </div>
  <div id="personalPanel" role="tabpanel" aria-labelledby="personalTab">
  <form id="personal" autocomplete="off">
  <section class="skyPreference">
   <label for="skyMode">昼夜、天气与季节</label>
   <select id="skyMode" aria-describedby="skyScope">
    <option value="preset">预设模式</option>
    <option value="day">同步昼夜</option>
    <option value="weather">同步昼夜与天气</option>
    <option value="season">同步昼夜、天气与季节</option>
   </select>
   <small id="skyScope" aria-live="polite"></small>
  </section>
  <div class="cast">
   <div class="castTitle"><strong>当前人物</strong><small id="personScope"></small></div>
   <div id="people" role="group" aria-label="选择人物"></div>
   <div id="editPerson" hidden><input id="personName" aria-label="人物名称" maxlength="16"><button type="button" id="removePerson">删除人物</button></div>
   <button type="button" id="restorePeople" hidden>恢复已删除的预置人物</button>
  </div>
  <section>
   <label for="nick">昵称</label><input id="nick" maxlength="12" placeholder="怎么称呼你">
   <div class="signRow"><label for="defaultSign">默认签名</label><button type="button" id="useNick">用昵称</button><button type="button" id="eraseSign" hidden>清空</button><button type="button" id="signMode">手写</button></div>
   <input id="defaultSign" maxlength="12" placeholder="留空则不署名">
   <canvas id="defaultInk" width="720" height="180" aria-label="手写默认签名" hidden></canvas>
   <small>仅用于分享版明信片，保存图片前可以修改。</small>
  </section>
  <section class="personPreview">
   <strong>场景预览</strong>
   <div class="actorScenes" role="group" aria-label="选择人物所在场景">${data.slice(0,3).map(([label])=>'<button type="button">'+label+'</button>').join('')}</div>
   <canvas id="actorPreview" width="720" height="354" aria-label="人物取景预览"></canvas>
   <canvas id="poseGrid" hidden width="720" height="180" aria-label="当前场景的动作图集"></canvas>
   <div class="actorRow"><span id="actorState"></span><button type="button" id="resetActor">恢复默认</button><button type="button" id="inspectPoses" aria-controls="poseGrid" aria-pressed="false">查看动作</button></div>
   <button type="button" id="pickActor">＋ 导入人物</button>
   <input id="actorFile" type="file" accept="image/png" multiple hidden>
   <details class="pack" id="packInfo"><summary>如何制作人物</summary>
    <small>在绘图工具中用照片生成卡通定妆图，再附上定妆图生成动作总图。导入这张透明 PNG 即可。</small>
    <div class="imports"><button type="button" id="copyPortrait">① 复制卡通提示词</button><button type="button" id="copyPrompt">② 复制总图提示词</button></div>
    <small>想要更清晰的近景？用同一定妆图分别生成以下五张分图，按文件名保存，一起导入。</small>
    <div id="hdInfo">${sheetNames.map(name=>'<button type="button" class="sheetCopy" aria-label="复制 '+name+' 提示词">'+name+'</button>').join('')}</div>
    <textarea id="promptText" readonly hidden aria-label="手动复制提示词"></textarea>
    <small id="poseHelp"></small>
   </details>
  </section>
  <div class="profileActions"><small><span id="profileStatus" role="status"></span></small><button id="saveProfile">保存设置</button></div>
 </form></div>
 <div id="aboutPanel" role="tabpanel" aria-labelledby="aboutTab" hidden>
  <div id="aboutBrand">Elsewhere</div>
  <strong>此刻，在别处</strong>
  <p>转动地球，挑一扇窗。<br>听东京的雨、峡湾的炉火和江南的风。</p>
  <a id="evolution" target="_blank" rel="noopener" hidden>产品手册 <span aria-hidden="true">↗</span></a>
 </div>`,{stickyHeader:true})
 setupSettingsTabs()
 const skySelect=$('skyMode')
 skySelect.value=skyMode
 const explainMode=()=>{
  $('skyScope').textContent='适用于精选、自由选点和我的房间。收藏与邀请保留原样。'+
   ({preset:'昼夜、天气可手动切换，点场景里的「季节」切换。',day:'昼夜跟随当地日照，天气和季节可手动选择。',weather:'昼夜和天气自动同步，点场景里的「季节」切换。',season:'三项均跟随当地，手动选择已锁定。'})[skySelect.value]+
   (syncsWeather(skySelect.value)?'进入后每 15 分钟向 Open-Meteo 发送目的地经纬度（保留一位小数），包括房间位置。离开即停止。':'')
 }
 skySelect.onchange=explainMode
 explainMode()
 const form=$('personal'),nick=$('nick'),sign=$('defaultSign'),pad=$('defaultInk'),status=$('profileStatus')
 const tabs=[...form.querySelectorAll('.actorScenes button')],file=$('actorFile'),submit=$('saveProfile')
 const roster=$('people'),personName=$('personName')
 function busy(value){
  submit.disabled=value
  form.querySelectorAll('button[type=button],#personName').forEach(b=>b.disabled=value)
 }
 function renderPeople(){
  roster.replaceChildren()
  for(const person of allPeople()){
   const b=document.createElement('button')
   b.type='button';b.textContent=person.name;b.dataset.id=person.id
   b.setAttribute('aria-pressed',selected===person)
   b.onclick=()=>switchPerson(person)
   roster.append(b)
  }
  $('editPerson').hidden=!selected
  $('restorePeople').hidden=builtins.length===presets.length
  personName.value=selected?.name??''
  $('personScope').textContent=selected?'用于下方三个精选场景':''
  if(!selected)roster.textContent='暂无人物，保存后将显示空景。'
 }
 async function switchPerson(person,remove=false){
  if(selected===person)return
  busy(true);status.textContent='正在加载人物…'
  try{
   const frames=cache.get(person?.id)||await personFrames(person)
   if(!form.isConnected||!box.open)return
   if(remove){
    const list=selected.artwork?people:builtins
    list.splice(list.indexOf(selected),1)
    if(!selected.artwork)presetNames[selected.id]=null
    cache.delete(selected.id)
   }
   selected=person;actors=frames
   if(person)cache.set(person.id,frames)
   renderPeople();renderActor()
   status.textContent=remove?'保存后删除，关闭可取消。':'已预览，保存后生效。'
  }catch{status.textContent='人物加载失败，已保留当前选择。'}
  finally{busy(false)}
  if(form.isConnected)(roster.querySelector('[aria-pressed=true]')||$('restorePeople')).focus({preventScroll:true})
 }
 function addPerson(label,frames){
  const base=label.slice(0,12)||'新人物'
  let name=base
  for(let n=2;allPeople().some(p=>p.name===name);n++)name=base+' '+n
  actors=frames
  selected={id:crypto.randomUUID(),name,artwork:serializeActors(actors)}
  people.push(selected);cache.set(selected.id,actors);renderPeople()
 }
 personName.oninput=()=>{
  selected.name=personName.value.trim()||'未命名人物'
  if(!selected.artwork)presetNames[selected.id]=selected.name
  roster.querySelector('[aria-pressed=true]').textContent=selected.name
 }
 $('removePerson').onclick=()=>switchPerson(allPeople().find(p=>p!==selected),true)
 $('restorePeople').onclick=()=>{
  for(const [i,p] of presets.entries()){
   if(presetNames[p.id]!==null)continue
   delete presetNames[p.id]
   builtins.splice(i,0,{...p})
  }
  if(!selected)return switchPerson(builtins[0])
  renderPeople()
  roster.querySelector('[aria-pressed=true]').focus()
  status.textContent='已恢复预置人物，保存后生效。'
 }
 compactAction($('removePerson'),'删除人物')
 compactAction($('eraseSign'),'清空')
 const sketch=signaturePad(pad,$('eraseSign'),()=>{},profile.script)
 let scene=0,writing=!!profile.script,revision=0
 nick.value=profile.nickname;sign.value=profile.signature
 // Compare artwork by reference. Imports replace the artwork object, even for files of equal size.
 const originalArt=people.map(p=>p.artwork)
 const snapshotDraft=()=>JSON.stringify([skySelect.value,nick.value,sign.value,writing,sketch.points,
  selected?.id,allPeople().map(p=>[p.id,p.name])])
 const initialDraft=snapshotDraft()
 draftChecks.push(()=> (snapshotDraft()!==initialDraft||people.some((p,i)=>p.artwork!==originalArt[i]))&&
  '设置尚未保存，退出后将丢失这次修改。')
 function mode(){
  sign.hidden=writing;pad.hidden=$('eraseSign').hidden=!writing
  $('useNick').hidden=writing
  compactAction($('signMode'),writing?'打字':'手写')
 }
 mode()
 $('signMode').onclick=()=>{writing=!writing;mode();if(!writing)sign.focus()}
 $('useNick').onclick=()=>{sign.value=nick.value.trim();sign.focus()}
 $('copyPortrait').onclick=()=>copyInstructions(portraitPrompt,'照片')
 $('copyPrompt').onclick=()=>copyInstructions(actorPrompt)
 form.querySelectorAll('.sheetCopy').forEach((button,i)=>button.onclick=()=>copyInstructions(sheetPrompt(i)))
 async function copyInstructions(text,reference='卡通定妆图'){
  const prompt=$('promptText')
  prompt.hidden=true
  prompt.value=text
  try{
   await navigator.clipboard.writeText(prompt.value)
   if(form.isConnected)status.textContent='已复制提示词，请在绘图工具中附上'+reference+'。'
  }catch{
   if(!form.isConnected)return
   prompt.closest('details').open=true;prompt.hidden=false;prompt.focus();prompt.select()
   status.textContent='已选中提示词，请手动复制。'
  }
 }
 function showPoses(open){
  $('actorPreview').hidden=!selected||open
  $('poseGrid').hidden=!open
  $('inspectPoses').setAttribute('aria-pressed',open)
  $('inspectPoses').textContent=open?'返回场景':'查看动作'
 }
 $('inspectPoses').onclick=()=>showPoses($('poseGrid').hidden)
 const local=settingsButton.dataset.temporary?'当前浏览器无法保存，仅本次有效。':'仅保存在本机'
 function renderActor(){
  const current=++revision,actor=actors[scene]
  tabs.forEach((button,i)=>button.setAttribute('aria-pressed',scene===i))
  $('actorState').textContent=!actor?'空景':actor.still?'自定义坐姿 · 轻微呼吸':'自定义动作图集'
  $('resetActor').hidden=!actor||!selected.artwork
  $('inspectPoses').hidden=!actor||!!actor.still
  showPoses(false)
  $('poseHelp').textContent='只换'+data[scene][0]+'？导入'+(scene===1?'三张 fjord 分图':'对应分图')+'或一张透明坐姿图（'+poseTips[scene]+'）。未导入的场景保留空景。'
  status.textContent=local
  const canvas=$('actorPreview')
  if(!actor){canvas.hidden=true;return}
  canvas.style.opacity='.55'
  const frames=actor?.frames||(scene===1?sheets:[guests[scene]])
  if(!actor){if(scene===1)loadReaderSheets();else loadGuest(scene)}
  if(scene===1)loadCushion()
  const ready=[plate([scene,data[scene][4]]),...frames.filter(f=>f instanceof Image)]
  Promise.all(ready.map(img=>img.decode())).then(()=>{
   if(!form.isConnected||current!==revision)return
   previewActor(canvas,scene,actor);canvas.style.opacity='1'
   if(actor?.still)return
   const grid=$('poseGrid'),ctx=grid.getContext('2d')
   grid.height=180*frames.length
   frames.forEach((img,row)=>{
    for(let j=0;j<4;j++)ctx.drawImage(img,j%2*627,(j>>1)*627,627,627,j*180,row*180,180,180)
   })
  }).catch(()=>{if(current===revision)status.textContent='暂时无法预览人物。'})
 }
 tabs.forEach((button,i)=>button.onclick=()=>{scene=i;renderActor()})
 $('resetActor').onclick=()=>{actors[scene]=null;selected.artwork=serializeActors(actors,selected.artwork);renderActor()}
 $('pickActor').onclick=()=>{file.value='';file.click()}
 file.onchange=async()=>{
  const uploads=[...file.files]
  if(!uploads.length)return
  busy(true)
  status.textContent='正在检查图片…'
  try{
   const {pack,scene:i,still}=await identifyImport(uploads,scene)
   if(pack){
    const result=await splitActorPack(uploads)
    if(!form.isConnected||!box.open)return
    const label=uploads.length===1?uploads[0].name.replace(/(?:-动作总图)?\.png$/i,''):'新人物'
    addPerson(label,result);renderActor()
    status.textContent='已载入三处人物，请切换场景检查后保存。'
    return
   }
   const files=still||i!==1?uploads:atlasFiles[i].split('、').map(name=>uploads.find(f=>f.name===name))
   if(files.length!==uploads.length||files.includes(undefined))throw Error('请按图集规格同时选择木屋的三张 PNG。')
   const actor=await loadActor({files,still},i)
   if(!form.isConnected||!box.open)return
   if(!selected?.artwork){
    const copy=actors.slice()
    copy[i]=actor
    const editable=await editableActors(copy)
    if(!form.isConnected||!box.open)return
    addPerson('新人物',editable)
   }
   scene=i;actors[i]=actor;selected.artwork=serializeActors(actors,selected.artwork);renderActor()
   status.textContent='已载入'+data[i][0]+(still?'坐姿。':'动作。')+'保存后生效。'
  }catch(error){status.textContent=error.message}
  finally{busy(false)}
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(submit.disabled)return
  const record={nickname:nick.value.trim(),signature:writing?'':sign.value.trim(),
   script:writing&&sketch.bounds?sketch.points:null,people,presetNames,activeId:selected?.id??null}
  const next={...record,actors}
  const lock=e=>e.preventDefault()
  box.addEventListener('cancel',lock)
  box.inert=true
  try{
   await profileStore(record)
   delete settingsButton.dataset.temporary
  }catch{
   settingsButton.dataset.temporary='true'
   status.textContent='浏览器未能保存，本次已应用。'
  }finally{box.inert=false;box.removeEventListener('cancel',lock)}
  if(!save('skyMode',skySelect.value)){
   settingsButton.dataset.temporary='true'
   status.textContent='昼夜与天气未能保存，仅本次有效。'
  }
  skyMode=skySelect.value
  profile=next;showProfile()
  if(form.isConnected&&box.open){
   if(settingsButton.dataset.temporary)submit.textContent='重试保存'
   else box.close()
  }
 }
 renderPeople();renderActor()
}

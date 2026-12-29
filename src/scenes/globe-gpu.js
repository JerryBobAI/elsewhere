// Same orthographic camera as pointFromScreen. The canvas spans the viewport
// in earth-local coordinates, so rolling the wheel never reallocates it.
let globeGPU,globeGPUFailed=false
function prepareGlobeGPU(){
 if(globeGPU||globeGPUFailed||!pixels||!terrain||!lights||!clouds)return
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{antialias:false,depth:false,stencil:false})
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<8192){globeGPUFailed=true;return}
 const program=gl.createProgram()
 function shader(type,source){
  const part=gl.createShader(type)
  gl.shaderSource(part,source)
  gl.compileShader(part)
  gl.attachShader(program,part)
  gl.deleteShader(part)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 out vec2 coord;
 void main(){
  coord=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  gl_Position=vec4(2.*coord-1.,0.,1.);
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec2 coord;
 out vec4 color;
 uniform mat3 rotation;
 uniform vec3 sun;
 uniform vec4 rect;
 uniform float drift;
 uniform bool detailed;
 uniform sampler2D surface,normalMap,nightMap,cloudMap;
 void main(){
  vec2 xy=rect.xy+rect.zw*coord;
  float zz=1.-dot(xy,xy);
  // One framebuffer pixel across the silhouette, also for cropped views.
  float coverage=clamp(.5+zz/(2.*fwidth(xy.x)),0.,1.);
  if(coverage<=0.){color=vec4(0.);return;}
  float z=sqrt(max(0.,zz));
  vec3 world=rotation*vec3(zz<0.?normalize(xy):xy,z);
  vec2 uv=vec2(.5+atan(world.x,world.z)*.1591549431,.5-asin(clamp(world.y,-1.,1.))*.3183098862);
  vec3 rgb=texture(surface,uv).rgb*255.;
  float mu=dot(world,sun),day=smoothstep(-.13,.10,mu);
  float light=.098+day*(.42+.62*sqrt(max(0.,mu)));
  float rim=pow(1.-z,2.45)*(.18+.82*day);
  float warm=day*max(0.,1.-abs(mu)/.26);
  bool sea=detailed?all(lessThan(rgb,vec3(16.,19.,38.))):rgb.b>max(rgb.g+14.,rgb.r+25.);
  float l=light,spec=0.;
  if(sea){
   if(detailed)rgb+=vec3(0.,29.,59.);
   spec=82.*pow(max(0.,2.*z*mu-dot(rotation[2],sun)),16.);
   rgb*=vec3(.32,1.02,1.32);
  }else{
   vec2 slope=(texture(normalMap,uv).rg*255.-128.)/128.;
   vec2 tangent=vec2(world.z*sun.x-world.x*sun.z,sun.y-world.y*mu)/max(.001,length(world.xz));
   l+=day*clamp(dot(slope,tangent)*.86,-.32,.32);
   rgb=rgb*vec3(.88,.94,.87)+vec3(23.,31.,16.);
  }
  float night=max(0.,texture(nightMap,uv).r*255.-(detailed?23.:30.))*(detailed?1.02:.93)*(1.-day);
  vec3 base=rgb*(l+vec3(0.,.028,.07)*(1.-day))+rim*vec3(65.,126.,190.)
    +warm*vec3(22.,0.,-12.)+spec+night*vec3(1.,.72,.39)+vec3(2.,6.,15.);
  float cloud=texture(cloudMap,uv-vec2(drift,0.)).r*.5712;
  color=vec4(mix(base,light*247.+vec3(0.,4.,12.),cloud)/255.,1.)*coverage;
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
  console.warn(gl.getProgramInfoLog(program))
  globeGPUFailed=true
  return
 }
 gl.useProgram(program)
 const uniform=name=>gl.getUniformLocation(program,name)
 const rotation=uniform('rotation'),sun=uniform('sun'),rect=uniform('rect')
 const drift=uniform('drift'),detailed=uniform('detailed')
 function bind(i,texture){
  gl.activeTexture(gl.TEXTURE0+i)
  gl.bindTexture(gl.TEXTURE_2D,texture)
 }
 function texture(i,data,format=gl.RGBA){
  const tex=gl.createTexture()
  bind(i,tex)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  if(data)gl.texImage2D(gl.TEXTURE_2D,0,format===gl.RED?gl.R8:gl.RGBA,2048,1024,0,format,gl.UNSIGNED_BYTE,data)
  return tex
 }
 ;['surface','normalMap','nightMap','cloudMap'].forEach((name,i)=>gl.uniform1i(uniform(name),i))
 const base=texture(0,pixels),night=texture(2,lights,gl.RED)
 texture(1,terrain)
 texture(3,clouds,gl.RED)
 // Some drivers compile the pipeline at first draw, even after linking.
 // Submit a single pixel during idle preparation, before the flight starts.
 gl.viewport(0,0,1,1)
 gl.uniformMatrix3fv(rotation,false,[1,0,0,0,1,0,0,0,1])
 gl.uniform3f(sun,0,0,1)
 gl.drawArrays(gl.TRIANGLES,0,3)
 gl.flush()
 let high,lamps,pending
 function cancelUpload(){
  if(pending){
   gl.deleteTexture(pending.day);gl.deleteTexture(pending.night)
   pending=null
  }
 }
 function release(){
  cancelUpload()
  if(high){gl.deleteTexture(high);gl.deleteTexture(lamps);high=lamps=null}
  canvas.remove()
  canvas.width=canvas.height=1
  sphere.hidden=false
 }
 async function upload(day,dark){
  const batch=pending={day:texture(0),night:texture(2)}
  // Limit each frame's transfer. Keep both preview maps bound for drawing
  // until the two replacement textures are complete.
  for(const [unit,tex,data,width,channels] of [[0,batch.day,day,8192,4],[2,batch.night,dark,4096,1]]){
   const rows=8388608/(channels*width)
   for(let y=0;y<width/2;y+=rows){
    await new Promise(requestAnimationFrame)
    if(batch!==pending)return
    bind(unit,tex)
    if(!y)gl.texStorage2D(gl.TEXTURE_2D,1,channels===4?gl.RGBA8:gl.R8,width,width/2)
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,width,rows,channels===4?gl.RGBA:gl.RED,gl.UNSIGNED_BYTE,data,y*width*channels)
   }
  }
  if(gl.getError()!==gl.NO_ERROR){release();return}
  high=batch.day;lamps=batch.night;pending=null
 }
 let fullDisc,placement
 function render(matrix,spin){
  let {size,x,y}=globeCamera()
  const w=spin?size:(trip?.layout?.w??pinWidth)+8,h=spin?size:(trip?.layout?.h??pinHeight)+8
  // Manual zoom keeps its full resolution. Bound only the moving flight.
  const budget=trip?.camera&&mobileViewport.matches?Math.max(w*h,540000):2400000
  const density=Math.min(devicePixelRatio,Math.sqrt(budget/(w*h)))
  // Match display pixels while turning, bounded independently of CPU fallback.
  const width=spin?Math.min(mobileViewport.matches?768:1024,Math.ceil(size*devicePixelRatio)):Math.ceil(w*density)
  const height=spin?width:Math.ceil(h*density)
  // Once the entire disc is present, the parent transform can carry it
  // through the rest of a centred return without sampling the map again.
  const returning=zoomFrame&&zoomGoal===1&&!trip
  // The canvas is a child of the sphere. Centre it locally once the
  // whole disc fits, even if the sphere is off-centre on the page.
  if(spin||returning&&size<=Math.min(w,h)-8){x=w/2-4;y=h/2-4}
  const key=returning?[...matrix,width,height,cloudOffset,!!high,Math.floor(Date.now()/60000)]:null
  if(key&&fullDisc&&canvas.isConnected&&size<=fullDisc.size&&
    key.every((value,i)=>value===fullDisc.key[i]))return
  const radius=size/2
  fullDisc=key&&x>=radius&&y>=radius&&x+radius<=w-8&&y+radius<=h-8?{key,size}:null
  if(canvas.width!==width||canvas.height!==height){
   canvas.width=width;canvas.height=height
   gl.viewport(0,0,width,height)
  }
  if(!canvas.isConnected)sphere.after(canvas)
  if(!sphere.hidden)sphere.hidden=true
  if(!placement||placement.x!==x||placement.y!==y||placement.size!==size||placement.w!==w||placement.h!==h){
   placement={x,y,size,w,h}
   canvas.style.cssText='left:'+(50-100*(x+4)/size)+'%;top:'+(50-100*(y+4)/size)+'%;width:'+100*w/size+'%;height:'+100*h/size+'%'
  }
  bind(0,high||base);bind(2,lamps||night)
  gl.uniform1i(detailed,high?1:0)
  gl.uniformMatrix3fv(rotation,false,matrix)
  gl.uniform3fv(sun,solarDirection(new Date()))
  gl.uniform4f(rect,-2*(x+4)/size,2*(y+4-h)/size,2*w/size,2*h/size)
  gl.uniform1f(drift,cloudOffset/2048)
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
 canvas.addEventListener('webglcontextlost',()=>{
  globeGPUFailed=true
  globeGPU=null
  release()
  detailLoad?.worker?.terminate()
  detailLoad=null
  if(!state){
   if(globeZoom>1)loadDetail()
   draw(!!drag||spinFrame!==null)
  }
 })
 globeGPU={canvas,render,release,cancelUpload,upload,get ready(){return !!high}}
}

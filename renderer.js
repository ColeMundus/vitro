import plaza from './modern_buildings_2.jpg'
import grove from './autumn_forest_04.jpg'
import * as T from 'three'
import lightPass from './light.glsl'
import mold from './mold.glsl'
import optics from './optics.glsl'

export function glassWall(canvas){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'})
 const view=new T.OrthographicCamera(-1,1,1,-1,.1,10)
 view.position.z=1
 const plane=new T.PlaneGeometry(2,2)
 const pass=(source,uniforms={})=>new T.Mesh(plane,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,
   vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position,1.);}',fragmentShader:source}))
 const options={depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapNearestFilter}
 const die=new T.WebGLRenderTarget(2048,2048,{...options,type:T.UnsignedByteType})

 const makeMold=pass(mold)
 function stamp(){renderer.setRenderTarget(die);renderer.render(makeMold,view);renderer.setRenderTarget(null)}
 stamp()
 const grid=new T.Vector2(),span=new T.Vector2(),eye=new T.Vector2()
 const u={grid:{value:grid},span:{value:span},eye:{value:eye},depth:{value:11},px:{value:.005},mold:{value:die.texture},lamps:{value:null},wave:{value:1},gloss:{value:1},bloom:{value:.085}}
 // Keep the optical transfer field while only the light sources change.
 // Cache the reflected ray so moving a light never requires retracing the glass.
 const gl=renderer.getContext()
 const info=gl.getExtension('WEBGL_debug_renderer_info')
 const light=!!info&&/swiftshader|llvmpipe|software|lavapipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
 const cache=new T.WebGLRenderTarget(1,1,{depthBuffer:false,count:3})
 u.base={value:cache.textures[0]}; u.factor={value:cache.textures[1]}
 let rev=0
 const load=(url)=>{
   const loaded=()=>{
     rev++
     canvas.dispatchEvent(new Event('environment'))
   }
   const map=new T.TextureLoader().load(url,loaded,undefined,loaded)
   map.wrapS=T.RepeatWrapping
   return {value:map}
 }
 Object.assign(u,{courtyard:load(plaza),garden:load(grove),sun:{value:.04},angle:{value:0},cavity:{value:1}})
 const scene=pass(optics,u), relight=pass(lightPass,u)
 scene.material.glslVersion=T.GLSL3
 if(light){
    scene.material.defines={LIGHTWEIGHT:1}
    relight.material.defines={LIGHTWEIGHT:1}
 }
 u.surfaceRay={value:cache.textures[2]}
 u.musicLight={value:new T.Vector3()}
 // While dragging, use a smaller optical target so dragging stays responsive
 // on software renderers. Recompute at full resolution on release.
 const movingCache=new T.WebGLRenderTarget(1,1,{depthBuffer:false,count:3})
 const toScreen=new T.Matrix3(), toWall=new T.Matrix3(), aim=new T.Vector3()
 u.viewToWall={value:toWall}
 u.aim={value:aim}
 let stampKey='',pitch=0,pixel=0
 let pixels,tex
 const bounds={left:0,right:0,top:0}
 // Projection of the wall plane from an orbiting viewpoint. Use the same
 // transform for ray origins, lamp addresses, pointer picking and outlines.
 function transform(m,x,y){
    const e=m.elements
    const w=e[2]*x+e[5]*y+e[8]
    return [(e[0]*x+e[3]*y+e[6])/w,(e[1]*x+e[4]*y+e[7])/w]
 }
 function unproject(u0,v0){
    return transform(toWall,(u0-.5)*span.x,(v0-.5)*span.y)
 }
 function project(x,y){
    const [a,b]=transform(toScreen,x,y)
    return [.5+a/span.x,.5+b/span.y]
 }
 function tilt(yaw,vertical){
    const a=u.angle.value=yaw*Math.PI/180
    const b=pitch=vertical*Math.PI/180
    const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
    const d=u.depth.value
    aim.set(cb*sa,sb,-cb*ca)
    toScreen.set(ca,0,0, -sb*sa,cb,0, aim.x/d,aim.y/d,1)
    toWall.copy(toScreen).invert()
    const corners=[unproject(0,0),unproject(1,0),unproject(0,1),unproject(1,1)]
    bounds.left=Math.floor(Math.min(...corners.map(c=>c[0])))
    bounds.right=Math.ceil(Math.max(...corners.map(c=>c[0])))
    bounds.top=Math.ceil(Math.max(...corners.map(c=>Math.abs(c[1]))))
    const cols=(Math.max(-bounds.left,bounds.right)+1)*2,rows=(bounds.top+1)*2
    if(grid.x!==cols||grid.y!==rows){
       grid.set(cols,rows)
       pixels=new Float32Array(cols*rows*4)
       tex?.dispose()
       tex=new T.DataTexture(pixels,cols,rows,T.RGBAFormat,T.FloatType)
       u.lamps.value=tex
    }
 }
 function resize(scale=1,yaw=0,vertical=0){
    const w=innerWidth,h=innerHeight
    const size=Math.sqrt(w*h/41)*scale
    span.set(w/size,h/size)
    u.depth.value=1.28*Math.max(span.x,span.y)
    tilt(yaw,vertical)
    const ratio=Math.min(devicePixelRatio,Math.sqrt(3600000/(w*h)))
    const width=Math.floor(w*ratio),height=Math.floor(h*ratio)
    if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false)
    const ss=w*h*ratio*ratio<1380000?2:1
    cache.setSize(canvas.width*ss,canvas.height*ss)
    stampKey=''
    pixel=1/(size*ratio*ss)
    const r=Math.min(1,Math.sqrt((light?250000:1600000)/(canvas.width*canvas.height)))
    movingCache.setSize(Math.ceil(canvas.width*r),Math.ceil(canvas.height*r))

 }
 function draw(lamp,moving=false){
    if(rev<2)return
    for(let y=0;y<grid.y;y++)for(let x=0;x<grid.x;x++){
      const i=(y*grid.x+x)*4
      let c=lamp(x-grid.x/2,y-grid.y/2)
      pixels[i]=c[0];pixels[i+1]=c[1];pixels[i+2]=c[2];pixels[i+3]=1
    }
    tex.needsUpdate=true
    const target=moving?movingCache:cache
    u.px.value=pixel*cache.width/target.width
    u.base.value=target.textures[0]
    u.factor.value=target.textures[1]
    u.surfaceRay.value=target.textures[2]
    const key=[moving,pitch,rev,u.sun.value,u.cavity.value,u.angle.value,light?0:eye.x,light?0:eye.y,u.wave.value,u.gloss.value].join()
    if(stampKey!==key){
       const {x,y}=eye
       if(light)eye.set(0,0)
       renderer.setRenderTarget(target);renderer.render(scene,view)
       if(light)eye.set(x,y)
       stampKey=key
    }
    renderer.setRenderTarget(null);renderer.render(relight,view)
 }
 canvas.addEventListener('webglcontextrestored',()=>{stampKey='';stamp()})
 return {u,span,eye,resize,tilt,draw,project,unproject,bounds}
}

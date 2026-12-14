import {glassWall} from './renderer.js'
import {music} from './audio.js'
import {show,tint,catalog,mul,clamp} from './shows.js'
import {Monitor,Activity,ChartNoAxesColumn,Maximize,AudioLines,Lightbulb,SlidersHorizontal,Grid2x2,Paintbrush,Undo2,Camera,EyeOff,Mic,FolderOpen,Minimize,X,Play,Pause,Power,Sun,RotateCcw,Square,ChevronUp,Check,PaintBucket} from 'lucide'
const icons={Monitor,Activity,ChartNoAxesColumn,Maximize,AudioLines,Lightbulb,SlidersHorizontal,Grid2x2,Paintbrush,Undo2,Camera,EyeOff,Mic,FolderOpen,Minimize,X,Play,Pause,Power,Sun,RotateCcw,Square,ChevronUp,Check,PaintBucket}
const svg=name=>'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[name].map(([t,a])=>'<'+t+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const $=id=>document.getElementById(id),each=(q,fn)=>document.querySelectorAll(q).forEach(fn)
const num=id=>+$(id).value
let timeout
function notify(msg){
 $('message').textContent=msg
 $('message').classList.add('show')
 clearTimeout(timeout)
 timeout=setTimeout(()=>$('message').classList.remove('show'),2450)
}
let wall
try{wall=glassWall($('glass'))}catch(e){
 $('drop').textContent='Vitro needs WebGL 2. Enable hardware acceleration and reload.'
 $('drop').hidden=false
 throw e
}
const settings=[['brightness','Brightness'],['scale','Block size',15,210],['angle','Horizontal',-32,32,0],['pitch','Vertical',-32,32,0],['cavity','Glass depth',45,165],['sun','Daylight',0,100,4],['wave','Ripples',0,155],['gloss','Reflections'],['bloom','Glow']]
for(const [id,title,lo=0,hi=200,initial=100] of settings){
 $('sliders').innerHTML+='<label class="range">'+title+'<input type="range" id="'+id+'" min="'+lo+'" max="'+hi+'" value="'+initial+'"><output></output></label>'
}
function range(el){
 el.style.setProperty('--v',100*(+el.value-Number(el.min))/(el.max-el.min)+'%')
 if(el.nextElementSibling?.tagName==='OUTPUT')el.nextElementSibling.textContent=el.id==='speed'?Number(el.value).toFixed(1)+'×':el.value+(['angle','pitch'].includes(el.id)?'°':'%')
}
each('input[type=range]',el=>{range(el);el.addEventListener('input',()=>range(el))})
each('[data-icon]',el=>{
 el.innerHTML=svg(el.dataset.icon)+el.innerHTML
 if(el.ariaLabel)el.title=el.ariaLabel
})
let playing=!matchMedia('(prefers-reduced-motion:reduce)').matches,panel='',dirty=true,clock=0
let scene={name:'Spectrum',base:null,tiles:{}},custom=null,history=[]
try{
 const last=JSON.parse(localStorage.getItem('vitro-wall-v1'))
 if(last?.tiles&&catalog[last.name]){scene=last;if(last.frozen!=null||last.base||Object.keys(last.tiles).length)custom=structuredClone(last)}
 const prev=JSON.parse(localStorage.getItem('vitro-paint-v1'))
 if(prev?.tiles&&catalog[prev.name])custom=prev
}catch{}
const audio=music($,notify,run,range,()=>dirty=true)
function run(on){
 playing=on
 $('play').innerHTML=svg(on?'Pause':'Play')
 $('play').title=$('play').ariaLabel=(on?'Pause':'Play')+' (Space)'
 audio.toggle(on)
 dirty=true
}
run(playing)
$('play').onclick=()=>run(!playing)
function open(which=''){
 panel=which
 each('section',el=>{
    el.hidden=el.id!==which
    el.style.translate=''
 })
 each('[data-panel]',el=>{
   el.classList.toggle('active',el.dataset.panel===which)
   el.setAttribute('aria-expanded',el.dataset.panel===which)
 })
 $('marker').hidden=true
 selected=null
 $('glass').classList.remove('painting')
 if(which==='lights')mode(brush)
 if(which==='shows')chooseGroup(Math.max(0,Math.floor(names.indexOf(scene.name)/8)))
 if(which==='music')audio.update(0)
}
each('[data-panel]',el=>el.onclick=()=>open(panel===el.dataset.panel?'':el.dataset.panel))
each('h2',h=>{
 h.innerHTML+='<button class="close" aria-label="Close">'+svg('X')+'</button>'
 h.lastElementChild.onclick=()=>open()
 let origin
 h.onpointerdown=e=>{
   if(e.target!==h)return
   const el=h.parentElement,r=el.getBoundingClientRect()
   origin={x:e.clientX,y:e.clientY,r,offset:el.style.translate.split(' ').map(parseFloat)}
   h.setPointerCapture(e.pointerId)
 }
 h.onpointermove=e=>{
   if(!h.hasPointerCapture(e.pointerId))return
   const {x,y,r,offset}=origin
   h.parentElement.style.translate=(clamp(e.clientX-x+r.left,innerWidth-r.width)-r.left+(offset[0]||0))+'px '+(clamp(e.clientY-y+r.top,innerHeight-r.height-90)-r.top+(offset[1]||0))+'px'
 }
})
function clean(on){
 open()
 document.body.classList.toggle('clean',on)
 if(on)notify('Tap anywhere or press H to show controls')
}
$('hide').onclick=()=>clean(true)
$('full').onclick=async()=>{
 try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
 }catch{clean(true)}
}
document.onfullscreenchange=()=>{
 const full=!!document.fullscreenElement
 $('full').innerHTML=svg(full?'Minimize':'Maximize')
 $('full').title=$('full').ariaLabel=full?'Exit full screen (F)':'Full screen (F)'
}
$('snapshot').onclick=()=>{
 render()
 $('glass').toBlob(blob=>{
   const link=document.createElement('a')
   link.href=URL.createObjectURL(blob);link.download='Vitro-'+$('name').textContent+'.png'
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
 })
}
// Frames keep lamp colors and the instant of the underlying show, so they can be
// evaluated offscreen if the grid grows during playback.
let frames=[],looping=false
try{
 const items=JSON.parse(localStorage.getItem('vitro-frames-v1'))
 if(Array.isArray(items)&&items.every(f=>f.tiles&&catalog[f.name]))frames=items
}catch{}
function evaluate(s,x,y,a,b,moment){
 return s.tiles[x+','+y]||s.base||show(s.name,x,y,a,b,moment)
}
function lamp(x,y){
 const [a,b]=wall.project(x+.5,y+.5)
 if(!looping)return evaluate(scene,x,y,a,b,scene.frozen??clock)
 const t=clock/1.32,i=Math.floor(t)%frames.length
 const from=frames[i],to=frames[(i+1)%frames.length]
 const f=clamp((t%1-.27)/.73)
 const w=f*f*(3-2*f)
 const dest=evaluate(to,x,y,a,b,to.frozen)
 return evaluate(from,x,y,a,b,from.frozen).map((c,j)=>c+w*(dest[j]-c))
}
function hold(){
 if(!looping)return
 const tiles={}
 const {left,right,top:hy}=wall.bounds
 for(let y=-hy;y<hy;y++)for(let x=left;x<right;x++)tiles[x+','+y]=lamp(x,y)
 scene={name:scene.name,tiles,base:[0,0,0]}
 looping=false
 refresh()
}
function preview(rgb){
 return 'rgb('+rgb.map(n=>Math.round(255*clamp(n*1.3)**.46)).join(',')+')'
}
function frameStrip(){
 $('frames').replaceChildren()
 frames.forEach((frame,j)=>{
   const wrap=document.createElement('div')
   const tile=document.createElement('button')
   tile.title=tile.ariaLabel='Load frame '+(j+1)
   tile.className='thumb'
   for(let y=1;y>=-2;y--)for(let x=-3;x<3;x++){
     const cell=document.createElement('i')
     cell.style.background=preview(evaluate(frame,x,y,(x+3.5)/6,(y+2.5)/4,frame.frozen))
     tile.append(cell)
   }
   tile.onclick=()=>{
     remember()
     looping=false
     scene=structuredClone(frame)
     save()
     open()
   }
   const remove=document.createElement('button')
   remove.innerHTML=svg('X');remove.className='remove'
   remove.title=remove.ariaLabel='Remove frame '+(j+1)
   remove.onclick=()=>{
     hold()
     frames.splice(j,1);frameStrip();save()
   }
   wrap.append(tile,remove);$('frames').append(wrap)
 })
 $('loop').disabled=frames.length<2
 $('add').disabled=frames.length>=12
 $('frameHelp').textContent=frames.length===0?'Set the lights, then add at least two frames.':frames.length===1?'Change the lights and add one more frame.':'Select a frame to load its lights.'
 try{localStorage.setItem('vitro-frames-v1',JSON.stringify(frames))}catch{}
}
$('add').onclick=()=>{
 hold()
 frames.push({...structuredClone(scene),frozen:scene.frozen??clock})
 frameStrip()
 $('frames').scrollLeft=$('frames').scrollWidth
}
$('loop').onclick=()=>{
 looping=true
 clock=0
 run(true);refresh();open()
}
frameStrip()

// A miniature map allows painting behind the floating controls.
let mapped=false
const map=$('map')
function mapLayout(){
 const {left,right,top:h}=wall.bounds
 map.replaceChildren()
 map.style.gridTemplateColumns='repeat('+(right-left)+',minmax(0,1fr))'
 map.style.gridTemplateRows='repeat('+(2*h)+',minmax(0,1fr))'
 map.style.gap=Math.max(0,Math.min(3,Math.floor(48/Math.max(right-left,h*2))))+'px'
 for(let y=h-1;y>=-h;y--)for(let x=left;x<right;x++){
    const key=x+','+y
    const el=document.createElement('button')
    el.dataset.key=key
    el.ariaLabel='Light '+(x-left+1)+', '+(h-y)
    el.onclick=e=>{if(!e.detail){remember();selected=key;apply();save()}}
    map.append(el)
 }
}
function redrawMap(){
 if(!mapped||panel!=='lights'||!brush)return
 for(const b of map.children){
    const [x,y]=b.dataset.key.split(',').map(Number)
    b.style.background=preview(lamp(x,y))
    b.classList.toggle('chosen',b.dataset.key===selected)
 }
}
function changeMap(show){
 mapped=show
 map.hidden=!show
 $('palette').hidden=show
 $('mapToggle').classList.toggle('on',show)
 if(show){mapLayout();redrawMap()}
}
$('mapToggle').onclick=()=>changeMap(!mapped)
function mapPaint(e){
 let k=document.elementFromPoint(e.clientX,e.clientY)?.dataset.key
 if(!k)return
 selected=k
 $('marker').hidden=true
 apply()
}
map.onpointerdown=e=>{remember();map.setPointerCapture(e.pointerId);mapPaint(e)}
map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))mapPaint(e)}
map.onlostpointercapture=save

function isCustom(){return scene.frozen!=null||!!scene.base||Object.keys(scene.tiles).length>0}
function refresh(){
 const active=looping?'My loop':isCustom()?'Custom':scene.name
 $('name').textContent=active
 $('sample').style.background=looping?gradient('Spectrum'):active==='Custom'?preview(lamp(0,0)):gradient(active)
 each('#gallery button',el=>el.classList.toggle('on',el.textContent===active))
 $('undo').disabled=!history.length
 $('restore').hidden=!custom
 dirty=true
}
function save(){
 if(!looping&&isCustom())custom=structuredClone(scene)
 try{
   localStorage.setItem('vitro-wall-v1',JSON.stringify(scene))
   if(custom)localStorage.setItem('vitro-paint-v1',JSON.stringify(custom))
 }catch{}
 refresh()
}
function remember(){
 history.push(structuredClone(scene))
 if(history.length>60)history.shift()
}
$('undo').onclick=()=>{if(history.length){looping=false;scene=history.pop();selected=null;$('marker').hidden=true;save()}}
const names=Object.keys(catalog)
const groups=['Original','Ambient','Vivid']
function chooseGroup(index){
 for(const [i,tab] of [...$('groups').children].entries()){
   tab.classList.toggle('on',i===index)
   tab.setAttribute('aria-pressed',i===index)
 }
 for(const [i,b] of [...$('gallery').children].entries()){
    if(b.id!=='restore')b.hidden=Math.floor(i/8)!==index
 }
}
for(const [i,title] of groups.entries()){
 const el=document.createElement('button')
 el.textContent=title
 el.onclick=()=>chooseGroup(i)
 $('groups').append(el)
}
const gradient=name=>'linear-gradient(130deg,#'+catalog[name].replaceAll(' ',',#')+')'
for(const name of [...Object.keys(catalog),'Custom']){
 const el=document.createElement('button')
 if(name==='Custom')el.id='restore'
 el.innerHTML='<i style="background:'+(name==='Custom'?'conic-gradient(#fa5,#83f,#4cf,#fa5)':gradient(name))+'"></i>'+name
 el.dataset.show=name
 el.onclick=()=>{
   remember()
   looping=false
   scene=name==='Custom'?structuredClone(custom):{name,tiles:{},base:null}
   clock=0
   save()
   open()
 }
 $('gallery').append(el)
}
chooseGroup(Math.floor(names.indexOf(scene.name)/8))
let hue=28,sat=.75,val=1,color='#ff9955',brush=false,selected=null
function mode(paint){
 $('mapToggle').hidden=!paint
 changeMap(false)
 canvas.classList.toggle('painting',paint)
 brush=paint
 selected=null
 $('marker').hidden=true
 for(const b of $('target').children)b.classList.toggle('on',(b.dataset.mode==='paint')===paint)
 $('hint').textContent=paint?'Tap or drag over blocks to paint.':'Choose a color to light every block.'
 $('fill').innerHTML=paint?svg('Check')+'Done':svg('PaintBucket')+'Apply color'
 $('dark').innerHTML=svg('Power')+(paint?'Off brush':'Lights off')
}
for(const b of $('target').children)b.onclick=()=>mode(b.dataset.mode==='paint')
function paintTint(){
 const c=tint(color),power=num('power')*.01
 return mul(c,power*(1.06-.38*Math.min(...c)))
}
function apply(){
 if(!brush||selected)hold()
 if(brush){
    if(!selected)return
    scene.tiles[selected]=paintTint()
 }else{
    delete scene.frozen
    scene.tiles={}
    scene.base=paintTint()
 }
 refresh()
}
function picker(){
 const parts=[5,3,1].map(n=>{
   const k=(n+hue/60)%6
   return Math.round(val*(1-sat*clamp(Math.min(k,4-k)))*255)
 })
 color='#'+parts.map(c=>c.toString(16).padStart(2,'0')).join('')
 $('hex').value=color
 $('hue').value=hue
 $('palette').firstElementChild.style.cssText='left:'+sat*100+'%;top:'+(1-val)*100+'%'
 document.documentElement.style.setProperty('--hue','hsl('+hue+' 100% 50%)')
 document.documentElement.style.setProperty('--color',color)
 each('#swatches button',el=>el.classList.toggle('on',el.dataset.hex===color))
}
function setColor(hex){
 const [r,g,b]=hex.replace('#','').match(/../g).map(v=>parseInt(v,16)/255)
 val=Math.max(r,g,b)
 const d=val-Math.min(r,g,b)
 sat=val===0?0:d/val
 if(d>0)hue=(360+60*(val===r?(g-b)/d:val===g?(b-r)/d+2:(r-g)/d+4))%360
 if(num('power')===0){$('power').value=82;range($('power'))}
 picker()
}
const swatches={
 'Scarlet':'#ff3842','Tangerine':'#ff8421','Saffron':'#ffd65b','Mint':'#42efac',
 'Cyan':'#33d9ff','Cobalt':'#4371ff','Violet':'#a15bff','Bubblegum':'#ff58bb','White':'#ffffff',
 'Ruby':'#a60939','Salmon':'#ff926e','Champagne':'#ffe0ab','Lime':'#bdff48','Jade':'#10b48d',
 'Glacier':'#90f3ff','Periwinkle':'#a5b2ff','Lilac':'#e1b4ff','Blush':'#ffc0d3'
}
for(const [label,s] of Object.entries(swatches)){
 const el=document.createElement('button')
 el.title=label
 el.ariaLabel=label+' '+s
 el.dataset.hex=s
 el.style.background=s
 el.onclick=()=>{remember();setColor(s);apply();save()}
 $('swatches').append(el)
}
$('hex').onchange=()=>{
 const hex=$('hex').value.trim()
 if(/^#?[a-f\d]{6}$/i.test(hex)){remember();setColor(hex);apply();save()}
 else picker()
}
$('hex').onkeydown=e=>{if(e.key==='Enter')$('hex').blur()}
function pick(e){
 const r=$('palette').getBoundingClientRect()
 sat=clamp((e.clientX-r.left)/r.width)
 val=1-clamp((e.clientY-r.top)/r.height)
 picker();apply()
}
$('palette').onpointerdown=e=>{remember();$('palette').setPointerCapture(e.pointerId);pick(e)}
$('palette').onpointermove=e=>{if($('palette').hasPointerCapture(e.pointerId))pick(e)}
$('palette').onlostpointercapture=save
for(const id of ['power','hue']){
 const el=$(id)
 el.onpointerdown=remember
 el.onkeydown=e=>{if(e.key.startsWith('Arrow'))remember()}
 el.oninput=()=>{
   if(id==='hue'){
     hue=num(id)
     if(sat===0)sat=.9
     if(val===0)val=1
     if(num('power')===0){$('power').value=82;range($('power'))}
   }
   picker();apply()
 }
 el.onchange=save
}
$('fill').onclick=()=>{
 if(brush){open();return}
 remember()
 if(!num('power')){$('power').value=82;range($('power'))}
 apply();save()
}
$('dark').onclick=()=>{
 remember()
 $('power').value=0;range($('power'))
 apply();save()
 if(brush)notify('Tap blocks to turn them off')
}
setColor('#ff9955')
refresh()
const canvas=$('glass')
let targetX=0,targetY=0,last=null,gesture=null,previousTap=null,adjusting=false
function stroke(e,initial=false){
 const [x,y]=wall.unproject(e.clientX/innerWidth,1-e.clientY/innerHeight).map(Math.floor)
 const key=x+','+y
 if(key===selected&&!initial)return
 if(!initial&&last){
   const [a,b]=last,n=Math.max(Math.abs(a-x),Math.abs(b-y))
   for(let i=1;i<n;i++)scene.tiles[Math.round(a+(x-a)*i)+','+Math.round(b+(y-b)*i)]=paintTint()
 }
 selected=key;last=[x,y]
 $('marker').hidden=false
 const points=[[.04,.04],[.96,.04],[.96,.96],[.04,.96]].map(([dx,dy])=>{
   const [u,v]=wall.project(x+dx,y+dy)
   return [u*innerWidth,(1-v)*innerHeight].join(',')
 })
 $('marker').querySelector('polygon').setAttribute('points',points.join(' '))
 $('hint').textContent='Adjust this block or paint another.'
 apply()
}
function setTilt(yaw,pitch){
 $('angle').value=Math.round(yaw)
 $('pitch').value=Math.round(pitch)
 range($('angle'));range($('pitch'))
 wall.tilt(num('angle'),num('pitch'))
 dirty=true
}
canvas.onpointerdown=e=>{
 if(gesture||!e.isPrimary||e.button!==0)return
 const paint=panel==='lights'&&brush
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:num('angle'),pitch:num('pitch'),paint,moved:false}
 canvas.setPointerCapture(e.pointerId)
 if(paint){
    previousTap=null
    remember()
    stroke(e,true)
 }else{
    canvas.classList.add('tilting')
    targetX=targetY=0
 }
}
function drag(e){
 const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
 if(!gesture.moved&&Math.hypot(dx,dy)<4)return
 gesture.moved=true
 previousTap=null
 setTilt(gesture.yaw+dx*85/innerWidth,gesture.pitch-dy*72/innerHeight)
}
canvas.onpointermove=e=>{
 if(gesture){
    if(gesture.id!==e.pointerId)return
    if(gesture.paint)stroke(e)
    else drag(e)
    return
 }
 if(!$('parallax').checked||e.pointerType==='touch')return
 targetX=(e.clientX/innerWidth-.5)*1.45
 targetY=(.5-e.clientY/innerHeight)*.96
}
function finishGesture(e){
 if(!gesture||gesture.id!==e.pointerId)return
 const ended=e.type==='pointerup'
 if(gesture.paint){
    if(ended)stroke(e)
    last=null
    save()
 }else{
    if(ended)drag(e)
    if(ended&&!gesture.moved){
       if(document.body.classList.contains('clean'))clean(false)
       else if(panel)open()
       else if(previousTap&&e.timeStamp-previousTap.t<370&&Math.hypot(e.clientX-previousTap.x,e.clientY-previousTap.y)<24){
          previousTap=null
          setTilt(0,0)
       }else previousTap={x:e.clientX,y:e.clientY,t:e.timeStamp}
    }
    canvas.classList.remove('tilting')
    dirty=true
 }
 gesture=null
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finishGesture
canvas.onpointerleave=()=>{targetX=targetY=0}
$('parallax').onchange=()=>{targetX=targetY=0}
function resize(){
 wall.resize(1.095*num('scale')/100,num('angle'),num('pitch'))
 if(mapped&&brush&&panel==='lights')mapLayout()
 $('marker').hidden=true
 selected=null
 dirty=true
}
// Accumulate fractional trackpad motion even when the slider hasn't moved a full step.
const scale=$('scale')
let zoom=num('scale'),zoomTimer
canvas.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||!e.deltaY||gesture?.paint)return
 e.preventDefault()
 const unit=e.deltaMode===1?32:e.deltaMode===2?innerHeight:1
 zoom=Math.max(+scale.min,Math.min(+scale.max,zoom*Math.exp(-e.deltaY*unit*.0015)))
 if(Math.round(zoom)===num('scale'))return
 scale.value=Math.round(zoom)
 range(scale)
 resize()
 clearTimeout(zoomTimer)
 zoomTimer=setTimeout(()=>{zoomTimer=undefined;dirty=true},140)
},{passive:false})
window.onresize=()=>{resize();each('section',el=>el.style.translate='')}
for(const [id] of settings){
 $(id).onpointerdown=()=>{adjusting=true}
 $(id).onpointerup=$(id).onpointercancel=$(id).onlostpointercapture=()=>{adjusting=false;dirty=true}
 $(id).oninput=()=>{
    if(id==='scale'){zoom=num('scale');resize()}
    if(id==='angle'||id==='pitch')setTilt(num('angle'),num('pitch'))
    dirty=true
 }
}
$('reset').onclick=()=>{
 for(const [id] of settings){$(id).value=$(id).defaultValue;range($(id))}
 zoom=num('scale')
 $('parallax').checked=true
 targetX=targetY=0
 resize()
}
document.onkeydown=e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.target.id==='hex'||e.target.tagName==='SELECT')return
 if(e.code==='Space'&&!e.repeat){e.preventDefault();run(!playing)}
 if(e.target.tagName!=='INPUT'&&['ArrowRight','ArrowLeft'].includes(e.code)){
    const i=(names.indexOf(scene.name)+(e.code==='ArrowRight'?1:-1)+names.length)%names.length
    e.preventDefault()
    $('gallery').children[i].click()
    if(document.body.classList.contains('clean'))notify(names[i])
 }
 if(e.code==='KeyF')$('full').click()
 if(e.code==='KeyH')clean(!document.body.classList.contains('clean'))
 if(e.code==='Escape'){open();clean(false)}
}
function render(){
 const {u}=wall
 u.cavity.value=num('cavity')/100
 u.sun.value=1.6*(num('sun')/100)**1.47
 u.wave.value=num('wave')/100
 u.gloss.value=num('gloss')/100
 u.bloom.value=num('bloom')*.00085
 audio.reflection(u.musicLight.value)
 const intensity=num('brightness')/100
 wall.draw((x,y)=>{
    const [a,b]=wall.project(x+.5,y+.5)
    const rgb=lamp(x,y)
    return mul(rgb,intensity*audio.response(clamp(a),clamp(b)))
 },adjusting||!!zoomTimer||!!(gesture?.moved&&!gesture.paint))
 redrawMap()
 dirty=false
}
let prev=0
function tick(now){
 requestAnimationFrame(tick)
 let dt=Math.min(.12,(now-prev)/1000)
 prev=now
 if(playing){
    clock+=dt*num('speed')
    if(audio.active)audio.update(dt)
    if(looping||(!scene.base&&scene.frozen==null)||audio.active)dirty=true
 }
 const eye=wall.eye
 if(Math.abs(eye.x-targetX)+Math.abs(eye.y-targetY)>.003){
    const ease=dt>.054?1:1-Math.exp(-dt*10)
    eye.x+=(targetX-eye.x)*ease;eye.y+=(targetY-eye.y)*ease
    dirty=true
 }
 if(dirty)render()
}
canvas.addEventListener('environment',()=>{dirty=true})
canvas.addEventListener('webglcontextrestored',resize)
resize()
requestAnimationFrame(tick)

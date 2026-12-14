import track from './demo.mp3'
import {clamp} from './shows.js'
export function music($,notify,run,range,redraw){
 let ctx,fft,kickFFT,gain,media,stream,input,url,version=0,source='',pending=false
 let beat=0,mean=0,mode='pulse',playing=false
 const reflections=$('musicReflections')
 const bassBins=new Float32Array(8)
 let bassMean=0,bassPeak=0,cooldown=0,kick=0,energy=0
 try{reflections.checked=localStorage.getItem('vitro-reflections')!=='off'}catch{}
 reflections.onchange=()=>{
   try{localStorage.setItem('vitro-reflections',reflections.checked?'on':'off')}catch{}
   redraw()
 }
 const devices=navigator.mediaDevices
 const bins=new Uint8Array(1024)
 const waveform=new Float32Array(2048)
 const levels=new Float32Array(16)
 const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 const closeTracks=s=>s?.getTracks().forEach(t=>t.stop())
 const micOptions=id=>({audio:{
   ...(id?{deviceId:{exact:id}}:{}),echoCancellation:false,noiseSuppression:false,autoGainControl:false
 }})
 $('share').hidden=!devices?.getDisplayMedia
 const sync=()=>{
    $('idle').hidden=!!input||pending
    $('active').hidden=!input||pending
    $('waiting').hidden=!pending
    $('sound').classList.toggle('live',!!input)
    $('volume').parentElement.hidden=$('seek').hidden=!!stream
    $('liveAudio').hidden=!stream
    $('inputLabel').hidden=source!=='mic'
 }
 function stop(){
   version++
   pending=false
   input?.disconnect()
   if(media){media.pause();media.removeAttribute('src');media.load()}
   closeTracks(stream)
   if(url)URL.revokeObjectURL(url)
   media=input=stream=url=null
   source=''
   $('level').value=0
   $('device').replaceChildren()
   resetLevels()
   sync()
   redraw()
 }
 async function listInputs(){
   if(source!=='mic'||!stream)return
   const current=stream
   const t=stream.getAudioTracks()[0]
   const id=t.getSettings().deviceId
   const list=$('device')
   let inputs=[]
   try{inputs=(await devices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId)}catch{}
   if(stream!==current)return
   const options=inputs.map((d,i)=>new Option(d.label||'Input '+(i+1),d.deviceId))
   if(!inputs.some(d=>d.deviceId===id))options.unshift(new Option(t.label||'Default input',id||''))
   list.replaceChildren(...options)
   list.value=id||''
   list.disabled=false
 }
 devices?.addEventListener?.('devicechange',listInputs)
 function connectLive(live){
    const audioTrack=live.getAudioTracks()[0]
    if(!audioTrack||audioTrack.readyState==='ended')throw new Error('No live audio')
    const node=ctx.createMediaStreamSource(live)
    node.connect(fft)
    input?.disconnect()
    closeTracks(stream)
    resetLevels()
    stream=live
    input=node
    audioTrack.enabled=playing
    audioTrack.onended=()=>{
       if(stream===live){stop();notify('Audio input disconnected')}
    }
    $('track').textContent=source==='share'?'Shared audio':audioTrack.label||'Audio input'
    $('level').value=0
    listInputs()
 }
 $('device').onchange=async()=>{
   const ticket=++version
   $('device').disabled=true
   let next
   try{
     next=await devices.getUserMedia(micOptions($('device').value))
     if(ticket!==version){closeTracks(next);return}
     connectLive(next)
   }catch{
     closeTracks(next)
     if(ticket!==version)return
     notify('Could not switch inputs. The previous input is still selected.')
     listInputs()
   }
 }
 async function start(kind,file){
   stop()
   const ticket=version
   let live
   source=kind
   const capture=kind==='mic'||kind==='share'
   try{
     if(!ctx){
       ctx=new AudioContext()
       fft=ctx.createAnalyser()
       fft.fftSize=2048;fft.smoothingTimeConstant=.54
       fft.minDecibels=-90;fft.maxDecibels=-10
       // A short, unsmoothed analysis window catches the attack while the
       // longer spectrum above keeps the equalizer steady.
       kickFFT=ctx.createAnalyser()
       kickFFT.fftSize=ctx.sampleRate>64000?2048:1024
       kickFFT.smoothingTimeConstant=0
       fft.connect(kickFFT)
       gain=ctx.createGain()
       gain.connect(ctx.destination)
       gain.gain.value=+$('volume').value/100
     }
     // Request capture during this click, while the browser has user activation.
     const resume=ctx.resume()
     if(capture){
       pending=true
       $('request').textContent=kind==='mic'?'Allow microphone access to choose an input device.':'Choose a tab or screen and enable audio sharing.'
       sync()
       live=await (kind==='mic'?devices.getUserMedia(micOptions()):devices.getDisplayMedia({
          video:true,audio:{suppressLocalAudioPlayback:false},systemAudio:'include',selfBrowserSurface:'exclude'
       }))
       // Browsers require a video track to start display sharing. Never render
       // or record it. Only audio reaches the analyser, with no speaker loop.
       live.getVideoTracks().forEach(t=>t.stop())
       if(ticket!==version){closeTracks(live);return}
       if(!live.getAudioTracks().length){
         closeTracks(live);stop();notify('No audio shared. Choose a tab and enable “Share audio”.')
         return
       }
     }
     await resume
     if(ticket!==version){closeTracks(live);return}
     if(capture)connectLive(live)
     else{
       const blob=file||new Blob([Uint8Array.from(atob(track),c=>c.charCodeAt(0))],{type:'audio/mpeg'})
       url=URL.createObjectURL(blob)
       media=new Audio(url)
       media.loop=true
       input=ctx.createMediaElementSource(media)
       input.connect(gain)
       input.connect(fft)
       $('track').textContent=file?.name||'After Hours'
       await media.play()
       if(ticket!==version)return
     }
     pending=false
     sync()
     run(true)
   }catch(e){
     closeTracks(live)
     if(ticket!==version)return
     stop()
     if(kind==='share')notify('Audio sharing cancelled or unavailable in this browser.')
     else if(kind==='mic')notify(e.name==='NotAllowedError'?'Allow microphone access in site permissions.':'No audio input available. Check your device.')
     else notify('Unable to play this track. Try MP3 or WAV.')
   }
 }
 $('cancel').onclick=stop
 $('share').onclick=()=>start('share')
 window.addEventListener('pagehide',()=>{if(pending||stream)stop()})

 $('volume').oninput=()=>{if(gain)gain.gain.setTargetAtTime(+$('volume').value/100,ctx.currentTime,.02)}
 $('seek').oninput=()=>{if(media)media.currentTime=+$('seek').value}
 $('eject').onclick=stop
 $('demo').onclick=()=>start('demo')
 $('mic').onclick=()=>start('mic')
 $('open').onclick=()=>$('file').click()
 $('file').onchange=e=>{
   if(e.target.files[0])start('file',e.target.files[0])
   e.target.value=''
 }
 window.addEventListener('dragover',e=>{e.preventDefault();$('drop').hidden=false})
 window.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('drop').hidden=true})
 window.addEventListener('drop',e=>{
   e.preventDefault();$('drop').hidden=true
   if(e.dataTransfer.files.length)start('file',e.dataTransfer.files[0])
 })
 for(const el of $('react').children)el.onclick=()=>{
    redraw()
    mode=el.dataset.type
    for(const b of $('react').children)b.classList.toggle('on',b===el)
 }
 function toggle(on){
   playing=on
   if(media){
      if(on)media.play().catch(()=>notify('Press play to resume audio'))
      else media.pause()
   }
   if(stream)stream.getTracks().forEach(t=>t.enabled=on)
   if(!on)$('level').value=0
   if(input)update(0)
 }
 function resetLevels(){
   mean=beat=bassMean=bassPeak=cooldown=kick=energy=0
   levels.fill(0)
 }
 function updateKick(dt){
   kickFFT.getFloatFrequencyData(bassBins)
   let power=0
   const hz=ctx.sampleRate/kickFFT.fftSize
   for(let i=1;i<bassBins.length&&i*hz<=155;i++)power+=10**(bassBins[i]/10)
   const bass=Math.sqrt(power)
   // Use the recent peak to adapt to input gain, and require a rise above
   // the local average so sustained notes don't keep retriggering the hit.
   bassPeak=Math.max(.001,bass,bassPeak*Math.exp(-dt*.15))
   cooldown-=dt
   kick*=Math.exp(-dt*14)
   if(cooldown<=0&&bass>.8*bassPeak&&bass>1.32*bassMean){
      kick=1
      cooldown=.22
   }
   bassMean+=(bass-bassMean)*(1-Math.exp(-dt*7))
 }
 function update(dt){
   if(!input)return
   if(!$('music').hidden){
     if(media&&isFinite(media.duration)){
       $('time').textContent=stamp(media.currentTime)+' / '+stamp(media.duration)
       $('seek').max=media.duration
       $('seek').value=media.currentTime
       range($('seek'))
     }else $('time').textContent=playing?'Listening':'Paused'
   }
   if(!playing)return
   if(stream&&!$('music').hidden){
     fft.getFloatTimeDomainData(waveform)
     let peak=0
     for(const sample of waveform)peak=Math.max(peak,Math.abs(sample))
     $('level').value=Math.max(clamp(1+Math.log10(Math.max(1e-4,peak))/3),$('level').value*Math.exp(-dt*6))
   }
   fft.getByteFrequencyData(bins)
   let low=0,peakLevel=0
   for(let i=0;i<16;i++){
      const bin=k=>Math.max(1,Math.round(45*260**(k/16)*fft.fftSize/ctx.sampleRate))
      const first=bin(i),last=Math.max(first+1,bin(i+1))
      let peak=0,avg=0
      for(let b=first;b<last;b++){
         peak=Math.max(peak,bins[b]||0)
         avg+=bins[b]||0
      }
      const v=clamp(((peak*.66+.34*avg/(last-first))/255-.32)*1.39+i*.009)
      levels[i]=Math.max(v,levels[i]*Math.exp(-dt*5.4))
      peakLevel=Math.max(peakLevel,v)
      if(i<4)low=Math.max(low,v)
   }
   mean+=(low-mean)*(1-Math.exp(-dt*3.7))
   beat=Math.max(clamp((low-mean)*5.6+.19*low),beat*Math.exp(-dt*7))

   updateKick(dt)
   energy=Math.max(peakLevel,energy*Math.exp(-dt*6))
 }
 function response(u,v){
    if(!input)return 1
    const amp=+$('sensitivity').value/100
    const index=Math.floor(clamp(u,.999)*16)
    const value=levels[index]
    if(mode==='bands')return .08+2.1*clamp((value*amp-v)*6+.64)
    const freq=levels[Math.floor(clamp(.63*u+.37*v,.999)*16)]
    return .21+amp*(2.48*beat**2*(1.12-.62*v)+1.85*freq**3)
 }
 function reflection(target){
   const gain=input&&reflections.checked?+$('sensitivity').value/100:0
   // Keep the strip anchored. Each hit nudges it across the ripples and
   // briefly brightens its core, then it snaps back to the same resting spot.
   target.set(-.035+.026*kick,.045-.005*kick,gain*(.13*energy+1.32*kick))
 }
 return {toggle,update,response,reflection,get active(){return !!input}}
}

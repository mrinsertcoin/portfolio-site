'use strict';
window.instrumentParams={
 exo:['metal','light','drift','air','speed','width','space','echo','swell','level'],
 abyss:['pressure','depth','breath','fracture','speed','width','chamber','mass','swell','level'],
 rift:['position','density','size','spray','speed','width','space','pitch','jitter','level']
};
window.createInstrument=({id,clock,tempo,allowed,modulate,read,commit,snapshot,listen,playing,range,take,indicator})=>{
 const $=key=>document.getElementById(id+key),orb=$('Orb'),ctx=orb.getContext('2d');
 const rift=id==='rift',abyss=id==='abyss',params=window.instrumentParams[id],label=k=>k[0].toUpperCase()+k.slice(1);
 const chords=[[0,7,12,19,24],[0,7,12,15,26],[0,5,12,19,26],[0,1,7,13,22]];
 const names='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ');
 const spec=window.foundry[id],canOrbit=id==='exo'||abyss;
 if(!canOrbit)$('Orbit')?.remove();
 const recipe=n=>engineRecipe(id,n);
 const initial=recipe(0);
 let legacy,converted;
 function current(){
  const p=read()||initial;
  if(p.axisX)return p;
  if(legacy!==p){legacy=p;converted={...initial,...p,metal:50*(1+p.x),light:50*(1+p.y)}}
  return converted
 }
 let solo=false,graph=null,frame=0,visible=false,previous=0,gesture=null;
 const tau=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function pointBase(p,t){
  if(!canOrbit||!p.orbit)return [p.x,p.y];
  const phase=t*tau/(48-44*p.speed/100);
  const x=p.x+.32*Math.sin(phase),y=p.y+.28*Math.sin(phase*.73+1.4);
  if(rift)return [clamp(x,-1,1),clamp(y,-1,1)];
  const d=Math.max(1,Math.hypot(x,y));return [x/d,y/d]
 }
 let performanceTools;
 const point=(p,t)=>performanceTools?performanceTools.position(p,t):pointBase(p,t);
 function mapped(t){
  const p=current(),[x,y]=point(p,t);
  const q={...p,[p.axisX]:(x+1)*50,[p.axisY]:(y+1)*50};
  performanceTools?.blend(p,[x,y],q);
  modulate(q);
  if(rift&&p.freeze)q.position=p.lock;
  return q
 }
 // Free-running carriers with slow stereo drift and a damped recirculating echo.
 function synth(ac,out){
  const node=(type,value)=>{const a=ac.createOscillator();a.type=type;a.frequency.value=value;a.start();return a};
  const gain=v=>{const g=ac.createGain();g.gain.value=v;return g};
  const eq=(type,hz,q=.7)=>{const f=ac.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;return f};
  const bus=gain(1),cut=eq('lowpass',820),level=gain(0),reverb=gain(0),air=gain(0);
  const room=ac.createConvolver(),ir=ac.createBuffer(2,Math.floor(ac.sampleRate*4.2),ac.sampleRate);
  for(let i=0;i<2;i++){
   const data=ir.getChannelData(i);
   for(let j=0;j<data.length;j++)data[j]=(Math.random()*2-1)*(1-j/data.length)**3*Math.min(1,j/1350)
  }
  room.buffer=ir;
  const noise=ac.createBufferSource(),wind=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),n=wind.getChannelData(0);
  for(let i=0;i<n.length;i++)n[i]=(Math.random()*2-1)*Math.min(1,i/500,(n.length-i)/500);
  noise.buffer=wind;noise.loop=true;noise.start();
  const breeze=eq('bandpass',900,2.2);noise.connect(breeze).connect(air).connect(bus);
  const voices=chords[0].map((_,i)=>{
   const carrier=node('sine',110),mod=node('sine',220),index=gain(0),pan=ac.createStereoPanner();
   const body=gain([.29,.19,.15,.11,.075][i]),tremolo=gain(.036);
   const pulse=node('sine',.051+i*.017);pulse.connect(tremolo).connect(body.gain);
   mod.connect(index).connect(carrier.frequency);
   carrier.connect(body).connect(pan).connect(bus);
   return {carrier,mod,index,pan,pulse}
  });
  const delay=ac.createDelay(1),feedback=gain(.46),send=gain(0),returnEQ=eq('lowpass',2900);
  delay.delayTime.value=.537;
  bus.connect(eq('highpass',47)).connect(cut).connect(level);
  cut.connect(send).connect(delay).connect(returnEQ).connect(feedback).connect(delay);
  returnEQ.connect(level);returnEQ.connect(room);
  cut.connect(room).connect(reverb).connect(level);
  const start=ac.currentTime;
  const set=(param,v,t=.075)=>param.setTargetAtTime(v,ac.currentTime,t);
  let live=false,interval,disposeTimer;
  function update(){
   const t=ac.currentTime-start,p=mapped(t),metal=p.metal/100,y=p.light/50-1;
   const f=440*2**((p.root-69)/12);
   voices.forEach(({carrier,mod,index,pan},i)=>{
    const phase=t*(.083+i*.041)*(1+p.speed*.032)+i*2.39;
    const hz=f*2**((chords[p.chord][i]+Math.sin(phase)*p.drift*.0025)/12);
    set(carrier.frequency,hz);set(mod.frequency,hz*(1+.414*metal+.001*i));
    set(index.gain,hz*(.015+metal**2*1.65)*(1+Math.sin(phase*.66)*.27));
    set(pan.pan,Math.sin(phase*.71)*p.width*.009)
   });
   set(cut.frequency,240*40**((y+1)/2));set(breeze.frequency,330*9**((y+1)/2));
   set(air.gain,p.air*.007);set(reverb.gain,p.space*.018);
   set(send.gain,p.echo*.005);set(feedback.gain,.23+p.echo*.0049);
   set(level.gain,p.level*.009*(.8+.18*Math.sin(t*.51)),.12)
  }
  const fade=gain(0),meter=ac.createAnalyser(),bins=new Uint8Array(128);meter.fftSize=256;level.connect(fade).connect(meter).connect(out);
  function power(on,quick=false){
   if(on===live&&!quick)return;
   live=on;clearInterval(interval);clearTimeout(disposeTimer);
   const p=mapped(ac.currentTime-start);
   if(on){update();interval=setInterval(update,50);set(fade.gain,1,.025+.016*p.swell)}
   else{
    set(fade.gain,0,quick ? .003 : .035+.004*p.swell);
    disposeTimer=setTimeout(()=>{if(!live&&graph?.context===ac)destroy()},3000)
   }
  }
  function destroy(){
   clearInterval(interval);clearTimeout(disposeTimer);
   meter.disconnect();fade.disconnect();feedback.disconnect();noise.stop();
   voices.forEach(v=>{v.carrier.stop();v.mod.stop();v.pulse.stop()});
   if(graph?.context===ac)graph=null
  }
  return {spectrum(){meter.getByteFrequencyData(bins);return bins},context:ac,power,destroy,time:()=>ac.currentTime-start}
 }
 const low=abyss||spec?29:33;
 if(rift){
  ['Choir','Chimes','Steel','Embers','My clip'].forEach((name,i)=>$('Root').add(new Option(name,i)));
  $('Import').onclick=()=>$('File').click();
  $('File').onchange=()=>{const file=$('File').files[0];$('File').value='';if(file)loadClip(file)};
  $('Take').onclick=()=>{if(!take())$('Status').textContent='Record a WAV first, then choose Last take.';else loadClip(null)};
  async function loadClip(file){
   const before=read();
   $('Import').disabled=$('Take').disabled=true;
   $('Status').textContent='Preparing audio…';
   try{
    const blob=file||await (await fetch(take())).blob();
    if(blob.size>32000000)throw Error('Choose a clip under 32 MB.');
    const ac=new OfflineAudioContext(1,1,22050);
    const decoded=await ac.decodeAudioData(await blob.arrayBuffer());
    const length=Math.min(66150,decoded.length);
    if(length<2205)throw Error('Choose at least 0.1 seconds of audio.');
    const a=decoded.getChannelData(0),b=decoded.getChannelData(decoded.numberOfChannels-1);
    const pcm=new Int16Array(length);
    for(let i=0;i<length;i++)pcm[i]=Math.round(32767*clamp((a[i]+b[i])*.5,-1,1));
    let raw='';
    for(const byte of new Uint8Array(pcm.buffer))raw+=String.fromCharCode(byte);
    if(read()!==before||$('Panel').hidden)throw Error('Patch changed. Load your sample again.');
    edit({root:4,clip:btoa(raw),clipName:(file?.name||'Studio take').slice(0,55),freeze:false},true,true)
   }catch(e){$('Status').textContent=e.name==='EncodingError'?'Cannot decode that file. Try a WAV.':e.message}
   finally{$('Import').disabled=$('Take').disabled=false}
  }
  $('Freeze').onclick=()=>edit({freeze:!current().freeze,lock:mapped(graph?.time()||0).position})
 }else for(let i=low;i<=(abyss||spec?48:60);i++)$('Root').add(new Option(names[i%12]+(Math.floor(i/12)-1),i));
 const axes=params.slice(0,-1);
 for(const axis of ['X','Y']){
  const control=$(axis),key='axis'+axis,other=axis==='X'?'axisY':'axisX';
  for(const k of axes)control.add(new Option(label(k),k));
  control.onchange=()=>{
   const p=current(),q=mapped(graph?.time()||0);
   const patch={[key]:control.value,[p[key]]:q[p[key]]};
   if(control.value===p[other])patch[other]=p[key];
   edit(patch)
  }
 }
 let dials=[],routing='';
 function renderDials(p){
  const signature=p.axisX+p.axisY;
  if(routing!==signature){
   routing=signature;$('Dials').replaceChildren();
   dials=params.filter(k=>k!==p.axisX&&k!==p.axisY).map(k=>{
    const d=range($('Dials'),label(k),0,100,'%',()=>Math.round(current()[k]),v=>edit({[k]:v},false),id+label(k));
    d.input.dataset.parameter=k;return d
   })
  }
  dials.forEach(d=>d.sync())
 }
 const audible=()=>playing()?current().on&&allowed():solo;
 const help=$('Hint').textContent;
 function sync(){
  const p=current(),active=audible();
  if(active&&!graph)graph=spec?window.newVoice(id,...listen(),mapped,()=>{graph=null},clock,tempo):id==='exo'?synth(...listen()):window.buildInstrument(id,...listen(),mapped,()=>{graph=null});
  graph?.power(active);
  if(id==='tension')$('Release').disabled=playing()&&!allowed();
  $('Listen').disabled=playing();
  $('Listen').textContent=solo?'■ Stop':'▶ Listen';
  $('Layer').ariaPressed=String(p.on);
  $('Layer').textContent=p.on?'Layer on':'Layer off';
  indicator.classList.toggle('live',p.on);
  if(canOrbit)$('Orbit').ariaPressed=String(p.orbit);
  $('Preset').selectedIndex=p.preset;
  $('Root').value=p.root;$('Chord').selectedIndex=p.chord;
  $('X').value=p.axisX;$('Y').value=p.axisY;
  if(rift){
   $('Freeze').ariaPressed=String(p.freeze);
   $('Root').options[4].disabled=!p.clip;
   $('Status').textContent=p.root===4?p.clipName+' · '+(Math.floor(p.clip.length*3/4)/44100).toFixed(1)+' s · stored in project':'Use the first 3 s of a file or your latest WAV.'
  }
  renderDials(p);performanceTools?.refresh();
  $('Hint').textContent=id==='tension'?(p.axisX==='pressure'&&p.axisY==='friction'?help:'Pull starts from slack. Set pressure for the load and friction for the roughness. Release to let go.'):solo?'Listening solo. Drag to play, or use the arrow keys. '+(p.on?'Press Play to hear it with your loop.':'Turn Layer on to include this sound in your loop.' ):(rift&&p.axisX!=='position'?'Move the pad to play both axes. Freeze holds the current scan position.':help);
  draw()
 }
 function edit(patch,done=true,play=false){
  if(done)snapshot();
  const p={...current(),preset:4,...patch};
  if(!canOrbit)p.orbit=false;
  if(p.morph&&patch.morph===undefined&&Object.keys(patch).some(k=>axes.includes(k)||['axisX','axisY','root','chord'].includes(k)))p.morph=false;
  if((patch.orbit||patch.x!==undefined)&&!patch.path&&p.path?.enabled)p.path={...p.path,enabled:false};
  if(!p.morph&&!rift){
   const radius=Math.max(1,Math.hypot(p.x,p.y));p.x/=radius;p.y/=radius
  }
  if(play){if(playing())p.on=true;else solo=true}
  commit(p,done);sync()
 }
 if(id==='tension')$('Release').onclick=()=>{
  if(audible())graph.cable.release();
  else if(!playing()){solo=true;sync()}
  else if(!current().on)edit({on:true});
  draw()
 };
 $('Listen').onclick=()=>{solo=!solo;sync()};
 $('Layer').onclick=()=>edit({on:!current().on,preset:current().preset});
 if(canOrbit)$('Orbit').onclick=()=>edit({orbit:!current().orbit,preset:current().preset},true,!current().orbit);
 $('Preset').onchange=e=>edit({...recipe(e.target.selectedIndex),level:current().level,orbit:canOrbit&&current().orbit,on:current().on},true,true);
 $('Root').onchange=e=>edit({root:+e.target.value});
 $('Chord').onchange=e=>edit({chord:e.target.selectedIndex});
 $('Generate').onclick=()=>{
  const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),a=Math.random()*tau,r=.8*Math.sqrt(Math.random());
  const patch=Object.fromEntries(axes.map(k=>[k,rand(12,86)]));
  edit({...patch,root:rift?current().root:rand(low,abyss||spec?44:55),chord:rand(0,3),x:r*Math.cos(a),y:r*Math.sin(a),orbit:canOrbit&&current().orbit,freeze:false},true,true)
 };
 function layout(){
  const w=orb.clientWidth,h=orb.clientHeight;
  return {w,h,cx:w/2,cy:(h-32)/2,r:Math.min(w*.409,(h-48)*.444)}
 }
 function move(x,y){
  const square=rift||current().morph;
  if(square){x=clamp(x,-1,1);y=clamp(y,-1,1)}
  const d=square?1:Math.max(1,Math.hypot(x,y));
  if(performanceTools.touch(x/d,y/d))return;
  edit({x:x/d,y:y/d,orbit:false},false,true)
 }
 let recordingDrag=false;
 function drag(e){
  if(gesture!==e.pointerId||(recordingDrag&&!performanceTools.armed()))return;
  const b=orb.getBoundingClientRect(),{cx,cy,r}=layout();
  move((e.clientX-b.left-cx)/r,(cy-e.clientY+b.top)/r)
 }
 orb.onpointerdown=e=>{
  if(gesture!==null||e.button!==0)return;
  recordingDrag=performanceTools.armed();if(!recordingDrag)snapshot();gesture=e.pointerId;orb.setPointerCapture(gesture);drag(e)
 };
 orb.onpointermove=drag;
 orb.onlostpointercapture=e=>{if(gesture===e.pointerId){gesture=null;performanceTools.release();if(!recordingDrag)commit(current(),true);recordingDrag=false}};
 orb.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1],Home:[0,0]}[e.key];
  if(!delta)return;
  e.preventDefault();if(!e.repeat&&!performanceTools.armed())snapshot();
  const [x,y]=e.key==='Home'?[0,0]:point(current(),graph?.time()||0);
  move(x+delta[0]*.05,y+delta[1]*.05);if(!performanceTools.armed())commit(current(),true)
 };
 orb.onkeyup=()=>performanceTools.release();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const stars=Array.from({length:155},()=>[Math.random(),Math.random(),Math.random()]);
 function draw(){
  if(!visible)return;
  if(audible()&&!frame)frame=requestAnimationFrame(animate);
  const {w,h,cx,cy,r}=layout();if(r<=0)return;
  const ratio=Math.min(2,devicePixelRatio);
  if(orb.width!==Math.round(w*ratio)||orb.height!==Math.round(h*ratio)){
   orb.width=Math.round(w*ratio);orb.height=Math.round(h*ratio)
  }
  const p=current(),t=audible()?graph.time():0,[x,y]=point(p,t),u=reduced.matches?0:t;
  const q=mapped(t),bins=audible()?graph.spectrum():null;
  const ropeState=audible()?graph?.cable?.state():null;
  if(id==='tension'){
   const pressure=ropeState?.load||0,slip=Math.min(1,ropeState?.slip||0);
   const load=$('Load'),grip=$('Grip');
   load.value=Math.round(pressure*100)+' / '+Math.round(q.pressure)+'%';
   grip.value=Math.round(q.friction)+'%';
   load.nextElementSibling.firstChild.style.transform='scaleX('+pressure+')';
   grip.nextElementSibling.firstChild.style.transform='scaleX('+(q.friction*.01)+')';
   grip.nextElementSibling.style.setProperty('--slip',slip);
   const label=!ropeState?'Pull line':ropeState.hold?'Pull again':'Release';
   if($('Release').textContent!==label)$('Release').textContent=label
  }
  $('Read').textContent=p.morph?'DNA · '+Math.round((1+x)*50)+' / '+Math.round((1-y)*50):p.axisX.toUpperCase()+' '+Math.round(q[p.axisX])+' · '+p.axisY.toUpperCase()+' '+Math.round(q[p.axisY]);
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
  for(const [a,b,v] of stars){ctx.fillStyle='rgba(195,225,255,'+v*.63+')';ctx.fillRect(a*w,b*h,v+0.5,v+0.5)}
  ctx.translate(cx,cy);
  function circle(a,b,radius,color,fill=false){
   ctx.beginPath();ctx.arc(a,b,radius,0,tau);
   if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.stroke()}
  }
  if(spec)window.paintVoice(id,ctx,r,q,u,bins,reduced.matches?0:graph?.flash()||0,clock(u),ropeState);
  else if(abyss){
   const heat=q.pressure*.01,warp=q.fracture*.01;
   const glow=ctx.createRadialGradient(0,0,r*.17,0,0,r*1.34);
   ['#ffcc7b','#f1500d82','#81200966','#13060800'].forEach((c,i)=>glow.addColorStop([0,.13,.55,1][i],c));
   circle(0,0,r*1.34,glow,true);
   ctx.lineWidth=.85;
   for(let j=0;j<68;j++){
    const k=j/68,rad=r*(.19+.83*k**1.35),energy=(bins?.[Math.floor(k*13)]||0)/255;
    ctx.beginPath();
    for(let i=0;i<=138;i++){
     const a=tau*i/138;
     const twist=a+k*2.6+u*.16;
     const h=Math.sin(3*twist)*.077+Math.sin(7*twist-u*.54)*.04+warp*.039*Math.sin(19*a+k*9);
     const z=rad*(1+h*(.6+heat)+energy*.066*Math.sin(a*4+u)+.05*(x*Math.cos(a)-y*Math.sin(a)));
     ctx.lineTo(z*Math.cos(a)*1.07,z*Math.sin(a)*(.92-.1*y))
    }
    ctx.closePath();ctx.strokeStyle='hsla('+(45-36*k)+',100%,'+(73-28*k+energy*16)+'%,'+(.34+.37*(1-k)+.19*Math.sin(23*k-u))+')';ctx.stroke()
   }
   circle(0,0,r*.177,'#090407',true);
   ctx.shadowBlur=14;ctx.shadowColor='#ff921b';circle(0,0,r*.182,'#fff6b8');ctx.shadowBlur=0
  }else if(rift){
   const density=q.density/100,spread=q.spray/100,scan=q.position/100;
   ctx.save();ctx.globalCompositeOperation='lighter';
   const glow=ctx.createRadialGradient((scan-.5)*r,0,0,0,0,r*1.25);
   glow.addColorStop(0,'#be267c54');glow.addColorStop(.6,'#4420813b');glow.addColorStop(1,'#17081000');
   circle(0,0,r*1.25,glow,true);
   for(let i=0;i<1900+density*1600;i++){
    const a=i*1.7320508+u*(.12+q.speed*.002),k=(i*.61803399)%1;
    const energy=(bins?.[Math.floor(k*42)]||0)/255;
    const v=k*tau+u*.2,theta=a+v*1.3,band=Math.sin(v*3+scan*tau);
    const radius=.55+.108*band+(.13+.22*spread)*Math.cos(theta)+energy*.14+.07*Math.sin(i*78.23);
    const px=radius*Math.cos(v)*1.23+.14*Math.sin(theta)+.057*Math.cos(i*13.9);
    const py=radius*Math.sin(v)*.84+.19*Math.sin(theta+v)+.17*band+.057*Math.sin(i*26.7);
    const size=.6+1.5*(.5+.5*Math.sin(theta))+energy*1.1;
    ctx.fillStyle='hsla('+(253+88*k+18*Math.sin(v))+',100%,70%,'+(.27+.4*Math.abs(Math.cos(theta)))+')';
    ctx.fillRect(px*r,py*r,size,size)
   }
   ctx.restore();
   const peaks=graph?.wave();
   if(peaks){
    ctx.fillStyle='#ffaaeaa1';
    peaks.forEach((v,i)=>{
     const h=Math.max(1,v*23);
     ctx.fillRect(r*(i*2/peaks.length-1),r-h/2,1.3,h)
    })
   }
   ctx.strokeStyle='#ffb7ea99';ctx.beginPath();ctx.moveTo((scan*2-1)*r,-r);ctx.lineTo((scan*2-1)*r,r);ctx.stroke()
  }else{
  const glow=ctx.createRadialGradient(0,0,0,0,0,1.31*r);
  ['#061620','#102651','#3479a8','#64f7ff','#2466a545','#00000000'].forEach((c,i)=>glow.addColorStop([0,.53,.74,.761,.78,1][i],c));
  circle(0,0,1.31*r,glow,true);
  ctx.lineWidth=.85;circle(0,0,r*1.08,'#a5eaff40');
  ctx.save();ctx.rotate(-.34);
  for(let j=-38;j<=38;j++){
   const lat=j*.04,s=Math.sin(lat),c=Math.cos(lat);
   ctx.beginPath();
   for(let i=0;i<=120;i++){
    const a=i*tau/120,z=Math.sin(a)*c,b=Math.cos(a)*c;
    const wave=Math.sin(b*5+s*4+u*.36)*(.075+.048*x+(bins?.[2]||0)*.00026)+.046*Math.sin(10*b-7*s+u*.7);
    ctx.lineTo(r*b,r*(s+(.25+y*.09)*z+wave*z*z)*.94)
   }
   ctx.strokeStyle='hsla('+(189+22*s+15*x)+',95%,76%,'+(.26+.32*c)+')';ctx.stroke()
  }
  ctx.beginPath();ctx.ellipse(0,0,r*1.2,r*.46,0,0,tau);ctx.strokeStyle='#e7fcff88';ctx.stroke();
  circle(r*1.2*Math.cos(u*.19+3),r*.46*Math.sin(u*.19+3),2.6,'white',true);ctx.restore();
  }
  performanceTools.paint(ctx,r,x,y);
  const a=x*r,b=-y*r;
  ctx.shadowBlur=14;ctx.shadowColor='#ff6428';circle(a,b,7,'#ff632b',true);ctx.shadowBlur=0;
  ctx.lineWidth=1.5;circle(a,b,12,'white');circle(a,b,2,'white',true)
 }
 function animate(now){
  frame=0;if(!visible||!audible())return;
  if(now-previous>(reduced.matches?150:32)){previous=now;draw()}else frame=requestAnimationFrame(animate)
 }
 new ResizeObserver(draw).observe(orb);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;draw()}).observe(orb);
 const getTime=()=>audible()&&graph?graph.time():0;
 performanceTools=window.enginePerformance({id,current,recipe,commit,snapshot,sync,clock,getTime,playing,audible,pointBase,draw,edit});
 sync();
 return {sync,audible,defaults:()=>recipe(0),meter:()=>graph?.spectrum(),layer:()=>current().on,position:()=>point(current(),getTime()),endPreview(){performanceTools.cancel();if(solo){solo=false;sync()}},transport(){solo=false;if(!current().on)graph?.power(false,true);sync()},destroy(){performanceTools.cancel();solo=false;graph?.destroy()}}
};

window.engineRecipe=(id,n)=>{
 const spec=window.foundry[id],rift=id==="rift",abyss=id==="abyss",params=instrumentParams[id];
 const recipes=spec?spec.rows:rift?[
  [0,0,-.55,.25,68,16,24,76,59,50,5,60],
  [1,2,-.37,.64,28,47,45,95,78,67,15,53],
  [2,1,.24,.1,89,29,18,73,71,24,9,65],
  [3,3,.54,.42,44,63,38,86,59,42,38,55]
 ]:abyss?[
  [38,0,-.31,.53,50,14,24,62,81,75,47,61],
  [33,1,-.58,.74,76,22,18,83,92,91,67,68],
  [41,2,.49,-.08,37,33,39,62,76,32,28,45],
  [36,3,.73,.49,62,79,51,78,68,64,34,52]
 ]:[
  [38,0,-.42,.05,30,18,24,76,69,32,55,44],
  [45,1,.28,.12,54,10,37,85,78,23,71,41],
  [48,3,.68,.44,22,25,48,68,82,44,63,33],
  [33,2,-.26,-.32,75,73,53,92,55,61,84,48]
 ];
 const keys=['root','chord','x','y',...params.slice(2)];
 function recipe(n){
  const p=Object.fromEntries(keys.map((k,i)=>[k,recipes[n][i]]));
  return {...p,[params[0]]:50*(1+p.x),[params[1]]:50*(1+p.y),axisX:params[0],axisY:params[1],preset:n,orbit:false,on:false,freeze:false}
 }
 return recipe(n)
};

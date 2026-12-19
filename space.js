'use strict';
window.createExosphere=({read,commit,snapshot,listen,playing,range})=>{
 const $=id=>document.getElementById(id),orb=$('exoOrb'),ctx=orb.getContext('2d');
 const chords=[[0,7,12,19,24],[0,7,12,15,26],[0,5,12,19,26],[0,1,7,13,22]];
 const names='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ');
 const recipes=[
  [38,0,-.42,.05,30,18,24,76,69,32,55,44],
  [45,1,.28,.12,54,10,37,85,78,23,71,41],
  [48,3,.68,.44,22,25,48,68,82,44,63,33],
  [33,2,-.26,-.32,75,73,53,92,55,61,84,48]
 ];
 const keys=['root','chord','x','y','drift','air','speed','width','space','echo','swell','level'];
 function recipe(n){return {...Object.fromEntries(keys.map((k,i)=>[k,recipes[n][i]])),preset:n,orbit:true,on:false}}
 const current=()=>read()||recipe(0);
 let solo=false,graph=null,frame=0,visible=false,previous=0,gesture=null;
 const tau=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function point(p,t){
  if(!p.orbit)return [p.x,p.y];
  const phase=t*tau/(48-44*p.speed/100);
  const x=p.x+.32*Math.sin(phase),y=p.y+.28*Math.sin(phase*.73+1.4);
  const d=Math.max(1,Math.hypot(x,y));return [x/d,y/d]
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
   const p=current(),t=ac.currentTime-start,[x,y]=point(p,t),metal=(x+1)*.5;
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
  const fade=gain(0);level.connect(fade).connect(out);
  function power(on,quick=false){
   if(on===live&&!quick)return;
   live=on;clearInterval(interval);clearTimeout(disposeTimer);
   const p=current();
   if(on){update();interval=setInterval(update,50);set(fade.gain,1,.025+.016*p.swell)}
   else{
    set(fade.gain,0,quick ? .003 : .035+.004*p.swell);
    disposeTimer=setTimeout(()=>{if(!live&&graph?.context===ac)destroy()},3000)
   }
  }
  function destroy(){
   clearInterval(interval);clearTimeout(disposeTimer);
   fade.disconnect();feedback.disconnect();noise.stop();
   voices.forEach(v=>{v.carrier.stop();v.mod.stop();v.pulse.stop()});
   if(graph?.context===ac)graph=null
  }
  return {context:ac,power,destroy,time:()=>ac.currentTime-start}
 }
 for(let i=33;i<=60;i++)$('exoRoot').add(new Option(names[i%12]+(Math.floor(i/12)-1),i));
 const dials=keys.slice(4).map(k=>{
  const label=k[0].toUpperCase()+k.slice(1);
  return range($('exoDials'),label,0,100,'%',()=>current()[k],v=>edit({[k]:v},false),'exo'+label)
 });
 const audible=()=>playing()?current().on:solo;
 const help=$('exoHint').textContent;
 function sync(){
  const p=current(),active=audible();
  if(active&&!graph)graph=synth(...listen());
  graph?.power(active);
  $('exoListen').disabled=playing();
  $('exoListen').textContent=solo?'■ Stop':'▶ Listen';
  $('exoLayer').ariaPressed=String(p.on);
  $('exoLayer').textContent=p.on?'Layer on':'Layer off';
  $('exoOrbit').ariaPressed=String(p.orbit);
  $('exoPreset').selectedIndex=p.preset;
  $('exoRoot').value=p.root;$('exoChord').selectedIndex=p.chord;
  dials.forEach(d=>d.sync());
  $('exoHint').textContent=solo?'Listening solo. Drag up for brightness or right for metal. '+(p.on?'Press Play to hear it with the loop.':'Switch Layer on to keep this sound with your beat.'):help;
  draw()
 }
 function edit(patch,done=true,play=false){
  if(done)snapshot();
  const p={...current(),preset:4,...patch};
  if(play){if(playing())p.on=true;else solo=true}
  commit(p,done);sync()
 }
 $('exoListen').onclick=()=>{solo=!solo;sync()};
 $('exoLayer').onclick=()=>edit({on:!current().on,preset:current().preset});
 $('exoOrbit').onclick=()=>edit({orbit:!current().orbit,preset:current().preset});
 $('exoPreset').onchange=e=>edit({...recipe(e.target.selectedIndex),on:current().on},true,true);
 $('exoRoot').onchange=e=>edit({root:+e.target.value});
 $('exoChord').onchange=e=>edit({chord:e.target.selectedIndex});
 $('exoGenerate').onclick=()=>{
  const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),a=Math.random()*tau,r=.8*Math.sqrt(Math.random());
  edit({root:rand(33,55),chord:rand(0,3),x:r*Math.cos(a),y:r*Math.sin(a),orbit:true,
   drift:rand(8,95),air:rand(2,70),speed:rand(6,84),width:rand(49,100),space:rand(47,98),echo:rand(12,86),swell:rand(15,86)},true,true)
 };
 function layout(){
  const w=orb.clientWidth,h=orb.clientHeight;
  return {w,h,cx:w/2,cy:(h-32)/2,r:Math.min(w*.409,(h-48)*.444)}
 }
 function move(x,y){
  const d=Math.max(1,Math.hypot(x,y));
  edit({x:x/d,y:y/d,orbit:false},false,true)
 }
 function drag(e){
  if(gesture!==e.pointerId)return;
  const b=orb.getBoundingClientRect(),{cx,cy,r}=layout();
  move((e.clientX-b.left-cx)/r,(cy-e.clientY+b.top)/r)
 }
 orb.onpointerdown=e=>{
  if(gesture!==null||e.button!==0)return;
  snapshot();gesture=e.pointerId;orb.setPointerCapture(gesture);drag(e)
 };
 orb.onpointermove=drag;
 orb.onlostpointercapture=e=>{if(gesture===e.pointerId){gesture=null;commit(current(),true)}};
 orb.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1],Home:[0,0]}[e.key];
  if(!delta)return;
  e.preventDefault();if(!e.repeat)snapshot();
  const [x,y]=e.key==='Home'?[0,0]:point(current(),graph?.time()||0);
  move(x+delta[0]*.05,y+delta[1]*.05);commit(current(),true)
 };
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
  $('exoRead').textContent='METAL '+Math.round((x+1)*50)+'  ·  LIGHT '+Math.round((y+1)*50);
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
  for(const [a,b,v] of stars){ctx.fillStyle='rgba(195,225,255,'+v*.63+')';ctx.fillRect(a*w,b*h,v+0.5,v+0.5)}
  ctx.translate(cx,cy);
  function circle(a,b,radius,color,fill=false){
   ctx.beginPath();ctx.arc(a,b,radius,0,tau);
   if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.stroke()}
  }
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
    const wave=Math.sin(b*5+s*4+u*.36)*(.09+.048*x)+.046*Math.sin(10*b-7*s+u*.7);
    ctx.lineTo(r*b,r*(s+(.25+y*.09)*z+wave*z*z)*.94)
   }
   ctx.strokeStyle='hsla('+(189+22*s+15*x)+',95%,76%,'+(.26+.32*c)+')';ctx.stroke()
  }
  ctx.beginPath();ctx.ellipse(0,0,r*1.2,r*.46,0,0,tau);ctx.strokeStyle='#e7fcff88';ctx.stroke();
  circle(r*1.2*Math.cos(u*.19+3),r*.46*Math.sin(u*.19+3),2.6,'white',true);ctx.restore();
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
 sync();
 return {sync,audible,endPreview(){if(solo){solo=false;sync()}},transport(){solo=false;if(!current().on)graph?.power(false,true);sync()},destroy(){solo=false;graph?.destroy()}}
};

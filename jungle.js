'use strict';
window.createJungle=({read,commit,snapshot,range,listen,playing})=>{
 const $=id=>document.getElementById('jng'+id),pad=$('Orb'),ctx=pad.getContext('2d');
 const presets=[
  [38,0,81,22,29,91,57,51,55,49,71,84,66],
  [33,3,372,5,14,84,78,82,75,27,64,92,57],
  [43,2,923,78,82,65,41,38,61,83,25,57,67],
  [36,1,643,65,17,75,66,74,45,38,91,94,63]
 ];
 const keys=['root','scale','seed','x','y','pipes','breath','drone','wind','birds','howls','mist','level'];
 function recipe(i){return {...Object.fromEntries(keys.map((k,j)=>[k,presets[i][j]])),version:2,preset:i,on:false,evolve:true}}
 const initial=recipe(0);
 function current(){
  const p=read();
  if(!p)return initial;
  if(p.version===2)return p;
  // Translate the old flute patch without changing the saved project on load.
  return {...initial,root:p.root-12,scale:p.scale,seed:p.seed,on:p.on,evolve:p.evolve,
   pipes:p.flute,breath:p.breath,level:p.level,mist:p.mist,preset:4}
 }
 let solo=false,graph,visible=false,frame=0,last=0,gesture=null;
 const audible=()=>playing()?current().on:solo;
 const scales=[[0,1,3,5,7,8,10],[0,3,5,7,10],[0,2,3,7,8],[0,2,3,5,7,8,11]];
 const clamp=x=>Math.min(100,Math.max(0,x));
 function random(seed){
  let x=seed+391;
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
 }
 function build(ac,out){
  const sources=new Set();
  function start(o,t,d){
   sources.add(o);o.onended=()=>sources.delete(o);o.start(t);if(d)o.stop(t+d);return o
  }
  function gain(to,v){const g=ac.createGain();g.gain.value=v;g.connect(to);return g}
  function pan(to,pos){const g=ac.createStereoPanner();g.pan.value=pos;g.connect(to);return g}
  function band(to,f,q){
   const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;b.connect(to);return b
  }
  function tone(to,hz,t=ac.currentTime,d){
   const o=ac.createOscillator();o.frequency.value=hz;o.connect(to);return start(o,t,d)
  }
  function sweep(param,t,d,points){
   param.setValueAtTime(points[0],t);
   points.slice(1).forEach((v,i)=>param.linearRampToValueAtTime(v,t+d*(i+1)/(points.length-1)))
  }
  const main=gain(out,0),wet=gain(main,0),room=ac.createConvolver(),rng=random(391);
  const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*5.8),ac.sampleRate);
  for(let c=0;c<2;c++){
   const a=ir.getChannelData(c);
   for(let i=0;i<a.length;i++)a[i]=(2*rng()-1)*Math.min(1,i/1600)*(1-i/a.length)**3
  }
  room.buffer=ir;room.connect(wet);
  const bus={};
  for(const name of ['pipes','drone','wind','birds','howls']){
   bus[name]=gain(main,0);bus[name].connect(gain(room,{pipes:1,wind:.25,drone:.3,birds:.54,howls:1.2}[name]))
  }
  const air=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate),data=air.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=rng()*2-1;
  function noise(to,t,d){
   const src=ac.createBufferSource();src.buffer=air;src.loop=true;src.connect(to);start(src,t,d)
  }
  const set=(param,v,s=.07)=>param.setTargetAtTime(v,ac.currentTime,s);
  const beds=[-1,1].map((side,i)=>{
   const wind=band(pan(bus.wind,side*.73),300,.8);
   noise(wind,ac.currentTime+i*.27);
   const body=gain(pan(bus.drone,side*.24),.21);
   tone(gain(body.gain,.055),.047+i*.013);
   const osc=tone(body,60);tone(gain(osc.detune,5),.09+i*.017);
   return {osc,wind}
  });
  const breath=gain(bus.pipes,0);
  let calls;
  function pipe(t,hz,d,pos){
   const env=gain(pan(calls.pipes,pos),0),gust=gain(pan(calls.breath,pos),0);
   sweep(env.gain,t,d,[0,.36,.44,.38,.42,.32,.11,0]);
   sweep(gust.gain,t,d,[0,.42,.23,.17,.22,.13,0]);
   noise(band(gust,620+hz*2,2.4),t,d);
   const vibrato=ac.createGain();vibrato.gain.value=0;
   sweep(vibrato.gain,t,d,[0,3,11,7,14,0]);tone(vibrato,4.1+pos,t,d);
   for(const [ratio,amp] of [[1,1],[2,.19],[3,.31],[5,.09],[7,.028]]){
    const o=tone(gain(env,amp),hz*ratio,t,d);
    sweep(o.detune,t,d,[ -81,-9,2,-3,4,-4,-8,-65]);vibrato.connect(o.detune)
   }
  }
  function birds(t,r,high){
   const to=pan(calls.birds,r()*1.7-.85),f=(920+high*1120)*(1+r()*.45);
   const contour=r()<.5?[.85,1.12,1.29,1.04,.91]:[1.17,.92,.78,1.06,1.42];
   const count=2+Math.floor(r()*4);
   for(let i=0;i<count;i++){
    const d=.094+r()*.17,env=gain(to,0),hz=f*(.86+r()*.23);
    sweep(env.gain,t,d,[0,.061,.053,.035,0]);
    const o=tone(env,hz,t,d);sweep(o.frequency,t,d,contour.map(v=>hz*v));
    tone(gain(o.detune,26),24+r()*20,t,d);
    t+=d+.04+r()*.2
   }
  }
  function howl(t,r,high){
   const d=3.6+r()*2.9,hz=(157+r()*58)*(1+high*.46),to=pan(calls.howls,r()*1.3-.65);
   const env=gain(to,0);
   sweep(env.gain,t,d,[0,.037,.13,.15,.13,.105,.119,.06,.021,0]);
   const contour=[.79,.93,1.32,1.49,1.46,1.42,1.44,1.34,1.21,.95,.87];
   for(const [ratio,v] of [[1,1],[2,.59],[3,.22],[4,.095],[5,.06]]){
    const o=tone(gain(env,v),hz*ratio,t,d);
    sweep(o.frequency,t,d,contour.map(n=>hz*ratio*n));
    tone(gain(o.detune,9),5.2,t,d)
   }
   noise(band(gain(env,.31),hz*3,3),t,d)
  }
  // Independent call intervals let the forest breathe across loop boundaries.
  let id,rand,melody=0,pipeAt=0,birdAt=0,howlAt=0;
  function update(){
   const p=current(),x=p.x/100,y=p.y/100,t=ac.currentTime+.025;
   const flora=x===1?0:Math.cos(x*Math.PI/2),fauna=Math.sin(x*Math.PI/2);
   const root=440*2**((p.root-69)/12);
   set(main.gain,p.level*.009);set(wet.gain,p.mist*.024);set(breath.gain,p.breath*.012);
   set(bus.pipes.gain,flora*p.pipes*.01);set(bus.drone.gain,flora*p.drone*.01);
   set(bus.wind.gain,flora*p.wind*.01);
   set(bus.birds.gain,fauna*p.birds*(.004+.009*y));set(bus.howls.gain,fauna*p.howls*(.013-.009*y));
   beds.forEach(({wind,osc},i)=>{
    set(osc.frequency,root*(root>96?.5:1)*(i?1.5:1),.29);
    set(wind.frequency,(180+880*y)*(1+.46*Math.sin(t*.24+3*i)),.18)
   });
   const signature=[p.seed,p.root,p.scale,p.evolve].join('/');
   if(id!==signature){
    if(calls)for(const voice of Object.values(calls))set(voice.gain,0,.09);
    calls={pipes:gain(bus.pipes,1),breath:gain(breath,1),birds:gain(bus.birds,1),howls:gain(bus.howls,1)};
    id=signature;rand=random(p.seed);melody=0;pipeAt=birdAt=t;howlAt=t+(y>.5?2.3:.38)
   }
   if(flora>.001&&p.pipes&&t>=pipeAt){
    const notes=scales[p.scale],n=p.evolve?[0,2,1,0,3,2,4,0][melody++%8]:0;
    const d=4.2+rand()*3.4;
    pipe(t,root*2**(notes[n]/12),d,rand()*.65-.325);pipeAt=t+d*(.82+.37*rand())
   }
   if(fauna>.001&&p.birds&&t>=birdAt){
    birds(t,rand,y);birdAt=t+(2.2+rand()*4.1)*(1.55-y)
   }
   if(fauna>.001&&p.howls&&t>=howlAt){
    howl(t,rand,y);howlAt=t+8+rand()*5+y*6
   }
  }
  update();const clock=setInterval(update,100);
  function release(){
   clearInterval(clock);set(main.gain,0,.007);
   for(const src of sources)src.stop(ac.currentTime+.06);
   setTimeout(()=>{main.disconnect();room.disconnect()},90)
  }
  return {ac,release,update}
 }

 function silence(){graph?.release();graph=null}
 for(let i=33;i<60;i++)$('Root').add(new Option('C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[i%12]+(Math.floor(i/12)-1),i));
 const dials=keys.slice(5).map(k=>{
  const label=k[0].toUpperCase()+k.slice(1);
  return range($('Dials'),label,0,100,'%',()=>current()[k],v=>edit({[k]:v},false),'jng'+label)
 });
 const hint=$('Hint').textContent;
 function sync(){
  const p=current();
  if(!audible())silence();
  else if(!graph){
   graph=build(...listen());
  }else graph.update();
  $('Listen').disabled=playing();$('Listen').textContent=solo?'■ Stop':'▶ Listen';
  $('Layer').ariaPressed=String(p.on);$('Layer').textContent=p.on?'Layer on':'Layer off';
  $('Evolve').ariaPressed=String(p.evolve);
  $('Preset').selectedIndex=p.preset;$('Root').value=p.root;$('Chord').selectedIndex=p.scale;
  $('Read').textContent='FLORA '+Math.round(100-p.x)+'  /  FAUNA '+Math.round(p.x);
  $('Hint').textContent=solo?'Listening solo. Left for deep pipes and wind, right for wildlife. Move up for birds or down for howls.':hint;
  dials.forEach(d=>d.sync());draw()
 }
 function edit(patch,done=true,play=false){
  if(done)snapshot();
  const p={...current(),preset:4,...patch};
  if(play){if(playing())p.on=true;else solo=true}
  commit(p,done);sync()
 }
 $('Listen').onclick=()=>{solo=!solo;sync()};
 $('Layer').onclick=()=>edit({on:!current().on,preset:current().preset});
 $('Evolve').onclick=()=>edit({evolve:!current().evolve,preset:current().preset});
 $('Preset').onchange=e=>edit({...recipe(e.target.selectedIndex),on:current().on},true,true);
 $('Root').onchange=e=>edit({root:+e.target.value});
 $('Chord').onchange=e=>edit({scale:e.target.selectedIndex});
 $('Generate').onclick=()=>{
  const r=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
  edit({seed:r(0,65535),root:r(33,45),scale:r(0,3),x:r(9,86),y:r(9,91),pipes:r(65,96),breath:r(33,90),drone:r(27,85),wind:r(34,90),birds:r(38,88),howls:r(48,94),mist:r(62,95),evolve:true},true,true)
 };
 function drag(e){
  if(gesture!==e.pointerId)return;
  const r=pad.getBoundingClientRect();
  edit({x:clamp(100*(e.clientX-r.left-20)/(r.width-40)),y:clamp(100*(r.bottom-e.clientY-62)/(r.height-82))},false,true)
 }
 pad.onpointerdown=e=>{
  if(gesture!==null||e.button!==0)return;
  snapshot();gesture=e.pointerId;pad.setPointerCapture(gesture);drag(e)
 };
 pad.onpointermove=drag;
 pad.onlostpointercapture=e=>{if(gesture===e.pointerId){gesture=null;commit(current(),true)}};
 pad.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1],Home:[0,0]}[e.key];
  if(!delta)return;
  e.preventDefault();if(!e.repeat)snapshot();
  const p=current();
  edit(e.key==='Home'?{x:50,y:50}:{x:clamp(p.x+5*delta[0]),y:clamp(p.y+5*delta[1])},false,true);commit(current(),true)
 };
 // Draw the forest once per resize. Only the fireflies and locator move.
 const forest=document.createElement('canvas'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const tau=2*Math.PI;
 function landscape(w,h,dpr){
  forest.width=pad.width;forest.height=pad.height;
  const g=forest.getContext('2d'),rand=random(113);
  g.scale(dpr,dpr);
  const x=w*.56,y=h*.32;
  const sky=g.createRadialGradient(x,y,0,x,y,w*.69);
  ['#fff8cb','#93ceaa','#367d6b','#123935','#071713'].forEach((c,i)=>sky.addColorStop([0,.16,.36,.63,1][i],c));
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  g.fillStyle='#fffcda';g.beginPath();g.arc(x,y,h*.085,0,tau);g.fill();
  for(let k=0;k<6;k++){
   const base=h*(.37+k*.091);
   g.fillStyle=['#659f89','#457e70','#275f54','#15443d','#0a2b27','#051916'][k];
   g.beginPath();g.moveTo(0,h);
   for(let i=0;i<=w+3;i+=2){
    const u=i/w,top=base+h*(.07*Math.sin(7*u+3*k)+.04*Math.sin(15*u+k)-.48*(u-.5)**2);
    g.lineTo(i,top-rand()**3*(k+1)*3)
   }
   g.lineTo(w,h);g.fill();
   const fog=g.createLinearGradient(0,base-h*.11,0,base+h*.15);
   fog.addColorStop(0,'#acfbd100');fog.addColorStop(1,k<4?'#b4ffdb68':'#03130e90');
   g.fillStyle=fog;g.fillRect(0,base-h*.11,w,h)
  }
  function frond(x,y,angle,length,color){
   g.save();g.translate(x,y);g.rotate(angle);g.scale(length,length);g.fillStyle=color;
   g.strokeStyle=color;g.lineWidth=.014;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.6,-.21,1,.12);g.stroke();
   for(let j=1;j<=23;j++){
    const u=j/24,v=-.42*u+.54*u*u;
    for(const s of [-1,1]){
     const a=(.14+rand()*.1)*Math.sin(Math.PI*u)**.64;
     g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+.08,v+s*a*.42,u+a*.78,v+s*a+a*.58);
     g.quadraticCurveTo(u+.06,v+s*a*.82,u-.025,v);g.fill()
    }
   }
   g.restore()
  }
  for(const side of [0,1]){
   g.save();if(side){g.translate(w,0);g.scale(-1,1)}
   for(let j=0;j<12;j++){
    const a=rand()*w*.32;
    g.strokeStyle='#061d18ac';g.lineWidth=rand()*2+.7;
    g.beginPath();g.moveTo(a,0);g.quadraticCurveTo(a-26,h*.22,a+6,h*rand()*.52);g.stroke()
   }
   for(let i=0;i<8;i++)frond(-15,h*(.12+rand()*.37),-.65+rand()*1.25,w*(.16+rand()*.23),i<4?'#104337':'#061f19');
   for(let i=0;i<10;i++)frond(rand()*w*.22,h*.97,-1.7+rand()*1.6,h*(.24+rand()*.39),i<5?'#09332a':'#041711');
   g.restore()
  }
 }
 function draw(){
  if(!visible)return;
  const w=pad.clientWidth,h=pad.clientHeight,dpr=Math.min(devicePixelRatio,2);
  if(w<50||h<90)return;
  if(pad.width!==Math.round(w*dpr)||pad.height!==Math.round(h*dpr)||!forest.dataset.ready){
   pad.width=Math.round(w*dpr);pad.height=Math.round(h*dpr);landscape(w,h,dpr);forest.dataset.ready='1'
  }
  const moving=audible()&&!reduced.matches;
  if(moving&&!frame)frame=requestAnimationFrame(animate);
  const p=current(),x=20+(w-40)*p.x/100,y=h-62-(h-82)*p.y/100,t=moving?graph.ac.currentTime:0;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.drawImage(forest,0,0,w,h);
  const rand=random(6);
  for(let i=0;i<47;i++){
   ctx.fillStyle='rgba(233,255,140,'+(.55+.4*Math.sin(i+t))+')';
   ctx.beginPath();ctx.arc(w*rand()+8*Math.sin(i+t*.53),h*(.38+.48*rand())+5*Math.cos(t+i),rand()*1.6+.5,0,tau);ctx.fill()
  }
  ctx.strokeStyle='#eeffe697';ctx.setLineDash([2,5]);ctx.beginPath();
  ctx.moveTo(x,10);ctx.lineTo(x,h-48);ctx.moveTo(8,y);ctx.lineTo(w-8,y);ctx.stroke();ctx.setLineDash([]);
  ctx.save();
  ctx.shadowColor='#02130f';ctx.shadowBlur=6;ctx.fillStyle='#edfff1';ctx.font='bold 12px monospace';
  ctx.textAlign='left';ctx.fillText('FLORA',15,24);ctx.textAlign='right';ctx.fillText('FAUNA',w-15,24);
  ctx.restore();
  ctx.shadowColor='#ff6c24';ctx.shadowBlur=15;ctx.fillStyle='#ff692a';
  ctx.beginPath();ctx.arc(x,y,8,0,tau);ctx.fill();ctx.shadowBlur=0;
  ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,13+2*Math.sin(t*1.6),0,tau);ctx.stroke()
 }
 function animate(now){
  frame=0;if(!visible||!audible())return;
  if(now-last>40){last=now;draw()}else frame=requestAnimationFrame(animate)
 }
 new ResizeObserver(draw).observe(pad);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;draw()}).observe(pad);
 function destroy(){solo=false;silence()}
 sync();
 return {sync,audible,destroy,endPreview(){if(solo){solo=false;sync()}},transport(){destroy();sync()}}
};

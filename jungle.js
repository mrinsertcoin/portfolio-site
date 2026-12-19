'use strict';
window.createJungle=({read,commit,snapshot,range,listen,playing,tempo,swing})=>{
 const $=id=>document.getElementById('jng'+id),pad=$('Orb'),ctx=pad.getContext('2d');
 const presets=[
  [50,0,81,58,27,73,53,64,78,32,36,72,61],
  [55,2,372,31,64,83,78,77,43,51,17,88,60],
  [48,1,923,86,33,49,32,40,95,24,71,41,62],
  [51,3,643,45,17,84,66,54,61,17,28,95,56]
 ];
 const keys=['root','scale','seed','x','y','flute','breath','calls','drums','tune','seeds','mist','level'];
 function recipe(i){return {...Object.fromEntries(keys.map((k,j)=>[k,presets[i][j]])),preset:i,on:false,evolve:true}}
 const initial=recipe(0),current=()=>read()||initial;
 let solo=false,clock,graph,bar=-1,index,next,visible=false,frame=0,last=0,gesture=null;
 const audible=()=>playing()?current().on:solo;
 const scales=[[0,1,3,5,7,8,10],[0,3,5,7,10],[0,2,3,7,8],[0,2,3,5,7,8,11]];
 const clamp=x=>Math.min(100,Math.max(0,x));
 // Stable patterns for saved patches, including their eight-bar variations.
 function random(seed){
  let x=seed+391;
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
 }
 function build(ac,out,noise){
  function gain(n){const g=ac.createGain();g.gain.value=n;return g}
  function filter(type,hz,q){
   const f=ac.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;return f
  }
  const main=gain(0),flutes=gain(0),skins=gain(0),shaker=gain(0),wet=gain(0);
  const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*3.6),ac.sampleRate),room=ac.createConvolver();
  const rnd=random(162);
  for(let c=0;c<2;c++){
   const a=ir.getChannelData(c);
   for(let i=0;i<a.length;i++)a[i]=(2*rnd()-1)*Math.min(1,i/900)*(1-i/a.length)**3
  }
  room.buffer=ir;
  flutes.connect(main);skins.connect(main);shaker.connect(main);
  flutes.connect(room);skins.connect(gain(.28)).connect(room);shaker.connect(gain(.22)).connect(room);
  room.connect(filter('lowpass',3900,.6)).connect(wet).connect(main);main.connect(out);
  function update(){
   const p=current();
   for(const [g,v] of [[main,p.level*.009],[flutes,p.flute*.01],[skins,p.drums*.01],[shaker,p.seeds*.01],[wet,p.mist*.022]])
    g.gain.setTargetAtTime(v,ac.currentTime,.018)
  }
  function pan(to,pos){const g=ac.createStereoPanner();g.pan.value=pos;g.connect(to);return g}
  function env(to,t,attack,decay,v){
   const g=gain(0);g.connect(to);g.gain.setValueAtTime(0,t);
   g.gain.linearRampToValueAtTime(v,t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+attack+decay);return g
  }
  function hiss(to,t,d,hz,q){
   const src=ac.createBufferSource();src.buffer=noise;src.loop=true;
   src.connect(filter('bandpass',hz,q)).connect(to);src.start(t,t%1);src.stop(t+d)
  }
  function drum(t,type,v,tune){
   const hz=[89,151,247][type]*2**((tune-45)/100),to=pan(skins,[0,-.31,.37][type]);
   const d=[.57,.38,.26][type];
   for(const [ratio,amp,len] of [[1,.62,1],[1.54,.21,.63],[2.18,.11,.44]]){
    const o=ac.createOscillator();o.frequency.setValueAtTime(hz*ratio*1.48,t);o.frequency.exponentialRampToValueAtTime(hz*ratio,t+.037);
    o.connect(env(to,t,.003,d*len,v*amp));o.start(t);o.stop(t+d*len+.005)
   }
   hiss(env(to,t,.002,.083,v*.45),t,.09,1050+type*810,1)
  }
  // Bent attack, delayed vibrato, hollow overtones and filtered air.
  function flute(t,hz,d,pos,v,breath){
   const to=pan(flutes,pos),amp=gain(0),vib=ac.createOscillator(),depth=gain(0);
   amp.connect(to);amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(v,t+Math.min(.11,d*.28));
   amp.gain.linearRampToValueAtTime(v*.71,t+d*.78);amp.gain.exponentialRampToValueAtTime(.0001,t+d+.19);
   vib.frequency.value=4.8+pos;depth.gain.setValueAtTime(0,t);depth.gain.linearRampToValueAtTime(19,t+d*.65);
   vib.connect(depth);vib.start(t);vib.stop(t+d+.2);
   for(const [ratio,level] of [[1,.44],[2,.071],[3,.042],[5,.012]]){
    const o=ac.createOscillator();o.frequency.value=hz*ratio;
    o.detune.setValueAtTime(-105,t);o.detune.linearRampToValueAtTime(-1,t+.095);
    o.detune.linearRampToValueAtTime(-53,t+d+.16);depth.connect(o.detune);
    o.connect(gain(level)).connect(amp);o.start(t);o.stop(t+d+.2)
   }
   hiss(gainTo(amp,breath*.0038),t,d+.2,hz*2.7,2.7);
   hiss(env(to,t,.012,.16,breath*.0014*v),t,.18,2200,1.3)
  }
  function gainTo(to,v){const g=gain(v);g.connect(to);return g}
  function step(col,t){
   if(!col)bar++;
   const p=current(),b=p.evolve?bar%8:0,beat=60/tempo();
   const rand=random(p.seed*363+b*2399+col*7981),density=p.x/100;
   const low=[0,7,10,14],mid=[3,6,9,13],high=[2,5,11,15];
   const offset=rand()*.009;
   if(col===0||low.includes(col)&&rand()<density+.21)drum(t,0,col===0?.97:.72,p.tune);
   if(mid.includes(col)&&rand()<density+.14)drum(t+offset,1,.56+rand()*.32,p.tune);
   if(high.includes(col)&&rand()<density)drum(t+offset,2,.47+rand()*.34,p.tune);
   if(b%4===3&&col>=12&&density>.48)drum(t+beat/8,1+col%2,.39,p.tune);
   if(col%2===0||rand()<density*.55){
    const at=t+.009+offset;
    hiss(env(pan(shaker,col%4?.53:-.49),at,.009,.12,col%4===2?.54:.26),at,.14,6300,1.1)
   }
   const answer=b%2,pattern=answer?[2,6,9,14]:[0,5,8,13],i=pattern.indexOf(col);
   if(i<0||!p.calls||((i||answer)&&rand()>p.calls/100))return;
   const scale=scales[p.scale],n=scale.length;
   const motif=random(p.seed*419+Math.floor(b/4)*351);
   const phrase=[0,1+Math.floor(motif()*3),Math.floor(motif()*2),3+Math.floor(motif()*2)];
   const degree=phrase[answer?3-i:i]+Math.round((p.y-32)*n/86)+(b===6?1:0);
   const note=p.root+scale[(degree+n)%n]+12*Math.floor(degree/n);
   flute(t+.014,440*2**((note-69)/12),beat*[1.11,.49,.93,.41][i],answer?.43:-.32,i?.69:.89,p.breath)
  }
  function release(){
   main.gain.setTargetAtTime(0,ac.currentTime,.005);
   setTimeout(()=>{main.disconnect();room.disconnect()},65)
  }
  update();return {ac,step,update,release}
 }
 function silence(){clearInterval(clock);clock=null;graph?.release();graph=null}
 function preview(){
  const time=graph.ac.currentTime;
  if(next<time)next=time+.005;
  while(next<time+.075){
   graph.step(index,next);
   next+=15/tempo()*(1+(index%2?-1:1)*swing()/100);index=(index+1)%16
  }
 }
 for(let i=48;i<72;i++)$('Root').add(new Option('C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[i%12]+(Math.floor(i/12)-1),i));
 const dials=keys.slice(5).map(k=>{
  const label=k[0].toUpperCase()+k.slice(1);
  return range($('Dials'),label,0,100,'%',()=>current()[k],v=>edit({[k]:v},false),'jng'+label)
 });
 const hint=$('Hint').textContent;
 function sync(){
  const p=current();
  if(!audible())silence();
  else if(!graph){
   bar=-1;graph=build(...listen());
   if(solo){index=0;next=graph.ac.currentTime+.025;clock=setInterval(preview,20);preview()}
  }else graph.update();
  $('Listen').disabled=playing();$('Listen').textContent=solo?'■ Stop':'▶ Listen';
  $('Layer').ariaPressed=String(p.on);$('Layer').textContent=p.on?'Layer on':'Layer off';
  $('Evolve').ariaPressed=String(p.evolve);
  $('Preset').selectedIndex=p.preset;$('Root').value=p.root;$('Chord').selectedIndex=p.scale;
  $('Read').textContent='DENSITY '+Math.round(p.x)+' · HEIGHT '+Math.round(p.y);
  $('Hint').textContent=solo?'Listening solo. Drag right for busier drums or up for higher flutes. Enable Layer to keep Jungle with your beat.':hint;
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
  edit({seed:r(0,65535),root:r(48,58),scale:r(0,3),x:r(18,95),y:r(12,75),flute:r(54,91),breath:r(26,92),calls:r(36,84),drums:r(45,96),tune:r(16,81),seeds:r(9,65),mist:r(42,94),evolve:true},true,true)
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
  ctx.shadowColor='#ff6c24';ctx.shadowBlur=15;ctx.fillStyle='#ff692a';
  ctx.beginPath();ctx.arc(x,y,8,0,tau);ctx.fill();ctx.shadowBlur=0;
  ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,13+2*Math.sin(t*tempo()*tau/60),0,tau);ctx.stroke()
 }
 function animate(now){
  frame=0;if(!visible||!audible())return;
  if(now-last>40){last=now;draw()}else frame=requestAnimationFrame(animate)
 }
 new ResizeObserver(draw).observe(pad);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;draw()}).observe(pad);
 function destroy(){solo=false;silence()}
 sync();
 return {sync,audible,destroy,endPreview(){if(solo){solo=false;sync()}},transport(){destroy();sync()},step(col,t){graph?.step(col,t)}}
};

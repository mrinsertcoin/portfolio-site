'use strict';
(()=>{
const $=id=>document.getElementById(id);
window.proTaps=new WeakMap();
const panels={spatial:'Spatial mixer',poly:'Polyrhythm',forge:'Sample Forge',rackFX:'FX rack',timeline:'Timeline',stems:'Stems',stage:'Performance',vault:'Community vault'};
for(const [id,title] of Object.entries(panels)){
 const panel=document.createElement('div');panel.id=id+'Panel';panel.className='module pro';panel.hidden=true;
 panel.innerHTML='<header><b>'+title+'</b><small></small></header><div class="proBody"></div><p role="status"></p>';
 $('matrixPanel').before(panel)
}
const effects=['Bypass','Saturate','Hard clip','Compressor','Dub delay','Grain delay','Spectral hold','Low pass','High pass'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const defaults=()=>Array.from({length:3},()=>({type:0,depth:50,mix:50}));
const poly=()=>({length:16,hits:4,rotate:0,chance:100});
const laneNames=['Kick','Drum','Backbeat','Hi-hat','Percussion','Bass'];
const buffers=new WeakMap();
function decode(ac,raw){
 if(!buffers.has(ac))buffers.set(ac,new Map());
 const cache=buffers.get(ac);if(cache.has(raw))return cache.get(raw);
 const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0)),pcm=new Int16Array(bytes.buffer);
 const buf=ac.createBuffer(1,pcm.length,22050),out=buf.getChannelData(0);
 for(let i=0;i<pcm.length;i++)out[i]=pcm[i]/32768;
 if(cache.size>=8)cache.delete(cache.keys().next().value);
 cache.set(raw,buf);return buf
}
function encode(data){
 const pcm=Int16Array.from(data,x=>Math.round(clamp(x,-1,1)*32767));
 let raw='';for(const byte of new Uint8Array(pcm.buffer))raw+=String.fromCharCode(byte);
 return btoa(raw)
}
// Overlap-add grains. Source advance sets duration independently of the read pitch.
function stretch(input,start,end,factor,pitch,reverse){
 const n=Math.max(1,end-start),out=new Float32Array(Math.min(66150,Math.round(n*factor)));
 const speed=2**(pitch/12),hop=320;
 for(let j=0;j<out.length;j++){
  const g=Math.floor(j/hop)*hop;
  for(let k=g;k<=g+hop;k+=hop){
   const relative=k/factor+(j-k)*speed;
   const x=reverse?end-1-relative:start+relative;
   if(x<start||x>=end)continue;
   const i=Math.floor(x),w=.5+.5*Math.cos(Math.PI*(j-k)/hop);
   out[j]+=w*(input[i]+((input[i+1]||0)-input[i])*(x-i))
  }
  out[j]*=Math.min(1,j/48,(out.length-1-j)/110)
 }
 return out
}
function rack(ac,source,dest){
 let signature='',nodes=[],slots=[];
 const node=x=>(nodes.push(x),x);
 return settings=>{
  const list=settings||[],key=list.map(f=>f.type).join(',');
  if(signature!==key||!nodes.length){
   signature=key;nodes.forEach(n=>{try{n.disconnect();n.port?.close()}catch{}});
   nodes=[];slots=[];source.disconnect();
   let prev=source;
   for(const fx of list){
    if(!fx.type){slots.push(null);continue}
    const dry=node(ac.createGain()),wet=node(ac.createGain()),sum=node(ac.createGain());
    prev.connect(dry).connect(sum);wet.connect(sum);
    let change;
    if(fx.type<=2){
     const gain=node(ac.createGain()),shape=node(ac.createWaveShaper());
     shape.oversample='2x';shape.curve=Float32Array.from({length:2049},(_,i)=>fx.type===1?Math.tanh(i/1024-1):clamp((i/1024-1)*2,-.68,.68));
     prev.connect(gain).connect(shape).connect(wet);change=d=>gain.gain.setTargetAtTime(1+12*d,ac.currentTime,.01)
    }else if(fx.type===3){
     const comp=node(ac.createDynamicsCompressor());prev.connect(comp).connect(wet);comp.attack.value=.005;comp.release.value=.12;
     change=d=>{comp.threshold.value=-6-38*d;comp.ratio.value=2+10*d}
    }else if(fx.type===4){
     const delay=node(ac.createDelay()),fb=node(ac.createGain()),lp=node(ac.createBiquadFilter());lp.frequency.value=3100;
     prev.connect(delay).connect(lp).connect(wet);lp.connect(fb).connect(delay);
     change=d=>{delay.delayTime.setTargetAtTime(.065+.46*d,ac.currentTime,.016);fb.gain.value=.18+.54*d}
    }else if(fx.type===5||fx.type===6){
     const processor=node(new AudioWorkletNode(ac,'lf-texture',{outputChannelCount:[2],processorOptions:{freeze:fx.type===6}}));
     prev.connect(processor).connect(wet);change=d=>processor.port.postMessage(d)
    }else{
     const filter=node(ac.createBiquadFilter());filter.type=fx.type===7?'lowpass':'highpass';filter.Q.value=1;
     prev.connect(filter).connect(wet);change=d=>filter.frequency.setTargetAtTime(40*400**(fx.type===7?1-d:d),ac.currentTime,.018)
    }
    slots.push(f=>{change(f.depth/100);dry.gain.setTargetAtTime(1-f.mix/100,ac.currentTime,.008);wet.gain.setTargetAtTime(f.mix/100,ac.currentTime,.008)});
    prev=sum
   }
   prev.connect(dest)
  }
  slots.forEach((set,i)=>set?.(list[i]))
 }
}
const horizontal=(p,beat)=>clamp(p.x+Math.sin(beat*2*Math.PI/p.bars)*p.sweep,-100,100);
function place(ac,input,pan){
 const direct=ac.createGain();input.connect(direct).connect(pan);
 let pos,wet,enabled=false;
 return (p,beat)=>{
  if(p?.on&&!pos){
   pos=ac.createPanner();pos.panningModel='HRTF';pos.distanceModel='inverse';pos.refDistance=.85;pos.rolloffFactor=.48;
   wet=ac.createGain();wet.gain.value=0;input.connect(pos).connect(wet).connect(pan)
  }
  if(!pos)return;
  const now=ac.currentTime;
  if(enabled!==!!p?.on){
   enabled=!!p?.on;direct.gain.setTargetAtTime(enabled?0:1,now,.012);wet.gain.setTargetAtTime(enabled?1:0,now,.012)
  }
  if(enabled){
   pos.positionX.setTargetAtTime(horizontal(p,beat)*.021,now,.041);
   pos.positionY.setTargetAtTime(p.height*.018,now,.041);
   pos.positionZ.setTargetAtTime(p.z*.021,now,.041)
  }
 }
}
window.proAudio=(ac,filter)=>{
 const aux=ac.createGain(),engines=ac.createGain();aux.connect(filter);engines.connect(filter);
 const strips=[],positions=[];let ready=false,beat=0;
 const taps=[];proTaps.set(ac,taps);
 const graph={aux,engines,strip(air,pan){
  const input=ac.createGain();air.connect(input);const post=ac.createGain();strips.push(rack(ac,input,post));positions.push(place(ac,post,pan));taps.push(pan)
 },move(s,at){
  beat=at;positions.forEach((fn,i)=>fn(s.tracks[i].spatial,beat))
 },mix(s){
  graph.move(s,beat);
  strips.forEach((apply,i)=>apply(s.tracks[i].fx?.map(f=>!ready&&[5,6].includes(f.type)?{...f,type:0}:f)))
 }};
 ac.audioWorklet?.addModule('texture.js?v=36').then(()=>{ready=true;if(ac.state!=='closed')window.refreshRacks?.()}).catch(()=>{$('rackFXPanel').querySelector('p').textContent='Texture worklet unavailable. Grain and hold bypassed.'});
 return graph
};
window.proSample=(ac,raw,t,speed,volume,dest)=>{
 const src=ac.createBufferSource(),amp=ac.createGain();src.buffer=decode(ac,raw);src.playbackRate.value=speed; amp.gain.value=volume;
 src.connect(amp).connect(dest);src.start(t)
};
window.proValidate=(p,ok)=>{
 const range=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
 for(const t of p.tracks){
  const pos=t.spatial;if(pos)ok(typeof pos.on==='boolean'&&[pos.x,pos.z,pos.height].every(v=>range(v,-100,100))&&range(pos.sweep,0,100)&&[1,2,4,8,16].includes(pos.bars));
  const x=t.poly;if(x)ok(range(x.length,1,16)&&range(x.hits,0,16)&&range(x.rotate,0,15)&&range(x.chance,0,100));
  if(t.fx)ok(Array.isArray(t.fx)&&t.fx.length===3&&t.fx.every(f=>range(f.type,0,8)&&range(f.depth,0,100)&&range(f.mix,0,100)));
  if(t.forge!==undefined)ok(typeof t.forge==='string'&&t.forge.length>0&&t.forge.length<=176400&&atob(t.forge).length%2===0)
 }
 if(p.lines)ok(Array.isArray(p.lines)&&p.lines.length<=40&&p.lines.every(l=>typeof l.key==='string'&&targets.includes(l.key)&&Array.isArray(l.points)&&l.points.length>=2&&l.points.length<=257&&l.points.every(x=>range(x,0,100))))
};
const targets=['Filter','Delay',...laneNames.map(n=>n+' level'),...Object.keys(instrumentParams).flatMap(k=>[k+' X',k+' Y',k+' level'])];
window.makePro=api=>{
 const {get,save,snapshot,sync,init,button}=api;
 const descriptions={spatial:'Mix / Binaural',poly:'Pattern / Lane timing',forge:'Sound / Resample',rackFX:'Mix / Inserts',timeline:'Song / Curves',stems:'Mix / Export',stage:'Perform / Live',vault:'Song / Remixes'};
 for(const id in descriptions)$(id+'Panel').querySelector('small').textContent=descriptions[id];
 const body=id=>$(id+'Panel').querySelector('.proBody'),say=(id,v)=>$(id+'Panel').querySelector('p').textContent=v;
 function add(parent,tag,txt='',cls=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=txt;parent.append(el);return el
 }
 const row=p=>add(p,'div','','proRow');
 function select(p,title,items,fn){
  const el=add(p,'select');el.setAttribute('aria-label',title);
  items.forEach((name,i)=>el.add(new Option(name,i)));el.onchange=()=>fn(el.selectedIndex);return el
 }
 function slider(p,title,a,b,val,fn){
  const wrap=add(p,'label',title),info=add(wrap,'output',val),el=add(wrap,'input');
  el.type='range';el.min=a;el.max=b;el.value=val;el.setAttribute('aria-label',title);
  let held=false;
  el.oninput=()=>{if(!held)snapshot();held=true;info.value=el.value;fn(+el.value);api.mix()};
  el.onchange=()=>{held=false;save()};
  return v=>{info.value=v;el.value=v}
 }
 function edit(fn){snapshot();fn();sync();render()}
 let lane=0,mode='',refresh=()=>{};
 function laneMenu(p){const menu=select(p,'Target channel',laneNames,i=>{lane=i;render()});menu.selectedIndex=lane}
 const track=()=>get().tracks[lane];
 const renderers={};
 function render(){
  if(!renderers[mode])return;
  const p=body(mode);p.replaceChildren();refresh=()=>{};renderers[mode](p);
 }
 renderers.poly=p=>{
  const head=row(p);laneMenu(head);
  const a=track().poly||poly(),ring=add(p,'div','','pulseMap'),r=row(p);
  const update=()=>{
   track().poly={...a};ring.replaceChildren();
   for(let i=0;i<16;i++){
    const dot=add(ring,'i');dot.className=i>=a.length?'out':((i+a.length-a.rotate%a.length)*Math.min(a.hits,a.length))%a.length<a.hits?'lit':''
   }
  };
  for(const [key,name,min,max] of [['length','Length',1,16],['hits','Pulses',0,16],['rotate','Rotate',0,15],['chance','Chance %',0,100]]){
   slider(r,name,min,max,a[key],x=>{a[key]=x;update()})
  }
  const old=track().poly;update();if(old)track().poly=old;else delete track().poly;
  button(head,'Write rhythm',()=>edit(()=>{update();for(const bar of get().notes)bar[lane]=Array.from(ring.children,x=>x.className==='lit'?2:0)}));
  button(head,'Reset cycle',()=>edit(()=>delete track().poly));
  say('poly','Length and chance affect playback immediately. Write rhythm replaces this lane in A and B. Pulses above length fill every step.')
 };
 const palette=['#ff916a','#e5c27b','#d8a6fb','#7fc6ff','#96efd2','#fa96b7'];
 const placement=t=>t.spatial||{on:false,x:t.pan,z:-40,height:0,sweep:0,bars:4};
 renderers.spatial=p=>{
  const h=row(p);laneMenu(h);
  const update=change=>{track().spatial={...placement(track()),...change};api.mix()};
  const power=button(h,'',()=>edit(()=>update({on:!placement(track()).on})));
  button(h,'Wide room',()=>edit(()=>get().tracks.forEach((t,i)=>{
   t.spatial={on:i!==0&&i!==5,x:[0,-52,25,72,-70,0][i],z:[-40,-60,-82,35,22,-70][i],height:[0,12,8,52,30,0][i],sweep:0,bars:4}
  })));
  button(h,'Stereo reset',()=>edit(()=>get().tracks.forEach(t=>delete t.spatial)));
  const map=add(p,'div','','spaceMap');
  const c=add(map,'canvas');c.width=1200;c.height=560;
  const ctx=c.getContext('2d');
  ctx.translate(600,280);ctx.strokeStyle='#364842';ctx.lineWidth=1.5;
  for(let i=1;i<=5;i++){ctx.beginPath();ctx.ellipse(0,0,i*103,i*44,0,0,2*Math.PI);ctx.stroke()}
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(515*Math.cos(a),220*Math.sin(a));ctx.stroke()
  }
  ctx.fillStyle='#b9e8d9';ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(13,10);ctx.lineTo(0,5);ctx.lineTo(-13,10);ctx.fill();
  add(map,'small','FRONT','north');add(map,'small','REAR','south');
  const dots=laneNames.map((name,i)=>{
   const dot=button(map,['K','D','B','H','P','S'][i],()=>{if(i!==lane){lane=i;render()}});
   dot.setAttribute('aria-label','Position '+name);dot.title=name;dot.style.setProperty('--pin',palette[i]);
   dot.onpointerdown=e=>{e.stopPropagation();lane=i;begin(e,dot)};
   dot.onpointermove=e=>move(e,dot);dot.onlostpointercapture=finish;
   return dot
  });
  let drag=false;
  function begin(e,el){
   if(e.button!==0)return;
   drag=true;snapshot();el.setPointerCapture(e.pointerId);
   if(el===map)move(e,el)
  }
  function move(e,el){
   if(!drag||!el.hasPointerCapture(e.pointerId))return;
   const box=map.getBoundingClientRect();
   const coord=v=>Math.round(clamp((v-.5)*250,-100,100));
   update({on:true,x:coord((e.clientX-box.left)/box.width),z:coord((e.clientY-box.top)/box.height)});
   refresh()
  }
  function finish(){if(!drag)return;drag=false;save();render()}
  map.onpointerdown=e=>begin(e,map);map.onpointermove=e=>move(e,map);
  map.onlostpointercapture=finish;
  const knobs=row(p),fields=[];
  for(const [key,name] of [['x','Left / right'],['z','Front / rear'],['height','Elevation'],['sweep','Sweep']]){
   const display=slider(knobs,name,key==='sweep'?0:-100,100,placement(track())[key],v=>{update({on:true,[key]:v});refresh()});
   fields.push(()=>display(placement(track())[key]))
  }
  const pace=select(h,'Sweep period',[1,2,4,8,16].map(n=>n+' bar'+(n===1?'':'s')),i=>edit(()=>update({bars:2**i})));
  refresh=()=>{
   const state=placement(track());power.textContent=state.on?'3D on':'3D off';power.ariaPressed=String(state.on);
   pace.selectedIndex=Math.log2(state.bars);fields.forEach(f=>f());
   dots.forEach((dot,i)=>{
    const a=placement(get().tracks[i]),x=a.on?horizontal(a,api.beat()):a.x;
    dot.style.left=(50+x*.4)+'%';dot.style.top=(50+a.z*.4)+'%';
    dot.style.opacity=a.on||i===lane?'1':'.55';dot.ariaPressed=String(i===lane)
   })
  };
  refresh();say('spatial','Headphones recommended. Drag initials to place each sound. Sweep moves it sideways in time. 3D overrides track pan until switched off. Wide room keeps kick and bass in stereo mode.')
 };
 renderers.rackFX=p=>{
  const h=row(p);laneMenu(h);button(h,'Clear rack',()=>edit(()=>delete track().fx));
  const rack=()=>track().fx??=defaults();
  (track().fx||defaults()).forEach((f,i)=>{
   const r=row(p);add(r,'small','0'+(i+1));select(r,'Insert '+(i+1),effects,type=>edit(()=>rack()[i].type=type)).selectedIndex=f.type;
   slider(r,'Depth',0,100,f.depth,v=>rack()[i].depth=v);slider(r,'Mix',0,100,f.mix,v=>rack()[i].mix=v);
   const up=button(r,'↑',()=>edit(()=>{const a=rack();[a[i-1],a[i]]=[a[i],a[i-1]]}));up.disabled=!i;up.setAttribute('aria-label','Move insert '+(i+1)+' up')
  });
  say('rackFX','Top to bottom, after EQ. Spectral hold captures the first strong hit. Bypass and reselect to capture again.')
 };
 let input=null,start=0,end=100,speed=100,pitch=0,reverse=false;
 renderers.forge=p=>{
  const h=row(p);laneMenu(h);
  if(window.inShard){say('forge','Imported audio stays private. Leave the room to use Sample Forge.');return}
  const file=add(h,'input');file.type='file';file.accept='audio/*';file.hidden=true;
  const load=async blob=>{
   try{
    if(!blob||blob.size>80000000)throw Error();
    const ac=new OfflineAudioContext(1,1,22050),buf=await ac.decodeAudioData(await blob.arrayBuffer());
    if(buf.length<2205||window.inShard)throw Error();
    input=buf.getChannelData(0).slice(0,22050*30);start=0;end=Math.min(100,Math.max(1,Math.floor(6615000/input.length)));speed=100;pitch=0;reverse=false;render()
   }catch{say('forge','Choose a decodable audio file of at least 0.1 seconds, under 80 MB.')}
  };
  button(h,'Import audio',()=>file.click());file.onchange=()=>load(file.files[0]);
  button(h,'Resample take',async()=>{if(!api.take())return say('forge','Record a studio WAV first.');await load(await (await fetch(api.take())).blob())});
  if(track().forge)button(h,'Remove slice',()=>edit(()=>delete track().forge));
  if(!input&&track().forge)input=decode(new OfflineAudioContext(1,1,22050),track().forge).getChannelData(0).slice();
  if(!input)return say('forge','Load audio or resample a studio recording. The first 30 seconds are available for slicing.');
  const c=add(p,'canvas');c.width=1024;c.height=144;
  const paint=()=>{
   const ctx=c.getContext('2d');ctx.clearRect(0,0,1024,144);
   ctx.fillStyle='#ff805522';ctx.fillRect(start*10.24,0,(end-start)*10.24,144);
   for(let j=0;j<1024;j+=2){
    let peak=0;for(let i=Math.floor(j*input.length/1024);i<(j+2)*input.length/1024;i+=4)peak=Math.max(peak,Math.abs(input[i]));
    ctx.fillStyle=j>=start*10.24&&j<end*10.24?'#ff946d':'#666';ctx.fillRect(j,72-peak*70,1,1+peak*140)
   }
   const seconds=(end-start)*input.length*speed/220500000;
   say('forge','Selection · '+seconds.toFixed(2)+' s'+(seconds>3?' · first 3 s rendered':'')+' · mono · 22.05 kHz')
  };
  const knobs=row(p),left=slider(knobs,'Start %',0,99,start,v=>{start=Math.min(v,end-1);left(start);paint()}),right=slider(knobs,'End %',1,100,end,v=>{end=Math.max(v,start+1);right(end);paint()});
  slider(knobs,'Stretch %',50,200,speed,v=>{speed=v;paint()});slider(knobs,'Pitch',-24,24,pitch,v=>pitch=v);
  const controls=row(p),rev=button(controls,'Reverse',()=>{reverse=!reverse;rev.ariaPressed=String(reverse)});rev.ariaPressed=String(reverse);
  const raw=()=>encode(stretch(input,Math.floor(start*input.length/100),Math.ceil(end*input.length/100),speed/100,pitch,reverse));
  button(controls,'▶ Preview',()=>{const ac=init();proSample(ac,raw(),ac.currentTime,1,.6,api.preview())});
  button(controls,'Load onto '+laneNames[lane],()=>edit(()=>{track().forge=raw();if(!lane&&get().kick)get().kick.on=false}));
  paint()
 };

 let target=0,lineMap={},cursor=0;
 const interpolate=(pts,t)=>{const x=clamp(t,0,1)*(pts.length-1),i=Math.floor(x);return pts[i]+((pts[i+1]??pts[i])-pts[i])*(x-i)};
 function automate(p,lines,progress,time,ac,ch,filter,wet){
  lineMap={};cursor=progress;
  for(const l of lines||[]){
   const v=interpolate(l.points,progress),i=targets.indexOf(l.key);
   if(i===0)filter.frequency.setTargetAtTime(160*125**(v/100),time,.024);
   else if(i===1)wet.gain.setTargetAtTime(v*.009,time,.024);
   else if(i>=2&&i<8){const r=i-2;ch[r].level.gain.setTargetAtTime(api.audible(r)?v/100:0,time,.024)}
   else lineMap[l.key]=v
  }
  if(mode==='timeline')refresh()
 }
 function modulate(id,q){
  if(!api.running())return;
  for(const [suffix,axis] of [['X',q.axisX],['Y',q.axisY],['level','level']]){
   const value=lineMap[id+' '+suffix];
   if(value!==undefined&&axis)q[axis]=value
  }
 }
 renderers.timeline=p=>{
  const head=row(p);
  const menu=select(head,'Automation target',targets,i=>{target=i;render()});menu.selectedIndex=target;
  const key=targets[target],bars=api.bars()||2;
  const existing=get().lines?.find(l=>l.key===key);
  let points=existing?.points.slice()||Array(Math.min(256,Math.max(32,bars*4))+1).fill(50);
  const commit=()=>{
   const lines=get().lines||[];
   if(!existing&&lines.length>=40&&!lines.some(l=>l.key===key))return say('timeline','Remove a lane before adding another.');
   get().lines=lines.filter(l=>l.key!==key).concat({key,points:[...points]});save()
  };
  const c=add(p,'canvas');c.width=1200;c.height=230;
  c.setAttribute('aria-label','Draw '+key+' automation');c.style.touchAction='none';
  refresh=()=>{
   const ctx=c.getContext('2d');ctx.clearRect(0,0,1200,230);
   ctx.strokeStyle='#34403f';ctx.lineWidth=1;
   for(let j=0;j<=Math.min(bars,64);j++){const x=j*1200/Math.min(64,bars);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,230);ctx.stroke()}
   ctx.beginPath();points.forEach((v,i)=>ctx.lineTo(i*1200/(points.length-1),220-v*2.1));
   ctx.lineWidth=4;ctx.strokeStyle='#91e9cd';ctx.stroke();ctx.lineTo(1200,230);ctx.lineTo(0,230);ctx.fillStyle='#91e9cd20';ctx.fill();
   if(api.running()){ctx.fillStyle='#ff8055';ctx.fillRect(cursor*1197,0,3,230)}
  };
  let last=null;
  function paint(e){
   const b=c.getBoundingClientRect(),x=Math.round(clamp((e.clientX-b.left)/b.width,0,1)*(points.length-1)),y=Math.round(clamp((220-(e.clientY-b.top)*230/b.height)/2.1,0,100));
   if(last!==null&&last!==x)for(let j=Math.min(last,x)+1;j<Math.max(last,x);j++)points[j]=Math.round(points[last]+(y-points[last])*(j-last)/(x-last));
   points[x]=y;last=x;refresh()
  }
  c.onpointerdown=e=>{snapshot();c.setPointerCapture(e.pointerId);paint(e)};
  c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))paint(e)};
  c.onlostpointercapture=()=>{last=null;commit();render()};
  for(const [name,fn] of [['Rise',x=>x],['Fall',x=>1-x],['Wave',x=>.5-.5*Math.cos(x*2*Math.PI)]]){
   button(head,name,()=>edit(()=>{points=points.map((_,i)=>Math.round(100*fn(i/(points.length-1))));commit()}))
  }
  button(head,'Remove',()=>edit(()=>get().lines=(get().lines||[]).filter(l=>l.key!==key)));
  const list=row(p);for(const lane of get().lines||[])button(list,lane.key,()=>{target=targets.indexOf(lane.key);render()}).ariaPressed=String(lane.key===key);
  say('timeline','Draw a curve across '+bars+' bars. Song playback follows the whole arrangement. Loop playback repeats it every two bars. Enable engine layers to hear their curves.');
  refresh()
 };
 let zipURL,recording=false,stemContext;
 renderers.stems=p=>{
  const head=row(p);
  const count=select(head,'Stem duration',['2 bars','4 bars','8 bars','16 bars','32 bars'],()=>{});
  const run=button(head,'Record stems',async()=>{
   if(recording||api.recording())return say('stems','Finish your current recording first.');
   if(api.running())api.play();
   const ac=init();recording=true;run.disabled=true;
   say('stems','Preparing eight synchronized WAV files…');
   let taps=[];
   try{
    await api.capture(ac);
    if(ac!==api.context()||api.running())throw Error();
    const length=[2,4,8,16,32][count.selectedIndex],layers=api.sources(),results=[];
    for(const src of layers){
     const n=new AudioWorkletNode(ac,'lf-capture',{channelCount:2,channelCountMode:'explicit',numberOfOutputs:0});
     const parts=[];taps.push([src,n]);
     results.push(new Promise((resolve,reject)=>{
      n.onprocessorerror=reject;n.port.onmessage=e=>e.data?parts.push(e.data):resolve(parts)
     }));src.connect(n)
    }
    const start=ac.currentTime+.18,first=Math.round(start*ac.sampleRate),end=Math.round((start+length*240/get().tempo)*ac.sampleRate);
    for(const [,n] of taps)n.port.postMessage({start:first,end});
    api.start(start);
    const stop=new Promise((_,reject)=>{stemContext={reject}});
    say('stems','Recording '+length+' bars in real time. Stop cancels the export. Keep tempo fixed.');
    const chunks=await Promise.race([Promise.all(results),stop]);
    stemContext=null;
    const files=[];
    for(let i=0;i<chunks.length;i++){
     const bytes=chunks[i].reduce((n,c)=>n+c.byteLength,0);
     if(bytes!==(end-first)*4)throw Error();
     files.push([String(i+1)+'-'+[...laneNames,'Engines','Returns'][i]+'.wav',api.wav(chunks[i],bytes,ac.sampleRate)])
    }
    if(zipURL)URL.revokeObjectURL(zipURL);
    zipURL=URL.createObjectURL(await zip(files));say('stems','Eight aligned WAVs ready.')
   }catch{say('stems','Export cancelled or audio capture unavailable.')}
   finally{
    for(const [src,n] of taps){src.disconnect(n);n.port.close()}
    if(api.context()===ac&&api.running())api.play();
    recording=false;stemContext=null;if(mode==='stems')render()
   }
  });
  run.disabled=recording;
  if(zipURL){const link=add(head,'a','Save stems ↓');link.download='Loop-Studio-stems.zip';link.href=zipURL}
  if(!recording&&!zipURL)say('stems','Capture a loop as six post-insert tracks, an engine bus and a return bus including rumble, pads and delay. Master processing is excluded.')
 };
 async function zip(files){
  const blocks=[],directory=[],table=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i});
  let offset=0,size=0;
  for(const [name,blob] of files){
   const bytes=new Uint8Array(await blob.arrayBuffer()),label=new TextEncoder().encode(name);
   let crc=0xffffffff;for(let i=0;i<bytes.length;i++)crc=table[(crc^bytes[i])&255]^(crc>>>8);
   const header=new DataView(new ArrayBuffer(30)),entry=new DataView(new ArrayBuffer(46));
   header.setUint32(0,0x04034b50,true);header.setUint16(4,20,true);header.setUint16(12,33,true);header.setUint32(14,~crc,true);
   header.setUint32(18,bytes.length,true);header.setUint32(22,bytes.length,true);header.setUint16(26,label.length,true);
   entry.setUint32(0,0x02014b50,true);entry.setUint16(4,20,true);
   new Uint8Array(entry.buffer,6,26).set(new Uint8Array(header.buffer,4));entry.setUint32(42,offset,true);
   blocks.push(header,label,blob);directory.push(entry,label);
   offset+=30+label.length+bytes.length;size+=46+label.length
  }
  const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);
  end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,size,true);end.setUint32(16,offset,true);
  return new Blob([...blocks,...directory,end],{type:'application/zip'})
 }

 let midi=null,learning='',bindings={},stageButtons=[],playButton;
 const assignments=['Play / stop','Build',...Array.from({length:8},(_,i)=>'Scene '+(i+1)),...laneNames.map(v=>'Mute '+v),'Filter','Reverb','Delay','Volume','Tempo',...laneNames.map(v=>v+' level')];
 try{bindings=JSON.parse(localStorage.getItem('lf-midi-map'))||{}}catch{}
 function midiEvent({data:[status,key,value]}){
  if(mode!=='stage'||document.hidden)return;
  const type=status&240;if(type!==176&&type!==144||type===144&&!value)return;
  const id=status+'-'+key;
  if(learning){
   for(const k in bindings)if(bindings[k]===learning)delete bindings[k];
   bindings[id]=learning;learning='';
   try{localStorage.setItem('lf-midi-map',JSON.stringify(bindings))}catch{}
   render();say('stage','Mapped '+bindings[id]);return
  }
  const i=assignments.indexOf(bindings[id]);if(i<0)return;
  if(i<16){if(value>=64||type===144)stageButtons[i]?.click();return}
  const v=value/127;
  if(i===16||i===17)api.macro(i-16,v);
  else if(i===18)get().echo=Math.round(v*100);
  else if(i===19)get().vol=Math.round(v*100);
  else if(i===20)get().tempo=100+Math.round(v*65);
  else get().tracks[i-21].level=Math.round(v*100);
  sync()
 }
 renderers.stage=p=>{
  stageButtons=[];
  const h=row(p);
  playButton=button(h,'▶ Play',()=>{api.play();refresh()});stageButtons.push(playButton);
  stageButtons.push(button(h,'Build / drop',()=>$('rise').click()));
  button(h,'Fullscreen',()=>api.full());
  const scenes=add(p,'div','','stageGrid'),mutes=add(p,'div','','stageGrid');
  api.slots().forEach((_,i)=>stageButtons.push(button(scenes,'',()=>{if(!window.inShard){api.scene(i);refresh()}})));
  laneNames.forEach((v,i)=>stageButtons.push(button(mutes,v,()=>{snapshot();get().tracks[i].mute=!get().tracks[i].mute;sync()})));
  const knobs=row(p);
  const x=slider(knobs,'Filter',0,100,100,v=>api.macro(0,v/100)),y=slider(knobs,'Reverb',0,100,0,v=>api.macro(1,v/100)),z=slider(knobs,'Delay',0,100,0,v=>get().echo=v);
  refresh=()=>{
   playButton.textContent=api.running()?'■ Stop':'▶ Play';
   const [a,b]=api.xy();x(Math.round(a*100));y(Math.round(b*100));z(get().echo);
   api.slots().forEach((slot,i)=>{
    const el=stageButtons[i+2];el.textContent=(i+1)+' · '+(slot?.name||'Save here');
    el.disabled=!!window.inShard;el.ariaPressed=String(i===api.current());el.classList.toggle('armed',api.queued()===i)
   });
   get().tracks.forEach((t,i)=>stageButtons[i+10].ariaPressed=String(!t.mute))
  };
  refresh();
  const bar=row(p);
  button(bar,midi?'Disable MIDI':'Enable MIDI',async()=>{
   if(midi){midi.onstatechange=null;for(const dev of midi.inputs.values())dev.onmidimessage=null;midi=null;learning='';render();return}
   try{
    midi=await navigator.requestMIDIAccess({sysex:false});
    const bind=()=>{for(const dev of midi.inputs.values())dev.onmidimessage=midiEvent};
    bind();midi.onstatechange=bind;render()
   }catch{say('stage','MIDI unavailable or denied. Use a compatible browser with a connected controller.')}
  });
  if(midi){
   const menu=select(bar,'MIDI target',assignments,()=>{learning=''});
   button(bar,'Learn',()=>{learning=assignments[menu.selectedIndex];say('stage','Move a knob or press a pad for '+learning)});
   button(bar,'Clear mappings',()=>{bindings={};learning='';localStorage.removeItem('lf-midi-map');render()});
   add(p,'small',midi.inputs.size+' inputs · '+Object.keys(bindings).length+' mappings')
  }
  say('stage','Lit channels play. Tap to mute. Save scenes in empty pads or launch on the next bar. MIDI works while this panel is open.')
 };
 const repo='mrinsertcoin/portfolio-site';
 let feed=[],shared='';
 async function pack(){
  const patch=structuredClone(get());
  if(patch.rift?.clip||patch.tracks.some(t=>t.forge))throw Error('Remove imported audio before sharing.');
  delete patch.vol;
  const stream=new Blob([JSON.stringify(patch)]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  if(bytes.length>9500)throw Error('Loop too large for a link. Export a project file instead.');
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
 }
 async function unpack(code){
  if(!/^[A-Za-z0-9_-]{8,13000}$/.test(code))throw Error();
  const raw=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0));
  const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let n=0;const chunks=[];
  for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>105000){reader.cancel();throw Error()}chunks.push(value)}
  const data=await new Blob(chunks).text();
  const p=JSON.parse(data,(k,v)=>{if(['clip','clipName','forge','__proto__','constructor','prototype'].includes(k))throw Error();return v});
  p.vol=get().vol;api.check(p);return p
 }
 function vaultCode(str){return str.match(/#studio\/fork\/([\w-]+)/)?.[1]}
 function invite(){
  const code=vaultCode(location.hash);
  if(!code||window.inShard||api.running())return;
  shared=code;api.vault();$('studio').scrollIntoView()
 }
 addEventListener('hashchange',invite);
 addEventListener('load',()=>{if(location.hash.startsWith('#studio/fork/'))invite()});
 renderers.vault=p=>{
  const h=row(p);
  const link=code=>location.origin+location.pathname+'#studio/fork/'+code;
  const field=add(p,'input');field.type='text';field.placeholder='Paste a Loop Studio link';field.setAttribute('aria-label','Loop share link');field.value=shared?link(shared):'';
  const notice=txt=>say('vault',txt);
  async function fork(code,title){
   try{
    const patch=await unpack(code);
    if(window.inShard||api.running()||mode!=='vault')return notice('Stop playback before opening a fork.');
    api.fork(patch,title);notice('Forked '+title+'. Press Play to listen. Undo restores the previous loop.')
   }catch{notice('Invalid or incompatible loop link.')}
  }
  button(h,'Fork link',()=>fork(vaultCode(field.value.trim()),'Shared loop'));
  button(h,'Copy my loop',async()=>{
   try{shared=await pack();field.value=link(shared);await navigator.clipboard.writeText(field.value);notice('Copied a shareable loop link. Anyone with the link can fork it.')}
   catch(e){field.select();notice(e.message||'Copy the link above.')}
  });
  button(h,'Prepare public post',async()=>{
   try{
    const code=await pack(),url=link(code);
    const a=add(p,'a','Review on GitHub ↗');a.target='_blank';a.rel='noopener noreferrer';
    a.href='https://github.com/'+repo+'/issues/new?title='+encodeURIComponent('[Loop Studio] '+get().tempo+' BPM')+'&body='+encodeURIComponent(url);
    field.value=url;
    notice('The link contains your loop settings. Review and submit the public issue on GitHub to publish. A GitHub account is required. Close the issue to delist.')
   }catch(e){notice(e.message)}
  });
  button(h,'Discover',async()=>{
   try{
    notice('Fetching community loops…');
    const res=await fetch('https://api.github.com/repos/'+repo+'/issues?state=open&per_page=100',{credentials:'omit'});
    if(!res.ok)throw Error();
    feed=(await res.json()).filter(x=>!x.pull_request&&x.title.startsWith('[Loop Studio]')&&vaultCode(x.body||'')).map(x=>({code:vaultCode(x.body),name:x.user.login+' · #'+x.number}));
    if(mode==='vault')render();notice(feed.length?'Choose a published loop to fork.':'No community loops yet. Share the first one.')
   }catch{notice('Feed unavailable. You can still copy and fork links.')}
  });
  const list=add(p,'div','','stageGrid');
  for(const entry of feed)button(list,entry.name,()=>fork(entry.code,entry.name));
  for(let i=0;i<4;i++)button(list,['Slab pressure','Leech circuit','Split cycle','Plate drift'][i],()=>{
   if(window.inShard||api.running())return notice('Stop playback first.');
   const patch=api.factory(10+i),id=i===3?'faultline':i===1?'parasite':'fracture';
   patch[id]={...engineRecipe(id,i),on:true};
   if(i===3){
    patch.tempo=145;patch.rumble.amount=12;
    patch.tracks[3].spatial={on:true,x:18,z:-58,height:42,sweep:63,bars:4};
    patch.tracks[4].spatial={on:true,x:-64,z:37,height:10,sweep:18,bars:2}
   }patch.tracks[3].poly={length:[13,11,7,15][i],hits:4,rotate:0,chance:91};
   api.fork(patch,'Vault cut '+(i+1));notice('Studio cut loaded. Press Play to listen.')
  });
  notice('Fork a studio cut or discover published loops. Sharing links needs no account. Projects and imported audio stay private.')
 };
 return {show(name){mode=name;learning='';render()},refresh(){if(mode==='stage'||mode==='spatial')refresh()},automate,modulate,stop(){lineMap={};stemContext?.reject(Error())},remote(){if(['rackFX','poly','timeline','spatial'].includes(mode))render()}}
}
})();

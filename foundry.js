'use strict';
// The first two parameters are the default pad assignments. All timbres also
// support gesture recording, custom corners and the shared modulation matrix.
window.foundry={
 faultline:{name:'Faultline',color:'#f29777',mode:'Geology',types:['Basalt','Granite','Obsidian','Mantle'],presets:['Subduction','Slip plane','Aftershock','Deep mantle'],
 keys:['pressure','shear','drift','fissure','speed','width','space','weight','duck','level'],
 hint:'Right increases sub pressure. Up tears open the upper harmonics. Duck clears room on each beat.',
 rows:[[31,0,.4,.06,25,31,34,52,10,75,73,53],[34,1,.16,.71,57,79,54,76,15,51,55,50],[38,2,.52,.56,36,88,78,79,20,45,82,48],[29,3,.74,-.16,62,18,16,43,22,92,42,50]]},
 tension:window.tensionSpec,
 fracture:{name:'Fracture',color:'#ff805b',mode:'Material',types:['Concrete','Sheet steel','Crushed glass','Rail'],presets:['Slab','Press shop','Brittle','Freight'],
 keys:['impact','shards','decay','density','rust','width','space','mass','echo','level'],
 hint:'Right increases the force. Up scatters smaller fragments. Density changes the number of strikes in each cycle.',
 rows:[[33,0,.4,.02,42,38,53,60,12,84,25,60],[41,1,.6,-.36,74,55,34,72,24,46,24,55],[47,2,.1,.79,42,68,13,91,36,21,79,45],[29,3,.82,-.4,87,27,73,49,12,94,32,55]]},
 parasite:{name:'Parasite',color:'#c4ed64',mode:'Host channel',types:['Kick','Drum','Hi-hat','Bass'],presets:['Leech','Veins','Static bloom','Undertow'],
 keys:['bite','resonance','shift','sustain','grit','width','space','feed','echo','level'],
 hint:'Choose a host channel and turn Layer on during playback. Listen alone feeds a test pulse through the resonator.',
 rows:[[37,0,.48,-.22,29,52,62,52,14,65,41,54],[41,1,-.28,.6,55,42,22,82,28,86,26,57],[45,2,.32,.5,89,18,70,89,20,78,59,46],[31,3,.12,.62,16,76,43,66,34,69,55,47]]},
 reactor:{name:'Reactor',color:'#f8d752',mode:'Machine',types:['Turbine','Piston','Arc','Crusher'],presets:['Boiler room','Cold press','Live wire','Foundry'],
 keys:['torque','heat','grit','impact','speed','width','space','pulse','steel','level'],
 hint:'Raise Torque for faster rotor modulation. Heat opens the exhaust filter. Impact adds clocked piston strikes.',
 rows:[[34,0,-.36,.1,41,34,32,55,21,56,48,38],[38,1,.26,-.33,32,85,54,24,32,73,71,42],[41,2,.61,.45,72,22,75,84,38,61,83,27],[31,3,-.17,.77,89,94,46,54,52,39,22,31]]},
 prism:{name:'Prism',color:'#c6a4ff',mode:'Lattice',types:['Quartz','Bronze','Ice','Bowl'],presets:['Ice rain','Temple steps','Splinters','Votive'],
 keys:['rings','collision','decay','mallet','speed','width','space','shimmer','drift','level'],
 hint:'Collision adds strikes. Rings bends the resonant modes from tuned glass to inharmonic metal.',
 rows:[[45,0,-.36,.14,60,35,34,87,68,64,7,48],[38,1,.21,-.19,42,61,65,56,42,38,5,42],[41,2,.48,.62,19,88,75,90,56,84,36,32],[41,3,-.63,-.52,98,30,19,71,82,41,12,52]]},
 acid:{name:'Acid',color:'#ccff64',mode:'Phrase',types:['Crawl','Jack','Rubber','Spiral'],presets:['Green room','Snapback','Low orbit','Spiral 16'],
 keys:['cutoff','resonance','slide','accent','speed','width','space','decay','squash','level'],
 hint:'Sweep Cutoff against Resonance. Slide connects notes and Accent pushes the filter on strong steps.',
 rows:[[33,0,-.36,.36,73,65,54,15,12,56,46,39],[38,1,.15,.41,28,92,65,32,19,32,75,34],[34,2,-.55,.09,92,56,33,12,11,71,53,43],[36,3,.18,.67,74,85,87,42,30,43,47,29]]},
 relay:{name:'Relay',color:'#58e6c6',mode:'Voicing',types:['Minor 9','Suspended','Fifth','Minor 7'],presets:['Dub station','Underpass','Floodgate','Echo chamber'],
 keys:['shade','feedback','stabs','spread','speed','width','space','decay','tape','level'],
 hint:'Offbeat chord stabs feed a tempo delay. Feedback extends repeats and Shade opens the chord filter.',
 rows:[[38,0,-.31,.45,44,32,41,79,63,38,26,48],[41,1,-.47,.66,26,64,21,91,84,73,67,43],[33,2,.32,-.17,89,46,76,45,38,27,42,39],[43,3,-.06,.77,41,77,52,96,79,46,76,34]]},
 choir:{name:'Choir',color:'#ff9d84',mode:'Vowel pair',types:['Ah / Oh','Oo / Ee','Eh / Ah','Oh / Ih'],presets:['Cathedral','Ghost line','First light','Nocturne'],
 keys:['vowel','harmony','breath','vibrato','speed','width','space','drift','bloom','level'],
 hint:'Vowel moves three vocal resonances. Harmony lifts the upper voices over a sustained low register.',
 rows:[[43,0,-.4,.48,34,45,19,78,79,31,66,50],[38,1,.12,-.3,76,62,37,93,91,64,78,52],[46,2,.49,.5,20,21,28,76,72,25,42,48],[34,3,-.56,-.44,53,55,16,88,93,48,91,60]]},
 swarm:{name:'Swarm',color:'#70eda1',mode:'Colony',types:['Chirp','Sonar','Hive','Howl'],presets:['Fireflies','Deep ping','Nest','Night call'],
 keys:['flock','altitude','bend','scatter','speed','width','space','trill','length','level'],
 hint:'Flock adds more callers. Altitude raises the register. Bend and Trill reshape the call in flight.',
 rows:[[46,0,.24,.46,71,68,62,94,62,51,29,39],[41,1,-.48,-.17,40,46,25,77,85,12,58,50],[34,2,.63,-.31,26,83,79,85,42,93,35,38],[38,3,-.58,-.55,87,38,18,85,88,38,92,47]]}
};
for(const [id,d] of Object.entries(foundry)){
 window.instrumentParams[id]=d.keys;
 const panel=document.getElementById('abyssPanel').cloneNode(true);
 for(const el of [panel,...panel.querySelectorAll('[id]')])el.id=el.id.replace('abyss',id);
 panel.querySelector('strong').textContent=d.name;panel.style.setProperty('--accent',d.color);
 panel.querySelector('canvas').setAttribute('aria-label',d.name+' pad. Drag or use arrow keys to play.');
 const [preset,x,y,root,kind]=panel.querySelectorAll('select');
 preset.setAttribute('aria-label',d.name+' preset');root.setAttribute('aria-label',d.name+' root');
 d.presets.forEach((v,i)=>preset.options[i].text=v);
 kind.parentNode.firstChild.nodeValue=d.mode;kind.setAttribute('aria-label',d.mode);
 d.types.forEach((v,i)=>kind.options[i].text=v);
 panel.querySelector('p').textContent=d.hint;
 if(id==='tension'){
  panel.querySelector('#tensionOrbit').remove();
  const meters=document.createElement('div');meters.className='ropeMeters';
  meters.innerHTML='<div>Pressure <output id="tensionLoad"></output><span><i></i></span></div><div>Friction <output id="tensionGrip"></output><span><i></i></span></div>';
  panel.querySelector('.exoControls').prepend(meters);
  const b=document.createElement('button');b.id='tensionRelease';b.textContent='Pull line';
  b.dataset.explain='Pull from slack to the target pressure. Release to unload the rope. Pull again to repeat.';
  const credit=document.createElement('small');credit.className='ropeCredit';
  credit.innerHTML='<span id="tensionSource" role="status">Field recordings</span> · <a href="samples/hawsers.txt" target="_blank" rel="noopener">Sources ↗</a>';
  panel.querySelector('.exoControls').append(b,credit);
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();warmRope()}
  });
  observer.observe(panel)
 }
 panel.classList.add('newSynth');
 document.getElementById('matrixPanel').before(panel)
}
window.newVoice=(id,ac,out,mapped,dispose,clock,tempo)=>{
 const start=ac.currentTime,time=()=>ac.currentTime-start;
 const set=(a,v,lag=.045)=>a.setTargetAtTime(v,ac.currentTime,lag);
 const gain=(to,v)=>{const a=ac.createGain();a.gain.value=v;a.connect(to);return a};
 const pan=(to,v)=>{const a=ac.createStereoPanner();a.pan.value=v;a.connect(to);return a};
 const eq=(to,type,hz,q)=>{const a=ac.createBiquadFilter();a.type=type;a.frequency.value=hz;a.Q.value=q;a.connect(to);return a};
 const live=new Set();
 function source(o,t,d){
  live.add(o);o.onended=()=>live.delete(o);o.start(t);if(d)o.stop(t+d);return o
 }
 function osc(to,hz,type='sine',t=ac.currentTime,d){
  const o=ac.createOscillator();o.type=type;o.frequency.value=hz;o.connect(to);return source(o,t,d)
 }
 function env(to,t,peak,d,a=.003){
  const g=gain(to,0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);
  g.gain.exponentialRampToValueAtTime(.00001,t+a+d);return g
 }
 const meter=ac.createAnalyser();meter.fftSize=512;meter.connect(out);
 const bins=new Uint8Array(256),fader=gain(meter,0),volume=gain(fader,0),bus=eq(volume,'highpass',29,.55);
 const room=ac.createConvolver(),wet=gain(volume,0);
 const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*2.7),ac.sampleRate);
 let seed=2179;
 const white=id==='tension'?()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296):Math.random;
 for(let c=0;c<2;c++){
  const a=ir.getChannelData(c);
  for(let i=0;i<a.length;i++)a[i]=(white()*2-1)*Math.min(1,i/830)*(1-i/a.length)**3
 }
 room.buffer=ir;room.connect(wet);bus.connect(room);
 const hz=p=>440*2**((p.root-69)/12);
 const rand=n=>{const s=Math.sin(n*452.78+43.1)*43577;return s-Math.floor(s)};
 let control=()=>{},strike=()=>{},feedback=null;
 let cable;
 let detach=()=>{};
 if(id==='faultline'){
  // Keep the fundamental centered. Only the higher partials move laterally.
  const centre=gain(bus,0),sub=osc(centre,42),shelf=eq(bus,'lowpass',580,.62);
  const modes=[[2,3,4,6,9],[2,3.015,5.08,7,10.4],[2,3.5,4.1,8.25,12.5],[1.99,2.01,3,4,5]];
  const partials=modes[0].map((_,i)=>{
   const pos=pan(shelf,0),amp=gain(pos,0),tone=osc(amp,100,i===0?'triangle':'sine');
   return {pos,amp,tone}
  });
  control=(p,t)=>{
   const phase=t*(.16+p.speed*.024),load=p.pressure*.01,stress=p.shear*.01;
   const beat=clock(t)*4,env=1-p.duck*.009*Math.exp(-7*(beat%1));
   const f=Math.max(32,hz(p)*(.99+.012*Math.sin(phase*.61)*p.drift/100));
   set(sub.frequency,f);set(centre.gain,env*(.045+.31*load)*(.48+p.weight*.0052),.019);
   set(shelf.frequency,150+stress*1100+440*load);
   partials.forEach(({pos,amp,tone},j)=>{
    const u=Math.sin(phase*(1+j*.21)+j*2.39);
    set(tone.frequency,f*modes[p.chord][j]*(1+.023*stress*u));
    set(amp.gain,env*(.03+.12*load)*(.68+.32*u)*(j?stress:1)/(1+j*.4),.024);
    set(pos.pan,p.width*.009*Math.sin(phase*.6+j*2.8))
   })
  };
  strike=(p,t,k,dt)=>{
   if(!p.fissure||rand(k+14)>p.fissure*.006)return;
   const g=env(pan(bus,(rand(k+9)-.5)*p.width*.017),t,.08*p.fissure*.01,.12+dt,.002);
   const o=osc(g,hz(p)*5,'triangle',t,.16+dt);
   o.frequency.exponentialRampToValueAtTime(hz(p)*1.5,t+.09)
  }
 }else if(id==='fracture'){
  const dust=ac.createBuffer(1,Math.floor(ac.sampleRate*.09),ac.sampleRate);
  const a=dust.getChannelData(0);for(let j=0;j<a.length;j++)a[j]=2*rand(j+1)-1;
  strike=(p,at,k,dt)=>{
   const hits=1+Math.floor(p.density*.105);
   if((k*hits)%16>=hits)return;
   const f=hz(p)*(2.1-p.mass*.014),strength=.24+.76*p.impact/100;
   const ratios=[[1,1.51,2.77,4.35,6.42],[1,2.32,4.19,7.77,12.61],[2,4.7,8.4,14.7,21],[1,1.13,3.8,5.67,9.3]][p.chord];
   const span=.04+p.decay*.011;
   const out=pan(bus,(rand(k+5)-.5)*p.width*.012);
   for(let j=0;j<ratios.length;j++){
    const d=span*(p.chord===0?.34:1)/(1+j*.29),freq=f*ratios[j]*(1+p.rust*.0007*rand(k+j));
    const o=osc(env(out,at,.28*strength/(1+j*.63),d,.001),freq,'sine',at,d+.01);
    o.frequency.setValueAtTime(freq*(1.1+p.impact*.005),at);o.frequency.exponentialRampToValueAtTime(freq,at+.019)
   }
   for(let j=0;j<=p.shards*.07;j++){
    const t=at+(j?rand(k+j)*(.02+dt*(.6+p.echo*.02)):0);
    const tap=pan(bus,(rand(k+j+7)*2-1)*p.width*.01);
    const b=ac.createBufferSource();b.buffer=dust;
    const filter=eq(env(tap,t,strength*(j?.22:.65),.012+.053*rand(j+k),.0005),'bandpass',400+rand(k+j+3)*(800+p.impact*92),.7+p.chord);
    b.connect(filter);source(b,t)
   }
  }
 }else if(id==='parasite'){
  const input=ac.createGain();
  const drive=ac.createWaveShaper();drive.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh(3*(i/512-1)));drive.oversample='2x';
  const resonator=eq(bus,'bandpass',420,5),loop=ac.createDelay(.2),repeat=gain(loop,0),side=pan(bus,0);
  input.connect(drive);drive.connect(resonator);resonator.connect(loop);loop.connect(repeat);loop.connect(side);
  let host;
  detach=()=>{if(host)host.disconnect(input);host=null;repeat.disconnect()};
  control=(p,t)=>{
   const tap=window.proTaps?.get(ac)?.[[0,1,3,5][p.chord]];
   if(host!==tap){if(host)host.disconnect(input);host=tap;host?.connect(input)}
   set(input.gain,(.2+p.feed*.03)*(1+p.grit*.12));
   set(resonator.frequency,Math.min(14000,hz(p)*2**(p.shift/25)*(1+p.bite*.04)));
   set(resonator.Q,1+p.resonance*.15);set(loop.delayTime,.007+p.echo*.0014);
   set(side.pan,Math.sin(t*2.7)*p.width*.009);set(repeat.gain,p.sustain*.0083)
  };
  strike=(p,at,k)=>{
   if(window.proRunning?.()||k%4)return;
   const test=osc(env(input,at,.49,.21),180,'triangle',at,.22);
   test.frequency.exponentialRampToValueAtTime(52,at+.1)
  }
 }else if(id==='tension'){
  cable=tensionVoice({ac,bus,source});
  control=cable.control
 }else if(id==='reactor'){
  const exhaust=eq(bus,'lowpass',700,1.3),crusher=ac.createWaveShaper();crusher.oversample='2x';
  crusher.curve=Float32Array.from({length:2049},(_,i)=>.42*Math.tanh((i/1024-1)*3));crusher.connect(exhaust);
  const drive=gain(crusher,1),rotor=gain(drive,.24),lfo=gain(rotor.gain,.08),spin=osc(lfo,5);
  const parts=[0,1,2].map((_,i)=>{
   const pos=pan(rotor,0),o=osc(gain(pos,[1,.51,.28][i]),70),depth=gain(o.frequency,0),fm=osc(depth,120);
   return {o,depth,fm,pos}
  });
  control=(p,t)=>{
   const f=hz(p);
   set(exhaust.frequency,140+4700*(p.heat/100)**2);set(drive.gain,.55+p.grit*.028);
   set(spin.frequency,2+p.torque*.32);set(lfo.gain,.0022*p.pulse);
   parts.forEach(({o,fm,depth,pos},i)=>{
    const base=f*[1,1.5,2.01][i];set(o.frequency,base);
    set(fm.frequency,base*([1.414,2,.707,3.47][p.chord]+i*p.steel*.006));
    set(depth.gain,base*(.16+p.torque*.056));set(pos.pan,(i-1)*p.width*.008*Math.sin(t*.92))
   })
  };
  strike=(p,t,k)=>{
   if(![0,3,6,10,13,15].includes(k%16)||rand(k+5)>p.speed*.009+.19)return;
   const o=osc(env(drive,t,p.impact*.005,.32),640+p.steel*8,'triangle',t,.35);
   o.frequency.exponentialRampToValueAtTime(hz(p),t+.075)
  }
 }else if(id==='prism'){
  strike=(p,t,k)=>{
   if(k%16&&rand(k+33)>.04+.008*p.collision)return;
   if(p.speed<34&&k%2)return;
   const n=[0,7,12,15,19,22,24,26][Math.floor(rand(k+71)*8)];
   const f=hz(p)*2**(n/12),pos=pan(bus,(rand(k+2)*2-1)*p.width*.01);
   const ratios=[[1,2.01,2.71,4.03,5.42],[1,1.51,2.39,3.87,5.3],[1,2.76,4.1,5.44,6.8],[1,1.012,2.84,4.6,6.3]][p.chord];
   ratios.forEach((r,i)=>{
    const d=(.25+p.decay*.034)/(1+i*.36);
    const a=[.29,.135,.086,.055,.032][i]*(i?.18+p.shimmer*.009:1);
    const freq=f*(i+1+(r-i-1)*p.rings*.01)*(1+(rand(k+i)-.5)*p.drift*.0009);
    osc(env(pos,t,a,d,.002+.017*(1-p.mallet/100)),freq,'sine',t,d+.03)
   })
  }
 }else if(id==='acid'){
  const shaper=ac.createWaveShaper();shaper.oversample='2x';
  shaper.curve=Float32Array.from({length:2049},(_,i)=>.46*Math.tanh((i/1024-1)*2.5));shaper.connect(bus);
  const pos=pan(shaper,0),amp=gain(pos,0),lip=eq(amp,'lowpass',250,3),o=osc(lip,55,'sawtooth');
  const phrases=[[0,null,0,12,null,3,0,null,7,0,null,12,0,1,null,7],[0,0,12,null,0,7,null,3,0,null,15,12,0,0,null,1],[0,7,null,null,12,0,3,null,10,null,7,0,1,null,0,12],[0,3,7,12,15,12,7,1,0,7,10,15,19,12,7,3]];
  control=(p,t)=>{set(lip.Q,.6+p.resonance*.15);set(pos.pan,Math.sin(t*1.1)*p.width*.006)};
  strike=(p,t,k,dt)=>{
   const n=phrases[p.chord][k%16];if(n===null||(k%2&&p.speed<35))return;
   const accent=k%4===2||k%7===0?1+p.accent*.011:1;
   o.frequency.setTargetAtTime(hz(p)*2**(n/12),t,.001+dt*.43*p.slide/100);
   const base=78+2500*(p.cutoff/100)**2;
   lip.frequency.setTargetAtTime(base*2.8*accent,t,.002);
   lip.frequency.setTargetAtTime(base*.52,t+.009,.012+.00072*p.decay);
   amp.gain.setTargetAtTime((.26+p.squash*.007)*accent,t,.003);
   amp.gain.setTargetAtTime(0,t+dt*(.07+p.decay*.004),.008+p.decay*.00041)
  }
 }else if(id==='relay'){
  const delay=ac.createDelay(1),damp=eq(bus,'lowpass',2400,.6),send=gain(delay,1);
  feedback=gain(send,.4);delay.connect(damp);damp.connect(feedback);
  control=p=>{set(feedback.gain,.08+p.feedback*.0077);set(damp.frequency,500+5100*(1-p.tape*.009));set(delay.delayTime,45/tempo(),.09)};
  strike=(p,t,k)=>{
   if(![2,5,7,10,13,15].includes(k%16)||(k%16!==2&&rand(k+27)>p.stabs*.01))return;
   const d=.14+p.decay*.012,cut=eq(bus,'lowpass',210+p.shade*49,1.9);
   cut.connect(gain(send,.7));cut.frequency.exponentialRampToValueAtTime(170+p.shade*2,t+d*.55);
   const chord=[[0,7,15,26],[0,5,12,19],[0,7,12,24],[0,3,7,10]][p.chord];
   chord.forEach((n,i)=>{
    const at=t+i*p.spread*.00036,f=hz(p)*2**((n+12)/12);
    const pos=pan(cut,(i-1.5)*p.width*.006);
    osc(env(pos,at,.15,d,.005),f*(1+.00004*p.spread*i),'sawtooth',at,d+.01)
   })
  }
 }else if(id==='choir'){
  const pairs=[[[740,1140,2550],[470,820,2450]],[[305,870,2240],[285,2250,3080]],[[550,1840,2600],[760,1200,2510]],[[450,850,2450],[390,2040,2840]]];
  const choir=[0,1,2].map((i)=>{
   const pos=pan(bus,0),g=gain(pos,.1),formants=[0,1,2].map(j=>eq(gain(g,[1,.62,.32][j]),'bandpass',540,5+j));
   const o=osc(formants[0],110,'sawtooth');o.connect(formants[1]);o.connect(formants[2]);
   const vibrato=gain(o.detune,0);osc(vibrato,4.4+i*.34);
   return {pos,g,formants,o,vibrato}
  });
  const a=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),data=a.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const hiss=ac.createBufferSource(),breath=gain(bus,0);hiss.buffer=a;hiss.loop=true;hiss.connect(eq(breath,'bandpass',1450,1.6));source(hiss,ac.currentTime);
  control=(p,t)=>{
   set(breath.gain,p.breath*.0016);
   choir.forEach(({pos,g,formants,o,vibrato},i)=>{
    const phase=t*(.14+p.speed*.012)+i*2.1;
    set(pos.pan,(i-1)*p.width*.009);set(vibrato.gain,p.vibrato*.23);
    set(g.gain,(i?.52*p.harmony*.01:.71)*(.76+.22*Math.sin(phase)));
    set(o.frequency,hz(p)*2**(([0,7,15][i]+Math.sin(phase)*p.drift*.002)/12));
    const [a,b]=pairs[p.chord];formants.forEach((f,j)=>set(f.frequency,(a[j]+(b[j]-a[j])*p.vowel*.01)*(1+.001*p.bloom*Math.cos(phase)),.11))
   })
  }
 }else{
  strike=(p,t,k)=>{
   if(k%8&&rand(k+19)>.002+.006*p.flock)return;
   const count=1+Math.floor(p.flock*.03*rand(k+4)),f=hz(p)*2**(p.altitude*.039);
   for(let j=0;j<count;j++){
    const at=t+j*(.185-p.speed*.0014),dur=.08+p.length*.006*(p.chord===3?3:1);
    const base=f*(1+(rand(k+j+10)-.5)*p.scatter*.009);
    const pos=pan(bus,(rand(k+j+8)*2-1)*p.width*.01);
    const g=env(pos,at,.18,dur,dur*(p.chord===3?.33:.08)),o=osc(g,base,'sine',at,dur*1.4);
    const bend=p.bend*.01;
    o.frequency.exponentialRampToValueAtTime(base*(1+[1.4,-.54,.18,.63][p.chord]*bend),at+dur*.26);
    o.frequency.exponentialRampToValueAtTime(base*(1-.39*bend),at+dur*.81);
    osc(gain(o.detune,p.trill*.7),[23,6,48,4.8][p.chord],'sine',at,dur*1.4);
    osc(gain(o.frequency,base*(p.chord===2?.75:.086)),base*1.47,'sine',at,dur*1.4)
   }
  }
 }
 let on=false,timer,cleanup,last=-1,flash=-1;
 function tick(){
  const t=time(),p=mapped(t);control(p,t);
  set(volume.gain,p.level*.009);set(wet.gain,p.space*(cable?.002:.015));
  if(cable)return;
  const step=Math.max(0,clock(t)*16),dt=15/tempo();
  if(last<0||last<step-3||last>step+3)last=Math.floor(step)-1;
  while(last+1<=step+.064/dt){
   last++;const at=ac.currentTime+Math.max(.002,(last-step)*dt);
   const n=live.size;strike(p,at,last%64,dt);if(n!==live.size)flash=t
  }
 }
 function destroy(){
  detach();clearInterval(timer);clearTimeout(cleanup);meter.disconnect();feedback?.disconnect();cable?.destroy();
  for(const node of live)node.stop();live.clear();dispose()
 }
 function power(v,fast=false){
  if(v===on&&!fast)return;on=v;clearTimeout(cleanup);clearInterval(timer);
  if(on){cable?.reset();last=-1;tick();timer=setInterval(tick,25);set(fader.gain,1,id==='choir'?.24:.012)}
  else{set(fader.gain,0,fast?.003:.047);cleanup=setTimeout(destroy,500)}
 }
 return {time,power,destroy,cable,spectrum(){meter.getByteFrequencyData(bins);return bins},flash:()=>Math.max(0,1-(time()-flash)*3)}
};
window.paintVoice=(id,c,r,q,t,fft,hit,phase,cable)=>{
 if(id==="tension")return drawTension(c,r,q,t,cable);
 const {sin,cos,PI}=Math,tau=2*PI,color=foundry[id].color;
 const energy=(fft?.[2]||0)/255;
 c.save();c.scale(r,r);c.lineWidth=1/r;c.strokeStyle=color;c.fillStyle=color;
 const path=(n,fn,fill=false)=>{
  c.beginPath();for(let j=0;j<=n;j++)c.lineTo(...fn(j/n));
  if(fill)c.fill();else c.stroke()
 };
 const ring=(radius,alpha=1)=>{c.globalAlpha=alpha;c.beginPath();c.arc(0,0,radius,0,tau);c.stroke()};
 const light=c.createRadialGradient(0,0,0,0,0,1.1);light.addColorStop(0,color+'55');light.addColorStop(.52,color+'16');light.addColorStop(1,color+'00');
 c.fillStyle=light;c.fillRect(-1.1,-1.1,2.2,2.2);c.fillStyle=color;
 if(id==='faultline'){
  for(let j=0;j<52;j++){
   const depth=j/51,a=(depth-.5)*1.67;
   c.globalAlpha=.22+.68*depth;
   path(110,x=>{
    const v=(x-.5)*1.84*Math.sqrt(1-a*a);
    const split=v-.08*Math.sin(7*a+t*.34),lift=Math.tanh(split*28)*q.shear*.0015;
    const wave=Math.sin(22*v+3*a-t*1.5)*.021+Math.sin(7*v-t)*.05;
    return [v,a+lift+wave+Math.exp(-5*Math.abs(split))*(.04+energy*.14)*Math.sin(30*v-t*4+j*.27)]
   })
  }
 }else if(id==='fracture'){
  for(let i=0;i<54;i++){
   const a=i*2.39996,u=.1+.78*Math.sqrt(i/54),d=u+hit*.17+q.shards*.0008;
   c.save();c.translate(cos(a)*d,sin(a)*d);c.rotate(a+t*.28+hit*i*.026);
   c.globalAlpha=.35+.6*(i%7)/7;path(3,x=>[[.14,0],[-.04,.073],[-.089,-.05],[.14,0]][Math.round(x*3)],i%4===0);c.restore()
  }
 }else if(id==='parasite'){
  for(let j=0;j<34;j++){
   c.globalAlpha=.18+.55*(1-j/34);
   path(140,x=>{const a=x*tau,d=.44+.24*sin(j*.1+t)+.1*cos(a*7+j*.14+t*2)+(fft?.[Math.floor(x*45)]||0)*.0014;
    return [cos(a+j*.043)*d,sin(a+j*.043)*d]})
  }
 }else if(id==='reactor'){
  for(let k=0;k<8;k++){
   const ra=.17+k*.112,steps=[8,18,24,16,36,64,28,92][k];
   ring(ra,.4);c.rotate(t*(k%2?1:-1)*(.07+q.torque*.005));
   for(let j=0;j<steps;j++){
    const a=j*tau/steps;
    c.lineWidth=k%3===0?.049:.016;c.globalAlpha=.18+.72*(.5+.5*sin(j*4.3+k*8+t));
    c.beginPath();c.arc(0,0,ra+.04,a,a+tau/steps*.74);c.stroke()
   }
   c.lineWidth=1/r
  }
  c.globalAlpha=1;c.shadowBlur=22;c.shadowColor=color;
  ring(.11+hit*.05);ring(.14+energy*.02);
  for(let i=0;i<5;i++){c.rotate(tau/5);path(30,a=>[.15+a*.56,.03*sin(a*37+t*8)*sin(21*a+i)+a*a*.22])}
 }else if(id==='prism'){
  const vertices=[[0,-.96],[0,.96]];
  for(let k=0;k<2;k++)for(let j=0;j<7;j++){
   const a=j*tau/7+t*.2+k*.47;
   vertices.push([.85*cos(a),.28*sin(a)+(k?1:-1)*(.24+.09*hit)])
  }
  function facet(a,b,d,j){
   const points=[vertices[a],vertices[b],vertices[d],vertices[a]];
   c.globalAlpha=.055+.23*(1+sin(j*3+t))*.5+hit*.13;
   c.fillStyle=j%3?color:'#6ceafa';path(3,u=>points[Math.round(u*3)],true);
   c.globalAlpha=.65;path(3,u=>points[Math.round(u*3)])
  }
  c.rotate(.23*sin(t*.4));for(let j=0;j<7;j++){
   const i=2+j,n=2+(j+1)%7;
   facet(0,i,n,j);facet(1,i+7,n+7,j+1);facet(i,n,i+7,j+3);facet(n,i+7,n+7,j+5)
  }
  ring(.98,.26);ring(.92+.26*hit,hit)
 }else if(id==='acid'){
  for(let j=0;j<43;j++){
   const y=(j-21)*.033;
   c.globalAlpha=.22+.65*(1-Math.abs(y));
   path(140,u=>{
    const x=(u-.5)*1.87,a=x*8+y*3-t*3;
    const z=sin(a)*.12+sin(a*2.02+q.cutoff*.06)*.071+sin(a*4.03+y*5)*q.resonance*.0008;
    return [x+.1*y,y+z*(.6+energy)*sin(u*PI)]
   })
  }
  for(let j=0;j<16;j++){c.globalAlpha=j===Math.floor(phase*16)%16?1:.25;c.fillRect(-.94+j*.12,.91,.086,.026)}
 }else if(id==='relay'){
  for(let k=0;k<38;k++){
   const u=(k/38+t*.09)%1,ra=.09+u*u*1.04;
   c.save();c.translate(.26*sin(u*6+t)*(1-u),.17*cos(u*5+t));c.rotate(u*1.84+t*.1);
   c.globalAlpha=(1-u**6)*(.32+.45*sin(u*12+t)**2);c.lineWidth=(1+hit*2)/r;
   c.strokeRect(-ra,-ra*.68,2*ra,1.36*ra);c.restore()
  }
 }else if(id==='choir'){
  for(let k=0;k<4;k++){
   c.save();c.rotate(k*PI/2+t*.09);
   for(let i=0;i<30;i++){
    const a=i/30;
    c.globalAlpha=.16+.5*a;
    path(90,u=>{
     const x=sin(u*PI),h=sin(u*5+q.vowel*.027+t*.32+a);
     return [(u-.5)*1.97,x*(.14+a*.71+.16*h+.1*energy)*sin(PI*u+a*1.3)]
    })
   }
   c.restore()
  }
 }else{
  c.globalCompositeOperation='lighter';
  for(let i=0;i<1050;i++){
   const a=i*2.39996+t*.22,rad=.11+.85*Math.sqrt((i*.74739)%1);
   const v=a+.4*sin(5*a+rad*4+t*.6)+.14*sin(rad*8+t);
   const x=rad*cos(v),y=rad*sin(v),l=.02+q.bend*.00045;
   c.globalAlpha=.17+.65*sin(i*43+t)**2;
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-l*cos(a),y+l*sin(a),x-l*sin(v)*1.6,y+l*cos(v)*1.6);c.stroke();
   if(i%11===0)c.fillRect(x,y,.012+hit*.01,.012+hit*.01)
  }
 }
 c.restore()
};

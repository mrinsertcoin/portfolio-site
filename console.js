'use strict';
// All packs append to the existing preset indices so existing local patches stay valid.
window.pressings=[
 ['Kiln 145',145,17,[10,10,10,10,11,10],'reactor',0,0,1,0,'0021003001020012','0000300100003000','0131012001310121','2002000100200100','0020002000200010'],
 ['Wet concrete',142,13,[13,11,11,11,13,10],'relay',0,1,0,1,'0002001000300100','0000200000003010','0021013001200120','0001000000200001','0020000200200001'],
 ['Strobe skin',149,9,[11,13,13,13,10,11],'acid',1,2,2,1,'0001002001020001','0000200100003000','1130113011301132','2000001000200010','0020000000200000'],
 ['Blue hour',139,16,[12,10,12,12,12,10],'prism',1,0,3,2,'0020012000010200','0000100000002010','0020012010200120','0002000000010000','0020002000020010'],
 ['Hive mind',146,21,[10,11,10,12,11,12],'swarm',2,3,1,0,'0003012001020012','0000300100002001','1021013011201021','1001002001002001','0020000100200010'],
 ['Choir IX',143,8,[12,12,13,10,13,10],'choir',3,0,0,3,'0002000100200010','0000200000003000','0020102001200021','0000002000000010','0001002000020020'],
 ['Rift signal',147,14,[13,10,11,13,12,13],'rift',2,1,2,1,'0010000100200102','0000300000012000','0120103010210121','1000100100200010','0000002000000010'],
 ['Subduction',144,10,[10,13,10,11,10,10],'abyss',1,3,3,2,'0001002000000120','0000300000002001','0021012010300120','0000000100200001','0020002000200002']
];
window.tools30={
 punch:{name:'Kick motion',tip:'Move the kick pitch, attack and tail across eight bars. Ghost adds a quiet rebound after accented kicks.',lane:0,
 keys:['Bend','Knock','Contour','Cycle','Ghost','Accent'],names:['Loping','Steel toe','Pressure','Aftershock'],
 values:[[17,38,47,37,18,38],[9,73,28,61,24,61],[26,47,68,31,9,44],[31,55,52,84,58,39]]},
 hats:{name:'Highs designer',tip:'Layer metallic partials over the hat lane. Motion sweeps the filter and Open extends offbeat hits.',lane:3,
 keys:['Metal','Color','Decay','Motion','Open','Stereo'],names:['Silk','Tribal','Razor','Mist'],
 values:[[41,57,38,46,54,30],[54,43,21,65,58,65],[76,77,32,48,18,49],[24,40,67,84,61,70]]},
 low:{name:'Sub designer',tip:'Reinforce bass notes with a tuned sub and harmonics. Duck makes room for each kick.',lane:5,
 keys:['Sub','Root','Growl','Glide','Decay','Duck'],names:['Round','Rubber','Undertow','Clean'],
 values:[[56,43,21,15,51,70],[45,58,58,57,43,81],[63,28,34,41,71,87],[37,45,9,10,39,62]]}
};
window.pack30=(index,s)=>{
 const [name,tempo,swing,voices,id,variant,k,h,b,...notes]=pressings[index];
 const a=['3000200020002000',...notes].map(row=>Array.from(row,Number)),alt=a.map(row=>row.slice());
 for(let j=1;j<6;j++){
  const n=8+(index*3+j*5)%8;alt[j][n]=alt[j][n]?0:2;
  if(j===3)alt[j][15]=3
 }
 s.tempo=tempo;s.swing=swing;s.notes=[a,alt];s.mode=2;s.style=[0,2,3,4,1,2,6,0][index];s.echo=22;
 s.tracks.forEach((v,i)=>{v.voice=voices[i];v.level=[84,72,61,59,46,59][i];v.send=[0,14,13,7,28,3][i]});
 s.kick={on:true,values:[[43,131,39,490,28,28],[49,170,28,375,49,41],[51,202,26,333,63,59],[39,111,57,557,24,35]][k]};
 s.rumble={on:true,amount:[27,19,21,35][k],tail:49,grit:33,color:109};
 for(const [key,i] of [['punch',k],['hats',h],['low',b]])s[key]={on:true,values:tools30[key].values[i].slice()};
 const preset=window.engineRecipe(id,variant);preset.on=true;preset.level=Math.round(preset.level*.72);
 s[id]=preset;
 const destination={reactor:'heat',relay:'shade',acid:'cutoff',prism:'shimmer',swarm:'flock',choir:'vowel',rift:'density',abyss:'pressure'};
 s.links=[{from:'track0',to:id+'.level',amount:-13,on:true},{from:'slow',to:id+'.'+destination[id],amount:23,on:true}];
 return s
};
window.playDesigner=({s,r,ac,t,i,pitch,accent,output,velocity,bars})=>{
 const osc=(f,end,d,level,kind='sine',offset=0,fall=.025,to=output)=>{
  if(level<=0)return;
  const o=ac.createOscillator(),g=ac.createGain(),at=t+offset;
  o.type=kind;o.frequency.setValueAtTime(Math.min(ac.sampleRate*.44,f),at);
  o.frequency.exponentialRampToValueAtTime(Math.min(ac.sampleRate*.44,end),at+fall);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(accent*level,at+.002);
  g.gain.exponentialRampToValueAtTime(.00001,at+d);o.connect(g).connect(to);o.start(at);o.stop(at+d+.002)
 };
 const wave=Math.sin(bars*Math.PI*.5+i*.11);
 if(r===0&&s.punch?.on){
  const [bend,knock,shape,cycle,ghost,stress]=s.punch.values;
  const phase=Math.sin(2*Math.PI*bars/[8,4,2,1][Math.min(3,Math.floor(cycle/25))]);
  const mod=2**(bend*phase/800);
  osc(372*mod,101,.081,knock*.003,'triangle',0,.024);
  if(velocity===3)osc(105,46,.175,ghost*.0035,'sine',45/s.tempo);
  const gate=ac.createGain();gate.gain.value=(1+stress*.001*(velocity===3?1:-1));
  gate.gain.setTargetAtTime(.02,t+.079+(1+phase)*shape*.0017,.18-shape*.0014);
  gate.connect(output);return [gate,pitch*mod]
 }
 if(r===3&&s.hats?.on){
  const [metal,color,decay,motion,open,stereo]=s.hats.values;
  const pan=ac.createStereoPanner();pan.pan.value=stereo*.008*Math.sin(bars*8+i*1.9);pan.connect(output);
  const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=Math.max(1500,2400+color*52+wave*motion*22);hp.connect(pan);
  const g=ac.createGain(),d=.035+decay*.0012+(i%4===2?open*.003:0);
  g.gain.value=.93;g.gain.setTargetAtTime(0,t+d*.23,d*.21);g.connect(hp);
  const mult=1+wave*motion*.0017;
  for(const n of [3179,4073,5371,6943,8921,10303])osc(n*mult,n*.983*mult,d,.00036*metal,'sine',0,.013,g);
  return [g,pitch*mult]
 }
 if(r===5&&s.low?.on){
  const [sub,root,growl,glide,decay]=s.low.values;
  const f=32.7032*2**(Math.round(root*.12)/12)*pitch,d=.139+decay*.005;
  osc(f*(1+glide*.005),f,d,sub*.006,'sine',0,.01+glide*.0012);
  osc(f*2.02,f*2,d*.69,growl*.0025,'triangle');
  osc(f*3,f*3,d*.51,growl*.0015)
 }
 return [output,pitch]
};

window.makeDesk=({$,range,button,get,tracks,lanes,instruments,modulesUI,snapshot,sync,channels,hear})=>{
 const add=(parent,tag,cls='',txt='')=>{
  const el=document.createElement(tag);el.className=cls;el.textContent=txt;parent.append(el);return el
 };
 const hooks=[],meters=[];
 const change=fn=>()=>{snapshot();fn();sync()};
 const help={
  punch:['Sweep pitch above and below the tuned kick.','Layer a short triangle transient over the attack.','Change how far the tail opens and closes.','Set the modulation period from eight bars down to one.','Add a quieter kick three steps after an accent.','Increase the difference between regular and accented hits.'],
  hats:['Blend in six detuned metallic partials.','Raise the high-pass cutoff to thin the hats.','Set the length of every hit.','Move the filter and pitch across four bars.','Stretch the hits halfway between kicks.','Alternate the position of hits between speakers.'],
  low:['Blend in a sine below the bass voice.','Tune the sub from C1 through C2 before transposition.','Blend in the second and third harmonics.','Lengthen and deepen the pitch drop at the start of the note.','Set the length of the sub tail.','Reduce the bass under each kick.']
 };
 const specs={...tools30,master:{name:'Master EQ & glue',keys:['Low','Body','Air','Glue'],tip:'Shape 105 Hz, 1.15 kHz and 7.6 kHz before the final limiter. Glue increases compression with a slow attack to keep drum transients.',
 names:['Flat','Warehouse','Open deck','Midnight'],values:[[0,0,0,0],[3,-2,1,39],[-1,1,3,22],[2,1,-3,58]]}};
 for(const [id,d] of Object.entries(specs)){
  const panel=$(id+'Panel'),bar=add(panel,'div','moduleBar'),master=id==='master';
  const unit=()=>get()[id]||{on:false,values:d.values[0]};
  add(bar,'strong','',d.name);
  const power=button(bar,'Off',change(()=>get()[id]={on:!unit().on,values:unit().values.slice()}));
  power.dataset.explain=d.tip;
  const sel=add(bar,'select');sel.setAttribute('aria-label',d.name+' preset');sel.dataset.explain='Load a starting point and switch on '+d.name+'.';
  for(const name of d.names)sel.add(new Option(name,name));
  sel.add(new Option('Custom'));sel.lastChild.disabled=true;
  sel.onchange=change(()=>get()[id]={on:true,values:d.values[sel.selectedIndex].slice()});
  if(!master)button(bar,'▶ Audition',()=>hear(d.lane)).dataset.explain='Play a single hit with the current settings.';
  const group=add(panel,'div','dials');
  if(master)group.classList.add('finishing');
  const controls=d.keys.map((name,i)=>{
   const db=master&&i<3;
   const ctl=range(group,name,db?-9:0,db?9:100,db?' dB':'%',()=>unit().values[i],v=>{
    const values=unit().values.slice();values[i]=v;get()[id]={on:true,values};paint()
   },id+i);
   ctl.input.dataset.explain=help[id]?.[i]||d.tip;return ctl
  });
  const paint=()=>{
   power.textContent=unit().on?'On':'Off';power.ariaPressed=String(unit().on);
   const n=d.values.findIndex(row=>row.every((v,i)=>unit().values[i]===v));sel.selectedIndex=n<0?4:n;
   modulesUI.get(id).btn.classList.toggle('enabled',unit().on)
  };
  hooks.push(()=>{paint();controls.forEach(c=>c.sync())});add(panel,'p','',d.tip)
 }
 function meter(parent,peak){
  const el=add(add(parent,'div','levelBar'),'span');
  let last=0;meters.push(()=>{last=Math.max(last*.81,Math.min(1,peak()));el.style.transform='scaleX('+last+')'})
 }
 tracks.forEach(({name,mute,solo},r)=>{
  const strip=name.parentElement,t=()=>get().tracks[r];
  const header=add(strip,'div','busName', '0'+(r+1)+' / '+lanes[r]);strip.prepend(header);
  const eq=['bass','air'].map((k,i)=>{
   const knob=range(strip,i?'High':'Low',-12,12,' dB',()=>t()[k]||0,v=>t()[k]=v);
   knob.input.setAttribute('aria-label',lanes[r]+' '+k);knob.input.dataset.explain='Adjust the '+(i?'5.3 kHz high':'145 Hz low')+' shelf before delay.';return knob
  });
  meter(strip,()=>{
   const c=channels()?.[r];if(!c)return 0;
   c.analyser.getFloatTimeDomainData(c.values);let peak=0;for(const x of c.values)peak=Math.max(peak,Math.abs(x));return Math.sqrt(peak)
  });
  const row=add(strip,'div','switches'),cut=button(row,'Mute',()=>mute.click());row.append(solo);
  cut.dataset.explain='Silence this channel.';cut.setAttribute('aria-label','Mute '+lanes[r]);
  hooks.push(()=>{cut.ariaPressed=String(t().mute);eq.forEach(c=>c.sync())})
 });
 const grid=add($('layersPanel'),'div','layerGrid');
 for(const id of Object.keys(instrumentParams)){
  const label=modulesUI.get(id).btn.textContent;
  const item=add(grid,'div','strip'),read=()=>get()[id]||instruments.get(id)?.defaults(),edit=()=>get()[id]??=instruments.get(id).defaults();
  add(item,'strong','',label);
  const level=range(item,'Level',0,100,'%',()=>read()?.level||0,v=>{edit().level=v;instruments.get(id).sync()});
  level.input.setAttribute('aria-label',label+' level');level.input.dataset.explain='Set the output of '+label+' before the master effects.';
  meter(item,()=>{const bins=instruments.get(id)?.meter();return bins?Math.max(...bins)/255:0});
  const row=add(item,'div','switches');
  const power=button(row,'Off',change(()=>{edit().on=!read().on;if(!read().on&&get().focus===id)get().focus=null}));
  const solo=button(row,'Solo',change(()=>{
   const s=get();s.focus=s.focus===id?null:id;
   if(s.focus){edit().on=true;s.tracks.forEach(t=>t.solo=false)}
  }));
  for(const b of [power,solo])b.setAttribute('aria-label',label+(b===power?' layer':' solo'));
  power.dataset.explain='Play this engine alongside the sequencer.';solo.dataset.explain='Isolate this engine. Tap again to bring the mix back.';
  hooks.push(()=>{level.sync();power.textContent=read()?.on?'On':'Off';power.ariaPressed=String(!!read()?.on);solo.ariaPressed=String(get().focus===id)})
 }
 add($('layersPanel'),'p','','Switch engines on to layer them over the beat. Solo isolates one engine and clears track solos.');
 setInterval(()=>{if(!document.hidden&&(!$('mixer').hidden||!$('layersPanel').hidden))meters.forEach(draw=>draw())},60);
 return {refresh(){hooks.forEach(fn=>fn())}}
};
// Four original stereo one-shots. Time in seconds at the sample bank's native 142 BPM.
window.makeShot=(ctx,id)=>{
 const sr=44100,step=15/142,tau=2*Math.PI;
 const buffer=ctx.createBuffer(2,Math.ceil(24*step*sr),sr);
 for(let c=0;c<2;c++){
  const data=buffer.getChannelData(c);
  function note(at,f,d,g,drop,fm,ratio,attack=.002){
   let phase=0;
   for(let i=0,offset=Math.round(at*sr);i<d*sr&&i+offset<data.length;i++){
    const t=i/sr;
    phase+=tau*f/sr*(1+drop*Math.exp(-t*29));
    data[offset+i]+=Math.sin(phase+fm*Math.sin(phase*ratio)*Math.exp(-t*7))*g*Math.min(1,t/attack)*Math.exp(-6*t/d)
   }
  }
  if(id===0)for(const [k,f] of [[0,133],[3,195],[5,143],[6,169],[9,133],[10,189],[11,165],[13,119],[14,154],[15,186]])
   note(step*k,f,.22,k%3===0?.73:.45,.79,1.34,2.4);
  if(id===1)for(const f of [293.66,446.39,691.4,999.7,1409.8])note(c*.003,f*(1+c*.003),2.48,95/f,.04,1.84,2.17);
  if(id===2)for(let k=0;k<6;k++)note(k*step*3,880*2**(-k/6),.42,.51*.76**k*(k%2===c?1:.56),2.6,4,.78);
  if(id===3)for(const f of [110,164.81,220,261.63,329.63,493.88]){
   note(0,f*(1+c*.004),2.4,.21,.066,.95,1.999,.021);
   note(0,f*.99,1.6,.083,.32,1,1.414,.08)
  }
  for(let i=0;i<data.length;i++)data[i]=.87*Math.tanh(1.43*data[i])*Math.min(1,(data.length-i)/500)
 }
 return buffer
};

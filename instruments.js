'use strict';
// Each voice has its own output envelope, room and analyser.
window.buildInstrument=(id,ac,out,mapped,dispose)=>{
 const abyss=id==='abyss',start=ac.currentTime,time=()=>ac.currentTime-start;
 const gain=(to,v)=>{const g=ac.createGain();g.gain.value=v;g.connect(to);return g};
 const set=(param,v,t=.07)=>param.setTargetAtTime(v,ac.currentTime,t);
 const active=new Set();
 function play(src,t=ac.currentTime){
  active.add(src);src.onended=()=>active.delete(src);src.start(t);return src
 }
 const osc=(to,hz)=>{const o=ac.createOscillator();o.frequency.value=hz;o.connect(to);return play(o)};
 const meter=ac.createAnalyser();meter.fftSize=256;meter.connect(out);
 const bins=new Uint8Array(128);
 const fade=gain(meter,0),level=gain(fade,0),wet=gain(level,0),room=ac.createConvolver();
 const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*(abyss?6.6:3.3)),ac.sampleRate);
 for(let c=0;c<2;c++){
  const data=ir.getChannelData(c);
  let prev=0;
  for(let i=0;i<data.length;i++){
   prev=(abyss?.72:.25)*prev+Math.random()*2-1;
   data[i]=prev*Math.min(1,i/1200)*(1-i/data.length)**3
  }
 }
 room.buffer=ir;room.connect(wet);
 const bus=gain(level,1);bus.connect(room);
 let update,peaks;
 if(abyss){
  const cut=ac.createBiquadFilter();cut.frequency.value=430;cut.Q.value=.7;cut.connect(bus);
  const shaper=ac.createWaveShaper();shaper.oversample='2x';
  shaper.curve=Float32Array.from({length:2049},(_,i)=>Math.tanh((i/1024-1)*2.1)*.62);
  shaper.connect(cut);
  const drive=gain(shaper,.7);
  const wind=ac.createBufferSource(),air=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
  const data=air.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  wind.buffer=air;wind.loop=true;
  const throat=ac.createBiquadFilter();throat.type='bandpass';throat.Q.value=3;
  const hiss=gain(drive,0);wind.connect(throat).connect(hiss);play(wind);
  const materials=[[1,1.5,2,3,4,5,7],[1,1.498,2,3.01,4.99,7,9],[1,1.414,2.01,2.72,4.13,5.42,8.32],[1,1.059,1.5,1.99,3.1,4.01,6.12]];
  const pipes=materials[0].map((_,i)=>{
   const pan=ac.createStereoPanner();pan.connect(drive);
   const env=gain(pan,0),o=osc(env,65),vib=gain(o.detune,0);
   osc(vib,2.8+.32*i);
   return {pan,env,o,vib}
  });
  update=()=>{
   const p=mapped(time()),f=440*2**((p.root-69)/12),d=p.depth/100,force=p.pressure/100;
   const lag=.055+p.mass*.003;
   const levels=[.2+.22*d,.135,.21-.11*d,.065+.08*force,.085,.045,.026];
   pipes.forEach(({pan,env,o,vib},i)=>{
    const phase=time()*(.32+i*.06)*(.3+p.speed*.016)+i*2.39;
    const deviation=Math.sin(phase*.66)*p.fracture*(i?1.1:.065);
    set(o.frequency,f*materials[p.chord][i]*2**(deviation/1200),lag);
    set(vib.gain,p.fracture*.18);set(env.gain,levels[i]*(.67+.31*Math.sin(phase)),lag);
    set(pan.pan,Math.sin(phase*.4)*p.width*(i?.008:.001))
   });
   set(drive.gain,.54+force*1.72,lag);set(cut.frequency,210+force*1500+(1-d)*780,lag);
   set(throat.frequency,400+force*990);set(hiss.gain,p.breath*.004);
   set(wet.gain,p.chamber*.018);set(level.gain,p.level*.008)
  }
 }else{
  // Use short, overlapping Hann-windowed slices. Scan and tuning are independent.
  const windowCurve=Float32Array.from({length:129},(_,i)=>Math.sin(Math.PI*i/128)**2);
  let key,clip,buffers,next=0,count=0;
  function source(p){
   if(key===p.root&&(key!==4||clip===p.clip))return;
   key=p.root;clip=p.clip;
   const raw=key===4?atob(clip):null,rate=22050,n=raw?raw.length/2:rate*3;
   const forward=ac.createBuffer(1,n,rate),back=ac.createBuffer(1,n,rate);
   const a=forward.getChannelData(0),b=back.getChannelData(0);
   for(let i=0;i<n;i++){
    const t=i/rate,w=t*2*Math.PI;
    if(raw)a[i]=((raw.charCodeAt(2*i+1)<<24>>16)+raw.charCodeAt(i*2))/32768;
    else if(key===0)a[i]=.32*Math.sin(w*146.83+.8*Math.sin(t*5))+.21*Math.sin(w*220)+.18*Math.sin(w*349.23+t*t*3)+.09*Math.sin(w*440.8);
    else if(key===1){
     const u=t%.75,k=2*Math.PI*u*[392,587,784,466][Math.floor(t/.75)];
     a[i]=Math.exp(-u*3.1)*(.46*Math.sin(k)+.22*Math.sin(2.71*k)+.1*Math.sin(4.09*k))
    }else if(key===2)a[i]=.39*Math.sin(w*(75+34*t)+3.6*Math.sin(w*193))+.16*Math.sin(w*228.3);
    else a[i]=(.35*Math.sin(w*110)+.18*Math.sin(w*277)+.14*(Math.random()*2-1))*(.62+.31*Math.cos(t*22));
    b[n-i-1]=a[i]
   }
   peaks=new Float32Array(144);
   for(let i=0;i<n;i++){
    const j=Math.floor(i*peaks.length/n);
    peaks[j]=Math.max(peaks[j],Math.abs(a[i]))
   }
   buffers=[forward,back]
  }
  update=()=>{
   const p=mapped(time());source(p);
   set(wet.gain,p.space*.018);
   const density=5+p.density*.51,duration=.045+p.size*.0036;
   set(level.gain,p.level*.008/Math.sqrt(Math.max(1,duration*density*.42)));
   if(next<ac.currentTime)next=ac.currentTime+.002;
   while(next<ac.currentTime+.09){
    const reversed=p.chord===1||(p.chord===2&&Math.random()<.5)||(p.chord===3&&count%2===1);
    const src=ac.createBufferSource();src.buffer=buffers[+reversed];
    const rate=2**((p.pitch-50)/50+(Math.random()-.5)*p.jitter*.008);
    src.playbackRate.value=rate;
    const length=src.buffer.duration,d=Math.min(duration,length/rate*.99);
    const wobble=p.freeze?0:.056*Math.sin(time()*(.1+p.speed*.083));
    const center=Math.min(1,Math.max(0,p.position/100+wobble+(Math.random()-.5)*p.spray*.008));
    const offset=Math.min(length-rate*d,Math.max(0,length*(reversed?1-center:center)-rate*d/2));
    const pan=ac.createStereoPanner();pan.pan.value=(Math.random()*2-1)*p.width*.01;pan.connect(bus);
    const env=gain(pan,0);env.gain.setValueCurveAtTime(windowCurve,next,d);
    src.connect(env);active.add(src);src.onended=()=>active.delete(src);
    src.start(next,offset);src.stop(next+d);
    next+=(1+(Math.random()-.5)*p.jitter*.009)/density;count++
   }
  }
 }
 let live=false,interval,cleanup;
 function destroy(){
  clearInterval(interval);clearTimeout(cleanup);
  for(const node of active)node.stop();active.clear();meter.disconnect();room.disconnect();dispose()
 }
 function power(on,quick=false){
  if(live===on&&!quick)return;
  live=on;clearInterval(interval);clearTimeout(cleanup);
  if(on){
   update();interval=setInterval(update,abyss?48:26);
   set(fade.gain,1,abyss?.03+mapped(time()).swell*.013:.018)
  }else{
   set(fade.gain,0,quick?.003:.045);cleanup=setTimeout(destroy,500)
  }
 }
 return {power,time,destroy,wave:()=>peaks,spectrum(){meter.getByteFrequencyData(bins);return bins}}
};

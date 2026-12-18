// Stable thresholds keep the same grooves at the same slider positions, in both directions.
const lfEngines=(()=>{
 function morph(a,b,x){
  const out=structuredClone(a),lerp=(u,v)=>Math.round(u+(v-u)*x);
  for(const key of ['swing','tone','echo'])out[key]=lerp(a[key],b[key]);
  out.tracks.forEach((lane,r)=>{
   if(lane.lock)return;
   const dest=b.tracks[r],swap=x>=[.68,.37,.57,.18,.29,.82][r];
   if(swap){lane.voice=dest.voice;lane.scale=dest.scale??0}
   for(const key of ['level','pan','send','tune'])lane[key]=lerp(lane[key]??0,dest[key]??0);
   for(let bar=0;bar<2;bar++)for(let i=0;i<16;i++){
    const from=a.notes[bar][r][i],to=b.notes[bar][r][i];
    const gate=.04+.92*((i*41+r*67+bar*17+i*r*9)%101)/100;
    const take=x>=gate;
    out.notes[bar][r][i]=from&&to?lerp(from,to):take?to:from;
    if(take&&(lane.melody||dest.melody)){
     lane.melody??=[Array(16).fill(null),Array(16).fill(null)];
     lane.melody[bar][i]=dest.melody?.[bar]?.[i]??null
    }
   }
  });
  return out
 }
 // Parallel kick send. A diffuse mono room feeds a tempo-synced, band-limited echo.
 function rumble(ctx,source,destination){
  const gain=n=>{const g=ctx.createGain();g.gain.value=n;return g};
  const eq=(type,hz,q)=>{const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;return f};
  const hp=eq('highpass',29,.6),lp=eq('lowpass',118,1),room=ctx.createConvolver();
  const ir=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.78),ctx.sampleRate),data=ir.getChannelData(0);
  let seed=846;
  for(let i=0;i<data.length;i++){
   seed=seed*16807%2147483647;
   data[i]=(seed/1073741824-1)*Math.exp(-6*i/data.length)*.034
  }
  for(const [ms,v] of [[11,.43],[31,-.34],[53,.28],[79,.18]])data[Math.round(ctx.sampleRate*ms/1000)]+=v;
  room.normalize=false;room.buffer=ir;
  const drive=gain(1),duck=gain(1),wet=gain(0),feedback=gain(.3),echo=ctx.createDelay(1);
  const clip=ctx.createWaveShaper();clip.oversample='2x';
  clip.curve=Float32Array.from({length:2049},(_,i)=>Math.tanh((i/1024-1)*2));
  source.connect(hp).connect(room).connect(echo);
  echo.connect(feedback).connect(echo);
  echo.connect(drive).connect(clip).connect(lp).connect(eq('highpass',27,.7)).connect(duck).connect(wet).connect(destination);
  let first=true;
  function adjust(v,tempo,on){
   const set=(param,n)=>{if(first)param.value=n;else param.setTargetAtTime(n,ctx.currentTime,.025)};
   set(echo.delayTime,15/tempo);set(feedback.gain,.08+.64*v.tail/100);
   set(drive.gain,.45+v.grit*.031);set(lp.frequency,v.color);
   set(wet.gain,on?v.amount*.0048:0);first=false
  }
  function pump(t,tempo){
   const g=duck.gain;
   g.cancelScheduledValues(t);g.setTargetAtTime(.035,t,.003);g.setTargetAtTime(1,t+5/tempo,6/tempo)
  }
  return {adjust,pump}
 }
 return {morph,rumble}
})();

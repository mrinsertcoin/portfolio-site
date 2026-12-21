'use strict';
window.tensionSpec={
 name:'Tension',color:'#f9ba6a',mode:'Character',
 types:['Ferry hawser','Dry fibers','Dock strain','Deep braid'],
 presets:['Mooring line','Old hemp','Saltwater','Heavy tow'],
 keys:['pressure','friction','body','fibers','speed','width','space','strain','recoil','level'],
 hint:'Right sets the target pressure. Up adds friction. Listen starts with slack. Release lets go, then Pull again starts a fresh draw.',
 rows:[[34,0,.72,.44,72,65,41,68,17,68,42,72],[39,1,.43,.78,48,92,55,78,13,48,53,64],
       [32,2,.56,-.12,87,46,24,57,28,58,33,78],[30,3,.89,.24,94,62,18,85,23,89,61,73]]
};
// Read first-generation patches, corner snapshots and modulation links.
window.readStudioJSON=raw=>JSON.parse(raw,(key,v)=>{
 if(key==='tension'&&v&&typeof v==='object'){
  for(const [old,k] of [['pull','pressure'],['hull','body'],['winch','fibers']]){
   for(const o of [v,...(Array.isArray(v.corners)?v.corners:[])])if(o&&typeof o==='object'&&Object.hasOwn(o,old)){
    o[k]??=o[old];delete o[old]
   }
   for(const a of ['axisX','axisY'])if(v[a]===old)v[a]=k
  }
  v.orbit=false
 }
 if(key==='to'&&typeof v==='string')return v==='tension.pull'?'tension.pressure':v==='tension.hull'?'tension.body':v==='tension.winch'?'tension.fibers':v;
 return v
});

const ropeModules=new WeakMap();
let ropeDownload;
function ropeBank(){
 if(ropeDownload)return ropeDownload;
 const label=document.getElementById('tensionSource');
 label.textContent='Loading rope recordings…';
 ropeDownload=fetch('samples/hawsers.mp3?v=33').then(async response=>{
  if(!response.ok)throw Error('Missing rope audio');
  const decoder=new OfflineAudioContext(1,1,32000);
  const buffer=await decoder.decodeAudioData(await response.arrayBuffer());
  if(buffer.length<1243520)throw Error('Incomplete rope audio');
  label.textContent='20 field-recorded gestures · CC0';
  return buffer.getChannelData(0).slice()
 }).catch(err=>{
  ropeDownload=null;label.textContent='Audio unavailable. Stop and press Listen to retry.';throw err
 });
 return ropeDownload
}
window.warmRope=()=>ropeBank().catch(()=>{});
window.tensionVoice=({ac,bus,source})=>{
 const rate=ac.sampleRate;
 let model=ropeModel(rate),next=0,preset,node,disposed=false,patch,reading=model.state();
 let fallback=!ac.audioWorklet,bank;
 ropeBank().then(data=>{
  if(disposed)return;
  bank=data;model.load(bank);node?.port.postMessage({bank})
 }).catch(()=>{});
 if(!fallback){
  if(!ropeModules.has(ac))ropeModules.set(ac,ac.audioWorklet.addModule('rope-dsp.js?v=33'));
  ropeModules.get(ac).then(()=>{
   if(disposed||ac.state==='closed')return;
   node=new AudioWorkletNode(ac,'lf-rope',{numberOfInputs:0,outputChannelCount:[2]});
   node.port.onmessage=e=>{reading=e.data};
   node.onprocessorerror=()=>{node.disconnect();node=null;fallback=true};
   node.connect(bus);
   if(bank)node.port.postMessage({bank});
   if(patch)node.port.postMessage(patch);
   if(reading.hold)node.port.postMessage('release')
  }).catch(()=>{fallback=true})
 }
 function reset(){
  model=ropeModel(rate);model.load(bank);reading=model.state();node?.port.postMessage('reset')
 }
 function control(p){
  if(preset!==undefined&&p.preset!==4&&p.preset!==preset)reset();
  preset=p.preset;
  // Never send gesture recordings or saved DNA corners to the audio thread.
  const {root,chord,pressure,friction,body,fibers,speed,width,strain,recoil}=p;
  patch={root,chord,pressure,friction,body,fibers,speed,width,strain,recoil};
  if(node)node.port.postMessage(patch);
  if(!fallback||!bank)return;
  next=Math.max(next,ac.currentTime+.006);
  while(next<ac.currentTime+.088){
   const buf=ac.createBuffer(2,Math.round(.04*rate),rate);
   model.render(p,buf.getChannelData(0),buf.getChannelData(1));
   const src=ac.createBufferSource();src.buffer=buf;src.connect(bus);source(src,next);next+=buf.duration
  }
  reading=model.state()
 }
 return {control,reset,release(){
  if(node)node.port.postMessage('release');
  else{model.toggle();reading=model.state()}
 },state:()=>reading,destroy(){
  disposed=true;
  if(node){node.port.postMessage('stop');node.disconnect();node.port.close()}
 }}
};
window.drawTension=(c,r,p,t,state)=>{
 const load=state?.load??0,burst=state?.burst||0;
 c.save();c.scale(r,r);c.lineCap='round';
 const a=1.08,sag=.74*(1-load),twist=load*5+(state?.slip||0)*.15;
 const y=(u)=>sag*(1-u*u)-.23+Math.sin(11*u-22*t)*((state?.slip||0)*.024+burst*.18)*(1-u*u);
 c.lineWidth=1/r;
 for(let i=0;i<61;i++){
  const k=i*Math.PI/60;
  c.strokeStyle=i/60<load?'#ffb665':'#354144';c.beginPath();
  const d=i%5?1.01:.95;c.moveTo(-d*Math.cos(k),-d*Math.sin(k));c.lineTo(-1.06*Math.cos(k),-1.06*Math.sin(k));c.stroke()
 }
 c.font='bold '+12/r+'px monospace';c.textAlign='center';c.fillStyle='#ffcb84';
 const label=state?(state.hold?'RELEASED':load+.008<p.pressure*.01?'TIGHTENING':load-.008>p.pressure*.01?'EASING':'HOLDING'):'SLACK';
 c.fillText(label,0,-.72);
 const mark=Math.PI*p.pressure*.01;
 c.fillStyle='#fff5dd';c.beginPath();c.arc(-1.11*Math.cos(mark),-1.11*Math.sin(mark),3/r,0,Math.PI*2);c.fill();
 for(let i=0;i<96;i++){
  const u=i/48-1;
  for(let j=0;j<3;j++){
   const k=u*17+j*2.094+twist;
   const shade=.5+.5*Math.cos(k);
   for(let m=-3;m<=3;m++){
    const point=v=>[a*v,y(v)+(.094-.038*load)*Math.sin(v*17+j*2.094+twist)+m*.012+.007*Math.sin(v*54+m+twist)];
    c.beginPath();c.moveTo(...point(u));c.lineTo(...point(u+1/48));
    c.lineWidth=.014;c.strokeStyle='hsl('+[36,190,20,350][p.chord]+' 65% '+(23+shade*47+burst*11+m*3)+'%)';c.stroke()
   }
  }
 }
 for(const sign of [-1,1]){
  const x=sign*a;
  for(const [radius,color] of [[.147,'#35424a'],[.122,'#101418'],[.083,'#b4bec0'],[.054,'#303a3e']]){
   c.fillStyle=color;c.beginPath();c.arc(x,y(1),radius,0,Math.PI*2);c.fill()
  }
 }
 c.restore()
};

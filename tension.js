'use strict';
window.tensionSpec={
 name:'Tension',color:'#f9ba6a',mode:'Material',
 types:['Braided rope','Steel cable','Oak beams','Seismic'],
 presets:['Hawser','Steel Stay','Dry Dock','Fault Line'],
 keys:['pull','friction','hull','winch','speed','width','space','strain','recoil','level'],
 hint:'Drag right to take up slack. Lift to roughen the fibers. Release drops the load, then the line pulls tight again.',
 rows:[[33,0,.26,.38,61,23,36,64,28,69,65,57],[38,1,.48,.12,37,48,54,78,58,87,82,43],
       [36,2,-.18,.66,76,71,62,47,37,38,51,58],[29,3,.44,-.28,92,14,18,84,66,79,90,52]]
};
// Each material sets the pitch, inharmonic modes, damping and friction color.
window.tensionVoice=({ac,bus,gain,eq,osc,pan,source,env,set,hz,time,mapped,clock})=>{
 const materials=[
  [1,[1,1.97,3.14,5.48,8.35],.68,1],
  [1.36,[1,2.04,3.24,5.81,10.6],1.65,1.8],
  [.93,[1,1.52,2.79,4.23,6.12],.39,.7],
  [.77,[1,1.015,1.49,2.03,3.1],1.92,.48]
 ];
 // Irregular stick-slip impulses excite several resonant bands. The click
 // interval shortens during each pull until the bundle slips and resets.
 const rate=ac.sampleRate,grain=ac.createBuffer(1,Math.floor(rate*3.83),rate);
 const a=grain.getChannelData(0);
 let next=0,pulse=0;
 for(let i=0;i<a.length;i++){
  const t=i/rate,cycle=(t*.783)%1;
  if(i>=next){
   pulse=.34+Math.random()*.66;
   next=i+rate*(.006+.044*(1-cycle)**2)*(.62+Math.random()*.81)
  }
  a[i]=pulse*(Math.random()*1.7-.85+Math.sin(i*.18)*.23)*Math.min(1,i/300,(a.length-i-1)/300);
  pulse*=.991
 }
 const drive=ac.createWaveShaper();drive.curve=Float32Array.from({length:2049},(_,i)=>.85*Math.tanh((i/1024-1)*1.8));
 drive.connect(bus);
 const line=gain(drive,0);
 const strands=[0,1,2].map(j=>{
  const pos=pan(line,0),s=ac.createBufferSource(),g=gain(pos,0);
  s.buffer=grain;s.loop=true;source(s,ac.currentTime+j*.024);
  const modes=[0,1,2].map(k=>{
   const f=eq(gain(g,[2.8,1.75,.78][k]),'bandpass',400,8+k*3);
   s.connect(f);return f
  });
  const o=osc(gain(g,.058),75,'triangle');
  return {s,g,modes,o,pos}
 });
 const hull=gain(drive,0),ratios=[1,1.008,1.51,2.12],plates=ratios.map((r,i)=>osc(gain(hull,[.57,.34,.15,.09][i]),55));
 let released=-10,load=0,previous=0,flash=-1,phase=0,atBar=clock(0);
 function recoil(p,t,force){
  const [scale,ratios,tail]=materials[p.chord],f=hz(p)*scale;
  ratios.forEach((v,j)=>{
   const d=tail*(.3+p.recoil*.015)/(1+j*.21);
   const o=osc(env(drive,t,force*[.45,.24,.14,.083,.05][j],d),f*v*1.72,'sine',t,d+.03);
   o.frequency.exponentialRampToValueAtTime(f*v,t+.09)
  });
  const crack=ac.createBufferSource();crack.buffer=grain;crack.playbackRate.value=1.6;
  crack.connect(env(drive,t,force*.82,.18));source(crack,t,.2)
 }
 function release(){
  const t=time();if(t-released<.22)return;
  const p=mapped(t);released=flash=t;
  recoil(p,ac.currentTime+.004,(.34+.65*load)*(.42+p.recoil*.008))
 }
 function control(p,t){
  const [scale,modes,,color]=materials[p.chord],bar=clock(t);
  phase+=Math.max(0,bar-atBar)*(.07+.009*p.speed);atBar=bar;
  const haul=.5-.5*Math.cos(phase*6.283);
  load=Math.min(1,p.pull*.01*(.68+.46*haul))*Math.min(1,Math.max(0,(t-released-.12)/1.52));
  const moving=Math.min(1,Math.abs(load-previous)*15);previous=load;
  const rough=p.friction*.01,base=hz(p)*scale,stress=base*(1+Math.sqrt(load)*p.strain*.015);
  set(line.gain,.23+.73*load,.028);
  strands.forEach(({s,g,modes:filters,o,pos},j)=>{
   const slip=Math.sin(phase*13+j*2.35+Math.sin(t*3.7+j));
   const tremor=1+.009*Math.sin(t*17+j)+.024*slip;
   set(s.playbackRate,(.23+load*(.67+j*.21)+rough*.52)*tremor);
   set(pos.pan,(j-1)*p.width*.008);
   set(g.gain,(.14+rough*.94)*(.71+.24*slip+moving*.83));
   set(o.frequency,stress*modes[j]*tremor*(1+.035*j));
   filters.forEach((f,k)=>set(f.frequency,Math.min(8500,stress*color*modes[k+1]*(1+j*.36)*tremor+rough*85)))
  });
  set(hull.gain,p.hull*.0058*(.18+.79*load+.19*Math.sin(phase*11)**2));
  plates.forEach((o,j)=>set(o.frequency,base*ratios[j]*(1+load*.066+.003*Math.sin(t*1.3+j))));
 }
 function strike(p,t,k){
  if(k%2||!p.winch||load<.04||k%4&&p.winch<55)return;
  const amount=p.winch*.0027*load*(k%4?.44:1);
  const f=hz(p)*materials[p.chord][0];
  for(const [ratio,amp,d] of [[1.3,1,.24],[5.3,.51,.08],[12.72,.33,.13]]){
   const o=osc(env(drive,t,amount*amp,d),f*ratio*(1.3+load),'triangle',t,d+.01);
   o.frequency.exponentialRampToValueAtTime(f*ratio,t+.027)
  }
 }
 return {control,strike,release,state:()=>({load,burst:Math.max(0,1-(time()-flash)*1.5)})}
};
// The three bundles share the same load and recoil envelope as the sound.
window.drawTension=(c,r,p,t,state)=>{
 const load=state?.load??p.pull*.01,burst=state?.burst||0;
 c.save();c.scale(r,r);c.lineCap='round';
 const a=1.08,sag=.74*(1-load),twist=t*.7+load*5;
 const y=(u)=>sag*(1-u*u)-.23+Math.sin(11*u-22*t)*(.003+burst*.18)*(1-u*u);
 c.lineWidth=1/r;
 for(let i=0;i<61;i++){
  const k=i*Math.PI/60;
  c.strokeStyle=i/60<load?'#ffb665':'#354144';c.beginPath();
  const d=i%5?1.01:.95;c.moveTo(-d*Math.cos(k),-d*Math.sin(k));c.lineTo(-1.06*Math.cos(k),-1.06*Math.sin(k));c.stroke()
 }
 c.font='bold '+12/r+'px monospace';c.textAlign='center';c.fillStyle='#ffcb84';
 c.fillText('LOAD  '+Math.round(load*100)+'%',0,-.72);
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

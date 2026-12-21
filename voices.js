// Original one-shots. Render once, then reuse the PCM across audio contexts.
const voiceBank=(()=>{
 const names=[
 ['Abyss','Sub 808','Piston','Cavern','Seismic','Volt','Vault','Gabber','Submarine','Knuckle'],
 ['Log drum','Tabla','Udu','Surdo','Talking drum','Timbale','Skin drum','Clay pot','Floor tom','Dundun'],
 ['Break snare','Jungle rim','Palm slap','Dub crack','Whip','Steel snare','Crowd clap','Dust rim','Wire brush','Slamming gate'],
 ['Caxixi','Rainstick','Cabasa','Cicada','Tin hat','Seed pod','Silk hat','Crash ride','Sand shaker','Split metal'],
 ['Cowbell','Temple','Gamelan','Glass bell','Church','Kalimba','Anvil','Bamboo','Ice lens','Copper gong'],
 ['Area 51','Warp','Sonar','Neuro','Hive','Quasar','Rubber sub','Formant','Vacuum','Static stab']
 ];
 const outputRate=44100,rate=outputRate*2,tau=Math.PI*2,cache=new Map();
 // Half-band FIR. Generate nonlinear voices at twice the rate and remove
 // the upper octave before decimation. Centre the kernel on the source frame.
 const kernel=[];
 for(let n=-31;n<=31;n+=2){
  const window=.42+.5*Math.cos(Math.PI*n/32)+.08*Math.cos(2*Math.PI*n/32);
  kernel.push([n,window*Math.sin(Math.PI*n/2)/(Math.PI*n)])
 }
 function decimate(x){
  const out=new Float32Array(Math.ceil(x.length/2));
  for(let i=0;i<out.length;i++){
   const j=i*2;let sum=.5*x[j];
   for(let p=0;p<kernel.length;p++){
    const n=j+kernel[p][0];if(n>=0&&n<x.length)sum+=kernel[p][1]*x[n]
   }
   out[i]=sum
  }
  return out
 }
 function render(r,v){
  const key=r*16+v;
  if(cache.has(key))return cache.get(key);
  let seed=1057+key;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let x=new Float32Array(Math.ceil(rate*[.95,.7,.5,.5,1.55,.93][r]));
  // Each partial has independent damping, pitch fall and strike time.
  function tone(f,a,d,fall=0,speed=.02,at=0,fm=0,ratio=1){
   const start=Math.round(at*rate),end=Math.min(x.length,start+Math.ceil(8*d*rate));
   for(let j=start;j<end;j++){
    const t=(j-start)/rate;
    const phase=tau*(f*t+fall*speed*(1-Math.exp(-t/speed)));
    x[j]+=a*Math.exp(-t/d)*Math.min(1,t*2000)*Math.sin(phase+(fm?fm*Math.exp(-t/(d*.85))*Math.sin(phase*ratio):0))
   }
  }
  function hiss(f,a,d,at=0,q=1){
   const w=tau*f/rate,h=Math.sin(w)/(2*q),b=h/(1+h),c=2*Math.cos(w)/(1+h),k=(1-h)/(1+h);
   let p=0,z=0,u=0,l=0;
   for(let j=Math.round(at*rate),n=0;j<x.length&&n<7*d*rate;j++,n++){
    const s=rand()*2-1,y=b*(s-z)+c*u-k*l;z=p;p=s;l=u;u=y;
    x[j]+=a*y*Math.exp(-n/(d*rate))*Math.min(1,n/24)
   }
  }
  if(v>=6){
   const b=v-6;
   if(r===0){
    const f=[43.65,49,32.7,55][b],decay=[.18,.149,.245,.096][b],sweep=[162,228,106,214][b];
    for(let n=1;n<=5;n++)tone(n*f,[1,.27,.15,.082,.048][n-1],decay/(1+.38*(n-1)),n*sweep,[.011,.008,.019,.006][b]);
    hiss(3700,.23,.004);tone(132,.23,.019,424,.005);
    for(let j=0;j<x.length;j++)x[j]=Math.tanh(x[j]*[1.6,4.7,1.12,2.1][b])
   }else if(r===1){
    const f=[164,231,96,79][b];
    [1,1.58,2.14,3.21].forEach((m,i)=>tone(f*m,1/(1+i),(.132-b*.009)/(1+.44*i),f*.46,.018));
    hiss(1480,.41,.023);if(b===1)tone(390,.41,.056,-176,.021,.01);
    if(b===3)tone(112,.46,.075,72,.015,.062)
   }else if(r===2){
    for(let i=0;i<[9,1,25,4][b];i++){
     const at=rand()*[.046,.003,.121,.016][b];hiss(1700+rand()*3600,1.2,.009+rand()*.026,at,1.8);
    }
    hiss(6900,.61,[.08,.014,.078,.099][b]);tone([300,436,191,133][b],.53,.042,104,.01);
    if(b===3)tone(220,.45,.11,37,.02,.009,3.9,1.29)
   }else if(r===3){
    const d=[.028,.105,.019,.052][b];
    for(let i=0;i<17;i++)tone(3510+rand()*9850,.09+rand()*.046,d*(.5+rand()*.9),30,.005,rand()*.002,.54,1.44);
    hiss(9600,1,d);hiss(5900,.45,d*.47);
    if(b===2)for(let i=0;i<25;i++)hiss(5000+rand()*4800,.57,.005,rand()*.085);
    if(b===3)hiss(7400,.72,.041,.045)
   }else if(r===4){
    const f=[369.99,587.33,739.99,196][b];
    [1,1.007,1.51,2.72,3.9,4.26,6.83].forEach((m,i)=>tone(m*f,(i?.52:1)/(1+.29*i),[.14,.048,.29,.34][b]/(1+.2*i),b===3?-19:3,.09));
    hiss(4300,.62,.007)
   }else{
    if(!b){tone(49,1,.136,38,.016);tone(98,.32,.067,76,.016);tone(147,.15,.075)}
    if(b===1)for(let j=1;j<=16;j++)tone(j*55,.09+Math.exp(-((j-6)**2)/3)*.65,.145,j*19,.046);
    if(b===2){tone(73.42,.84,.19,210,.078,0,3.5,1.41);hiss(680,.78,.135)}
    if(b===3)for(const m of [1,1.1892,1.498,1.782])for(let i=1;i<=8;i++)tone(146.83*m*i,.5/i,.092,2,.07,0,.4,1.98)
   }
  }else if(r===0){
   const f=[36.71,41.2,46.25,43.65,32.7,49][v],d=[.163,.23,.085,.136,.188,.106][v];
   const bend=[117,76,182,112,105,215][v],speed=[.014,.018,.009,.018,.015,.007][v];
   tone(f,1,d,bend,speed);tone(f*2,.24,d*.87,bend*2,speed);tone(f*3,.095,d*.6,bend*3,speed);
   hiss(v===5?4800:2400,[.11,.04,.32,.13,.09,.43][v],.006);
   if(v===3){tone(f,.38,.17,18,.035,.092);hiss(132,.36,.15,.07,3)}
   if(v===4)tone(65.4,.22,.11,58,.045);
   if(v===5)tone(164,.38,.023,360,.008);
   // Short upper partial follows the pitch sweep so sub kicks translate
   // on smaller speakers without extending the low end.
   tone(f*4,.065,.037,bend*4,speed);
   const drive=[1.35,1.05,2.4,1.7,1.5,2][v];
   for(let j=0;j<x.length;j++)x[j]=Math.tanh(x[j]*drive)
  }else if(r===1){
   const f=[98,196,110,73.42,165,294][v],bend=[67,34,136,28,-62,52][v],d=[.092,.119,.1,.152,.113,.075][v];
   tone(f,1,d,bend,v===4?.059:.023);tone(f*[2.71,2,3.8,1.56,1.98,1.46][v],.43,d*.7,bend,.016);
   tone(f*3.04,.2,d*.4);hiss(v===2?720:2050,.54,.017);
   if(v===1)tone(588,.34,.094);
   if(v===2)hiss(460,.88,.06,0,4);
   if(v===5)tone(932,.39,.09,0,0.02,0,2,1.42)
  }else if(r===2){
   const f=[184,353,284,161,620,215][v];
   tone(f,.76,.048,137,.009);tone(f*1.52,.41,.035,106,.008);
   hiss([3100,4400,1400,2400,6100,3800][v],1.2,[.061,.026,.031,.087,.038,.071][v]);
   hiss(7300,.55,.033,.004);if(v===0||v===2)hiss(1820,.8,.025,.014);
   if(v===1||v===5)tone(f*3,.38,.073,20,.003,0,1.7,1.31);
   if(v===3)tone(944,.26,.12,531,.02);
   if(v===4)tone(790,.59,.034,2400,.018)
  }else if(r===3){
   const span=[.067,.32,.088,.12,.02,.15][v];
   for(let n=0;n<[23,70,44,7,9,16][v];n++){
    const at=v===3?n*.018:rand()*span;
    hiss([4800,7100,6400,5200,9000,3200][v]*(.7+rand()*.65),.35+rand(),.002+rand()*.008,at,1+rand()*3);
    if(v===3||v===5)tone(v===3?4310:1430+rand()*1350,.23,.006,270,.005,at)
   }
   if(v===4)for(const f of [3780,4407,5714,7331,8710])tone(f,.19,.038,0,.01,0,.8,1.16)
  }else if(r===4){
   const f=[540,440,329.63,880,220,659.25][v],d=[.061,.245,.144,.186,.33,.135][v];
   const ratios=[[1,1.486,2.99,4.46,5.3],[1,2.71,4.07,5.43,7.2],[1,1.013,2.45,3.81,5.16],[1,2.003,2.67,4.12,6.35],[1,2,2.39,3,4.02,5.23],[1,2.98,5.92,8.1]][v];
   ratios.forEach((m,j)=>tone(f*m,j?[.82,.38,.31,.16,.12][j-1]:1,d/(1+j*.31),v===0?32:0,.009));
   // Light beating between the two resonances of a struck bell.
   if(v>0&&v<5)tone(f+1.4+v*.39,.17,d*1.25,0,.01,.001);
   hiss(v===5?1300:3300,.32,.009)
  }else{
   // Inharmonic FM, descending chirps and beating carriers.
   if(v===0){tone(196,.86,.16,781,.065,0,4.7,1.413);tone(98,.49,.11,370,.05)}
   if(v===1){tone(659,1,.115,-582,.068,0,3.4,.51);tone(82,.72,.125,270,.03)}
   if(v===2)for(let n=0;n<3;n++)tone(987.77,1/(1+n),.073,95,.008,n*.147,.42,2.31);
   if(v===3){tone(55,1,.14,24,.024,0,7,1.99);tone(110,.43,.1,37,.02,0,3.6,.51)}
   if(v===4)for(const f of [109,110,111.7])tone(f,.48,.137,52,.052,0,5.8,2.38);
   if(v===5)for(let n=0;n<5;n++)tone(220*2**(n/3),1-n*.16,.06,1030-n*156,.014,n*.044,1.7,1.61)
  }
  x=decimate(x);
  let peak=0,last=0,y=0;
  for(let j=0;j<x.length;j++){
   y=x[j]-last+.9985*y;last=x[j];x[j]=y*Math.min(1,(x.length-j-1)/1250);peak=Math.max(peak,Math.abs(x[j]))
  }
  const gain=[.94,.56,.58,.34,.32,.37][r]/peak;
  for(let j=0;j<x.length;j++)x[j]*=gain;
  cache.set(key,x);return x
 }
 const buffers=new Map();
 function sample(ctx,r,v,speed=1){
  // Use a bounded set of prefiltered versions for upward transposition.
  const band=Math.max(0,Math.ceil(2*Math.log2(speed*outputRate/ctx.sampleRate)));
  const key=(r*16+v)*16+band;
  if(!buffers.has(key)){
   const data=render(r,v),buffer=ctx.createBuffer(1,data.length,outputRate);
   const pcm=buffer.getChannelData(0);pcm.set(data);
   if(band){
    const w=tau*.425/2**(band/2),c=Math.cos(w);
    for(const q of [.517638,.707107,1.931852]){
     const a=Math.sin(w)/(2*q),b=(1-c)/(2*(1+a)),d=2*c/(1+a),e=(1-a)/(1+a);
     let x1=0,x2=0,y1=0,y2=0;
     for(let i=0;i<pcm.length;i++){
      const x=pcm[i],y=b*(x+2*x1+x2)+d*y1-e*y2;
      pcm[i]=y;x2=x1;x1=x;y2=y1;y1=y
     }
    }
   }
   buffers.set(key,buffer)
  }
  return buffers.get(key)
 }
 return {names,sample,render}
})();

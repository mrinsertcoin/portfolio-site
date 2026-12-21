'use strict';
// Mono field takes at 32 kHz. Preserve the interlocking micro-impacts
// within each gesture. Select complete pulls instead of looping grains.
const cuts=[[0, 37120], [39680, 51840], [94080, 45440], [142080, 139520], [284160, 129600], [416320, 107840], [526720, 88960], [618240, 27520], [648320, 46720], [697600, 63360], [763520, 52160], [818240, 39360], [860160, 40960], [903680, 39040], [945280, 40640], [988480, 47040], [1038080, 45760], [1086400, 47680], [1136640, 51200], [1190400, 53120]];
const groups=[
 [[0,1,11],[8,11,14,17,18],[5,3,4,6],[12,17,14,16]],
 [[11,13,14],[8,15,12],[9,16,10,17],[12,14,16]],
 [[1,2,7],[17,18,19],[3,4,6],[10,15,16]],
 [[0,7,11],[8,14,17],[4,6,3,5],[9,10,15]]
];
globalThis.ropeModel=(rate,random=Math.random)=>{
 let bank,pressure=0,held=false,flash=0,slip=0,next=0,heavy=false,first=true,settle=0;
 const voices=[],last=[-1,-1,-1,-1],tone=1-Math.exp(-2*Math.PI*510/rate);
 let unload=false,recent=-1,material=-1,speed=1;
 function trigger(p,group,strength,side){
  const pool=held?[7,13]:groups[p.chord][group];
  let index=first&&group===2?pool[0]:pool[Math.floor(random()*pool.length)];
  for(let j=0;j<pool.length&&(index===recent||last[group]===index);j++)index=pool[(pool.indexOf(index)+1)%pool.length];
  recent=index;
  if(group===2)first=false;
  last[group]=index;
  const [offset,length]=cuts[index];
  const pitch=[.81,.80,.75,.70][p.chord]*(index>=8&&index<17?.67:1);
  const base=pitch*(.95+.10*random());
  if(voices.length<7)voices.push({offset,length,pos:0,amp:strength,side,base,low:0,fade:1,dying:false});
  return length/(32000*base*speed)
 }
 function render(p,L,R){
  if(!bank)return;
  const dt=L.length/rate,target=held?0:p.pressure*.01,prior=pressure;
  const up=1/(14-12.5*p.speed*.01);
  pressure+=Math.max(-dt*(held?3.6:1.6),Math.min(dt*up,target-pressure));
  const moving=Math.abs(prior-pressure)>1e-6,f=p.friction*.01;
  const requested=2**((p.root-34)/12)*(1+(pressure-.55)*p.strain*.0035);
  speed+=(requested-speed)*Math.min(1,dt*22);
  if(material!==p.chord){material=p.chord;heavy=false;first=true;next=0}
  flash*=Math.exp(-dt*5);slip*=Math.exp(-dt*10);next-=dt;
  if(unload){
   unload=false;
   trigger(p,0,p.recoil*.008*prior,0)
  }
  if(!held&&pressure>.008){
   settle=moving?0:settle+dt;
   // Start the full rolling creak before peak pressure so its natural
   // crescendo lands near the end of the pull.
   const threshold=Math.max(.08,target-Math.min(target*.65,up*4.85/speed));
   if(pressure>prior&&!heavy&&pressure>=threshold&&target>.26){
    heavy=true;
    trigger(p,2,(.55+.58*target)*(.8+.34*f),-.12);
    next=.27+random()*.28
   }
   if(next<=0){
    const rising=moving&&pressure>prior;
    const type=rising?(pressure<.14?0:heavy?3:1):(pressure>.7&&random()<.23?1:0);
    const amp=(rising?(heavy?.205:.45):.17)*(.46+pressure)*(.72+f*.42);
    const len=trigger(p,type,amp,(random()-.5)*1.32);
    next=rising?len*(.81-f*.38)+.12+random()*.23:len+(.55+random()*2.2)*(.55+Math.min(10,settle)*.14)/(f+.56)
   }
  }
  if(pressure<.055||target<.16)heavy=false;
  const width=p.width*.01;
  const deep=.35+p.body*.013,crisp=(.24+p.fibers*.008)*(.46+.74*f);
  for(let n=voices.length-1;n>=0;n--){
   const v=voices[n],step=v.base*speed*32000/rate;
   const pan=width*v.side,l=Math.sqrt(1-pan),r=Math.sqrt(1+pan);
   for(let j=0;j<L.length&&v.pos<v.length-1;j++){
    const i=Math.floor(v.pos),k=v.offset+i;
    const sample=bank[k]+(v.pos-i)*(bank[k+1]-bank[k]);
    v.low+=tone*(sample-v.low);
    if(held&&v.pos>step*rate*.44)v.dying=true;
    if(v.dying)v.fade=Math.max(0,v.fade-1/(.135*rate));
    const a=(v.low*deep+(sample-v.low)*crisp)*v.amp*v.fade;
    L[j]+=a*l;R[j]+=a*r;v.pos+=step;
    slip=Math.max(slip,Math.min(1,Math.abs(a)*2))
   }
   if(v.pos>=v.length-1||!v.fade)voices.splice(n,1)
  }
  for(let i=0;i<L.length;i++){
   L[i]=.9*Math.tanh(1.34*L[i]);R[i]=.9*Math.tanh(1.34*R[i])
  }
 }
 return {render,load(data){bank=data},toggle(){
  held=!held;unload=held&&pressure>.06;flash=held?pressure:0;heavy=false;next=0;
  for(const v of voices)v.dying=true
 },state:()=>({load:pressure,burst:flash,slip,hold:held})}
};

if(typeof registerProcessor==='function'){
 class RopeProcessor extends AudioWorkletProcessor{
  constructor(){
   super();this.frames=0;this.model=ropeModel(sampleRate);
   this.port.onmessage=({data})=>{
    if(data==='stop'){this.done=true;return}
    if(data==='release'){this.model.toggle();return}
    if(data.bank){this.bank=data.bank;this.model.load(this.bank);return}
    if(data==='reset'){this.model=ropeModel(sampleRate);this.model.load(this.bank);return}
    this.patch=data
   }
  }
  process(inputs,outputs){
   if(this.done)return false;
   if(!this.patch)return true;
   const [l,r]=outputs[0];this.model.render(this.patch,l,r);
   this.frames+=l.length;
   if(this.frames>=sampleRate/30){
    this.frames=0;this.port.postMessage(this.model.state())
   }
   return true
  }
 }
 registerProcessor('lf-rope',RopeProcessor)
}

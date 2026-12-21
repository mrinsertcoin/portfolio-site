'use strict';
// Damped modes are excited only by friction impulses. No free-running tone.
// Work in short contiguous blocks so the resonators carry through each slip.
globalThis.ropeModel=(rate,random=Math.random)=>{
 const decay=seconds=>Math.exp(-1/(rate*seconds));
 const setMode=(m,f,tail)=>{
  const angle=2*Math.PI*f/rate,r=decay(tail);
  m.a=2*r*Math.cos(angle);m.b=r*r;m.s=Math.sin(angle)
 };
 const ring=(m,x)=>{
  const y=m.a*m.y-m.b*m.z+x*m.s;m.z=m.y;m.y=y;return y
 };
 const mode=()=>({y:0,z:0});
 const material=[[1,.94,1,.86],[1.24,.58,1.44,.63],[.87,1.1,.69,1.39],[.76,1.24,1.08,1.18]];
 const bundles=[0,1,2].map(j=>({pan:j-1,gap:.01+j*.061,life:0,wait:0,noise:0,
  modes:[mode(),mode(),mode(),mode()],air:0,vel:0}));
 const echoes=[new Float32Array(Math.round(rate*.0137)),new Float32Array(Math.round(rate*.0223))];
 let cursor=0,pressure=0,hold=false,flash=0,slip=0,last=0;
 const fray=decay(.0014),attack=decay(.00068),soften=1-decay(.000055);
 function render(p,L,R){
  const dt=L.length/rate,target=hold?0:p.pressure/100,prior=pressure;
  const rateUp=1/(14-12.5*p.speed/100);
  pressure+=Math.max(-dt*(hold?3.6:1.6),Math.min(dt*rateUp,target-pressure));
  const moving=Math.min(1,Math.abs(pressure-prior)/(dt*rateUp));
  const friction=p.friction*.01,spread=p.width*.01;
  const [pitch,damping,brightness,drag]=material[p.chord];
  const base=440*2**((p.root-69)/12)*pitch;
  const tension=Math.sqrt(pressure);
  const relief=hold?flash*p.recoil*.01:0;
  flash*=Math.exp(-dt*5);slip*=Math.exp(-dt*11);
  const gain=.12+.88*tension;
  for(const b of bundles){
   const side=b.pan*spread*.83,left=Math.sqrt(1-side),right=Math.sqrt(1+side);
   const ratio=1+.09*b.pan;
   const f=base*ratio*(1.17+tension*p.strain*.018);
   const m=b.modes;
   setMode(m[0],f,.017*damping);setMode(m[1],f*2.37,.009*damping);
   setMode(m[2],f*4.68+140*brightness,.0041*damping);
   setMode(m[3],Math.min(6900,brightness*(1360+pressure*1370)*ratio),.0014);
   const body=p.body*.01,fibers=p.fibers*.01;
   for(let i=0;i<L.length;i++){
    if(--b.life<=0&&(b.gap-=1/rate)<=0&&(moving||pressure>.025)){
     const length=(.046+random()**2*.37)*drag*(1.24-friction*.44);
     b.life=b.total=length*rate;b.wait=0;
     b.force=(.39+.61*random())*(moving?.56+.44*gain:.12+.23*pressure)*gain;
     b.gap=(.027+random()**2*(moving?.35:2.9))/(.46+pressure+friction*.42);
     b.vel=(.76+random()*.44)*(.33+.81*pressure)*brightness
    }
    let kick=0;
    if(b.life>0&&--b.wait<=0){
     const u=1-b.life/b.total;
     const env=Math.min(1,.31+u*5)*(1-u**3);
     const interval=(.0028+.018*(1-u)**1.7)*(.66+friction*.96)/b.vel;
     b.wait=rate*interval*(.72+random()*.53);
     kick=b.force*env*(.39+random()*.74)*(.45+.8*friction);
     if(random()<.18)b.wait*=1.8;
     b.noise=kick;slip=Math.max(slip,kick)
    }
    b.noise*=fray;
    const fuzz=(random()*2-1)*b.noise;
    b.air+=soften*(fuzz-b.air);
    const x=kick+b.air*.13;
    const low=ring(m[0],x)+.53*ring(m[1],x);
    const high=ring(m[2],x)+.57*ring(m[3],kick+fuzz*.5);
    const voice=low*(.14+.61*body)+fibers*(high*.47+(fuzz-b.air)*.69);
    L[i]+=voice*left;R[i]+=voice*right
   }
  }
  // Opposite-side early reflections give the close bundle depth without
  // putting the low end out of phase. Release dumps stored energy once.
  for(let i=0;i<L.length;i++,cursor++){
   const j=cursor%echoes[0].length,k=cursor%echoes[1].length;
   const snap=(random()*2-1)*relief;
   last=attack*last+(1-attack)*snap;
   const l=L[i]+last,r=R[i]+last;
   L[i]=.79*Math.tanh(1.48*(l+echoes[0][j]*spread*.21));
   R[i]=.79*Math.tanh(1.48*(r+echoes[1][k]*spread*.18));
   echoes[0][j]=r;echoes[1][k]=l
  }
 }
 return {render,toggle(){
  hold=!hold;flash=hold?pressure:0;
  for(const b of bundles){b.gap=random()*.045;b.life=0}
 },state:()=>({load:pressure,burst:flash,slip,hold})}
};

if(typeof registerProcessor==='function'){
 class RopeProcessor extends AudioWorkletProcessor{
  constructor(){
   super();this.frames=0;this.model=ropeModel(sampleRate);
   this.port.onmessage=({data})=>{
    if(data==='stop'){this.done=true;return}
    if(data==='release'){this.model.toggle();return}
    if(data==='reset'){this.model=ropeModel(sampleRate);return}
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

'use strict';
// One continuous field take per material. Pressure is the tape position.
// Trims exclude the wind and the second gesture at the ends of the takes.
const pulls=[
 // offset, frames at 32 kHz, reference note, speed, playback ratio
 [149080,100000,34,41,.68],[989080,44800,39,55,.77],
 [1087000,45000,32,24,.63],[285160,84000,30,18,.58]
];
globalThis.ropeModel=rate=>{
 let bank,pressure=0,held=false,flash=0,low=0,dc=0,env=0,head=0,material=-1;
 const bass=1-Math.exp(-3100/rate),hp=1-Math.exp(-245/rate);
 const delay=new Float32Array(64);
 let cursor=0;
 function clear(){low=dc=env=flash=0;delay.fill(0)}
 return {load:data=>{bank=data},toggle(){
  held=!held;
  if(!held){pressure=0;clear()}
 },state:()=>({load:pressure,burst:flash,slip:flash,hold:held}),
 render(p,l,r){
  if(!bank)return;
  if(material!==p.chord){material=p.chord;pressure=0;clear()}
  const [offset,len,key,speed,ratio]=pulls[material];
  const target=held?0:p.pressure/100;
  const pace=32000/rate*ratio*2**((p.root-key)/12+(p.speed-speed)/72);
  const dark=.6+p.body*.009,bright=.36+p.friction*.005+p.fibers*.005;
  const spread=p.width*.002,fall=(.55+p.recoil*.031)/rate;
  for(let i=0;i<l.length;i++){
   const moving=pressure<target;
   const delta=pace*(1+(pressure-.5)*p.strain*.004);
   if(moving){
    head=pressure*len;
    pressure=Math.min(target,pressure+delta/len)
   }else{
    pressure=Math.max(target,pressure-fall);
    head+=delta
   }
   env=moving?Math.min(1,env+90/rate):Math.max(0,env-48/rate);
   if(env===0||head>=len){l[i]=r[i]=flash=0;continue}
   const n=Math.floor(head),a=bank[offset+n];
   const x=a+(bank[offset+n+1]-a)*(head-n);
   dc+=hp*(x-dc);low+=bass*(x-dc-low);
   const v=(low*dark+(x-dc-low)*bright)*env*Math.min(1,(len-head)/640)*(.82+.26*pressure);
   flash=Math.min(1,Math.max(Math.abs(v)*3,flash*(1-19/rate)));
   const side=spread*delay[cursor];delay[cursor]=v;cursor=(cursor+1)&63;
   l[i]=v+side;r[i]=v-side
  }
 }}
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

'use strict';
class Texture extends AudioWorkletProcessor{
 constructor(options){
  super();this.freeze=options.processorOptions.freeze;this.d=.5;this.port.onmessage=e=>this.d=e.data;
  this.rings=[new Float32Array(65536),new Float32Array(65536)];this.pos=0;
  this.re=new Float32Array(48);this.im=this.re.slice();
  this.cos=Float32Array.from(this.re,(_,i)=>Math.cos(2*Math.PI*50*1.12**i/sampleRate));
  this.sin=Float32Array.from(this.re,(_,i)=>Math.sin(2*Math.PI*50*1.12**i/sampleRate));
  this.energy=0;this.armed=false;this.left=0
 }
 process([input],[out]){
  const [l,r=l]=input;
  for(let i=0;i<out[0].length;i++,this.pos++){
   const a=l?.[i]||0,b=r?.[i]||0,x=(a+b)*.5;
   if(this.freeze){
    if(!this.armed&&Math.abs(x)>.012){this.armed=true;this.left=Math.round(sampleRate*.067)}
    if(!this.armed)continue;
    const k=this.left>0?.998:1;
    let total=0;
    for(let j=0;j<48;j++){
     const real=this.re[j],im=this.im[j],c=this.cos[j],s=this.sin[j];
     this.re[j]=(real*c-im*s)*k+x*(1-k);
     this.im[j]=(real*s+im*c)*k;
     total+=this.re[j]*(1-this.d+j*this.d/24)
    }
    if(this.left>0)this.left--;
    out[0][i]=out[1][i]=Math.tanh(total*1.7)
   }else{
    for(let ch=0;ch<2;ch++){
     const ring=this.rings[ch];ring[this.pos&65535]=ch?b:a;
     let value=0;
     for(let j=0;j<2;j++){
      const n=(this.pos+2048*j)%4096;
      const back=5000+Math.round(this.d*sampleRate*.28)+ch*391;
      value+=ring[(this.pos-back+Math.floor(n*(this.d*1.6-.8)))&65535]*(.5-.5*Math.cos(n*Math.PI/2048))
     }
     out[ch][i]=value
    }
   }
  }
  return true
 }
}
registerProcessor('lf-texture',Texture);

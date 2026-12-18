// Stereo circular buffer. Capture the preceding musical interval, blend boundaries,
// and keep the transport running underneath the held fragment.
class Roll extends AudioWorkletProcessor {
 constructor(){
  super();
  this.size=Math.ceil(sampleRate*1.35);
  this.mem=[new Float32Array(this.size),new Float32Array(this.size)];
  this.write=this.count=this.length=this.blend=0;
  this.fade=Math.ceil(sampleRate*.004);
  this.port.onmessage=({data})=>{
   this.want=data?Math.round(data*sampleRate):0;
   if(this.want)this.capture()
  }
 }
 capture(){
  if(this.count<this.fade*4)return;
  this.length=Math.min(this.count-this.fade,this.want);
  this.start=(this.write-this.length+this.size)%this.size;
  this.read=0
 }
 process(inputs,outputs){
  const out=outputs[0],input=inputs[0];
  for(let i=0;i<out[0].length;i++){
   if(this.want&&!this.length)this.capture();
   this.blend=Math.max(0,Math.min(1,this.blend+(this.want?1:-1)/this.fade));
   for(let ch=0;ch<out.length;ch++){
    const dry=(input[ch]||input[0])?.[i]||0,buf=this.mem[ch];
    let wet=dry;
    if(this.length){
     wet=buf[(this.start+this.read)%this.size];
     const k=this.length-this.read;
     if(k<this.fade)wet=wet*k/this.fade+buf[(this.start+this.size-k)%this.size]*(1-k/this.fade)
    }else buf[this.write]=dry;
    out[ch][i]=dry+(wet-dry)*this.blend
   }
   if(this.length){
    this.read=(this.read+1)%this.length;
    if(!this.blend&&!this.want)this.length=0
   }else{this.write=(this.write+1)%this.size;this.count=Math.min(this.size,this.count+1)}
  }
  return true
 }
}
registerProcessor('lf-roll',Roll);

// Tap the stereo master without routing a second signal to the speakers.
class Capture extends AudioWorkletProcessor {
 constructor(){
  super();
  this.silent=new Float32Array(128);this.start=Infinity;this.end=Infinity;
  this.buffer=new Int16Array(8192);this.n=0;
  this.port.onmessage=({data})=>{
   if(data.start!==undefined)this.start=data.start;
   if(data.end!==undefined)this.end=data.end;
   if(data.stop)this.done()
  }
 }
 flush(){
  if(!this.n)return;
  const pcm=this.buffer.slice(0,this.n);
  this.port.postMessage(pcm,[pcm.buffer]);this.n=0
 }
 done(){
  if(this.finished)return;
  this.finished=true;this.flush();this.port.postMessage(null)
 }
 process([input]){
  if(this.finished)return false;
  const [l=this.silent,r=l]=input;
  const end=Math.min(this.end,this.start+180*sampleRate);
  for(let i=Math.max(0,this.start-currentFrame);i<l.length&&currentFrame+i<end;i++){
   this.buffer[this.n++]=Math.round(32767*Math.max(-1,Math.min(1,l[i])));
   this.buffer[this.n++]=Math.round(32767*Math.max(-1,Math.min(1,r[i])));
   if(this.n===this.buffer.length)this.flush()
  }
  if(currentFrame+l.length>=end)this.done();
  return !this.finished
 }
}
registerProcessor('lf-capture',Capture);

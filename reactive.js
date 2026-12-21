(()=>{
'use strict';
const by=id=>document.getElementById(id),stage=by('stage'),tau=2*Math.PI;
let screen=by('signalArt'),gpu;
try{gpu=createSpectra(screen)}catch(error){
 console.warn(error);const backup=screen.cloneNode();screen.replaceWith(backup);screen=backup
}
const c=gpu?null:screen.getContext('2d');
screen.addEventListener('webglcontextrestored',()=>{gpu=createSpectra(screen);draw()});
const {sin,cos,pow,abs}=Math;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduce.matches,active=false,visible=false,raf=0,scene=0,clock=1.5,last=0,w,h;
let x=0,y=0,tx=0,ty=0,bass=0,mid=0,hi=0,kick=0,shift=0,energy=1;
function size(){
 if(!screen.clientWidth)return;
 const d=Math.min(Math.max(1,devicePixelRatio),2.5,3840/screen.clientWidth,Math.sqrt(8450000/(screen.clientWidth*screen.clientHeight)));
 w=screen.clientWidth;h=screen.clientHeight;
 screen.width=w*d;screen.height=h*d;c?.setTransform(d,0,0,d,0,0);draw()
}
// Vector fallback for devices without WebGL 2.
function draw(){
 if(!active||!w||!visible)return;
 const t=clock;
 if(gpu)return gpu(scene,t,x,y,bass,mid,hi,kick,shift);
 c.save();c.fillStyle='#070612';c.fillRect(0,0,w,h);
 c.translate(w*.5,h*.5);c.scale(h*.5,h*.5);
 c.rotate(x*.38);c.globalCompositeOperation='lighter';
 const count=[175,54,164][scene];
 for(let j=0;j<count;j++){
  const a=j/count,u=a*tau+t*.56;
  c.beginPath();
  if(scene===1){
   const z=1+((j-t*3)%count+count)%count,r=9*(1+bass*.14)/z;
   for(let i=0;i<=8;i++){
    const l=i*tau/8+(z+t*3)*.094;
    c.lineTo(r*cos(l)+.15*sin(z*.3+t),r*sin(l)+.24*y)
   }
  }else if(!scene){
   for(let i=0;i<=384;i++){
    const l=i*tau/384;
    const r=.4+.53*a+.16*sin(5*l+u)+.17*cos(3*l-t*.3)+.052*sin(11*l+a*12+t)+.11*kick;
    c.lineTo(r*cos(l)*1.28,r*sin(l)+.23*y)
   }
   c.closePath()
  }else for(let i=0;i<=300;i++){
   const k=(i/150-1)*w/h;
   c.lineTo(k,.25*y+(.29+.19*bass)*sin(k*3+u)+.19*sin(k*5-2*u)+.09*sin(k*11+u*2+mid))
  }
  const hue=scene===1?202+154*sin(j*.8):170+159*a;
  c.strokeStyle='hsla('+(hue+shift)+',96%,'+(48+hi*18)+'%,'+(scene===1?.71:.25+.13*sin(8*u))+')';
  c.lineWidth=(scene===1?3:1.55)/h;c.stroke();
  if(j%4===0){c.globalAlpha=.115;c.lineWidth=.024;c.stroke();c.globalAlpha=1}
 }
 c.restore()
}
function labels(){
 const s=window.loopSignal();
 by('liveMusic').textContent=s.playing?'■ Stop loop':'▶ Play loop';
 by('liveState').textContent=s.name+' / '+s.tempo+' BPM';
 by('freezeArt').textContent=paused?'Animate':'Freeze';
 by('freezeArt').ariaPressed=String(paused)
}
function request(){if(active&&visible&&!paused&&!raf)raf=requestAnimationFrame(frame)}
function frame(now){
 raf=0;if(!active||!visible||paused)return;
 if(now-last<30){request();return}
 const s=window.loopSignal(),dt=Math.min(.07,(now-last)/1000);last=now;
 const ease=(v,u)=>v+(u-v)*(u>v?.5:.2);
 bass=ease(bass,s.bass*energy);mid=ease(mid,s.mid*energy);hi=ease(hi,s.high*energy);kick=ease(kick,s.kick*energy);
 x=ease(x,tx);y=ease(y,ty);shift=135*s.blend+hi*42+x*100;
 clock+=dt*(s.playing?s.tempo/145*(.64+.65*bass+kick):.38)*energy;
 draw();request()
}
function select(i){
 scene=i;
 [...by('scenes').children].forEach((el,k)=>el.ariaPressed=String(k===i));
 draw()
}
[...by('scenes').children].forEach((el,i)=>el.onclick=()=>select(i));
by('liveMusic').onclick=()=>by('play').click();
by('freezeArt').onclick=()=>{paused=!paused;labels();request()};
by('intensity').oninput=e=>{energy=+e.target.value/100;draw()};
function full(on){
 stage.classList.toggle('cinema',on);document.documentElement.classList.toggle('cinemaOpen',on);
 by('cinema').textContent=on?'Exit':'Fullscreen';size()
}
by('cinema').onclick=async()=>{
 if(stage.classList.contains('cinema')){
  if(document.fullscreenElement===stage)await document.exitFullscreen().catch(()=>{});
  full(false)
 }else{
  full(true);
  if(document.fullscreenEnabled&&stage.requestFullscreen)stage.requestFullscreen().catch(()=>{})
 }
};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&stage.classList.contains('cinema'))full(false)});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('cinema'))by('cinema').click()});
screen.onpointermove=e=>{
 const r=screen.getBoundingClientRect();tx=(e.clientX-r.left)/r.width*2-1;ty=(e.clientY-r.top)/r.height*2-1;
 if(paused){x=tx;y=ty;draw()}
};
screen.onpointerdown=e=>{screen.setPointerCapture(e.pointerId);screen.onpointermove(e)};
screen.onlostpointercapture=screen.onpointerleave=()=>{tx=ty=0};
new ResizeObserver(size).observe(screen);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)draw();request()}).observe(stage);
new MutationObserver(labels).observe(by('play'),{childList:true});
by('preset').addEventListener('change',labels);by('tempo').addEventListener('input',labels);
document.addEventListener('lfvisual',()=>{
 by('liveTab').click();stage.scrollIntoView({block:'center',behavior:reduce.matches?'instant':'smooth'})
});
by('backDeck').onclick=async()=>{
 if(stage.classList.contains('cinema')){
  if(document.fullscreenElement===stage)await document.exitFullscreen().catch(()=>{});
  full(false)
 }
 by('beat').scrollIntoView({block:'start'});by('play').focus({preventScroll:true})
};
window.liveArt=on=>{
 active=on;screen.hidden=by('artControls').hidden=!on;by('lab').hidden=on;
 by('motion').querySelector('.controls').hidden=on;
 if(on){labels();select(scene);size();request()}
};
window.liveArt(true)
})();

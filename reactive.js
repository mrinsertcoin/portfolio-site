(()=>{
'use strict';
const by=id=>document.getElementById(id),screen=by('signalArt'),stage=by('stage'),deck=by('beat'),bed=by('metal'),wash=by('wash');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduce.matches,active=false,visible=false,deckVisible=false,raf=0,scene=0,clock=1.5,last=0;
let x=0,y=0,tx=0,ty=0,bass=0,mid=0,hi=0,kick=0,energy=1,fieldOn=!reduce.matches;
try{fieldOn=!reduce.matches&&localStorage.getItem('lf-surface')!=='off'}catch{}
const targets=[bed,screen].map((canvas,id)=>{
 const ctx=canvas.getContext('2d',{alpha:false});
 let worker,busy=false,pending,quality=id?168000:82000;
 function render(state,still){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(busy){pending=[state,still];return}
  if(!worker){
   worker=new Worker('material.js?v=18');
   worker.onmessage=({data})=>{
    busy=false;
    const {W,H,pixels,ms}=data;
    if(data.scene===(id?scene:-1)){
     if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
     ctx.putImageData(new ImageData(pixels,W,H),0,0);
     if(!data.still)quality=Math.min(id?320000:135000,Math.max(id?100000:52000,quality*(ms>39?.88:ms<20?1.06:1)))
    }
    if(pending){const p=pending;pending=null;render(...p)}
   }
  }
  const scale=Math.min(1.7,Math.sqrt((still?(id?1250000:250000):quality)/(w*h)));
  const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
  busy=true;worker.postMessage({...state,id,W,H,still,scene:id?scene:-1})
 }
 return render
});
let current={},moving=false,previous=0;
function state(s){
 return {t:clock,k:kick,b:bass,m:mid,h:hi,sn:s.hit*energy,hat:s.hat*energy,dub:s.sample,dx:x,dy:y,morph:s.blend,wave:s.wave,accent:s.count}
}
function draw(){
 const s=window.loopSignal();current=state(s);
 if(active&&visible)targets[1](current,paused||!s.active)
}
function size(){draw();if(fieldOn&&deckVisible)targets[0](state(window.loopSignal()),true)}
function request(){if(!raf&&(visible&&active&&!paused||deckVisible&&fieldOn))raf=requestAnimationFrame(frame)}
function frame(now){
 raf=0;
 const lab=active&&visible&&!paused,studio=fieldOn&&deckVisible;
 if(!lab&&!studio)return;
 if(now-last<30){request();return}
 const s=window.loopSignal(),dt=Math.min(.08,(now-last)/1000);last=now;
 const ease=(v,u)=>v+(u-v)*(u>v?.68:.33);
 bass=ease(bass,s.bass*energy);mid=ease(mid,s.mid*energy);hi=ease(hi,s.high*energy);kick=ease(kick,s.kick*energy);
 const drag=Math.abs(tx-x)+Math.abs(ty-y)>.004;
 x=ease(x,tx);y=ease(y,ty);
 if(s.active)clock+=dt*(.24+s.tempo/145*(.42+.54*bass+.95*kick+.4*s.hit))*energy;
 current=state(s);
 if(s.active||moving||drag){
  if(lab)targets[1](current,!s.active&&!drag);
  if(studio&&(!lab||now-previous>95||!s.active)){
   targets[0](current,!s.active);previous=now
  }
  if(studio)bed.style.opacity=String(s.active?Math.min(.94,.38+bass*.42+kick*.15):.19)
 }
 moving=s.active;
 if(s.playing||s.active||drag||now<tail)request()
}
let tail=0;
function awaken(){tail=performance.now()+480;request()}
function updateBed(){
 deck.classList.toggle('illuminated',fieldOn);
 by('surfaceToggle').ariaPressed=String(fieldOn);
 wash.getAnimations().forEach(a=>a.cancel());
 if(fieldOn){bed.style.opacity=".19";size();awaken()}
}
by('surfaceToggle').onclick=()=>{
 fieldOn=!fieldOn;
 try{localStorage.setItem('lf-surface',fieldOn?'on':'off')}catch{}
 updateBed()
};
window.addEventListener('lfhit',({detail:{r,strength}})=>{
 awaken();
 if(!fieldOn||!deckVisible)return;
 const layer=r===0?wash:r===2||r===6?by('snapLight'):r===3||r===4?by('airLight'):null;
 if(!layer)return;
 const power=Math.min(1,strength);
 layer.getAnimations().forEach(a=>a.cancel());
 layer.animate(r===0?[
  {opacity:0,transform:'scale(.42)'},{opacity:.83*power,transform:'scale(.75)',offset:.15},
  {opacity:.45*power,transform:'scale(1.16)',offset:.53},{opacity:0,transform:'scale(1.67)'}
 ]:[{opacity:.55*power},{opacity:0}],{duration:r===0?60000/window.loopSignal().tempo:r===3?145:295,easing:'ease-out'})
});
new IntersectionObserver(([e])=>{deckVisible=e.isIntersecting;if(deckVisible&&fieldOn){bed.style.opacity=".19";size();awaken()}}).observe(deck);
new ResizeObserver(()=>{if(fieldOn&&deckVisible)targets[0](state(window.loopSignal()),true)}).observe(deck);
updateBed();
function labels(){
 const s=window.loopSignal();
 by('liveMusic').textContent=s.playing?'■ Stop loop':'▶ Play loop';
 by('liveState').textContent=s.name+' / '+s.tempo+' BPM';
 by('freezeArt').textContent=paused?'Animate':'Freeze';
 by('freezeArt').ariaPressed=String(paused)
}
function select(i){
 scene=i;
 [...by('scenes').children].forEach((el,k)=>el.ariaPressed=String(k===i));
 draw()
}
[...by('scenes').children].forEach((el,i)=>el.onclick=()=>select(i));
by('liveMusic').onclick=()=>by('play').click();
by('freezeArt').onclick=()=>{paused=!paused;labels();draw();request()};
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
 if(paused){x=tx;y=ty;draw()}else awaken()
};
screen.onpointerdown=e=>{screen.setPointerCapture(e.pointerId);screen.onpointermove(e)};
screen.onlostpointercapture=screen.onpointerleave=()=>{tx=ty=0;awaken()};
new ResizeObserver(size).observe(screen);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible){draw();awaken()}}).observe(stage);
new MutationObserver(()=>{labels();awaken()}).observe(by('play'),{childList:true});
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

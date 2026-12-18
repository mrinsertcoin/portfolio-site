(()=>{
'use strict';
const by=id=>document.getElementById(id),screen=by('signalArt'),stage=by('stage'),c=screen.getContext('2d'),tau=2*Math.PI;
const {sin,cos,pow,abs}=Math;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduce.matches,active=false,visible=false,raf=0,scene=0,clock=1.5,last=0,w,h;
let x=0,y=0,tx=0,ty=0,bass=0,mid=0,hi=0,kick=0,shift=0,energy=1;
function size(){
 if(!screen.clientWidth)return;
 const d=Math.min(devicePixelRatio,1.7,1600/screen.clientWidth);
 w=screen.clientWidth;h=screen.clientHeight;
 screen.width=w*d;screen.height=h*d;c.setTransform(d,0,0,d,0,0);draw()
}
const colors=(hue,l,a)=>'hsla('+hue+',100%,'+l+'%,'+a+')';
function stroke(hue,l,a,width){
 c.strokeStyle=colors(hue+shift,l,a);c.lineWidth=width;c.stroke()
}
function glow(x,y,r,hue,a){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colors(hue+shift,52,a));g.addColorStop(.4,colors(hue+shift,35,a*.48));g.addColorStop(1,'transparent');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
// Closed filaments orbit a trefoil in perspective, each with a different phase.
function nervous(t){
 const rot=t*.51+x*1.6,tilt=.64*sin(t*.4)+y*1.2,cr=cos(rot),sr=sin(rot),ct=cos(tilt),st=sin(tilt);
 glow(0,0,1.42,265,.32);
 const n=w<600?46:68,steps=180;
 for(let j=0;j<n;j++){
  const f=j/n,phase=f*tau,hot=pow(.5+.5*cos(phase*3+t*2),6);
  c.beginPath();
  for(let i=0;i<=steps;i++){
   const a=tau*i/steps,b=3*a+t*.43,p=2*a,twist=7*a+phase+t;
   const width=.14+.065*sin(5*a+2*t)+.06*mid+.04*hi*sin(17*a+phase);
   const r=.68+.29*cos(b)+width*cos(twist)+.16*kick;
   const u=r*cos(p),v=r*sin(p),z=.36*sin(b)+width*sin(twist);
   const X=u*cr-z*sr,Z=u*sr+z*cr,Y=v*ct-Z*st;
   const depth=3.1/(3.6+Z*ct+v*st);
   c.lineTo(X*depth,Y*depth)
  }
  stroke(172+172*f+26*sin(t*.34),54+26*hot,.23+.48*hot,hot>.85?.004:.0018)
 }
}
// Polar tunnel. Every ring has its own depth, aperture, twist and spectral teeth.
function vortex(t){
 const count=w<600?39:60;
 const bx=.31*sin(t*.65)+x*.45,by=.26*cos(t*.45)+y*.42;
 glow(bx,by,.58,355,.5);
 for(let j=count-1;j>=0;j--){
  const z=(j+1-(t*5%1))/count,r=.112/(z+.017)*(1+.17*kick);
  if(r>3.7)continue;
  const cx=bx+.33*sin(z*7-t*.65)-.25*r*bx,cy=by+.27*cos(z*5+t*.45)-.32*r*by;
  const twist=z*5+t*.47,hue=14+52*z+185*pow(.5+.5*cos(z*15-t),5);
  c.beginPath();
  for(let k=0;k<=144;k++){
   const a=tau*k/144,tangent=a+twist;
   const q=r*(1+(.09+mid*.12)*cos(6*a+z*5)+.043*cos(12*a+t+z*13)+(k%3===0?.025+.065*hi:0));
   c.lineTo(cx+q*cos(tangent),cy+q*sin(tangent))
  }
  const bright=.5+.5*cos(z*39+t*.7);
  stroke(hue,47+bright*24,(.24+.66*bright)*(1-z*z),.0025+.006*r);
  for(let k=0;k<12;k++){
   const a=tau*k/12+twist,q=r*(1.12+.05*sin(k*7+t));
   c.fillStyle=colors(hue+shift,72,.72*(1-z));c.fillRect(cx+cos(a)*q,cy+sin(a)*q,.013*r+.003,.013*r+.003)
  }
 }
}
function iris(t){
 const open=.235+.066*sin(t*1.4)+kick*.14;
 glow(0,0,1.27,174,.37);
 const n=w<600?240:380;
 for(let j=0;j<n;j++){
  const f=j/n,a=f*tau,seed=sin(j*713.24),b=sin(9*a+t*.67),edge=.78+.15*b+.14*seed+.24*bass;
  c.beginPath();
  for(let k=0;k<=34;k++){
   const q=k/34,r=open+(edge-open)*q;
   const bend=a+.31*sin(5*q+t*.6+a*4)*q+.2*sin(9*a-t)*q+.038*sin(16*q+seed+t*2)*(1+hi);
   c.lineTo(cos(bend)*r*(1.18+mid*.19),sin(bend)*r)
  }
  stroke(168+seed*28+105*pow(.5+.5*b,4),55+seed*23,.35+seed*.19,.003+.002*seed)
 }
 for(let j=0;j<20;j++){
  c.beginPath();
  for(let i=0;i<=240;i++){
   const a=tau*i/240,r=open+.006*j+.014*sin(19*a-t+j*.27)+.013*sin(9*a+2*t);
   c.lineTo(cos(a)*r*(1.18+mid*.19),sin(a)*r)
  }
  stroke(25+2*j,66,.42,.003)
 }
 c.globalCompositeOperation='source-over';c.fillStyle='#020309';c.beginPath();c.ellipse(0,0,open*1.08,open*.92,0,0,tau);c.fill();
 c.globalCompositeOperation='lighter';glow(-open*.48,-open*.45,.09,186,.72)
}
function draw(){
 if(!active||!w)return;
 const t=clock;
 c.save();c.fillStyle='#05050c';c.fillRect(0,0,w,h);
 c.translate(w*.5,h*.5);const scale=Math.min(w*.4,h*.44);
 c.scale(scale,scale);c.globalCompositeOperation='lighter';
 const span=w/scale,H=h/scale;
 for(let j=0;j<460;j++){
  const a=j*2.39996,r=(j*.41421356+t*.016)%1;
  c.fillStyle=colors(193+shift+j%95,70,.15+.42*r);const d=.002+.007*r*(1+hi);
  c.fillRect(cos(a)*r*span*.66,sin(a)*r*H*.72,d,d)
 }
 c.translate(.16*x,.14*y);c.rotate(.06*sin(t)+x*.19);
 if(scene===0)nervous(t);else if(scene===1)vortex(t);else iris(t);
 // Faint pressure fronts track the actual kick envelope.
 if(kick>.035){
  c.beginPath();c.arc(0,0,.68+(1.6-kick)*.74,0,tau);
  stroke(190,72,.19*kick,.004)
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
new IntersectionObserver(([e])=>{visible=e.isIntersecting;request()}).observe(stage);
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

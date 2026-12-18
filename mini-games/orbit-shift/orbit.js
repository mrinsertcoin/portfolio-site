(()=>{
const $=q=>document.querySelector(q),canvas=$('canvas'),c=canvas.getContext('2d');
const tau=Math.PI*2,gold='#ffd06a',red='#ff453e',cream='#fff5d8',orange='#ff7237';
let mode='ready',score=0,lives=3,best=0,streak=0,angle,lane,radius,objects,particles,trail,last=0,damage=0,flash=0,muted=false,audio,visible=true;
try{best=Number(localStorage.getItem('lf-orbit-best'))||0}catch{}
const rings=[143,218],start=-Math.PI*.5;
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2);
 canvas.width=w*d;canvas.height=h*d;
 const scale=Math.min(w/522,h/532)*d;
 c.setTransform(scale,0,0,scale,canvas.width/2,canvas.height*(w<641?.53:.51));
 if(window.frameElement)window.frameElement.style.height=(h+$('footer').offsetHeight)+'px';
 draw()
}
function sound(hz,end,len,volume=.075){
 if(!audio||muted)return;
 const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
 osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+len);
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.005);
 gain.gain.exponentialRampToValueAtTime(.00001,t+len);
 osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+len)
}
function hud(){
 $('#score').textContent='SCORE '+score;$('#best').textContent='BEST '+best;
 $('#lives').textContent='♥'.repeat(lives)+'♡'.repeat(3-lives);
 $('#lives').setAttribute('aria-label',lives+' lives remaining');
 $('#action').textContent={ready:'Start run',play:'Switch ring',pause:'Resume',over:'Play again'}[mode];
 $('#pause').disabled=mode!=='play'&&mode!=='pause';
 $('#pause').textContent=mode==='pause'?'Resume':'Pause'
}
function reset(){
 angle=start;lane=1;radius=rings[lane];lives=3;score=streak=damage=flash=0;trail=[];particles=[];
 objects=[{a:.86,safe:1},{a:2.19,safe:0},{a:3.64,safe:0},{a:5.09,safe:1}];
 hud()
}
function action(){
 if(!muted)try{audio??=new AudioContext();audio.resume()}catch{}
 if(mode==='play'){lane=1-lane;sound(lane?220:350,lane?440:160,.08);return}
 if(mode!=='pause'){reset();window.ranking?.start()}
 mode='play';last=performance.now();hud();sound(235,470,.17)
}
function pause(){
 if(mode==='play'){mode='pause';hud();draw()}
}
function toggle(){if(mode==='pause')action();else pause()}
$('#pause').onclick=toggle;$('#action').onclick=action;
$('#sound').onclick=()=>{muted=!muted;$('#sound').textContent=muted?'Unmute':'Mute'};
canvas.onpointerdown=e=>{if(e.isPrimary&&e.button===0){e.preventDefault();window.focus();action()}};
canvas.oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{
 if(e.target.id==='ranking'&&e.key===' ')return;
 if(e.key===' '||e.key==='ArrowUp'||e.key==='ArrowDown'){
  e.preventDefault();if(!e.repeat)action()
 }else if(e.key.toLowerCase()==='p'&&!e.repeat)toggle()
});
document.addEventListener('viewranking',pause);document.addEventListener('replaygame',action);
addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)pause();else draw()}).observe(canvas);
function pos(a,r){return [Math.cos(a)*r,Math.sin(a)*r]}
function burst(color){
 const [x,y]=pos(angle,radius);
 for(let i=0;i<18;i++){
  const [vx,vy]=pos(tau*Math.random(),35+Math.random()*134);
  particles.push({x,y,vx,vy,color,life:.4})
 }
}
function update(dt){
 const speed=Math.min(2.42,.96+(angle-start)*.023);
 angle+=speed*dt;
 radius+=Math.sign(rings[lane]-radius)*Math.min(Math.abs(radius-rings[lane]),dt*550);
 trail.push({a:angle,r:radius});while(trail.length&&trail[0].a<angle-.62)trail.shift();
 damage=Math.max(0,damage-dt);flash=Math.max(0,flash-dt);
 const first=objects[0];
 if(angle>=start+first.a){
  if(Math.abs(radius-rings[first.safe])<38){
   streak++;score+=10*Math.min(4,1+Math.floor(streak/5));flash=.25;
   sound([440,523,659,784][(streak-1)%4],880,.18);burst(gold);
   if(score>best){best=score;try{localStorage.setItem('lf-orbit-best',String(best))}catch{}}
  }else{
   damage=.36;lives--;streak=0;burst(red);sound(168,37,.32,.13);
   if(!lives){mode='over';window.ranking?.finish(score)}
  }
  objects.shift();const tail=objects.at(-1);
  objects.push({a:tail.a+1.24+Math.random()*.24,safe:Math.random()<.66?1-tail.safe:tail.safe});
  hud()
 }
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}
 particles=particles.filter(p=>p.life>0)
}
function circle(x,y,r,color,width=0){
 c.beginPath();c.arc(x,y,r,0,tau);
 if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function label(t,y,size,col=cream){
 c.fillStyle=col;c.font='bold '+size+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(t,0,y)
}
function token(a,r,good){
 const [x,y]=pos(a,r);c.save();c.translate(x,y);c.rotate(a);
 c.shadowBlur=14;c.fillStyle=c.shadowColor=good?gold:red;
 c.beginPath();
 if(good){c.moveTo(0,-15);c.lineTo(12,0);c.lineTo(0,15);c.lineTo(-12,0)}
 else{c.moveTo(-16,11);c.lineTo(0,-16);c.lineTo(16,11)}
 c.closePath();c.fill();c.shadowBlur=0;
 if(good){c.fillStyle='#fff9cd';c.fillRect(-3,-3,6,6)}
 else{c.fillStyle='#44141b';c.fillRect(-2,-6,4,8);c.fillRect(-2,4,4,3)}
 c.restore()
}
function draw(){
 c.clearRect(-1800,-700,3600,1400);
 for(let i=0;i<168;i++)circle((i*631)%1291-645,(i*i*107)%591-295,i%3*.54+.35,'#ffc38655');
 for(let i=0;i<12;i++)circle(0,0,75+i*27,'#c2725120',1);
 for(const r of rings){circle(0,0,r,'#ff763321',15);circle(0,0,r,'#fa875d',2)}
 for(const obj of objects){
  const a=start+obj.a;
  c.globalAlpha=Math.min(1,Math.max(.25,(6-a+angle)*1.5));
  token(a,rings[obj.safe],true);token(a,rings[1-obj.safe],false)
 }
 c.globalAlpha=1;
 for(let i=0;i<trail.length;i++){
  const p=trail[i],f=i/trail.length;c.globalAlpha=f*.8;
  circle(...pos(p.a,p.r),2+7*f,cream)
 }
 for(const p of particles){c.globalAlpha=p.life/.4;circle(p.x,p.y,3,p.color)}
 c.globalAlpha=1;
 const [x,y]=pos(angle,radius);
 c.shadowBlur=21;c.shadowColor=cream;circle(x,y,13,cream);c.shadowBlur=0;
 c.save();c.translate(x,y);c.rotate(angle);c.fillStyle='#512619';c.beginPath();c.moveTo(-6,-4);c.lineTo(0,6);c.lineTo(6,-4);c.fill();c.restore();
 circle(0,0,107,'#130f14');circle(0,0,107,damage?red:flash?gold:'#b25a35',2);
 if(mode==='play'){
  label(String(score),-15,52,damage?red:cream);
  label('×'+Math.min(4,1+Math.floor(streak/5))+'  COMBO',33,17,gold)
 }else if(mode==='ready'){
  label('ORBIT',-35,36);label('SHIFT',2,36,orange);label('Tap to start',48,18)
 }else{
  label(mode==='over'?'RUN OVER':'PAUSED',-26,27);
  label(score+' points',9,21,gold);label(mode==='over'?'Tap to retry':'Tap to resume',44,16)
 }
}
function loop(t){
 if(mode==='play'&&visible){update(Math.max(0,Math.min(.045,(t-last)/1000)));draw()}
 last=t;requestAnimationFrame(loop)
}
reset();new ResizeObserver(resize).observe(canvas);resize();requestAnimationFrame(loop)
})();

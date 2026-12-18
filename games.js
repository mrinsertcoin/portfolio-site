(()=>{
const arcade=document.querySelector('.arcade'),panel=document.querySelector('#cabinet'),host=document.querySelector('#game-frame');
const games=[...arcade.querySelectorAll('a')];
function poster(el,orbit){
 const c=el.querySelector('canvas').getContext('2d'),tau=2*Math.PI;
 const bg=c.createRadialGradient(560,270,5,560,270,630);
 bg.addColorStop(0,orbit?'#532315':'#09384a');bg.addColorStop(1,orbit?'#110d14':'#06081b');
 c.fillStyle=bg;c.fillRect(0,0,1120,540);
 function ring(x,y,r,color,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
 }
 function polygon(x,y,size,n,color,rotation){
  c.save();c.translate(x,y);c.rotate(rotation);c.fillStyle=c.shadowColor=color;c.shadowBlur=22;
  c.beginPath();for(let i=0;i<n;i++)c.lineTo(size*Math.cos(i*tau/n),size*Math.sin(i*tau/n));c.closePath();c.fill();c.restore()
 }
 for(let i=0;i<320;i++){c.fillStyle='#fffb';c.globalAlpha=.15+i%5*.09;c.fillRect((i*877)%1120,(i*i*113)%540,2+i%3,2+i%3)}
 c.globalAlpha=1;
 if(orbit){
 c.translate(560,270);c.rotate(-.27);c.scale(1,.62);
 for(let r=40;r<680;r+=26)ring(0,0,r,'#ffb88922');
 for(const r of [233,392]){
 ring(0,0,r,'#ff5b2640',21);ring(0,0,r,'#ff864b',4);
 for(let i=0;i<7;i++){
 const a=i*tau/7+(r===233?.4:.1);polygon(r*Math.cos(a),r*Math.sin(a),i%3===0?32:22,i%3===0?3:4,i%3===0?'#ff3e37':'#ffce65',a)
 }}
 for(let j=80;j>=0;j--){c.globalAlpha=1-j/80;const a=1.86-j*.012;polygon(392*Math.cos(a),392*Math.sin(a),j?8:28,24,'#fff6dc',0)}
 c.globalAlpha=1;ring(0,0,125,'#ff6729',5);
 for(let j=0;j<20;j++)ring(0,0,116-j*5,'#ff672990',3)
 }else{
 for(let i=0;i<1120;i+=38)for(let j=0;j<540;j+=38){c.fillStyle='#8cd8e639';c.fillRect(i,j,3,3)}
 const nodes=[[80,345],[291,181],[546,348],[803,132],[1070,267]];
 c.shadowBlur=20;c.strokeStyle=c.shadowColor='#5ff5ff';c.lineWidth=6;c.beginPath();
 nodes.forEach(([x,y])=>c.lineTo(x,y));c.stroke();
 nodes.forEach(([x,y],i)=>{ring(x,y,48,'#5ff5ff',5);ring(x,y,70,'#5ff5ff66');polygon(x,y,i===2?34:10,4,'#ceffff',0)});
 for(const [x,y] of [[435,81],[792,421],[1002,64],[185,470]]){
 c.shadowColor='#ff3052';ring(x,y,79,'#ff305233');ring(x,y,41,'#ff395a88',4);polygon(x,y,20,6,'#ff395a',0)}
 }
}
function openGame(i){
 const game=games[i],frame=document.createElement('iframe');
 const title=i?'Orbit Shift':'Trace Bloom';
 panel.querySelector('h3').textContent=title;
 panel.querySelector('p').textContent=i?'Tap, click or press Space to switch rings. Gold diamonds score points. Three hits end your run.':'Move with WASD, arrows or the thumbstick. Hold Trace or Space near cyan nodes. Green packets refill energy.';
 frame.title=title+' game';frame.src='mini-games/'+game.id+'/play.html?v=16';
 frame.onload=()=>{if(frame.isConnected&&document.activeElement===document.body)frame.focus({preventScroll:true})};
 arcade.hidden=true;panel.hidden=false;host.replaceChildren(frame);
 panel.scrollIntoView({block:'start'});
 panel.querySelector('button').onclick=()=>{
  host.replaceChildren();panel.hidden=true;arcade.hidden=false;
  game.focus({preventScroll:true});document.querySelector('#games').scrollIntoView();
  if(location.hash==='#'+game.id)history.replaceState(null,'','#games')
 }
}
games.forEach((g,i)=>{poster(g,i);g.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();openGame(i)}});
function deepLink(){
 const i=games.findIndex(g=>location.hash==='#'+g.id);
 if(i>=0)openGame(i)
}
deepLink();addEventListener('hashchange',deepLink)
})();

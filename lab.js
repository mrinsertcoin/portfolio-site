(()=>{
const $=q=>document.querySelector(q),canvas=$('#lab'),ctx=canvas.getContext('2d'),tabs=[...document.querySelectorAll('#motion .tabs button:not(#liveTab)')],slider=$('#scrub'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
let mode=-1,p=.5,w,h,visible=false,raf,manual=false,held=null,balls=[],last=0,playing=0,melting=0,swapped=false;
const red='#ff5429',white='#f6f3eb',ink='#171817',clamp=x=>Math.min(1,Math.max(0,x));
function box(x,y,a,b,color,r=0){
 ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,a,b,r);ctx.fill()
}
function text(s,x,y,size,color,align='center',family='Arial'){
 ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.font='bold '+size+'px '+family;ctx.fillText(s,x,y)
}
function line(x,y,endX,endY,c){
 ctx.strokeStyle=c;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);ctx.stroke()
}
function exploded(){
 box(0,0,w,h,'#171817');
 for(let i=12;i<w;i+=22)for(let j=12;j<h;j+=22)box(i,j,1.3,1.3,'#454640');
 const gap=12+94*Math.sin(Math.PI*p)**2,scale=Math.min(w/1030,h/545);
 ctx.save();ctx.translate(w/2,h/2);ctx.scale(scale,scale);
 for(let layer=0;layer<4;layer++){
 const y=(1.5-layer)*gap;
 ctx.save();ctx.translate(0,y);ctx.transform(.9,.19,-.68,.37,0,0);
 const color=['#60605e','#a6bda8','#fa592e','#edeade'][layer];
 for(let j=14;j>=0;j-=2)box(-238+j*1.6,-135+j*2.15,476,270,j?['#30312f','#54705c','#a32f14','#aaa9a1'][layer]:color,16);
 if(layer===1){
 for(let j=-200;j<200;j+=24){line(j,-100,j,104,'#65836c');line(j,-80,j+33,-40,'#6d8971')}
 for(let j=-200;j<220;j+=75)box(j,-22,55,50,'#26322c',5)
 }
 if(layer===0)box(-218,-116,436,232,'#373836',12);
 if(layer>=2){
 for(let j=0;j<4;j++)for(let i=0;i<16;i++){
 let x=i*27-214,t=j*34-29;
 box(x,t,23,27,layer===2?'#eeccae':(i%4===0&&j===0||j>0&&(i*7+j)%5===0?red:'#292929'),4)
 }
 }
 if(layer===3){
 text('LF / 16',-212,-84,30,ink,'left');box(-94,-108,114,48,ink,6);text('142.0',-37,-83,27,red,'center','monospace');
 for(let i=0;i<5;i++){
 let x=61+i*35;box(x-14,-100,28,34,'#666',14);box(x-14,-108,28,29,ink,14);line(x,-94,x-7,-103,white)
 }}
 ctx.restore();
 const sign=layer%2?1:-1,anchor=sign*199,base=y+sign*40;
 ctx.globalAlpha=clamp((gap-18)/64);
 line(anchor,base,sign*306,base-22,'#bbb');box(anchor-4,base-4,8,8,red,4);
 text(['04  Chassis','03  Circuit','02  Switches','01  Controls'][layer],sign*316,base-22,w<800?23:19,white,sign>0?'left':'right','monospace');ctx.globalAlpha=1
 }
 ctx.restore()
}
function zoom(){
 const names=['CODE','PLAY','SOUND'],colors=[white,red,'#c8d6bf'];
 let z=p*3,index=Math.floor(z);
 ctx.save();ctx.translate(w/2,h/2);
 let scale=Math.pow(6,z-index);ctx.scale(scale,scale);
 for(let n=0;n<5;n++){
 let k=(index+n)%3;
 box(-w/2,-h/2,w,h,colors[k]);
 for(let j=1;j<=6;j++){
 const u=1-j*.118;
 ctx.strokeStyle='#0004';ctx.lineWidth=1.2;ctx.strokeRect(-w*u/2,-h*u/2,w*u,h*u)
 }
 const size=Math.min(w*.2,h*.33);
 text(names[k],0,-h*.255,size,ink);
 text(['01   /   PYTHON','02   /   GODOT','03   /   TECHNO'][k],0,h*.25,Math.min(w*.04,h*.074),ink,'center','monospace');
 ctx.scale(1/6,1/6)
 }
 ctx.restore()
}
function drop(){
 held=null;
 const size=Math.min(w/8.35,h*.46);
 balls=Array.from('LINUS.FLOYD',(char,i)=>({char,x:w/2+(i-5)*size*.705,y:size*.55+Math.sin(i*2)*size*.12,r:size*.34,vx:0,vy:0,size}))
}
function gravity(dt){
 box(0,0,w,h,'#eae8df');
 const ground=h-16;
 for(let n=0;n<4;n++){
 const d=dt/4;
 for(const b of balls){
 if(b===held)continue;
 b.vy+=h*3.1*d;b.x+=b.vx*d;b.y+=b.vy*d;
 if(b.x<b.r||b.x>w-b.r){b.x=Math.max(b.r,Math.min(w-b.r,b.x));b.vx*=-.75}
 if(b.y<0){b.y=0;b.vy=Math.abs(b.vy)*.6}
 if(b.y>ground-b.size*.36){b.y=ground-b.size*.36;b.vy*=-.65;b.vx*=.976;if(Math.abs(b.vy)<9)b.vy=0}
 }
 for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
 const a=balls[i],b=balls[j],x=b.x-a.x,y=b.y-a.y,len=Math.hypot(x,y)||.001,delta=a.r+b.r-len;
 if(delta<=0)continue;
 const dx=x/len,dy=y/len,u=Math.min(0,(b.vx-a.vx)*dx+(b.vy-a.vy)*dy)*.82;
 if(a!==held){a.x-=dx*delta*.5;a.y-=dy*delta*.5;a.vx+=dx*u;a.vy+=dy*u}
 if(b!==held){b.x+=dx*delta*.5;b.y+=dy*delta*.5;b.vx-=dx*u;b.vy-=dy*u}
 }}
 for(const b of balls)text(b.char,b.x,b.y+b.size*.048,b.size,b.char==='.'?red:ink);
 line(12,ground,w-12,ground,ink)
}
function request(){if(mode>=0&&!raf&&visible)raf=requestAnimationFrame(render)}
function render(t){
 raf=0;if(!visible||mode<0)return;
 let dt=Math.min(.032,(t-last)/1000);last=t;
 if(playing){
 p=clamp((t-playing)/(mode===1?6500:3200));slider.value=p*1000;
 if(p>=1){playing=0;manual=false}
 }
 if(mode===0)exploded();else if(mode===1)zoom();else gravity(dt);
 if(playing||mode===2&&(held||balls.some(b=>Math.abs(b.vy)+Math.abs(b.vx)>1||b.y<h-17-b.size*.36)))request()
}
function resize(){
 const d=Math.min(devicePixelRatio,2);
 w=canvas.clientWidth;h=canvas.clientHeight;
 canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
 drop();request()
}
new ResizeObserver(resize).observe(canvas);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;request()}).observe(canvas);
function scroll(){
 if(mode<0||reduce.matches||manual||mode===2)return;
 const r=canvas.getBoundingClientRect();
 p=clamp(.5+(innerHeight*.5-r.top-r.height*.5)/(innerHeight*.85+r.height*.33));slider.value=p*1000;request()
}
addEventListener('scroll',scroll,{passive:true});resize();scroll();
function choose(i){
 mode=i;playing=0;manual=false;
 $('#liveTab').ariaPressed='false';window.liveArt(false);resize();
 tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
 slider.hidden=mode===2;
 $('#hint').textContent=['Scroll or scrub to take the sequencer apart','Scroll or scrub through code, play and sound','Drag and flick the letters · Replay to reset'][i];
 canvas.style.cursor=i===2?'grab':'ew-resize';canvas.style.touchAction=i===2?'none':'pan-y';
 if(mode===2)drop();else{p=mode===0?.5:0;scroll();slider.value=p*1000}
 request()
}
$('#liveTab').onclick=()=>{
 cancelAnimationFrame(melting);canvas.style.filter='';mode=-1;playing=0;
 tabs.forEach(b=>b.ariaPressed='false');$('#liveTab').ariaPressed='true';window.liveArt(true)
};
tabs.forEach((b,i)=>b.onclick=()=>{
 if(mode<0){choose(i);return}
 if(reduce.matches){choose(i);return}
 cancelAnimationFrame(melting);swapped=false;
 const stage=canvas,filter=$('feDisplacementMap'),start=performance.now();
 stage.style.filter='url(#melt)';
 function ripple(t){
 const k=clamp((t-start)/750);
 filter.setAttribute('scale',Math.sin(k*Math.PI)**2*215);
 if(k>=.5&&!swapped){swapped=true;choose(i)}
 if(k<1)melting=requestAnimationFrame(ripple);else stage.style.filter=''
 }
 melting=requestAnimationFrame(ripple)
});
slider.oninput=()=>{playing=0;manual=true;p=slider.value/1000;request()};
$('#replay').onclick=()=>{manual=true;if(mode===2)drop();else playing=performance.now();request()};
function move(e){
 if(!canvas.hasPointerCapture(e.pointerId))return;
 const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 if(mode!==2){slider.value=clamp(x/w)*1000;slider.oninput();return}
 if(!held)return;
 const dt=Math.max(.016,(e.timeStamp-held.time)/1000),cap=v=>Math.max(-1200,Math.min(1200,v));
 held.vx=cap((x-held.x)/dt);held.vy=cap((y-held.y)/dt);held.x=x;held.y=y;held.time=e.timeStamp;request()
}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);
 if(mode!==2)return move(e);
 const r=canvas.getBoundingClientRect();
 held=balls.find(b=>Math.hypot(b.x-e.clientX+r.left,b.y-e.clientY+r.top)<b.size*.55);
 if(held){held.time=e.timeStamp;held.vx=held.vy=0;request()}
};
canvas.onpointermove=move;
canvas.onlostpointercapture=e=>{if(held&&e.timeStamp-held.time>100)held.vx=held.vy=0;held=null;request()};
})();

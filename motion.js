(()=>{
const $=q=>document.querySelector(q),reduce=matchMedia('(prefers-reduced-motion: reduce)'),clamp=x=>Math.min(1,Math.max(0,x));
function letters(el,word){
 el.replaceChildren(...Array.from(word,c=>{const e=document.createElement('em');e.textContent=c;return e}))
}
const role=$('#role'),word=$('#role strong'),roles=['Software developer','Game developer','Techno DJ'];let roleIndex=0;
function flip(){
 const title=roles[roleIndex=(roleIndex+1)%roles.length];
 role.setAttribute('aria-label',title+'. Flip role');
 if(reduce.matches){word.textContent=title;return}
 const old=word.textContent;
 letters(word,old.padEnd(Math.max(old.length,title.length)));
 Array.from(word.children).forEach((el,i)=>{
 const anim=el.animate([{transform:'rotateX(0)'},{transform:'rotateX(-90deg)',background:'#f04119'}],{duration:135,delay:i*24});
 anim.onfinish=()=>{
 el.textContent=title[i]||'';
 el.animate([{transform:'rotateX(90deg)',background:'#f04119'},{transform:'rotateX(0)'}],{duration:185})
 }
 })
}
role.onclick=flip;
setInterval(()=>{if(!document.hidden&&!reduce.matches&&scrollY<100&&!role.matches(':focus,:hover'))flip()},6500);
const title=$('h1'),dot=$('h1 span');
title.setAttribute('aria-label','Linus Floyd');
letters(title,'Linus Floyd');title.append(dot);
const chars=Array.from(title.querySelectorAll('em'));
title.onpointermove=e=>{
 if(reduce.matches)return;
 let rect=title.getBoundingClientRect();
 for(const c of chars){
 const x=rect.x+c.offsetLeft-title.offsetLeft+c.offsetWidth*.5-e.clientX,y=rect.y+rect.height*.5-e.clientY;
 const d=Math.hypot(x,y),k=Math.pow(1-clamp(d/(rect.height*1.1)),2)*rect.height*.32/(d||1);
 c.style.transform='translate('+x*k+'px,'+y*k+'px)'
 }};
title.onpointerleave=title.onpointerup=()=>chars.forEach(c=>c.style.transform='');
const wipe=$('#wipe'),hero=$('.hero');
let position=0;
function reveal(v){
 position=clamp(v);
 hero.style.setProperty('--split',100-position*100+'%');
 wipe.setAttribute('aria-valuenow',Math.round(position*100));
 $('.intro').inert=position>.55;$('figure').inert=position>.15;
}
function drag(e){
 if(!wipe.hasPointerCapture(e.pointerId))return;
 const r=hero.getBoundingClientRect();reveal(1-(e.clientX-r.left)/r.width)
}
let start;
wipe.onpointerdown=e=>{wipe.setPointerCapture(e.pointerId);start=e.clientX};
wipe.onpointermove=drag;
wipe.onpointerup=e=>{if(Math.abs(e.clientX-start)<4)reveal(position>.5?0:1);else drag(e)};
wipe.onkeydown=e=>{
 let v={ArrowLeft:position+.05,ArrowRight:position-.05,Home:0,End:1,Enter:position>.5?0:1}[e.key];
 if(v!==undefined){e.preventDefault();reveal(v)}
};
const disc=$('#vinyl'),g=disc.getContext('2d');
disc.width=disc.height=720;
let mx=0,my=0,scatter=0,burst=0,frame,points=[];
function draw(){
 frame=0;g.clearRect(0,0,720,720);
 const a=1-(1-scatter)*(1-burst);
 for(const [x,y,z,lum,speed] of points){
 const zoom=1+a*speed*3,px=360+(x+mx*z)*zoom,py=360+(y+my*z)*zoom;
 if(px<0||py<0||px>720||py>720)continue;
 g.fillStyle=g.strokeStyle=lum;
 if(a>.015){
 g.lineWidth=1.6;g.beginPath();g.moveTo(px,py);g.lineTo(px+x*a*speed,py+y*a*speed);g.stroke()
 }else{g.beginPath();g.arc(px,py,1.65+z*.014,0,6.29);g.fill()}
 }}
function update(){if(!frame)frame=requestAnimationFrame(draw)}
// A point cloud of a pressed record with a vermilion centre label.
for(let ring=1;ring<71;ring++){
 const radius=ring*4.55,count=Math.ceil(radius*1.35);
 if(ring===2||[23,38,53,66].includes(ring))continue;
 for(let j=0;j<count;j++){
  const angle=(j+ring*.37)/count*Math.PI*2;
  const x=radius*Math.cos(angle),y=radius*Math.sin(angle);
  const gleam=Math.pow(Math.abs(Math.cos(angle+.8)),7);
  const value=Math.round(50+gleam*154+19*Math.sin(ring*2.7));
  const color=ring<=18?(ring<3||ring===18?'#fff5d9':'#ff5124'):
    ring===70?'#f8eadd':'rgb('+value+' '+value+' '+(value+3)+')';
  points.push([x,y,ring<=18?24:gleam*16-7,color,.3+Math.random()*2])
 }
}
update();
disc.onpointermove=e=>{const r=disc.getBoundingClientRect();mx=((e.clientX-r.x)/r.width-.5)*1.6;my=((e.clientY-r.y)/r.height-.5)*1.6;update()};
disc.onpointerleave=()=>{mx=my=0;update()};
let id;
disc.onclick=()=>{
 if(reduce.matches){burst=burst?0:.32;update();return}
 cancelAnimationFrame(id);let t=performance.now();
 function loop(now){let p=clamp((now-t)/1300);burst=Math.sin(p*Math.PI)**2;update();if(p<1)id=requestAnimationFrame(loop)}
 id=requestAnimationFrame(loop)
};
disc.onkeydown=e=>{if(e.key==='Enter')disc.click()};
function scroll(){
 const r=disc.getBoundingClientRect();
 let newValue=reduce.matches?0:clamp((r.top+r.height*.5-innerHeight*.69)/(innerHeight*.34));
 if(newValue!==scatter){scatter=newValue;update()}
}
addEventListener('scroll',scroll,{passive:true});addEventListener('resize',scroll);scroll();
})();

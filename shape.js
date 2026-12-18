const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),tau=Math.PI*2;
let mode=0,rx=-.26,ry=-.38,mesh=[],drag,visible=true,last=0;
const pause=document.querySelector('#pause'), motion=matchMedia('(prefers-reduced-motion: reduce)');
let paused=motion.matches;
function state(){pause.textContent=paused?'▷':'Ⅱ';pause.setAttribute('aria-label',paused?'Resume rotation':'Pause rotation')}
state();pause.onclick=()=>{paused=!paused;state()};
const {sin,cos,hypot}=Math;
function point(t){
 if(mode===2)return [2.55*cos(t),2.55*sin(t),1.25*sin(4*t)];
 if(mode===3)return [(2.25+.8*cos(3*t))*cos(2*t),(2.25+.8*cos(3*t))*sin(2*t),1.38*sin(3*t)];
 return [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.24*sin(3*t)]
}
const norm=v=>v.map(x=>x/hypot(...v)),N=168,M=36;
const forms=['Low Frequency','Trefoil','Ripple','Orbit'];
let panels=[],phase=0;
// Extrude the two slanted glyphs. Only exposed surfaces need a grid.
function monogram(){
 const inside=(x,y)=>x>=0&&x<42&&y>=0&&y<32&&
  (x<9||(x<19&&y>=24)||(x>=21&&(x<30||y<8||(y>=13&&y<21&&x<40))));
 const vertices=new Map();
 function vertex(x,y,z){
  const key=(y*43+x)*11+z;
  if(!vertices.has(key))vertices.set(key,mesh.push([(x-21-(y-16)*.245)*.17,(y-16)*.17,(z-5)*.17])-1);
  return vertices.get(key)
 }
 for(let x=0;x<42;x++)for(let y=0;y<32;y++){
  if(!inside(x,y))continue;
  const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
  for(const z of [0,10]){
   const plane=corners.map(([a,b])=>vertex(a,b,z));
   panels.push(z?plane:plane.reverse());
  }
  for(const [side,[dx,dy]] of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
   if(inside(x+dx,y+dy))continue;
   const a=corners[side],b=corners[(side+1)%4];
   for(let z=0;z<10;z++)panels.push([vertex(...a,z),vertex(...b,z),vertex(...b,z+1),vertex(...a,z+1)])
  }
 }
}
function build(){
 mesh=[];panels=[];phase=0;
 canvas.setAttribute('aria-label',(mode?forms[mode]:'LF monogram, Low Frequency')+'. Drag or use arrow keys to rotate.');
 if(!mode)monogram();
 else
 for(let i=0;i<N;i++){
 let t=tau*i/N,p=point(t),[x,y,z]=norm(point(t+.0001).map((v,j)=>v-p[j])),[a,b]=norm([-y,x]),r=[.81,.68,.59][mode-1];
 for(let j=0;j<M;j++){
 let u=tau*j/M,c=r*cos(u),s=r*sin(u);
 mesh.push([p[0]+a*c-z*b*s,p[1]+b*c+z*a*s,p[2]+(x*b-y*a)*s])
 }}
 document.querySelector('#label').textContent='Fig. 0'+(mode+1)+' / '+forms[mode];
}
build();
function draw(){
 let w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2);
 if(!w)return;
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 ctx.setTransform(d,0,0,d,w*d/2,h*d/2);ctx.clearRect(-w/2,-h/2,w,h);
 let scale=Math.min(w/8,h/8.15),X=cos(rx),Y=cos(ry),U=sin(rx),V=sin(ry);
 if(!mode){
  // Rock the mark through a short arc so it stays legible at rest.
  const pitch=rx+.105*sin(phase*1.6),yaw=ry+.32*sin(phase);
  X=cos(pitch);U=sin(pitch);Y=cos(yaw);V=sin(yaw);
  ctx.rotate(-.095);
  scale=Math.min(w/9.45,h/7.9);
 }
 let pts=mesh.map(([x,y,z])=>{let k=z*X+y*U;return [(x*Y+k*V)*scale,(y*X-z*U)*scale,k*Y-x*V]});
 let faces=[];
 if(!mode){
  for(const panel of panels){
   const [a,b,c,e]=panel.map(i=>pts[i]);
   const area=(b[0]-a[0])*(e[1]-a[1])-(b[1]-a[1])*(e[0]-a[0]);
   if(area>0)faces.push([a,b,c,e,a[2]+c[2],area])
  }
 }else for(let i=0;i<pts.length;i++){
 let j=i%M===M-1?i-M+1:i+1,A=pts[i],B=pts[j],C=pts[(j+M)%pts.length],D=pts[(i+M)%pts.length];
 let normal=(B[0]-A[0])*(D[1]-A[1])-(B[1]-A[1])*(D[0]-A[0]);
 if(normal>0)faces.push([A,B,C,D,A[2]+C[2],normal]);
 }
 faces.sort((a,b)=>a[4]-b[4]);
 ctx.lineWidth=w<400?.74:1;ctx.lineJoin='round';
 for(let [a,b,c,e,z,n] of faces){
 ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.lineTo(e[0],e[1]);ctx.closePath();
 if(!mode){
  const light=Math.min(1,n/(scale*scale*.0289));
  ctx.fillStyle='hsl(13 100% '+(59+light*39)+'%)';
  ctx.fill();ctx.strokeStyle='hsl(11 94% '+(39+light*13)+'%)';ctx.stroke();continue
 }
 ctx.fillStyle='hsl(12 100% '+Math.min(96,76+z*2+10*n/(scale*scale*.019))+'%)';
 ctx.fill();ctx.strokeStyle='hsl(11 93% '+(46+z*1.6)+'%)';ctx.stroke();
 }}
function animate(time){
 if(visible&&!paused&&!drag&&time-last>40){if(!mode)phase+=Math.min(time-last,60)*.00081;else ry+=Math.min(time-last,60)*.00019;last=time;draw()}
 requestAnimationFrame(animate)
}
new IntersectionObserver(([entry])=>visible=entry.isIntersecting).observe(canvas);
new ResizeObserver(draw).observe(canvas);requestAnimationFrame(animate);
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e};
canvas.onpointermove=e=>{if(drag){ry+=(e.clientX-drag.clientX)*.013;rx-=(e.clientY-drag.clientY)*.013;drag=e;draw()}};
canvas.onlostpointercapture=()=>drag=null;
canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();ry+=({ArrowRight:.2,ArrowLeft:-.2}[e.key]||0);rx+=({ArrowUp:.2,ArrowDown:-.2}[e.key]||0);draw()}};
document.querySelectorAll('figure button:not(#pause)').forEach((el,i)=>el.onclick=()=>{mode=(mode+(i?1:-1)+forms.length)%forms.length;rx=mode?.28:-.26;ry=mode?-.27:-.38;build();draw()});

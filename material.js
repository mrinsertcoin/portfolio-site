// Software materials. All spatial calculations run away from the sequencer.
'use strict';
const {sin,cos,sqrt,abs,min,max,atan2,PI,floor}=Math;
const tau=2*PI;
const sq=x=>x*x,sat=x=>min(1,max(0,x)),glow=x=>1/(1+x*x);
const field=new Float32Array(512*512);
let seed=31077;
function rnd(){seed=seed*16807%2147483647;return seed/2147483647-.5}
// Seamless, band-limited turbulence texture.
for(let n=4;n<=256;n*=2){
 const v=Float32Array.from({length:n*n},rnd),mask=n-1;
 for(let y=0;y<512;y++){
  const t=y*n/512,a=(t|0)*n,b=((1+(t|0))&mask)*n;
  let fy=t%1;fy*=fy*(3-2*fy);
  for(let x=0;x<512;x++){
   const k=x*n/512,i=k|0,j=(i+1)&mask;
   let f=k-i;f*=f*(3-2*f);
   field[y*512+x]+=((v[a+i]*(1-f)+v[a+j]*f)*(1-fy)+(v[b+i]*(1-f)+v[b+j]*f)*fy)*Math.pow(4/n,.78)
  }
 }
}
function noise(x,y){return field[((y&511)<<9)+(x&511)]}
function silk(x,y){
 x+=8192;y+=8192;
 const a=x|0,b=y|0,f=x-a,g=y-b;
 return (noise(a,b)*(1-f)+noise(a+1,b)*f)*(1-g)+(noise(a,b+1)*(1-f)+noise(a+1,b+1)*f)*g
}
let pixels,W,H,t,k,b,m,h,sn,hat,dub,dx,dy,morph,wave,side,accent;
function paint(i,r,g,b){
 const grit=(((i*16807)^(i*15731>>>7))&255)*.022-2.8;
 pixels[i]=r+grit;pixels[i+1]=g+grit;pixels[i+2]=b+grit;pixels[i+3]=255
}
// A polished, twisting sheet with travelling folds. Sample an environment
// of light strips using the derivatives of the displaced surface.
let heights=new Float32Array(0);
function alloy(deck){
 const a=deck?.54:1,sc=2.28/min(W,H),ox=.22*dx,oy=.18*dy;
 const z=t*.55,ca=cos(z*.32),sa=sin(z*.32);
 const stride=W+1,N=stride*(H+1);
 if(heights.length<N)heights=new Float32Array(N);
 for(let j=0;j<=H;j++){
  const y=(j-H*.5)*sc-oy;
  for(let i=0;i<=W;i++){
   const x=(i-W*.5)*sc-ox;
   const u=x*ca-y*sa,v=x*sa+y*ca;
   const r=sqrt(u*u+v*v);
   const rip=glow((r-wave*2.35)*5)*(1-wave);
   const p=u+.34*sin(2.8*v+z)+.17*cos(3*u-v+z*1.6)+.09*sn;
   const q=v+.3*sin(3*p-z)+.17*cos(4*v+z)+.07*m;
   const f=sin(3*p+2*q+z)+.54*cos(4*q-2*p-z*.9);
   const valley=sin(6*q+3*p+2*f+z*.55);
   const ridges=.035*sin(16*f+4*q+z)+.009*sin(39*f+z+3*m);
   const shape=.18*f+.09*valley+.056*cos(4*p-5*q+1.6*z)+ridges*(.34+h);
   if(deck){
    heights[j*stride+i]=shape+.14*rip+.11*k*sin(6*r-z)+.03*b*valley
   }else{
    const R=r+.119*f+.073*valley-.086*k-.052*b;
    const thickness=.303+.047*sin(4*u+z)+.05*m;
    const d=thickness*thickness-sq(R-.605-.05*sin(3*v+z));
    heights[j*stride+i]=d>0?sqrt(d)+.58*shape+.08*rip+.26:-2
   }
  }
 }
 for(let j=0,idx=0;j<H;j++){
  const y=(j-H*.5)*sc-oy;
  for(let i=0;i<W;i++,idx+=4){
   const x=(i-W*.5)*sc-ox,L=j*stride+i,Z=heights[L];
   if(Z===-2){
    const fog=glow(2.8*(y+.17))*glow(1.05*x),rim=glow((y+.49*x-.16)*8);
    const dust=noise(i,j);
    paint(idx,5+fog*46+rim*12+dust*8,6+fog*13,10+fog*12+dust*7);continue
   }
   const nx=(Z-heights[L+1])/sc*a,ny=(Z-heights[L+stride])/sc*a;
   const nz=2/(1+nx*nx+ny*ny),u=nx*nz,v=ny*nz,q=nz-1;
   const soft=glow((v+.48)*4)*(.55+.45*q);
   const key=glow((v+.32*u+.62)*29)+.85*glow((u+.42*q-.58)*46);
   const hot=glow((v-.36+.2*q)*8)+.75*glow((u+.67)*9);
   const fine=glow((u-.14+.28*v)*88)+glow((q+.04)*58);
   if(deck){
    const edge=sat(.18+.82*abs(2*i/W-1)+.26*abs(2*j/H-1));
    const copper=(key*117+hot*84+fine*86+soft*32)*edge*(.66+.6*b+.44*k);
    paint(idx,11+copper,12+copper*(.29+.17*hat)+fine*16,15+copper*(.13+.48*morph)+soft*28)
   }else{
    const chrome=key*292+soft*143+fine*(104+104*hat)+9;
    const fire=hot*(185+72*k)+glow((q+.27)*12)*102;
    const frost=glow((u-.22)*7)*glow(v*2.2)*120;
    paint(idx,chrome*.87+fire+frost*.26,chrome+fire*.19+frost*.76,chrome*1.16+fire*(.04+.72*morph)+frost)
   }
  }
 }
}
// Perspective light installation with a reflected, rough floor.
function vault(){
 const aspect=W/H,vp=.43+dy*.12,dir=dx*.17+.055*sin(t*.4);
 const depth=(t*.36)%1, gates=[];
 for(let i=0;i<17;i++){
  const z=i+1.32-depth,sz=1.04/z;
  gates.push([sz,sz*.48, (.24+.76*glow((i-(accent%8))*.87))*(1+.62*sn)])
 }
 for(let j=0,idx=0;j<H;j++){
  const Y=j/H-vp,ground=Y>.045;
  for(let i=0;i<W;i++,idx+=4){
   let X=(i-W*.5)/H-dir;
   const r=noise(i,j),grain=noise(i*13,j*7);
   let y=Y,reflection=0;
   if(ground){
    const wet=Y*(noise(i*2,j*28)*.36+grain*.14);
    X+=wet*.19;y-=wet*.25
   }
   const x=abs(X),fog=.5+.46*silk(X*245+t*12,Y*210-23*t)+grain*.19;
   let red=glow(x*8)*glow(y*10)*1.24,white=0,blue=0;
   const top=max(-y*.76,x),f=floor(1.04/max(top,.001)-1.32+depth);
   for(let p=max(0,min(16,f)-1);p<=min(16,f+2);p++){
    const G=gates[p],a=G[0],fl=G[1],gain=G[2];
    let ry=y;
    if(y>fl){ry=2*fl-y;reflection=1}
    const dist=max(x-a,-ry*.76-a);
    const d=abs(dist)/a;
    const line=glow(d*175)+.25*glow(d*27);
    const face=d<.094?1:.12;
    const up=ry/a;
    const mask=sat(2.1-abs(up+.14)*1.3);
    const glowRed=glow(d*7)*(.68+fog*.5);
    red+=gain*(line*2.55*mask+glowRed*.87+face*.09);
    white+=gain*(line*.55+.96*glow((d-.044)*340))*mask;
    blue+=glow((d-.103)*180)*.64*(.34+hat)*gain;
   }
   // The beam fan opens on kicks. Haze modulates its apparent depth.
   const ax=X+.012,ay=y<.065?y-.06:.06-y;
   const ray=atan2(ay,ax);
   const lines=abs(sin(ray*11+sin(t*.72)*1.7+.66*k+sn*.45));
   const mist=glow(1.85*x)*glow(3*y)*fog;
   blue+=(.17+hat*.96+sn*.88)*mist*(.24+glow(26*lines)*2.1);
   const beam=glow((y+.02)*320)*glow(x*3);
   white+=beam*(1.1+k*.65);
   red=(red+mist*.6)*(.62+.62*k+.27*b);
   const light=(reflection?.51+grain*.44+r*.27:1)*(.73+.52*fog);
   const bloom=white*169;
   paint(idx,5+light*(red*168+bloom+blue*47),4+light*(red*16+bloom*.65+blue*127),9+light*(red*(7+78*morph)+bloom*.51+blue*197))
  }
 }
}
// Polar muscle fibres grow between the pupil and limbus. Noise is periodic
// across the angle seam, with separate scales for branching and capillaries.
function eye(){
 const scale=2.44/min(W,H),pin=.264+.115*k+.036*b+.022*sin(t);
 const ex=dx*.42+.075*sin(t*.87),ey=dy*.29+.05*cos(t*1.1);
 for(let j=0,idx=0;j<H;j++)for(let i=0;i<W;i++,idx+=4){
  const u=(i-W*.5)*scale-ex,v=(j-H*.5)*scale-ey,r=sqrt(u*u+v*v),a=atan2(v,u)/tau+.5;
  const z=(r-pin)/(1-pin);
  const gleam=glow((u+.19)*6)*glow((v+.28)*7);
  const glass=gleam*(32+210*glow((v+.31-.3*u*u)*230))+105*glow((u-.42)*180)*glow((v+.19)*17);
  if(r<pin){
   const rim=glow((pin-r)*110);
   paint(idx,2+glass+rim*56,3+glass+rim*28,6+glass+rim*17);continue
  }
  const theta=a+sin(25.13274*a+t*.56+z*3)*.008*z+.006*sin(t*.48)+.018*sn*z;
  const limb=silk(theta*1024,z*61+t*4);
  const fibre=theta+.003*limb+.002*z*sin(z*17+theta*tau*16+t);
  const crack=silk(fibre*6144,z*85),strand=silk(fibre*24576,z*160);
  const band=glow((z-.27-.14*limb)*28);
  const filament=sat(.46+crack*.96+strand*.86+limb*.76);
  const iris=sat((1.05-z)*6)*sat(.4+z*12);
  const veins=glow((strand+.5*crack)*17);
  const fire=glow(z*4.8)*(.48+filament)+band*.69+glow(z*93)*1.7;
  const value=iris*(filament*(.65+.65*limb)+veins*(.18+hat*.25)+.12)*(1+.4*m);
  const outer=glow((r-1.08)*3)*max(0,z-.74)*(.36+limb)*129;
  const ring=glow((r-1.01-.047*limb)*37)*82;
  paint(idx,5+value*(53+fire*285)+outer*.23+glass+ring*.18,7+value*(178+fire*61)+outer*.79+glass+ring,11+value*(148+93*morph-fire*58)+outer+glass*1.15+ring*.85)
 }
}
self.onmessage=({data:d})=>{
 const start=performance.now();
 ({W,H,t,k,b,m,h,sn,hat,dub,dx,dy,morph,wave,accent}=d);
 morph=min(1,morph+.72*dub);sn+=.4*dub;
 pixels=new Uint8ClampedArray(W*H*4);
 if(d.scene<1)alloy(d.scene<0);else if(d.scene===1)vault();else eye();
 self.postMessage({id:d.id,scene:d.scene,still:d.still,W,H,pixels,ms:performance.now()-start},[pixels.buffer])
};

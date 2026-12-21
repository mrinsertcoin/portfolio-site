'use strict';
// Full resolution procedural surfaces. The canvas stays dormant off screen.
window.createSpectra=screen=>{
 const gl=screen.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});
 if(!gl)return null;
 const program=gl.createProgram();
 function shader(type,src){
  const s=gl.createShader(type);
  gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,`
 void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`);
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 uniform vec2 res,drag;
 uniform vec4 music;
 uniform float t,hue;
 uniform int scene;
 out vec4 pixel;
 #define bass music.x
 #define mid music.y
 #define air music.z
 #define kick music.w
 mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
 vec3 film(float a){return .5+.5*cos(a+vec3(0.,2.15,4.1)+hue);}
 float sq(float x){return x*x;}
 // Thin-film reflections over a warped relief map.
 vec3 alloy(vec2 p){
  p=rot(.17*t+drag.x)*p;
  float r=length(p);
  vec2 q=p*(1.65-.24*bass)+drag*.46;
  float z=0.,scale=1.;vec2 grad=vec2(0.);mat2 J=mat2(1.);
  for(int i=0;i<5;i++){
   float n=float(i);
   vec2 wave=q.yx*1.24+vec2(.65,-.81)*t+n+drag;
   vec2 slope=1.24*cos(wave)*(.68+.05*mid);
   J=mat2(1.,slope.y,slope.x,1.)*J;
   q+=sin(wave)*(.68+.05*mid);
   float phase=q.x+sin(q.y+t*.34);
   z+=cos(phase)*scale;
   grad-=sin(phase)*scale*(vec2(1.,cos(q.y+t*.34))*J);
   q=rot(.86)*q*1.48;J=rot(.86)*J*1.48;
   scale*=.44;
  }
  grad-=.87*sin(r*10.-t*1.5-kick*.7)*p/max(.01,r);
  vec3 norm=normalize(vec3(grad,2.4));
  vec3 v=reflect(normalize(vec3(p*.45,-1.)),norm);
  float a=v.y+.23*sin(v.x*5.+t)+.16*v.z;
  vec3 tint=mix(vec3(.08,.38,.72),vec3(1.,.32,.08),.5+.5*cos(v.z*3.+z*1.8+t*.21+1.5+hue));
  vec3 paint=mix(vec3(.02,.04,.09),tint,.105+.16*air);
  vec3 c=paint*(.35+.65*abs(a))+.07*pow(abs(v.x),3.);
  c+=mix(vec3(.88,.96,1.),tint,.38)*(.87*exp(-sq((a-.34)*6.))+1.35*exp(-sq((a+.5)*19.)));
  c+=vec3(1.,.34,.08)*exp(-sq((v.x+.6)*14.))*(.45+kick);
  c+=vec3(.31,.9,1.)*pow(abs(v.z),27.)*(1.+air);
  c+=tint*.24*pow(.5+.5*sin(z*32.+t),13.)*smoothstep(.0,.8,v.y);
  return c*(1.15-.32*smoothstep(.35,1.35,r));
 }
 // Moving recursive apertures, projected in depth.
 vec3 vault(vec2 p){
  vec3 c=vec3(.002,.003,.012);
  float fly=t*.84;
  for(int i=0;i<19;i++){
   float d=float(i)+1.-fract(fly);
   float n=floor(fly)+float(i);
   vec2 q=p*d*.66+drag*.42+vec2(sin(n*.43),cos(n*.38))*.36;
   q=abs(rot(.37*n+.14*t+drag.x*.7)*q);
   q=abs(rot(.7854)*q);q=abs(rot(.3927)*q);
   float edge=max(q.x,q.y);
   float arc=min(q.x,q.y)/max(.001,edge);
   float wall=edge-1.2-.14*bass;
   float gap=abs(wall);
   float f=1./(1.+d*d*.009);
   float ribs=.18+.82*step(.27,fract(arc*12.));
   vec3 tint=mix(vec3(.1,.45,1.),vec3(1.,.13,.027),.5+.5*sin(n*.79+hue));
   c+=tint*f*(.0017/(.004+gap*gap)+.6*exp(-gap*75.)*ribs)*(1.+air);
   c+=f*vec3(.6,.9,1.)*exp(-abs(wall-.062)*110.)*(.25+kick);
   c+=tint*f*.44*exp(-abs(wall+.18)*55.)*step(.76,fract(arc*4.+t));
   float pane=exp(-abs(wall+.32)*10.);
   c+=f*tint*pane*(.095*ribs+.68*exp(-abs(fract(arc*4.)-.5)*68.));
   c+=f*vec3(.69,.78,1.)*exp(-abs(wall+.27)*80.)*.26;
   c+=f*tint*exp(-abs(wall+.44)*110.)*(.25+.75*step(.93,fract(arc*16.)));
  }
  return c;
 }
 // Inverted planes fold around the dark core.
 vec3 flare(vec2 p){
  vec3 c=vec3(.006,.002,.014);
  p.x*=.78;
  float r=length(p);
  float angle=atan(p.y,p.x);
  float roll=.36*t+drag.x+2.4*r;
  vec2 q=rot(roll)*p;
  for(int i=0;i<5;i++){
   float n=float(i);
   q=abs(q)/max(.16,dot(q,q))-.77;
   q=rot(.61+.08*sin(.24*t+n*.45)+.06*drag.y+.012*mid)*q;
   float ring=length(q)-.62-.08*sin(4.*angle+t)+.06*kick;
   float w=abs(ring);
   float light=(.25+.75*sq(sin(n*.5+t*.24)))*(.0013/(.004+w)+.73*exp(-w*149.));
   vec3 tint=mix(vec3(.84,.06,.24),vec3(.12,.81,1.),.5+.5*sin(n+.7*t+2.*r+hue));
   c+=light*tint*(1.49-.24*n)*(.7+air);
   c+=tint*.2*exp(-w*12.)*exp(-180.*abs(fract(q.x*6.)-.5));
  }
  c+=vec3(.98,.44,.28)*.014/(.07+abs(r-.48-bass*.14));
  c*=smoothstep(.06,.5,r)*1.45;
  return c*(1.+.45*kick);
 }
 void main(){
  vec2 p=(gl_FragCoord.xy-.5*res)/res.y*2.;
  vec3 c=scene==0?alloy(p):scene==1?vault(p):flare(p);
  c*=1.24/(1.+.21*dot(p,p));
  c=1.-exp(-c*1.23);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  pixel=vec4(pow(max(vec3(0.),c),vec3(.85))+.016*(grain-.5),1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const [res,drag,music,time,hue,mode]=['res','drag','music','t','hue','scene'].map(k=>gl.getUniformLocation(program,k));
 return (s,t,x,y,b,m,h,k,color)=>{
  gl.viewport(0,0,screen.width,screen.height);
  gl.uniform2f(res,screen.width,screen.height);gl.uniform2f(drag,x,y);
  gl.uniform4f(music,b,m,h,k);gl.uniform1f(time,t);gl.uniform1f(hue,color*.01745);gl.uniform1i(mode,s);
  gl.drawArrays(gl.TRIANGLES,0,3)
 }
};

'use strict';
(()=>{
const ids=Object.keys(window.instrumentParams),names=['Exosphere','Abyss','Rift',...Object.values(foundry).map(d=>d.name)],axes=window.instrumentParams;
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mod=(x,m)=>((x%m)+m)%m;
const letters='ABCD',span=[.25,.5,1,2,4],grid=[0,4,8,16,32];
const weights=([x,y])=>[(1-x)*(1+y)/4,(1+x)*(1+y)/4,(1-x)*(1-y)/4,(1+x)*(1-y)/4];
const encode=pts=>pts.map(([x,y])=>String.fromCharCode(64+Math.round(100*(x+1)),64+Math.round(100*(y+1)))).join('');
const decode=s=>Array.from({length:s.length/2},(_,i)=>[0,1].map(k=>(s.charCodeAt(2*i+k)-164)/100));
function sample(points,phase){
 const i=mod(phase,1)*points.length,j=Math.floor(i),a=points[j],b=points[(j+1)%points.length];
 return [a[0]+(b[0]-a[0])*(i-j),a[1]+(b[1]-a[1])*(i-j)]
}
const duration=n=>n+(n===1?' bar':' bars');
const defaultPath={bars:2,rate:1,grid:0,smooth:0,reverse:false,enabled:false,data:''};
function processPath(m){
 let a=decode(m.data);
 for(let i=0;i<m.smooth;i++)a=a.map((p,j)=>p.map((v,k)=>(2*v+a[mod(j-1,a.length)][k]+a[(j+1)%a.length][k])/4));
 if(m.grid)a=a.filter((_,i)=>!(i%(64/m.grid)));
 return a
}
const sources={track0:'Kick',track1:'Drum',track2:'Backbeat',track3:'Hi-hat',track4:'Percussion',track5:'Bass',low:'Master lows',mid:'Master mids',high:'Master highs',wave:'Sine · 1 bar',slow:'Sine · 4 bars'};
const targets={'visual.blend':'Motion Lab · hue','visual.kick':'Motion Lab · pulse','visual.bass':'Motion Lab · bass','visual.high':'Motion Lab · detail'};
ids.forEach((id,i)=>{
 for(const k of ['X','Y'])sources[id+k]=names[i]+' · '+k;
 for(const k of axes[id].filter(k=>k!=='swell'))targets[id+'.'+k]=names[i]+' · '+k[0].toUpperCase()+k.slice(1)
});
function validRoute(v){return v&&Object.hasOwn(sources,v.from)&&Object.hasOwn(targets,v.to)&&Number.isInteger(v.amount)&&Math.abs(v.amount)<=100&&typeof v.on==='boolean'}
window.validatePerformance=(p,ok)=>{
 if(p.links!==undefined)ok(Array.isArray(p.links)&&p.links.length<=8&&p.links.every(validRoute));
 for(const id of ids){
  const e=p[id];if(!e)continue;
  const m=e.path;
  if(m!==undefined){
   ok(Number.isInteger(m.bars)&&m.bars>=1&&m.bars<=64&&span.includes(m.rate)&&grid.includes(m.grid)&&Number.isInteger(m.smooth)&&m.smooth>=0&&m.smooth<=12);
   ok(typeof m.reverse==='boolean'&&typeof m.enabled==='boolean'&&typeof m.data==='string'&&(!m.data?!m.enabled:m.data.length===m.bars*128)&&/^[\u0040-\u0108]*$/.test(m.data))
  }
  if(e.morph!==undefined)ok(typeof e.morph==='boolean');
  if(e.corners!==undefined)ok(Array.isArray(e.corners)&&e.corners.length===4&&e.corners.every(c=>c===null||axes[id].every(k=>Number.isFinite(c[k])&&c[k]>=0&&c[k]<=100)))
 }
};
const el=(tag,parent,text,cls)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text)a.textContent=text;parent.append(a);return a};
const button=(parent,name,tip,fn)=>{const b=el('button',parent,name);b.dataset.explain=tip;b.onclick=fn;return b};
function select(parent,name,items,tip,fn){
 const s=el('select',parent);s.setAttribute('aria-label',name);s.dataset.explain=tip;
 for(const [v,k] of Object.entries(items))s.add(new Option(k,v));
 s.onchange=()=>fn(s.value);return s
}
const pressed=(b,on)=>b.ariaPressed=String(!!on);
const row=parent=>el('div',parent,'','perfRow');
window.enginePerformance=({id,current,recipe,commit,snapshot,sync,clock,getTime,playing,audible,pointBase,draw,edit})=>{
 const panel=document.getElementById(id+'Panel'),sound=panel.querySelector('.exoControls'),wrap=el('div',sound.parentNode,'','perfRack');
 wrap.append(sound);
 const tabs=el('div',wrap,'','perfTabs');wrap.prepend(tabs);
 const motion=el('div',wrap,'','perfPage'),dna=el('div',wrap,'','perfPage');
 const pages=[sound,motion,dna];
 let cache,points=[],record=null,page=0,held=false,arm='',draftBars=2;
 function selectPage(i){
  page=i;
  pages.forEach((p,k)=>{p.hidden=i!==k;pressed(tabs.children[k],i===k)});
  if(i!==1)cancel();refresh();draw()
 }
 ;['Sound','Motion','DNA Morph'].forEach((n,i)=>button(tabs,n,['Edit sound parameters and pad axes.','Record a tempo-synced path on the instrument display.','Blend four stored sound settings using the same display.'][i],()=>selectPage(i)));
 const patch=change=>{snapshot();commit({...current(),...change},true);sync()};
 const path=()=>current().path||defaultPath;
 function setPath(change){patch({path:{...path(),...change},orbit:false})}
 function phase(){return clock(getTime())}
 function trajectory(m){
  if(cache!==m){points=processPath(m);cache=m}
  return points
 }
 function playPoint(m,bars){
  return sample(trajectory(m),bars*m.rate*(m.reverse?-1:1)/m.bars)
 }
 function position(p,t){
  if(record){
   if(!record.old)return record.value;
   const base=playPoint(p.path,clock(t));
   return held?base.map((v,k)=>v*.46+record.value[k]*.54):base
  }
  const m=p.path;
  if(m?.enabled&&m.data)return playPoint(m,clock(t));
  if((id==="exo"||id==="abyss")&&p.morph&&p.orbit)return [.96*Math.sin(t*.51),.96*Math.sin(t*.34+1.4)];
  return pointBase(p,t)
 }
 const defaults=letters.split('').map((_,i)=>{
  const p=recipe(i);return {...p,[p.axisX]:(p.x+1)*50,[p.axisY]:(p.y+1)*50}
 });
 function blend(p,xy,q){
  if(!p.morph)return;
  const w=weights(xy);
  for(const key of axes[id])if(key!=='level')q[key]=w.reduce((v,n,i)=>v+n*(p.corners?.[i]||defaults[i])[key],0)
 }
 const h=row(motion);
 el('strong',h,'Gesture loop');
 const length=el('input',h);length.type='number';length.min=1;length.max=64;length.value=2;length.setAttribute('aria-label','Recording bars');length.dataset.explain='Choose 1 to 64 bars for the next new pass.';
 length.onchange=()=>length.value=draftBars=clamp(Math.round(+length.value||1),1,64);
 el('span',h,'bars');
 const controls=row(motion);
 function armTake(kind){
  if(arm===kind||record){cancel();refresh();draw();return}
  arm=kind;refresh()
 }
 const rec=button(controls,'Record path','Arm a new path. Start by touching the display. The pass ends automatically after your chosen number of bars.',()=>armTake('record'));
 const dub=button(controls,'Overdub','Arm a second pass. Touch to blend with the original path and release to keep it unchanged. Uses the original length.',()=>armTake('dub'));
 const loop=button(controls,'Loop','Switch playback of the recorded path on or off. All layers share the transport clock.',()=>setPath({enabled:!path().enabled}));
 const progress=el('progress',motion);progress.max=1;
 const message=el('p',motion,'','perfNote');
 const opts=el('div',motion,'','perfOpts');
 function setting(name,items,tip,fn){
  const l=el('label',opts,name);return select(l,name,items,tip,fn)
 }
 const rate=setting('Stretch',{'1':'Original','0.5':'2× longer','0.25':'4× longer','2':'½ length','4':'¼ length'},'Change the duration of a path without changing tempo.',v=>setPath({rate:+v}));
 const quant=setting('Quantize',{0:'Free',4:'¼ note',8:'⅛ note',16:'1/16',32:'1/32'},'Keep positions on a note grid and glide between them.',v=>setPath({grid:+v}));
 const smooth=setting('Smooth',{0:'Off',2:'Light',6:'Soft',12:'Silk'},'Average nearby points to round corners. The original gesture stays intact.',v=>setPath({smooth:+v}));
 const rev=button(opts,'Reverse','Run the path backwards.',()=>setPath({reverse:!path().reverse}));
 const erase=button(row(motion),'Clear path','Remove the recorded movement. Studio Undo restores it.',()=>setPath({...defaultPath}));
 let handle;
 function cancel(){
  clearInterval(handle);arm='';record=null;held=false
 }
 function capture(){
  if(!record)return;
  if(record.owner!==current()||!audible()||record.transport!==playing()){cancel();refresh();return}
  const rate=record.old?path().rate:1;
  const elapsed=Math.max(0,phase()-record.start)*rate,n=Math.floor(elapsed*64);
  while(record.samples.length<Math.min(n+1,record.bars*64)){
   const i=record.samples.length;
   let v=record.value;
   if(record.old){
    const base=record.old[record.index(i)];v=held?base.map((a,k)=>a*.46+v[k]*.54):base
   }
   record.samples.push(v)
  }
  progress.value=elapsed/record.bars;
  message.textContent='Recording · bar '+Math.min(record.bars,Math.floor(elapsed)+1)+' / '+record.bars+' · tap Cancel to discard';
  if(n>=record.bars*64){
   const {bars,samples,old,index}=record;
   const ordered=Array(samples.length);
   samples.forEach((v,i)=>ordered[index(i)]=v);
   cancel();
   setPath({...(old?path():defaultPath),bars,enabled:true,data:encode(ordered)})
  }
 }
 function touch(x,y){
  if(!arm&&!record)return false;
  held=true;
  if(!record){
   const old=arm==='dub'?decode(path().data):null;
   const bars=old?path().bars:draftBars;
   if(!audible())edit({on:playing()||current().on,preset:current().preset},false,true);
   const start=phase(),sign=old&&path().reverse?-1:1;
   const offset=Math.round(start*64*(old?path().rate:1));
   const index=i=>mod((offset+i)*sign,bars*64);
   record={owner:current(),start,index,samples:[],bars,old,value:[x,y],transport:playing()};
   handle=setInterval(capture,12);refresh()
  }
  record.value=[x,y];capture();return true
 }
 const dh=row(dna);
 el('strong',dh,'Four corners');
 const enable=button(dh,'Morph','Use the display to blend the four corners. This leaves your tuning, source, material and level unchanged.',()=>edit({morph:!current().morph,preset:current().preset},true,!current().morph));
 const auto=button(dh,'Auto','Let the blend travel between the four corners automatically. Tap again to hold the current mix.',()=>{
  const p=current(),[x,y]=position(p,getTime());
  edit({morph:true,x,y,orbit:!(p.morph&&p.orbit),path:{...path(),enabled:false}},true,true)
 });
 if(id!=='exo'&&id!=='abyss')auto.remove();
 const corners=el('div',dna,'','cornerGrid');
 const cards=defaults.map((d,i)=>{
  const card=el('div',corners,'','cornerCard');
  const name=button(card,letters[i],'Jump to corner '+letters[i]+' and audition its sound.',()=>edit({morph:true,x:i%2?1:-1,y:i<2?1:-1,orbit:false,path:{...path(),enabled:false}},true,true));
  const store=button(card,'Store '+letters[i],'Save the current timbre into this corner. Use Undo to restore the previous one.',()=>{
   const p=current(),xy=position(p,getTime()),q={...p,[p.axisX]:(xy[0]+1)*50,[p.axisY]:(xy[1]+1)*50};
   blend(p,xy,q);
   const bank=p.corners?.slice()||[null,null,null,null];
   bank[i]=Object.fromEntries(axes[id].map(k=>[k,clamp(q[k],0,100)]));
   patch({corners:bank})
  });
  return {name,store,card}
 });
 const reset=button(row(dna),'Reset corners','Restore the four factory timbres for this engine.',()=>patch({corners:[null,null,null,null]}));
 el('p',dna,'Turn Morph on and drag the display. To build your own set, edit a sound, then store it in A, B, C or D. Tuning and source stay fixed.','perfNote');
 function refresh(){
  const p=current(),m=path();
  if(record&&record.owner!==p)cancel();
  const busy=!!(arm||record);
  length.disabled=busy;
  rec.textContent=busy?'Cancel':'Record path';pressed(rec,busy);
  dub.disabled=!m.data||busy;pressed(dub,arm==='dub');
  for(const b of [loop,quant,smooth,rate,rev,erase])b.disabled=!m.data||busy;
  pressed(rev,m.reverse);pressed(loop,m.enabled);rate.value=m.rate;quant.value=m.grid;smooth.value=m.smooth;
  if(!record){
   progress.value=0;
   message.textContent=arm?'Touch the display to start '+(arm==='dub'?'overdubbing.':'recording.'):(m.data?duration(m.bars)+' · '+(m.enabled?'Loop on':'Loop off')+(m.rate===1?'':' · '+duration(m.bars/m.rate)+' after stretch'):'Arm Record path, then drag the display. Release to hold a point.')
  }
  pressed(enable,p.morph);pressed(auto,p.morph&&p.orbit);
  pressed(tabs.children[page],true);
  tabs.children[1].classList.toggle('hasSignal',!!m.enabled);
  tabs.children[2].classList.toggle('hasSignal',!!p.morph);
  cards.forEach(({name},i)=>{name.textContent=letters[i]+' · '+(p.corners?.[i]?'Custom':document.getElementById(id+'Preset').options[i].text)});
  reset.disabled=!p.corners?.some(Boolean)
 }
 function paint(ctx,r,x,y){
  const p=current(),m=path();
  if(page===1&&!record&&m.enabled)progress.value=mod(phase()*m.rate/m.bars,1);
  ctx.save();
  if(p.morph){
   const w=weights([x,y]);
   ctx.font='bold 13px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.setLineDash([3,5]);ctx.strokeStyle='#ffffff55';ctx.strokeRect(-r,-r,r*2,r*2);ctx.setLineDash([]);
   cards.forEach(({card},i)=>{
    const a=i%2?r:-r,b=i<2?-r:r;
    ctx.fillStyle='#101014';ctx.strokeStyle='rgba(255,255,255,'+(.35+.65*w[i])+')';
    ctx.beginPath();ctx.arc(a,b,11,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='white';ctx.fillText(letters[i],a,b);
    card.style.setProperty('--weight',w[i]*100+'%')
   })
  }
  const trail=record?.samples||(m.enabled||page===1?trajectory(m):[]);
  if(trail.length){
   ctx.strokeStyle=record?'#ff7658':'#fff9';ctx.lineWidth=1.6;ctx.shadowColor=record?'#ff6e4a':'#aaeeff';ctx.shadowBlur=6;ctx.beginPath();
   for(let i=0;i<trail.length;i+=Math.max(1,Math.floor(trail.length/600)))ctx.lineTo(trail[i][0]*r,-trail[i][1]*r);
   ctx.stroke()
  }
  ctx.restore()
 }
 selectPage(0);
 return {position,paint,refresh,blend,touch,armed:()=>!!(arm||record),release:()=>{held=false},cancel:()=>{cancel();refresh()}}
};
window.createMatrix=({read,commit,snapshot,engines,signals,clock})=>{
 const panel=document.getElementById('matrixPanel'),head=row(panel);
 el('strong',head,'Modulation Matrix');
 const add=button(head,'+ Add route','Connect a signal to an engine parameter or Motion Lab. Up to eight routes can play together.',()=>{
  const presets=[['track0','abyss.pressure'],['track5','exo.light'],['track3','rift.density'],['exoX','abyss.chamber'],['low','visual.blend']];
  const [from,to]=presets[routes().length%presets.length];change([...routes(),{from,to,amount:42,on:true}])
 });
 const empty=[],routes=()=>read()||empty;
 const examples=el('div',panel,'','routeExamples');
 for(const [from,to,amount] of [['track0','abyss.pressure',45],['track5','exo.light',38],['track3','rift.density',55],['low','visual.blend',65]]){
  button(examples,sources[from]+' → '+targets[to],'Add this connection, then press Play. You can change both ends and the depth.',()=>change([{from,to,amount,on:true}]))
 }
 const list=el('div',panel,'','routeList');
 const note=el('p',panel,'','perfNote');
 let cache=null,rows=[],values={},timer;
 function change(next){snapshot();commit(next,true);sync()}
 function update(){
  const links=routes();if(!links.length){values={};return}
  const v=signals(),b=clock();
  v.wave=(1-Math.cos(b*2*Math.PI))/2;v.slow=(1-Math.cos(b*Math.PI/2))/2;
  for(const [name,engine] of engines){
   const [x,y]=engine.position();
   v[name+'X']=(1+x)/2;v[name+'Y']=(1+y)/2
  }
  values={};
  links.forEach(({from,to,on,amount},i)=>{
   const signal=v[from]||0;
   if(on)values[to]=(values[to]||0)+signal*amount;
   if(!panel.hidden&&rows[i]){
    rows[i].style.setProperty('--pulse',on?signal:0);
    rows[i].classList.toggle('routeMuted',!on)
   }
  })
 }
 function sync(){
  const links=routes();
  if(cache!==links){
   cache=links;rows=[];list.replaceChildren();
   links.forEach((route,i)=>{
    const line=el('div',list,'','patchLine');rows.push(line);
    const set=(key,v)=>change(routes().map((r,j)=>i===j?{...r,[key]:v}:r));
    const active=button(line,route.on?'On':'Off','Bypass this route without losing its settings.',()=>set('on',!route.on));
    pressed(active,route.on);active.setAttribute('aria-label','Enable route '+(i+1));
    const from=select(line,'Source '+(i+1),sources,'Use a track envelope, frequency band, engine axis or tempo-synced sine wave.',v=>set('from',v));from.value=route.from;
    const cable=el('div',line,'','cable');
    cable.innerHTML='<svg viewBox="0 0 110 38" preserveAspectRatio="none" aria-hidden="true"><path d="M6 19 C36 19 39 34 55 25 S78 19 104 19"/><circle cx="6" cy="19" r="4"/><circle cx="104" cy="19" r="4"/></svg>';
    const to=select(line,'Destination '+(i+1),targets,'Choose what the source moves. Enable Layer on the destination engine to hear it with the loop.',v=>set('to',v));to.value=route.to;
    const amount=el('label',line),depth=el('input',amount),output=el('output',amount);
    depth.type='range';depth.min=-100;depth.max=100;depth.value=route.amount;
    depth.setAttribute('aria-label','Depth '+(i+1));depth.dataset.explain='Add or subtract up to 100 percentage points at full signal. The original sound stays intact.';
    function value(){output.value=(depth.value>0?'+':'')+depth.value+'%';depth.style.setProperty('--fill',(+depth.value+100)/2+'%')}
    let changing=false;
    depth.oninput=()=>{if(!changing)snapshot();changing=true;route.amount=+depth.value;value();update()};
    depth.onchange=()=>{changing=false;commit(links,true)};value();
    const remove=button(line,'×','Remove this connection. Undo restores it.',()=>change(routes().filter((_,j)=>i!==j)));
    remove.setAttribute('aria-label','Remove route '+(i+1))
   })
  }
  clearInterval(timer);update();if(links.length)timer=setInterval(update,35);
  examples.hidden=!!links.length;add.disabled=links.length>=8;
  const off=ids.map((k,i)=>links.some(l=>l.on&&l.to.startsWith(k+'.'))&&!engines.get(k)?.layer()?names[i]:'').filter(Boolean);
  note.textContent=off.length?'Turn Layer on in '+off.join(', ')+' to hear the destination with your loop.':links.length?'Press Play to animate the cables. Negative depth pulls a parameter down.':'Add a route to connect a track, frequency band or moving axis to an engine or Motion Lab.'
 }
 sync();
 return {sync,update,apply(id,q){
  for(const k of axes[id]){
   const amount=values[id+'.'+k];if(amount)q[k]=clamp(q[k]+amount,0,100)
  }
 },visual(data){
  for(const k of ['blend','kick','bass','high'])data[k]=clamp(data[k]+(values['visual.'+k]||0)/100);
  return data
 }}
};
})();

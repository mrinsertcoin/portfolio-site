'use strict';
window.createArranger=({current,scenes,restore,start,halt,sounds,lanes})=>{
 const $=id=>document.getElementById(id),copy=structuredClone;
 const draftKey='lf-song-v1',prefix='lf-project-v1-',max=64;
 let parts=[],selected=0,drag=-1,undo=[],running=false,live=-1,prior,confirm='',draftOK=true;
 const title=()=>$('projectName').value.trim()||'Untitled';
 const bars=()=>parts.reduce((n,p)=>n+p.bars,0);
 let versions;
 const project=()=>({version:versions?.head,format:'LF-1',title:title(),updated:Date.now(),loop:current(),parts});
 const hint=text=>$('songHint').textContent=text,msg=text=>$('projectMsg').textContent=text;
 // A repeated section should not duplicate the audio in every saved copy.
 function serialize(obj){
  const clips=[];
  const data=JSON.stringify(obj,(key,value)=>{
   if(key!=='clip'||typeof value!=='string')return value;
   let index=clips.indexOf(value);
   if(index===-1)index=clips.push(value)-1;
   return index
  });
  return clips.length?data.slice(0,-1)+',"clips":'+JSON.stringify(clips)+'}':data
 }
 function persist(){if(window.inShard)return;
  if(running)return;
  versions?.changed();
  try{localStorage.setItem(draftKey,serialize(project()));draftOK=true}catch{draftOK=false}
  $('draftState').textContent=draftOK?'Draft saved on this device':'Storage full · export a file';
  if(!draftOK)hint('Draft could not be saved. Export a file in Projects.')
 }
 function duration(){
  const n=bars(),length=240*n/current().patch.tempo,seconds=Math.round(length);
  $('songWav').disabled=running||!n||length>180;
  $('songWav').textContent=length>180?'WAV · 3 min max':'Song WAV';
  $('songTime').textContent=n+' bars · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 }
 function snapshot(){
  undo.push({parts:copy(parts),selected});if(undo.length>25)undo.shift()
 }
 function paint(){
  duration();live=-1;
  $('undoSong').disabled=!undo.length;$('quickSong').hidden=!!parts.length;
  $('songPlay').disabled=!parts.length;$('cycleSong').disabled=!parts.length;
  $('addPart').disabled=parts.length>=max;
  $('songStrip').replaceChildren();$('partEditor').hidden=!parts.length;
  $('songCursor').textContent=parts.length?'Drag to reorder or use the arrows.':'Add a loop or scene, or build a five-section track from this loop.';
  let from=1;
  parts.forEach((part,i)=>{
   const b=document.createElement('button');b.draggable=!running;
   b.style.setProperty('--bars',part.bars);b.style.setProperty('--ink',['#ff8154','#9bcab7','#c0b5eb','#f0c275'][i%4]);
   b.ariaPressed=String(i===selected);b.innerHTML='<em></em><b></b><span></span>';
   b.firstChild.textContent=String(i+1).padStart(2,'0')+' / '+part.bars+(part.bars===1?' bar':' bars');
   b.children[1].textContent=part.name;b.lastChild.textContent='Bar '+from+'–'+(from+part.bars-1);from+=part.bars;
   b.onclick=()=>{if(!running){selected=i;paint();$('songStrip').children[i].focus({preventScroll:true})}};
   b.ondragstart=e=>{drag=i;e.dataTransfer.setData('text/plain',String(i))};b.ondragend=()=>drag=-1;
   b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();if(!running&&drag>=0){move(drag,i);drag=-1}};
   $('songStrip').append(b)
  });
  const part=parts[selected];if(!part)return;
  reveal(selected);
  $('partName').value=part.name;$('partLength').value=part.bars;
  $('earlier').disabled=!selected;$('later').disabled=selected===parts.length-1;
  $('copyPart').disabled=parts.length>=max;
  $('partNote').textContent='Lit tracks play in this section.';
  [...$('partTracks').children].forEach((b,i)=>b.ariaPressed=String(!part.patch.tracks[i].mute));
 }
 function reveal(i){
  const el=$('songStrip'),b=el.children[i];if(!b)return;
  const x=b.getBoundingClientRect(),r=el.getBoundingClientRect();
  if(x.right>r.right)el.scrollLeft+=x.right-r.right+4;
  if(x.left<r.left)el.scrollLeft+=x.left-r.left-4
 }
 function change(fn){if(running)return;snapshot();fn();paint();persist();hint('Load a section, edit its pattern, then update it here.')}
 function move(a,b){if(b>=0&&b<parts.length&&a!==b)change(()=>{parts.splice(b,0,parts.splice(a,1)[0]);selected=b})}
 function sources(){
  const menu=$('songSource');menu.replaceChildren(new Option('Current loop','-1'));
  scenes().forEach((slot,i)=>{if(slot)menu.add(new Option('Scene '+(i+1)+' · '+slot.name,i))})
 }
 for(let n=1;n<=64;n++)$('partLength').add(new Option(n+(n===1?' bar':' bars'),n));
 lanes.forEach((name,i)=>{
  const btn=document.createElement('button');btn.textContent=name;
  btn.onclick=()=>change(()=>{const p=parts[selected].patch,t=p.tracks[i];t.mute=!t.mute;p.tracks.forEach(l=>l.solo=false)});
  $('partTracks').append(btn)
 });
 function section(source,name,n){
  const {patch,live}=copy(source),solo=patch.tracks.some(t=>t.solo);
  patch.tracks.forEach(t=>{if(solo&&!t.solo)t.mute=true;t.solo=false});
  return {patch,live,name,bars:n}
 }
 $('addPart').onclick=()=>change(()=>{
  const slot=scenes()[+$('songSource').value];
  parts.push(section(slot||current(),slot?.name||'Section '+(parts.length+1),4));selected=parts.length-1
 });
 $('quickSong').onclick=()=>change(()=>{
  parts=[['Intro',4,[0,3,4]],['Groove',8,[0,1,2,3,4,5]],['Break',4,[1,3,4]],['Drop',8,[0,1,2,3,4,5]],['Outro',4,[0,3]]].map(([label,n,active])=>{
   const p=section(current(),label,n);p.patch.tracks.forEach((t,i)=>t.mute||=!active.includes(i));
   const q=p.patch;
   if(q.hats?.on){
    const idx=['Intro','Groove','Break','Drop','Outro'].indexOf(label);
    q.hats.values[4]=Math.min(100,q.hats.values[4]*[.28,1,.6,1.55,.44][idx]);
    q.hats.values[4]=Math.round(q.hats.values[4]);
    if(q.punch?.on&&idx===3)q.punch.values[1]=Math.min(100,q.punch.values[1]+18);
    for(const id of Object.keys(instrumentParams))if(q[id]?.on)q[id].level=Math.min(100,Math.round(q[id].level*[.39,1,1.44,1,.17][idx]));
    q.tone=Math.round(q.tone*[.71,1,.83,1,.57][idx])
   }
   return p
  });selected=0
 });
 $('earlier').onclick=()=>move(selected,selected-1);$('later').onclick=()=>move(selected,selected+1);
 $('partName').onchange=()=>change(()=>parts[selected].name=$('partName').value.trim()||'Section '+(selected+1));
 $('partLength').onchange=()=>change(()=>parts[selected].bars=+$('partLength').value);
 $('copyPart').onclick=()=>change(()=>{parts.splice(selected+1,0,copy(parts[selected]));selected++});
 $('removePart').onclick=()=>change(()=>{parts.splice(selected,1);selected=Math.max(0,Math.min(selected,parts.length-1))});
 $('undoSong').onclick=()=>{({parts,selected}=undo.pop());paint();persist();hint('Last arrangement edit undone.')};
 $('editPart').onclick=()=>{const p=parts[selected];restore(p,true);hint('Loaded '+p.name+'. Edit in Pattern or Sound, then return and press Update from editor.')};
 $('replacePart').onclick=()=>change(()=>{const p=parts[selected];parts[selected]=section(current(),p.name,p.bars)});
 $('cycleSong').onclick=()=>{$('cycleSong').ariaPressed=String($('cycleSong').ariaPressed!=='true')};
 $('songWav').onclick=()=>start(parts,true);
 $('songPlay').onclick=()=>running?halt():start(parts);
 function status(on){
  running=on;duration();$('songEdit').disabled=on;$('songPlay').textContent=on?'■ Stop song':'▶ Play song';
  for(const b of $('songStrip').children)b.draggable=!on;
  if(!on)paint()
 }
 function progress(i,bar,col){
  const el=$('songStrip').children[i];if(!el)return;
  if(i!==live){$('songStrip').children[live]?.classList.remove('live');live=i;el.classList.add('live');reveal(i)}
  el.style.setProperty('--progress',100*(bar*16+col+1)/(16*parts[i].bars)+'%');
  if(!col)$('songCursor').textContent=parts[i].name+' · Bar '+(bar+1)+' of '+parts[i].bars
 }
 // Check imported dimensions and audio parameter bounds before replacing a draft.
 function validate(obj){
  const ok=v=>{if(!v)throw Error('Invalid project')};
  const arr=(x,n)=>Array.isArray(x)&&x.length===n,range=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
  const integer=(x,a,b)=>Number.isInteger(x)&&range(x,a,b);
  const frame=f=>arr(f,6)&&f.slice(0,2).every(x=>range(x,0,1))&&f.slice(2).every(x=>typeof x==='boolean');
  ok(obj.format==='LF-1'&&typeof obj.title==='string'&&obj.title.length<=48&&Array.isArray(obj.parts)&&obj.parts.length<=max);
  ok(typeof obj.loop.name==='string'&&obj.loop.name.length<=100);
  for(const part of obj.parts)ok(integer(part.bars,1,64)&&typeof part.name==='string'&&part.name.length<=24);
  for(const {patch:p,live} of [obj.loop,...obj.parts]){
   ok(frame(live)&&range(p.tempo,100,165)&&range(p.swing,0,50)&&integer(p.mode,0,2)&&[p.vol,p.tone,p.echo].every(x=>range(x,0,100)));
   ok(arr(p.notes,2)&&p.notes.every(a=>arr(a,6)&&a.every(r=>arr(r,16)&&r.every(x=>integer(x,0,3)))));
   ok(arr(p.tracks,6));p.tracks.forEach((t,i)=>{
    ok(integer(t.voice,0,sounds[i].length-1)&&range(t.level,0,100)&&range(t.pan,-100,100)&&range(t.send,0,100)&&range(t.tune??0,-12,12)&&integer(t.scale??0,0,5));
    if(t.melody)ok(arr(t.melody,2)&&t.melody.every(r=>arr(r,16)&&r.every(x=>x===null||integer(x,0,7))))
   });
   ok(range(p.transpose??0,-12,12));
   if(p.sampleTuning)ok((arr(p.sampleTuning,4)||arr(p.sampleTuning,8))&&p.sampleTuning.every(x=>range(x,-12,12)));
   if(p.motion)ok(Array.isArray(p.motion.frames)&&[16,32,64].includes(p.motion.frames.length)&&p.motion.frames.every(frame));
   window.validatePerformance(p,ok);window.proValidate(p,ok);
   for(const k of ['low','hats','punch','master']){
    const unit=p[k];if(!unit)continue;
    ok(typeof unit.on==='boolean'&&arr(unit.values,k==='master'?4:6)&&unit.values.every((v,i)=>k==='master'&&i<3?range(v,-9,9):range(v,0,100)))
   }
   ok(!p.focus||Object.hasOwn(instrumentParams,p.focus)&&p[p.focus]?.on);
   ok(p.tracks.every(t=>range(t.bass??0,-12,12)&&range(t.air??0,-12,12)));
   if(p.jungle){
    const j=p.jungle;
    const forest=j.version===2;
    ok((forest?integer(j.root,33,59):integer(j.root,48,71))&&integer(j.scale,0,3)&&integer(j.seed,0,65535)&&integer(j.preset,0,4));
    ok(typeof j.on==='boolean'&&typeof j.evolve==='boolean'&&(forest?['x','y','pipes','breath','drone','wind','birds','howls','mist','level']:['x','y','flute','breath','calls','drums','tune','seeds','mist','level']).every(k=>range(j[k],0,100)))
   }
   for(const [id,keys] of Object.entries(window.instrumentParams)){
    const e=p[id];if(!e)continue;
    const legacy=id==='exo'&&e.axisX===undefined;
    const axes=keys.slice(0,-1);
    ok(legacy||(axes.includes(e.axisX)&&axes.includes(e.axisY)&&e.axisX!==e.axisY));
    ok(integer(e.chord,0,3)&&integer(e.preset,0,4)&&range(e.x,-1,1)&&range(e.y,-1,1));
    ok(typeof e.orbit==='boolean'&&typeof e.on==='boolean'&&keys.slice(legacy?2:0).every(k=>range(e[k],0,100)));
    if(id==='rift'){
     if(Number.isInteger(e.clip)){
      ok(Array.isArray(obj.clips)&&integer(e.clip,0,obj.clips.length-1)&&typeof obj.clips[e.clip]==='string');
      e.clip=obj.clips[e.clip]
     }
     ok(integer(e.root,0,4)&&typeof e.freeze==='boolean'&&(!e.freeze||range(e.lock,0,100)));
     if(e.root===4||e.clip!==undefined){
      ok(typeof e.clip==='string'&&e.clip.length<=176400&&typeof e.clipName==='string'&&e.clipName.length<=55);
      const n=atob(e.clip).length;ok(n>=4410&&n<=132300&&n%2===0)
     }
    }else ok((e.morph||Math.hypot(e.x,e.y)<=1.00001)&&(id==='exo'?integer(e.root,33,60):integer(e.root,29,48)))
   }
   if(p.kick)ok(arr(p.kick.values,6)&&p.kick.values.every((x,i)=>range(x,[32,0,6,100,0,0][i],[80,300,100,950,100,100][i])));
   if(p.rumble)ok(range(p.rumble.color,65,250)&&['amount','tail','grit'].every(k=>range(p.rumble[k],0,100)))
  }
  return obj
 }
 function open(obj,remember=true){
  validate(obj);if(remember)prior=copy(project());
  versions.head=obj.version;undo=[];parts=copy(obj.parts);selected=0;$('projectName').value=obj.title;
  restore(obj.loop,false);paint();persist();list();versions.show();msg('Opened '+obj.title+'.')
 }
 function list(){
  const rows=$('projectRows');rows.replaceChildren();confirm='';
  if(prior){
   const b=document.createElement('button');b.textContent='Restore previous draft';b.onclick=()=>{const p=prior;prior=null;open(p,false)};rows.append(b)
  }
  try{
   const items=Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>[k,readStudioJSON(localStorage.getItem(k))]).sort((a,b)=>b[1].updated-a[1].updated);
   for(const [key,obj] of items){
    const row=document.createElement('div');row.className='projectRow';row.innerHTML='<b></b><span></span><button>Open</button><button>Delete</button>';
    row.firstChild.textContent=obj.title;row.children[1].textContent=obj.parts.length+' sections · '+new Date(obj.updated).toLocaleString();
    row.children[2].onclick=()=>{try{open(obj)}catch{msg('Could not open this project.')}};
    row.lastChild.onclick=()=>{
     if(confirm!==key){list();confirm=key;const item=[...rows.querySelectorAll('.projectRow')][items.findIndex(v=>v[0]===key)];item.lastChild.textContent='Confirm delete';return}
     localStorage.removeItem(key);list();msg('Saved copy deleted.')
    };rows.append(row)
   }
  }catch{msg('Local storage unavailable. Export a backup instead.')}
 }
 $('newSong').onclick=()=>{
  prior=copy(project());versions.head=null;versions.show();parts=[];selected=0;undo=[];$('projectName').value='';
  paint();persist();list();msg('Empty arrangement ready. The current loop is still in the editor.')
 };
 $('projectName').oninput=persist;
 $('saveProject').onclick=()=>{
  try{const p=project();localStorage.setItem(prefix+crypto.randomUUID(),serialize(p));list();msg('Saved '+p.title+' in this browser.')}catch{msg('Unable to save here. Export a file instead.')}
 };
 $('backupSong').onclick=()=>{
  const link=document.createElement('a');link.download=title().replace(/[^a-z0-9 _-]/gi,'_')+'.loop.json';
  link.href=URL.createObjectURL(new Blob([serialize(project())],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 };
 $('importSong').onclick=()=>$('songFile').click();
 $('songFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value='';
  try{if(file.size>15000000)throw Error();const obj=readStudioJSON(await file.text());if(running)return msg('Stop the song before importing.');open(obj)}
  catch{msg('Could not import. Choose a valid Loop Studio project file.')}
 };
 versions=window.createVersions({project,serialize,validate,open,persist,busy:()=>running,halt,hear:loop=>start([{...loop,bars:2}],false)});
 try{
  const raw=localStorage.getItem(draftKey);
  if(raw){const p=validate(readStudioJSON(raw));versions.head=p.version;parts=p.parts;$('projectName').value=p.title==='Untitled'?'':p.title;restore(p.loop,false)}
 }catch{msg('The previous draft could not be loaded.')}
 return {bars,versions,validate,persist,status,progress,duration,repeat:()=>$('cycleSong').ariaPressed==='true',
  show(name){if(name==='projects'){persist();list();versions.show()}else{sources();if(!running)paint()}},
  get running(){return running}}
};

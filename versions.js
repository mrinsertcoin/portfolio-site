'use strict';
// Append-only snapshots. Parent links survive branch changes and backup imports.
// Store the index separately so browsing history never decodes every clip.
window.createVersions=({project,serialize,validate,open,persist,busy,halt,hear})=>{
 const $=key=>document.getElementById('version'+key);
 const roomButton=document.getElementById('shardSave');
 const uuid=()=>crypto.randomUUID();
 let dbPromise,head=null,roomHead=null,index=[],selected=null,working=false,generation=0;
 const message=text=>$('Msg').textContent=text;
 function database(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   const req=indexedDB.open('lf-versions',1);
   req.onupgradeneeded=()=>{for(const key of ['index','tracks'])req.result.createObjectStore(key)};
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
  });
  return dbPromise
 }
 async function transaction(mode,fn){
  const db=await database();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(['index','tracks'],mode);
   tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);
   try{
    const req=fn(tx.objectStore('index'),tx.objectStore('tracks'));
    tx.oncomplete=()=>resolve(req?.result)
   }catch(e){tx.abort();reject(e)}
  })
 }
 let refreshDiff;
 function changed(){
  if(!selected||!document.getElementById('projectDesk').open||$('s').hidden)return;
  clearTimeout(refreshDiff);
  refreshDiff=setTimeout(()=>{if(selected)select(selected).catch(failed)},160)
 }
 const read=id=>transaction('readonly',(_,tracks)=>tracks.get(id));
 const add=items=>transaction('readwrite',(meta,tracks)=>{
  for(const {raw,...row} of items){meta.add(row,row.id);tracks.add(raw,row.id)}
 });
 const parse=raw=>validate(readStudioJSON(raw));
 const data=obj=>serialize({...obj,updated:0,version:undefined});
 const item=id=>index.find(v=>v.id===id);
 const number=v=>index.filter(x=>x.track===v.track).findIndex(x=>x.id===v.id)+1;
 const version=v=>'v'+number(v);
 async function refresh(track,focus){
  const ticket=++generation;
  const rows=await transaction('readonly',meta=>meta.getAll());
  if(ticket!==generation)return;
  index=rows.sort((a,b)=>a.time-b.time);
  const projects=new Map();
  for(const v of index)projects.set(v.track,v);
  const current=item(head);
  $('Head').textContent=current?current.branch+' · '+version(current):'New track · local';
  $('Branch').placeholder=current?.branch||'main';
  const menu=$('Track');menu.replaceChildren();
  for(const v of [...projects.values()].reverse())menu.add(new Option(v.title+' · '+new Date(v.time).toLocaleString(),v.track));
  if(projects.has(track))menu.value=track;
  else if(current)menu.value=current.track;
  menu.hidden=$('Export').disabled=!index.length;
  const list=$('List');list.replaceChildren();
  for(const v of index.filter(x=>x.track===menu.value).reverse()){
   const b=document.createElement('button'),tag=document.createElement('small'),note=document.createElement('b'),date=document.createElement('span');
   tag.textContent=version(v)+(v.parent?' ← '+version(item(v.parent)):'')+' · '+v.branch;
   note.textContent=v.note+(v.id===head?' · Current':'');
   date.textContent=new Date(v.time).toLocaleString();
   b.dataset.version=v.id;b.append(tag,note,date);list.append(b);
   b.onclick=()=>select(v).catch(failed)
  }
  const graph=$('Graph');graph.replaceChildren();
  const tree=index.filter(x=>x.track===menu.value);
  const links=new Map();for(const v of tree){if(!links.has(v.parent))links.set(v.parent,[]);links.get(v.parent).push(v)}
  let lane=0;
  const paths=new Map();
  for(const [i,v] of tree.entries()){
   const from=paths.get(v.parent),split=links.get(v.parent)[0]!==v;
   const pt={x:22+64*i,y:20+34*(split?++lane:from?.lane||0),lane:split?lane:from?.lane||0};
   paths.set(v.id,pt);
   const node=document.createElement('button');node.textContent=version(v);node.title=v.branch+' · '+v.note;node.dataset.version=v.id;
   node.style.left=pt.x-18+'px';node.style.top=pt.y-14+'px';node.onclick=()=>select(v).catch(failed);
   if(from){
    const edge=document.createElement('i');edge.style.cssText='left:'+from.x+'px;top:'+from.y+'px;width:'+(pt.x-from.x)+'px;height:'+Math.max(1,pt.y-from.y)+'px';graph.append(edge)
   }
   graph.append(node)
  }
  graph.style.height=tree.length?46+34*lane+'px':'0px';
  await select(item(focus)||projects.get(menu.value))
 }
 async function select(v){
  selected=v;
  $('B').disabled=$('Merge').disabled=!v;
  for(const el of $('Graph').querySelectorAll('button'))el.ariaPressed=String(el.dataset.version===v?.id);
  $('Open').hidden=$('Fork').hidden=!v;$('Diff').textContent='';
  for(const b of $('List').children)b.ariaPressed=String(b.dataset.version===v?.id);
  if(!v)return;
  const saved=parse(await read(v.id));if(selected!==v)return;
  compare(v,saved)
 }
 function compare(v,saved){
  const draft=project(),a=saved.loop.patch,b=draft.loop.patch;
  const diff=[],equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  let count=0;
  a.notes.forEach((bar,i)=>bar.forEach((lane,j)=>lane.forEach((hit,k)=>{if(hit!==b.notes[i][j][k])count++})));
  if(count)diff.push(count+(count===1?' step':' steps'));
  if(a.tempo!==b.tempo)diff.push(a.tempo+' → '+b.tempo+' BPM');
  if(!equal(saved.parts,draft.parts))diff.push('arrangement ('+saved.parts.length+' → '+draft.parts.length+' sections)');
  for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
   if(!['notes','tempo'].includes(key)&&!equal(a[key],b[key]))diff.push(key)
  }
  if(!equal(saved.loop.live,draft.loop.live))diff.push('live effects');
  $('Diff').textContent=version(v)+' → draft · '+(diff.join(' · ')||'Same music')
 }
 function snapshot(obj,parent,note,branch){
  return {id:uuid(),track:parent?.track||uuid(),parent:parent?.id||null,branch:branch||parent?.branch||'main',
   time:Math.max(Date.now(),(parent?.time||0)+1),title:obj.title,note:note||'Checkpoint',raw:data(obj)}
 }
 async function save(room=false){
  const obj=structuredClone(project()),id=room?roomHead:head;
  if(room){obj.parts=[];obj.title='Shard '+new Date().toLocaleDateString();obj.loop.live=[1,0,false,false,false,false]}
  const parent=item(id);
  const branch=room?'session':$('Branch').value.trim();
  const branched=parent&&index.some(v=>v.parent===id&&v.branch===parent.branch);
  validate(structuredClone(obj));
  const v=snapshot(obj,parent,room?'Shared loop':$('Note').value.trim(),branch||(branched?'take-'+(index.length+1):''));
  await add([v]);
  if(room){roomHead=v.id;index.push(v);return}
  head=v.id;persist();$('Note').value=$('Branch').value='';
  await refresh(v.track,v.id);message('Saved '+version(v)+' on '+v.branch+'.')
 }
 async function checkout(fork){
  const v=selected;if(!v||busy()||window.inShard)return;
  const obj=parse(await read(v.id)),prior=item(head),previous=prior&&await read(prior.id);
  if(busy()||window.inShard)return;
  const draft=structuredClone(project()),safe=data(draft)!==previous&&data(draft)!==data(obj);
  const branch=$('Branch').value.trim()||'take-'+(index.length+1);
  const next=fork?snapshot(obj,v,'Branched from '+version(v),branch):v;
  const writes=[];
  if(safe)writes.push(snapshot(draft,prior,'Before restoring '+v.title,'safety'));
  if(fork){if(safe)next.time=Math.max(next.time,writes[0].time+1);writes.push(next)}
  if(writes.length)await add(writes);
  if(busy()||window.inShard||data(project())!==data(draft))return message('Draft changed. Restore again when ready.');
  obj.version=next.id;open(obj);$('Branch').value=$('Note').value='';
  await refresh(next.track,next.id);message('Opened '+version(next)+' on '+next.branch+'.'+(safe?' Previous draft saved on safety.':''))
 }
 function failed(){message('Version storage unavailable or full. Export your project to keep a copy.')}
 function run(fn){
  return async()=>{
   if(working)return;
   working=true;
   try{await fn()}catch{failed()}finally{working=false}
  }
 }
 $('A').onclick=()=>{if(window.inShard)return;halt();hear(structuredClone(project().loop));message('A · Draft loop for two bars at draft tempo.')};
 $('B').onclick=run(async()=>{if(!selected||window.inShard)return;halt();const obj=parse(await read(selected.id));if(!window.inShard&&!busy()){hear(obj.loop);message('B · Selected loop for two bars at draft tempo.')}});
 $('Halt').onclick=()=>halt();
 $('Merge').onclick=run(async()=>{
  if(!selected||window.inShard)return;
  halt();
  const v=selected,source=parse(await read(v.id)),song=structuredClone(project()),previous=data(song);
  if(window.inShard||busy())return;
  const part=$('Part').selectedIndex,a=source.loop.patch,b=song.loop.patch;
  if(part<6){
   for(let bar=0;bar<2;bar++)b.notes[bar][part]=a.notes[bar][part];
   b.tracks[part]=a.tracks[part];
   for(const k of ([['kick','rumble','punch'],[],[],['hats'],[],['low']][part]))b[k]=a[k]
  }else if(part===6){
   for(const k of [...Object.keys(instrumentParams),'links','focus'])b[k]=a[k]
  }else if(part===7)song.parts=source.parts;
  else if(part===8){b.lines=a.lines;b.motion=a.motion}
  else{
   b.tracks.forEach((t,i)=>{for(const k of ['level','pan','send','bass','air','fx','mute','solo','spatial'])t[k]=a.tracks[i][k]});
   for(const k of ['master','tone','echo'])b[k]=a[k]
  }
  validate(song);
  const base=snapshot(project(),item(head),'Before merge'),merged=snapshot(song,base,'Merge '+$('Part').selectedOptions[0].text+' from '+version(v));
  await add([base,merged]);
  if(window.inShard||busy()||data(project())!==previous)return message('Draft changed. The merge was saved separately.');
  song.version=merged.id;open(song);await refresh(merged.track,merged.id);message('Merged into a new version. The original draft is preserved.')
 });
 $('Save').onclick=run(()=>{if(busy())halt();return save()});
 $('Open').onclick=run(()=>checkout(false));$('Fork').onclick=run(()=>checkout(true));
 $('Track').onchange=()=>refresh($('Track').value).catch(failed);
 $('Export').onclick=run(async()=>{
  const versions=index.filter(x=>x.track===$('Track').value);
  if(!versions.length)return;
  const records=await Promise.all(versions.map(async v=>({...v,raw:await read(v.id)})));
  const link=document.createElement('a');link.download=versions.at(-1).title.replace(/[^a-z0-9 _-]/gi,'_')+'.history.json';
  link.href=URL.createObjectURL(new Blob([JSON.stringify({format:'LF-history-1',records})],{type:'application/json'}));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 });
 $('Import').onclick=()=>$('File').click();
 async function bundle(draft){
  const records=[];
  if(draft.version){
   const rows=await transaction('readonly',meta=>meta.getAll());
   const base=rows.find(v=>v.id===draft.version);
   if(!base)throw Error('Missing history');
   for(const v of rows.filter(v=>v.track===base.track).sort((a,b)=>a.time-b.time)){
    const raw=await read(v.id);parse(raw);records.push({...v,raw})
   }
  }
  return JSON.stringify({format:'LF-project-2',draft:serialize(draft),records})
 }
 function unpack(obj){
  const track=uuid(),map=new Map(),items=[];
  if(!Array.isArray(obj.records))throw Error();
   for(const v of obj.records){
    if(typeof v.id!=='string'||map.has(v.id)||(v.parent!==null&&!map.has(v.parent))||typeof v.note!=='string'||typeof v.branch!=='string'||!Number.isFinite(v.time))throw Error();
    const id=uuid(),song=parse(v.raw);
    if(v.time<(items.at(-1)?.time||0))throw Error();
    items.push({id,track,parent:map.get(v.parent)||null,time:v.time,title:song.title,note:v.note.slice(0,100),branch:v.branch.slice(0,32),raw:data(song)});
    map.set(v.id,id)
   }

  return {track,map,items}
 }
 async function loadFile(raw){
  const obj=readStudioJSON(raw);
  if(!['LF-project-2','LF-history-1','LF-1'].includes(obj.format))throw Error();
  const {items,map}=unpack(obj.format==='LF-1'?{records:[]}:obj);
  const old=obj.format==='LF-history-1';
  const draft=old?parse(items.at(-1).raw):obj.format==='LF-1'?validate(obj):parse(obj.draft);
  if(obj.format==='LF-project-2'&&draft.version!=null&&!map.has(draft.version))throw Error();
  draft.version=old?items.at(-1).id:map.get(draft.version)||null;
  if(window.inShard||busy()||working)throw Error();
  working=true;
  try{
   const prev=structuredClone(project()),before=data(prev);
   const writes=[...items];
   if(before!==data(draft)){
    const parent=prev.version?await transaction('readonly',meta=>meta.get(prev.version)):null;
    writes.push(snapshot(prev,parent,'Before opening '+draft.title,'safety'))
   }
   if(writes.length)await add(writes);
   if(window.inShard||busy()||before!==data(project()))throw Error();
   open(draft);return items.length
  }finally{working=false}
 }
 $('File').onchange=run(async()=>{
  const file=$('File').files[0];$('File').value='';if(!file)return;
  try{
   const obj=readStudioJSON(await file.text());
   if(obj.format!=='LF-history-1'||!obj.records?.length)throw Error();
   const {items,track}=unpack(obj);
   await add(items);await refresh(track);message('Imported a separate history. Select a version to restore it.')
  }catch{message('Check the history file and browser storage.')}
 });
 roomButton.onclick=run(async()=>{
  const status=document.getElementById('shardStatus');
  try{await save(true);roomButton.textContent='Saved locally ✓'}
  catch{roomButton.textContent='Save failed';status.textContent='Check browser storage'}
  setTimeout(()=>roomButton.textContent='Save version',2300)
 });
 return {bundle,loadFile,changed,get head(){return head},set head(id){head=typeof id==='string'?id:null},resetRoom(){roomHead=null},
  show(){refresh(undefined,head).catch(failed)}}
};

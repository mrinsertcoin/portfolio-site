'use strict';
(()=>{
const endpoint='https://game-studio-scores.linusrfloyd.chatgpt.site/shards';
const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
// The last acknowledged document is the common ancestor. Keep edits made
// during the round trip, including independently painted cells in a row.
function merge(base,mine,theirs){
 if(same(base,mine))return theirs;
 if(same(base,theirs)||same(mine,theirs))return mine;
 if(Array.isArray(mine)&&Array.isArray(theirs)&&mine.length===theirs.length&&
    (!base||base.length===mine.length))return mine.map((x,i)=>merge(base?.[i],x,theirs[i]));
 if([mine,theirs].every(x=>x&&typeof x==='object'&&!Array.isArray(x))){
  const result={};
  for(const key of new Set([...Object.keys(theirs),...Object.keys(mine)])){
   const value=merge(base?.[key],mine[key],theirs[key]);
   if(value!==undefined)result[key]=value
  }
  return result
 }
 return mine
}
async function request(data){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);
 try{
  const response=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',signal:controller.signal,body:JSON.stringify(data)});
  const result=await response.json();
  if(!response.ok||result.error)throw Error(result.error||'network');

  return result
 }finally{clearTimeout(timeout)}
}
const errors={full:'All five seats are taken.',closed:'Host ended the room or it expired.',expired:'Your seat expired.',size:'Loop too large. Shorten recorded gestures.',invalid:'Check your invite code.',patch:'This loop is incompatible.',busy:'Room busy. Try again.',record:'Finish recording or morphing first.',clip:'Remove Forge slices and choose a built-in Rift source first.',origin:'Open the studio on linusrfloyd.de.'};
const parse=value=>value.trim().split('#studio/room/').pop().replace(/[-\s]/g,'').toUpperCase();
window.connectStudio=api=>{
 const $=key=>document.getElementById('shard'+key),panel=$('Panel'),toggle=$('Toggle'),badge=toggle.querySelector('b');
 let active,joining=false,notice=0;
 function show(open){if(open){$('Log').hidden=true;$('History').setAttribute('aria-expanded','false')}panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open))}
 toggle.onclick=()=>show(panel.hidden);$('Close').onclick=()=>show(false);
 function status(msg,brief=false){
  if((brief||Date.now()>notice)&&$('Status').textContent!==msg)$('Status').textContent=msg;
  if(brief)notice=Date.now()+2100
 }
 function invite(){
  if(!active&&location.hash.startsWith('#studio/room/')){
   $('Input').value=parse(location.hash);show(true);
   document.getElementById('studio').scrollIntoView()
  }
 }
 window.addEventListener('hashchange',invite);window.addEventListener('load',invite);
 const deck=document.getElementById('beat');
 const names={controls:'Main controls',samples:'Samples'};
 const targets={edit:'grid',mix:'mixer',sounds:'bank',samples:'oneshots',notes:'notes',generate:'generate',perform:'perform'};
 const parts=new Map(),buttons=new Map();
 for(const button of deck.querySelectorAll('[data-tool]')){
  const id=button.dataset.tool;
  if(['dna','scene','arrange','projects'].includes(id))continue;
  buttons.set(id,button);names[id]=button.textContent.trim();
  parts.set(id,document.getElementById(targets[id]||id+'Panel'))
 }
 parts.set('controls',deck.querySelector('.mix'));parts.set('samples',document.getElementById('oneshots'));
 const color=i=>['','#85e7c7','#a8b7ff','#ffba7d','#ef9cdb','#daee88'][i];
 const who=p=>p.seat===1?'Host':'Player '+p.id;
 function clearMarks(){
  for(const el of deck.querySelectorAll('.occupied')){
   el.classList.remove('occupied');el.style.removeProperty('--occupant');el.removeAttribute('aria-description')
  }
  $('Peers').replaceChildren()
 }
 function mark(r){
  clearMarks();
  if(r.dead)return;
  for(const p of r.players){
   if(p.seat===r.seat||!parts.has(p.module))continue;
   const btn=buttons.get(p.module),area=api.area(p.module);
   const item=document.createElement('span');
   item.textContent=who(p)+' · '+names[p.module];item.style.color=color(p.seat);$('Peers').append(item);
   for(const el of [btn,parts.get(p.module),area]){
    if(!el)continue;
    el.classList.add('occupied');el.style.setProperty('--occupant',color(p.seat));
    el.setAttribute('aria-description',item.textContent+' in use')
   }
  }
  if(!$('Peers').childElementCount)$('Peers').textContent='No one else editing'
 }
 function activity(r,data){
  if(data.events?.length){
   const log=$('Log'),atTop=log.scrollTop<4;
   for(const e of data.events){
    if(e.n<=r.cursor)continue;
    r.cursor=e.n;
    const li=document.createElement('li'),time=document.createElement('time'),user=document.createElement('b'),text=document.createElement('span');
    time.textContent=new Date(e.time).toLocaleTimeString([],{hour12:false});
    user.textContent=who(e)+(e.id===r.id?' · You':'');user.style.color=color(e.seat);
    text.textContent=e.text;li.append(time,user,text);log.prepend(li);
    if(log.children.length>100)log.lastChild.remove()
   }
   if(atTop)log.scrollTop=0;
   $('History').textContent='History · '+log.children.length
  }
  if(!same(data.players,r.players)){
   r.players=data.players||[];mark(r);draw(r)
  }
 }
 $('History').onclick=()=>{
  const visible=$('Log').hidden;$('Log').hidden=!visible;
  $('History').setAttribute('aria-expanded',String(visible));
  if(visible){show(false);$('Log').scrollTop=0}
 };
 function touch(e){
  const r=active;if(!r||r.dead||deck.classList.contains('guiding'))return;
  const el=e.target;
  if(el.closest('label')?.querySelector('#vol'))return;
  if(el.closest('#shardPanel,#shardStrip,#vol,#bars,#play,#recorder'))return;
  let id;
  if(el.closest('[data-space],[data-tool],#complexity'))id=deck.dataset.mode;
  else if(el.closest('#brush'))id='edit';
  else for(const [key,panel] of parts)if(panel?.contains(el)){id=key;break}
  if(!parts.has(id))return;
  r.module=['fracture','parasite','timeline','vault','forge','stems'].includes(id)?null:({poly:'edit',stage:'perform',rackFX:'mix'})[id]||id;r.until=Date.now()+18000;
  schedule(r,60)
 }
 for(const event of ['pointerdown','click','input','keydown','change'])deck.addEventListener(event,touch);
 function draw(r){
  const count=r.people.length+'/5',host=r.seat===1;
  badge.hidden=false;badge.textContent=r.dead?'Offline':count;
  $('Keep').textContent=host&&!r.dead?'Keep draft & end room':'Keep as draft & leave';
  $('Exit').textContent=host&&!r.dead?'End room':'Leave';
  $('Link').hidden=$('Code').hidden=r.dead;
  $('Code').textContent=r.code.match(/.{4}/g).join('-');
  document.getElementById('seats').replaceChildren(...[1,2,3,4,5].map(i=>{
   const el=document.createElement('span'),you=i===r.seat;
   const peer=r.players?.find(p=>p.seat===i);
   if(peer)el.style.color=color(i);
   el.textContent=(peer?who(peer):i)+(you?' · You':'');
   el.className=r.people.includes(i)?'here'+(you?' me':''):'';
   el.title=you?'Your seat':r.people.includes(i)?'Connected':'Open seat';return el
  }))
 }
 function schedule(r,delay){
  if(active!==r||r.dead)return;
  if(r.busy){r.again=true;return}
  if(r.due&&r.due<=Date.now()+delay)return;
  r.due=Date.now()+delay;clearTimeout(r.timer);r.timer=setTimeout(()=>sync(r),delay)
 }
 async function sync(r){
  if(active!==r||r.busy||r.dead)return;
  r.due=0;r.busy=true;r.again=false;
  let delay=document.hidden?4500:850;
  try{
   const mine=api.read(),patch=same(mine,r.base)?undefined:mine;
   if(patch){try{api.check(patch)}catch{status('Waiting for a complete edit…');return}}
   const data=await request({action:'sync',code:r.code,token:r.token,revision:r.revision,patch,cursor:r.cursor,module:!document.hidden&&Date.now()<r.until?r.module:null});
   if(active!==r)return;

   if(data.patch){
    api.check(data.patch);
    const now=api.read();
    let next=merge(r.base,now,data.patch);
    try{api.check(next)}catch{next=data.patch}
    if(!same(now,next))api.apply(next);
    r.base=data.patch;
    if(!same(next,r.base)||data.conflict)delay=40
   }else if(patch)r.base=mine;
   r.revision=data.revision;
   r.people=data.people;activity(r,data);
   status('Live · '+r.people.length+'/5 · '+who(r))
  }catch(e){
   if(active!==r)return;
   const message=errors[e.message];r.players=null;clearMarks();
   if(['closed','expired','patch','invalid','origin'].includes(e.message)){
    r.dead=true;clearMarks();draw(r);show(true);notice=0
   }
   status(message||'Connection interrupted · retrying…');delay=2200
  }finally{r.busy=false;schedule(r,r.again?65:delay)}
 }
 async function enter(host){
  if(active||joining)return;
  joining=true;$('Host').disabled=$('Join').disabled=true;notice=0;
  let data;
  try{
   const code=parse($('Input').value);
   if(!host&&!/^[A-HJ-NP-Z2-9]{12}$/.test(code))throw Error('invalid');
   api.ready(host);
   if(host)api.check(api.read());
   status(host?'Creating…':'Joining…');
   data=await request(host?{action:'create',patch:api.read()}:{action:'join',code});
   api.check(data.patch);
   // Keep any host edits made while the room was being created.
   api.enter(host?api.read():data.patch);
   const r=active={code:data.code,token:data.token,seat:data.seat,people:data.people,revision:data.revision,base:data.patch,cursor:0,id:data.players?.find(p=>p.seat===data.seat)?.id||data.seat};
   $('Lobby').hidden=true;$('Live').hidden=false;
   $('Strip').hidden=false;activity(r,data);draw(r);status('Connected · '+r.people.length+'/5');schedule(r,80);
   if(location.hash.startsWith('#studio/room/'))history.replaceState(null,'','#studio')
  }catch(e){
   if(data)request({action:'leave',code:data.code,token:data.token}).catch(()=>{});
   status(errors[e.message]||'Could not connect. Try again.')
  }finally{joining=false;$('Host').disabled=$('Join').disabled=false}
 }
 $('Host').onclick=()=>enter(true);
 $('Form').onsubmit=e=>{e.preventDefault();enter(false)};
 for(const key of ['Code','Link'])$(key).onclick=async()=>{
  const text=key==='Code'?$('Code').textContent:location.origin+location.pathname+'#studio/room/'+active.code;
  try{await navigator.clipboard.writeText(text);status(key+' copied',true)}
  catch{prompt('Copy invite '+key.toLowerCase(),text)}
 };
 function exit(keep){
  const r=active;if(!r)return;
  active=null;clearTimeout(r.timer);
  const body=JSON.stringify({action:'leave',code:r.code,token:r.token});
  if(!navigator.sendBeacon?.(endpoint,body))fetch(endpoint,{method:'POST',body,keepalive:true}).catch(()=>{});
  clearMarks();$('Strip').hidden=$('Log').hidden=true;$('Log').replaceChildren();$('History').setAttribute('aria-expanded','false');
  api.exit(keep);badge.hidden=true;$('Lobby').hidden=false;$('Live').hidden=true;$('Input').value='';
  notice=0;status(keep?'Loop kept as draft':'Solo draft restored')
 }
 $('Exit').onclick=()=>exit(false);$('Keep').onclick=()=>exit(true);
 window.addEventListener('pagehide',()=>exit(false));
 const nudge=()=>{if(active)schedule(active,70)};
 for(const event of ['change','click','pointerup'])document.getElementById('beat').addEventListener(event,nudge);
 document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)active.until=0;nudge()})
}
})();

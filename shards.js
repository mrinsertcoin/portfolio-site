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
 const start=Date.now(),controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);
 try{
  const response=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',signal:controller.signal,body:JSON.stringify(data)});
  const result=await response.json();
  if(!response.ok||result.error)throw Error(result.error||'network');
  result.rtt=Date.now()-start;result.offset=result.serverTime-start-result.rtt/2;
  return result
 }finally{clearTimeout(timeout)}
}
const errors={full:'All five seats are taken.',closed:'Host ended the room or it expired.',expired:'Your seat expired.',size:'Loop too large. Shorten recorded gestures.',invalid:'Check your invite code.',patch:'This loop is incompatible.',busy:'Room busy. Try again.',record:'Finish recording or morphing first.',clip:'Choose a built-in Rift source first.',origin:'Open the studio on linusrfloyd.de.'};
const parse=value=>value.trim().split('#studio/room/').pop().replace(/[-\s]/g,'').toUpperCase();
window.connectStudio=api=>{
 const $=key=>document.getElementById('shard'+key),panel=$('Panel'),toggle=$('Toggle'),badge=toggle.querySelector('b');
 let active,joining=false,notice=0;
 function show(open){panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open))}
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
 function draw(r){
  const count=r.people.length+'/5',host=r.seat===1;
  badge.hidden=false;badge.textContent=r.dead?'Offline':count;
  $('Run').hidden=!host||r.dead;$('Run').textContent=r.epoch?'Stop together':'Start together';
  $('Align').hidden=!r.epoch||r.dead;
  $('Keep').textContent=host&&!r.dead?'Keep draft & end room':'Keep as draft & leave';
  $('Exit').textContent=host&&!r.dead?'End room':'Leave';
  $('Link').hidden=$('Code').hidden=r.dead;
  $('Code').textContent=r.code.match(/.{4}/g).join('-');
  document.getElementById('seats').replaceChildren(...[1,2,3,4,5].map(i=>{
   const el=document.createElement('span'),you=i===r.seat;
   el.textContent=(i===1?'Host':i)+(you?' · You':'');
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
 function updateClock(r,data){
  if(data.rtt<r.best){r.best=data.rtt;r.offset=data.offset}
  if(data.epoch!==r.epoch){
   r.epoch=data.epoch;api.play(r.epoch,r.offset)
  }
 }
 async function sync(r){
  if(active!==r||r.busy||r.dead)return;
  r.due=0;r.busy=true;r.again=false;
  let delay=document.hidden?4500:850;
  try{
   const mine=api.read(),patch=same(mine,r.base)?undefined:mine,transport=r.transport;
   if(patch){try{api.check(patch)}catch{status('Waiting for a complete edit…');return}}
   const data=await request({action:'sync',code:r.code,token:r.token,revision:r.revision,patch,transport});
   if(active!==r)return;
   if(!data.conflict&&transport===r.transport)r.transport=undefined;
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
   const changed=!same(r.people,data.people)||data.epoch!==r.epoch;
   r.people=data.people;updateClock(r,data);
   if(changed)draw(r);
   status(r.epoch>Date.now()+r.offset?'Starting together…':'Live · '+r.people.length+'/5 · '+(r.seat===1?'Host':'Player '+r.seat))
  }catch(e){
   if(active!==r)return;
   const message=errors[e.message];
   if(['closed','expired','patch','invalid','origin'].includes(e.message)){
    r.dead=true;api.play(0,0);draw(r);show(true);notice=0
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
   const r=active={code:data.code,token:data.token,seat:data.seat,people:data.people,revision:data.revision,base:data.patch,best:Infinity,epoch:0};
   $('Lobby').hidden=true;$('Live').hidden=false;
   updateClock(r,data);draw(r);status('Connected · '+r.people.length+'/5');schedule(r,80);
   if(location.hash.startsWith('#studio/room/'))history.replaceState(null,'','#studio')
  }catch(e){
   if(data)request({action:'leave',code:data.code,token:data.token}).catch(()=>{});
   status(errors[e.message]||'Could not connect. Try again.')
  }finally{joining=false;$('Host').disabled=$('Join').disabled=false}
 }
 $('Host').onclick=()=>enter(true);
 $('Form').onsubmit=e=>{e.preventDefault();enter(false)};
 $('Run').onclick=()=>{const r=active;r.transport=!r.epoch;status('Syncing…');schedule(r,0)};
 $('Align').onclick=()=>api.play(active.epoch,active.offset);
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
  api.exit(keep);badge.hidden=true;$('Lobby').hidden=false;$('Live').hidden=true;$('Input').value='';
  notice=0;status(keep?'Loop kept as draft':'Solo draft restored')
 }
 $('Exit').onclick=()=>exit(false);$('Keep').onclick=()=>exit(true);
 window.addEventListener('pagehide',()=>exit(false));
 const nudge=()=>{if(active)schedule(active,70)};
 for(const event of ['change','click','pointerup'])document.getElementById('beat').addEventListener(event,nudge);
 document.addEventListener('visibilitychange',nudge)
}
})();

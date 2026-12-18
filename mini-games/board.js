(()=>{
'use strict';
const orbit=location.pathname.includes('/orbit-shift/'),game=orbit?'orbit-shift':'trace-bloom';
const endpoint='https://game-studio-scores.linusrfloyd.chatgpt.site/'+game;
const launch=document.createElement('button');
launch.textContent='Top 100';launch.id='ranking';launch.title='View leaderboard';
if(orbit)document.querySelector('#sound').before(launch);
else{
 const canvas=document.querySelector('#game'),holder=document.createElement('div');
 holder.style.position='relative';holder.id='traceStage';canvas.before(holder);holder.append(canvas,launch)
}
const dlg=document.createElement('dialog');
dlg.id='scores';dlg.setAttribute('aria-labelledby','boardTitle');dlg.className=game;
dlg.innerHTML=`<div class="boardTop"><div><small>${orbit?'Orbit Shift':'Trace Bloom'} / Worldwide</small>
<h2 id="boardTitle">Top 100</h2></div><button id="leaveBoard" aria-label="Close leaderboard">×</button></div>
<p role="status" id="boardStatus"></p>
<form hidden><label for="alias">Public nickname</label>
<div class="entry"><input required type="text" id="alias" maxlength="20" placeholder="Your name" autocomplete="off" spellcheck="false"><button id="sendScore">Post score</button></div>
<span id="entryError" role="alert"></span></form>
<button hidden id="reloadBoard">Try again</button>
<div class="rankLabels"><span>Rank</span><span>Player</span><span>Score</span></div>
<ol aria-label="Top 100 players"></ol>
<div class="boardActions"><button id="skip">Back to game</button><button id="again" hidden>Play again</button></div>`;
document.body.append(dlg);
const $=q=>dlg.querySelector(q),form=$('form'),list=$('ol'),field=$('#alias'),status=$('#boardStatus'),retry=$('#reloadBoard');
let run=null,version=0;
async function request(data){
 const res=await fetch(endpoint,{method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
 const result=await res.json();
 if(!res.ok)throw Error(result.error||'network');
 return result
}
function start(){
 dlg.close();version++;
 run={points:null,ticket:request({action:'start'}).then(x=>x.token).catch(()=>null)}
}
function draw(rows,rank=0){
 list.replaceChildren();
 rows.forEach(({name,points},i)=>{
  const li=document.createElement('li');
  for(const text of [String(i+1).padStart(2,'0'),name,points.toLocaleString('en-US')]){
   const span=document.createElement('span');span.textContent=text;li.append(span)
  }
  if(i+1===rank)li.className='mine';
  list.append(li)
 });
 list.scrollTop=0;
 if(rank>1)list.scrollTop=list.children[rank-1].offsetTop-list.clientHeight/2
}
function done(current,rows,rank){
 current.posted=true;form.hidden=true;
 status.textContent=rank?'Posted · #'+rank+' worldwide · '+current.points+' points':'This score is outside the top 100.';
 draw(rows,rank)
}
async function open(){
 const id=++version,current=run,finished=current?.points!=null;
 document.dispatchEvent(new Event('viewranking'));
 form.hidden=retry.hidden=true;list.replaceChildren();$('#entryError').textContent='';
 $('#again').hidden=!finished;$('#skip').textContent=finished?'Close':'Back to game';
 status.textContent=finished?current.points+' points · Checking rank…':'Loading scores…';
 if(!dlg.open)dlg.showModal();
 try{
  const {rows}=await request();
  if(id!==version||!dlg.open)return;
  draw(rows);
  if(!finished||current.posted){
   status.textContent=rows.length?rows.length+' of 100 places filled':'No scores yet. Be the first to post a run.';
   return
  }
  const rank=1+rows.filter(row=>row.points>=current.points).length;
  if(rank>100){status.textContent=current.points+' points · Beat '+rows[99].points+' to enter the top 100.';return}
  if(!await current.ticket)throw Error('ticket');
  if(id!==version||!dlg.open)return;
  status.textContent=current.points+' points · You qualify at #'+rank+'!';
  field.value=current.name||'';form.hidden=false;$('#sendScore').disabled=false;
  $('#skip').textContent='Skip';
 }catch(e){
  if(id!==version)return;
  status.textContent=e.message==='ticket'?'This run started without a connection. Play again to enter.':'Leaderboard unavailable. You can still play.';
  retry.hidden=e.message==='ticket'
 }
}
form.onsubmit=async e=>{
 e.preventDefault();
 const name=field.value.trim().normalize('NFC'),current=run,id=version;
 if(form.hidden||current.posted||$('#sendScore').disabled)return;
 if(!/[\p{L}\p{N}]/u.test(name)||!/^[-\p{L}\p{M}\p{N} _.'’]{1,20}$/u.test(name)){
  $('#entryError').textContent='Use 1–20 characters with a letter or number. No emoji or special symbols.';field.focus();return
 }
 current.name=name;$('#sendScore').disabled=true;$('#entryError').textContent='Posting…';
 try{
  const {rank,rows}=await request({token:await current.ticket,name,points:current.points});
  if(version===id)done(current,rows,rank)
 }catch(e){
  if(version!==id)return;
  $('#sendScore').disabled=false;
  $('#entryError').textContent=e.message==='expired'?'This run is no longer eligible.':'Could not post. Try again.'
 }
};
dlg.addEventListener('keydown',e=>e.stopPropagation());
$('#skip').onclick=$('#leaveBoard').onclick=()=>dlg.close();
$('#again').onclick=()=>{dlg.close();document.dispatchEvent(new Event('replaygame'))};
retry.onclick=launch.onclick=open;
window.ranking={start,launch,finish(points){
 if(!run||run.points!==null)return;
 run.points=points;open()
}};
})();

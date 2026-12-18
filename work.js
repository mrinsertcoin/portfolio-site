const works=[
['Hexfront','Turn-based strategy on a procedurally generated planet.','Godot 4','A sphere needs a few pentagons to close the gaps between hexagons. I use the same graph for movement and territory across both tile types. Up to four players can compete on a shared world, with the host resolving turns.','Hexfront','#cfdccd','#184c39'],
['Signal Leak','An arcade survival game with stackable weapon upgrades.','Godot 4','Pick upgrades between waves and watch how they interact. A projectile can split, bounce and home in on enemies. The game also generates its own sound effects and keeps scores locally.','signal-leak','#222127','#ff6236'],
['LogLens Lite','A command-line tool that turns logs into incident reports.','Python','Scan application logs and choose a Markdown summary for people or JSON for the next step in an automated workflow.','Loglens-Lite','#d4e1fc','#264baf']];
document.querySelector('#list').innerHTML=works.map(([name,desc,tech,detail,repo,bg,fg],i)=>{
let art='';
for(let j=0;j<28;j++)art+=[
'<ellipse rx="39" ry="'+(j%2?39:14)+'" transform="rotate('+j*6.43+')"/>',
'<rect x="-29" y="-29" width="58" height="58" transform="rotate('+j*4+') scale('+(1-j*.032)+')"/>',
'<path d="M-90 '+(j*3-42)+'q50 29 90 0t90 0"/>'][i];
return '<details><summary><svg aria-hidden="true" viewBox="-90 -50 180 100" style="background:'+bg+'" fill="none" stroke="'+fg+'">'+art+'</svg><div><h3>'+name+'</h3><p>'+desc+'</p></div><small>'+tech+'</small></summary><div class="info"><p>'+detail+'</p><a href="'+('https://github.com/mrinsertcoin/'+repo)+'">'+'View repository ↗'+'</a></div></details>'
}).join('');
const entries=[...document.querySelectorAll('details')];
function openProject(){
 const n=['#hexfront','#signal-leak','#loglens-lite'].indexOf(location.hash);
 if(n>=0){entries[n].open=true;entries[n].scrollIntoView()}
}
openProject();window.addEventListener('hashchange',openProject);

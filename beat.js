(()=>{
'use strict';
const $=id=>document.getElementById(id);
const sounds=[['Deep kick','Punch','Drive','Rumble'],['Conga','Tom','Bongo','Djembe'],['Clap','Snare','Rim','Snap'],['Closed hat','Open hat','Shaker','Ride'],['Wood','Bell','Clave','Agogô'],['Sub','Acid','Dub stab','Reese']];
sounds.forEach((list,r)=>list.push(...voiceBank.names[r]));
// 1 = ghost, 2 = normal, 3 = accent. Each kit gets a second bar with a turnaround.
const kits=[
 [142,14,[0,0,0,2,0,0],['3000200020002000','0003002100020102','0000200000002000','0130012001300121','0020000100200000','0020000000200010'],['0003002101020123','0020000100200201']],
 [145,6,[2,1,1,0,1,1],['3000200020002000','0000000200000012','0000300000002000','0020003000200030','0001000000200000','0200013020010200'],['0000000200102012','0001000000200020']],
 [128,23,[0,2,2,1,2,2],['3000200020002000','0002000000200001','0000100000002000','0020002000200020','0000000200000100','0020000000010000'],['0002001000200002','0001000200000200']],
 [138,0,[0,1,0,0,0,0],['2000200020002000','0002002000020200','0000200000002000','0020002020200020','0000000000000000','0000000000000000'],['0002002000020201','0000000000000000']],
 [145,18,[1,3,3,3,3,3],['3000200020002000','0021003001020012','0000300100003000','0131012001310121','2002000100200100','0020002000100020'],['0021003001020132','2002000100100201']],
 [139,21,[3,0,2,2,3,0],['3000200020002000','2001020010300102','0000200000002000','1021013010210130','0020000200002000','0020010000200010'],['0010300102001020','0200002000020000']]
,
 [140,9,[4,6,7,8,8,7],['3000200020002000','0002001000010020','0000200000002000','0020002000200120','2000000000100000','0020002000020020'],['0002001010010021','0000002000000010']],
 [145,19,[7,4,6,4,9,0],['3000200020002000','0021003001020012','0000200100002000','0120012001200121','2001002000100200','0002002000020020'],['0021003001120023','0002001000201002']],
 [143,8,[8,8,5,7,6,4],['3000200020002000','0001002000000010','0000200000002000','0020002000200020','0002000000100000','0020000000000100'],['0010002000010021','0000001000000200']],
 [164,5,[5,5,4,6,4,3],['3000002000200000','0001000001000012','0000300101003001','2021202120212021','0020000000020000','0020000020000200'],['0001002001010012','0010000100020001']]
];
const night=document.createElement('optgroup');night.label='Night shift · Engine cuts';
pressings.forEach(([name])=>{kits.push(kits[0]);night.append(new Option(name,name))});
$('preset').append(night);
const controls=[['tempo','Tempo',100,165,' BPM'],['swing','Swing',0,50,'%'],['tone','Filter',0,100,'%'],['echo','Delay',0,100,'%'],['vol','Volume',0,100,'%']];
const lanes=['Kick','Drum','Backbeat','Hi-hat','Percussion','Bass'];
const key='lf-studio-2',clone=x=>JSON.parse(JSON.stringify(x));
let library={selected:10,patches:{}},s,history=[],brush=2,page=0,paint=null;
let pro,graph;
let songRun=null,arranger,matrix,barIndex=0,anchor=0,beatLength=1;
function clock(t=0){
 return timer&&audio?Math.max(0,barIndex+(audio.currentTime-anchor)/beatLength):t*s.tempo/240
}
const instruments=new Map(),eachEngine=fn=>instruments.forEach(fn),previewing=()=>Array.from(instruments.values()).some(i=>i.audible());
let audio,master,noise,timer,next,step,run=0,channels,filter,delay,wet,scope,raf;
try{const data=readStudioJSON(localStorage.getItem(key));if(data?.patches&&kits[data.selected])library=data}catch{}
function factory(id){
 if(id>=10)return pack30(id-10,factory(0));
 const [tempo,swing,voices,rows,fill]=kits[id],a=rows.map(row=>Array.from(row,Number)),b=clone(a);
 b[1]=Array.from(fill[0],Number);b[4]=Array.from(fill[1],Number);
 if(id!==3){b[3][15]=2;b[2][14]=1;b[5][15]=id===2?2:1}
 return {tempo,swing,tone:100,echo:id===2?42:19,vol:65,mode:0,notes:[a,b],
 tracks:voices.map((voice,r)=>({voice,mute:false,solo:false,level:[90,86,75,78,66,79][r],pan:[0,-15,4,14,24,0][r],send:[0,31,22,12,43,12][r]}))}
}
function save(){
 if(window.inShard||origin||songRun)return;
 arranger?.persist();
 if(sceneName)library.draft={name:sceneName,patch:s};
 else{delete library.draft;library.patches[library.selected]=s}
 try{localStorage.setItem(key,JSON.stringify(library))}catch{}
}
function snapshot(){
 history.push({patch:clone(s),name:sceneName,slot:playingSlot,live:baseMotion||readMotion()});if(history.length>50)history.shift();$('undo').disabled=false
}
function button(parent,label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;parent.append(b);return b
}
function range(parent,title,min,max,suffix,read,write,id){
 const label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');
 label.textContent=title;input.type='range';input.min=min;input.max=max;
 if(id)input.id=id;
 input.setAttribute('aria-label',title);
 label.append(out);
 label.append(input);parent.append(label);
 function sync(){
  const v=read(),text=title==='Pan'?(v===0?'C':Math.abs(v)+(v<0?' L':' R')):v+suffix;
  input.value=v;input.style.setProperty('--fill',100*(v-min)/(max-min)+'%');out.value=text;
  input.title=title+' '+text;input.setAttribute('aria-valuetext',text)
 }
 let changing=false;
 input.oninput=()=>{if(!changing)snapshot();changing=true;write(+input.value);sync();mix()};
 input.onchange=()=>{changing=false;save();if(id==='tempo')arranger?.duration()};
 return {sync,input}
}
const globalKnobs=controls.map(([id,title,lo,hi,unit])=>range(document.querySelector('#beat .mix'),title,lo,hi,unit,()=>s[id],v=>s[id]=v,id));
const tracks=sounds.map((names,r)=>{
 const track=document.createElement('div'),select=document.createElement('select'),strip=document.createElement('div'),name=document.createElement('strong');
 track.className='track';strip.className='strip';strip.append(name);
 $('grid').append(track);$('mixer').append(strip);
 const mute=button(track,'',()=>{snapshot();s.tracks[r].mute=!s.tracks[r].mute;sync()});
 const knobs=['level','pan','send'].map((k,j)=>range(strip,['Level','Pan','Delay'][j],j===1?-100:0,100,'%',()=>s.tracks[r][k],v=>s.tracks[r][k]=v));
 const solo=button(strip,'Solo',()=>{snapshot();s.focus=null;s.tracks[r].solo=!s.tracks[r].solo;sync()});
 names.forEach(n=>select.add(new Option(n,n)));track.append(select);
 select.setAttribute('aria-label',lanes[r]+' sound');
 select.onchange=()=>{snapshot();family=r;if(!r&&s.kick)s.kick.on=false;s.tracks[r].voice=select.selectedIndex;delete s.tracks[r].forge;sync();audition(r,0,2)};
 const pads=Array.from({length:16},(_,i)=>{
 const pad=button($('grid'),'',e=>{if(!e.detail){snapshot();setPad(r,i,padValue(r,i));save()}});
 pad.className='pad'+(Math.floor(i/4)%2?' alt':'');pad.dataset.row=r;pad.dataset.col=i;
 pad.onpointerdown=e=>{
  if(e.button!==0||paint)return;
  e.preventDefault();pad.setPointerCapture(e.pointerId);snapshot();
  paint={id:e.pointerId,page,row:r,col:i,value:padValue(r,i)};
  setPad(r,i,paint.value)
 };
 pad.onpointermove=e=>{
  if(!paint||paint.id!==e.pointerId)return;
  const target=document.elementFromPoint(e.clientX,e.clientY);
  if(target?.classList.contains('pad')){
   const row=+target.dataset.row,col=+target.dataset.col;
   if(paint.row===row){
    for(let k=Math.min(col,paint.col)+1;k<Math.max(col,paint.col);k++)setPad(row,k,paint.value)
   }
   setPad(row,col,paint.value);paint.row=row;paint.col=col
  }
 };
 pad.onlostpointercapture=()=>{paint=null;save()};return pad
 });
 return {track,select,mute,solo,knobs,pads,name}
});
function padValue(r,i){
 const val=s.notes[page][r][i];
 return deck.classList.contains('simple')?(val?0:2):(val===brush?0:brush)
}
function setPad(r,i,v){
 const bar=paint?.page??page;
 if(s.notes[bar][r][i]===v)return;
 s.notes[bar][r][i]=v;if(!v&&s.tracks[r].melody)s.tracks[r].melody[bar][i]=null;renderPad(r,i);
 if(v)audition(r,i,v)
}
function renderPad(r,i){
 const pad=tracks[r].pads[i],v=s.notes[page][r][i];
 const d=degreeAt(r,page,i);
 pad.textContent=v&&d!==null?shift(scaleFor(r)[d]):'';
 pad.dataset.level=v;pad.ariaPressed=String(!!v);
 pad.setAttribute('aria-label',tracks[r].select.value+' step '+(i+1)+', '+['off','ghost','hit','accent'][v]+(pad.textContent?', '+pad.textContent+' semitones':''))
}
function audible(r){return !s.focus&&!s.tracks[r].mute&&(!s.tracks.some(t=>t.solo)||s.tracks[r].solo)}
function showPage(n){
 page=n;drawNotes();
 [...$('bars').children].forEach((b,i)=>b.classList.toggle('current',s.mode===2&&i===page));
 tracks.forEach(({pads},r)=>pads.forEach((_,i)=>renderPad(r,i)));
 $('position').textContent='AB'[page]+' · 01'
}
function sync(){
 pro?.refresh();desk.refresh();showKick();showMotion();eachEngine(i=>i.sync());matrix?.sync();
 tracks.forEach(({pads,select,solo,mute,name,knobs,track},r)=>{
  const t=s.tracks[r];select.selectedIndex=t.voice;name.textContent=!r&&s.kick?.on?"Custom kick":t.forge?"Forge slice":select.value;
  mute.ariaPressed=String(t.mute);solo.ariaPressed=String(t.solo);
  mute.title=(t.mute?'Unmute ':'Mute ')+select.value;mute.setAttribute('aria-label',mute.title);
  solo.setAttribute('aria-label','Solo '+name.textContent);
  mute.innerHTML='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 7h3l5-4v14l-5-4H2Z"/><path d="'+(t.mute?'M13 8l5 5m0-5-5 5':'M13 7q3 3 0 6m3-9q5 6 0 12')+'"/></svg>';
  knobs.forEach(({sync,input},j)=>{sync();input.setAttribute('aria-label',select.value+' '+['level','pan','delay send'][j])});
  pads.forEach(p=>p.classList.toggle('quiet',!audible(r)));
  track.classList.toggle('quiet',!audible(r)&&!t.mute)
 });
 globalKnobs.forEach(k=>k.sync());
 [...$('bars').children].forEach((b,i)=>b.ariaPressed=String(s.mode===i));
 $('undo').disabled=!history.length;
 showPage(s.mode===2?page:s.mode);updateDeck();mix();save();warm()
}
[...$('brush').children].forEach((b,i)=>{b.onclick=()=>{
 brush=(i+1)%4;for(const btn of $('brush').children)btn.ariaPressed=String(btn===b)
}});
$('brush').children[1].click();
[...$('bars').children].forEach((b,i)=>b.onclick=()=>{snapshot();s.mode=i;sync()});
$('undo').onclick=()=>{if(history.length){resetPerformance();const before=history.pop();s=before.patch;playingSlot=before.slot;setSceneName(before.name);applyMotion(before.live);showSlots();sync();message('Undid the last edit.')}};
$('reset').onclick=()=>{snapshot();resetPerformance();evolving=false;releaseRoll();endBuild();setXY(1,0);s=factory(library.selected);page=0;fx.forEach(b=>b.ariaPressed="false");applyFX();sync()};
$('preset').selectedIndex=library.selected;
$('preset').onchange=()=>{
 const index=$('preset').selectedIndex;
 resetPerformance();
 setSceneName('');$('preset').selectedIndex=index;
 evolving=false;barsPlayed=0;
 origin=null;dna.value=0;
 library.selected=$('preset').selectedIndex;history=[];page=0;
 s=library.patches[library.selected]||factory(library.selected);sync()
};
const deck=$('beat'),rolls=[...$('repeatKeys').children];
let motionDials=[];
let evolving=false,barsPlayed=0,build=-1,xyX=1,xyY=0,toneFX,room,highFX,roller,holding=-1,holdStart=0;
let family=0;
const familySelect=$('instrument');
['Kicks','Drums','Backbeats','Hats & texture','Bells & wood','Bass & alien'].forEach(n=>familySelect.add(new Option(n)));
familySelect.onchange=()=>{family=familySelect.selectedIndex;refreshBank()};
const tune=range($('tuning'),'Tune',-12,12,' st',()=>s.tracks[family].tune||0,v=>{s.tracks[family].tune=v;refreshNote()});
const pitchFor=(r,d=null)=>2**(((s.transpose||0)+(s.tracks[r].tune||0)+(d===null?0:scaleFor(r)[d]))/12);
const baseHz=[49,55,49,46,36.71,41.2,46.25,43.65,32.7,49,43.65,49,32.7,55];
function refreshNote(){
 const v=s.tracks[family].voice;
 if(!family&&s.kick?.on){$('soundNote').textContent='Custom kick · '+(s.kick.values[0]*pitchFor(0)).toFixed(1)+' Hz · Pick a sample to switch';return}
 $('soundNote').textContent=sounds[family][v]+(family===0?' · '+(baseHz[v]*pitchFor(0)).toFixed(1)+' Hz':' · '+lanes[family])
}
function listen(){
 init();wake(2.5);
 hit(family,s.tracks[family].voice,audio.currentTime+.01,0,2,1,true)
}
$('listen').onclick=listen;
const choices=sounds[0].map((_,v)=>button($('voices'),'',()=>{
 if(s.tracks[family].voice!==v||(!family&&s.kick?.on)){snapshot();if(!family&&s.kick)s.kick.on=false;s.tracks[family].voice=v;sync()}
 if(!timer)listen()
}));
function refreshBank(){
 familySelect.selectedIndex=family;tune.sync();refreshNote();
 choices.forEach((b,v)=>{
  b.textContent=sounds[family][v];b.ariaPressed=String(s.tracks[family].voice===v&&(family!==0||!s.kick?.on));
  b.title=family===0?baseHz[v]+' Hz at neutral tuning':b.textContent
 })
}
// Store scale degrees per track and bar. A missing degree keeps the original voice's phrasing.
const scales=[
 [0,2,3,5,7,8,10,12],[0,1,3,5,7,8,10,12],[0,2,3,5,7,8,11,12],
 [0,2,4,5,7,9,11,12],[0,2,3,5,7,9,10,12],[0,1,3,5,6,8,10,12]
];
let lane=5,half=0,stroke=null;
const smallRoll=matchMedia('(max-width:680px)');
const degreeAt=(r,bar,i)=>s.tracks[r].melody?.[bar]?.[i]??null;
const scaleFor=r=>scales[s.tracks[r].scale||0];
const shift=(n)=>n>0?'+'+n:String(n);
function melody(r){
 return s.tracks[r].melody??=[Array(16).fill(null),Array(16).fill(null)]
}
const masterPitch=range($('pitchStrip'),'Master',-12,12,' st',()=>s.transpose||0,v=>{s.transpose=v;refreshNote()},'transpose');
const samplePitch=['Conga roll','Dub chord','Laser','Air rise','Skin rush','Temple','Doppler','Ghost IV'].map((name,i)=>
 range($('pitchStrip'),name,-12,12,' st',()=>s.sampleTuning?.[i]||0,v=>{s.sampleTuning=Array.from({length:8},(_,j)=>j===i?v:s.sampleTuning?.[j]||0)}));
const laneTune=range($('noteRoot'),'Track',-12,12,' st',()=>s.tracks[lane].tune||0,v=>{s.tracks[lane].tune=v;tune.sync();refreshNote()});
$('flatPitch').onclick=()=>{
 snapshot();s.transpose=0;s.sampleTuning=Array(8).fill(0);s.tracks.forEach(t=>t.tune=0);sync()
};
const laneMenu=$('noteLane'),scaleMenu=$('noteScale'),roll=$('noteRoll');
lanes.forEach(name=>laneMenu.add(new Option(name)));
laneMenu.onchange=()=>{lane=laneMenu.selectedIndex;drawNotes()};
scaleMenu.onchange=()=>{snapshot();s.tracks[lane].scale=scaleMenu.selectedIndex;sync()};
$('riff').onclick=()=>{
 snapshot();
 const row=s.notes[page][lane],line=melody(lane)[page];
 const motif=[0,2+Math.floor(Math.random()*3),Math.random()<.5?7:4,Math.random()<.5?1:6];
 if(row.filter(Boolean).length===1)motif[0]=1+Math.floor(Math.random()*7);
 let j=0;
 if(!row.some(Boolean))for(const i of [2,5,7,10,14])row[i]=2;
 row.forEach((v,i)=>line[i]=v?motif[j++%4]:null);
 sync()
};
$('plain').onclick=()=>{snapshot();melody(lane)[page].fill(null);sync()};
[...$('halves').children].forEach((b,i)=>b.onclick=()=>{half=i;drawNotes()});
smallRoll.addEventListener('change',()=>{if(s)drawNotes()});
let rollLayout='',cells=[],heads=[],playingColumn=-1;
function drawNotes(){
 if(deck.dataset.mode!=='notes')return;
 laneMenu.selectedIndex=lane;scaleMenu.selectedIndex=s.tracks[lane].scale||0;laneTune.sync();
 laneMenu.querySelectorAll('option').forEach((o,r)=>o.textContent=lanes[r]+' · '+sounds[r][s.tracks[r].voice]);
 const count=smallRoll.matches?8:16,start=count===8?half*8:0;
 [...$('halves').children].forEach((b,i)=>b.ariaPressed=String(i===half));
 $('editBar').textContent='Bar '+'AB'[page];
 const layout=[lane,scaleMenu.selectedIndex,count,start].join('/');
 if(rollLayout!==layout){
  rollLayout=layout;roll.replaceChildren();cells=[];heads=[];
  const label=text=>{const el=document.createElement('span');el.textContent=text;roll.append(el);return el};
  label('ST');
  for(let i=start;i<start+count;i++)heads[i]=label(String(i+1).padStart(2,'0'));
  for(let d=7;d>=0;d--){
   const steps=shift(scaleFor(lane)[d]);
   label(steps);
   for(let i=start;i<start+count;i++){
    const b=button(roll,'',e=>{
     if(e.detail||stroke)return;
     snapshot();writeDegree(i,d,degreeAt(lane,page,i)===d&&s.notes[page][lane][i]?0:brush);save()
    });
    b.dataset.step=i;b.dataset.degree=d;
    b.setAttribute('aria-label',lanes[lane]+' step '+(i+1)+', '+steps+' semitones');
    if(i%4===0)b.classList.add('downbeat');
    if(!d)b.classList.add('base');
    (cells[i]??=[])[d]=b
   }
  }
 }
 cells.forEach((_,i)=>paintColumn(i))
}
function paintColumn(i){
 const level=s.notes[page][lane][i],d=degreeAt(lane,page,i);
 cells[i]?.forEach((b,n)=>{
  const enabled=level>0&&n===(d??0);
  b.ariaPressed=String(enabled);b.dataset.level=enabled?level:0;
  b.classList.toggle('natural',enabled&&d===null)
 })
}
function writeDegree(i,d,v){
 const line=melody(lane)[page];
 line[i]=v?d:null;s.notes[page][lane][i]=v;
 renderPad(lane,i);paintColumn(i);
 if(v&&!timer){
  init();wake(3);hit(lane,s.tracks[lane].voice,audio.currentTime+.012,i,v,1,true,d)
 }
}
roll.onpointerdown=e=>{
 const b=e.target.closest('button');
 if(!b||stroke||e.button!==0)return;
 e.preventDefault();roll.setPointerCapture(e.pointerId);snapshot();
 const i=+b.dataset.step,d=+b.dataset.degree;
 stroke={id:e.pointerId,i,d,v:degreeAt(lane,page,i)===d&&s.notes[page][lane][i]?0:brush};
 writeDegree(i,d,stroke.v)
};
roll.onpointermove=e=>{
 if(stroke?.id!==e.pointerId)return;
 const b=document.elementFromPoint(e.clientX,e.clientY);
 if(!b||b.parentElement!==roll||!b.dataset.step)return;
 const i=+b.dataset.step,d=+b.dataset.degree;
 if(i===stroke.i&&d===stroke.d)return;
 const delta=i-stroke.i;
 for(let j=1;j<Math.abs(delta);j++)writeDegree(stroke.i+j*Math.sign(delta),Math.round(stroke.d+(d-stroke.d)*j/Math.abs(delta)),stroke.v);
 writeDegree(i,d,stroke.v);stroke.i=i;stroke.d=d
};
roll.onlostpointercapture=()=>{stroke=null;save()};
function cursor(col){
 for(const i of [playingColumn,col]){
  heads[i]?.classList.toggle('playing',i===col);
  cells[i]?.forEach(b=>b.classList.toggle('playing',i===col))
 }
 playingColumn=col
}

const locks=lanes.map((label,r)=>button($('locks'),label,()=>{
 snapshot();s.tracks[r].lock=!s.tracks[r].lock;sync();
 message(s.tracks[r].lock?label+' locked. Its rhythm and sound will stay in place.':label+' unlocked.')
}));
function message(text){$('genMessage').textContent=text}
// Each workspace owns a short tool list. New editors can register here without
// expanding the transport. A module uses <id>Btn + <id>Panel in the rack.
// Future homes: Pattern / arranger, Sound / sampler, Perform / MIDI, Mix / stems.
// Keep dense editors separate from the shared controls. A fifth tool should
// trigger a layout review on small screens rather than shrinking the targets.
const spaces={
 pattern:{label:'Pattern',icon:'M2 4h4v4H2zM10 4h4v4h-4zM18 4h4v4h-4zM2 12h4v4H2zM10 12h4v4h-4zM18 12h4v4h-4z',
  tools:{edit:'Steps',notes:'Notes',generate:'Generate',dna:'DNA Morph',poly:'Cycles'}},
 sound:{label:'Sound',icon:'M2 10h3l2-6 4 13 3-14 3 10 2-3h3',
  tools:{sounds:'Instruments',kick:'Kick',rum:'Rumble',punch:'Kick motion',hats:'Highs',low:'Sub',forge:'Forge'}},
 engines:{label:'Engines',icon:'M20 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M3 11C-6 24 31 4 21 6',tools:{exo:'Exosphere',abyss:'Abyss',rift:'Rift',...Object.fromEntries(Object.entries(foundry).map(([k,v])=>[k,v.name])),matrix:'Matrix'}},
 perform:{label:'Perform',icon:'M3 2h7v7H3zM14 2h7v7h-7zM3 13h7v5H3zM14 13h7v5h-7z',
  tools:{perform:'XY pad',scene:'Scenes',auto:'Automation',stage:'Stage'}},
 song:{label:'Song',icon:'M2 3h7v5H2zM11 3h11v5H11zM2 12h13v5H2zM17 12h5v5h-5z',tools:{arrange:'Arrange',timeline:'Timeline',vault:'Vault'}},
 mix:{label:'Mix',icon:'M5 2v16M12 2v16M19 2v16M2 6h6M9 14h6M16 8h6',
  tools:{mix:'Tracks',layers:'Layers',master:'Master',rackFX:'FX rack',spatial:'Spatial',stems:'Stems'}}
};
const nav=deck.querySelector('.deck-tabs'),toolbar=deck.querySelector('.unitButtons');
const modulesUI=new Map();
const picker=document.createElement('select');
picker.setAttribute('aria-label','Engine');
for(const [key,name] of Object.entries(spaces.engines.tools)){
 if(key!=='matrix')picker.add(new Option(name,key))
}
picker.onchange=()=>choose('engines',picker.value);
toolbar.prepend(picker);
let currentSpace='pattern';
for(const [id,space] of Object.entries(spaces)){
 space.last=Object.keys(space.tools)[0];
 space.tab=button(nav,space.label,()=>choose(id,space.last));
 space.tab.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 20"><path d="'+space.icon+'"/></svg>'+space.label;
 space.tab.dataset.space=id;
 for(const [name,title] of Object.entries(space.tools)){
  const panel=$(name+'Panel'),btn=$(name+'Btn')||document.createElement('button');
  btn.textContent=title;btn.dataset.tool=name;btn.onclick=()=>choose(id,name==="matrix"&&deck.dataset.mode==="matrix"?picker.value:name);
  toolbar.append(btn);modulesUI.set(name,{id,btn,panel})
 }
}
function choose(id,name){
 if(songRun&&name!=='arrange')stop();
 if(origin&&name!=='dna')endDNA(false);
 if(name==='dna'&&deck.dataset.mode!=='dna'){queued=-1;releaseMotion();showSlots();showMotion()}
 currentSpace=id;spaces[id].last=name;
 mode(name);
 if(id==='song')arranger.show(name);
 if(name==='kick')showKick();
 if(name==='sounds')refreshBank();
 if(name==='mix')tracks[0].name.textContent=s.kick?.on?'Custom kick':tracks[0].select.value;
 if(name==='scene'){confirmSlot=-1;action='';showSlots(queued>=0?'Scene '+(queued+1)+' on the next bar.':'Tap an empty slot to save. Tap a saved slot to launch.')}
 if(name==='auto')showMotion();
 if(deck.classList.contains('expanded'))deck.scrollTop=0
}
function mode(name){
 if(name==='matrix')matrix?.sync();
 if(name==='layers')desk.refresh();
 eachEngine((i,key)=>{if(name!==key)i.endPreview()});
 const simple=deck.classList.contains('simple'),id=simple?'pattern':currentSpace;
 deck.dataset.mode=name;pro?.show(name);deck.dataset.workspace=id;
 for(const [key,space] of Object.entries(spaces))space.tab.ariaPressed=String(key===id);
 toolbar.hidden=Object.keys(spaces[id].tools).length===1;
 for(const [key,{id:owner,btn,panel}] of modulesUI){
  btn.hidden=owner!==id||(id==='engines'&&key!=='matrix');btn.ariaPressed=String(key===name);
  if(panel){panel.hidden=key!==name;btn.ariaExpanded=String(!panel.hidden)}
 }
 picker.hidden=id!=='engines';
 if(id==='engines'){
  if(name!=='matrix')picker.value=name;
  picker.disabled=false
 }
 $('notes').hidden=name!=='notes';
 if(name==='notes'&&s)drawNotes();
 $('bank').hidden=name!=='sounds';
 $('perform').hidden=name!=='perform'&&name!=='auto';
 $('generate').hidden=name!=='generate';
 $('mixer').hidden=name!=='mix';
 if(name!=='notes')cursor(-1);
 if(name!=='perform')releaseRoll()
}
mode('edit');
[...$('complexity').children].forEach((btn,i)=>btn.onclick=()=>{
 const simple=i===0;
 if(deck.classList.contains('simple')===simple)return;
 if(songRun)stop();
 deck.classList.toggle('simple',simple);
 for(const b of $('complexity').children)b.ariaPressed=String(b===btn);
 if(simple)mode(deck.classList.contains('blending')?'dna':'edit');
 else choose(currentSpace,spaces[currentSpace].last);
 deck.scrollTop=0
});
function updateDeck(){
 rackUI();
 refreshBank();masterPitch.sync();samplePitch.forEach(k=>k.sync());drawNotes();
 locks.forEach((b,r)=>{b.ariaPressed=String(!!s.tracks[r].lock);b.title='Protect '+sounds[r][s.tracks[r].voice]});
 const all=s.tracks.every(t=>t.lock);
 $('createBeat').disabled=$('vary').disabled=$('evolve').disabled=all;
 if(all)evolving=false;
 $('evolve').ariaPressed=String(evolving);
 $('feel').ariaPressed=String(!!s.human);
 $('styleKit').selectedIndex=s.style??[1,3,2,0,0,1,2,1,6,5][library.selected]
}
$('styleKit').onchange=()=>{s.style=$('styleKit').selectedIndex;save()};
$('createBeat').onclick=()=>{
 snapshot();grooveEngine.generate(s,$('styleKit').selectedIndex);
 s.mode=2;page=0;sync();message('New A + B groove. Your tempo stays the same. Undo restores the previous beat.')
};
$('vary').onclick=()=>{snapshot();grooveEngine.mutate(s);sync();message('Changed unlocked rhythms in A and B. Undo to go back.')};
$('feel').onclick=()=>{
 snapshot();s.human=!s.human;sync();
 message(s.human?'Small timing and velocity changes on unlocked tracks. The kick stays on the grid.':'Humanize off. Back to the programmed hits.')
};
$('evolve').onclick=()=>{
 evolving=!evolving;barsPlayed=0;updateDeck();
 message(evolving?'Evolve is on. One unlocked track changes every eight bars.':'Evolve off. Current notes kept.')
};
function evolveBar(){
 if(!evolving)return;
 if(barsPlayed===8&&!paint&&!stroke){
  snapshot();grooveEngine.mutate(s,true);sync();barsPlayed=0;
  message('One track evolved. Undo to restore it.')
 }
 barsPlayed=Math.min(8,barsPlayed+1)
}
function expanded(active){
 const was=deck.classList.contains('expanded');
 deck.classList.toggle('expanded',active);
 document.documentElement.classList.toggle('deck-open',active);
 $('expand').querySelector('span').textContent=active?'Exit':'Fullscreen';
 $('expand').setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');
 for(const el of document.querySelectorAll('header,main>section:not(#studio),footer,#studio>.heading,#studio>p'))el.inert=active;
 if(was!==active){deck.scrollTop=0;$('expand').focus({preventScroll:true})}
}
function toggleFull(){
 if(deck.classList.contains('expanded')){
  if(document.fullscreenElement===deck)document.exitFullscreen().catch(()=>expanded(false));
  else expanded(false)
 }else{
  expanded(true);
  if(document.fullscreenEnabled&&deck.requestFullscreen)deck.requestFullscreen().catch(()=>{})
 }
}
$('expand').onclick=toggleFull;
document.addEventListener('fullscreenchange',()=>expanded(document.fullscreenElement===deck));
$('helpKeys').onclick=()=>{
 $('keyGuide').hidden=!$('keyGuide').hidden;
 $('helpKeys').setAttribute('aria-expanded',String(!$('keyGuide').hidden))
};
function liveChain(context,limiter){
 const input=context.createGain(),dry=context.createGain();
 highFX=context.createBiquadFilter();highFX.type='highpass';highFX.frequency.value=12;
 highFX.Q.value=.7;
 toneFX=context.createBiquadFilter();toneFX.type='lowpass';toneFX.Q.value=.7;
 const convolver=context.createConvolver(),length=Math.floor(context.sampleRate*1.85);
 const impulse=context.createBuffer(2,length,context.sampleRate);
 for(let ch=0;ch<2;ch++){
  const data=impulse.getChannelData(ch);
  for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length)**3
 }
 convolver.buffer=impulse;
 const damp=context.createBiquadFilter();damp.type='highpass';damp.frequency.value=290;
 room=context.createGain();room.gain.value=0;
 gate.connect(dry).connect(input);input.connect(toneFX).connect(highFX).connect(limiter);
 toneFX.connect(damp).connect(convolver).connect(room).connect(highFX);setXY(xyX,xyY);
 if(context.audioWorklet)context.audioWorklet.addModule('roll.js').then(()=>{
  if(audio!==context)return;
  roller=new AudioWorkletNode(context,'lf-roll',{outputChannelCount:[2]});
  const blend=context.createGain();blend.gain.value=0;
  gate.connect(roller).connect(blend).connect(input);
  dry.gain.setTargetAtTime(0,context.currentTime,.005);
  blend.gain.setTargetAtTime(1,context.currentTime,.005);
  if(holding>=0)roller.port.postMessage(240/s.tempo/(2<<holding))
 }).catch(()=>{roller=null})
}
function setXY(x,y,at=audio?.currentTime){
 xyX=Math.min(1,Math.max(0,x));xyY=Math.min(1,Math.max(0,y));
 const hz=140*Math.pow(140,xyX),pad=$('xy');
 pad.style.setProperty('--x',xyX*100+'%');pad.style.setProperty('--y',(1-xyY)*100+'%');
 $('xyValue').value=(hz>1000?(hz/1000).toFixed(1)+' kHz':Math.round(hz)+' Hz')+' / '+Math.round(xyY*100)+'%';
 motionDials.forEach(d=>d.sync());
 if(audio&&toneFX){
  toneFX.frequency.setTargetAtTime(hz,at,.014);
  room.gain.setTargetAtTime(xyY*1.45,at,.02)
 }
}
function gesture(e){
 const box=$('xy').getBoundingClientRect();
 setXY((e.clientX-box.x)/box.width,1-(e.clientY-box.y)/box.height)
}
$('xy').onpointerdown=e=>{$('xy').setPointerCapture(e.pointerId);gesture(e)};
$('xy').onpointermove=e=>{if($('xy').hasPointerCapture(e.pointerId))gesture(e)};
$('neutral').onclick=()=>setXY(1,0);setXY(1,0);
function holdRoll(i){
 if(!timer)$('play').click();
 releaseRoll();holding=i;holdStart=step;rolls[i].classList.add('held');
 roller?.port.postMessage(240/s.tempo/(2<<i))
}
function releaseRoll(){
 if(holding<0)return;
 rolls[holding].classList.remove('held');holding=-1;roller?.port.postMessage(0)
}
rolls.forEach((b,i)=>{
 b.onpointerdown=e=>{if(e.button!==0)return;b.setPointerCapture(e.pointerId);holdRoll(i)};
 b.onlostpointercapture=()=>{if(holding===i)releaseRoll()};
 b.oncontextmenu=e=>e.preventDefault();
 b.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)holdRoll(i)}};
 b.onkeyup=e=>{if(['Enter',' '].includes(e.key))releaseRoll()};
 b.onblur=()=>{if(holding===i)releaseRoll()}
});
function endBuild(){
 build=-1;$('rise').ariaPressed='false';$('rise').textContent='Build ↑';
 if(audio&&highFX){highFX.frequency.cancelScheduledValues(audio.currentTime);highFX.frequency.setTargetAtTime(12,audio.currentTime,.015)}
}
$('rise').onclick=()=>{
 if(build>=0)return endBuild();
 if(!timer)$('play').click();
 build=0;$('rise').ariaPressed='true'
};
$('drop').onclick=()=>{
 releaseRoll();endBuild();setXY(1,0);
 fx.forEach(b=>b.ariaPressed='false');applyFX();
 if(!timer)$('play').click()
};
function buildStep(t,dt){
 if(build<0)return;
 const amount=Math.min(1,++build/64);
 highFX.frequency.setTargetAtTime(12*64**amount,t,.026);
 $('rise').style.setProperty('--progress',amount*100+'%');
 $('rise').textContent=amount===1?'Ready ↓':'Build '+Math.ceil(build/16)+'/4';
 const divisor=amount<=.25?4:amount<=.5?2:1;
 if((build-1)%divisor===0&&audible(2)){
  hit(2,1,t,build,1,.28+.66*amount);
  if(amount>.875)hit(2,1,t+dt/2,build,1,.5)
 }
 if(build>64)build=64
}
window.addEventListener('blur',releaseRoll);
window.addEventListener('keyup',e=>{if(holding>=0&&e.key.toLowerCase()==='qwer'[holding])releaseRoll()});
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if($('projectDesk').open)return;
 if(k==='escape'&&deck.classList.contains('expanded')){toggleFull();return}
 if(!deck.contains(document.activeElement)&&!deck.classList.contains('expanded'))return;
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input,textarea')||e.defaultPrevented)return;
 if(k==='f'){e.preventDefault();if(!e.repeat)toggleFull();return}
 if(k===' '&&(!e.target.matches('button,a'))){e.preventDefault();if(!e.repeat)$('play').click();return}
 if(deck.dataset.workspace!=='perform')return;
 if(!$('perform').hidden&&(k.startsWith('arrow')||k==='home')){
  e.preventDefault();
  if(k==='home')setXY(1,0);
  else setXY(xyX+({arrowright:.05,arrowleft:-.05}[k]||0),xyY+({arrowup:.05,arrowdown:-.05}[k]||0));
  return
 }
 if(e.repeat)return;
 const i='qwer'.indexOf(k),j='zxcv'.indexOf(k);
 if(i>=0)holdRoll(i);
 else if(j>=0)pads[j].b.click();
 else if(/^[1-4]$/.test(k))fx[Number(k)-1].click();
 else if(k==='b')$('rise').click();
 else if(k==='d')$('drop').click()
});

let origin=null,rum=null,pulse=0;
const dna=$('dnaMix'),target=$('targetDNA'),defaults={on:false,amount:46,tail:53,grit:42,color:125};
const settings=()=>s.rumble||defaults;
const rumControls=[['amount','Depth',0,100,'%'],['tail','Decay',0,100,'%'],['grit','Drive',0,100,'%'],['color','Cutoff',65,250,' Hz']].map(([key,title,min,max,suffix])=>
 range($('rumRow'),title,min,max,suffix,()=>settings()[key],v=>{s.rumble={...settings(),[key]:v,on:true};powerUI()}));
function powerUI(){
 const active=settings().on;
 $('rumPower').ariaPressed=String(active);$('rumPower').textContent=active?'On':'Off';
 $('rumBtn').classList.toggle('enabled',active)
}
$('rumPower').onclick=()=>{snapshot();s.rumble={...settings(),on:!settings().on};powerUI();mix();save()};
function adjustRum(){
 if(!audio)return;
 const on=settings().on&&audible(0);
 if(!rum&&on)rum=lfEngines.rumble(audio,channels[0].level,graph.aux);
 rum?.adjust(settings(),s.tempo,on)
}
for(const opt of $('preset').options)target.add(new Option(opt.text,opt.index));
function rackUI(){
 deck.classList.toggle('blending',!!origin);
 powerUI();rumControls.forEach(k=>k.sync());
 const n=library.selected;
 $('fromDNA').textContent=$('preset').options[n].text;
 for(const o of target.options)o.disabled=o.index===n;
 if(target.selectedIndex===n)target.selectedIndex=n===0?8:0;
 $('keepDNA').disabled=$('cancelDNA').disabled=!origin;
 $('dnaPercent').textContent=dna.value+'%';
 $('dnaHint').textContent=origin?'Preview at '+s.tempo+' BPM · Keep replaces '+$('fromDNA').textContent+' · Undo available':'Choose a destination and move Blend. Tempo and locked tracks stay fixed.';
 for(const el of deck.querySelectorAll('#grid,.tools,#mixer,.mix,#bank,#generate,#notes,#rumPanel'))el.inert=!!origin;
 for(const id of ['undo','reset','rumBtn'])$(id).disabled=!!origin||(id==='undo'&&!history.length);
 $('dnaBtn').classList.toggle('enabled',!!origin)
}
function endDNA(keep){
 if(origin){
  const result=s;s=origin;origin=null;
  if(keep){snapshot();s=result}
 }
 dna.value=0;sync()
}
function blend(){
 if(+dna.value===0)return endDNA(false);
 if(!origin){origin=clone(s);evolving=false}
 s=lfEngines.morph(origin,library.patches[target.value]||factory(+target.value),dna.value/100);
 sync()
}
dna.oninput=blend;
target.onchange=()=>{if(origin)blend()};
$('cancelDNA').onclick=()=>endDNA(false);
$('keepDNA').onclick=()=>endDNA(true);
const bins=new Uint8Array(2048);
window.loopSignal=()=>{
 const data={playing:!!timer,name:$('preset').value,tempo:s.tempo,kick:0,bass:0,mid:0,high:0,blend:dna.value/100};
 if(!audio||(!timer&&!previewing()&&performance.now()>until))return data;
 scope.getByteFrequencyData(bins);
 const band=(lo,hi)=>{
  const a=Math.round(lo*4096/audio.sampleRate),b=Math.round(hi*4096/audio.sampleRate);
  let sum=0;for(let i=a;i<b;i++)sum+=bins[i]*bins[i];
  return Math.sqrt(sum/(b-a))/255
 };
 data.bass=band(32,150);data.mid=band(200,1900);data.high=band(3200,11000);
 data.kick=Math.exp(-Math.max(0,performance.now()-pulse)/140)*Math.min(1,data.bass*1.6);
 return matrix?.visual(data)||data
};
$('toVisual').onclick=async()=>{
 if(document.fullscreenElement===deck)await document.exitFullscreen().catch(()=>{});
 if(deck.classList.contains('expanded'))expanded(false);
 if(!timer)$('play').click();
 document.dispatchEvent(new Event('lfvisual'))
};

// Kick synthesis. Render a mono voice once per setting, then tune it like a bank sample.
const recipes=[[42,99,44,620,19,24],[51,171,31,380,58,50],[55,130,20,280,42,37],[45,224,55,480,88,84]];
const design=()=>s.kick?.values||recipes[0];
let kickBuffer,kickKey;
function printKick(rate,p){
 const [fund,sweep,fall,tail,click,drive]=p;
 const pcm=new Float32Array(Math.round(rate*tail/1000));
 let phase=0;
 for(let i=0;i<pcm.length;i++){
  const t=i/rate,u=i/pcm.length;
  phase+=2*Math.PI*(fund+sweep*Math.exp(-3500*t/fall))/rate;
  const body=Math.sin(phase)+.17*Math.sin(2*phase)*Math.exp(-14*t);
  const attack=Math.sin(2*Math.PI*(2800*t-9500*t*t))*Math.exp(-310*t)*click*.009;
  const env=Math.min(1,t*1200)*Math.exp(-3.9*u)*Math.min(1,(1-u)*30);
  pcm[i]=.82*Math.tanh((body+attack)*(1.12+drive*.042)*env)
 }
 return pcm
}
function customKick(){
 const key=design().join()+':'+audio.sampleRate;
 if(key!==kickKey){
  const pcm=printKick(audio.sampleRate,design());
  kickBuffer=audio.createBuffer(1,pcm.length,audio.sampleRate);kickBuffer.copyToChannel(pcm,0);kickKey=key
 }
 return kickBuffer
}
const designControls=[['Sub',32,80,' Hz'],['Sweep',0,300,' Hz'],['Fall',6,100,' ms'],['Tail',100,950,' ms'],['Punch',0,100,'%'],['Drive',0,100,'%']].map(([label,lo,hi,unit],i)=>
 range($('kickDials'),label,lo,hi,unit,()=>design()[i],v=>{
  const values=design().slice();values[i]=v;s.kick={on:true,values};showKick()
 }));
function showKick(){
 const enabled=!!s.kick?.on;
 $('kickPower').ariaPressed=String(enabled);$('kickPower').textContent=enabled?'On':'Off';
 $('kickBtn').classList.toggle('enabled',enabled);
 const recipe=recipes.findIndex(p=>p.join()===design().join());
 $('kickType').selectedIndex=recipe<0?4:recipe;
 designControls.forEach(k=>k.sync());
 if($('kickPanel').hidden)return;
 const ctx=$('kickTrace').getContext('2d'),pcm=printKick(12000,design());
 ctx.clearRect(0,0,1000,84);ctx.beginPath();
 for(let i=0;i<pcm.length;i+=2)ctx.lineTo(i/11.4,42-pcm[i]*47);
 ctx.lineTo(1000,42);ctx.strokeStyle=enabled?'#ff7848':'#adaeac';ctx.lineWidth=2;ctx.stroke()
}
$('kickPower').onclick=()=>{snapshot();s.kick={on:!s.kick?.on,values:design().slice()};showKick();save()};
$('kickType').onchange=()=>{snapshot();s.kick={on:true,values:recipes[$('kickType').selectedIndex].slice()};showKick();save();if(!timer)$('hearKick').click()};
$('hearKick').onclick=()=>{init();wake(2);hit(0,0,audio.currentTime+.01,0,3,1,true,null,true)};

// Automation records independent performance controls, leaving the pattern's mix intact.
let writing=null,baseMotion=null,autoIndex=0;
const readMotion=()=>[xyX,xyY,...fx.map((_,i)=>on(i))];
motionDials=['Filter','Reverb'].map((name,i)=>{
 const knob=range($('motionDials'),name,0,100,'%',()=>Math.round((i?xyY:xyX)*100),v=>i?setXY(xyX,v/100):setXY(v/100,xyY));
 knob.input.oninput=()=>{const v=knob.input.value/100;i?setXY(xyX,v):setXY(v,xyY)};
 knob.input.onchange=null;return knob
});
function applyMotion(frame,at){
 if(audio&&!at)for(const param of [toneFX.frequency,room.gain,cut.frequency,sendFX.gain,clean.gain,driven.gain])param.cancelScheduledValues(audio.currentTime);
 setXY(frame[0],frame[1],at);
 fx.forEach((b,i)=>b.ariaPressed=String(frame[i+2]));applyFX(at)
}
function releaseMotion(){
 if(baseMotion)applyMotion(baseMotion);
 baseMotion=null;autoIndex=0;writing=null;
 $('autoGraph').querySelector('.now')?.classList.remove('now')
}
function graphPoint(i,frame){
 const el=$('autoGraph').children[i];if(!el)return;
 el.style.setProperty('--f',frame[0]*100+'%');el.style.setProperty('--r',frame[1]*100+'%');
 el.style.borderTop=frame.slice(2).some(Boolean)?'3px solid #fff':'none'
}
function showMotion(){
 const sequence=s.motion?.frames,enabled=!!s.motion?.enabled;
 $('autoBtn').classList.toggle('enabled',!!writing||enabled);
 $('cycle').disabled=!!writing;
 $('writeAuto').textContent=writing?'Cancel':sequence?'Rewrite':'Write';
 $('readAuto').disabled=$('clearAuto').disabled=!sequence||!!writing;
 $('readAuto').textContent=enabled?'Bypass':'Enable';
 const count=writing?.length||sequence?.length||+$('cycle').value;
 $('autoGraph').innerHTML='<i><\/i>'.repeat(count);
 (writing?.frames||sequence||[]).forEach((frame,i)=>graphPoint(i,frame));
 motionDials.forEach(d=>d.sync());
 $('autoMsg').textContent=writing?'Armed for the next bar. Move Filter, Reverb or Live FX.':sequence?
  (enabled?'Looping':'Bypassed')+' · '+count/16+' bar'+(count===16?'':'s')+' · Write again to replace. Undo restores the previous take.':
  'Press Write, then move Filter, Reverb or the Perform pad. Live FX toggles are captured too.'
}
$('cycle').onchange=showMotion;
$('writeAuto').onclick=()=>{
 if(writing){releaseMotion();showMotion();return}
 releaseMotion();baseMotion=readMotion();writing={length:+$('cycle').value,frames:[],started:false};showMotion();
 if(!timer)$('play').click()
};
$('readAuto').onclick=()=>{releaseMotion();snapshot();s.motion.enabled=!s.motion.enabled;save();showMotion()};
$('clearAuto').onclick=()=>{releaseMotion();snapshot();delete s.motion;save();showMotion()};
function motionStep(col,time){
 let i;
 if(writing){
  if(!writing.started&&col!==0)return;
  writing.started=true;i=writing.frames.length;
  const frame=readMotion();writing.frames.push(frame);graphPoint(i,frame);
  if(i%16===0)$('autoMsg').textContent='Writing bar '+(1+i/16)+' of '+writing.length/16+' · Move Filter, Reverb or Live FX';
  if(i+1===writing.length){
   snapshot();s.motion={enabled:true,frames:writing.frames};writing=null;autoIndex=0;save();showMotion()
  }
 }else if(s.motion?.enabled){
  if(!baseMotion&&col!==0)return;
  baseMotion??=readMotion();i=autoIndex++%s.motion.frames.length;
  applyMotion(s.motion.frames[i],time)
 }else return;
 const graph=$('autoGraph');graph.querySelector('.now')?.classList.remove('now');graph.children[i]?.classList.add('now')
}

// Slots are immutable snapshots until explicitly overwritten.
let sceneName='';
function setSceneName(name){
 sceneName=name;
 const menu=$('preset');
 if(menu.options.length>kits.length)menu.remove(kits.length);
 if(name){
  const option=new Option(name,name);option.disabled=true;menu.add(option);menu.selectedIndex=kits.length
 }else menu.selectedIndex=library.selected
}
let slots=Array(8).fill(null),queued=-1,playingSlot=-1,action='',confirmSlot=-1;
try{const data=readStudioJSON(localStorage.getItem('lf-scenes-1'));if(data?.length===8)slots=data}catch{}
const sceneButtons=slots.map((_,i)=>button($('scenePads'),'',()=>useSlot(i)));
function showSlots(msg){
 $('storeScene').ariaPressed=String(action==='store');$('deleteScene').ariaPressed=String(action==='clear');
 $('sceneBtn').classList.toggle('enabled',queued>=0||playingSlot>=0);
 sceneButtons.forEach((btn,i)=>{
  const slot=slots[i];
  btn.ariaPressed=String(i===playingSlot);btn.classList.toggle('queued',i===queued);
  btn.innerHTML='<span></span><i></i><b></b>';
  btn.firstChild.textContent='0'+(i+1)+(queued===i?' ↗':playingSlot===i?' ▶':'');
  btn.lastChild.textContent=confirmSlot===i?'Confirm':slot?.name||'+ Save';
  btn.setAttribute('aria-label','Scene '+(i+1)+' '+btn.lastChild.textContent);
  if(slot)for(let k=0;k<16;k++){
   const h=slot.patch.notes[0].reduce((n,row)=>n+row[k],0);
   const dot=document.createElement('span');dot.style.height=Math.min(100,h*10)+'%';btn.children[1].append(dot)
  }
 });
 if(msg)$('sceneMsg').textContent=msg
}
function launch(i){
 const slot=slots[i];queued=-1;
 snapshot();releaseMotion();playingSlot=i;setSceneName('Scene '+(i+1)+' · '+slot.name);evolving=false;barsPlayed=0;
 s={...clone(slot.patch),tempo:s.tempo,vol:s.vol};page=0;step=0;
 applyMotion(slot.live);sync();showSlots('Scene '+(i+1)+' · '+slot.name+' · Tempo and volume held.')
}
function useSlot(i){
 if(action||!slots[i]){
  if(action==='clear'&&!slots[i])return showSlots('This slot is empty.');
  if(slots[i]&&confirmSlot!==i){confirmSlot=i;return showSlots('Tap again to '+(action==='clear'?'clear':'replace')+' scene '+(i+1)+'.')}
  const clear=action==='clear';
  slots[i]=clear?null:{name:sceneName?sceneName.split(' · ').pop():$('preset').value,patch:clone(s),live:baseMotion||readMotion()};
  if(queued===i)queued=-1;if(playingSlot===i)playingSlot=-1;
  action='';confirmSlot=-1;
  try{localStorage.setItem('lf-scenes-1',JSON.stringify(slots))}catch{return showSlots('Storage unavailable. Changes last only until reload.')}
  return showSlots('Scene '+(i+1)+(clear?' cleared.':' saved. Tap to launch.'))
 }
 if(!timer)return launch(i);
 queued=queued===i?-1:i;showSlots(queued<0?'Launch cancelled.':'Scene '+(i+1)+' on the next bar. Tap again to cancel.')
}
for(const [id,value] of [['storeScene','store'],['deleteScene','clear']])$(id).onclick=()=>{
 action=action===value?'':value;confirmSlot=-1;showSlots(action?'Choose a scene to '+action+'.':'Tap a scene to launch.')
};
function resetPerformance(){
 releaseMotion();queued=playingSlot=confirmSlot=-1;action='';showSlots('Tap an empty slot to save. Tap a saved slot to launch.')
}

let finish;
function band(type,f){
 const node=audio.createBiquadFilter();node.type=type;node.frequency.value=f;node.Q.value=.74;return node
}
const desk=makeDesk({$,range,button,get:()=>s,tracks,lanes,instruments,modulesUI,snapshot,sync,channels:()=>audio&&channels,
 hear:r=>{init();wake(2);hit(r,s.tracks[r].voice,audio.currentTime+.012,2,3)}});
if(library.draft){
 setSceneName(library.draft.name);s=library.draft.patch;showSlots();sync()
}else $('preset').onchange();
function mix(){
 if(!audio)return;
 adjustRum();graph.mix(s);
 const smooth=(param,v)=>param.setTargetAtTime(v,audio.currentTime,.018);
 const [lo,mid,air,glue]=s.master?.on?s.master.values:[0,0,0,0];
 smooth(finish.lo.gain,lo);smooth(finish.mid.gain,mid);smooth(finish.air.gain,air);
 smooth(finish.comp.ratio,1+glue*.035);
 smooth(master.gain,s.vol/100);
 smooth(filter.frequency,160*Math.pow(125,s.tone/100));
 smooth(wet.gain,s.echo*.009);
 smooth(delay.delayTime,45/s.tempo);smooth(repeat.delayTime,45/s.tempo);
 channels.forEach((c,r)=>{
  const t=s.tracks[r];
  smooth(c.level.gain,audible(r)?t.level/100:0);
  smooth(c.bass.gain,t.bass||0);smooth(c.air.gain,t.air||0);smooth(c.pan.pan,t.spatial?.on?0:t.pan/100);smooth(c.send.gain,t.send/100)
 })
}
// Warm the chosen bank between frames instead of synthesizing on every hit.
function warm(){
 const queue=s.tracks.map(({voice},r)=>[r,voice-4]).filter(([,v])=>v>=0);
 function one(){if(!queue.length)return;voiceBank.render(...queue.shift());if(queue.length)setTimeout(one,12)}
 one()
}
function init(){
 if(!audio){
  audio=new AudioContext();
  master=audio.createGain();master.gain.value=s.vol/100;
  const limiter=audio.createDynamicsCompressor();limiter.threshold.value=-6;limiter.knee.value=6;limiter.ratio.value=10;limiter.attack.value=.004;limiter.release.value=.083;
  filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=160*Math.pow(125,s.tone/100);filter.Q.value=.4;
  scope=audio.createAnalyser();scope.fftSize=4096;
  finish={lo:band('lowshelf',105),mid:band('peaking',1150),air:band('highshelf',7600),comp:audio.createDynamicsCompressor()};
  finish.comp.threshold.value=-19;finish.comp.knee.value=9;finish.comp.attack.value=.019;finish.comp.release.value=.14;
  finish.lo.connect(finish.mid).connect(finish.air).connect(finish.comp).connect(limiter);
  buildFX(finish.lo);const safety=audio.createWaveShaper();
  // Leave 6 dB of input room before the shaper's built-in input clamp.
  const headroom=audio.createGain();headroom.gain.value=.5;
  safety.oversample='2x';
  safety.curve=Float32Array.from({length:8193},(_,i)=>{
   const a=i/2048-2;
   return Math.abs(a)<.8?a:Math.sign(a)*(.8+.15*Math.tanh((Math.abs(a)-.8)/.15))
  });
  limiter.connect(master).connect(headroom).connect(safety).connect(scope).connect(audio.destination);
  const split=audio.createChannelSplitter(2);scope.connect(split);
  meters=[0,1].map(i=>{const meter=audio.createAnalyser();meter.fftSize=4096;split.connect(meter,i);return meter});
  delay=audio.createDelay(1);delay.delayTime.value=45/s.tempo;
  const low=audio.createBiquadFilter(),high=audio.createBiquadFilter(),feedback=audio.createGain(),pan=audio.createStereoPanner();
  high.type='highpass';high.frequency.value=320;low.frequency.value=3800;feedback.gain.value=.36;pan.pan.value=-.25;
  wet=audio.createGain();wet.gain.value=s.echo*.009;
  graph=proAudio(audio,filter);
  delay.connect(high).connect(low);low.connect(feedback).connect(delay);low.connect(pan).connect(wet).connect(graph.aux);
  channels=s.tracks.map((t,r)=>{
   const level=audio.createGain(),pan=audio.createStereoPanner(),send=audio.createGain(),bus=audio.createGain();
   level.gain.value=audible(r)?t.level/100:0;pan.pan.value=t.pan/100;send.gain.value=t.send/100;
   // Remove low-frequency spill from hats and upper percussion before sends.
   if(r===2||r===3||r===4){
    const hp=audio.createBiquadFilter();hp.type='highpass';hp.Q.value=.707;
    hp.frequency.value=r===3?240:r===2?65:55;bus.connect(hp).connect(level)
   }else bus.connect(level);
   const bass=band('lowshelf',145),air=band('highshelf',5300);
   level.connect(bass).connect(air);graph.strip(air,pan);pan.connect(filter);pan.connect(send).connect(delay);
   const analyser=audio.createAnalyser();analyser.fftSize=2048;air.connect(analyser);
   return {bass,air,level,pan,send,bus,analyser,values:new Float32Array(2048)}
  });
  mix();
  noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
  const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 }
 audio.resume()
}
function audition(r,i,v){
 if(timer||paint&&paint.previewed)return;
 if(paint)paint.previewed=true;
 init();wake(2.5);hit(r,s.tracks[r].voice,audio.currentTime+.012,i,v,1,false,degreeAt(r,page,i))
}
function hit(r,v,t,i,velocity,levelScale=1,preview=false,degree=null,forceKick=false){
 const accent=levelScale*[0,.36,.78,1][velocity]*(r===0?1:i%4===0?1:i%2?.83:.94);
 const [output,pitch]=playDesigner({s,r,ac:audio,t,i,pitch:pitchFor(r,degree),accent,output:preview?filter:channels[r].bus,velocity,bars:clock(audio.currentTime)});
 if(r===0&&timer&&!preview){
  rum?.pump(t,s.tempo);
  const duck=channels[5].bus.gain;
  duck.cancelScheduledValues(t);duck.setTargetAtTime(s.low?.on?1-s.low.values[5]*.009:(v>=4?.19:.32),t,.002);duck.setTargetAtTime(1,t+.027,v>=4?.057:.032)
 }
 if(s.tracks[r].forge&&!forceKick&&!(r===0&&s.kick?.on)){
  proSample(audio,s.tracks[r].forge,t,pitch,accent,output);return
 }
 const designed=r===0&&(forceKick||s.kick?.on);
 if(v>=4||designed){
  const src=audio.createBufferSource(),amp=audio.createGain(),ch=channels[r];
  const speed=pitch*(degree!==null?1:r===1&&i%3===2?1.12246:r===5&&v===7&&i>=8?.8909:1);
  src.buffer=designed?customKick():voiceBank.sample(audio,r,v-4,speed);
  src.playbackRate.value=speed;
  amp.gain.value=accent*(preview?.75:1);
  const slot=preview?'preview':'last';
  if(ch[slot]&&(preview||r===0||r===5)){
   const old=ch[slot];old.amp.gain.setTargetAtTime(0,t,.004);old.src.stop(t+.024)
  }
  src.connect(amp).connect(output);src.start(t);
  const part=ch[slot]={src,amp};
  src.onended=()=>{if(ch[slot]===part)ch[slot]=null};
  return
 }
 function voice(type,hz,end,len,level,offset=0,cutoff=0,attack=.002){
  hz=Math.min(hz*pitch,audio.sampleRate*.46);end=Math.min(end*pitch,audio.sampleRate*.46);
  const at=t+offset,env=audio.createGain(),isNoise=type==='noise';
  const src=isNoise?audio.createBufferSource():audio.createOscillator();
  if(isNoise)src.buffer=noise;
  else{src.type=type;src.frequency.setValueAtTime(hz,at);src.frequency.exponentialRampToValueAtTime(end,at+Math.min(.049,len*.45))}
  if(isNoise||cutoff){
   const f=audio.createBiquadFilter();f.type=isNoise?(end?'bandpass':'highpass'):'lowpass';
   f.frequency.setValueAtTime(Math.min(cutoff||hz,audio.sampleRate*.45),at);
   if(cutoff){f.Q.value=v===1&&r===5?7:1.6;f.frequency.exponentialRampToValueAtTime(145,at+len*.76)}
   src.connect(f).connect(env)
  }else src.connect(env);
  const peak=level*accent*(preview?.75:1);
  env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(peak,at+attack);
  env.gain.exponentialRampToValueAtTime(peak*.17,at+len*.51);
  env.gain.exponentialRampToValueAtTime(.00001,at+len);env.connect(output);
  if(isNoise)src.start(at,Math.random()*.38);else src.start(at);
  src.stop(at+len)
 }
 if(r===0){
  voice('sine',[158,225,182,168][v],[49,55,49,46][v],[.39,.26,.35,.36][v],.97);
  voice('noise',3400,1,.028,[.055,.16,.12,.08][v]);
  voice('triangle',110,98,.12,v===2?.37:.12,.003,1200);
  if(v===3)voice('triangle',58,46,.55,.42,15/s.tempo,260,.038)
 }else if(r===1){
  const pitch=[166,111,290,142][v]*(degree!==null?1:(i%3===0?1.26:1)*(velocity===1?.96:1));
  voice('sine',pitch*1.52,pitch,.24,.46);voice('triangle',pitch*3,pitch*2,.075,.09);
  voice('noise',v===3?1600:2450,1,.063,v===3?.18:.06);
  if(v===3)voice('sine',96,75,.25,.25,.005)
 }else if(r===2){
  if(v===0)for(let k=0;k<3;k++)voice('noise',1350,1,k===2?.19:.035,.3,k*.012);
  if(v===1){voice('noise',2850,1,.19,.31);voice('sine',265,181,.16,.22)}
  if(v===2){voice('triangle',610,500,.088,.26);voice('sine',928,916,.08,.15)}
  if(v===3){voice('noise',2100,1,.09,.38);voice('sine',1200,680,.045,.24);voice('noise',3100,1,.12,.17,.011)}
 }else if(r===3){
  // Inharmonic metal sits under the noise, with a shorter ring on a closed hat.
  if(v<2)for(const hz of [4363,5881,7627,9011]){
   if(hz*pitch<audio.sampleRate*.43)voice('sine',hz,hz*.995,v?.19:.052,.012)
  }
  voice('noise',[7800,6700,5600,8100][v],0,[.074,.27,.11,.32][v],[.19,.16,.14,.12][v],0,0,v===2?.012:.001);
  if(v===3)for(const hz of [3190,4420,6173,7350])voice('sine',hz,hz,.38,.016)
 }else if(r===4){
  const pitch=[560,880,1350,degree===null&&i%3?715:540][v];
  voice('sine',pitch*1.06,pitch,[.12,.36,.074,.2][v],.23);
  voice('sine',pitch*2.7,pitch*2.7,v===1?.25:.05,.065);
  if(v===1){voice('sine',pitch+3,pitch+3,.44,.038);voice('sine',pitch*4.08,pitch*4.08,.14,.024)}
  if(v===3)voice('triangle',pitch*1.49,pitch*1.49,.16,.12)
 }else{
  const note=degree!==null?55:[55,55,65.41,49][Math.floor(i/4)];
  if(v===0){
   voice('sine',note*1.1,note,.32,.48);
   voice('sine',note*2.2,note*2,.24,.085);
   voice('sine',note*3.3,note*3,.14,.035)
  }
  if(v===1)voice('sawtooth',note*2,note*2,.235,.13,0,i%3?920:2200);
  if(v===2)for(const ratio of [1,1.1892,1.4983,1.7818])voice('sawtooth',220*ratio,220*ratio,.27,.065,0,1800);
  if(v===3)for(const detune of [.991,1.009])voice('sawtooth',note*detune,note*detune,.24,.15,0,420)
 }
}
// Performance controls are transient. Presets and undo only affect the sequencer.
const fxNames=['Bass cut','Dub echo','Drive','Gate'];
const fxHints=['Roll off the low end','Send the mix into a dotted eighth echo','Add soft saturation','Chop the beat into sixteenth notes'];
const icons=['M1 17H7Q11 17 12 10T19 3H25','M2 3v14m5-12v10m5-8v6m5-5v4m5-3v2','M1 10Q4 10 5 4H11Q13 4 14 10T17 16H22L25 10','M1 16V4H6V16H10V4H15V16H19V4H24V16'];
const fx=fxNames.map((name,i)=>{
 const b=button($('effects'),name,()=>{b.ariaPressed=String(b.ariaPressed!=='true');applyFX()});
 b.title=fxHints[i];b.ariaPressed='false';
 b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 26 20"><path d="'+icons[i]+'" stroke="currentColor" stroke-width="1.7" fill="none"/></svg>');
 return b
});
const on=i=>fx[i].ariaPressed==='true';
let cut,sendFX,repeat,clean,driven,gate;
function buildFX(limiter){
 cut=audio.createBiquadFilter();cut.type='highpass';cut.frequency.value=on(0)?290:12;cut.Q.value=.7;
 const shaper=audio.createWaveShaper();shaper.curve=Float32Array.from({length:4097},(_,i)=>Math.tanh(4.5*(i/2048-1))*.58);shaper.oversample='2x';
 clean=audio.createGain();driven=audio.createGain();gate=audio.createGain();
 clean.gain.value=on(2)?0:1;driven.gain.value=on(2)?1:0;
 filter.connect(clean).connect(cut);filter.connect(shaper).connect(driven).connect(cut);
 sendFX=audio.createGain();sendFX.gain.value=on(1)?.56:0;
 repeat=audio.createDelay(1);repeat.delayTime.value=45/s.tempo;
 const damp=audio.createBiquadFilter(),hp=audio.createBiquadFilter(),fb=audio.createGain();
 damp.frequency.value=2900;hp.type='highpass';hp.frequency.value=410;fb.gain.value=.54;
 filter.connect(sendFX).connect(repeat).connect(damp).connect(hp).connect(cut);
 hp.connect(fb).connect(repeat);
 cut.connect(gate);liveChain(audio,limiter)
}
function applyFX(at=audio?.currentTime){
 if(!audio)return;
 const smooth=(param,v)=>param.setTargetAtTime(v,at,.012);
 smooth(cut.frequency,on(0)?290:12);smooth(sendFX.gain,on(1)?.56:0);
 smooth(clean.gain,on(2)?0:1);smooth(driven.gain,on(2)?1:0);
 if(!on(3)){gate.gain.cancelScheduledValues(at);smooth(gate.gain,1)}
}
function chop(t,dt){
 const gain=gate.gain;
 gain.setTargetAtTime(1,t,.002);
 gain.setTargetAtTime(.055,t+dt*.49,.004);
 gain.setTargetAtTime(1,t+dt-.004,.001)
}
const pending=new Set(),padInfo=[
 ['Conga roll','conga-roll',true],['Dub chord','dub-chord',false],
 ['Laser','laser',false],['Air rise','air-rise',true],
 ['Skin rush',null,true],['Temple',null,false],['Doppler',null,true],['Ghost IV',null,false]
];
const decoder=new OfflineAudioContext(1,1,44100);
const pads=padInfo.map(([name,file,follow],i)=>{
 const b=button($('oneshots'),name,()=>{
  init();
  if(timer){pending.add(i);b.classList.add('queued')}
  else trigger(i,audio.currentTime+.008)
 });
 b.title='Trigger '+name+' · snaps to the next step during playback';
 b.disabled=true;
 const item={b,follow};
 (file?fetch('samples/'+file+'.wav').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
 .then(raw=>decoder.decodeAudioData(raw)):Promise.resolve(makeShot(decoder,i-4))).then(buffer=>{
  item.buffer=buffer;
  const data=buffer.getChannelData(0),count=32,width=Math.floor(data.length/count);
  let path='';
  for(let n=0;n<count;n++){
   let peak=0;for(let j=0;j<width;j++)peak=Math.max(peak,Math.abs(data[n*width+j]));
   const h=Math.min(9,Math.max(.7,peak*15));
   path+='M'+(n*2+1)+' '+(10-h)+'v'+(h*2)
  }
  b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 64 20" preserveAspectRatio="none"><path stroke="currentColor" stroke-width="1.35" d="'+path+'"/></svg>');
  b.disabled=false
 }).catch(()=>{b.title='Sample unavailable';b.textContent=name+' ×'});
 return item
});
function trigger(i,t){
 const item=pads[i],{b,buffer,follow}=item;
 const src=audio.createBufferSource(),amp=audio.createGain(),id=run;
 src.buffer=buffer;src.playbackRate.value=(follow?s.tempo/142:1)*2**(((s.transpose||0)+(s.sampleTuning?.[i]||0))/12);
 const duration=buffer.duration/src.playbackRate.value;
 if(item.live){
  const prev=item.live;prev.amp.gain.setTargetAtTime(0,t,.005);
  prev.src.stop(t+.028)
 }
 item.live={src,amp};amp.gain.value=[.67,.82,.63,.79,.69,.63,.61,.82][i];
 src.connect(amp).connect(graph.aux);src.start(t);
 if(!timer&&on(3))for(let j=0;j<duration;j+=15/s.tempo)chop(t+j,15/s.tempo);
 b.classList.remove('queued');
 setTimeout(()=>{
  if(id!==run||item.live?.src!==src)return;
  b.classList.remove('firing');void b.offsetWidth;
  b.style.setProperty('--length',duration+'s');b.classList.add('firing')
 },(t-audio.currentTime)*1000);
 src.onended=()=>{if(item.live?.src===src){item.live=null;b.classList.remove('firing')}};
 wake(duration+2.5)
}

// Accumulate the actual output peaks, including samples, echo tails and pad auditions.
const screen=$('scope'),pen=screen.getContext('2d'),samples=new Float32Array(4096);
const peaks=new Float32Array(640),rightSamples=new Float32Array(4096);
let meters;
let until=0,stamp=0,peakHold=0,head=0;
function wake(seconds){
 until=Math.max(until,performance.now()+seconds*1000);
 if(!raf)raf=requestAnimationFrame(display)
}
function display(){
 raf=0;
 const w=screen.width,h=screen.height,mid=h/2;
 const active=audio&&(timer||previewing()||performance.now()<until);
 if(active){
  const now=audio.currentTime,dt=Math.min(.09,Math.max(0,now-stamp));
  const size=Math.floor(dt*320);
  if(size){
   stamp=now;meters[0].getFloatTimeDomainData(samples);meters[1].getFloatTimeDomainData(rightSamples);
   const length=Math.min(samples.length,Math.round(dt*audio.sampleRate));
   peakHold*=Math.exp(-dt*3);
   for(let i=0;i<size;i++){
    let max=0;
    const start=samples.length-length+Math.floor(i*length/size);
    for(let j=start;j<samples.length-length+Math.floor((i+1)*length/size);j++)max=Math.max(max,Math.abs(samples[j]),Math.abs(rightSamples[j]));
    peakHold=Math.max(peakHold,max);peaks[head]=max;head=(head+1)%peaks.length
   }
  }
  raf=requestAnimationFrame(display)
 }else{peaks.fill(0);peakHold=0;stamp=0}
 const db=peakHold>.0001?(20*Math.log10(peakHold)).toFixed(1)+' dB':'−∞ dB';
 if($('db').value!==db)$('db').value=db;
 pen.clearRect(0,0,w,h);
 pen.fillStyle='#242624';
 for(let i=0;i<32;i++)pen.fillRect(w*i/32,0,i%4?1:2,h);
 for(let i=1;i<4;i++)pen.fillRect(0,h*i/4,w,1);
 const unit=w/peaks.length;
 const gradient=pen.createLinearGradient(0,0,w,0);
 gradient.addColorStop(0,'#873c23');gradient.addColorStop(.55,'#ff6339');gradient.addColorStop(1,'#ffba82');
 pen.fillStyle=gradient;
 for(let i=0;i<peaks.length;i++){
  const a=Math.max(1,Math.min(.95,Math.pow(peaks[(head+i)%peaks.length],.7)*1.3)*mid);
  pen.fillRect(i*unit,mid-a,Math.max(1,unit*.85),2*a)
 }
}
new ResizeObserver(()=>{
 screen.width=Math.max(1,screen.clientWidth*2);screen.height=screen.clientHeight*2;
 if(!raf)display()
}).observe(screen);
// Frame boundaries come from the same clock as the sequencer, including swing.
const review=new Audio(),rec=$('capture'),info=$('takeInfo'),lengthBars=$('lengthBars');
let session,latestURL;
const modules=new WeakMap();
function wav(parts,bytes,rate){
 const header=new DataView(new ArrayBuffer(44));
 const tag=(i,str)=>[...str].forEach((c,j)=>header.setUint8(i+j,c.charCodeAt(0)));
 const u32=(i,v)=>header.setUint32(i,v,true),u16=(i,v)=>header.setUint16(i,v,true);
 tag(0,'RIFF');u32(4,bytes+36);tag(8,'WAVEfmt ');u32(16,16);
 u16(20,1);u16(22,2);u32(24,rate);u32(28,rate*4);u16(32,4);u16(34,16);
 tag(36,'data');u32(40,bytes);
 return new Blob([header,...parts],{type:'audio/wav'})
}
function complete(take,error){
 if(take!==session)return;
 session=null;
 clearTimeout(take.timeout);
 if(take.node){take.source.disconnect(take.node);take.node.disconnect();take.node.port.close()}
 rec.disabled=lengthBars.disabled=false;rec.ariaPressed='false';rec.textContent='Record';
 $('take').hidden=!latestURL;
 if(!take.bytes){info.textContent=error||'Cancelled';return}
 if(latestURL)URL.revokeObjectURL(latestURL);
 latestURL=URL.createObjectURL(wav(take.parts,take.bytes,take.rate));
 review.src=latestURL;
 const link=$('downloadTake');
 link.href=latestURL;link.download='LF-'+take.name+'-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.wav';
 $('take').hidden=false;
 info.textContent=(take.bytes/(4*take.rate)).toFixed(2)+' s · WAV'
}
function finishCapture(){
 const take=session;
 if(!take||take.closing)return;
 if(!take.node||take.start===undefined)return complete(take);
 take.closing=true;rec.disabled=true;
 take.node.port.postMessage({stop:true});
 take.timeout=setTimeout(()=>complete(take),500)
}
function recordStep(col,time,dt){
 const take=session;
 if(!take?.node||take.closing)return;
 if(!col){
  if(take.start===undefined){
   take.start=time;take.node.port.postMessage({start:Math.round(time*take.rate)});
   rec.textContent='Finish'
  }
  take.bar++;
  if(take.limit)info.textContent='Bar '+take.bar+' / '+take.limit
 }
 if(col===15&&take.bar===take.limit&&take.limit)take.node.port.postMessage({end:Math.round((time+dt)*take.rate)})
}
rec.onclick=async()=>{
 if(session)return songRun?.record?stop():finishCapture();
 review.pause();init();
 const context=audio,take=session={rate:audio.sampleRate,source:scope,limit:songRun?.record?songRun.parts.reduce((n,p)=>n+p.bars,0):+lengthBars.value,bar:0,parts:[],bytes:0,name:songRun?.record?($('projectName').value.trim()||'Song'):$('preset').value};
 rec.ariaPressed='true';rec.textContent='Cancel';lengthBars.disabled=true;
 $('take').hidden=true;info.textContent=timer?'Next bar…':'Arming…';
 try{
  if(!modules.has(context)){
   modules.set(context,context.audioWorklet.addModule('capture.js?v=36').catch(err=>{modules.delete(context);throw err}))
  }
  await modules.get(context);
  if(session!==take)return;
  const node=take.node=new AudioWorkletNode(context,'lf-capture',{channelCount:2,channelCountMode:'explicit',numberOfOutputs:0});
  node.onprocessorerror=()=>complete(take,'Recording failed');
  node.port.onmessage=({data})=>{
   if(session!==take)return;
   if(!data)return complete(take);
   take.parts.push(data);take.bytes+=data.byteLength;
   if(!take.limit){
    const sec=Math.floor(take.bytes/(take.rate*4));
    const text=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    if(info.textContent!==text)info.textContent=text
   }
  };
  scope.connect(node);
  if(!timer)$('play').click()
 }catch{complete(take,'Recording unavailable in this browser');if(songRun?.record)stop()}
};
$('review').onclick=()=>{
 if(!review.paused)return review.pause();
 if(timer)stop();
 eachEngine(i=>i.endPreview());review.currentTime=0;review.play().catch(()=>info.textContent='Use Save WAV to listen')
};
review.onplay=()=>$('review').textContent='■ Stop preview';
review.onpause=()=>$('review').textContent='▶ Preview';
document.addEventListener('visibilitychange',()=>{if(document.hidden)review.pause()});

// The arranger borrows the sequencer for playback, never the saved editor state.
function captureLoop(){
 return {patch:origin||s,live:baseMotion||readMotion(),name:sceneName||$('preset').value}
}
function restoreLoop(loop,keepTempo){
 if(timer||audio)stop();
 review.pause();resetPerformance();evolving=false;
 if(keepTempo)snapshot();else{history=[];$('undo').disabled=true}
 const before=s;s=clone(loop.patch);
 if(keepTempo){s.tempo=before.tempo;s.vol=before.vol}
 const plain=loop.name===$('preset').options[library.selected].text&&JSON.stringify(s)===JSON.stringify(library.patches[library.selected]);
 setSceneName(plain?'':String(loop.name||'Project').slice(0,48));page=0;applyMotion(loop.live);sync()
}
function startArrangement(parts,record){
 if(session){$('songHint').textContent='Finish the current recording first.';return}
 if(timer)stop();
 review.pause();queued=-1;releaseMotion();endBuild();releaseRoll();
 songRun={parts,index:-1,bar:-1,original:s,live:readMotion(),evolving,record};evolving=false;
 arranger.status(true);deck.classList.add('songRunning');
 for(const el of [$('preset'),$('reset'),$('undo'),$('tempo')])el.disabled=true;
 if(record)rec.click();else $('play').click()
}
function endArrangement(){
 if(!songRun)return;
 const before=songRun;s=before.original;s.vol=+$('vol').value;
 evolving=before.evolving;songRun=null;applyMotion(before.live);
 deck.classList.remove('songRunning');
 for(const el of [$('preset'),$('reset'),$('tempo')])el.disabled=false;
 arranger.status(false);sync()
}
function songBoundary(){
 const job=songRun;
 if(++job.bar<(job.parts[job.index]?.bars||0))return true;
 if(++job.index>=job.parts.length){
  if(arranger.repeat()&&!job.record&&deck.dataset.mode!=='projects')job.index=0;
  else{
   clearInterval(timer);const id=run;
   setTimeout(()=>{if(id===run)stop()},Math.max(0,(next-audio.currentTime)*1000));
   return false
  }
 }
 job.bar=0;step=0;releaseMotion();
 const part=job.parts[job.index];
 s={...clone(part.patch),tempo:job.original.tempo,vol:+$('vol').value};
 applyMotion(part.live,next);mix();warm();eachEngine(i=>i.sync());matrix?.sync();
 return true
}
arranger=window.createArranger({current:captureLoop,scenes:()=>slots,restore:restoreLoop,start:startArrangement,halt:stop,sounds,lanes});
window.addEventListener('pagehide',()=>{if(!songRun)arranger.persist()});
$('effects').addEventListener('click',()=>arranger.persist());
$('xy').addEventListener('pointerup',()=>arranger.persist());
$('motionDials').addEventListener('change',()=>arranger.persist());

function tick(){
 if(next<audio.currentTime)next=audio.currentTime+.005;
 while(next<audio.currentTime+.075){
  if(songRun&&step%16===0&&!songBoundary())return;
  const songIndex=songRun?.index,songBar=songRun?.bar;
  if(step%16===0&&queued>=0&&!paint&&!stroke&&!origin)launch(queued);
  const col=step%16,id=run,bar=s.mode===2?Math.floor(step/16):s.mode;
  const dt=15/s.tempo*(1+(col%2?-1:1)*s.swing/100);
  if(col===0){
   if(next!==anchor)barIndex++;
   anchor=next;beatLength=240/s.tempo
  }
  motionStep(col,next);recordStep(col,next,dt);
  const position=songRun?(songRun.parts.slice(0,songIndex).reduce((n,x)=>n+x.bars,0)+songBar+col/16)/songRun.parts.reduce((n,x)=>n+x.bars,0):step/32;
  graph.move(s,barIndex+col/16);
  pro.automate(s,(songRun&&deck.dataset.mode!=='projects'?songRun.original:s).lines,position,next,audio,channels,filter,wet);
  if(col===0)evolveBar();
  buildStep(next,dt);
  if(on(3))chop(next,dt);
  for(const i of pending)trigger(i,next);
  pending.clear();
  let kicked=false;
  s.tracks.forEach(({voice},r)=>{
   const cycle=s.tracks[r].poly;
   const index=holding>=0&&!roller?(holdStart+(step-holdStart+32)%(8>>holding))%16:cycle?(barIndex*16+col)%cycle.length:col;
   const velocity=cycle&&Math.random()*100>=cycle.chance?0:s.notes[bar][r][index];
   const loose=s.human&&!s.tracks[r].lock&&r!==0;
   const offset=r===0||r===5?0:((col*7+r*5)%9)*.00065;
   if(!r&&velocity&&audible(0))kicked=true;
   if(velocity&&audible(r))hit(r,voice,next+offset+(loose?Math.random()*.011:0),index,velocity,loose?.86+.24*Math.random():1,false,degreeAt(r,bar,index))
  });
  setTimeout(()=>{
   if(id!==run)return;
   if(songRun&&deck.dataset.mode!=='projects')arranger.progress(songIndex,songBar,col);
   if(kicked)pulse=performance.now();
   if(s.mode===2&&page!==bar&&!paint&&!stroke)showPage(bar);
   if(deck.dataset.mode==='notes')cursor(col);
   $('position').textContent='AB'[page]+' · '+String(col+1).padStart(2,'0');
   tracks.forEach(({pads},r)=>{const len=s.tracks[r].poly?.length||16;pads.forEach((pad,i)=>pad.classList.toggle('now',i===(barIndex*16+col)%len))});pro.refresh()
  },(next-audio.currentTime)*1000);
  next+=dt;
  step=(step+1)%32
 }
}
function stop(retain=false){
 pro?.stop();
 finishCapture();eachEngine(i=>i.destroy());
 if(queued>=0){queued=-1;showSlots('Launch cancelled.')}
 releaseMotion();showMotion();
 releaseRoll();endBuild();rum=null;roller=null;barsPlayed=0;clearInterval(timer);timer=null;run++;$('play').textContent='▶ Play';
 document.querySelectorAll('#grid .now').forEach(p=>p.classList.remove('now'));
 cancelAnimationFrame(raf);until=0;display();
 pending.clear();for(const item of pads){item.live=null;item.b.classList.remove('queued','firing')}
 cursor(-1);showPage(s.mode===1?1:0);
 if(audio&&retain!==true){const old=audio;master.gain.setTargetAtTime(0,old.currentTime,.005);setTimeout(()=>old.close(),50);audio=null}
 endArrangement();eachEngine(i=>i.sync());pro?.refresh()
}
$('play').onclick=()=>timer?stop():startLoop();
function startLoop(at){
 review.pause();init();step=0;barIndex=0;beatLength=240/s.tempo;
 anchor=next=at??audio.currentTime+.035;
 $('play').textContent='■ Stop';timer=setInterval(tick,20);
 if(!songRun)eachEngine(i=>i.transport());
 tick();wake(1)
}
for(const id of Object.keys(window.instrumentParams)){
 instruments.set(id,window.createInstrument({
  id,clock,allowed:()=>!s.tracks.some(t=>t.solo)&&(!s.focus||s.focus===id),tempo:()=>s.tempo,modulate:q=>{matrix?.apply(id,q);pro?.modulate(id,q)},read:()=>s[id],commit:(p,done)=>{s[id]=p;if(done){if(!p.on&&s.focus===id){s.focus=null;sync()}else{desk.refresh();save()}}},snapshot,range,
  listen:()=>{review.pause();init();wake(1);return [audio,graph.engines]},playing:()=>!!timer,
  take:()=>latestURL,indicator:modulesUI.get(id).btn
 }))
}
desk.refresh();
const bandBuffer=new Uint8Array(2048);
function matrixSignals(){
 const out={};
 if(!audio||(!timer&&!previewing()))return out;
 channels.forEach(({analyser,values},i)=>{
  analyser.getFloatTimeDomainData(values);
  let peak=0;for(const value of values)peak=Math.max(peak,Math.abs(value));
  out['track'+i]=Math.min(1,peak*2)
 });
 scope.getByteFrequencyData(bandBuffer);
 for(const [name,a,b] of [['low',30,180],['mid',180,2500],['high',2500,12000]]){
  let peak=0;
  for(let i=Math.ceil(a*4096/audio.sampleRate);i<b*4096/audio.sampleRate&&i<bandBuffer.length;i++)peak=Math.max(peak,bandBuffer[i]);
  out[name]=peak/255
 }
 return out
}
matrix=window.createMatrix({read:()=>s.links,commit:(links,done)=>{s.links=links;if(done)save()},snapshot,engines:instruments,signals:matrixSignals,clock:()=>clock(audio?.currentTime||0)});
let soloState;
function checkLoop(p){
 try{
  arranger.validate({format:'LF-1',title:'Shard',parts:[],loop:{name:'Loop',patch:p,live:[1,0,false,false,false,false]}});
  if(p.tracks.some(t=>t.forge!==undefined)||p.rift?.clip!==undefined||p.rift?.root===4)throw Error()
 }catch{throw Error('patch')}
}
function applyShared(p){
 s={...clone(p),vol:s.vol,mode:s.mode};history=[];sync();pro.remote();
 if(deck.dataset.mode==='notes')drawNotes()
}
window.proRunning=()=>!!timer;
window.refreshRacks=()=>{if(audio)graph.mix(s)};
pro=makePro({
 beat:()=>clock(),get:()=>s,save,snapshot,sync,init:()=>{init();wake(3);return audio},button,mix,preview:()=>filter,
 take:()=>latestURL,bars:()=>arranger.bars(),audible,running:()=>!!timer,recording:()=>!!session,
 play:()=>$('play').click(),start:startLoop,context:()=>audio,
 sources:()=>[...channels.map(c=>c.pan),graph.engines,graph.aux],wav,
 capture(ac){
  if(!modules.has(ac))modules.set(ac,ac.audioWorklet.addModule('capture.js?v=36').catch(e=>{modules.delete(ac);throw e}));
  return modules.get(ac)
 },
 full:toggleFull,slots:()=>slots,scene:i=>{action='';useSlot(i)},current:()=>playingSlot,queued:()=>queued,
 xy:()=>[xyX,xyY],macro:(i,v)=>i?setXY(xyX,v):setXY(v,xyY),factory,check:checkLoop,
 vault:()=>{$('complexity').children[1].click();choose('song','vault')},
 fork(p,title){
  snapshot();resetPerformance();evolving=false;page=0;s={...clone(p),vol:s.vol};
  setSceneName(title);sync()
 }
});
window.connectStudio({
 ready(host){
  if(session||origin||songRun)throw Error('record');
  if(host&&(s.rift?.root===4||s.tracks.some(t=>t.forge)))throw Error('clip')
 },
 read(){
  const p=clone(s);p.vol=65;p.mode=0;
  if(p.rift){delete p.rift.clip;delete p.rift.clipName}p.tracks.forEach(t=>delete t.forge);
  return p
 },
 check:checkLoop,
 enter(p){
  if(session||origin||songRun)throw Error('record');
  stop();review.pause();
  soloState={s,history,page,sceneName,evolving,live:readMotion()};
  arranger.versions.resetRoom();window.inShard=true;deck.classList.add('sharing');$('preset').disabled=true;
  evolving=false;resetPerformance();choose('pattern','edit');setSceneName('Shared loop');page=0;
  applyMotion([1,0,false,false,false,false]);applyShared(p)
 },
 apply:applyShared,
 area(name){return spaces[modulesUI.get(name)?.id]?.tab},
 exit(keep){
  stop();resetPerformance();window.inShard=false;deck.classList.remove('sharing');$('preset').disabled=false;
  if(keep){
   history=[];setSceneName('Shard session')
  }else{
   ({s,history,page,evolving}=soloState);setSceneName(soloState.sceneName);applyMotion(soloState.live)
  }
  soloState=null;sync()
 }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
})();

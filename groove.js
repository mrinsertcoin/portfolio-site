// Style-specific rhythmic anchors. Each string is a bar of sixteenth-note velocities.
const grooveEngine=(()=>{
 const patterns=[
  [[1,3,3,3,3,3],18,'3000200020002000','0021003001020012','0000300100003000','0131012001310121','2002000100200100','0020002000100020'],
  [[0,0,0,2,0,0],16,'3000200020002000','0003002100020102','0000200000002000','0130012001300121','0020000100200000','0020000000200010'],
  [[3,1,2,0,1,0],7,'3000200020002000','0200002000020000','0000100000002000','0020002000200020','1001002001002001','0020000100200000'],
  [[2,1,1,3,1,1],3,'3000300020003000','0001000200010021','0000300000003000','2020003020200030','0020000100100020','0200013020010100'],
  [[1,2,0,1,2,2],21,'3000200020002000','0010000100200100','0000300000002000','0020013000200130','0100010000100001','0020000001000020']
 ];
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 function alter(row,r,tail=false){
  const slots=row.map((_,i)=>i).filter(i=>(!tail||i>=8)&&
   (r!==0||i%4===3)&&(r!==2||i%8!==4)&&(r!==3||i%4!==2)&&(r!==5||i%4!==0));
  const i=pick(slots);
  if(!row[i])row[i]=r===0?1:pick([1,1,2]);
  else row[i]=row[i]===1?2:row.filter(Boolean).length>2?0:1
 }
 function generate(s,style){
  const [voices,swing,...rows]=patterns[style];
  if(!s.tracks.some(t=>t.lock))s.swing=swing;
  s.tracks.forEach((t,r)=>{
   if(t.lock)return;
   t.voice=voices[r];
   const a=Array.from(rows[r],Number);
   if([1,4,5].includes(r)){
    const shift=pick([0,2,4,8]);a.push(...a.splice(0,shift));
    alter(a,r)
   }
   if(r===3)alter(a,r);
   const b=a.slice();
   if(r!==0||Math.random()<.35)alter(b,r,true);
   if(r===1)b[15]=pick([1,2,3]);
   s.notes[0][r]=a;s.notes[1][r]=b
  })
 }
 function mutate(s,subtle=false){
  const eligible=[1,4,3,2,5,0].filter(r=>!s.tracks[r].lock);
  if(!eligible.length)return;
  const pool=subtle&&eligible.length>1?eligible.filter(r=>r!==0):eligible;
  const count=Math.min(pool.length,subtle?1:3);
  for(let n=0;n<count;n++){
   const r=pick(pool);pool.splice(pool.indexOf(r),1);
   for(const notes of s.notes)alter(notes[r],r)
  }
 }
 return {generate,mutate}
})();

(()=>{
 const root=document.documentElement,button=document.querySelector('#theme');
 const sync=()=>button.setAttribute('aria-pressed',String(root.classList.contains('dark')));
 sync();
 let busy=false;
 button.onclick=e=>{
  if(busy)return;
  const box=button.getBoundingClientRect();
  const x=e.detail?e.clientX:box.left+box.width/2,y=e.detail?e.clientY:box.top+box.height/2;
  const radius=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)));
  const change=()=>{
   const dark=root.classList.toggle('dark');
   sync();
   try{localStorage.setItem('lf-theme',dark?'dark':'light')}catch{}
  };
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return change();
  if(!document.startViewTransition){
   root.classList.add('fade');change();setTimeout(()=>root.classList.remove('fade'),1100);return;
  }
  busy=true;
  root.style.setProperty('--origin',x+'px '+y+'px');
  root.style.setProperty('--radius',radius+'px');
  const transition=document.startViewTransition(change);
  transition.finished.finally(()=>busy=false);
 };
})();

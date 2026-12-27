(() => {
 const spread=document.getElementById('spread'), library=document.querySelector('.library');
 document.querySelectorAll('[data-font]').forEach(button=>button.addEventListener('click',()=>{
  const current=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--text-size'))||18;
  const next=Math.max(14,Math.min(26,current+(button.dataset.font==='up'?1:-1)));
  document.documentElement.style.setProperty('--text-size',next+'px');
 }));
 document.getElementById('contents-toggle').addEventListener('click',()=>{
  const left=document.querySelector('.left-page');
  if(matchMedia('(max-width:760px)').matches){left.style.display=left.style.display==='block'?'none':'block';document.querySelector('.right-page').style.display=left.style.display==='block'?'none':'block';}
  else left.scrollIntoView({behavior:'smooth',block:'nearest'});
 });
 document.getElementById('view-toggle').addEventListener('click',()=>{
  const active=spread.classList.toggle('single-page');
  document.getElementById('view-toggle').innerHTML=active?'<span>▤</span> Одна сторінка':'<span>▤</span> Розворот';
  document.querySelector('.left-page').style.display=active?'none':'';
  document.querySelector('.right-page').style.gridColumn=active?'1 / -1':'';
 });
 document.getElementById('light-toggle').addEventListener('click',()=>{
  library.classList.toggle('night');
  document.getElementById('light-toggle').textContent=library.classList.contains('night')?'☀':'☾';
 });
 document.querySelectorAll('.chapter-link').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('.chapter-link').forEach(item=>item.classList.toggle('active',item===button));
  document.getElementById('chapter-title').textContent=button.querySelector('b').textContent;
 }));
})();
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
 const viewToggle=document.getElementById('view-toggle');
 viewToggle.addEventListener('click',()=>{
  const singlePage=spread.classList.toggle('single-page');
  viewToggle.innerHTML=singlePage?'<span>▤</span> Розворот':'<span>▤</span> Одна сторінка';
  viewToggle.setAttribute('aria-label',singlePage?'Перейти до вигляду розворотом':'Перейти до вигляду однією сторінкою');
  document.querySelector('.left-page').style.display=singlePage?'none':'';
  document.querySelector('.right-page').style.gridColumn='';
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
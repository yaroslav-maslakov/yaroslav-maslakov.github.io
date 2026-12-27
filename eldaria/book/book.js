(() => {
 const spread=document.getElementById('spread'), library=document.querySelector('.library');
 const pageInput=document.getElementById('page-number');
 const pageNumberLabel=document.querySelector('.right-page .folio-number');
 const chapters=[...document.querySelectorAll('.chapter-link')].map(button=>({
  button,
  title:button.querySelector('b').textContent,
  page:Number(button.querySelector('em').textContent)
 }));
 let currentPage=7;
 const chapterForPage=page=>chapters.reduce((active,chapter)=>page>=chapter.page?chapter:active,chapters[0]);
 const renderPage=()=>{
  pageInput.value=String(currentPage);
  if(pageNumberLabel) pageNumberLabel.textContent='✦ '+currentPage+' ✦';
  const active=chapterForPage(currentPage);
  chapters.forEach(chapter=>chapter.button.classList.toggle('active',chapter===active));
  document.getElementById('chapter-title').textContent=active.title;
  document.getElementById('chapter-title').setAttribute('data-page',String(currentPage));
 };
 const goToPage=value=>{
  const page=Math.floor(Number(value));
  if(!Number.isFinite(page)||page<1){pageInput.value=String(currentPage);return;}
  currentPage=page;
  renderPage();
 };
 document.getElementById('page-prev').addEventListener('click',()=>goToPage(currentPage-1));
 document.getElementById('page-next').addEventListener('click',()=>goToPage(currentPage+1));
 pageInput.addEventListener('change',()=>goToPage(pageInput.value));
 pageInput.addEventListener('keydown',event=>{if(event.key==='Enter'){goToPage(pageInput.value);pageInput.blur();}});
 document.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.target===pageInput)return;
  if(event.key==='ArrowLeft')goToPage(currentPage-1);
  if(event.key==='ArrowRight')goToPage(currentPage+1);
 });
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
  const page=Number(button.querySelector('em').textContent);
  goToPage(page);
 }));
 renderPage();
})();
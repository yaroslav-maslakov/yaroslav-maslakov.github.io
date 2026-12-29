(()=> {
  const compact=()=>Math.min(window.innerWidth,window.innerHeight)<=1024;
  const portrait=()=>window.matchMedia('(orientation: portrait)').matches;
  // Show the shared guidance on narrow portrait screens without relying on touch detection.
  if(!compact()||!portrait())return;
  const notice=document.createElement('aside');
  notice.className='eldaria-orientation';
  notice.setAttribute('role','dialog');
  notice.setAttribute('aria-modal','false');
  notice.setAttribute('aria-label','Порада щодо орієнтації екрана');
  notice.innerHTML='<div class="eldaria-orientation__panel"><button class="eldaria-orientation__close" type="button" aria-label="Закрити підказку">×</button><svg viewBox="0 0 96 96" aria-hidden="true"><rect x="26" y="12" width="44" height="72" rx="7"/><path d="M38 22h20M42 74h12M12 43a36 36 0 0 1 59-25M71 18l1-13m-1 13-13-1"/></svg><strong>Відкрий Ельдарію на повну</strong><p>Поверни пристрій горизонтально, щоб книга розгорнулася перед тобою.</p></div>';
  document.body.appendChild(notice);
  let dismissed=false;
  const update=()=>{
    if(!compact()) { notice.classList.add('is-hidden'); return; }
    if(portrait()&&!dismissed) notice.classList.remove('is-hidden');
    else notice.classList.add('is-hidden');
  };
  notice.querySelector('button').addEventListener('click',()=>{dismissed=true;notice.classList.add('is-hidden')});
  window.addEventListener('orientationchange',update);
  window.addEventListener('resize',update);
  const orientation=window.matchMedia('(orientation: portrait)');
  if(orientation.addEventListener) orientation.addEventListener('change',update);
})();
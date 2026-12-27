(() => {
  const SUPABASE_URL = "https://fjdwyhzfqchrnxozeitv.supabase.co";
  const SUPABASE_KEY = "sb_publishable_FC0q0WxXkHjTN73GucTQng_bx8g3cmC";
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const isEN = document.documentElement.lang === 'en';
  const t = (ua, en) => isEN ? en : ua;
  const escapeHTML = (value='') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dateField = { articles:'publication_date', research:'research_date', publications:'publication_date' };
  const hasLocalizedValue = value => value !== null && value !== undefined && String(value).trim() !== '';
  const localizedValue = (row, uaField, enField) => {
    const current = isEN ? row[enField] : row[uaField];
    const alternate = isEN ? row[uaField] : row[enField];
    return hasLocalizedValue(current) ? current : hasLocalizedValue(alternate) ? alternate : '';
  };
  const normalize = row => {
    const source = row.__source;
    const publicationName = localizedValue(row, 'publication_name_ua', 'publication_name_en');
    const title = localizedValue(row, 'title_ua', 'title_en') || publicationName;
    const excerpt = localizedValue(row, 'excerpt_ua', 'excerpt_en') || localizedValue(row, 'description_ua', 'description_en');
    const category = source==='articles' || source==='research'
      ? (row.category || '')
      : (publicationName || (isEN ? 'Publication' : 'Публікація'));
    return { ...row, source, title, excerpt, category, date:row[dateField[source]], image:row.main_image, imageAlt:localizedValue(row, 'caption_ua', 'caption_en') || title, imageCaption:localizedValue(row, 'caption_ua', 'caption_en'), slug:row.slug };
  };
  async function fetchPublished(source, pageSize=500) {
    const all=[]; let from=0;
    while(true){
      const {data,error}=await db.from(source).select('*').eq('status','published').order(dateField[source],{ascending:false}).range(from,from+pageSize-1);
      if(error) { console.warn(`Не вдалося завантажити ${source}`,error.message); break; }
      all.push(...(data||[]));
      if(!data || data.length<pageSize) break;
      from+=pageSize;
    }
    return all.map(row=>normalize({...row,__source:source}));
  }
  async function fetchAllPublished() {
    const groups=await Promise.all(['articles','research','publications'].map(s=>fetchPublished(s)));
    return groups.flat().sort((a,b)=>new Date(b.date||b.created_at||0)-new Date(a.date||a.created_at||0));
  }
  function detailURL(item, section='') { const params=new URLSearchParams({slug:item.slug||''}); if(section) params.set('section',section); return `/${isEN?'en':'uk'}/material/?${params.toString()}`; }
  function cardHTML(item, compact=false, detailSection='') {
    const img=item.image ? `<img class="page-card-image" loading="lazy" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.imageAlt||item.title)}">` : '';
    const date=item.date ? new Date(item.date+'T00:00:00').toLocaleDateString(isEN?'en-GB':'uk-UA') : '';
    const collection = item.source === 'publications' ? (item.publication_name_en?.trim() ? (isEN ? item.publication_name_en : (item.publication_name_ua?.trim() ? item.publication_name_ua : item.publication_name_en)) : item.publication_name_ua) : '';
    const materialType = item.source === 'publications' ? (item.publication_type === 'academic' ? t('Академічна публікація','Academic publication') : t('Медійна публікація','Media publication')) : item.category;
    if(compact) return `<a class="page-card material-card latest-material-card no-image" href="${detailURL(item,detailSection)}"><div class="page-card-copy"><div class="page-card-type">${escapeHTML(materialType||'')}</div>${item.title?`<h2>${escapeHTML(item.title)}</h2>`:''}${collection?`<p class="latest-collection">${escapeHTML(collection)}</p>`:''}</div></a>`;
    return `<a class="page-card material-card${item.image?'':' no-image'}" href="${detailURL(item,detailSection)}">${img}<div class="page-card-copy"><div class="page-card-type">${escapeHTML(item.category)}</div><h2>${escapeHTML(item.title)}</h2>${item.excerpt?`<p class="page-card-excerpt">${escapeHTML(item.excerpt)}</p>`:''}<span class="material-date">${escapeHTML(date)}</span></div></a>`;
  }
  function renderList(node, items, emptyText, compact=false, detailSection='') {
    if(!node) return;
    node.innerHTML=items.length?items.map(item=>cardHTML(item,compact,detailSection)).join(''):`<p class="empty-state">${escapeHTML(emptyText)}</p>`;
  }
  async function loadHome() {
    const node=document.querySelector('[data-latest-materials]'); if(!node)return;
    node.innerHTML=`<p>${t('Завантаження матеріалів…','Loading materials…')}</p>`;
    const items=await fetchAllPublished();
    renderList(node,items.slice(0,3),t('Опублікованих матеріалів поки немає.','No published materials yet.'),true);
  }
  async function loadListing() {
    const node=document.querySelector('[data-material-list]'); if(!node)return;
    node.innerHTML=`<p>${t('Завантаження матеріалів…','Loading materials…')}</p>`;
    const [articles,research,publications]=await Promise.all(
  ['articles','research','publications'].map(source => fetchPublished(source))
);
    const isAcademic=node.dataset.materialList==='academic';
    let items=[];
    if(isAcademic) {
      items=[...publications.filter(x=>x.publication_type==='academic'),...research.filter(x=>x.category==='Академічні матеріали')];
    } else {
      items=[...articles,...research.filter(x=>x.category!=='Академічні матеріали'),...publications.filter(x=>x.publication_type==='media')];
    }
    items.sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
    renderList(node,items,t('Опублікованих матеріалів поки немає.','No published materials yet.'),false,isAcademic?'academic':'author');
  }
  async function loadSearch() {
    const node=document.querySelector('[data-search-results]'); if(!node)return;
    const input=document.querySelector('[data-search-input]');
    if(input) input.value = new URLSearchParams(location.search).get('q') || '';
    const form=document.querySelector('[data-search-form]');
    const run=async()=>{
      const q=(input?.value||'').trim().toLocaleLowerCase(isEN?'en':'uk');
      const items=await fetchAllPublished();
      const found=q?items.filter(x=>[x.title,x.excerpt,x.category,x.content_ua,x.content_en,x.description_ua,x.description_en].filter(Boolean).join(' ').toLocaleLowerCase(isEN?'en':'uk').includes(q)):[];
      renderList(node,found,t('Нічого не знайдено. Спробуйте інший запит.','No results. Try another search.'));
      const count=document.querySelector('[data-search-count]'); if(count)count.textContent=q?`${found.length} ${t('результатів','results')}`:'';
    };
    form?.addEventListener('submit',e=>{e.preventDefault();run();});
    if(input?.value)run();
  }
  async function loadDetail() {
    const node=document.querySelector('[data-material-detail]'); if(!node)return;
    const slug=new URLSearchParams(location.search).get('slug');
    if(!slug){node.innerHTML=`<p>${t('Матеріал не знайдено: у посиланні немає slug.','Material not found: slug is missing.')}</p>`;return;}
    const sources=['articles','research','publications'];
    const results=await Promise.all(sources.map(async source=>{
      const {data,error}=await db.from(source).select('*').eq('slug',slug).eq('status','published').maybeSingle();
      if(error)console.warn(source,error.message);
      return data?normalize({...data,__source:source}):null;
    }));
    const item=results.find(Boolean);
    if(!item){node.innerHTML=`<p>${t('Матеріал не знайдено або він ще не опублікований.','Material not found or not published.')}</p>`;return;}
    const title=item.title || t('Без назви','Untitled');
    document.title=`${title} — ${t('Ярослав Маслаков','Yaroslav Maslakov')}`;
    const body=localizedValue(item, 'content_ua', 'content_en');
    const plainBody=body.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
    const desc=(item.excerpt||plainBody||title).slice(0,155);
    document.querySelector('meta[name="description"]')?.setAttribute('content',desc);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content',title);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content',desc);
    document.querySelector('meta[property="og:url"]')?.setAttribute('content',location.href);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href',location.href.split('?')[0]+'?slug='+encodeURIComponent(slug));
    const date=item.date?new Date(item.date+'T00:00:00').toLocaleDateString(isEN?'en-GB':'uk-UA'):'';
    document.querySelector('meta[property="og:image"]')?.setAttribute('content',item.image||'https://yaroslav-maslakov.github.io/images/profile/profile_photo.webp');
    const safeBody=window.DOMPurify?DOMPurify.sanitize(body,{ADD_TAGS:['iframe','video','source'],ADD_ATTR:['allow','allowfullscreen','frameborder','scrolling','controls','poster','src','type','width','height']}):body;
    const bodyHTML=safeBody || (item.excerpt ? `<p>${escapeHTML(item.excerpt)}</p>` : '');
    node.innerHTML=`<article class="material-article"><div class="page-header"><div class="page-card-type">${escapeHTML(item.category)}</div><h1>${escapeHTML(title)}</h1><p class="material-date">${escapeHTML(date)}</p>${item.excerpt?`<p class="material-lead">${escapeHTML(item.excerpt)}</p>`:''}</div>${item.image?`<figure class="material-cover"><img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.imageAlt||title)}">${item.imageCaption?`<figcaption>${escapeHTML(item.imageCaption)}</figcaption>`:''}</figure>`:''}${bodyHTML?`<div class="material-body">${bodyHTML}</div>`:''}<div class="material-share"><button type="button" data-copy-link>${t('КОПІЮВАТИ ПОСИЛАННЯ','COPY LINK')}</button><a target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(location.href)}&text=${encodeURIComponent(title)}">Telegram</a><a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href)}">Facebook</a><a target="_blank" rel="noopener" href="viber://forward?text=${encodeURIComponent(title+' '+location.href)}">Viber</a><a target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(title+' '+location.href)}">WhatsApp</a><button type="button" data-native-share>${t('ПОШИРИТИ','SHARE')}</button></div><p class="copy-feedback" aria-live="polite"></p><section class="related-section"><h2>${t('Читайте також','Related materials')}</h2><div class="page-cards" data-related-list></div></section></article>`;
    node.querySelector('[data-copy-link]')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);node.querySelector('.copy-feedback').textContent=t('Посилання скопійовано.','Link copied.');}catch{node.querySelector('.copy-feedback').textContent=location.href;}});
    node.querySelector('[data-native-share]')?.addEventListener('click',async()=>{if(navigator.share){try{await navigator.share({title,url:location.href});}catch{}}else{await navigator.clipboard.writeText(location.href);node.querySelector('.copy-feedback').textContent=t('Посилання скопійовано.','Link copied.');}});
    const related=(await fetchAllPublished()).filter(x=>x.slug!==slug && x.category===item.category).slice(0,3);
    renderList(node.querySelector('[data-related-list]'),related,t('Інших матеріалів цієї категорії поки немає.','No related materials yet.'));
    node.querySelector('.material-body')?.addEventListener('copy',e=>{
      const selection=window.getSelection()?.toString(); if(!selection)return;
      e.preventDefault(); const text=`${selection}\n\n${t('Джерело','Source')}: ${location.href}`;
      e.clipboardData?.setData('text/plain',text);
    });
    const schema={'@context':'https://schema.org','@type':'Article','headline':title,'description':desc,'datePublished':item.date||undefined,'image':item.image||undefined,'author':{'@type':'Person','name':'Yaroslav Maslakov'},'mainEntityOfPage':location.href};
    const ld=document.createElement('script');ld.type='application/ld+json';ld.textContent=JSON.stringify(schema);document.head.appendChild(ld);
  }
  document.addEventListener('DOMContentLoaded',()=>{loadHome();loadListing();loadSearch();loadDetail();});
  window.SiteApp={db,fetchAllPublished};
})();

(() => {
 const list=document.getElementById('chapterList');
 const profile=document.querySelector('.left-content');
 const contents=document.querySelector('.right-content');
 const spread=document.getElementById('detailSpread');
 const title=document.getElementById('detailTitle');
 const text=document.getElementById('detailText');
 const asideTitle=document.getElementById('detailAsideTitle');
 const back=document.getElementById('detailBack');
 const data={
  story:['Історія','Тут відображатиметься поточна сцена пригоди, текст оповіді та доступні рішення журналіста.','Сторінки теперішнього'],
  inventory:['Речі та спорядження','На початку шляху при журналісті лише блокнот і олівець. Нові речі з’являтимуться тут у міру пригоди.','Те, що мандрує з тобою'],
  journal:['Хроніка подій','Послідовність зустрічей, рішень, завдань і важливих відкриттів.','Сліди минулих днів'],
  map:['Мапа світу','Тут поступово відкриватимуться досліджені місця, шляхи та регіони.','Землі, що відкриваються'],
  relations:['Люди та зв’язки','Персонажі, з якими перетнеться шлях журналіста, рівень довіри та репутація.','Ті, кого зустрінеш'],
  dice:['Книга випадку','Історія перевірок із результатами кубиків, модифікаторами та складністю.','Коли долю вирішує випадок']
 };
 function open(key){
  const item=data[key]; if(!item)return;
  title.textContent=item[0]; text.textContent=item[1]; asideTitle.textContent=item[2];
  profile.hidden=true; contents.hidden=true; spread.hidden=false;
  document.querySelectorAll('.chapter').forEach(x=>x.classList.toggle('selected',x.dataset.section===key));
  window.scrollTo({top:0,behavior:'smooth'});
 }
 function home(){
  spread.hidden=true; profile.hidden=false; contents.hidden=false;
  document.querySelectorAll('.chapter').forEach(x=>x.classList.remove('selected'));
 }
 document.querySelectorAll('.chapter').forEach(button=>button.addEventListener('click',()=>open(button.dataset.section)));
 back.addEventListener('click',home);
 document.querySelectorAll('.ribbon-item').forEach(button=>button.addEventListener('click',()=>{
  const key={person:'story',inventory:'inventory',map:'map',journal:'journal'}[button.dataset.quick];
  if(key)open(key);else home();
 }));
})();
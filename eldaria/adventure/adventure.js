(() => {
 const list=document.getElementById('chapterList'), detail=document.getElementById('chapterDetail');
 const title=document.getElementById('detailTitle'), text=document.getElementById('detailText');
 const data={
  story:['Історія','Тут відображатиметься поточна сцена пригоди, текст оповіді та доступні рішення журналіста.'],
  inventory:['Речі та спорядження','На початку шляху при журналісті лише блокнот і олівець. Нові речі з’являтимуться тут у міру пригоди.'],
  journal:['Хроніка подій','Послідовність зустрічей, рішень, завдань і важливих відкриттів.'],
  map:['Мапа світу','Тут поступово відкриватимуться досліджені місця, шляхи та регіони.'],
  relations:['Люди та зв’язки','Персонажі, з якими перетнеться шлях журналіста, рівень довіри та репутація.'],
  dice:['Книга випадку','Історія перевірок із результатами кубиків, модифікаторами та складністю.']
 };
 function open(key){const item=data[key];if(!item)return;title.textContent=item[0];text.textContent=item[1];list.hidden=true;detail.hidden=false;}
 function home(){detail.hidden=true;list.hidden=false;}
 document.querySelectorAll('.chapter').forEach(button=>button.addEventListener('click',()=>open(button.dataset.section)));
 document.getElementById('detailBack').addEventListener('click',home);
 document.querySelectorAll('.ribbon-item').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('.ribbon-item').forEach(x=>x.classList.remove('active'));button.classList.add('active');
  const key={person:'story',inventory:'inventory',map:'map',journal:'journal'}[button.dataset.quick];
  if(key)open(key);else home();
  if(button.dataset.quick==='person'){title.textContent='Мандрівник';text.textContent='Портрет, стан, характеристики та розвиток журналіста.';}
 }));
})();
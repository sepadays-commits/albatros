'use strict';
const cargoes = {
  coil: {name:'Рулон металла', dims:['Наружный диаметр','Внутренний диаметр','Ширина рулона'], zones:['Наружная поверхность','Сердечник','Торцы'], shapes:[
    'M66 32 L142 20 A38 48 0 0 1 153 113 L76 126 A38 48 0 0 0 66 32Z',
    'M72 62 a12 17 0 1 0 .1 0Z',
    'M72 31 a38 48 0 1 0 .1 0Z M72 62 a12 17 0 1 0 .1 0Z']},
  drum: {name:'Кабель на барабане', dims:['Диаметр щёк','Ширина между щёками','Диаметр намотки'], zones:['Кабельная намотка','Щёки барабана'], shapes:[
    'M65 47 L147 28 A25 39 0 0 1 157 100 L73 120Z',
    'M146 15 a30 50 0 1 1 -.1 0Z M146 29 a19 36 0 1 0 .1 0Z M65 34 a30 50 0 1 0 .1 0Z M65 74 a7 10 0 1 0 .1 0Z']}
};
const el = id => document.getElementById(id);
const requested = new URLSearchParams(location.search).get('cargo');
let kind = Object.hasOwn(cargoes, requested) ? requested : 'coil';
const drafts = {};
let step = 0;
const data = () => drafts[kind] ||= {dims:[], quantity:'1', zones:[], note:''};
const headings = ['Вид и размеры груза','Требования к защите','Ваша спецификация'];
const form = el('form');
function addField(parent, title, input) {
  const label = document.createElement('label');
  label.className = 'field';
  label.append(title,input);
  parent.append(label);
}
function numberField(parent, title, value, save, integer=false) {
  const input = document.createElement('input');
  Object.assign(input,{type:'number',step:integer?'1':'any',required:true,value:value || ''});
  input.min = integer?'1':'0';
  input.addEventListener('input',()=>{save(input.value); validateDimensions(); preview();});
  addField(parent,title,input);
  return input;
}
let dimInputs = [];
function validateDimensions() {
  for (const input of dimInputs) input.setCustomValidity(input.value && Number(input.value)<=0?'Введите размер больше нуля.':'');
  if (kind==='coil' && +data().dims[1]>=+data().dims[0] && +data().dims[0]>0) dimInputs[1].setCustomValidity('Внутренний диаметр должен быть меньше наружного.');
  if (kind==='drum' && +data().dims[2]>+data().dims[0] && +data().dims[0]>0) dimInputs[2].setCustomValidity('Диаметр намотки не может превышать диаметр щёк.');
}
function dimensions(parent) {
  const select = document.createElement('select');
  for (const [key,c] of Object.entries(cargoes)) select.add(new Option(c.name,key,false,key===kind));
  select.onchange=()=>{kind=select.value; render(); el('inputs').querySelector('select').focus();};
  addField(parent,'Тип груза',select);
  const fields = document.createElement('div');
  fields.className='fields'; parent.append(fields);
  dimInputs = cargoes[kind].dims.map((name,i)=>numberField(fields,name+' (мм)',data().dims[i],v=>data().dims[i]=v));
  numberField(fields,'Количество грузовых мест (шт.)',data().quantity,v=>data().quantity=v,true);
  validateDimensions();
}
function protection(parent) {
  const group=document.createElement('fieldset');
  group.innerHTML='<legend>Какие зоны нужно защитить?</legend><p>Если потребуется подбор специалистом, оставьте выбор открытым.</p>';
  cargoes[kind].zones.forEach((zone,i)=>{
    const label=document.createElement('label'), box=document.createElement('input');
    label.className='choice'; box.type='checkbox'; box.checked=data().zones.includes(i);
    box.onchange=()=>{data().zones=box.checked?[...data().zones,i]:data().zones.filter(z=>z!==i);preview();};
    label.append(box,zone);group.append(label);
  });
  parent.append(group);
  const note=document.createElement('textarea');note.rows=3;note.value=data().note;
  note.oninput=()=>data().note=note.value;
  addField(parent,'Условия перевозки и пожелания (необязательно)',note);
}
const previous = [];
function describe(type, d) {
  const c=cargoes[type];
  return [c.name,...c.dims.map((name,i)=>name+' — '+d.dims[i]+' мм'),
    'Количество грузовых мест — '+d.quantity+' шт.',
    'Зоны защиты — '+(c.zones.filter((_,i)=>d.zones.includes(i)).join(', ')||'подбор специалистом'),
    ...(d.note.trim()?['Пожелания — '+d.note.trim()]:[])].join('\n');
}
function specification() {
  const positions = [...previous, {type:kind, values:data()}];
  return ['Запрос на защитную упаковку · ООО «Альбатрос»', ...positions.map((item, i) =>
    'Позиция ' + (i+1) + '. ' + describe(item.type,item.values)),
    'Стоимость и исполнение требуют согласования с производителем.'].join('\n\n');
}
function extraButton(parent, title, action) {
  const button=document.createElement('button');
  button.type='button';button.className='extra';button.textContent=title;
  button.onclick=action;parent.append(button);
}
function resumeLast(){
  const item=previous.pop();
  kind=item.type;drafts[kind]=item.values;step=2;render();el('heading').focus();
}
function addPosition(){
  previous.push({type:kind, values:JSON.parse(JSON.stringify(data()))});
  for(const key of Object.keys(drafts)) delete drafts[key];
  step=0;render();el('heading').focus();
}
function preview(){
  const c=cargoes[kind], d=data();
  el('cargoTitle').textContent=c.name;
  el('drawing').innerHTML='<svg aria-hidden="true" viewBox="0 0 215 150">'+c.shapes.map((path,i)=>
    '<path fill-rule="evenodd" stroke="#d4e0e3" stroke-width="1.7" fill="'+(d.zones.includes(i)?'#db792f':['#637f8d','#334c5a','#465f6c'][i])+'" d="'+path+'"/>').join('')+'</svg>';
  el('caption').textContent=c.dims.map((name,i)=>d.dims[i]?name+' — '+d.dims[i]+' мм':'').filter(Boolean).join(' · ')||'Размеры появятся здесь после ввода.';
}
function render(){
  const parent=el('inputs');parent.replaceChildren();
  el('step').textContent='Позиция '+(previous.length+1)+' · Шаг '+(step+1)+' из 3';el('heading').textContent=headings[step];
  el('back').hidden=step===0;
  el('next').textContent=['Выбрать защиту →','Посмотреть итог →','Скачать спецификацию (.txt)'][step];
  if(step===0) {dimensions(parent);if(previous.length) extraButton(parent,'Отменить добавление позиции',resumeLast);}
  if(step===1) protection(parent);
  if(step===2){const p=document.createElement('p');p.className='summary';p.textContent=specification();parent.append(p);extraButton(parent,'Добавить ещё позицию',addPosition);}
  preview();
}
function move(delta){step+=delta;render();el('heading').focus();}
el('back').onclick=()=>move(-1);
form.onsubmit=event=>{
  event.preventDefault();
  if(step<2) {move(1);return;}
  const url=URL.createObjectURL(new Blob(['\uFEFF',specification()],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='Альбатрос-спецификация.txt';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
render();
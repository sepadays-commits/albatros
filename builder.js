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
const data = () => drafts[kind] ||= {dims:[], quantity:'1', zones:[], skipped:[], note:''};
const headings = () => ['Груз и размеры', ...cargoes[kind].zones, 'Перевозка', 'Спецификация'];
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
function protection(parent, index) {
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = 'Включить эту зону в запрос на упаковку?';
  group.append(legend);
  const draft = data();
  const current = draft.zones.includes(index) ? 'include' : draft.skipped.includes(index) ? 'skip' : 'ask';
  for (const [value, title] of [['include','Включить в спецификацию'], ['skip','Защита не требуется'], ['ask','Уточнить у специалиста']]) {
    const label = document.createElement('label');
    label.className = 'zone-option';
    const radio = document.createElement('input');
    Object.assign(radio, {type:'radio', name:'zone', value, checked:value===current});
    radio.onchange = () => {
      draft.zones = draft.zones.filter(z => z !== index);
      draft.skipped = draft.skipped.filter(z => z !== index);
      if (value === 'include') draft.zones.push(index);
      if (value === 'skip') draft.skipped.push(index);
      preview();
    };
    label.append(radio,title);
    group.append(label);
  }
  parent.append(group);
}
function transport(parent) {
  const note=document.createElement('textarea');note.rows=3;note.value=data().note;
  note.oninput=()=>data().note=note.value;
  addField(parent,'Условия перевозки и пожелания (необязательно)',note);
}
const previous = [];
function describe(type, d) {
  const c=cargoes[type];
  return [c.name,...c.dims.map((name,i)=>name+' — '+d.dims[i]+' мм'),
    'Количество грузовых мест — '+d.quantity+' шт.',
    ...c.zones.map((zone,i)=>zone+' — '+(d.zones.includes(i)?'включить':d.skipped.includes(i)?'защита не требуется':'уточнить у специалиста')),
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
  kind=item.type;drafts[kind]=item.values;step=headings().length-1;render();el('heading').focus();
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
    '<path fill-rule="evenodd" stroke="'+(i===step-1?'#fff0bf':'#d4e0e3')+'" stroke-width="'+(i===step-1?3:1.7)+'" fill="'+(d.zones.includes(i)?'#db792f':['#637f8d','#334c5a','#465f6c'][i])+'" d="'+path+'"/>').join('')+'</svg>';
  el('caption').textContent=c.dims.map((name,i)=>d.dims[i]?name+' — '+d.dims[i]+' мм':'').filter(Boolean).join(' · ')||'Размеры появятся здесь после ввода.';
}
function render(){
  const parent=el('inputs');parent.replaceChildren();
  const titles = headings();
  const last = titles.length - 1;
  el('step').textContent = 'Позиция '+(previous.length+1)+' · Шаг '+(step+1)+' из '+titles.length;
  const progress = el('progress');
  progress.replaceChildren();
  titles.forEach((title,i) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = (i+1)+' · '+title;
    button.disabled = i >= step;
    if (i === step) button.setAttribute('aria-current','step');
    button.onclick = () => move(i-step);
    item.append(button);
    progress.append(item);
  });
  el('heading').textContent=titles[step];
  el('back').hidden=step===0;
  el('next').textContent=step===last?'Скачать спецификацию (.txt)':step===last-1?'Проверить спецификацию':'Далее';
  if(step===0) {dimensions(parent);if(previous.length) extraButton(parent,'Отменить добавление позиции',resumeLast);}
  else if(step<last-1) protection(parent,step-1);
  else if(step===last-1) transport(parent);
  else {const p=document.createElement('p');p.className='summary';p.textContent=specification();parent.append(p);extraButton(parent,'Добавить ещё позицию',addPosition);}
  preview();
}
function move(delta){step+=delta;render();el('heading').focus();}
el('back').onclick=()=>move(-1);
form.onsubmit=event=>{
  event.preventDefault();
  if(step<headings().length-1) {move(1);return;}
  const url=URL.createObjectURL(new Blob(['\uFEFF',specification()],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='Альбатрос-спецификация.txt';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
render();
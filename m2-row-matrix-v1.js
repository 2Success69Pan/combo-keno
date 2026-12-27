(function(){
'use strict';
const ID='m2RowsPanel',KEY='combo-m2-rows-v1';
const q=id=>document.getElementById(id);
const settings=(()=>{try{return JSON.parse(sessionStorage.getItem(KEY)||'{}')||{}}catch{return {}}})();
const st=Object.assign({count:50,reverse:true,numbers:true,sum:false,fort:false,winnerOnly:false,transitions:false,transitionOnly:false,even:'all',empty:0,reduce:0,temp:false,filter:'all',marks:[],view:'rows',selected:0,selectedWinner:0,perDraw:[],order:[],trg:false,mirror:false,mirrorOnly:false,unitsOnly:false,act:false,onlySelected:false,checkMode:false,checks:[],rowMode:false,selectedRows:[]},settings);
if(st.transitionOnly)st.transitions=true;
const selectedRows=new Set(st.rowMode&&Array.isArray(st.selectedRows)?st.selectedRows.filter(n=>Number.isInteger(n)&&n>=1&&n<=8):[]);
const marks=new Set(Array.isArray(st.marks)?st.marks:[]);
const checks=new Set(Array.isArray(st.checks)?st.checks.filter(k=>typeof k==='string'&&/^\d+:[1-8]$/.test(k)):[]);
const checkedClass=key=>checks.has(key)?' m2-checked':'';
const checkAttrs=key=>st.checkMode?' tabindex="0" role="checkbox" aria-checked="'+checks.has(key)+'" aria-label="Отметка '+key+'"':'';
function toggleCheck(cell){
 const key=cell.dataset.m2Cell;
 if(checks.has(key))checks.delete(key);else checks.add(key);
 cell.classList.toggle('m2-checked',checks.has(key));
 cell.setAttribute('aria-checked',String(checks.has(key)));
 save();
}
const visibleRows=new Set(Array.isArray(st.perDraw)?st.perDraw.map(Number):[]);
const orderedRows=new Set(Array.isArray(st.order)?st.order.map(Number):[]);
// Keep exact identities across both views. Older sessions stored only endings.
const actNumbers=new Set(Array.isArray(st.actNumbers)?st.actNumbers.filter(n=>Number.isInteger(n)&&n>=1&&n<=80):[]);
function setEnding(digit,selected){
 for(let n=digit||10;n<=80;n+=10){
  if(selected)actNumbers.add(n);else actNumbers.delete(n);
 }
}
if(!Array.isArray(st.actNumbers)&&st.act&&Array.isArray(st.actDigits)){
 for(const d of st.actDigits)if(Number.isInteger(d)&&d>=0&&d<=9)setEnding(d,true);
}
delete st.actDigits;
const hiddenDigits=new Set(st.unitsOnly&&Array.isArray(st.hiddenDigits)?st.hiddenDigits.filter(n=>Number.isInteger(n)&&n>=0&&n<=9):[]);

 if(!st.mirror)st.mirrorOnly=false;
const canFilter=()=>st.act&&actNumbers.size>0&&(!st.rowMode||selectedRows.size>0);
if(!canFilter())st.onlySelected=false;
const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify({...st,selectedRows:[...selectedRows],hiddenDigits:[...hiddenDigits],marks:[...marks],checks:[...checks],perDraw:[...visibleRows],order:[...orderedRows],actNumbers:[...actNumbers]}))}catch(e){}};
const esc=t=>String(t??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const valid=d=>d&&Number.isSafeInteger(Number(d.draw))&&Array.isArray(d.balls)&&d.balls.length===20&&d.balls.every(n=>Number.isInteger(Number(n))&&Number(n)>=1&&Number(n)<=80)&&new Set(d.balls.map(Number)).size===20;
const rowOf=n=>Math.floor((Number(n)-1)/10)+1;
const colOf=n=>((Number(n)-1)%10)+1;
const data=()=>typeof DRAWS==='undefined'?[]:DRAWS.filter(valid).slice(-st.count).sort((a,b)=>st.reverse?b.draw-a.draw:a.draw-b.draw);
const groups=d=>{const a=Array.from({length:9},()=>[]);for(const raw of d.balls)a[rowOf(raw)].push(Number(raw));return a};
const counts=d=>groups(d).map(x=>x.length);
const winner=d=>typeof drawColumn==='function'?drawColumn(d):null;
const rowWinner=d=>{const c=counts(d),mx=Math.max(...c.slice(1)),last=Array(9).fill(-1);d.balls.forEach((n,i)=>last[rowOf(n)]=i);return Array.from({length:8},(_,i)=>i+1).filter(n=>c[n]===mx).sort((a,b)=>last[a]-last[b])[0]};
const selectedOccupancy=count=>Number(st.filter)===4?count>=4:count===Number(st.filter);
const show=n=>st.even==='all'||(n%2===0)===(st.even==='even');
function mirrorSet(d){
 if(!st.mirror)return new Set();
 if(typeof getTableMirrorPairNumbers==='function')return getTableMirrorPairNumbers(d);
 const set=new Set(d.balls.map(Number)),out=new Set();
 for(const n of set){const rev=Number(String(n).padStart(2,'0').split('').reverse().join(''));if(rev!==n&&set.has(rev))out.add(n)}
 return out;
}
function fortSet(d){
 if(!st.fort)return new Set();
 if(typeof cmFortPairNumbers==='function')return cmFortPairNumbers(d);
 const set=new Set(d.balls.map(Number));return new Set([...set].filter(n=>set.has(81-n)));
}
const displayNumber=n=>st.unitsOnly?String(Number(n)%10):String(n).padStart(2,'0');
const label=(n,kind)=>'<span class="m2-num '+kind+'">'+String(n).padStart(2,'0')+'</span>';
function markup(){
 const root=q(ID);if(!root)return;
 const active=typeof matrixSlotMode!=='undefined'&&matrixSlotMode===2;
 root.hidden=!active;if(!active)return;
 const draws=data(),winIndex=Array(9).fill(-1),freq=Array(9).fill(0);
 const previousByDraw=st.transitions&&typeof DRAWS!=='undefined'?new Map(DRAWS.map(d=>[Number(d.draw),d])):null;
 draws.forEach((d,i)=>{const w=rowWinner(d);freq[w]++;if(winIndex[w]<0||!st.reverse)winIndex[w]=i});
 const btn=(action,name,active=false,attr='')=>'<button type="button" data-m2="'+action+'" class="'+(active?'active':'')+'" aria-pressed="'+!!active+'" '+attr+'>'+name+'</button>';
 const digitButtons='<span class="m2-digit-filters" role="group" aria-label="Скрыть цифры в режиме 01">'+[1,3,5,7,9,2,4,6,8,0].map(digit=>
  btn('hide-digit',digit,hiddenDigits.has(digit),'data-value="'+digit+'" aria-label="Скрыть цифру '+digit+'" '+(st.unitsOnly?'':'disabled'))
 ).join('')+'</span>';
 const toolbar='<div class="m2-toolbar"><strong>М2 · Матрица строк 01–80</strong>'+btn('close','✕')+btn('numbers','А',st.numbers)+
 '<select id="m2Depth" aria-label="Глубина">'+[20,50,100,200,500].map(n=>'<option value="'+n+'"'+(st.count===n?' selected':'')+'>'+n+'</option>').join('')+'</select>'+
 btn('sum','СУМ',st.sum)+btn('mirror','🪞 Зеркало',st.mirror)+btn('mirror-only','З1',st.mirror&&st.mirrorOnly,'title="Зеркало 1: оставить только зеркальные числа" aria-label="Зеркало 1 — только зеркальные числа" '+(st.mirror?'':'disabled'))+btn('fort','ФОРТ',st.fort)+
 btn('refresh','⟳ Обновить')+btn('reverse','↑↓ Перевернуть')+digitButtons+btn('temp','🌡 Температура',st.temp)+btn('trg','🔺 TRG',st.trg)+
 btn('even','ЧЁТ',st.even==='even')+btn('odd','НЕЧЁТ',st.even==='odd')+
 btn('winner-only','ЧСТ',st.winnerOnly,'title="Только числа выпавшего столба каждого тиража" aria-label="ЧСТ — числа выпавшего столба"')+btn('transitions','🔸 Переходы',st.transitions,'title="Повторы из предыдущего тиража: позиция откуда → куда"')+btn('transition-only','ТП',st.transitionOnly,'title="Только переходы — скрыть остальные числа" aria-label="ТП — только переходы"')+'</div>';
 const filter='<div class="m2-toolbar m2-filters"><span class="m2-caption">Чисел в строке</span>'+[0,1,2,3,4,'all'].map(n=>btn('filter',n==='all'?'ВСЕ':n===4?'4+':n,st.filter===n,'data-value="'+n+'"')).join('')+
 btn('rows','СТР',st.rowMode,'title="Выбор строк по заголовкам стр1–стр8" aria-label="Выбор строк"')+
 btn('check','✔',st.checkMode,'title="Ручные галочки: нажмите на любую клетку, повторно — убрать" aria-label="Режим ручных галочек"')+'</div>';
 const sliders='<div class="m2-sliders"><label>Пустые строки <input id="m2Empty" type="range" min="0" max="10" value="'+st.empty+'"><output>'+st.empty+'</output></label><label>Сократить частоту <input id="m2Reduce" type="range" min="0" max="20" value="'+st.reduce+'"><output>'+st.reduce+'</output></label><span class="m2-act-tools">'+
 btn('only-selected','R 01',st.onlySelected,'title="Только выделенные числа" aria-label="R 01 — только выбранные числа"'+(canFilter()?'':' disabled'))+
 btn('act','АКТ',st.act,st.unitsOnly?'title="Выделять по последней цифре"':'title="Выделять точные числа от 01 до 80"')+btn('units','01',st.unitsOnly,'title="Скрыть десятки / вернуть полные числа" aria-label="Показывать только единицы"')+'</span></div>';
 const fmax=Math.max(1,...freq.slice(1));
 const headers=Array.from({length:8},(_,i)=>{
  const row=i+1;
  const range=String(i*10+1).padStart(2,'0')+'–'+row*10;
  const label='стр'+row+'<small>'+range+'</small>';
  const content=st.rowMode?btn('select-row',label,selectedRows.has(row),'data-value="'+row+'" aria-label="Строка '+row+', '+range+'"'):label;
  return '<th scope="col" data-m2-row="'+row+'">'+content+'</th>';
 }).join('');
 const th='<thead><tr><th>Тираж</th>'+headers+'<th>ст</th><th>Дата/время</th></tr></thead>';
 const body=draws.map((d,i)=>{
  const buckets=groups(d),win=winner(d),rw=rowWinner(d),mirrors=mirrorSet(d),fort=fortSet(d);
  const previous=previousByDraw?.get(Number(d.draw)-1);
  const prevPositions=new Map(valid(previous)?previous.balls.map((n,j)=>[Number(n),j+1]):[]);
  const currentPositions=new Map(d.balls.map((n,j)=>[Number(n),j+1]));
  const inWinningColumn=n=>colOf(n)===win;
  const countCheck=buckets.slice(1).reduce((x,y)=>x+y.length,0);
  if(countCheck!==20)throw Error('M2 draw numbers distribution invalid '+d.draw);
  const cells=Array.from({length:8},(_,idx)=>{
   const k=idx+1,arr=buckets[k],numbers=orderedRows.has(Number(d.draw))?arr:arr.slice().sort((a,b)=>a-b);
   const occupied=arr.length,winRow=k===rw,isLast=winRow&&winIndex[k]===i;
   const trail=!winRow&&winIndex[k]>=0&&(st.reverse?i<winIndex[k]:i>winIndex[k]);
   const color=marks.has(d.draw+':'+k)?' marked':isLast?' latest':winRow?' past':trail?' trail':'';
   const filtered=st.filter!=='all'&&selectedOccupancy(occupied)?' occupancy':'';
   const actEnabled=st.act&&(!st.rowMode||selectedRows.has(k));
   const list=numbers.filter(n=>
    (!st.onlySelected||(actEnabled&&actNumbers.has(n)))&&
    (!st.winnerOnly||inWinningColumn(n))&&show(n)&&
    (!st.unitsOnly||!hiddenDigits.has(n%10))&&
    (!st.mirror||!st.mirrorOnly||mirrors.has(n))
   );
   const showAll=st.numbers||visibleRows.has(Number(d.draw))||orderedRows.has(Number(d.draw));
   const displayList=st.transitions&&(st.transitionOnly||!st.numbers)?list.filter(n=>prevPositions.has(n)):list;
   const cellsText=(st.sum&&!st.transitionOnly?'<span class="m2-sum">'+list.reduce((a,b)=>a+b,0)+'</span>':(showAll||st.transitions?displayList.map(n=>{
    let classes=[];
    const transition=st.transitions&&prevPositions.has(n);
    if(inWinningColumn(n))classes.push('winner-number');
    if(transition)classes.push('m2-transition-number');
    if(mirrors.has(n))classes.push('mirror-number');
    if(fort.has(n))classes.push('fort-number');
    if(actEnabled&&actNumbers.has(n))classes.push('m2-act-match');
    const actAttrs=actEnabled&&!st.checkMode?' data-m2-act-number="'+n+'" role="button" tabindex="0" aria-pressed="'+actNumbers.has(n)+'"':'';
    const from=prevPositions.get(n),to=currentPositions.get(n);
    const title=transition?'№'+(Number(d.draw)-1)+': позиция '+from+' → №'+d.draw+': позиция '+to+' · число '+n:(orderedRows.has(Number(d.draw))?'Выпал №'+to+': ':'')+n;
    return '<span class="m2-number '+classes.join(' ')+'"'+actAttrs+' title="'+esc(title)+'">'+(orderedRows.has(Number(d.draw))&&!transition?'<sup>'+to+'</sup>':'')+displayNumber(n)+(transition?'<span class="m2-transition-diamond" aria-hidden="true">♦</span><small class="m2-transition-pos">'+from+'→'+to+'</small>':'')+'</span>';
   }).join(st.unitsOnly?'<br>':' '):''));
   const key=d.draw+':'+k;
   return '<td data-m2-cell="'+key+'" data-m2-row="'+k+'" data-m2-count="'+occupied+'" class="'+color+filtered+checkedClass(key)+'"'+checkAttrs(key)+'>'+cellsText+'</td>';
  }).join('');
  const parity=d.balls.filter(x=>x%2===0).length;
  const countLine=parity===10?'=':parity>10?'II':'I';
  return '<tr><th class="m2-draw"><span>'+d.draw+'</span><button data-m2="order" data-draw="'+d.draw+'" class="'+(orderedRows.has(Number(d.draw))?'active':'')+'" title="В: порядок выпадения в своей строке">В</button><button data-m2="showrow" data-draw="'+d.draw+'" class="'+(visibleRows.has(Number(d.draw))?'active':'')+'" title="А: числа этого тиража">А</button></th>'+cells+'<td class="m2-winning" data-m2-winning="'+win+'" tabindex="0" title="Показать все выпавшие ст'+win+' выше и ниже"><span>'+win+'</span><small>'+countLine+'</small></td><td class="m2-date">'+esc(String(d.date||'').slice(0,5))+' '+esc(String(d.time||'').slice(0,5))+'</td></tr>';
 }).join('');
 const lastDraw=draws.length?Math.max(...draws.map(d=>Number(d.draw))):0;
 const empty=Array.from({length:st.empty},(_,i)=>'<tr><th>'+(lastDraw+i+1)+'</th>'+Array.from({length:8},(_,k)=>{const key=(lastDraw+i+1)+':'+(k+1);return '<td data-m2-row="'+(k+1)+'" class="m2-empty'+checkedClass(key)+'" data-m2-cell="'+key+'"'+checkAttrs(key)+'></td>'}).join('')+'<td>—</td><td>—</td></tr>').join('');
 const footer='<tfoot><tr><th>Частота</th>'+Array.from({length:8},(_,i)=>'<td data-m2-row="'+(i+1)+'">'+Math.max(0,freq[i+1]-st.reduce)+'</td>').join('')+'<td>ст</td><td>'+draws.length+' тир.</td></tr></tfoot>';
 root.classList.toggle('m2-check-mode',!!st.checkMode);
 root.innerHTML=toolbar+filter+sliders+'<div class="m2-info">Каждый тираж: 20 чисел. стр1: 01–10 · стр2: 11–20 · … · стр8: 71–80. Зелёный — числа фактически выпавшего столба; красный — зеркало; голубой — ФОРТ.'+(st.transitions?' 🔸 Повтор: позиция в предыдущем тираже → позиция в текущем. ТП — только переходы.':'')+'</div><div class="m2-scroll"><table class="m2-table">'+th+'<tbody>'+(st.reverse?empty+body:body+empty)+'</tbody>'+footer+'</table></div>';
 applyColumnSelection(root);
 if(selectedRows.size)applyRowSelection(root);
 if(st.temp){
  root.querySelectorAll('.m2-table tfoot td').forEach((cell,i)=>{
   if(i<8){const f=Math.max(0,freq[i+1]-st.reduce),red=Math.round(255*f/fmax);cell.style.color='rgb('+red+',0,'+(255-red)+')'}
  });
 }
}
function persistRender(preserve=true){
 const root=q(ID),scroll=root?.querySelector('.m2-scroll'),left=scroll?.scrollLeft||0,top=window.scrollY;
 if(!canFilter())st.onlySelected=false;
 save();markup();
 if(preserve){const next=root?.querySelector('.m2-scroll');if(next)next.scrollLeft=left;/* never scroll page to top */}
}
function applyColumnSelection(root){
 root.querySelectorAll('[data-m2-winning]').forEach(cell=>{
  const match=st.selectedWinner>0&&Number(cell.dataset.m2Winning)===st.selectedWinner;
  cell.classList.toggle('m2-winner-match',match);
 });
}
function applyRowSelection(root){
 root.querySelectorAll('[data-m2-row]').forEach(cell=>{
  const selected=selectedRows.has(Number(cell.dataset.m2Row));
  cell.classList.toggle('m2-row-selected',selected);
  if(cell.tagName==='TH'){
   const button=cell.querySelector('button');
   button.classList.toggle('active',selected);
   button.setAttribute('aria-pressed',String(selected));
  }
 });
}
function applyOccupancyFilter(root){
 root.querySelectorAll('[data-m2="filter"]').forEach(b=>{
  const value=b.dataset.value==='all'?'all':Number(b.dataset.value);
  const active=st.filter===value;
  b.classList.toggle('active',active);
  b.setAttribute('aria-pressed',String(active));
 });
 root.querySelectorAll('[data-m2-count]').forEach(cell=>{
  cell.classList.toggle('occupancy',st.filter!=='all'&&selectedOccupancy(Number(cell.dataset.m2Count)));
 });
}
document.addEventListener('click',e=>{
 const root=q(ID);if(!root||root.hidden||!root.contains(e.target))return;
 const b=e.target.closest('[data-m2]'),winnerCell=e.target.closest('[data-m2-winning]'),cell=e.target.closest('[data-m2-cell]'),numberNode=e.target.closest('[data-m2-act-number]');
 if(st.checkMode&&cell&&!b){toggleCheck(cell);return;}
 if(st.act&&numberNode&&!b){
  const n=Number(numberNode.dataset.m2ActNumber);
  if(Number.isInteger(n)&&n>=1&&n<=80){
   if(st.unitsOnly)setEnding(n%10,!actNumbers.has(n));
   else if(actNumbers.has(n))actNumbers.delete(n);else actNumbers.add(n);
   if(st.onlySelected){persistRender();return}
   root.querySelector('[data-m2="only-selected"]').disabled=!canFilter();
   root.querySelectorAll('[data-m2-act-number]').forEach(node=>{
    const matched=actNumbers.has(Number(node.dataset.m2ActNumber));
    node.classList.toggle('m2-act-match',matched);
    node.setAttribute('aria-pressed',String(matched));
   });
   save();
  }
  return;
 }
 if(winnerCell&&!b){
  const selected=Number(winnerCell.dataset.m2Winning);
  if(Number.isInteger(selected)&&selected>=1&&selected<=10){
   st.selectedWinner=st.selectedWinner===selected?0:selected;
   applyColumnSelection(root);
   save();
  }
  return;
 }
 if(cell&&!b){if(st.act)return;const key=cell.dataset.m2Cell;marks.has(key)?marks.delete(key):marks.add(key);persistRender();return}
 if(!b)return;
 const act=b.dataset.m2,val=b.dataset.value,id=Number(b.dataset.draw);
 if(act==='close'){if(typeof setMatrixSlotMode==='function')setMatrixSlotMode(2);return}
 if(act==='refresh'){markup();return}
 if(act==='numbers')st.numbers=!st.numbers;
 if(act==='sum')st.sum=!st.sum;
 if(act==='rows'){
  st.rowMode=!st.rowMode;
  if(!st.rowMode)selectedRows.clear();
 }
 if(act==='select-row'&&st.rowMode){
  const row=Number(val);
  if(selectedRows.has(row))selectedRows.delete(row);else selectedRows.add(row);
  if(st.act){
   // Rebuild digit controls when their active ranges change.
   persistRender();
   root.querySelector('[data-m2="select-row"][data-value="'+row+'"]').focus({preventScroll:true});
  }else{
   applyRowSelection(root);
   save();
  }
  return;
 }
 if(act==='check')st.checkMode=!st.checkMode;
 if(act==='only-selected'&&canFilter())st.onlySelected=!st.onlySelected;
 if(act==='units'){
  st.unitsOnly=!st.unitsOnly;
  if(!st.unitsOnly)hiddenDigits.clear();
 }
 if(act==='hide-digit'){
  if(!st.unitsOnly)return;
  const digit=Number(val);
  if(hiddenDigits.has(digit))hiddenDigits.delete(digit);else hiddenDigits.add(digit);
 }
 if(act==='act'){
  st.act=!st.act;
  actNumbers.clear();
 }
 if(act==='mirror'){st.mirror=!st.mirror;if(!st.mirror)st.mirrorOnly=false;}
 if(act==='mirror-only'){if(!st.mirror)return;st.mirrorOnly=!st.mirrorOnly;}
 if(act==='fort')st.fort=!st.fort;
 if(act==='reverse')st.reverse=!st.reverse;
 if(act==='temp')st.temp=!st.temp;
 if(act==='trg')st.trg=!st.trg;
 if(act==='even')st.even=st.even==='even'?'all':'even';
 if(act==='odd')st.even=st.even==='odd'?'all':'odd';
 if(act==='winner-only')st.winnerOnly=!st.winnerOnly;
 if(act==='transitions'){st.transitions=!st.transitions;if(!st.transitions)st.transitionOnly=false;}
 if(act==='transition-only'){st.transitionOnly=!st.transitionOnly;if(st.transitionOnly)st.transitions=true;}
 if(act==='filter'){
  const selected=val==='all'?'all':Number(val);
  st.filter=st.filter===selected&&selected!=='all'?'all':selected;
  applyOccupancyFilter(root);
  save();
  return;
 }
 if(act==='showrow'){visibleRows.has(id)?visibleRows.delete(id):visibleRows.add(id)}
 if(act==='order'){orderedRows.has(id)?orderedRows.delete(id):orderedRows.add(id)}
 persistRender();
});
document.addEventListener('keydown',e=>{
 const root=q(ID);if(!root||root.hidden||!root.contains(e.target))return;
 const checkCell=e.target.closest('[data-m2-cell]');
 if(st.checkMode&&checkCell&&(e.key==='Enter'||e.key===' ')){
  e.preventDefault();toggleCheck(checkCell);return;
 }
 const number=e.target.closest('[data-m2-act-number]');
 if(number&&st.act&&(e.key==='Enter'||e.key===' ')){
  e.preventDefault();number.click();return;
 }
 const cell=e.target.closest('[data-m2-winning]');
 if(cell&&(e.key==='Enter'||e.key===' ')){
  e.preventDefault();cell.click();
 }
});
document.addEventListener('change',e=>{
 const root=q(ID);if(!root||!root.contains(e.target))return;
 if(e.target.id==='m2Depth')st.count=Number(e.target.value);
 if(e.target.id==='m2Empty')st.empty=Number(e.target.value);
 if(e.target.id==='m2Reduce')st.reduce=Number(e.target.value);
 persistRender();
});
document.addEventListener('input',e=>{
 if(!['m2Empty','m2Reduce'].includes(e.target.id))return;
 const root=q(ID);if(!root||root.hidden)return;
 e.target.nextElementSibling.textContent=e.target.value;
});
const style=document.createElement('style');style.id='m2RowsStyle';style.textContent=[
 '#m2RowsPanel{border:1px solid #3c637d;border-radius:12px;padding:6px;background:#071e32;color:#eef7ff;margin:8px 0}',
 '#m2RowsPanel[hidden]{display:none!important}',
 '#m2RowsPanel .m2-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:5px 0 9px}',
 '#m2RowsPanel .m2-toolbar button,#m2RowsPanel .m2-toolbar select{min-height:38px;padding:7px;border:1px solid #416480;border-radius:8px;background:#173851;color:#eef7ff;font-weight:800;font-size:12px}',
 '#m2RowsPanel button.active{background:#207048!important;border-color:#74e5a3!important;color:white!important}',
 '#m2RowsPanel button[data-m2=mirror-only]:disabled{opacity:.45;cursor:not-allowed}',
 '#m2RowsPanel .m2-digit-filters{display:inline-grid;grid-template-columns:repeat(5,1.4rem);gap:2px}',
 '#m2RowsPanel .m2-digit-filters button{min-height:24px;padding:1px;border-radius:4px}',
 '#m2RowsPanel .m2-digit-filters button:disabled{opacity:.45}',
 '#m2RowsPanel .m2-digit-filters button.active{text-decoration:line-through}',
 '#m2RowsPanel .m2-caption{font-size:11px;color:#c4d8e8}',
 '#m2RowsPanel .m2-filters{gap:3px}',
 '#m2RowsPanel .m2-filters button[data-m2=rows]{margin-left:auto}',
 '@media(max-width:420px){#m2RowsPanel .m2-filters .m2-caption{flex:1 1 36px;min-width:36px;line-height:1.1}#m2RowsPanel .m2-filters button{padding-inline:3px}}',
 '@media(max-width:340px){#m2RowsPanel .m2-filters .m2-caption{flex-basis:100%}}',
 '#m2RowsPanel .m2-table th:has(button[data-m2=select-row]){padding:0}',
 '#m2RowsPanel .m2-table button[data-m2=select-row]{display:block;width:100%;min-height:36px;padding:2px 0;border:0;border-radius:0;background:#205675;color:white;font:inherit;line-height:1.2;cursor:pointer;touch-action:manipulation}',
 '#m2RowsPanel .m2-table .m2-row-selected{box-shadow:inset 2px 0 #62f8a1,inset -2px 0 #62f8a1}',
 '#m2RowsPanel .m2-table td.m2-row-selected{background-image:linear-gradient(#50f69a20,#50f69a20)}',
 '#m2RowsPanel .m2-table .m2-row-selected button[data-m2=select-row]{background:#14844e!important;box-shadow:inset 0 0 0 2px #62f8a1}',
 '#m2RowsPanel .m2-filters button{padding:5px;min-width:23px}',
 '#m2RowsPanel .m2-filters button[data-m2=check]{min-width:38px;color:#a9ffbe;border-color:#408963;font-size:23px;line-height:1}',
 '#m2RowsPanel .m2-check-mode [data-m2-cell],#m2RowsPanel.m2-check-mode [data-m2-cell]{cursor:pointer;touch-action:manipulation}',
 '#m2RowsPanel .m2-table td[data-m2-cell]{position:relative}',
 '#m2RowsPanel .m2-table td.m2-checked::after{content:"✔";display:block;width:max-content;margin:2px auto 0;padding:0 2px;border-radius:3px;background:#103b2c;color:#a9ffbe;font-size:13px;font-weight:900;line-height:1.1;pointer-events:none}',
 '#m2RowsPanel .m2-sliders{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin:5px 0;align-items:center}',
 '#m2RowsPanel .m2-sliders label{grid-column:1}',
 '#m2RowsPanel .m2-sliders .m2-act-tools{grid-column:2;grid-row:1 / span 2;display:flex;align-items:center;gap:5px;align-self:center}',
 '#m2RowsPanel .m2-sliders .m2-act-tools button{white-space:nowrap;min-width:43px;min-height:40px;padding:5px;border:1px solid #416480;border-radius:8px;background:#173851;color:#eef7ff;font-weight:800;font-size:13px}',
 '#m2RowsPanel .m2-sliders .m2-act-tools button:disabled{opacity:.55;cursor:not-allowed}',
 '#m2RowsPanel .m2-sliders label{display:flex;align-items:center;gap:5px;font-size:11px}',
 '#m2RowsPanel input[type=range]{width:92px;min-width:0;flex:0 1 92px;accent-color:#b66af4}',
 '#m2RowsPanel .m2-info{font-size:10px;color:#b4cddd;margin:6px 0}',
 '#m2RowsPanel .m2-scroll{max-width:100%;overflow-x:auto;overscroll-behavior-x:contain}',
 '#m2RowsPanel .m2-table{border-collapse:collapse;width:100%;min-width:0;table-layout:fixed;font-size:clamp(8px,2.2vw,11px)}',
 '#m2RowsPanel .m2-table td,#m2RowsPanel .m2-table th{border:1px solid #345672;padding:2px 1px;vertical-align:middle;text-align:center}',
 '#m2RowsPanel .m2-table thead th{background:#17405b;color:white;line-height:1.15}',
 '#m2RowsPanel .m2-table thead th small{display:block;font-size:8px;font-weight:500}',
 '#m2RowsPanel .m2-table th:first-child{width:14%}',
 '#m2RowsPanel .m2-table thead th:nth-last-child(2){width:6%}',
 '#m2RowsPanel .m2-table th:last-child{width:14%}',
 '#m2RowsPanel .m2-table td{background:#071e32;height:46px}',
 '#m2RowsPanel .m2-table td.trail{background:#71551e}',
 '#m2RowsPanel .m2-table td.past{background:#41586e}',
 '#m2RowsPanel .m2-table td.latest{background:#ffd03e;color:#13253a}',
 '#m2RowsPanel .m2-table td.marked{background:#27754c!important}',
 '#m2RowsPanel .m2-table td.occupancy{outline:2px solid #4bbff5;outline-offset:-2px}',
 '#m2RowsPanel .m2-draw{position:relative;background:#092237;padding:15px 2px 2px!important;font-size:10px}',
 '#m2RowsPanel .m2-draw button{position:absolute;top:1px;padding:0 3px;border:1px solid #648198;background:#1a3851;color:#e9f4fc;border-radius:3px;font-size:10px}',
 '#m2RowsPanel .m2-draw button[data-m2=order]{left:1px}',
 '#m2RowsPanel .m2-draw button[data-m2=showrow]{right:1px}',
 '#m2RowsPanel .m2-number{display:inline-block;margin:1px;padding:1px;border-radius:4px;font-weight:750;white-space:nowrap}',
 '#m2RowsPanel .m2-number[data-m2-act-number]{cursor:pointer;touch-action:manipulation}',
 '#m2RowsPanel .m2-number.m2-act-match{outline:2px solid #65ebff!important;outline-offset:0px;text-decoration:underline;text-decoration-thickness:2px;font-weight:900}',
 '#m2RowsPanel .m2-number.m2-transition-number{border:1px solid #ffc45d;box-shadow:0 0 0 1px #ffc45d55;background:#654719;color:#fff4d8;border-radius:6px;padding:1px 2px;white-space:nowrap}#m2RowsPanel .m2-number.m2-transition-number.winner-number{background:#12844f;border-color:#ffc45d}#m2RowsPanel .m2-transition-diamond{color:#ffd27b;font-size:.7em;vertical-align:middle;margin-left:1px}#m2RowsPanel .m2-transition-pos{display:block;color:#ffe1a1;font-size:clamp(7px,1.65vw,9px);line-height:1.05;font-weight:700;letter-spacing:-.3px}#m2RowsPanel button[data-m2=transitions]{white-space:nowrap}',
 '#m2RowsPanel .m2-number sup{font-size:7px;vertical-align:super;color:inherit}',
 '#m2RowsPanel .m2-number.winner-number{background:#12844f;color:white;border:1px solid #60f5a3}',
 '#m2RowsPanel .m2-number.mirror-number{box-shadow:inset 0 0 0 2px #ff5a61}',
 '#m2RowsPanel .m2-number.fort-number{outline:1px solid #55c0ff;outline-offset:-1px}',
 '#m2RowsPanel .m2-winning{background:#072238!important;cursor:pointer}',
 '#m2RowsPanel .m2-winning.m2-winner-match{background:#135d42!important;box-shadow:inset 0 0 0 2px #8dfbb9!important}',
 '#m2RowsPanel .m2-winning.m2-winner-match>span{outline:2px solid #b1ffcb;outline-offset:1px}',
 '#m2RowsPanel .m2-winning>span{display:inline-flex;background:#21ca72;color:#062b1b;border-radius:50%;min-width:24px;min-height:24px;align-items:center;justify-content:center;font-weight:900;font-size:14px}',
 '#m2RowsPanel .m2-winning small{display:block;font-size:8px}',
 '#m2RowsPanel .m2-date{background:#102b42!important;font-size:clamp(7px,1.8vw,10px);overflow-wrap:anywhere}',
 '#m2RowsPanel .m2-table tfoot td{height:25px;background:#102b42;font-weight:800}'
].join('\n');document.head.appendChild(style);
window.comboM2Render=markup;
window.comboM2Refresh=()=>{const root=q(ID);if(root&&!root.hidden)persistRender()};
})();

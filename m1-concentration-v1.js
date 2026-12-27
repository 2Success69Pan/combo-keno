(function(){
'use strict';
const KEY='combo-m1-config-v1',ARCH='combo-m1-archive-v1',PENDING='combo-m1-pending-v1',FIGURE_ARCH='combo-m1-figure-archive-v1';
const el=id=>document.getElementById(id);
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const state=Object.assign({depth:50,reverse:true,concentration:true,filter:'all',focus:0,svMode:'columns',archive:false,patternArchive:false,fort:true,parity:'all',sum:false,numbers:true,empty:0,reduce:0,marks:[],checkMode:false,checks:[],unitsOnly:false,act:false,actDigits:[]},read(KEY,{}));
state.empty=Math.max(0,Math.min(10,Math.trunc(Number(state.empty)||0)));
const checks=new Set(Array.isArray(state.checks)?state.checks.filter(k=>typeof k==='string'&&/^(?:\d+:[1-9]|s:\d+:(?:[1-9]|10))$/.test(k)):[]);
const actDigits=new Set(Array.isArray(state.actDigits)?state.actDigits.map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=9):[]);
if(!state.unitsOnly){state.act=false;actDigits.clear()}
const actEnabled=()=>state.unitsOnly&&state.act;
function toggleCheck(cell){
 const key=cell.dataset.m1Cell;
 if(checks.has(key))checks.delete(key);else checks.add(key);
 cell.classList.toggle('m1-checked',checks.has(key));
 cell.setAttribute('aria-checked',String(checks.has(key)));
 save();
}
function toggleDigit(root,digit){
 if(!Number.isInteger(digit)||digit<0||digit>9)return;
 if(actDigits.has(digit))actDigits.delete(digit);else actDigits.add(digit);
 root.querySelectorAll('[data-m1-act-digit]').forEach(node=>{
  const match=actDigits.has(Number(node.dataset.m1ActDigit));
  node.classList.toggle('m1-act-match',match);
  node.setAttribute('aria-pressed',String(match));
 });
 save();
}
let records=Array.isArray(read(ARCH,[]))?read(ARCH,[]):[],pending=read(PENDING,null);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({...state,checks:[...checks],actDigits:[...actDigits]}))}catch{}};
const saveRecords=()=>{try{localStorage.setItem(ARCH,JSON.stringify(records));localStorage.setItem(PENDING,JSON.stringify(pending))}catch{}};
const c=n=>((Number(n)-1)%9)+1, valid=d=>d&&Number.isSafeInteger(Number(d.draw))&&Array.isArray(d.balls)&&d.balls.length===20&&d.balls.every(n=>Number.isInteger(Number(n))&&n>=1&&n<=80);
const draws=()=>typeof DRAWS==='undefined'?[]:DRAWS.filter(valid).slice().sort((a,b)=>a.draw-b.draw);
const nums=d=>d.balls.map(Number);
const count=d=>{const a=Array(10).fill(0);for(const n of d.balls)a[c(n)]++;return a};
const buckets=d=>{const a=Array.from({length:10},()=>[]);for(const n of d.balls)a[c(n)].push(Number(n));return a};
const isConcentration=()=>state.concentration!==false;
const viewSize=()=>isConcentration()?9:10;
const viewLabel=k=>isConcentration()?'к'+k:String(k);
function viewBuckets(d){if(isConcentration())return buckets(d);const a=Array.from({length:11},()=>[]);for(const n of d.balls)a[((Number(n)-1)%10)+1].push(Number(n));return a}
function viewCount(d){return viewBuckets(d).map(ns=>ns.length)}
function viewWinner(d){return isConcentration()?svData(d).concentration:drawColumn(d)}
const fmt=n=>String(n).padStart(2,'0');
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const b=n=>Math.min(4,n),lbl=x=>x===4?'4+':String(x);
const visible=n=>state.parity==='all'||(Number(n)%2===0)===(state.parity==='even');
const chosen=d=>{const ct=count(d);return Array.from({length:9},(_,i)=>i+1).filter(k=>(state.filter==='all'||b(ct[k])===Number(state.filter))&&(!state.focus||k===state.focus))};
function arm(d){
 if(!d||state.filter==='all')return null;
 const gr=buckets(d),ks=chosen(d);
 return {source:Number(d.draw),target:Number(d.draw)+1,ks,proposed:[...new Set(ks.flatMap(k=>gr[k]))],referenceCounts:count(d),filter:state.filter,createdAt:new Date().toISOString()};
}
function settle(){
 const all=draws();if(!all.length)return;
 if(pending&&Number.isInteger(Number(pending.target))){
  const d=all.find(x=>Number(x.draw)===Number(pending.target));
  if(d&&!records.some(r=>Number(r.target)===Number(d.draw))){
   records.push({target:Number(d.draw),source:Number(pending.source),ks:pending.ks,proposed:pending.proposed,actual:nums(d),createdAt:pending.createdAt,filter:pending.filter});
   records.sort((a,b)=>a.target-b.target);records=records.slice(-5000);pending=null;saveRecords();
  }else if(!d&&Number(all[all.length-1].draw)>Number(pending.target))return;
 }
 const latest=all[all.length-1];
 if(isConcentration()&&state.filter!=='all'&&(!pending||Number(pending.source)!==Number(latest.draw))){
  pending=arm(latest);saveRecords();
 }
}
const combination=(n,k)=>{if(k<0||k>n)return 0;k=Math.min(k,n-k);let v=1;for(let i=1;i<=k;i++)v*=((n-k+i)/i);return v};
const hprob=(g,k)=>combination(g,k)*combination(80-g,20-k)/combination(80,20);
const chance=(g,f)=>Number(f)===4?Array.from({length:g-3},(_,i)=>hprob(g,i+4)).reduce((a,b)=>a+b,0):hprob(g,Number(f));
function stats(){
 if(!records.length)return 'Нет сохранённых фактических проверок.';
 return 'Сохранено записей: '+records.length+'. Окна: последние 20 / 50 / 100 — '+[20,50,100].map(n=>Math.min(n,records.length)).join(' / ')+'. Старые результаты Ч/К/КЧ скрыты: их правило не подтверждено.';
}
function svData(d){
 const counts=count(d),highest=Math.max(...counts.slice(1)),last=Array(10).fill(-1);
 d.balls.forEach((v,i)=>{last[c(v)]=i});
 const concentration=typeof cmConcWinner==='function'?cmConcWinner(d):Array.from({length:9},(_,i)=>i+1).filter(k=>counts[k]===highest).sort((a,b)=>last[a]-last[b])[0];
 const columns=[...new Set(buckets(d)[concentration].map(n=>((n-1)%10)+1))].sort((a,b)=>a-b);
 return {concentration,columns};
}
// Ч: current winning column among columns of numbers in previous main concentration.
// К: current winning column equals previous concentration number.
// КЧ: both. ✗: neither.
function svTransition(current,previous){
 if(!previous)return {status:'—',winner:null,previousConc:null,previousColumns:[]};
 const data=svData(previous),previousConc=data.concentration,previousColumns=data.columns;
 const winner=typeof drawColumn==='function'?drawColumn(current):null;
 if(!Number.isInteger(winner)||winner<1||winner>10)return {status:'—',winner,previousConc,previousColumns};
 const ch=previousColumns.includes(winner),k=winner===previousConc;
 return {status:ch?(k?'КЧ':'Ч'):(k?'К':'✗'),winner,previousConc,previousColumns};
}
function row(d,previous,waterfall){
 const bg=viewBuckets(d),cs=bg.map(ns=>ns.length),winner=viewWinner(d),official=typeof drawColumn==='function'?drawColumn(d):0,fort=new Set();
 if(state.fort){const set=new Set(nums(d));for(const n of set)if(set.has(81-n))fort.add(n)}
 const tr='<tr><th>'+d.draw+'</th>';
 const cells=Array.from({length:viewSize()},(_,i)=>{
  const k=i+1,ns=bg[k].filter(visible),key=(isConcentration()?'':'s:')+d.draw+':'+k;
  if(!isConcentration())ns.sort((a,b)=>a-b);
  const isWinner=winner===k;
  const isLatest=isWinner&&waterfall.latest[k]===waterfall.rowIndex;
  const isTrail=!isWinner&&waterfall.latest[k]>=0&&(state.reverse?waterfall.rowIndex<waterfall.latest[k]:waterfall.rowIndex>waterfall.latest[k]);
  const cls=(isWinner?(isLatest?' m1-last':' m1-history'):(isTrail?' m1-trail':''))+(state.marks.includes(key)?' m1-mark':'')+(state.filter!=='all'&&b(cs[k])===Number(state.filter)?' m1-active':'')+(checks.has(key)?' m1-checked':'');
  const bubble=winner===k&&(isConcentration()||(!state.numbers&&!state.sum))?'<span class="m1-bubble" title="Выпавший столб ст'+official+'">'+official+'</span>':'';
  const text=state.sum?'<span>'+ns.reduce((a,n)=>a+n,0)+'</span>':state.numbers?'<span class="m1-nums'+(state.unitsOnly?' m1-units':'')+'">'+ns.map(n=>{
   const digit=n%10,classes=[fort.has(n)?'m1-fort':'',actEnabled()&&actDigits.has(digit)?'m1-act-match':''].filter(Boolean).join(' ');
   const attrs=actEnabled()&&!state.checkMode?' data-m1-act-digit="'+digit+'" role="button" tabindex="0" aria-pressed="'+actDigits.has(digit)+'"':'';
   return '<span class="'+classes+'"'+attrs+' title="'+fmt(n)+'">'+(state.unitsOnly?String(digit):isConcentration()?fmt(n):String(n))+'</span>';
  }).join('')+'</span>':'';
  const attrs=state.checkMode?' tabindex="0" role="checkbox" aria-checked="'+checks.has(key)+'" aria-label="Отметка '+key+'"':'';
  return '<td data-m1-cell="'+key+'" class="'+cls+'"'+attrs+' title="'+viewLabel(k)+': '+cs[k]+' чисел">'+bubble+text+'</td>';
 }).join('');
 if(!isConcentration()){
  const even=nums(d).filter(n=>n%2===0).length,sign=even===10?'=':even>10?'II':'I';
  return tr+cells+'<td class="m1-check" title="Чётных: '+even+'; нечётных: '+(20-even)+'"><span class="m1-sv-badge m1-sv-simple">'+sign+'</span></td><td class="m1-date">'+esc(String(d.date||'').slice(0,5))+' '+esc(String(d.time||'').slice(0,5))+'</td></tr>';
 }
 const relation=svTransition(d,previous),value=relation.status;
 const hint=relation.previousConc===null?'Нет предыдущего тиража':'Предыдущая основная концентрация к'+relation.previousConc+'; столбцы её чисел: '+relation.previousColumns.map(n=>'ст'+n).join(', ')+'; текущий ст'+relation.winner;
 const cls=value==='КЧ'?'m1-sv-kch':value==='Ч'?'m1-sv-ch':value==='К'?'m1-sv-k':'m1-sv-none';
 return tr+cells+'<td class="m1-check" title="'+hint+'"><span class="m1-sv-badge '+cls+'">'+value+'</span></td><td class="m1-date">'+esc(String(d.date||'').slice(0,5))+' '+esc(String(d.time||'').slice(0,5))+'</td></tr>';
}
// Empty rows are placeholders for future draws; never included in analysis or frequency.
function futureRow(draw,waterfall){
 const cells=Array.from({length:viewSize()},(_,i)=>{
  const k=i+1,key=(isConcentration()?'':'s:')+draw+':'+k;
  const cls=(waterfall[k]>=0?' m1-trail':'')+(state.marks.includes(key)?' m1-mark':'')+(checks.has(key)?' m1-checked':'');
  const attrs=state.checkMode?' tabindex="0" role="checkbox" aria-checked="'+checks.has(key)+'" aria-label="Отметка '+key+'"':'';
  return '<td data-m1-cell="'+key+'" class="'+cls+'"'+attrs+' title="Будущий тираж №'+draw+' · '+viewLabel(k)+'"></td>';
 }).join('');
 return '<tr class="m1-empty" aria-label="Будущий тираж №'+draw+'"><th>'+draw+'</th>'+cells+'<td class="m1-check"></td><td class="m1-date"></td></tr>';
}
// Restored visual pattern hypotheses from the old M1 screenshot, not calibrated forecasts.
const columnMethods=[
 ['ТРГ','A→B→A','trg'],['ШАШ','A→B→A→B','shash'],
 ['ЕЛЬ','разворот','el'],['ПОВ','повтор','pov'],['ШАГ','равный шаг','shag'],['ЗЕР','зеркало 1↔10','zer']
];
function columnPatterns(all){
 if(!all.length)return [];
 const tail=[];
 for(let i=all.length-1;i>=0&&tail.length<3;i--){
  const d=all[i],n=Number(d.draw),w=typeof drawColumn==='function'?drawColumn(d):Number(d.column);
  if(!Number.isInteger(w)||w<1||w>10||(tail.length&&Number(tail[0].draw)!==n+1))break;
  tail.unshift({draw:n,w});
 }
 const [a,b,z]=[tail.at(-3)?.w,tail.at(-2)?.w,tail.at(-1)?.w];
 const found=new Map();
 function add(method,seq,note=''){
  const col=seq.at(-1);
  if(!Number.isInteger(col)||col<1||col>10)return;
  if(!found.has(col))found.set(col,[]);
  found.get(col).push({method,seq,note});
 }
 if(z===undefined)return [];
 if(b!==undefined&&b!==z)add('ТРГ',[b,z,b]);
 if(a!==undefined&&a===z&&b!==z)add('ШАШ',[a,b,z,b]);
 if(a!==undefined&&(b-a)*(z-b)>0)add('ЕЛЬ',[a,b,z,b],'разворот');
 if(b!==undefined&&b===z)add('ПОВ',[b,z,z]);
 if(a!==undefined&&b-a===z-b&&z!==b)add('ШАГ',[a,b,z,z+(z-b)],'равный шаг');
 add('ЗЕР',[z,11-z]);
 return [...found].map(([col,signals])=>({col,signals})).sort((x,y)=>y.signals.length-x.signals.length||x.col-y.col);
}
// Save only forecasts actually displayed before their target draw. Historical reconstructions stay separate.
function validFigurePatterns(patterns){
 if(!Array.isArray(patterns))return [];
 return patterns.filter(p=>Number.isInteger(p?.col)&&p.col>=1&&p.col<=10&&Array.isArray(p.signals)).map(p=>({
  col:p.col,signals:p.signals.filter(sig=>columnMethods.some(m=>m[0]===sig?.method)&&Array.isArray(sig.seq)&&sig.seq.length>=2&&sig.seq.length<=4&&sig.seq.every(n=>Number.isInteger(n)&&n>=1&&n<=10)&&sig.seq.at(-1)===p.col).map(sig=>({method:sig.method,seq:sig.seq,note:typeof sig.note==='string'?sig.note:''}))
 })).filter(p=>p.signals.length);
}
const figureArchive=new Map();
for(const rec of (Array.isArray(read(FIGURE_ARCH,[]))?read(FIGURE_ARCH,[]):[])){
 if(!Number.isSafeInteger(rec?.target)||rec.target<=0||rec.source!==rec.target-1)continue;
 const patterns=validFigurePatterns(rec.patterns);
 if(patterns.length)figureArchive.set(rec.target,{target:rec.target,source:rec.source,patterns,createdAt:String(rec.createdAt||'')});
}
function freezeFigures(all){
 const latest=all.at(-1);if(!latest)return [];
 const source=Number(latest.draw),target=source+1;
 if(figureArchive.has(target))return figureArchive.get(target).patterns;
 const patterns=columnPatterns(all);
 if(patterns.length){
  figureArchive.set(target,{source,target,patterns,createdAt:new Date().toISOString()});
  try{localStorage.setItem(FIGURE_ARCH,JSON.stringify([...figureArchive.values()].sort((a,b)=>a.target-b.target).slice(-2000)))}catch{}
  if(figureArchive.size>2000){const oldest=Math.min(...figureArchive.keys());figureArchive.delete(oldest)}
 }
 return patterns;
}
function figureTag(method){
 const m=columnMethods.find(x=>x[0]===method);
 return '<span class="m1-pat-tag m1-pat-'+m[2]+'" title="'+esc(m[1])+'">'+m[0]+'</span>';
}
function figureHistory(all){
 const limit=Math.min(500,Math.max(1,Number(state.depth)||50)),history=[];
 for(let i=all.length-1;i>=Math.max(1,all.length-limit);i--){
  const d=all[i],target=Number(d.draw),actual=drawColumn(d),saved=figureArchive.get(target);
  if(!Number.isInteger(actual)||actual<1||actual>10)continue;
  if(!saved&&Number(all[i-1].draw)!==target-1)continue;
  const patterns=saved?saved.patterns:columnPatterns(all.slice(Math.max(0,i-3),i));
  if(!patterns.length)continue;
  history.push({target,actual,date:String(d.date||''),time:String(d.time||''),saved:!!saved,patterns});
 }
 return history;
}
function renderFigureArchive(all){
 const history=figureHistory(all),scores=new Map(columnMethods.map(m=>[m[0],{n:0,hit:0}]));
 const cards=history.map(r=>{
  const hit=r.patterns.some(p=>p.col===r.actual);
  const items=r.patterns.flatMap(p=>p.signals.map(sig=>{
   const correct=p.col===r.actual,score=scores.get(sig.method);score.n++;if(correct)score.hit++;
   return '<div class="m1-fig-line">'+figureTag(sig.method)+' <span>'+esc(sig.seq.slice(0,-1).join(' → '))+' → <b>['+p.col+']</b></span><b class="'+(correct?'m1-fig-hit':'m1-fig-miss')+'" aria-label="'+(correct?'Попадание':'Промах')+'">'+(correct?'✓':'✗')+'</b></div>';
  })).join('');
  return '<article class="m1-fig-card"><div class="m1-fig-top"><b>№'+r.target+'</b><small>'+esc(r.date+' '+r.time)+'</small><b class="'+(hit?'m1-fig-hit':'m1-fig-miss')+'">Факт: ст'+r.actual+' '+(hit?'✓':'✗')+'</b></div><small class="m1-fig-source">'+(r.saved?'Зафиксирован до появления факта':'Расчёт по предыдущим тиражам')+'</small><div class="m1-fig-lines">'+items+'</div></article>';
 }).join('');
 const summary=columnMethods.map(m=>{const x=scores.get(m[0]);return '<span>'+figureTag(m[0])+' '+x.hit+'/'+x.n+'</span>'}).join('');
 return '<section id="m1FigureArchive" class="m1-fig-archive"><div class="m1-fig-head"><strong>Архив по фигурам</strong><small>'+history.length+' тиражей</small></div><div class="m1-fig-score">'+summary+'</div><p class="m1-info">Попадания / сигналы. Сохранённые прогнозы и восстановленные расчёты помечены отдельно; последние рассчитаны без знания результата следующего тиража.</p>'+(cards||'<p class="m1-info">Нет завершённых прогнозов.</p>')+'</section>';
}
function m1NextDrawTime(latest){
 if(!latest||typeof COMBO_DRAW_TIMES==='undefined')return '';
 const m=String(latest.time||'').match(/([01]?\d|2[0-3]):([0-5]\d)/);
 if(!m)return '';
 const slot=COMBO_DRAW_TIMES.indexOf(m[1].padStart(2,'0')+':'+m[2]);
 return slot<0?'':COMBO_DRAW_TIMES[(slot+1)%COMBO_DRAW_TIMES.length];
}
function columnForecast(all){
 const latest=all.at(-1),patterns=freezeFigures(all),nextTime=m1NextDrawTime(latest);
 const tag=figureTag;
 const legend=columnMethods.map(m=>'<span>'+tag(m[0])+' <span>'+esc(m[1])+'</span></span>').join('');
 const cards=patterns.map(p=>'<div class="m1-pat-card"><div class="m1-pat-col"><small>СТОЛБ</small><b>'+p.col+'</b></div><div class="m1-pat-lines">'+p.signals.map(sig=>'<div>'+tag(sig.method)+' <span>'+sig.seq.slice(0,-1).join(' → ')+' → <b>['+p.col+']</b></span>'+(sig.note?' <small>'+esc(sig.note)+'</small>':'')+'</div>').join('')+'</div></div>').join('');
 return '<section id="m1ColumnForecast" class="m1-pat-panel" aria-label="Возможные столбы"><div class="m1-pat-head"><strong>Возможные столбы</strong><button type="button" data-m1="pattern-archive" class="m1-fig-toggle '+(state.patternArchive?'on':'')+'" aria-expanded="'+!!state.patternArchive+'">АРХ</button><span class="m1-pat-when">'+(latest?'на тираж №'+(Number(latest.draw)+1)+(nextTime?'<span class="m1-pat-time">'+esc(nextTime)+' МСК</span>':'<span class="m1-pat-time">Время уточняется</span>'):'Нет тиражей')+'</span></div><div class="m1-pat-legend">'+legend+'</div>'+(cards||'<p class="m1-info">Недостаточно данных.</p>')+'<p class="m1-info m1-pat-note">Экспериментальные цепочки по последним последовательным тиражам; совпадение условий не доказывает преимущество.</p>'+(state.patternArchive?renderFigureArchive(all):'')+'</section>';
}
function render(){
 const panel=el('m1Panel');if(!panel)return;
 const oldScroll=panel.querySelector('.m1-scroll'),left=oldScroll?.scrollLeft||0,top=oldScroll?.scrollTop||0;
 panel.hidden=typeof matrixSlotMode==='undefined'||matrixSlotMode!==1;if(panel.hidden)return;
 settle();
 const all=draws(),latest=all[all.length-1];
 let selected=all.slice(-Math.min(all.length,Math.max(1,Number(state.depth)||50)));
 if(state.reverse)selected.reverse();
 if(state.focus&&state.filter!=='all')selected=selected.filter(d=>b(viewCount(d)[state.focus])===Number(state.filter));
 const button=(action,label,on=false,extra='')=>'<button type="button" data-m1="'+action+'" class="'+(on?'on':'')+'" aria-pressed="'+!!on+'" '+extra+'>'+label+'</button>';
 const toolbar='<div class="m1-toolbar"><strong>М1 · '+(isConcentration()?'Концентрации 1–9':'Столбы 1–10')+'</strong>'+button('close','✕')+button('numbers','А',state.numbers)+button('sum','СУМ',state.sum)+button('fort','ФОРТ',state.fort)+button('reverse','↑↓ Перевернуть',!state.reverse,'title="Поменять направление тех же последних тиражей"')+button('refresh','⟳')+button('forecast','🎯','', 'title="Возможные столбы на следующий тираж" aria-label="Возможные столбы"')+
 '<select id="m1Depth">'+[20,50,100,500,999999].map(n=>'<option value="'+n+'"'+(Number(state.depth)===n?' selected':'')+'>'+(n===999999?'Все':n+' тир')+'</option>').join('')+'</select>'+
 button('parity','ЧЁТ',state.parity==='even','data-value="even"')+button('parity','НЕЧЁТ',state.parity==='odd','data-value="odd"')+'<span class="m1-manual-tools">'+button('check','✔',state.checkMode,'aria-label="Ручные галочки" title="Отметить клетку; повторное нажатие снимает галочку"')+button('act','АКТ',actEnabled(),state.unitsOnly?'title="Подсветить все повторения выбранной цифры"':'disabled title="Сначала включите 01"')+button('units','01',state.unitsOnly,'title="Показывать только последнюю цифру / вернуть полные числа"')+'</span>'+button('concentration','▦ КОНЦ',isConcentration(),'title="Переключить концентрации 1–9 / обычные столбы 1–10"')+'</div>';
 const filter='<div class="m1-filter">'+[0,1,2,3,4,'all'].map(x=>button('filter',x==='all'?'ВСЕ':lbl(x),String(state.filter)===String(x),'data-value="'+x+'"')).join('')+'</div>';
 const emptyControl='<div class="m1-toolbar m1-empty-control"><label>Пустые строки <input id="m1Empty" type="range" min="0" max="10" step="1" value="'+state.empty+'"><output>'+state.empty+'</output></label></div>';
 const frequency='<div class="m1-toolbar"><label>Сократить частоту <input id="m1Reduce" type="range" min="0" max="20" value="'+(Number(state.reduce)||0)+'"><output>'+(Number(state.reduce)||0)+'</output></label><span class="m1-info">Строк: '+selected.length+'</span></div>';
 const reference='<p class="m1-info">Св: текущий выпавший столб относительно предыдущей основной концентрации. Ч — по столбцам её чисел; К — по номеру концентрации; КЧ — оба; ✗ — ни одно.</p>';
 const header='<thead><tr><th>Тираж</th>'+Array.from({length:viewSize()},(_,i)=>'<th data-m1-head="'+(i+1)+'">'+viewLabel(i+1)+(state.focus===i+1?' •':'')+'</th>').join('')+'<th>'+(isConcentration()?'Св':'⚖')+'</th><th>Дата/время</th></tr></thead>';
 const previousByDraw=new Map(all.map((d,i)=>[Number(d.draw),i>0?all[i-1]:null]));
 // Main matrix's chronological waterfall: latest win yellow, older win gray,
 // uninterrupted trail from most recent win toward newer draws amber.
 const latestWinByConc=Array(viewSize()+1).fill(-1);
 selected.forEach((draw,i)=>{
  const k=viewWinner(draw);
  if(state.reverse){if(latestWinByConc[k]<0)latestWinByConc[k]=i}
  else latestWinByConc[k]=i;
 });
 const realRows=selected.map((draw,i)=>row(draw,previousByDraw.get(Number(draw.draw)),{latest:latestWinByConc,rowIndex:i}));
 const futureRows=latest?Array.from({length:state.empty},(_,i)=>futureRow(Number(latest.draw)+i+1,latestWinByConc)):[];
 const rows=(state.reverse?[...futureRows.reverse(),...realRows]:[...realRows,...futureRows]).join('');
 const occupancy=Array(viewSize()+1).fill(0);for(const d of selected){const counts=viewCount(d);for(let k=1;k<=viewSize();k++)if(counts[k]>0)occupancy[k]++;}
 const freq=occupancy.slice(1).map(n=>Math.max(0,n-(Number(state.reduce)||0)));
 const footer='<tfoot><tr><th>Частота</th>'+freq.map(n=>'<td>'+n+'</td>').join('')+'<td>—</td><td>'+selected.length+' строк</td></tr></tfoot>';
 const baseline=state.filter==='all'?'Выбери группу 0/1/2/3/4+ для сравнения со случайной базой.':'Случайная база: концентрации к1–к8 (9 чисел): '+(chance(9,state.filter)*100).toFixed(2)+'%; к9 (8 чисел): '+(chance(8,state.filter)*100).toFixed(2)+'% (гипергеометрическая модель 20 из 80).';
 const entries=records.slice().sort((x,y)=>y.target-x.target).slice(0,250).map(r=>'<tr><td>'+Number(r.target)+'</td><td>№'+Number(r.source)+' · '+esc((r.ks||[]).map(n=>'к'+n).join(' '))+' · '+esc((r.proposed||[]).map(fmt).join(' '))+'</td><td>'+esc((r.actual||[]).map(fmt).join(' '))+'</td><td>Факт</td></tr>').join('');
 const pendingText=pending?'Следующий замороженный: №'+pending.target+' из №'+pending.source+' · '+pending.ks.map(n=>'к'+n).join(' '):'Нет замороженного прогноза. Выбери группу 0/1/2/3/4+.';
 const arch='<div class="m1-archive">'+button('archive','Архив анализа '+(state.archive?'▴':'▾')+' ('+records.length+')')+(state.archive?'<p class="m1-info">'+esc(pendingText)+'</p><pre>'+esc(stats())+'</pre><div class="m1-toolbar">'+button('json','Экспорт JSON')+button('csv','Экспорт CSV')+'<label>Импорт JSON / CSV<input type="file" id="m1Import" accept=".json,.csv"></label></div><div class="m1-archive-scroll"><table><thead><tr><th>Тираж</th><th>Предлагал</th><th>Вышло</th><th>Итог</th></tr></thead><tbody>'+entries+'</tbody></table></div><p class="m1-info">Исторические тиражи не записываются как прогнозы. Сохраняется только заранее замороженный выбор, локально в браузере. Старые оценки Ч/К/КЧ не подтверждены и не используются. Факты сохранены.</p>':'')+'</div>';
 panel.classList.toggle('m1-check-mode',!!state.checkMode);
 panel.classList.toggle('m1-simple-mode',!isConcentration());
 panel.innerHTML=toolbar+filter+emptyControl+frequency+'<div class="m1-scroll"><table><colgroup><col class="m1-col-draw">'+('<col class="m1-col-k">'.repeat(viewSize()))+'<col class="m1-col-check"><col class="m1-col-date"></colgroup>'+header+'<tbody>'+rows+'</tbody>'+footer+'</table></div>'+columnForecast(all);
 const nextScroll=panel.querySelector('.m1-scroll');if(nextScroll){nextScroll.scrollLeft=0;nextScroll.scrollTop=top}
}
function download(name,mime,value){const url=URL.createObjectURL(new Blob([value],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const csvQuote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
function exportData(type){
 if(type==='json'){download('combo-m1-archive.json','application/json',JSON.stringify({version:1,records},null,2));return}
 const cols=['target','source','ks','proposed','actual','result','createdAt'];
 const lines=[cols.map(csvQuote).join(',')].concat(records.map(x=>cols.map(k=>csvQuote(Array.isArray(x[k])?x[k].join('|'):x[k])).join(',')));
 download('combo-m1-archive.csv','text/csv;charset=utf-8','\uFEFF'+lines.join('\r\n'));
}
function csvLine(line){const out=[];let val='',q=false;for(let i=0;i<line.length;i++){const x=line[i];if(x==='"'){if(q&&line[i+1]==='"'){val+='"';i++}else q=!q}else if(x===','&&!q){out.push(val);val=''}else val+=x}out.push(val);return out}
function validateRecord(x){
 if(!x||!Number.isSafeInteger(Number(x.target))||!Number.isSafeInteger(Number(x.source))||Number(x.source)>=Number(x.target)||!['Ч','К','КЧ','✗'].includes(x.result))return null;
 const values=(key,max)=>{const arr=Array.isArray(x[key])?x[key]:String(x[key]||'').split('|');return [...new Set(arr.map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=max))]};
 return {target:Number(x.target),source:Number(x.source),ks:values('ks',9),proposed:values('proposed',80),actual:values('actual',80),result:x.result,createdAt:String(x.createdAt||'').slice(0,40)};
}
async function importData(file){
 if(!file)return;
 try{
  const txt=await file.text();let input;
  if(file.name.toLowerCase().endsWith('.csv')){
   const lines=txt.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean),head=csvLine(lines.shift());
   input=lines.map(line=>{const r={},v=csvLine(line);head.forEach((k,i)=>r[k]=v[i]);return r});
  }else{const obj=JSON.parse(txt);input=Array.isArray(obj)?obj:obj.records}
  if(!Array.isArray(input))throw Error('Нет записей');
  const map=new Map(records.map(x=>[x.target,x]));let count=0;
  for(const raw of input){const obj=validateRecord(raw);if(obj&&!map.has(obj.target)){map.set(obj.target,obj);count++}}
  records=[...map.values()].sort((a,b)=>a.target-b.target).slice(-5000);saveRecords();render();alert('Импортировано: '+count);
 }catch(e){alert('Ошибка импорта: '+e.message)}
}
document.addEventListener('click',e=>{
 const root=el('m1Panel');if(!root||root.hidden||!root.contains(e.target))return;
 const head=e.target.closest('[data-m1-head]'),cell=e.target.closest('[data-m1-cell]'),btn=e.target.closest('[data-m1]');
 const digitNode=e.target.closest('[data-m1-act-digit]');
 if(state.checkMode&&cell&&!btn){toggleCheck(cell);return}
 if(actEnabled()&&digitNode&&!btn){toggleDigit(root,Number(digitNode.dataset.m1ActDigit));return}
 if(head){const n=Number(head.dataset.m1Head);state.focus=state.focus===n?0:n;save();render();return}
 if(cell){if(actEnabled())return;const key=cell.dataset.m1Cell;state.marks=state.marks.includes(key)?state.marks.filter(x=>x!==key):[...state.marks,key];save();render();return}
 if(!btn)return;
 const action=btn.dataset.m1,value=btn.dataset.value;
 if(action==='close'){setMatrixSlotMode(1);return}
 if(action==='concentration'){state.concentration=!isConcentration();state.focus=0;}
 if(action==='pattern-archive'){state.patternArchive=!state.patternArchive;save();render();if(state.patternArchive)el('m1FigureArchive')?.scrollIntoView({block:'start',behavior:'smooth'});return}
 if(action==='filter'){state.filter=String(state.filter)===String(value)?'all':value;state.focus=0;/* already frozen prediction stays unchanged until verified */}
 if(action==='sum')state.sum=!state.sum;
 if(action==='check')state.checkMode=!state.checkMode;
 if(action==='units'){state.unitsOnly=!state.unitsOnly;if(!state.unitsOnly){state.act=false;actDigits.clear()}}
 if(action==='act'){if(!state.unitsOnly)return;state.act=!state.act;actDigits.clear()}
 if(action==='numbers')state.numbers=!state.numbers;
 if(action==='fort')state.fort=!state.fort;
 if(action==='reverse')state.reverse=!state.reverse;
 if(action==='forecast'){el('m1ColumnForecast')?.scrollIntoView({block:'start',behavior:'smooth'});return}
 if(action==='parity')state.parity=state.parity===value?'all':value;
 if(action==='archive')state.archive=!state.archive;
 if(action==='json'||action==='csv'){exportData(action);return}
 if(action==='refresh'){if(typeof refreshAllFromTable==='function')refreshAllFromTable();return}
 save();render();
});
document.addEventListener('keydown',e=>{
 const root=el('m1Panel');if(!root||root.hidden||!root.contains(e.target)||(e.key!=='Enter'&&e.key!==' '))return;
 const cell=e.target.closest('[data-m1-cell]'),digit=e.target.closest('[data-m1-act-digit]');
 if(state.checkMode&&cell){e.preventDefault();toggleCheck(cell);return}
 if(actEnabled()&&digit){e.preventDefault();toggleDigit(root,Number(digit.dataset.m1ActDigit))}
});
document.addEventListener('change',e=>{
 const root=el('m1Panel');if(!root||!root.contains(e.target))return;
 if(e.target.id==='m1Depth'){state.depth=Number(e.target.value);save();render()}
 if(e.target.id==='m1Empty'){state.empty=Math.max(0,Math.min(10,Math.trunc(Number(e.target.value)||0)));save();render()}
 if(e.target.id==='m1Reduce'){state.reduce=Number(e.target.value);save();render()}
 if(e.target.id==='m1Import')importData(e.target.files&&e.target.files[0]);
});
document.addEventListener('input',e=>{if(e.target.id!=='m1Empty')return;const output=e.target.parentElement?.querySelector('output');if(output)output.textContent=e.target.value});
const style=document.createElement('style');style.id='m1-styles';style.textContent=[
'#m1Panel{width:100%;min-width:0;max-width:100%;box-sizing:border-box;margin:9px 0;padding:9px;border:1px solid #436782;border-radius:12px;background:#091e30;color:#ecf5ff}',
'#m1Panel[hidden]{display:none!important}',
'#m1Panel .m1-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin:7px 0}',
'#m1Panel button,#m1Panel select,#m1Panel input{background:#173a55;color:white;border:1px solid #4a718f;border-radius:8px;padding:8px;min-height:40px}',
'#m1Panel button.on{background:#23774c;border-color:#64e39b}',
'#m1Panel .m1-manual-tools{display:inline-flex;gap:4px;align-items:center}',
'#m1Panel .m1-manual-tools button{min-width:34px;padding:5px;font-weight:800;font-size:12px}',
'#m1Panel .m1-manual-tools button[data-m1=check]{color:#a9ffbe;border-color:#408963;font-size:23px;line-height:1}',
'#m1Panel .m1-manual-tools button:disabled{opacity:.55;cursor:not-allowed}',
'#m1Panel.m1-check-mode [data-m1-cell]{cursor:pointer;touch-action:manipulation}',
'#m1Panel .m1-scroll td[data-m1-cell].m1-checked::after{content:"✔";display:block;width:max-content;margin:2px auto 0;padding:0 2px;border-radius:3px;background:#103b2c;color:#a9ffbe;font-size:13px;font-weight:900;line-height:1.1;pointer-events:none}',
'#m1Panel .m1-nums.m1-units{grid-template-columns:1fr;font-size:clamp(9px,2.2vw,12px);line-height:1.2}',
'#m1Panel .m1-nums [data-m1-act-digit]{cursor:pointer;touch-action:manipulation}',
'#m1Panel .m1-nums>span.m1-act-match{outline:2px solid #65ebff!important;outline-offset:-1px;text-decoration:underline;text-decoration-thickness:2px;font-weight:900;border-radius:4px}',
'#m1Panel .m1-filter{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}',
'#m1Panel .m1-filter button{min-width:0;padding:6px 1px}',
'#m1Panel .m1-scroll{width:100%;min-width:0;max-width:100%;overflow-x:hidden;overscroll-behavior-x:none;touch-action:pan-x pan-y pinch-zoom}',
'#m1Panel .m1-scroll table{border-collapse:collapse;table-layout:fixed!important;width:100%!important;min-width:0!important;max-width:100%!important;font-size:clamp(7px,1.2vw,10px)}',
'#m1Panel .m1-scroll td,#m1Panel .m1-scroll th{border:1px solid #304d66;text-align:center;padding:1px;overflow-wrap:anywhere}',
'#m1Panel .m1-scroll th:first-child{width:auto;white-space:nowrap;background:#0a2236;color:#eef5ff}#m1Panel .m1-date{width:auto;font-size:9px!important;color:#d7e8f5;background:#102b42!important}#m1Panel .m1-scroll th{background:#15405b;color:#fff}',
'#m1Panel .m1-scroll tbody tr{height:48px}#m1Panel .m1-scroll tbody td{height:48px;max-height:56px;background:#071e32;color:#edf5fa;vertical-align:middle;overflow:hidden}#m1Panel .m1-scroll tbody td.m1-trail{background:#72551c;color:#fff}#m1Panel .m1-scroll tbody td.m1-history{background:#435a70;color:#fff}#m1Panel .m1-scroll tbody td.m1-last{background:#ffcb39;color:#152633}',
'#m1Panel .m1-scroll tbody td.m1-active{box-shadow:inset 0 0 0 2px #4eb4ff}',
'#m1Panel .m1-scroll tbody td.m1-mark{background:#237849!important;color:white}',
'#m1Panel .m1-nums{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 1px;line-height:1.08;font-size:clamp(7px,1.25vw,10px);font-weight:700}#m1Panel .m1-nums>span{display:inline-block;min-width:0;white-space:nowrap}#m1Panel .m1-scroll tbody td .m1-nums span{margin:0}',
'#m1Panel .m1-fort{background:#ba6816;color:white;border-radius:4px;padding:1px 2px}',
'#m1Panel .m1-bubble{display:flex;align-items:center;justify-content:center;width:17px;height:17px;margin:0 auto 1px;border-radius:50%;background:#23cd6a;border:2px solid #008d46;color:#07291a;font-size:11px;font-weight:900}',
'#m1Panel .m1-check{width:auto;background:#0a2236!important}#m1Panel .m1-check-pill{display:inline-flex;align-items:center;justify-content:center;min-width:20px;padding:3px 2px;border-radius:7px;font-size:9px;font-weight:900;color:white}#m1Panel .m1-check-pill.m1-kch{background:#e7c13c;color:#102030}#m1Panel .m1-check-pill.m1-ch{background:#1e9953}#m1Panel .m1-check-pill.m1-k{background:#287bae}#m1Panel .m1-check-pill.m1-x{background:transparent;color:#ff8294}',
'#m1Panel .m1-info{font-size:12px;color:#bdd1df;line-height:1.5}',
'#m1Panel .m1-archive{border-top:1px solid #41617a;margin-top:10px;padding-top:8px}',
'#m1Panel .m1-archive pre{white-space:pre-wrap;font:11px/1.6 monospace}',
'#m1Panel .m1-archive-scroll{max-height:330px;overflow:auto}',
'#m1Panel .m1-archive-scroll table{min-width:600px;table-layout:auto}',
'#m1Panel .m1-archive-scroll td{height:auto;background:transparent}',
'#m1Panel input[type=file]{max-width:190px;font-size:11px}',
'#m1Panel .m1-check{width:auto;background:#092239!important;padding:2px!important}',
'#m1Panel .m1-sv-badge{display:inline-flex;flex-wrap:wrap;justify-content:center;max-width:100%;padding:3px;border-radius:6px;line-height:1.2;font-size:9px;font-weight:900}',
'#m1Panel .m1-sv-ch{background:#19a85f;color:#052918}',
'#m1Panel .m1-sv-k{background:#45c2f0;color:#08273a}',
'#m1Panel .m1-sv-kch{background:#f0c83b;color:#342707}',
'#m1Panel .m1-sv-none{background:transparent;color:#e1848f}',
 "/* Compact M1 only: keep all nine concentrations and metadata visible on mobile. */\n#m1Panel .m1-bubble{white-space:nowrap;overflow-wrap:normal;word-break:normal;flex-shrink:0;line-height:1}\n@media(max-width:600px){\n#m1Panel{padding:3px;min-width:0;max-width:100%;margin:5px 0}\n#m1Panel .m1-toolbar{gap:3px;margin:4px 0}\n#m1Panel .m1-toolbar strong{font-size:13px}\n#m1Panel button,#m1Panel select{min-height:30px;padding:4px 6px;font-size:12px;border-radius:6px}\n#m1Panel .m1-manual-tools{gap:3px}\n#m1Panel .m1-manual-tools button{min-width:28px;padding:3px;font-size:11px}\n#m1Panel .m1-manual-tools button[data-m1=check]{font-size:17px}\n#m1Panel .m1-filter button{min-height:28px;padding:3px 1px}\n#m1Panel .m1-toolbar label{display:flex;align-items:center;gap:4px;flex-wrap:wrap;font-size:12px;max-width:100%}\n#m1Panel input[type=range]{width:clamp(70px,26vw,115px);min-height:20px;padding:0}\n#m1Panel .m1-info{font-size:10px;line-height:1.2}\n#m1Panel .m1-scroll{width:100%;min-width:0;overflow-x:hidden!important;overscroll-behavior-x:none;touch-action:pan-x pan-y pinch-zoom}\n#m1Panel .m1-scroll table{width:100%;min-width:0;table-layout:fixed;font-size:8px}\n#m1Panel .m1-scroll th:first-child{width:auto;font-size:8px;letter-spacing:-.25px}\n#m1Panel .m1-scroll thead th:nth-last-child(2){width:auto}\n#m1Panel .m1-scroll thead th:last-child{width:auto;font-size:7px;white-space:normal}\n#m1Panel .m1-scroll td,#m1Panel .m1-scroll th{padding:1px 0}\n#m1Panel .m1-scroll tbody tr,#m1Panel .m1-scroll tbody td{height:27px;max-height:none}\n#m1Panel .m1-scroll tbody td.m1-date{width:auto;font-size:8px!important;white-space:normal;line-height:1.1}\n#m1Panel .m1-scroll tbody td.m1-check{width:auto;padding:0!important}\n#m1Panel .m1-sv-badge{font-size:8px;padding:1px;flex-wrap:nowrap;white-space:nowrap}\n#m1Panel .m1-nums{font-size:clamp(7px,2.1vw,9px);line-height:1.06;gap:0;letter-spacing:-.25px}\n#m1Panel .m1-nums>span{padding:0;text-align:center}\n#m1Panel .m1-nums.m1-units{font-size:9px;line-height:1.05}\n#m1Panel .m1-bubble{width:15px;height:15px;font-size:9px;border-width:1px;margin:0 auto 1px}\n#m1Panel .m1-scroll td[data-m1-cell].m1-checked::after{font-size:8px;margin:0 auto;padding:0 1px}\n}"
,
 "#m1Panel .m1-col-draw{width:14%}\n#m1Panel .m1-col-k{width:7.3333333333%}\n#m1Panel .m1-col-check{width:6%}\n#m1Panel .m1-col-date{width:14%}\n#m1Panel .m1-scroll th,#m1Panel .m1-scroll td{box-sizing:border-box;min-width:0}\n#m1Panel .m1-scroll{overflow-x:hidden!important}\n#m1Panel .m1-bubble{white-space:nowrap!important;overflow-wrap:normal!important;word-break:normal!important}"
,
"#m1Panel .m1-pat-panel{margin-top:9px;padding:8px;border:1px solid #35546a;border-radius:10px;background:#0c2639;scroll-margin-top:12px}",
"#m1Panel .m1-pat-head{display:flex;align-items:baseline;justify-content:space-between;gap:7px;flex-wrap:wrap;margin-bottom:7px}",
"#m1Panel .m1-pat-head>span{font-size:11px;color:#b5c9d9;text-align:right;line-height:1.25}#m1Panel .m1-pat-time{display:block;font:inherit;color:#b5c9d9;white-space:nowrap}",
"#m1Panel .m1-pat-legend{display:flex;flex-wrap:wrap;gap:5px 8px;align-items:center;font-size:10px;color:#c5d5e0;margin-bottom:7px}",
"#m1Panel .m1-pat-tag{display:inline-block;border-radius:5px;padding:2px 6px;font-size:10px;font-weight:900;color:#142336;white-space:nowrap;line-height:1.2}",
"#m1Panel .m1-pat-trg{background:#ff8589}#m1Panel .m1-pat-shash{background:#ab93ed}#m1Panel .m1-pat-el{background:#5ad384}#m1Panel .m1-pat-pov{background:#75c6ed}#m1Panel .m1-pat-shag{background:#ffc067}#m1Panel .m1-pat-zer{background:#f198cf}",
"#m1Panel .m1-pat-card{display:flex;gap:9px;align-items:center;border:1px solid #335269;border-radius:8px;padding:7px;margin:5px 0;background:#102d43}",
"#m1Panel .m1-pat-col{flex:none;min-width:45px;padding:4px 5px;text-align:center;border-radius:7px;background:#ffd04e;color:#253042;display:flex;flex-direction:column;line-height:1.05}",
"#m1Panel .m1-pat-col small{font-size:8px;font-weight:700}#m1Panel .m1-pat-col b{font-size:23px}",
"#m1Panel .m1-pat-lines{min-width:0;display:grid;gap:5px;font-size:12px}#m1Panel .m1-pat-lines small{color:#a7becf;font-size:10px}",
"#m1Panel .m1-pat-note{margin:6px 0 0}",
"#m1Panel.m1-simple-mode .m1-col-k{width:6.6%}#m1Panel .m1-sv-simple{background:transparent;color:#d9e8f1}",
"#m1Panel.m1-simple-mode .m1-scroll tbody tr{height:30px;max-height:none}#m1Panel.m1-simple-mode .m1-scroll tbody td[data-m1-cell]{height:auto;max-height:none;overflow:visible;padding:3px 0;vertical-align:middle}#m1Panel.m1-simple-mode .m1-nums{grid-template-columns:minmax(0,1fr);gap:0;line-height:1.16;font-size:clamp(11px,2.8vw,15px);letter-spacing:normal;text-align:center}#m1Panel.m1-simple-mode .m1-nums>span{display:block;white-space:nowrap;text-align:center}",
"#m1Panel #m1Empty{accent-color:#b76bff}#m1Panel .m1-empty td[data-m1-cell]{cursor:pointer}#m1Panel .m1-empty th{color:#aac2d5}",
"#m1Panel .m1-fig-toggle{font-size:11px;min-height:28px;padding:4px 8px}#m1Panel .m1-fig-archive{margin-top:9px;padding-top:8px;border-top:1px solid #41617a;scroll-margin-top:12px}#m1Panel .m1-fig-head,#m1Panel .m1-fig-top{display:flex;gap:6px;flex-wrap:wrap;justify-content:space-between;align-items:center}#m1Panel .m1-fig-head small,#m1Panel .m1-fig-top small,#m1Panel .m1-fig-source{font-size:10px;color:#b5c9d9}#m1Panel .m1-fig-score{display:flex;gap:5px 8px;flex-wrap:wrap;margin:7px 0;font-size:11px}#m1Panel .m1-fig-card{border:1px solid #335269;border-radius:8px;padding:7px;margin:6px 0;background:#102d43}#m1Panel .m1-fig-lines{display:grid;gap:4px;margin-top:5px}#m1Panel .m1-fig-line{display:grid;grid-template-columns:42px minmax(0,1fr) 22px;gap:5px;align-items:center;font-size:12px}#m1Panel .m1-fig-hit{color:#87f4ad}#m1Panel .m1-fig-miss{color:#ff9299}"
].join('\n');document.head.appendChild(style);
window.comboM1Render=render;window.comboM1Refresh=settle;
})();


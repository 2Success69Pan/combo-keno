(function(){
'use strict';
const panel=document.getElementById('m6PlacesPanel'); if(!panel)return;
const KEY='combo-m6-places-v1';
const read=()=>{try{return JSON.parse(sessionStorage.getItem(KEY)||'{}')}catch{return {}}};
const old=read()||{};
const st=Object.assign({count:50,order:'draw',reverse:false,numbers:true,parity:'all',mirror:false,mirrorOnly:false,fort:false,transitions:false,tp:false,winnerOnly:false,sum:false,units:false,tens:false,flip:false,act:false,onlySelected:false,check:false,outline:false,temp:false,trg:false,rows:false,filter:'all',empty:0,reduce:0,reference:0,referenceOff:false},old);
const set=k=>new Set(Array.isArray(old[k])?old[k]:[]);
const marks=set('marks'),checks=set('checks'),outlines=set('outlines'),picked=set('picked'),hidden=set('hidden'),positions=set('positions'),orderOverride=set('orderOverride');
const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify({...st,marks:[...marks],checks:[...checks],outlines:[...outlines],picked:[...picked],hidden:[...hidden],positions:[...positions],orderOverride:[...orderOverride]}))}catch{}};
const toggle=(s,k)=>s.has(k)?s.delete(k):s.add(k);
const fmt=n=>String(n).padStart(2,'0'),col=n=>(n-1)%10+1;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const valid=d=>Number.isSafeInteger(Number(d?.draw))&&Array.isArray(d.balls)&&d.balls.length===20&&new Set(d.balls.map(Number)).size===20&&d.balls.every(n=>Number.isInteger(Number(n))&&n>=1&&n<=80);
const winner=d=>typeof drawColumn==='function'?drawColumn(d):(Number(d.column)||0);
const btn=(a,t,attrs='')=>`<button type="button" data-m6-action="${a}" ${attrs}>${t}</button>`;
panel.innerHTML=`<div class="m6-tools"><b>М6 · Матрица мест 1–20</b>${btn('close','✕','aria-label="Закрыть М6"')}${btn('numbers','А','title="Показать числа"')}<label>Тиражей <input type="number" min="1" max="500" inputmode="numeric" data-m6-control="count"></label>
${btn('draw','🎲 Выпадение')}${btn('asc','⬆ Возрастание')}${btn('reverse','↑↓ Перевернуть')}${btn('refresh','⟳ Обновить')}
${btn('mirror','🪞 Зеркало')}${btn('mirrorOnly','З1','title="Только зеркальные числа"')}${btn('fort','ФОРТ')}${btn('even','ЧЁТ')}${btn('odd','НЕЧЁТ')}${btn('winnerOnly','ЧСТ','title="Только числа фактически выпавшего столба"')}
${btn('transitions','🔸 Переходы')}${btn('tp','ТП','title="Только переходы"')}${btn('sum','СУМ')}${btn('temp','🌡 Температура')}${btn('trg','🔺 TRG','title="Отметить треугольник A→B→A в фактических столбах"')}
${btn('act','АКТ','title="Выбор отдельных чисел во всех тиражах"')}${btn('onlySelected','R 01','title="Только отмеченные числа"')}${btn('units','01','title="Только последняя цифра"')}${btn('tens','02','title="Только десятки"')}${btn('flip','🔁','title="Перевернуть цифры в числах"')}${btn('rows','МЕСТА','title="Выбрать позиции 1–20"')}${btn('check','✔','title="Отметить ячейку"')}${btn('outline','Обводка')}${btn('clear','Очистить отметки')}
<span class="m6-digits">${[1,3,5,7,9,2,4,6,8,0].map(n=>btn('digit',n,`data-value="${n}"`)).join('')}</span>
</div><div class="m6-tools m6-filter"><b>Совпадений в ряду</b>${[0,1,2,3,4,'all'].map(n=>btn('filter',n==='all'?'ВСЕ':n===4?'4+':n,`data-value="${n}"`)).join('')}</div>
<div class="m6-tools m6-ranges"><label>Пустые строки <input type="range" min="0" max="10" data-m6-control="empty"><output></output></label><label>Сократить частоту <input type="range" min="0" max="20" data-m6-control="reduce"><output></output></label></div>
<div class="m6-reference"></div><div class="m6-axis"></div><div class="m6-draws"></div><div class="m6-frequency"></div><p class="m6-note">Зелёный — числа фактически выпавшего столба; жёлтый — остальные; голубой — ручной выбор (на зелёном числе — голубая рамка). Точка — совпадение с выбранным тиражом. Красная рамка — зеркало, голубая внешняя обводка — ФОРТ. Счётчик и фильтр учитывают все отмеченные числа без повторов. Переходы: исходное место → новое место. Скрытые числа не сдвигают ячейки.</p>`;
const $=s=>panel.querySelector(s);
const selectedRef=()=>{if(st.referenceOff)return null;return archive.find(d=>Number(d.draw)===Number(st.reference))||archive.at(-1)||null};
let archive=[];
function toolbar(){
const active={...st,draw:st.order==='draw',asc:st.order==='asc',even:st.parity==='even',odd:st.parity==='odd'};
panel.querySelectorAll('[data-m6-action]').forEach(b=>{let k=b.dataset.m6Action,v=b.dataset.value,on=k==='digit'?hidden.has(Number(v)):k==='filter'?String(st.filter)===v:k==='position'?positions.has(Number(v)):!!active[k];b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));if(k==='digit')b.disabled=!st.units&&!st.tens;if(k==='mirrorOnly')b.disabled=!st.mirror;if(k==='onlySelected')b.disabled=!picked.size&&!selectedRef()});
panel.querySelectorAll('[data-m6-control]').forEach(el=>{let k=el.dataset.m6Control;if(document.activeElement!==el)el.value=st[k];if(el.nextElementSibling?.tagName==='OUTPUT')el.nextElementSibling.value=st[k]});
}
const mirror=d=>typeof getTableMirrorPairNumbers==='function'?getTableMirrorPairNumbers(d):new Set(d.balls.map(Number).filter(n=>Number(fmt(n).split('').reverse().join(''))!==n&&d.balls.map(Number).includes(Number(fmt(n).split('').reverse().join('')))));
const forts=d=>typeof cmFortPairNumbers==='function'?cmFortPairNumbers(d):new Set(d.balls.map(Number).filter(n=>d.balls.map(Number).includes(81-n)));
function render(){
const active=typeof matrixSlotMode!=='undefined'&&matrixSlotMode===6;panel.hidden=!active;if(!active)return;
archive=typeof DRAWS==='undefined'?[]:DRAWS.filter(valid);let latest=archive.at(-1),ref=selectedRef(),refSet=new Set(ref?.balls.map(Number)||[]),matches=n=>refSet.has(n)||picked.has(n),rows=archive.slice(-st.count),byId=new Map(archive.map(d=>[Number(d.draw),d]));
let freqs=Array(20).fill(0);
const axis=Array.from({length:20},(_,i)=>st.rows?btn('position',i+1,`data-value="${i+1}"`):`<span>${i+1}</span>`);
$('.m6-axis').innerHTML=st.rows?`<div class="m6-grid">${axis.join('')}</div>`:'';
$('.m6-reference').innerHTML=`<span>Тираж: ${ref?'№'+esc(ref.draw):'не выбран'} · ${refSet.size} чисел<br>Вручную: ${picked.size} · дополнительных вне тиража: ${[...picked].filter(n=>!refSet.has(n)).length}<br>Всего: ${new Set([...refSet,...picked]).size}</span>${btn('latest','Последний')}${btn('unselect','Снять выбор')}`;
let html=rows.map(d=>{
const id=Number(d.draw),balls=d.balls.map(Number),prev=byId.get(id-1),prev2=byId.get(id-2),prior=new Map((prev?.balls||[]).map((n,i)=>[Number(n),i+1])),m=st.mirror?mirror(d):new Set(),f=st.fort?forts(d):new Set(),w=winner(d),even=balls.filter(n=>n%2===0).length,odd=20-even,par=even===odd?'Поровну':even>odd?'Чёт':'Нечёт',asc=(st.order==='asc')!==orderOverride.has(id),nums=asc?[...balls].sort((a,b)=>a-b):balls,hit=balls.filter(matches).length,triangle=st.trg&&prev&&prev2&&winner(prev2)===w&&winner(prev)!==w;
const lines=[nums.slice(0,10),nums.slice(10)].map((ns,half)=>{
const numHits=ns.filter(matches).length,good=st.filter==='all'||(st.filter===4?numHits>=4:numHits===Number(st.filter));
let total=0;
const items=ns.map((n,j)=>{
const p=half*10+j+1,real=balls.indexOf(n)+1,from=prior.get(n),key=`${id}:${real}`,sel=matches(n),win=col(n)===w;
if(sel)freqs[p-1]++;
const visible=good&&(st.parity==='all'||(n%2===0)===(st.parity==='even'))&&(!st.winnerOnly||win)&&(!st.mirrorOnly||m.has(n))&&(!st.tp||!!from)&&(!st.onlySelected||sel)&&(!(st.units||st.tens)||!hidden.has(st.tens?Math.floor(n/10):n%10))&&(!st.rows||!positions.size||positions.has(p));
if(visible)total+=n;
const show=visible&&(st.numbers||st.transitions&&!!from);
let cls=['m6-cell',show?'':'m6-muted',show&&sel?'m6-match':'',show&&refSet.has(n)?'m6-ref':'',show&&win?'m6-winner':'',show&&picked.has(n)?'m6-picked':'',show&&m.has(n)?'m6-mirror':'',show&&f.has(n)?'m6-fort':'',marks.has(key)?'m6-mark':'',checks.has(key)?'m6-check':'',outlines.has(key)?'m6-outline':''].filter(Boolean).join(' ');
let label=show?(st.units?n%10:st.tens?Math.floor(n/10):st.flip?fmt(n).split('').reverse().join(''):fmt(n)):'';
return `<button type="button" class="${cls}" data-m6-number="${n}" data-m6-key="${key}" aria-label="Число ${n}, место выпадения ${real}" title="Место выпадения ${real}${from?', переход '+from+'→'+real:''}">${label}${show&&st.transitions&&from?`<small>${from}→${real}</small>`:''}${checks.has(key)?'<i>✓</i>':''}</button>`;
}).join('');
return `<div class="m6-grid">${items}</div>${st.sum?`<div class="m6-sum">Сумма ${half+1}-го ряда: ${total}</div>`:''}`;
}).join('');
return `<article class="m6-draw${ref&&Number(ref.draw)===id?' m6-chosen':''}"><div class="m6-meta"><button data-m6-action="reference" data-draw="${id}" type="button" class="m6-id" aria-pressed="${!!ref&&Number(ref.draw)===id}">№${id} <span>· ${hit}/20</span></button><span class="m6-col">ст${w||'—'}${triangle?' 🔺':''}</span><span>${esc(d.date)} ${esc(d.time)}</span><button type="button" data-m6-action="rowOrder" data-draw="${id}" title="Порядок этого тиража">${asc?'⬆':'🎲'}</button><span class="m6-parity"><span>Ч ${even} / Н ${odd}</span><strong>${par}</strong></span><span class="m6-compare">${ref?`С №${esc(ref.draw)}: ${balls.filter(n=>refSet.has(n)).length}/20`:"Тираж не выбран"}${picked.size?` · Доп.: ${balls.filter(n=>picked.has(n)&&!refSet.has(n)).length}`:""}</span></div>${lines}</article>`;
});
if(!st.reverse)html.reverse();
const empties=Array.from({length:st.empty},(_,i)=>`<article class="m6-draw m6-empty"><div class="m6-meta">№${latest?Number(latest.draw)+i+1:'—'} · ожидается</div><div class="m6-grid">${'<span class="m6-cell m6-muted"></span>'.repeat(20)}</div></article>`);
$('.m6-draws').innerHTML=(st.reverse?html.concat(empties):empties.reverse().concat(html)).join('')||'<p>Нет полных тиражей.</p>';
const max=Math.max(1,...freqs.map(f=>Math.max(0,f-st.reduce)));
$('.m6-frequency').innerHTML=`<b>Частота совпадений по местам · ${rows.length} тир.</b><div class="m6-grid">${freqs.map((f,i)=>{const k=Math.max(0,f-st.reduce);return `<span title="Место ${i+1}"${st.temp?` style="color:hsl(${220-220*k/max} 90% 68%)"`:''}>${k}</span>`}).join('')}</div>`;
toolbar();
}
panel.addEventListener('click',e=>{
const b=e.target.closest('button');if(!b)return;
if(b.dataset.m6Number!==undefined){let n=Number(b.dataset.m6Number),key=b.dataset.m6Key;if(st.check)toggle(checks,key);else if(st.outline)toggle(outlines,key);else if(st.act&&(st.units||st.tens)){let on=!picked.has(n);for(let x=1;x<=80;x++)if(st.units?x%10===n%10:Math.floor(x/10)===Math.floor(n/10))on?picked.add(x):picked.delete(x)}else toggle(picked,n);save();render();return;}
const k=b.dataset.m6Action,v=b.dataset.value,id=Number(b.dataset.draw);
if(k==='close'){if(typeof setMatrixSlotMode==='function')setMatrixSlotMode(6);return;}
if(k==='refresh'){if(typeof refreshAllFromTable==='function')refreshAllFromTable();else render();return;}
if(k==='reference'){const ref=selectedRef();if(ref&&Number(ref.draw)===id){st.referenceOff=true;st.reference=0}else{st.referenceOff=false;st.reference=id}}
else if(k==='latest'){st.reference=0;st.referenceOff=false;}
else if(k==='unselect'){st.referenceOff=true;st.reference=0;picked.clear();st.onlySelected=false}
else if(k==='rowOrder')toggle(orderOverride,id);
else if(k==='draw'||k==='asc'){st.order=k;orderOverride.clear()}
else if(k==='even'||k==='odd')st.parity=st.parity===k?'all':k;
else if(k==='digit'&&(st.units||st.tens))toggle(hidden,Number(v));
else if(k==='position')toggle(positions,Number(v));
else if(k==='filter')st.filter=String(st.filter)===v?'all':v==='all'?'all':Number(v);
else if(k==='clear'){picked.clear();checks.clear();outlines.clear();marks.clear();positions.clear();hidden.clear();st.onlySelected=false}
else if(['numbers','reverse','mirror','mirrorOnly','fort','transitions','tp','winnerOnly','sum','temp','trg','units','tens','flip','act','onlySelected','check','outline','rows'].includes(k)){st[k]=!st[k];if(k==='mirror'&&!st.mirror)st.mirrorOnly=false;if(k==='transitions'&&!st.transitions)st.tp=false;if(k==='tp'&&st.tp)st.transitions=true;if(k==='units'||k==='tens'){hidden.clear();if(k==='units'&&st.units)st.tens=false;if(k==='tens'&&st.tens)st.units=false;}if(k==='rows'&&!st.rows)positions.clear();if(k==='check'&&st.check)st.outline=false;if(k==='outline'&&st.outline)st.check=false}
save();render();
});
panel.addEventListener('input',e=>{let k=e.target.dataset.m6Control;if(k==='empty'||k==='reduce'){st[k]=Number(e.target.value);e.target.nextElementSibling.value=st[k];save();render()}});
panel.addEventListener('change',e=>{if(e.target.dataset.m6Control==='count'){st.count=Math.max(1,Math.min(500,Math.trunc(Number(e.target.value)||50)));e.target.value=st.count;save();render()}});
window.comboM6Render=render;render();
})();
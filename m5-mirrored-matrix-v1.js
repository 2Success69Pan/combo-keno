/* M5: mirrored horizontal matrices with the complete M2 number controls. */
(() => {
  'use strict';
  const panel = document.getElementById('m5MirrorPanel');
  if (!panel) return;
  const KEY = 'combo-m5-mirrored-v1', MARKS = 'combo-m5-marks-v1';
  const read = (key, fallback, storage = sessionStorage) => {
    try { return JSON.parse(storage.getItem(key)) || fallback; } catch { return fallback; }
  };
  const saved = read(KEY, {}), migrated = saved.controlsVersion === 2;
  const state = {
    count:[20,50,100,200,500].includes(saved.count) ? saved.count : 50,
    empty:Number.isInteger(saved.empty) ? Math.max(0,Math.min(10,saved.empty)) : 0,
    size:Number.isInteger(saved.size) ? Math.max(44,Math.min(92,saved.size)) : 64,
    numbers:migrated ? saved.numbers !== false : true,
    sum:!!saved.sum, mirror:!!saved.mirror, mirrorOnly:!!saved.mirror && !!saved.mirrorOnly,
    fort:!!saved.fort, reverse:!!saved.reverse, temp:!!saved.temp, trg:!!saved.trg,
    even:['even','odd'].includes(saved.even) ? saved.even : 'all',
    winnerOnly:!!saved.winnerOnly, filter:[0,1,2,3,4].includes(saved.filter) ? saved.filter : 'all',
    rowMode:!!saved.rowMode, checkMode:!!saved.checkMode, outline:!!saved.outline,
    unitsOnly:!!saved.unitsOnly, act:!!saved.act, onlySelected:!!saved.onlySelected,
    reduce:Number.isInteger(saved.reduce) ? Math.max(0,Math.min(20,saved.reduce)) : 0,
    selectedWinner:Number.isInteger(saved.selectedWinner) ? saved.selectedWinner : 0
  };
  const numbers = (values, max) => new Set((Array.isArray(values) ? values : []).map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= max));
  const perDraw = numbers(migrated ? saved.perDraw : saved.numbers, Number.MAX_SAFE_INTEGER);
  const ordered = numbers(saved.order, Number.MAX_SAFE_INTEGER);
  const selectedRows = numbers(state.rowMode ? saved.selectedRows : [], 10);
  const actNumbers = numbers(saved.actNumbers, 80);
  const hiddenDigits = new Set((state.unitsOnly && Array.isArray(saved.hiddenDigits) ? saved.hiddenDigits : []).filter(n => Number.isInteger(n) && n >= 0 && n <= 9));
  const storedMarks = read(MARKS, {}, localStorage);
  const keys = values => (Array.isArray(values) ? values : []).filter(v => typeof v === 'string' && /^\d+:(?:10|[1-9])$/.test(v));
  const checks = new Set(keys(storedMarks.checks)), outlines = new Set(keys(storedMarks.outlines)), marks = new Set(keys(storedMarks.marks));
  const canFilter = () => state.act && actNumbers.size > 0 && (!state.rowMode || selectedRows.size > 0);
  const serialize = () => ({...state,controlsVersion:2,perDraw:[...perDraw],order:[...ordered],selectedRows:[...selectedRows],actNumbers:[...actNumbers],hiddenDigits:[...hiddenDigits]});
  const save = () => { if (!canFilter()) state.onlySelected = false; try { sessionStorage.setItem(KEY,JSON.stringify(serialize())); } catch {} };
  const saveMarks = () => { try { localStorage.setItem(MARKS,JSON.stringify({checks:[...checks],outlines:[...outlines],marks:[...marks]})); } catch {} };
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const valid = d => Number.isSafeInteger(Number(d?.draw)) && Number(d.draw) > 0 && Array.isArray(d.balls) && d.balls.length === 20 &&
    new Set(d.balls.map(Number)).size === 20 && d.balls.every(n => Number.isInteger(Number(n)) && Number(n) >= 1 && Number(n) <= 80);
  const colOf = n => ((Number(n)-1)%10)+1;
  const toggle = (set, value) => { if (set.has(value)) set.delete(value); else set.add(value); };
  const btn = (action, label, attrs='') => `<button type="button" data-m5-action="${action}" ${attrs}>${label}</button>`;
  let signature='', views=[], viewReverse=state.reverse;

  // Keep the toolbar mounted, including range inputs during touch capture.
  panel.innerHTML = `<div class="m5-toolbar m5-main-tools"><b>М5 · Две матрицы</b>${btn('close','✕','aria-label="Закрыть М5"')}${btn('numbers','А','title="Показать числа тиражей"')}
    <select data-m5-control="count" aria-label="Глубина">${[20,50,100,200,500].map(n=>`<option value="${n}">${n}</option>`).join('')}</select>
    ${btn('sum','СУМ')}${btn('mirror','🪞 Зеркало')}${btn('mirror-only','З1','title="Зеркало 1: оставить только зеркальные числа" aria-label="Зеркало 1 — только зеркальные числа"')}${btn('fort','ФОРТ')}
    ${btn('refresh','⟳ Обновить')}${btn('reverse','↑↓ Перевернуть')}
    <span class="m5-digit-filters" role="group" aria-label="Скрыть цифры в режиме 01">${[1,3,5,7,9,2,4,6,8,0].map(n=>btn('hide-digit',n,`data-value="${n}" aria-label="Скрыть цифру ${n}"`)).join('')}</span>
    ${btn('temp','🌡 Температура')}${btn('trg','🔺 TRG','title="Малые треугольники у выпавших столбов"')}${btn('even','ЧЁТ')}${btn('odd','НЕЧЁТ')}${btn('winner-only','ЧСТ','title="Только числа выпавшего столба каждого тиража" aria-label="ЧСТ — числа выпавшего столба"')}
  </div>
  <div class="m5-toolbar m5-filters"><span class="m5-caption">Чисел в строке</span>${[0,1,2,3,4,'all'].map(n=>btn('filter',n==='all'?'ВСЕ':n===4?'4+':n,`data-value="${n}"`)).join('')}
    ${btn('rows','СТР','title="Выбор строк по номерам 1–10" aria-label="Выбор строк"')}${btn('check','✔','title="Ручные галочки в клетках" aria-label="Режим ручных галочек"')}
  </div>
  <div class="m5-sliders"><label>Пустые строки <input type="range" min="0" max="10" data-m5-control="empty" aria-label="Пустые строки"><output></output></label>
    <label>Сократить частоту <input type="range" min="0" max="20" data-m5-control="reduce" aria-label="Сократить частоту"><output></output></label>
    <span class="m5-act-tools">${btn('only-selected','R 01','title="Только выделенные числа" aria-label="R 01 — только выбранные числа"')}${btn('act','АКТ')}${btn('units','01','title="Скрыть десятки / вернуть полные числа" aria-label="Показывать только единицы"')}</span>
  </div>
  <div class="m5-toolbar m5-extra-tools">${btn('center','К центру')}${btn('outline','Обводка','title="Оранжевые обводки клеток"')}<label>Клетка <input type="range" min="44" max="92" step="4" data-m5-control="size" aria-label="Размер клетки"></label></div>
  <p class="m5-note"></p>
  <div class="m5-pair">
    <section class="m5-half m5-left" aria-label="Левая матрица"><h3></h3><div class="m5-scroll" tabindex="0" role="region" aria-label="Левая матрица, прокрутка пальцем"><div class="m5-content"></div></div></section>
    <div class="m5-center" aria-hidden="true"><span>Новые</span><svg viewBox="0 0 32 320" preserveAspectRatio="none"><path d="M0 85 C24 85 8 235 32 235" stroke="#ffa052"/><path d="M32 85 C8 85 24 235 0 235" stroke="#6dd8ee"/></svg></div>
    <section class="m5-half m5-right" aria-label="Правая матрица"><h3></h3><div class="m5-scroll" tabindex="0" role="region" aria-label="Правая матрица, прокрутка пальцем"><div class="m5-content"></div></div></section>
  </div>
  <p class="m5-legend"><span>Серый — история · жёлтый — последний столб.</span><span>Зелёный — числа выпавшего столба; красный — зеркало; голубой — ФОРТ.</span></p>
  <div class="m5-empty" hidden>Полных тиражей пока нет.</div>`;
  const scrolls=[...panel.querySelectorAll('.m5-scroll')];
  panel.style.setProperty('--m5-cell',state.size+'px');
  const newestAtEnd = (side, reverse=state.reverse) => (side===0)!==reverse;
  function capture(index) {
    const node=scrolls[index], columns=views[index]||[], offset=Math.max(0,node.scrollLeft);
    const at=Math.min(columns.length-1,Math.floor(offset/state.size));
    return {draw:columns[at]?.draw,offset:offset-at*state.size,top:node.scrollTop,
      newest:newestAtEnd(index,viewReverse) ? node.scrollWidth-node.clientWidth-offset<3 : offset<3};
  }
  function center() { scrolls.forEach((node,i)=>{node.scrollLeft=newestAtEnd(i)?node.scrollWidth:0;}); }
  function toolbar() {
    if (!canFilter()) state.onlySelected=false;
    const active={numbers:state.numbers,sum:state.sum,mirror:state.mirror,'mirror-only':state.mirrorOnly,fort:state.fort,reverse:state.reverse,temp:state.temp,trg:state.trg,
      even:state.even==='even',odd:state.even==='odd','winner-only':state.winnerOnly,rows:state.rowMode,check:state.checkMode,'only-selected':state.onlySelected,act:state.act,units:state.unitsOnly,outline:state.outline};
    for (const b of panel.querySelectorAll('.m5-toolbar button,.m5-act-tools button')) {
      const a=b.dataset.m5Action;
      const on=a==='filter' ? state.filter===(b.dataset.value==='all'?'all':Number(b.dataset.value)) : a==='hide-digit' ? hiddenDigits.has(Number(b.dataset.value)) : !!active[a];
      b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
      if (a==='hide-digit') b.disabled=!state.unitsOnly;
      if (a==='mirror-only') b.disabled=!state.mirror;
      if (a==='only-selected') b.disabled=!canFilter();
    }
    for (const key of ['count','empty','reduce','size']) {
      const input=panel.querySelector(`[data-m5-control="${key}"]`);
      if (document.activeElement!==input) input.value=state[key];
      if (input.nextElementSibling?.tagName==='OUTPUT') input.nextElementSibling.value=state[key];
    }
    panel.querySelector('[data-m5-action="act"]').title=state.unitsOnly?'Выделять по последней цифре':'Выделять точные числа от 01 до 80';
    panel.querySelector('[data-m5-action="center"]').textContent=state.reverse?'К новым':'К центру';
    panel.querySelector('.m5-note').textContent=`Новые тиражи — ${state.reverse?'у краёв':'у центра'}. Двигайте каждую матрицу пальцем. Строки 1–10 — столбы по последней цифре (0 = 10).`;
    panel.querySelector('.m5-left h3').textContent=state.reverse?'← Справа налево':'Слева направо →';
    panel.querySelector('.m5-right h3').textContent=state.reverse?'Слева направо →':'← Справа налево';
    panel.querySelector('.m5-center span').textContent=state.reverse?'История':'Новые';
  }
  function mirrorSet(d) {
    if (!state.mirror) return new Set();
    if (typeof getTableMirrorPairNumbers==='function') return getTableMirrorPairNumbers(d);
    const set=new Set(d.balls);return new Set(d.balls.filter(n=>{const r=Number(String(n).padStart(2,'0').split('').reverse().join(''));return r!==n&&set.has(r);}));
  }
  function fortSet(d) {
    if (!state.fort) return new Set();
    return new Set(d.balls.filter(n=>d.ballSet.has(81-n)));
  }
  function filtered(d,col) {
    const actEnabled=state.act&&(!state.rowMode||selectedRows.has(col));
    const values=ordered.has(d.draw)?d.groups[col]:d.groups[col].slice().sort((a,b)=>a-b);
    return values.filter(n=>(!state.onlySelected||(actEnabled&&actNumbers.has(n)))&&(!state.winnerOnly||colOf(n)===d.winner)&&
      (state.even==='all'||(n%2===0)===(state.even==='even'))&&(!state.unitsOnly||!hiddenDigits.has(n%10))&&(!state.mirrorOnly||d.mirrors.has(n)));
  }
  function cellContent(d,col,hit) {
    if (d.future) return '';
    const values=filtered(d,col);
    if (state.sum) return `<span class="m5-sum">${values.reduce((a,b)=>a+b,0)}</span>`;
    if (!state.numbers&&!perDraw.has(d.draw)&&!ordered.has(d.draw)) return hit?String(col):'';
    const actEnabled=state.act&&(!state.rowMode||selectedRows.has(col));
    return values.map(n=>{
      const cls=['m5-number',colOf(n)===d.winner?'m5-winner-number':'',d.mirrors.has(n)?'m5-mirror-number':'',d.forts.has(n)?'m5-fort-number':'',actEnabled&&actNumbers.has(n)?'m5-act-match':''].filter(Boolean).join(' ');
      const position=d.balls.indexOf(n)+1;
      const attr=actEnabled&&!state.checkMode?` data-m5-act-number="${n}" role="button" tabindex="0" aria-pressed="${actNumbers.has(n)}"`:'';
      return `<span class="${cls}" data-m5-number="${n}"${attr} title="${ordered.has(d.draw)?'Выпал №'+position+': ':''}${n}">${ordered.has(d.draw)?'<sup>'+position+'</sup>':''}${state.unitsOnly?n%10:String(n).padStart(2,'0')}</span>`;
    }).join(state.unitsOnly?'<br>':' ');
  }
  function table(rows, reverse, latest, freq) {
    const axis=(content,tag='th',attrs='',selected=false)=>`<${tag} class="m5-axis${selected?' m5-row-selected':''}" ${attrs}>${content}</${tag}>`;
    const wrap=(label,cells)=>`<tr>${reverse?cells+label:label+cells}</tr>`;
    const headers=rows.map(d=>`<th scope="col" data-m5-draw="${d.draw}" class="m5-draw${d.future?' m5-future':''}"><b>${d.draw}</b>${d.future?'<small>ожидается</small>':
      `<div>${btn('order','В',`data-draw="${d.draw}" data-m5-order="${d.draw}" class="${ordered.has(d.draw)?'active':''}" aria-pressed="${ordered.has(d.draw)}" title="В: порядок выпадения в своей строке"`)}${btn('showrow','А',`data-draw="${d.draw}" data-m5-numbers="${d.draw}" class="${perDraw.has(d.draw)?'active':''}" aria-pressed="${perDraw.has(d.draw)}" title="А: числа этого тиража"`)}</div>`}</th>`).join('');
    const fmax=Math.max(1,...freq.slice(1));
    const body=Array.from({length:10},(_,i)=>{
      const col=i+1, selected=state.rowMode&&selectedRows.has(col), frequency=Math.max(0,freq[col]-state.reduce), red=Math.round(255*frequency/fmax);
      const rowLabel=`<b>${col}</b><small class="m5-frequency" data-m5-frequency="${col}"${state.temp?` style="color:rgb(${red},0,${255-red})"`:''} title="Частота побед столба ${col}">чст ${frequency}</small>`;
      const rowHead=state.rowMode?btn('select-row',rowLabel,`data-value="${col}" class="${selected?'active':''}" aria-pressed="${selected}" aria-label="Строка ${col}"`):rowLabel;
      const cells=rows.map(d=>{
        const key=d.draw+':'+col,hit=!d.future&&d.winner===col,occupied=d.future?null:d.groups[col].length;
        const occupancy=state.filter!=='all'&&occupied!==null&&(state.filter===4?occupied>=4:occupied===state.filter);
        const cls=[hit?(latest[col]===d.draw?'m5-latest':'m5-history'):(latest[col]&&d.draw>latest[col]?'m5-trail':''),
          marks.has(key)?'m5-mark':'',checks.has(key)?'m5-check':'',outlines.has(key)?'m5-outline':'',d.future?'m5-future':'',
          !d.future&&(state.numbers||perDraw.has(d.draw)||ordered.has(d.draw))?'m5-numbers':'',selected?'m5-row-selected':'',occupancy?'m5-occupancy':''].filter(Boolean).join(' ');
        const title=`№${d.draw} · ст${col}`+(d.future?' · ожидается':` · ${d.date} ${d.time}`);
        const checkAttr=state.checkMode?` role="checkbox" aria-checked="${checks.has(key)}" tabindex="0"`:'';
        return `<td class="${cls}" data-m5-cell="${key}" data-m5-row="${col}"${occupied===null?'':` data-m5-count="${occupied}"`}${checkAttr} aria-label="${esc(title)}" title="${esc(title)}"><div class="m5-values">${cellContent(d,col,hit)}</div>${state.trg&&hit?`<span class="m5-triangle" title="Выпал ст${col}">▲</span>`:''}${checks.has(key)?'<i>✔</i>':''}</td>`;
      }).join('');
      return wrap(axis(rowHead,'th',`scope="row" data-m5-row="${col}"`,selected),cells);
    }).join('');
    const winning=rows.map(d=>`<td class="m5-winning${state.selectedWinner&&state.selectedWinner===d.winner?' m5-winner-match':''}"${d.future?'':` data-m5-winning="${d.winner}" role="button" tabindex="0" title="Выделить тиражи: ст${d.winner}"`}>
      ${d.future?'—':`<b>${d.winner}</b><small>${d.even===10?'=':d.even>10?'II':'I'}</small>`}</td>`).join('');
    const dates=rows.map(d=>`<td>${d.future?'—':`<small>${esc(String(d.date||'').slice(0,5))}</small><b>${esc(d.time||'—')}</b>`}</td>`).join('');
    return `<table class="m5-table"><caption class="m5-sr">${reverse?'Справа налево':'Слева направо'}, столбы 1–10</caption><thead>${wrap(axis('Тираж<br>Число'),headers)}</thead><tbody>${body}</tbody><tfoot>${wrap(axis('ст<br>⚖'),winning)}${wrap(axis('Дата<br>время'),dates)}</tfoot></table>`;
  }
  function render(force=false) {
    const active=typeof matrixSlotMode!=='undefined'&&matrixSlotMode===5;
    panel.hidden=!active;
    const drawer=document.getElementById('tableDrawer');drawer?.classList.toggle('m5-open',active);
    if (!active) return;
    if (drawer?.classList.contains('hidden')) {requestAnimationFrame(()=>{if(!drawer.classList.contains('hidden'))render(force);});return;}
    toolbar();
    const all=(typeof DRAWS==='undefined'?[]:DRAWS).filter(valid).slice().sort((a,b)=>Number(a.draw)-Number(b.draw)),recent=all.slice(-state.count);
    const nextSignature=JSON.stringify([recent,serialize()]);
    if (!force&&signature===nextSignature) return;
    const positions=scrolls.map((_,i)=>capture(i)),latest=Array(11).fill(0),freq=Array(11).fill(0);
    for (const d of all) {const w=drawColumn(d);if(w)latest[w]=Number(d.draw);}
    const rows=recent.map(d=>{
      const balls=d.balls.map(Number),groups=Array.from({length:11},()=>[]);balls.forEach(n=>groups[colOf(n)].push(n));
      const row={...d,draw:Number(d.draw),balls,groups,winner:drawColumn(d),even:balls.filter(n=>n%2===0).length,ballSet:new Set(balls)};
      freq[row.winner]++;row.mirrors=mirrorSet(row);row.forts=fortSet(row);return row;
    });
    const last=rows.at(-1);if(last)for(let i=1;i<=state.empty;i++)rows.push({draw:last.draw+i,future:true});
    views=state.reverse?[rows.slice().reverse(),rows]:[rows,rows.slice().reverse()];
    scrolls.forEach((node,i)=>{
      node.firstElementChild.innerHTML=table(views[i],i===1,latest,freq);
      const p=positions[i],at=views[i].findIndex(d=>d.draw===p.draw);
      node.scrollLeft=!signature||p.newest?(newestAtEnd(i)?node.scrollWidth:0):(at<0?node.scrollLeft:at*state.size+p.offset);
      node.scrollTop=p.top;
    });
    viewReverse=state.reverse;panel.querySelector('.m5-empty').hidden=!!recent.length;signature=nextSignature;
  }
  function markCell(cell) {
    const key=cell.dataset.m5Cell,set=state.checkMode?checks:state.outline?outlines:marks;
    toggle(set,key);
    for(const twin of panel.querySelectorAll(`[data-m5-cell="${key}"]`)){
      twin.classList.toggle('m5-check',checks.has(key));twin.classList.toggle('m5-mark',marks.has(key));twin.classList.toggle('m5-outline',outlines.has(key));
      if(state.checkMode)twin.setAttribute('aria-checked',String(checks.has(key)));
      twin.querySelector('i')?.remove();if(checks.has(key)){const i=document.createElement('i');i.textContent='✔';twin.append(i);}
    }
    saveMarks();
  }
  function selectNumber(n) {
    if(state.unitsOnly){const selected=!actNumbers.has(n);for(let x=n%10||10;x<=80;x+=10){if(selected)actNumbers.add(x);else actNumbers.delete(x);}}
    else toggle(actNumbers,n);
    save();render(true);
  }
  function action(event) {
    const b=event.target.closest('[data-m5-action]'),cell=event.target.closest('[data-m5-cell]'),number=event.target.closest('[data-m5-act-number]'),winner=event.target.closest('[data-m5-winning]');
    if(!b){
      if(cell&&state.checkMode){markCell(cell);return;}
      if(number&&state.act){selectNumber(Number(number.dataset.m5ActNumber));return;}
      if(winner){const n=Number(winner.dataset.m5Winning);state.selectedWinner=state.selectedWinner===n?0:n;save();render(true);return;}
      if(cell&&!state.act)markCell(cell);return;
    }
    const a=b.dataset.m5Action,val=b.dataset.value,id=Number(b.dataset.draw);
    if(a==='close'){if(typeof setMatrixSlotMode==='function')setMatrixSlotMode(5);return;}
    if(a==='center'){center();return;}
    if(a==='refresh'){if(typeof refreshAllFromTable==='function')refreshAllFromTable();else render(true);return;}
    const direct={numbers:'numbers',sum:'sum',mirror:'mirror',fort:'fort',reverse:'reverse',temp:'temp',trg:'trg','winner-only':'winnerOnly',rows:'rowMode',check:'checkMode',units:'unitsOnly',act:'act',outline:'outline'};
    if(direct[a])state[direct[a]]=!state[direct[a]];
    if(a==='mirror'&&!state.mirror)state.mirrorOnly=false;
    if(a==='mirror-only'&&state.mirror)state.mirrorOnly=!state.mirrorOnly;
    if(a==='rows'&&!state.rowMode)selectedRows.clear();
    if(a==='select-row'&&state.rowMode)toggle(selectedRows,Number(val));
    if(a==='units'&&!state.unitsOnly)hiddenDigits.clear();
    if(a==='hide-digit'&&state.unitsOnly)toggle(hiddenDigits,Number(val));
    if(a==='act')actNumbers.clear();
    if(a==='only-selected'&&canFilter())state.onlySelected=!state.onlySelected;
    if(a==='even')state.even=state.even==='even'?'all':'even';
    if(a==='odd')state.even=state.even==='odd'?'all':'odd';
    if(a==='filter'){const value=val==='all'?'all':Number(val);state.filter=state.filter===value&&value!=='all'?'all':value;}
    if(a==='showrow')toggle(perDraw,id);
    if(a==='order')toggle(ordered,id);
    save();render(true);
  }
  panel.addEventListener('click',action);
  panel.addEventListener('keydown',event=>{
    const target=event.target.closest('[data-m5-cell],[data-m5-act-number],[data-m5-winning]');
    if(target&&(event.key==='Enter'||event.key===' ')){event.preventDefault();action(event);}
  });
  panel.addEventListener('input',event=>{
    const key=event.target.dataset.m5Control;
    if(!['size','empty','reduce'].includes(key))return;
    const value=Number(event.target.value);if(!Number.isInteger(value))return;
    if(key==='size'){
      const positions=scrolls.map((_,i)=>capture(i));state.size=value;panel.style.setProperty('--m5-cell',value+'px');
      scrolls.forEach((node,i)=>{const p=positions[i],at=views[i].findIndex(d=>d.draw===p.draw);node.scrollLeft=p.newest?(newestAtEnd(i)?node.scrollWidth:0):Math.max(0,at)*value+p.offset;});
    }else{state[key]=value;event.target.nextElementSibling.value=value;}
    save();
  });
  panel.addEventListener('change',event=>{
    const key=event.target.dataset.m5Control;
    if(!['count','empty','reduce','size'].includes(key))return;
    const value=Number(event.target.value);if(!Number.isInteger(value))return;
    state[key]=value;save();render(true);
  });
  // Native touch scrolling keeps inertia and cancels taps after a swipe.
  for(const node of scrolls){
    let drag=null,suppressClick=false;
    node.addEventListener('pointerdown',event=>{
      if(event.pointerType!=='mouse'||event.button!==0||event.target.closest('button'))return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:node.scrollLeft,top:node.scrollTop,moved:false};
    });
    node.addEventListener('pointermove',event=>{
      if(!drag||drag.id!==event.pointerId)return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;
      if(!drag.moved){node.setPointerCapture(event.pointerId);drag.moved=true;}
      node.scrollLeft=drag.left-dx;node.scrollTop=drag.top-dy;event.preventDefault();
    });
    const stop=event=>{
      if(!drag||drag.id!==event.pointerId)return;
      const moved=drag.moved;drag=null;if(node.hasPointerCapture(event.pointerId))node.releasePointerCapture(event.pointerId);
      if(moved){suppressClick=true;setTimeout(()=>{suppressClick=false;},0);}
    };
    node.addEventListener('pointerup',stop);node.addEventListener('pointercancel',stop);
    node.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopPropagation();}},true);
  }
  window.comboM5Render=render;
  render();
})();

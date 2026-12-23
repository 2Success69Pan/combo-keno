/* Two mirrored draw matrices. Each viewport scrolls independently; results stay unchanged. */
(() => {
  'use strict';
  const panel = document.getElementById('m5MirrorPanel');
  if (!panel) return;
  const KEY = 'combo-m5-mirrored-v1';
  const MARKS = 'combo-m5-marks-v1';
  const read = (key, fallback, storage = sessionStorage) => {
    try { return JSON.parse(storage.getItem(key)) || fallback; } catch { return fallback; }
  };
  const saved = read(KEY, {});
  const state = {
    count: [20, 50, 100, 200, 500].includes(saved.count) ? saved.count : 50,
    empty: Number.isInteger(saved.empty) ? Math.max(0, Math.min(10, saved.empty)) : 0,
    size: Number.isInteger(saved.size) ? Math.max(44, Math.min(92, saved.size)) : 64,
    mark: saved.mark === 'outline' ? 'outline' : 'check',
    numbers: Array.isArray(saved.numbers) ? saved.numbers.map(Number) : [],
    order: Array.isArray(saved.order) ? saved.order.map(Number) : []
  };
  const storedMarks = read(MARKS, {}, localStorage);
  const validKeys = values => (Array.isArray(values) ? values : []).filter(v => /^\d+:(?:10|[1-9])$/.test(v));
  const checks = new Set(validKeys(storedMarks.checks));
  const outlines = new Set(validKeys(storedMarks.outlines));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
  const saveMarks = () => { try { localStorage.setItem(MARKS, JSON.stringify({checks:[...checks], outlines:[...outlines]})); } catch {} };
  const valid = d => Number.isSafeInteger(Number(d?.draw)) && Number(d.draw) > 0 &&
    Array.isArray(d.balls) && d.balls.length === 20 && new Set(d.balls.map(Number)).size === 20 &&
    d.balls.every(n => Number.isInteger(Number(n)) && Number(n) >= 1 && Number(n) <= 80);
  let signature = '', views = [], lastRows = [];

  panel.innerHTML = `<div class="m5-toolbar"><b>М5 · Две матрицы</b>
    <label>Тиражей <select data-m5-control="count">${[20,50,100,200,500].map(n => `<option value="${n}">${n}</option>`).join('')}</select></label>
    <button type="button" data-m5-action="center">К центру</button>
    <button type="button" data-m5-action="check" title="Зелёные отметки в клетках">✓</button>
    <button type="button" data-m5-action="outline" title="Оранжевые обводки клеток">Обводка</button>
    <label>Клетка <input type="range" min="44" max="92" step="4" data-m5-control="size" aria-label="Размер клетки"></label>
    <label>Пустые <input type="range" min="0" max="10" data-m5-control="empty" aria-label="Пустые тиражи"><output></output></label>
  </div>
  <p class="m5-note">Новые тиражи — у центра. Двигайте каждую матрицу пальцем. Нажатие на клетку — отметка.</p>
  <div class="m5-pair">
    <section class="m5-half m5-left" aria-label="Матрица слева направо"><h3>Слева направо →</h3><div class="m5-scroll" tabindex="0" role="region" aria-label="Левая матрица, прокрутка пальцем"><div class="m5-content"></div></div></section>
    <div class="m5-center" aria-hidden="true"><span>Новые</span><svg viewBox="0 0 32 320" preserveAspectRatio="none"><path d="M0 85 C24 85 8 235 32 235" stroke="#ffa052"/><path d="M32 85 C8 85 24 235 0 235" stroke="#6dd8ee"/></svg></div>
    <section class="m5-half m5-right" aria-label="Матрица справа налево"><h3>← Справа налево</h3><div class="m5-scroll" tabindex="0" role="region" aria-label="Правая матрица, прокрутка пальцем"><div class="m5-content"></div></div></section>
  </div>
  <p class="m5-legend"><span>⬜ Серый — история</span><span>🟨 Жёлтый — последний столб</span><span>🟩 Зелёный — отметка</span><span>🟠 Обводка</span></p>
  <div class="m5-empty" hidden>Полных тиражей пока нет.</div>`;
  for (const key of ['count', 'empty', 'size']) panel.querySelector(`[data-m5-control="${key}"]`).value = state[key];
  const scrolls = [...panel.querySelectorAll('.m5-scroll')];
  panel.style.setProperty('--m5-cell', state.size + 'px');

  function capture(index) {
    const node = scrolls[index], columns = views[index] || [];
    // The pinned axis is outside the scrolling draw grid on both halves.
    const offset = Math.max(0, node.scrollLeft);
    const at = Math.min(columns.length - 1, Math.floor(offset / state.size));
    return {draw:columns[at]?.draw, offset:offset - at * state.size, top:node.scrollTop,
      center:index === 0 ? node.scrollWidth - node.clientWidth - offset < 3 : offset < 3};
  }
  function center() {
    scrolls[0].scrollLeft = scrolls[0].scrollWidth;
    scrolls[1].scrollLeft = 0;
  }
  function toolbar() {
    panel.querySelector('output').value = state.empty;
    for (const action of ['check', 'outline']) {
      const b = panel.querySelector(`[data-m5-action="${action}"]`);
      b.classList.toggle('active', state.mark === action);
      b.setAttribute('aria-pressed', String(state.mark === action));
    }
  }
  function table(rows, reverse, latest) {
    const axis = (content, tag = 'th', attrs = '') => `<${tag} class="m5-axis" ${attrs}>${content}</${tag}>`;
    const wrap = (label, cells, attrs = '') => `<tr ${attrs}>${reverse ? cells + label : label + cells}</tr>`;
    const headers = rows.map(d => `<th scope="col" data-m5-draw="${d.draw}" class="m5-draw${d.future ? ' m5-future' : ''}"><b>${d.draw}</b>${d.future ? '<small>ожидается</small>' :
      `<div><button type="button" data-m5-order="${d.draw}" aria-pressed="${state.order.includes(d.draw)}" title="Все 20 чисел в порядке выпадения">В</button><button type="button" data-m5-numbers="${d.draw}" aria-pressed="${state.numbers.includes(d.draw)}" title="Числа по столбам в порядке выпадения">А</button></div>`}</th>`).join('');
    const body = Array.from({length:10}, (_, i) => {
      const col = i + 1;
      const cells = rows.map(d => {
        const key = d.draw + ':' + col, hit = !d.future && d.winner === col;
        const cls = [hit ? (latest[col] === d.draw ? 'm5-latest' : 'm5-history') : (latest[col] && d.draw > latest[col] ? 'm5-trail' : ''),
          checks.has(key) ? 'm5-check' : '', outlines.has(key) ? 'm5-outline' : '', d.future ? 'm5-future' : '',
          !d.future && (state.order.includes(d.draw) || state.numbers.includes(d.draw)) ? 'm5-numbers' : ''].filter(Boolean).join(' ');
        let value = hit ? String(col) : '';
        if (!d.future && state.order.includes(d.draw)) value = d.balls.slice(i * 2, i * 2 + 2).join(' ');
        else if (!d.future && state.numbers.includes(d.draw)) value = d.balls.filter(n => ((n - 1) % 10) + 1 === col).join(' ');
        const title = `№${d.draw} · ст${col}` + (d.future ? ' · ожидается' : ` · ${d.date} ${d.time}`);
        return `<td class="${cls}" data-m5-cell="${key}" role="checkbox" aria-checked="${checks.has(key)}" tabindex="0" aria-label="${esc(title)}" title="${esc(title)}"><span>${value}</span>${checks.has(key) ? '<i>✓</i>' : ''}</td>`;
      }).join('');
      return wrap(axis(col, 'th', 'scope="row"'), cells);
    }).join('');
    const parity = rows.map(d => `<td>${d.future ? '' : d.even === 10 ? '=' : d.even > 10 ? 'II' : 'I'}</td>`).join('');
    const dates = rows.map(d => `<td>${d.future ? '—' : `<small>${esc(String(d.date || '').slice(0,5))}</small><b>${esc(d.time || '—')}</b>`}</td>`).join('');
    return `<table class="m5-table"><caption class="m5-sr">${reverse ? 'Справа налево' : 'Слева направо'}, столбы 1–10</caption><thead>${wrap(axis('Тираж<br>Число'), headers)}</thead><tbody>${body}</tbody><tfoot>${wrap(axis('⚖'), parity)}${wrap(axis('Дата<br>время'), dates)}</tfoot></table>`;
  }
  function render(force = false) {
    const active = typeof matrixSlotMode !== 'undefined' && matrixSlotMode === 5;
    panel.hidden = !active;
    const drawer = document.getElementById('tableDrawer');
    drawer?.classList.toggle('m5-open', active);
    if (!active) return;
    if (drawer?.classList.contains('hidden')) {
      requestAnimationFrame(() => { if (!drawer.classList.contains('hidden')) render(force); });
      return;
    }
    const all = (typeof DRAWS === 'undefined' ? [] : DRAWS).filter(valid).slice().sort((a,b) => Number(a.draw) - Number(b.draw));
    const recent = all.slice(-state.count);
    const nextSignature = JSON.stringify([recent, state]);
    toolbar();
    if (!force && nextSignature === signature) {
      // Reopening retains both independent positions; first opening positions at the center.
      return;
    }
    const positions = scrolls.map((_, i) => capture(i));
    const latest = Array(11).fill(0);
    for (const d of all) { const winner = drawColumn(d); if (winner) latest[winner] = Number(d.draw); }
    lastRows = recent.map(d => ({...d, draw:Number(d.draw), balls:d.balls.map(Number), winner:drawColumn(d), even:d.balls.filter(n => Number(n) % 2 === 0).length}));
    const last = lastRows.at(-1);
    if (last) for (let i=1; i<=state.empty; i++) lastRows.push({draw:last.draw+i, future:true});
    views = [lastRows, lastRows.slice().reverse()];
    scrolls.forEach((node, i) => {
      node.firstElementChild.innerHTML = table(views[i], i === 1, latest);
      const p = positions[i];
      const at = views[i].findIndex(d => d.draw === p.draw);
      if (!signature || p.center) node.scrollLeft = i === 0 ? node.scrollWidth : 0;
      else node.scrollLeft = at < 0 ? node.scrollLeft : at * state.size + p.offset;
      node.scrollTop = p.top;
    });
    panel.querySelector('.m5-empty').hidden = !!recent.length;
    signature = nextSignature;
  }
  function toggleCell(cell) {
    const key = cell.dataset.m5Cell, set = state.mark === 'outline' ? outlines : checks;
    if (set.has(key)) set.delete(key); else set.add(key);
    for (const twin of panel.querySelectorAll(`[data-m5-cell="${key}"]`)) {
      twin.classList.toggle('m5-check', checks.has(key));
      twin.classList.toggle('m5-outline', outlines.has(key));
      twin.setAttribute('aria-checked', String(checks.has(key)));
      twin.querySelector('i')?.remove();
      if (checks.has(key)) { const mark = document.createElement('i'); mark.textContent = '✓'; twin.append(mark); }
    }
    saveMarks();
  }
  panel.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (b?.dataset.m5Action) {
      const action = b.dataset.m5Action;
      if (action === 'center') center();
      else { state.mark = action; toolbar(); save(); }
      return;
    }
    if (b?.dataset.m5Numbers || b?.dataset.m5Order) {
      const isOrder = !!b.dataset.m5Order, key = isOrder ? 'order' : 'numbers';
      const draw = Number(isOrder ? b.dataset.m5Order : b.dataset.m5Numbers);
      state[key] = state[key].includes(draw) ? state[key].filter(n => n !== draw) : [...state[key], draw];
      save(); render(true); return;
    }
    const cell = event.target.closest('[data-m5-cell]');
    if (cell) toggleCell(cell);
  });
  panel.addEventListener('keydown', event => {
    const cell = event.target.closest('[data-m5-cell]');
    if (cell && (event.key === ' ' || event.key === 'Enter')) { event.preventDefault(); toggleCell(cell); }
  });
  panel.addEventListener('input', event => {
    const key = event.target.dataset.m5Control;
    if (!['count','empty','size'].includes(key)) return;
    const value = Number(event.target.value);
    if (!Number.isInteger(value)) return;
    if (key === 'size') {
      const positions = scrolls.map((_, i) => capture(i));
      state.size = value;
      panel.style.setProperty('--m5-cell', value + 'px');
      scrolls.forEach((node, i) => {
        const p = positions[i], at = views[i].findIndex(d => d.draw === p.draw);
        node.scrollLeft = p.center ? (i === 0 ? node.scrollWidth : 0) : Math.max(0, at) * value + p.offset;
      });
    } else { state[key] = value; render(true); }
    save();
  });
  // Touch uses native scrolling and inertia. Add the same drag gesture for a mouse.
  for (const node of scrolls) {
    let drag = null, suppressClick = false;
    node.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button')) return;
      drag = {id:event.pointerId, x:event.clientX, y:event.clientY, left:node.scrollLeft, top:node.scrollTop, moved:false};
    });
    node.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
      if (!drag.moved && Math.hypot(dx,dy) < 6) return;
      if (!drag.moved) { node.setPointerCapture(event.pointerId); drag.moved = true; }
      node.scrollLeft=drag.left-dx; node.scrollTop=drag.top-dy;
      event.preventDefault();
    });
    const stop = event => {
      if (!drag || drag.id !== event.pointerId) return;
      const moved = drag.moved; drag = null;
      if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId);
      if (moved) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 0); }
    };
    node.addEventListener('pointerup', stop);
    node.addEventListener('pointercancel', stop);
    node.addEventListener('click', event => { if (suppressClick) { event.preventDefault(); event.stopPropagation(); } }, true);
  }
  window.comboM5Render = render;
  render();
})();

'use strict';

// Tabla de records local (Top 5) persistida en localStorage.
const Records = (() => {
  const KEY = 'tetris-records';
  const MAX = 5;
  const NAME_MAX = 10;

  function emptyData() {
    return { top: [], bestCombo: 0, maxLines: 0 };
  }

  function num(v) {
    v = Number(v);
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (!raw || typeof raw !== 'object') return emptyData();
      const top = Array.isArray(raw.top) ? raw.top : [];
      return {
        top: top
          .filter(e => e && typeof e === 'object')
          .map(e => ({
            name: String(e.name ?? '').slice(0, NAME_MAX),
            score: num(e.score),
            lines: num(e.lines),
            date: typeof e.date === 'string' ? e.date : '',
          }))
          .sort((a, b) => b.score - a.score)
          .slice(0, MAX),
        bestCombo: num(raw.bestCombo),
        maxLines: num(raw.maxLines),
      };
    } catch (_) {
      return emptyData();
    }
  }

  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (_) { /* almacenamiento no disponible */ }
  }

  function qualifies(data, score) {
    return score > 0 && (data.top.length < MAX || score > data.top[data.top.length - 1].score);
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  // Tabla: `pending` = { score, lines } muestra una fila resaltada provisional;
  // `highlightIndex` resalta una fila ya guardada.
  function renderTable(data, pending, highlightIndex) {
    const rows = data.top.map(e => ({ name: e.name, score: e.score, lines: e.lines, hl: false }));
    let hlPos = highlightIndex ?? -1;
    if (pending) {
      let pos = rows.findIndex(r => pending.score > r.score);
      if (pos === -1) pos = rows.length;
      rows.splice(pos, 0, { name: '(tú)', score: pending.score, lines: pending.lines, hl: true });
      hlPos = pos;
      rows.length = Math.min(rows.length, MAX);
    }
    const table = el('table', 'rec-table');
    const head = el('tr');
    ['#', 'Nombre', 'Puntos', 'Líneas'].forEach(t => head.appendChild(el('th', '', t)));
    table.appendChild(head);
    for (let i = 0; i < MAX; i++) {
      const r = rows[i];
      const tr = el('tr', i === hlPos ? 'rec-highlight' : '');
      tr.appendChild(el('td', '', String(i + 1)));
      tr.appendChild(el('td', '', r ? r.name : '-'));
      tr.appendChild(el('td', '', r ? r.score.toLocaleString() : '-'));
      tr.appendChild(el('td', '', r ? String(r.lines) : '-'));
      table.appendChild(tr);
    }
    return table;
  }

  function renderStats(data) {
    const box = el('div', 'rec-stats');
    box.appendChild(el('span', '', `Mejor combo: ${data.bestCombo}`));
    box.appendChild(el('span', '', `Máx. líneas: ${data.maxLines}`));
    return box;
  }

  // Botón de reset con confirmación en la propia página (sin confirm()).
  function resetControl(onReset) {
    const box = el('div', 'rec-reset');
    function showButton() {
      box.textContent = '';
      const b = el('button', 'rec-btn rec-btn-danger', 'Resetear records');
      b.type = 'button';
      b.addEventListener('click', showConfirm);
      box.appendChild(b);
    }
    function showConfirm() {
      box.textContent = '';
      box.appendChild(el('span', 'rec-confirm-text', '¿Borrar todos los records?'));
      const yes = el('button', 'rec-btn rec-btn-danger', 'Sí, borrar');
      const no = el('button', 'rec-btn', 'Cancelar');
      yes.type = no.type = 'button';
      yes.addEventListener('click', () => {
        try { localStorage.removeItem(KEY); } catch (_) { /* ignorar */ }
        onReset();
      });
      no.addEventListener('click', showButton);
      box.append(yes, no);
    }
    showButton();
    return box;
  }

  // ---- Pantalla de inicio ----
  let startScreen = null;
  let startCb = null;

  function renderStart() {
    const data = load();
    startScreen.textContent = '';
    const box = el('div', 'rec-box');
    box.appendChild(el('h2', 'rec-title', 'TETRIS'));
    box.appendChild(el('p', 'rec-subtitle', 'Mejores puntuaciones'));
    box.appendChild(renderTable(data));
    box.appendChild(renderStats(data));
    const play = el('button', 'rec-btn rec-btn-primary', 'Jugar');
    play.type = 'button';
    play.addEventListener('click', () => {
      startScreen.classList.add('hidden');
      if (startCb) startCb();
    });
    box.appendChild(play);
    box.appendChild(resetControl(renderStart));
    startScreen.appendChild(box);
  }

  function showStart(onPlay) {
    startCb = onPlay;
    if (!startScreen) {
      startScreen = el('div', 'rec-start');
      startScreen.id = 'start-screen';
      document.body.appendChild(startScreen);
    }
    startScreen.classList.remove('hidden');
    renderStart();
  }

  // ---- Game over ----
  let goSection = null;

  function ensureSection() {
    if (goSection) return goSection;
    goSection = el('div', 'rec-gameover hidden');
    goSection.id = 'records-gameover';
    const box = document.querySelector('#overlay .overlay-box');
    (box || document.body).appendChild(goSection);
    return goSection;
  }

  function hideGameOver() {
    ensureSection().classList.add('hidden');
  }

  function renderGameOver(data, pending, highlightIndex) {
    const sec = ensureSection();
    sec.textContent = '';
    sec.appendChild(el('p', 'rec-subtitle', 'Mejores puntuaciones'));
    sec.appendChild(renderTable(data, pending, highlightIndex));
    sec.appendChild(renderStats(data));
  }

  function renderSaved(data, hl) {
    renderGameOver(data, null, hl);
    ensureSection().appendChild(resetControl(() => renderSaved(load(), -1)));
  }

  function onGameOver(result) {
    const score = num(result && result.score);
    const lines = num(result && result.lines);
    const combo = num(result && result.combo);
    const data = load();
    const entering = qualifies(data, score);

    // Combo máximo y líneas máximas se actualizan siempre.
    data.bestCombo = Math.max(data.bestCombo, combo);
    data.maxLines = Math.max(data.maxLines, lines);
    save(data);

    const sec = ensureSection();
    sec.classList.remove('hidden');
    renderGameOver(data, entering ? { score, lines } : null);

    if (entering) {
      const form = el('div', 'rec-form');
      form.appendChild(el('p', 'rec-newrecord', '¡Nuevo record! Escribe tu nombre'));
      const input = el('input', 'rec-input');
      input.type = 'text';
      input.maxLength = NAME_MAX;
      input.placeholder = 'Nombre';
      input.setAttribute('aria-label', 'Nombre del jugador');
      const btn = el('button', 'rec-btn rec-btn-primary', 'Guardar');
      btn.type = 'button';
      let saved = false;
      const submit = () => {
        if (saved) return;
        saved = true;
        const fresh = load();
        const entry = {
          name: input.value.trim().slice(0, NAME_MAX) || 'Anónimo',
          score, lines, date: new Date().toISOString(),
        };
        let pos = fresh.top.findIndex(r => entry.score > r.score);
        if (pos === -1) pos = fresh.top.length;
        fresh.top.splice(pos, 0, entry);
        fresh.top.length = Math.min(fresh.top.length, MAX);
        save(fresh);
        renderSaved(fresh, pos < MAX ? pos : -1);
      };
      btn.addEventListener('click', submit);
      input.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter') submit();
      });
      form.append(input, btn);
      sec.appendChild(form);
      sec.appendChild(resetControl(() => onGameOver(result)));
      setTimeout(() => input.focus(), 0);
    } else {
      sec.appendChild(resetControl(() => renderSaved(load(), -1)));
    }
  }

  return { load, showStart, onGameOver, hideGameOver };
})();

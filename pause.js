'use strict';

// Menú de pausa. Se carga antes de game.js; game.js llama a showPauseMenu(),
// hidePauseMenu() y getStartLevel(). Las acciones usan togglePause() e init() de game.js.
const START_LEVEL_KEY = 'tetris-start-level';
const MAX_START_LEVEL = 10;

const pauseMenu = document.getElementById('pause-menu');
const pauseItems = Array.from(pauseMenu.querySelectorAll('.pause-item'));
const pauseControlsList = document.getElementById('pause-controls-list');
const pauseLevelValue = document.getElementById('pause-level-value');

let pauseSelected = 0;
let startLevel = (function () {
  const n = parseInt(localStorage.getItem(START_LEVEL_KEY), 10);
  return n >= 1 && n <= MAX_START_LEVEL ? n : 1;
})();

function getStartLevel() { return startLevel; }

function setStartLevel(n) {
  startLevel = Math.min(MAX_START_LEVEL, Math.max(1, n));
  pauseLevelValue.textContent = startLevel;
  localStorage.setItem(START_LEVEL_KEY, String(startLevel));
}

function pauseMenuOpen() { return !pauseMenu.classList.contains('hidden'); }

function selectPauseItem(i) {
  pauseSelected = (i + pauseItems.length) % pauseItems.length;
  pauseItems.forEach((el, idx) => el.classList.toggle('selected', idx === pauseSelected));
}

function showPauseMenu() {
  pauseControlsList.classList.add('hidden');
  selectPauseItem(0);
  pauseMenu.classList.remove('hidden');
}

function hidePauseMenu() {
  pauseMenu.classList.add('hidden');
}

function activatePauseItem(action) {
  switch (action) {
    case 'resume': togglePause(); break;
    case 'restart': init(); break;
    case 'controls': pauseControlsList.classList.toggle('hidden'); break;
    case 'level': setStartLevel(startLevel % MAX_START_LEVEL + 1); break;
  }
}

pauseItems.forEach((el, i) => {
  el.addEventListener('click', e => {
    if (e.target.closest('.pause-level button')) return;
    selectPauseItem(i);
    activatePauseItem(el.dataset.action);
  });
});
document.getElementById('pause-level-dec').addEventListener('click', () => setStartLevel(startLevel - 1));
document.getElementById('pause-level-inc').addEventListener('click', () => setStartLevel(startLevel + 1));

// Navegación por teclado (fase de captura): estas teclas no llegan al juego.
const PAUSE_NAV_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Space'];
document.addEventListener('keydown', e => {
  if (!pauseMenuOpen() || !PAUSE_NAV_KEYS.includes(e.code)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const action = pauseItems[pauseSelected].dataset.action;
  if (e.code === 'ArrowUp') selectPauseItem(pauseSelected - 1);
  else if (e.code === 'ArrowDown') selectPauseItem(pauseSelected + 1);
  else if (e.code === 'ArrowLeft' && action === 'level') setStartLevel(startLevel - 1);
  else if (e.code === 'ArrowRight' && action === 'level') setStartLevel(startLevel + 1);
  else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) activatePauseItem(action);
}, true);

// Evita que Espacio/Enter disparen clics nativos sobre botones enfocados.
document.addEventListener('keyup', e => {
  if (pauseMenuOpen() && (e.code === 'Space' || e.code === 'Enter')) e.preventDefault();
}, true);

pauseLevelValue.textContent = startLevel;

'use strict';

// Skins visuales. Cada skin: { name, colors[0..8], bg, grid, drawBlock(ctx,x,y,colorIndex,size,alpha) }
// bg/grid null => se usan las variables CSS del tema (--canvas-bg / --grid-line).
const SKINS = (() => {
  function begin(ctx, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha ?? 1;
  }
  function end(ctx) {
    // restore() devuelve shadowBlur/shadowColor/globalAlpha al estado previo; se resetean además por seguridad
    ctx.restore();
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.globalAlpha = 1;
  }

  function roundPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const retro = {
    name: 'retro',
    colors: [null, '#4dd0e1', '#ffd54f', '#ba68c8', '#81c784', '#e57373', '#90caf9', '#ffb74d', '#9e9e9e'],
    bg: null,
    grid: null,
    drawBlock(ctx, x, y, ci, size, alpha) {
      begin(ctx, alpha);
      ctx.fillStyle = this.colors[ci];
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      end(ctx);
    },
  };

  const neon = {
    name: 'neon',
    colors: [null, '#00f0ff', '#fff700', '#d400ff', '#39ff14', '#ff1744', '#2979ff', '#ff9100', '#e0e0e0'],
    bg: '#000000',
    grid: '#1a1a2a',
    drawBlock(ctx, x, y, ci, size, alpha) {
      begin(ctx, alpha);
      const c = this.colors[ci];
      const px = x * size + 3, py = y * size + 3, s = size - 6;
      ctx.shadowColor = c;
      ctx.shadowBlur = 12;
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(px, py, s, s);
      ctx.strokeStyle = c;
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, s, s);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = (alpha ?? 1) * 0.45;
      ctx.fillStyle = c;
      ctx.fillRect(px + 3, py + 3, s - 6, s - 6);
      end(ctx);
    },
  };

  const pastel = {
    name: 'pastel',
    colors: [null, '#a8e6ef', '#fff1b8', '#d9b8f0', '#b9e8c4', '#f7b6b6', '#b8d4f5', '#fcd5a5', '#cfd3d8'],
    bg: '#fdf6ee',
    grid: '#efe4d6',
    drawBlock(ctx, x, y, ci, size, alpha) {
      begin(ctx, alpha);
      roundPath(ctx, x * size + 2, y * size + 2, size - 4, size - 4, size * 0.28);
      ctx.fillStyle = this.colors[ci];
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.stroke();
      // brillo suave
      roundPath(ctx, x * size + 5, y * size + 5, size - 10, (size - 10) / 2.5, size * 0.12);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fill();
      end(ctx);
    },
  };

  const pixel = {
    name: 'pixel',
    colors: [null, '#29b6f6', '#fbc02d', '#8e24aa', '#43a047', '#e53935', '#3f51b5', '#fb8c00', '#757575'],
    bg: '#14141c',
    grid: '#20202c',
    drawBlock(ctx, x, y, ci, size, alpha) {
      begin(ctx, alpha);
      const px = x * size, py = y * size, u = Math.max(1, Math.floor(size / 10));
      ctx.fillStyle = this.colors[ci];
      ctx.fillRect(px, py, size, size);
      // bordes claro (arriba/izq) y oscuro (abajo/der)
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(px, py, size, u);
      ctx.fillRect(px, py, u, size);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(px, py + size - u, size, u);
      ctx.fillRect(px + size - u, py, u, size);
      // textura de pixeles en damero
      for (let i = 1; i < 9; i++) {
        for (let j = 1; j < 9; j++) {
          if ((i + j) % 2) continue;
          ctx.fillStyle = (i * 7 + j * 3) % 5 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.14)';
          ctx.fillRect(px + i * u, py + j * u, u, u);
        }
      }
      end(ctx);
    },
  };

  return { retro, neon, pastel, pixel };
})();

const SKIN_KEY = 'tetris-skin';
let savedSkin = null;
try { savedSkin = localStorage.getItem(SKIN_KEY); } catch (e) { /* storage bloqueado */ }
let activeSkin = SKINS[savedSkin] || SKINS.retro;

function setSkin(name) {
  if (!SKINS[name]) name = 'retro';
  activeSkin = SKINS[name];
  try { localStorage.setItem(SKIN_KEY, name); } catch (e) { /* storage bloqueado */ }
  const bg = activeSkin.bg || '';
  const boardEl = document.getElementById('board');
  const nextEl = document.getElementById('next-canvas');
  if (boardEl) boardEl.style.background = bg;
  if (nextEl) nextEl.style.background = bg;
  const sel = document.getElementById('skin-select');
  if (sel) sel.value = name;
}

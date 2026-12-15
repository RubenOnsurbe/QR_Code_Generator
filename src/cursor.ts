/* Cursor tipo escáner de rohdev.es: retículo y brillo que siguen al puntero.
   Solo en dispositivos con ratón fino. Es decorativo: no afecta a la interacción. */

const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)');
const LERP_CURSOR = 0.25;
const LERP_GLOW = 0.12;

export function initCursor(): void {
  if (!FINE_POINTER.matches) return;

  const cross = document.getElementById('crosshair');
  const glow = document.getElementById('cursor-glow');
  const xLabel = document.getElementById('ch-x');
  const yLabel = document.getElementById('ch-y');
  if (!cross || !glow || !xLabel || !yLabel) return;

  document.documentElement.classList.add('has-crosshair');

  let targetX = -100;
  let targetY = -100;
  let curX = targetX;
  let curY = targetY;
  let glowX = targetX;
  let glowY = targetY;
  let running = false;
  let interactive = false;

  const pad = (n: number): string => String(Math.max(0, Math.round(n))).padStart(4, '0');

  function frame(): void {
    curX += (targetX - curX) * LERP_CURSOR;
    curY += (targetY - curY) * LERP_CURSOR;
    glowX += (targetX - glowX) * LERP_GLOW;
    glowY += (targetY - glowY) * LERP_GLOW;
    cross!.style.transform = `translate(${curX.toFixed(1)}px, ${curY.toFixed(1)}px)`;
    glow!.style.transform = `translate(${glowX.toFixed(1)}px, ${glowY.toFixed(1)}px) translate(-50%, -50%)`;

    const settled =
      Math.abs(targetX - curX) < 0.1 && Math.abs(targetY - curY) < 0.1 &&
      Math.abs(targetX - glowX) < 0.1 && Math.abs(targetY - glowY) < 0.1;
    if (settled) {
      running = false;
      return;
    }
    requestAnimationFrame(frame);
  }

  function ensureRunning(): void {
    if (!running) {
      running = true;
      requestAnimationFrame(frame);
    }
  }

  document.addEventListener('pointermove', e => {
    targetX = e.clientX;
    targetY = e.clientY;
    xLabel.textContent = 'X:' + pad(e.clientX);
    yLabel.textContent = 'Y:' + pad(e.clientY);
    if (!cross.classList.contains('visible')) {
      curX = targetX;
      curY = targetY;
      glowX = targetX;
      glowY = targetY;
      cross.classList.add('visible');
      glow.classList.add('visible');
    }
    const el = e.target instanceof Element ? e.target : null;
    const over = !!el?.closest('a, button, input, label, summary, select, textarea, [role="button"]');
    if (over !== interactive) {
      interactive = over;
      cross.classList.toggle('hovering', over);
    }
    ensureRunning();
  });

  document.addEventListener('pointerdown', () => cross.classList.add('clicking'));
  document.addEventListener('pointerup', () => cross.classList.remove('clicking'));
  document.documentElement.addEventListener('pointerleave', () => {
    cross.classList.remove('visible');
    glow.classList.remove('visible');
  });
}

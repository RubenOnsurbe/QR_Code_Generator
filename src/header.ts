/* Cabecera y pie comunes (estilo wifi.rohdev.es): menú móvil y año del pie. */

const menuButton = document.getElementById('menu-button');
const menu = document.getElementById('menu');

function setMenu(open: boolean): void {
  if (!menuButton || !menu) return;
  menu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
}

if (menuButton && menu) {
  menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => {
    if ((e.target as HTMLElement).closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      menuButton.focus();
    }
  });
}

const year = String(new Date().getFullYear());
document.querySelectorAll<HTMLElement>('.js-year').forEach(el => { el.textContent = year; });

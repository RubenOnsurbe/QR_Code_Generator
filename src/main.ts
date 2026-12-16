/* ===========================
   qr.rohdev.es — src/main.ts
   100% frontend, sin backend.
   Usa: qr-code-styling (npm)
   =========================== */

import { inject } from '@vercel/analytics';
import { validateUrl } from './url';
import { validateLogoFile, readLogoFile } from './logo';
import { initCursor } from './cursor';
import QRCodeStyling, {
  type CornerDotType,
  type CornerSquareType,
  type DotType,
  type Options,
} from 'qr-code-styling';
// Fuentes autoalojadas: solo los pesos que se usan
import '@fontsource/onest/latin-400.css';
import '@fontsource/onest/latin-500.css';
import '@fontsource/onest/latin-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import './styles/tokens.css';
import './styles/main.css';
import './header';

// Vercel Analytics: sin cookies, sin script en línea
inject();
initCursor();

/* ---- Helpers DOM ---- */
function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Elemento #${id} no encontrado`);
  return el as T;
}

function queryAll<T extends HTMLElement>(selector: string): T[] {
  return Array.from(document.querySelectorAll<T>(selector));
}

function queryOne<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Elemento ${selector} no encontrado`);
  return el;
}

/* ---- DOM refs ---- */
const urlInput       = byId<HTMLInputElement>('urlInput');
const clearBtn       = byId<HTMLButtonElement>('clearBtn');
const inputHint      = byId<HTMLDivElement>('inputHint');
const generateBtn    = byId<HTMLButtonElement>('generateBtn');
const sizeButtons    = queryAll<HTMLButtonElement>('.size-btn');
const sizeReadout    = byId<HTMLSpanElement>('sizeReadout');
const colorPicker    = byId<HTMLInputElement>('colorPicker');
const bgPicker       = byId<HTMLInputElement>('bgPicker');
const colorPreview   = byId<HTMLSpanElement>('colorPreview');
const bgPreview      = byId<HTMLSpanElement>('bgPreview');
const dotStyleBtns   = queryAll<HTMLButtonElement>('#dotStyleButtons .style-btn');
const cornerBtns     = queryAll<HTMLButtonElement>('#cornerStyleButtons .style-btn');
const logoFileInput  = byId<HTMLInputElement>('logoFileInput');
const pickLogoBtn    = byId<HTMLButtonElement>('pickLogoBtn');
const logoUploadIdle    = byId<HTMLDivElement>('logoUploadIdle');
const logoUploadPreview = byId<HTMLDivElement>('logoUploadPreview');
const logoPreviewImg    = byId<HTMLImageElement>('logoPreviewImg');
const logoFileName      = byId<HTMLSpanElement>('logoFileName');
const logoError         = byId<HTMLParagraphElement>('logoError');
const removeLogoBtn     = byId<HTMLButtonElement>('removeLogoBtn');
const qrResult       = byId<HTMLDivElement>('qrResult');
const qrContainer    = byId<HTMLDivElement>('qrContainer');
const qrUrlDisplay   = byId<HTMLDivElement>('qrUrlDisplay');
const editBtn        = byId<HTMLButtonElement>('editBtn');
const downloadPngBtn = byId<HTMLButtonElement>('downloadPngBtn');
const downloadSvgBtn = byId<HTMLButtonElement>('downloadSvgBtn');
const copyUrlBtn     = byId<HTMLButtonElement>('copyUrlBtn');
const copyBtnText    = byId<HTMLSpanElement>('copyBtnText');
const colorLabel     = queryOne<HTMLLabelElement>('label[for="colorPicker"]');
const bgLabel        = queryOne<HTMLLabelElement>('label[for="bgPicker"]');

/* ---- Estado ---- */
const DOT_TYPES: readonly DotType[] = ['square', 'rounded', 'dots', 'extra-rounded', 'classy', 'classy-rounded'];
const CORNER_TYPES: readonly CornerSquareType[] = ['square', 'extra-rounded', 'dot'];

let selectedSize: number = 300;
let qrColor: string = '#000000';
let qrBg: string = '#ffffff';
let dotStyle: DotType = 'square';
let cornerStyle: CornerSquareType = 'square';
let logoDataUrl: string | null = null;
let currentUrl: string = '';
let qrCodeInstance: QRCodeStyling | null = null;

/* ---- Utilidades ---- */
/** Marca como activo el botón indicado y actualiza aria-pressed. */
function setPressed(buttons: HTMLButtonElement[], active: HTMLButtonElement): void {
  buttons.forEach(b => {
    const on = b === active;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

function isDotType(value: string | undefined): value is DotType {
  return DOT_TYPES.some(t => t === value);
}

function isCornerType(value: string | undefined): value is CornerSquareType {
  return CORNER_TYPES.some(t => t === value);
}

/* ---- Tamaño ---- */
sizeButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    setPressed(sizeButtons, btn);
    selectedSize = parseInt(btn.dataset.size ?? '300', 10);
    sizeReadout.textContent = `${selectedSize} × ${selectedSize} px`;
    if (currentUrl) generateQR(currentUrl);
  });
});

/* ---- Colores ---- */
colorPicker.addEventListener('input', () => {
  qrColor = colorPicker.value;
  colorPreview.style.background = qrColor;
  if (currentUrl) generateQR(currentUrl);
});
bgPicker.addEventListener('input', () => {
  qrBg = bgPicker.value;
  bgPreview.style.background = qrBg;
  if (currentUrl) generateQR(currentUrl);
});
colorLabel.addEventListener('click', () => colorPicker.click());
bgLabel.addEventListener('click', () => bgPicker.click());

/* ---- Estilo de puntos ---- */
dotStyleBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    setPressed(dotStyleBtns, btn);
    if (isDotType(btn.dataset.style)) dotStyle = btn.dataset.style;
    if (currentUrl) generateQR(currentUrl);
  });
});

/* ---- Estilo de esquinas ---- */
cornerBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    setPressed(cornerBtns, btn);
    if (isCornerType(btn.dataset.style)) cornerStyle = btn.dataset.style;
    if (currentUrl) generateQR(currentUrl);
  });
});

/* ---- Logo ---- */
pickLogoBtn.addEventListener('click', e => {
  e.stopPropagation();
  logoFileInput.click();
});

logoFileInput.addEventListener('change', () => {
  const file = logoFileInput.files?.[0];
  if (file) void handleLogoFile(file);
  logoFileInput.value = '';
});

removeLogoBtn.addEventListener('click', () => {
  logoDataUrl = null;
  clearLogoError();
  logoPreviewImg.src = '';
  logoUploadPreview.classList.add('hidden');
  logoUploadIdle.classList.remove('hidden');
  if (currentUrl) generateQR(currentUrl);
});

function showLogoError(msg: string): void {
  logoError.textContent = msg;
  logoError.classList.remove('hidden');
}

function clearLogoError(): void {
  logoError.textContent = '';
  logoError.classList.add('hidden');
}

async function handleLogoFile(file: File): Promise<void> {
  const problem = validateLogoFile(file);
  if (problem) {
    showLogoError(problem);
    return;
  }
  try {
    logoDataUrl = await readLogoFile(file);
  } catch {
    showLogoError('No se pudo leer el archivo. Prueba con otra imagen.');
    return;
  }
  clearLogoError();
  logoPreviewImg.src = logoDataUrl;
  logoFileName.textContent = file.name;
  logoUploadIdle.classList.add('hidden');
  logoUploadPreview.classList.remove('hidden');
  if (currentUrl) generateQR(currentUrl);
}

/* ---- Campo URL ---- */
function resetHint(): void {
  inputHint.textContent = 'Escribe o pega un enlace para comenzar';
  inputHint.classList.remove('error-text');
}

urlInput.addEventListener('input', () => {
  clearBtn.classList.toggle('visible', urlInput.value.trim().length > 0);
  urlInput.classList.remove('error');
  urlInput.removeAttribute('aria-invalid');
  resetHint();
});
urlInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleGenerate();
});
clearBtn.addEventListener('click', () => {
  urlInput.value = '';
  urlInput.classList.remove('error');
  urlInput.removeAttribute('aria-invalid');
  clearBtn.classList.remove('visible');
  resetHint();
  urlInput.focus();
});

/* ---- Generar ---- */
generateBtn.addEventListener('click', handleGenerate);

function handleGenerate(): void {
  const result = validateUrl(urlInput.value);
  if (!result.ok) {
    showInputError(result.error);
    if (!urlInput.value.trim()) urlInput.focus();
    return;
  }
  // Éxito: se retira cualquier aviso de error anterior
  urlInput.classList.remove('error');
  urlInput.removeAttribute('aria-invalid');
  resetHint();
  urlInput.value = result.url;
  currentUrl = result.url;
  generateQR(result.url);
}

function showInputError(msg: string): void {
  inputHint.textContent = msg;
  inputHint.classList.add('error-text');
  urlInput.classList.add('error');
  urlInput.setAttribute('aria-invalid', 'true');
  urlInput.animate([
    { transform: 'translateX(0)' }, { transform: 'translateX(-5px)' },
    { transform: 'translateX(5px)' }, { transform: 'translateX(-4px)' },
    { transform: 'translateX(4px)' }, { transform: 'translateX(0)' },
  ], { duration: 320, easing: 'ease-in-out' });
}

function cornerDotFor(style: CornerSquareType): CornerDotType {
  if (style === 'dot') return 'dot';
  if (style === 'extra-rounded') return 'dot';
  return 'square';
}

function generateQR(url: string): void {
  qrContainer.replaceChildren();

  const options: Options = {
    width: selectedSize,
    height: selectedSize,
    type: 'canvas',
    data: url,
    dotsOptions: {
      color: qrColor,
      type: dotStyle,
    },
    backgroundOptions: {
      color: qrBg,
    },
    cornersSquareOptions: {
      type: cornerStyle,
      color: qrColor,
    },
    cornersDotOptions: {
      type: cornerDotFor(cornerStyle),
      color: qrColor,
    },
    qrOptions: {
      errorCorrectionLevel: 'H', // Máximo: permite el logo sin perder legibilidad
    },
  };

  // El logo solo se añade si hay uno cargado
  if (logoDataUrl) {
    options.image = logoDataUrl;
    options.imageOptions = {
      hideBackgroundDots: true,
      imageSize: 0.35, // 35 % del tamaño del QR
      margin: 6,
      // Sin XHR interna: la CSP solo permite data: en img-src, no en connect-src
      saveAsBlob: false,
    };
  }

  try {
    qrCodeInstance = new QRCodeStyling(options);
    qrCodeInstance.append(qrContainer);
  } catch {
    qrCodeInstance = null;
    qrResult.classList.add('hidden');
    showInputError('No se pudo generar el código QR. Inténtalo de nuevo.');
    return;
  }
  qrContainer.setAttribute('role', 'img');
  qrContainer.setAttribute('aria-label', `Código QR para ${url}`);

  qrUrlDisplay.textContent = url;
  qrResult.classList.remove('hidden');
  copyBtnText.textContent = 'Copiar URL';
  copyUrlBtn.classList.remove('success');

  setTimeout(() => {
    qrResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, 120);
}

/* ---- Editar ---- */
editBtn.addEventListener('click', () => {
  urlInput.focus();
  urlInput.select();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ---- Descargas ---- */
function downloadFailed(): void {
  showInputError('No se pudo descargar el archivo. Inténtalo de nuevo.');
}

downloadPngBtn.addEventListener('click', () => {
  if (!qrCodeInstance) return;
  qrCodeInstance.download({ name: 'qr-rdev', extension: 'png' }).catch(downloadFailed);
});

downloadSvgBtn.addEventListener('click', () => {
  if (!qrCodeInstance) return;
  qrCodeInstance.download({ name: 'qr-rdev', extension: 'svg' }).catch(downloadFailed);
});

/* ---- Copiar URL ---- */
function showCopied(): void {
  copyBtnText.textContent = '¡Copiado!';
  copyUrlBtn.classList.add('success');
  setTimeout(() => {
    copyBtnText.textContent = 'Copiar URL';
    copyUrlBtn.classList.remove('success');
  }, 2000);
}

function fallbackCopy(text: string): void {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showCopied();
  } catch {
    /* sin acción: el navegador no permite copiar */
  }
  document.body.removeChild(ta);
}

copyUrlBtn.addEventListener('click', () => {
  if (!currentUrl) return;
  const text = currentUrl;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(showCopied, () => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
});

/* ---- Navegación activa al hacer scroll ---- */
const sections = queryAll<HTMLElement>('section[id]');
const navLinks = queryAll<HTMLAnchorElement>('.nav-link');
const navObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const a = document.querySelector<HTMLAnchorElement>(`.nav-link[href="#${entry.target.id}"]`);
      if (!a) return;
      navLinks.forEach(l => l.classList.remove('nav-active'));
      a.classList.add('nav-active');
    }
  });
}, { threshold: 0.4 });
sections.forEach(s => navObserver.observe(s));

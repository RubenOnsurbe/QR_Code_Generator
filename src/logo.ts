/* Validación y lectura del logo central. Todo ocurre en el navegador. */

export const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_TYPES: Record<string, true> = {
  'image/png': true,
  'image/jpeg': true,
  'image/webp': true,
  'image/svg+xml': true,
};

const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'svg'];

/** Devuelve un mensaje de error, o null si el archivo es válido. */
export function validateLogoFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  // Algunos sistemas no informan el tipo MIME de los SVG; se usa la extensión como respaldo.
  const typeOk = ALLOWED_TYPES[file.type] === true || (file.type === '' && ALLOWED_EXTENSIONS.includes(ext));
  if (!typeOk) {
    return 'Formato no admitido. Usa PNG, JPG, WebP o SVG.';
  }
  if (file.size > MAX_LOGO_BYTES) {
    return 'El logo supera los 2 MB. Usa una imagen más pequeña.';
  }
  return null;
}

/** Lee el archivo como data: URL. Rechaza si el navegador no puede leerlo. */
export function readLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Resultado de lectura no válido'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Error al leer el archivo'));
    reader.readAsDataURL(file);
  });
}

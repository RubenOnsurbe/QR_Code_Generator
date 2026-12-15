/* Normalización y validación de la URL introducida por el usuario. */

export const MAX_URL_LENGTH = 2048;

export type UrlResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

/** Añade https:// si el usuario no escribió un esquema. */
export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (trimmed && !/^https?:\/\//i.test(trimmed)) {
    return 'https://' + trimmed;
  }
  return trimmed;
}

/**
 * Valida la URL. Solo admite http y https; rechaza javascript:, data:,
 * file: y cualquier otro esquema, y limita la longitud.
 */
export function validateUrl(input: string): UrlResult {
  const raw = input.trim();
  if (!raw) {
    return { ok: false, error: 'Por favor, introduce un enlace antes de continuar.' };
  }
  if (raw.length > MAX_URL_LENGTH) {
    return { ok: false, error: `El enlace es demasiado largo (máximo ${MAX_URL_LENGTH} caracteres).` };
  }

  // Esquema explícito distinto de http(s), p. ej. javascript: o data:.
  // Se excluye host:puerto (p. ej. ejemplo.com:8080), que tiene dígitos tras los dos puntos.
  const scheme = /^([a-z][a-z0-9+.-]*):(?!\d)/i.exec(raw);
  if (scheme && !/^https?$/i.test(scheme[1] ?? '')) {
    return { ok: false, error: 'Solo se admiten enlaces http:// o https://.' };
  }

  const url = normalizeUrl(raw);
  if (url.length > MAX_URL_LENGTH) {
    return { ok: false, error: `El enlace es demasiado largo (máximo ${MAX_URL_LENGTH} caracteres).` };
  }

  try {
    const parsed = new URL(url);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return { ok: false, error: 'Solo se admiten enlaces http:// o https://.' };
    }
    return { ok: true, url };
  } catch {
    return { ok: false, error: 'El enlace no es válido. Asegúrate de usar https://...' };
  }
}

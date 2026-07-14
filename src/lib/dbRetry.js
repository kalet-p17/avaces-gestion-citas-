/**
 * Envuelve una operación de Supabase para reintentar automáticamente
 * fallos de red (p. ej. "Failed to fetch" cuando el proyecto gratuito
 * de Supabase está en pausa o hay un fallo de conexión transitorio).
 *
 * Si tras los reintentos sigue fallando la red, lanza un mensaje claro
 * en español en lugar del críptico "TypeError: Failed to fetch".
 */
const NETWORK_ERROR_PATTERNS = [
  /failed to fetch/i,
  /networkerror/i,
  /network request failed/i,
  /load failed/i,
  /timeout/i,
];

export function isNetworkError(error) {
  if (!error) return false;
  const message = error.message || error.toString();
  return NETWORK_ERROR_PATTERNS.some((re) => re.test(message));
}

const DEFAULT_RETRIES = 2;
const DEFAULT_DELAY_MS = 1200;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function withNetworkRetry(fn, options = {}) {
  const retries = options.retries ?? DEFAULT_RETRIES;
  const delayMs = options.delayMs ?? DEFAULT_DELAY_MS;
  const label = options.label || "operación";

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const network = isNetworkError(error);
      if (!network) throw error;
      if (attempt < retries) {
        await sleep(delayMs * (attempt + 1));
      }
    }
  }

  throw new Error(
    `No se pudo ${label} después de varios intentos. Verifica tu conexión a ` +
      "internet o que el proyecto de Supabase esté activo, e inténtalo de nuevo.",
  );
}

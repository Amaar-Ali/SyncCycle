/** Forward boundary errors to console in development. */
export function reportRuntimeError(error: unknown, context: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  if (import.meta.env.DEV) {
    console.error('[runtime-error]', error, context);
  }
}

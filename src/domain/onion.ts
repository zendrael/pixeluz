/** Opacity for onion step distance (1 = nearest). Farther steps fade. */
export function onionStepAlpha(base: number, step: number): number {
  const distance = Math.max(1, Math.round(step));
  return Math.max(0.05, Math.min(1, base / distance));
}

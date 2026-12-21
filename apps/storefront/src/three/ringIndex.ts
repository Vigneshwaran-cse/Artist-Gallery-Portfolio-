/** Next index in a ring of `length` items (works for negative deltas). */
export function ringIndex(current: number, delta: number, length: number): number {
  if (length <= 0) return 0;
  return (((current + delta) % length) + length) % length;
}

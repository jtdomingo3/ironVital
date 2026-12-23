/**
 * Smart Background App Lock guard for IronVital.
 * Re-locks after 60s in background unless suppressed for system sheets
 * (PDF/CSV/JSON share dialogs, biometric prompt, or PelviFlow handoff).
 */
export const BACKGROUND_LOCK_TIMEOUT_MS = 60_000;
export const SHARE_RETURN_GRACE_MS = 2_000;

let activeSuppressionCount = 0;
let suppressUntilMs = 0;

export function isLockSuppressed(nowMs: number = Date.now()): boolean {
  return activeSuppressionCount > 0 || nowMs < suppressUntilMs;
}

export function beginLockSuppression(): void {
  activeSuppressionCount += 1;
}

export function endLockSuppression(
  graceMs: number = SHARE_RETURN_GRACE_MS,
  nowMs: number = Date.now()
): void {
  activeSuppressionCount = Math.max(0, activeSuppressionCount - 1);
  suppressUntilMs = Math.max(suppressUntilMs, nowMs + graceMs);
}

export async function withLockSuppression<T>(
  fn: () => Promise<T>,
  graceMs: number = SHARE_RETURN_GRACE_MS
): Promise<T> {
  beginLockSuppression();
  try {
    return await fn();
  } finally {
    endLockSuppression(graceMs);
  }
}

export function shouldRelockAfterBackground(
  backgroundedAtMs: number | null,
  nowMs: number,
  appLockEnabled: boolean,
  suppressed: boolean,
  timeoutMs: number = BACKGROUND_LOCK_TIMEOUT_MS
): boolean {
  if (!appLockEnabled || suppressed || backgroundedAtMs === null) {
    return false;
  }
  return nowMs - backgroundedAtMs > timeoutMs;
}

export function resetLockSuppressionForTest(): void {
  activeSuppressionCount = 0;
  suppressUntilMs = 0;
}

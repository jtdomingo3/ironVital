import { TempoSpec } from '../types';

export const PRE_ROLL_DURATION_SEC = 3;
export const WARMUP_SEGMENT_DURATION_SEC = 45; // 4 drills × 45s = 180s (3 min)
export const REST_WARNING_SEC = 10;

export type ActiveTimerMode = 'pre_roll' | 'warmup' | 'rest';

export interface CountdownTimerState {
  mode: ActiveTimerMode;
  remainingMs: number;
  segmentDurationMs: number;
  segmentEndAtMs: number | null; // Wall-clock anchor for zero drift
  lastTickAtMs: number;
  elapsedWorkoutMs: number;
  isPaused: boolean;
  firedWarning10: boolean;
  lastCountdownTickSec: number | null;
}

export type TimerEvent =
  | { type: 'REST_WARNING_10S' }
  | { type: 'COUNTDOWN_TICK'; sec: number }
  | { type: 'SEGMENT_COMPLETE'; mode: ActiveTimerMode };

export function createCountdownTimer(
  mode: ActiveTimerMode,
  durationSec: number,
  options: {
    nowMs?: number;
    elapsedWorkoutMs?: number;
    startPaused?: boolean;
  } = {}
): CountdownTimerState {
  const nowMs = options.nowMs ?? Date.now();
  const durationMs = Math.max(1000, Math.round(durationSec * 1000));
  const startPaused = Boolean(options.startPaused);
  return {
    mode,
    remainingMs: durationMs,
    segmentDurationMs: durationMs,
    segmentEndAtMs: startPaused ? null : nowMs + durationMs,
    lastTickAtMs: nowMs,
    elapsedWorkoutMs: Math.max(0, options.elapsedWorkoutMs ?? 0),
    isPaused: startPaused,
    firedWarning10: durationSec <= REST_WARNING_SEC,
    lastCountdownTickSec: null,
  };
}

export function resumeCountdownFromSnapshot(
  mode: ActiveTimerMode,
  remainingMs: number,
  segmentDurationMs: number,
  elapsedWorkoutMs: number,
  nowMs: number = Date.now()
): CountdownTimerState {
  const safeRem = Math.max(1000, Math.round(remainingMs));
  const safeDur = Math.max(safeRem, Math.round(segmentDurationMs));
  return {
    mode,
    remainingMs: safeRem,
    segmentDurationMs: safeDur,
    segmentEndAtMs: null, // Always resume paused so incoming calls never fast-forward!
    lastTickAtMs: nowMs,
    elapsedWorkoutMs: Math.max(0, Math.round(elapsedWorkoutMs)),
    isPaused: true,
    firedWarning10: safeRem <= REST_WARNING_SEC * 1000,
    lastCountdownTickSec: null,
  };
}

/**
 * Advances wall-clock countdown strictly from `segmentEndAtMs - nowMs` (drift-free).
 */
export function advanceCountdownTimer(
  state: CountdownTimerState,
  nowMs: number = Date.now()
): { state: CountdownTimerState; events: TimerEvent[] } {
  if (state.isPaused) {
    return { state, events: [] };
  }

  const clampedNow = Math.max(state.lastTickAtMs, nowMs);
  const deltaMs = Math.max(0, clampedNow - state.lastTickAtMs);
  const endAt = state.segmentEndAtMs ?? state.lastTickAtMs + state.remainingMs;
  const remainingMs = Math.max(0, endAt - clampedNow);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const events: TimerEvent[] = [];

  let firedWarning10 = state.firedWarning10;
  let lastCountdownTickSec = state.lastCountdownTickSec;

  if (
    state.mode === 'rest' &&
    !firedWarning10 &&
    remainingSec <= REST_WARNING_SEC &&
    remainingSec > 3
  ) {
    firedWarning10 = true;
    events.push({ type: 'REST_WARNING_10S' });
  }

  if (
    remainingSec >= 1 &&
    remainingSec <= 3 &&
    remainingSec !== lastCountdownTickSec
  ) {
    lastCountdownTickSec = remainingSec;
    events.push({ type: 'COUNTDOWN_TICK', sec: remainingSec });
  }

  if (remainingMs <= 0) {
    events.push({ type: 'SEGMENT_COMPLETE', mode: state.mode });
    return {
      state: {
        ...state,
        remainingMs: 0,
        segmentEndAtMs: null,
        lastTickAtMs: clampedNow,
        elapsedWorkoutMs:
          state.mode === 'pre_roll' ? state.elapsedWorkoutMs : state.elapsedWorkoutMs + deltaMs,
        isPaused: true,
        firedWarning10,
        lastCountdownTickSec,
      },
      events,
    };
  }

  return {
    state: {
      ...state,
      remainingMs,
      lastTickAtMs: clampedNow,
      elapsedWorkoutMs:
        state.mode === 'pre_roll' ? state.elapsedWorkoutMs : state.elapsedWorkoutMs + deltaMs,
      firedWarning10,
      lastCountdownTickSec,
    },
    events,
  };
}

/**
 * Pauses timer cleanly (used on user pause AND AppState background/inactive auto-pause).
 */
export function pauseCountdownTimer(
  state: CountdownTimerState,
  nowMs: number = Date.now()
): CountdownTimerState {
  if (state.isPaused) return state;
  const clampedNow = Math.max(state.lastTickAtMs, nowMs);
  const endAt = state.segmentEndAtMs ?? state.lastTickAtMs + state.remainingMs;
  const exactRem = Math.max(0, endAt - clampedNow);
  const deltaMs = Math.max(0, clampedNow - state.lastTickAtMs);
  return {
    ...state,
    remainingMs: exactRem,
    segmentEndAtMs: null,
    lastTickAtMs: clampedNow,
    elapsedWorkoutMs:
      state.mode === 'pre_roll' ? state.elapsedWorkoutMs : state.elapsedWorkoutMs + deltaMs,
    isPaused: true,
  };
}

export function resumeCountdownTimer(
  state: CountdownTimerState,
  nowMs: number = Date.now()
): CountdownTimerState {
  if (!state.isPaused) return state;
  const rem = Math.max(200, state.remainingMs);
  return {
    ...state,
    remainingMs: rem,
    segmentEndAtMs: nowMs + rem,
    lastTickAtMs: nowMs,
    isPaused: false,
  };
}

/**
 * Adjusts active rest countdown by -15s or +15s while keeping wall-clock accuracy.
 */
export function adjustRestSeconds(
  state: CountdownTimerState,
  deltaSec: number,
  nowMs: number = Date.now()
): CountdownTimerState {
  if (state.mode !== 'rest') return state;
  const currentRem =
    !state.isPaused && state.segmentEndAtMs !== null
      ? Math.max(0, state.segmentEndAtMs - nowMs)
      : state.remainingMs;
  const nextRem = Math.max(1000, currentRem + deltaSec * 1000);
  const nextDur = Math.max(nextRem, state.segmentDurationMs + (deltaSec > 0 ? deltaSec * 1000 : 0));
  return {
    ...state,
    remainingMs: nextRem,
    segmentDurationMs: nextDur,
    segmentEndAtMs: state.isPaused ? null : nowMs + nextRem,
    lastTickAtMs: nowMs,
    firedWarning10: nextRem <= REST_WARNING_SEC * 1000,
    lastCountdownTickSec: null,
  };
}

export interface TempoBreathPhase {
  phase: 'inhale' | 'pause' | 'exhale';
  label: string;
  progress: number; // 0..1 within current phase
  normalizedPoseT: number; // 0 = top/start, 1 = bottom/stretched
}

/**
 * Computes synchronized tempo & breathing cue for `<ExerciseAnimator/>`.
 * Lowering (eccentric) = INHALE, Bottom = HOLD SOFTLY, Lifting (concentric) = EXHALE.
 */
export function getTempoBreathPhase(
  elapsedSec: number,
  tempo: TempoSpec
): TempoBreathPhase {
  const ecc = Math.max(1, tempo.eccentricSec);
  const pause = Math.max(0, tempo.pauseSec);
  const con = Math.max(1, tempo.concentricSec);
  const cycle = ecc + pause + con;
  const pos = ((elapsedSec % cycle) + cycle) % cycle;

  if (pos < ecc) {
    const p = pos / ecc;
    return {
      phase: 'inhale',
      label: `INHALE (Lower • ${Math.ceil(ecc - pos)}s)`,
      progress: p,
      normalizedPoseT: p,
    };
  }
  if (pos < ecc + pause) {
    const p = (pos - ecc) / Math.max(0.01, pause);
    return {
      phase: 'pause',
      label: 'CONTROL (No Breath-Hold)',
      progress: p,
      normalizedPoseT: 1,
    };
  }
  const p = (pos - ecc - pause) / con;
  return {
    phase: 'exhale',
    label: `EXHALE (Lift • ${Math.ceil(cycle - pos)}s)`,
    progress: p,
    normalizedPoseT: 1 - p,
  };
}

export function formatMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

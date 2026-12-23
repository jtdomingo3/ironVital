import assert from 'node:assert/strict';
import {
  adjustRestSeconds,
  advanceCountdownTimer,
  createCountdownTimer,
  formatMMSS,
  getTempoBreathPhase,
  pauseCountdownTimer,
  resumeCountdownFromSnapshot,
  resumeCountdownTimer,
} from '../timerEngine';

// 1. Wall-clock drift-free countdown (75s rest)
let t = createCountdownTimer('rest', 75, { nowMs: 1_000_000 });
assert.equal(t.remainingMs, 75_000);
assert.equal(t.segmentEndAtMs, 1_075_000);

// Jump forward 65.2s -> should trigger 10s warning!
let step = advanceCountdownTimer(t, 1_065_200);
assert.equal(step.state.remainingMs, 9_800);
assert.ok(step.events.some((e) => e.type === 'REST_WARNING_10S'));

// Jump forward to 2.5s left -> should emit COUNTDOWN_TICK 3
step = advanceCountdownTimer(step.state, 1_072_500);
assert.ok(step.events.some((e) => e.type === 'COUNTDOWN_TICK' && e.sec === 3));

// Complete segment
step = advanceCountdownTimer(step.state, 1_075_050);
assert.equal(step.state.remainingMs, 0);
assert.ok(step.events.some((e) => e.type === 'SEGMENT_COMPLETE' && e.mode === 'rest'));

// 2. Background auto-pause freezes remaining time with zero drift
const running = createCountdownTimer('rest', 60, { nowMs: 2_000_000 });
const paused = pauseCountdownTimer(running, 2_015_300); // 15.3s elapsed -> 44.7s left
assert.equal(paused.isPaused, true);
assert.equal(paused.remainingMs, 44_700);
assert.equal(paused.segmentEndAtMs, null);

// App stays backgrounded for 10 minutes -> advance must NOT fast-forward!
const stillPaused = advanceCountdownTimer(paused, 2_615_300).state;
assert.equal(stillPaused.remainingMs, 44_700);

// Resume sets fresh wall-clock anchor
const resumed = resumeCountdownTimer(stillPaused, 2_615_300);
assert.equal(resumed.segmentEndAtMs, 2_615_300 + 44_700);

// 3. Crash-recovery snapshot always resumes PAUSED so incoming calls never skip sets
const restored = resumeCountdownFromSnapshot('rest', 42_000, 75_000, 900_000, 3_000_000);
assert.equal(restored.isPaused, true);
assert.equal(restored.remainingMs, 42_000);
assert.equal(restored.elapsedWorkoutMs, 900_000);

// 4. Rest adjustments (-15s / +15s)
const minus15 = adjustRestSeconds(createCountdownTimer('rest', 60, { nowMs: 1000 }), -15, 1000);
assert.equal(minus15.remainingMs, 45_000);
const plus15 = adjustRestSeconds(minus15, 15, 1000);
assert.equal(plus15.remainingMs, 60_000);

// 5. Tempo breath phase (3-1-1: 0-3s inhale lower, 3-4s pause, 4-5s exhale lift)
const tempo = { eccentricSec: 3, pauseSec: 1, concentricSec: 1, label: '3-1-1' };
assert.equal(getTempoBreathPhase(1.0, tempo).phase, 'inhale');
assert.equal(getTempoBreathPhase(3.4, tempo).phase, 'pause');
assert.equal(getTempoBreathPhase(4.5, tempo).phase, 'exhale');

assert.equal(formatMMSS(125), '02:05');

console.log('✓ timerEngine.test.ts passed');

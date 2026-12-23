import assert from 'node:assert/strict';
import { WORKOUT_TEMPLATES } from '../../data/workouts';
import {
  buildConsistencyHeatmap,
  checkRecoveryDayNotice,
  computeProgressionSuggestion,
  computeSetVolume,
  countPrsBeaten,
  estimate1RM,
  getProgramPhaseInfo,
  getWeeklyPattern,
  isDeloadWeek,
} from '../doubleProgression';
import { resolveWorkoutExercises } from '../equipmentResolver';
import { SetLog, WorkoutSession } from '../../types';

// 1. Alternating A/B weekly pattern
assert.deepEqual(getWeeklyPattern(1), ['A', 'B', 'A']);
assert.deepEqual(getWeeklyPattern(2), ['B', 'A', 'B']);
assert.deepEqual(getWeeklyPattern(3), ['A', 'B', 'A']);

// 2. Deload weeks every 6th week
assert.equal(isDeloadWeek(1), false);
assert.equal(isDeloadWeek(5), false);
assert.equal(isDeloadWeek(6), true);
assert.equal(isDeloadWeek(12), true);
assert.equal(isDeloadWeek(18), true);
assert.equal(isDeloadWeek(24), true);

// 3. 3-Phase set volume curve
const p1 = getProgramPhaseInfo({ programStartDate: '2026-01-01', manualWeekOverride: 2, lastWorkoutType: null }, '2026-01-10');
const p2 = getProgramPhaseInfo({ programStartDate: '2026-01-01', manualWeekOverride: 8, lastWorkoutType: 'A' }, '2026-02-20');
const pDeload = getProgramPhaseInfo({ programStartDate: '2026-01-01', manualWeekOverride: 6, lastWorkoutType: 'B' }, '2026-02-10');
assert.equal(p1.phase, 1);
assert.equal(p1.recommendedWorkoutType, 'A');
assert.equal(p2.phase, 2);
assert.equal(p2.recommendedWorkoutType, 'B');
assert.equal(pDeload.isDeloadWeek, true);

const dbOnly = { hasBench: false, hasPullUpStand: false };
const wA_p1 = resolveWorkoutExercises(WORKOUT_TEMPLATES.A, dbOnly, p1);
const wA_p2 = resolveWorkoutExercises(WORKOUT_TEMPLATES.A, dbOnly, p2);
const wA_deload = resolveWorkoutExercises(WORKOUT_TEMPLATES.A, dbOnly, pDeload);
assert.equal(wA_p1[0].sets, 3, 'Month 1 caps at 3 sets');
assert.equal(wA_p2[0].sets, 4, 'Months 2-3 use full 4 sets on compounds');
assert.equal(wA_deload[0].sets, 2, 'Deload week drops 4 sets to ~60% (2 sets)');

// 4. Double progression — bump weight when all sets hit top of rep range cleanly (RIR >= 1)
const baseSet = (over: Partial<SetLog>): SetLog => ({
  id: 1,
  sessionId: 10,
  date: '2026-03-01',
  workoutType: 'A',
  movementSlot: 'horizontal_push_a',
  exerciseId: 'db_floor_press',
  setNumber: 1,
  side: 'both',
  weight: 15,
  unit: 'kg',
  reps: 12,
  durationSec: null,
  rir: 2,
  tempoLabel: '3-1-1',
  completedAt: '2026-03-01T10:00:00Z',
  ...over,
});

const eq = { ownedWeights: [10, 12.5, 15, 17.5, 20], incrementStep: 2.5, unit: 'kg' as const };
const bump = computeProgressionSuggestion(
  'horizontal_push_a',
  'bench_flat_db_press', // Upgraded to bench! Must still match Floor Press history via movementSlot
  8,
  12,
  [baseSet({ setNumber: 1 }), baseSet({ id: 2, setNumber: 2 }), baseSet({ id: 3, setNumber: 3 })],
  eq,
  false
);
assert.equal(bump.action, 'increase_weight');
assert.equal(bump.suggestedWeight, 17.5);
assert.equal(bump.lastBestWeight, 15);

// 5. Slow eccentric suggestion when hitting top reps with large gap to next fixed DB
const gapEq = { ownedWeights: [10, 15, 25], incrementStep: 2.5, unit: 'kg' as const };
const slow = computeProgressionSuggestion(
  'horizontal_push_a',
  'db_floor_press',
  8,
  12,
  [baseSet({ weight: 15, reps: 12, rir: 2 })],
  gapEq,
  false
);
assert.equal(slow.action, 'slow_eccentric');
assert.equal(slow.suggestedWeight, 15);

// 6. Build reps when below repMax or RIR = 0 (too close to failure)
const hold = computeProgressionSuggestion(
  'horizontal_push_a',
  'db_floor_press',
  8,
  12,
  [baseSet({ weight: 15, reps: 10, rir: 2 })],
  eq,
  false
);
assert.equal(hold.action, 'build_reps');

const zeroRir = computeProgressionSuggestion(
  'horizontal_push_a',
  'db_floor_press',
  8,
  12,
  [baseSet({ weight: 15, reps: 12, rir: 0 })],
  eq,
  false
);
assert.equal(zeroRir.action, 'build_reps');

// 7. Epley 1RM, volume & PR detection
assert.equal(estimate1RM(20, 1), 20);
assert.equal(estimate1RM(20, 10), 26.7);
assert.equal(computeSetVolume(15, 10, true, 'both'), 300); // 15 * 2 hands * 10 reps
assert.equal(computeSetVolume(15, 10, true, 'left'), 150);
assert.equal(
  countPrsBeaten(
    [
      {
        slot: 'horizontal_push_a',
        exerciseId: 'bench_flat_db_press',
        setNumber: 1,
        side: 'both',
        weight: 20,
        reps: 10,
        durationSec: null,
        rir: 2,
        tempoLabel: '3-1-1',
        completedAt: '2026-03-08T10:00:00Z',
      },
    ],
    [baseSet({ weight: 15, reps: 12 })]
  ),
  1
);

// 8. Recovery day notice & heatmap length
const mockSession: WorkoutSession = {
  id: 1,
  date: '2026-03-07',
  workoutType: 'A',
  title: 'Workout A',
  week: 1,
  phase: 1,
  isDeload: false,
  startedAt: '',
  completedAt: '',
  durationSec: 2100,
  totalVolume: 3200,
  unit: 'kg',
  totalSetsCompleted: 18,
  prsBeaten: 0,
  equipmentSnapshot: '{}',
  notes: '',
};
assert.equal(checkRecoveryDayNotice([mockSession], '2026-03-08').liftedYesterday, true);
assert.equal(buildConsistencyHeatmap([mockSession], '2026-03-08', 84).length, 84);

console.log('✓ doubleProgression.test.ts passed');

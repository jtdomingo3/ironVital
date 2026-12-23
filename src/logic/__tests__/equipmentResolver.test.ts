import assert from 'node:assert/strict';
import { WORKOUT_TEMPLATES } from '../../data/workouts';
import { getProgramPhaseInfo } from '../doubleProgression';
import {
  getEquipmentBadgeLabel,
  resolveExerciseIdForSlot,
  resolveWorkoutExercises,
  snapToOwnedWeight,
} from '../equipmentResolver';

// 1. Dumbbells Only (Default)
const dbOnly = { hasBench: false, hasPullUpStand: false };
assert.equal(resolveExerciseIdForSlot('horizontal_push_a', dbOnly), 'db_floor_press');
assert.equal(resolveExerciseIdForSlot('horizontal_push_b', dbOnly), 'db_close_grip_floor_press');
assert.equal(resolveExerciseIdForSlot('horizontal_pull', dbOnly), 'db_one_arm_row');
assert.equal(resolveExerciseIdForSlot('vertical_pull', dbOnly), 'db_bent_over_dual_row');
assert.equal(resolveExerciseIdForSlot('knee_dominant_a', dbOnly), 'db_goblet_squat');
assert.equal(resolveExerciseIdForSlot('knee_dominant_b', dbOnly), 'db_reverse_lunge');
assert.equal(resolveExerciseIdForSlot('hip_hinge_a', dbOnly), 'db_rdl');
assert.equal(resolveExerciseIdForSlot('hip_hinge_b', dbOnly), 'db_floor_glute_bridge');
assert.equal(resolveExerciseIdForSlot('vertical_push', dbOnly), 'db_overhead_press');
assert.equal(resolveExerciseIdForSlot('power_metabolic', dbOnly), 'db_push_press');
assert.equal(resolveExerciseIdForSlot('core_antirotation', dbOnly), 'db_dead_bug');
assert.equal(getEquipmentBadgeLabel(dbOnly), 'Dumbbells Only');

// 2. Dumbbells + Bench
const dbBench = { hasBench: true, hasPullUpStand: false };
assert.equal(resolveExerciseIdForSlot('horizontal_push_a', dbBench), 'bench_flat_db_press');
assert.equal(resolveExerciseIdForSlot('horizontal_push_b', dbBench), 'bench_incline_db_press');
assert.equal(resolveExerciseIdForSlot('horizontal_pull', dbBench), 'bench_chest_supported_row');
assert.equal(resolveExerciseIdForSlot('vertical_pull', dbBench), 'bench_db_pullover');
assert.equal(resolveExerciseIdForSlot('knee_dominant_b', dbBench), 'bench_bulgarian_split_squat');
assert.equal(resolveExerciseIdForSlot('hip_hinge_b', dbBench), 'bench_db_hip_thrust');
assert.equal(resolveExerciseIdForSlot('vertical_push', dbBench), 'bench_seated_db_ohp');
assert.equal(resolveExerciseIdForSlot('core_antirotation', dbBench), 'db_dead_bug');
assert.equal(getEquipmentBadgeLabel(dbBench), 'DB + Bench');

// 3. Dumbbells + Pull-Up Stand
const dbPullUp = { hasBench: false, hasPullUpStand: true };
assert.equal(resolveExerciseIdForSlot('horizontal_push_a', dbPullUp), 'db_floor_press');
assert.equal(resolveExerciseIdForSlot('vertical_pull', dbPullUp), 'pullup_chinup');
assert.equal(resolveExerciseIdForSlot('core_antirotation', dbPullUp), 'pullup_hanging_knee_raise');
assert.equal(resolveExerciseIdForSlot('knee_dominant_b', dbPullUp), 'db_reverse_lunge');
assert.equal(getEquipmentBadgeLabel(dbPullUp), 'DB + Pull-Up');

// 4. Dumbbells + Bench + Pull-Up Stand
const allGear = { hasBench: true, hasPullUpStand: true };
assert.equal(resolveExerciseIdForSlot('horizontal_push_a', allGear), 'bench_flat_db_press');
assert.equal(resolveExerciseIdForSlot('vertical_pull', allGear), 'pullup_chinup');
assert.equal(resolveExerciseIdForSlot('core_antirotation', allGear), 'pullup_hanging_knee_raise');
assert.equal(resolveExerciseIdForSlot('knee_dominant_b', allGear), 'bench_bulgarian_split_squat');
assert.equal(getEquipmentBadgeLabel(allGear), 'DB + Bench + Pull-Up');

// 5. Pull-Ups rep range adjustment (6–10) in Workout B
const p2 = getProgramPhaseInfo(
  { programStartDate: '2026-01-01', manualWeekOverride: 8, lastWorkoutType: 'A' },
  '2026-02-25'
);
const workoutB = resolveWorkoutExercises(WORKOUT_TEMPLATES.B, allGear, p2);
const vertPull = workoutB.find((e) => e.slot === 'vertical_pull');
assert.ok(vertPull);
assert.equal(vertPull.exercise.id, 'pullup_chinup');
assert.equal(vertPull.repMin, 6);
assert.equal(vertPull.repMax, 10);

// 6. Weight snapping & between fixed jumps detection
const exact = snapToOwnedWeight(12.5, [8, 10, 12.5, 15, 20], 2.5);
assert.equal(exact.weight, 12.5);
assert.equal(exact.exactMatch, true);

const bigJump = snapToOwnedWeight(17.5, [10, 15, 25], 2.5);
assert.equal(bigJump.weight, 25);
assert.equal(bigJump.betweenFixedJumps, true);

const capped = snapToOwnedWeight(27.5, [10, 15, 20, 25], 2.5);
assert.equal(capped.weight, 25);
assert.equal(capped.betweenFixedJumps, true);

console.log('✓ equipmentResolver.test.ts passed');

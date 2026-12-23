import { EXERCISES } from '../data/exercises';
import {
  EquipmentSettings,
  Exercise,
  MovementSlot,
  ProgramPhaseInfo,
  ResolvedWorkoutExercise,
  UserSettings,
  WorkoutTemplate,
} from '../types';

/**
 * Resolves a movement slot into the best available Exercise based on active
 * equipment toggles (hasBench, hasPullUpStand). Dumbbells are always enabled.
 * Historical logs link by BOTH movementSlot and exerciseId so strength charts
 * stay continuous when users upgrade equipment.
 */
export function resolveExerciseIdForSlot(
  slot: MovementSlot,
  equipment: Pick<EquipmentSettings, 'hasBench' | 'hasPullUpStand'>
): string {
  const { hasBench, hasPullUpStand } = equipment;

  switch (slot) {
    case 'horizontal_push_a':
      return hasBench ? 'bench_flat_db_press' : 'db_floor_press';

    case 'horizontal_push_b':
      return hasBench ? 'bench_incline_db_press' : 'db_close_grip_floor_press';

    case 'horizontal_pull':
      return hasBench ? 'bench_chest_supported_row' : 'db_one_arm_row';

    case 'vertical_pull':
      if (hasPullUpStand) return 'pullup_chinup';
      return hasBench ? 'bench_db_pullover' : 'db_bent_over_dual_row';

    case 'knee_dominant_a':
      return 'db_goblet_squat';

    case 'knee_dominant_b':
      return hasBench ? 'bench_bulgarian_split_squat' : 'db_reverse_lunge';

    case 'hip_hinge_a':
      return 'db_rdl';

    case 'hip_hinge_b':
      return hasBench ? 'bench_db_hip_thrust' : 'db_floor_glute_bridge';

    case 'vertical_push':
      return hasBench ? 'bench_seated_db_ohp' : 'db_overhead_press';

    case 'power_metabolic':
      return 'db_push_press';

    case 'core_antirotation':
      return hasPullUpStand ? 'pullup_hanging_knee_raise' : 'db_dead_bug';

    case 'loaded_carry':
      return 'db_suitcase_carry';
  }
}

export function resolveExerciseForSlot(
  slot: MovementSlot,
  equipment: Pick<EquipmentSettings, 'hasBench' | 'hasPullUpStand'>
): Exercise {
  return EXERCISES[resolveExerciseIdForSlot(slot, equipment)];
}

/**
 * Resolves a complete WorkoutTemplate with phase-adjusted sets, deload volume,
 * Pull-Up rep range adjustment, and user rest preferences.
 */
export function resolveWorkoutExercises(
  template: WorkoutTemplate,
  equipment: Pick<EquipmentSettings, 'hasBench' | 'hasPullUpStand'>,
  phaseInfo: ProgramPhaseInfo,
  settings?: Pick<UserSettings, 'defaultCompoundRestSec' | 'defaultAccessoryRestSec' | 'peakDropsetEnabled'>
): ResolvedWorkoutExercise[] {
  return template.slots.map((pres) => {
    const exercise = pres.overrideExerciseId
      ? EXERCISES[pres.overrideExerciseId]
      : resolveExerciseForSlot(pres.slot, equipment);

    // Month 1 (Foundation): cap at 3 sets/exercise for crisp tempo mastery
    let sets = phaseInfo.phase === 1 ? Math.min(3, pres.baseSets) : pres.baseSets;

    // Automatic Deload Week (every 6th week): 60% volume (min 2 sets)
    if (phaseInfo.isDeloadWeek) {
      sets = Math.max(2, Math.round(sets * 0.6));
    }

    // Pull-Ups/Chin-Ups use 6–10 rep range per spec
    const isPullUp = exercise.id === 'pullup_chinup';
    const repMin = isPullUp ? 6 : pres.repMin;
    const repMax = isPullUp ? 10 : pres.repMax;

    // Respect user's rest preference while keeping compound vs accessory separation
    const restSec = settings
      ? pres.isCompound
        ? Math.min(pres.restSec, settings.defaultCompoundRestSec || pres.restSec)
        : Math.min(pres.restSec, settings.defaultAccessoryRestSec || pres.restSec)
      : pres.restSec;

    let phaseNote = pres.optionalNote;
    if (phaseInfo.isDeloadWeek) {
      phaseNote = 'Deload Week (60% volume) — crisp form, stop at 3 RIR.';
    } else if (phaseInfo.phase === 3 && !pres.isCompound && settings?.peakDropsetEnabled) {
      phaseNote = 'Peak Block optional: perform 1 mechanical drop-set on final set with steady exhale.';
    }

    return {
      slot: pres.slot,
      label: pres.label,
      exercise,
      isCompound: pres.isCompound,
      sets,
      repMin,
      repMax,
      restSec,
      tempo: phaseInfo.tempo,
      isTimed: Boolean(pres.isTimed || exercise.isTimedHold),
      durationSec: pres.durationSec ?? exercise.defaultDurationSec,
      phaseNote,
      isDeload: phaseInfo.isDeloadWeek,
    };
  });
}

export function getEquipmentBadgeLabel(
  equipment: Pick<EquipmentSettings, 'hasBench' | 'hasPullUpStand'>
): string {
  if (equipment.hasBench && equipment.hasPullUpStand) return 'DB + Bench + Pull-Up';
  if (equipment.hasBench) return 'DB + Bench';
  if (equipment.hasPullUpStand) return 'DB + Pull-Up';
  return 'Dumbbells Only';
}

export function snapToOwnedWeight(
  targetWeight: number,
  ownedWeights: number[],
  fallbackStep: number = 2.5
): { weight: number; exactMatch: boolean; betweenFixedJumps: boolean } {
  if (targetWeight <= 0) {
    return { weight: 0, exactMatch: true, betweenFixedJumps: false };
  }
  const sorted = Array.from(new Set(ownedWeights.filter((w) => w > 0))).sort((a, b) => a - b);
  if (sorted.length === 0) {
    const rounded = Math.round(targetWeight / fallbackStep) * fallbackStep;
    return { weight: rounded, exactMatch: true, betweenFixedJumps: false };
  }

  // Exact match
  const exact = sorted.find((w) => Math.abs(w - targetWeight) < 0.01);
  if (exact !== undefined) {
    return { weight: exact, exactMatch: true, betweenFixedJumps: false };
  }

  // Next weight above target
  const nextHigher = sorted.find((w) => w > targetWeight);
  if (nextHigher !== undefined) {
    return {
      weight: nextHigher,
      exactMatch: false,
      betweenFixedJumps: nextHigher - targetWeight > fallbackStep * 1.1,
    };
  }

  // User already tops out their owned dumbbell rack -> stay at max owned weight
  return {
    weight: sorted[sorted.length - 1],
    exactMatch: false,
    betweenFixedJumps: true,
  };
}

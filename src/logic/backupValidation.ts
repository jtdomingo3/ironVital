import { DEFAULT_EQUIPMENT_SETTINGS, DEFAULT_USER_SETTINGS, SCHEMA_VERSION } from '../db/schema';
import {
  BackupPayload,
  EquipmentSettings,
  MovementSlot,
  NutritionLog,
  SetLog,
  UserSettings,
  WorkoutSession,
} from '../types';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_UNITS = new Set(['kg', 'lbs']);
const VALID_WORKOUT_TYPES = new Set(['A', 'B']);
const VALID_SIDES = new Set(['both', 'left', 'right']);
const VALID_SLOTS = new Set<MovementSlot>([
  'horizontal_push_a',
  'horizontal_push_b',
  'horizontal_pull',
  'vertical_pull',
  'knee_dominant_a',
  'knee_dominant_b',
  'hip_hinge_a',
  'hip_hinge_b',
  'vertical_push',
  'power_metabolic',
  'core_antirotation',
  'loaded_carry',
]);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function asFiniteNumber(v: unknown, min: number, max: number, label: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) {
    throw new Error(`Invalid ${label}: expected number in [${min}, ${max}].`);
  }
  return v;
}

function asBoolean(v: unknown, fallback: boolean, label: string): boolean {
  if (v === undefined) return fallback;
  if (typeof v !== 'boolean') {
    throw new Error(`Invalid ${label}: expected boolean.`);
  }
  return v;
}

function asDateString(v: unknown, label: string): string {
  if (typeof v !== 'string' || !DATE_RE.test(v)) {
    throw new Error(`Invalid ${label}: expected YYYY-MM-DD date.`);
  }
  return v;
}

function asSafeString(v: unknown, maxLen: number, label: string): string {
  if (typeof v !== 'string') {
    throw new Error(`Invalid ${label}: expected string.`);
  }
  return v.slice(0, maxLen);
}

function validateEquipment(raw: unknown): EquipmentSettings {
  if (!isRecord(raw)) {
    throw new Error('Backup is missing a valid "equipment" object.');
  }
  const unit = raw.unit ?? DEFAULT_EQUIPMENT_SETTINGS.unit;
  if (typeof unit !== 'string' || !VALID_UNITS.has(unit)) {
    throw new Error('Invalid equipment.unit: expected "kg" or "lbs".');
  }
  const weightsRaw = raw.ownedWeights ?? DEFAULT_EQUIPMENT_SETTINGS.ownedWeights;
  if (!Array.isArray(weightsRaw) || weightsRaw.length === 0 || weightsRaw.length > 60) {
    throw new Error('Invalid equipment.ownedWeights: expected non-empty array of weights.');
  }
  const ownedWeights = Array.from(
    new Set(
      weightsRaw.map((w, idx) =>
        Math.round(asFiniteNumber(w, 0.5, 250, `equipment.ownedWeights[${idx}]`) * 100) / 100
      )
    )
  ).sort((a, b) => a - b);

  const incrementStep = asFiniteNumber(
    raw.incrementStep ?? DEFAULT_EQUIPMENT_SETTINGS.incrementStep,
    0.5,
    25,
    'equipment.incrementStep'
  );

  return {
    hasDumbbells: true, // Always required by IronVital
    hasBench: asBoolean(raw.hasBench, false, 'equipment.hasBench'),
    hasPullUpStand: asBoolean(raw.hasPullUpStand, false, 'equipment.hasPullUpStand'),
    unit: unit as 'kg' | 'lbs',
    ownedWeights,
    incrementStep,
  };
}

function validateSettings(raw: unknown): UserSettings {
  if (!isRecord(raw)) {
    throw new Error('Backup is missing a valid "settings" object.');
  }
  const lastWt = raw.lastWorkoutType;
  if (lastWt !== null && lastWt !== undefined && !VALID_WORKOUT_TYPES.has(String(lastWt))) {
    throw new Error('Invalid settings.lastWorkoutType.');
  }
  const manualWeek = raw.manualWeekOverride;
  if (manualWeek !== null && manualWeek !== undefined) {
    asFiniteNumber(manualWeek, 1, 52, 'settings.manualWeekOverride');
  }
  const pinCode = raw.pinCode === undefined ? '' : asSafeString(raw.pinCode, 8, 'settings.pinCode');
  if (pinCode !== '' && !/^\d{4,8}$/.test(pinCode)) {
    throw new Error('Invalid settings.pinCode: expected 4-8 digits or empty.');
  }
  const startDate =
    raw.programStartDate === undefined
      ? DEFAULT_USER_SETTINGS.programStartDate
      : asDateString(raw.programStartDate, 'settings.programStartDate');

  return {
    darkMode: asBoolean(raw.darkMode, true, 'settings.darkMode'),
    defaultCompoundRestSec: Math.round(
      asFiniteNumber(raw.defaultCompoundRestSec ?? 75, 30, 180, 'settings.defaultCompoundRestSec')
    ),
    defaultAccessoryRestSec: Math.round(
      asFiniteNumber(raw.defaultAccessoryRestSec ?? 60, 20, 150, 'settings.defaultAccessoryRestSec')
    ),
    chimesEnabled: asBoolean(raw.chimesEnabled, true, 'settings.chimesEnabled'),
    voiceCuesEnabled: asBoolean(raw.voiceCuesEnabled, true, 'settings.voiceCuesEnabled'),
    hapticsEnabled: asBoolean(raw.hapticsEnabled, true, 'settings.hapticsEnabled'),
    reminderEnabled: asBoolean(raw.reminderEnabled, false, 'settings.reminderEnabled'),
    reminderHour: Math.round(asFiniteNumber(raw.reminderHour ?? 17, 0, 23, 'settings.reminderHour')),
    reminderMinute: Math.round(
      asFiniteNumber(raw.reminderMinute ?? 30, 0, 59, 'settings.reminderMinute')
    ),
    appLockEnabled: asBoolean(raw.appLockEnabled, false, 'settings.appLockEnabled'),
    pinCode,
    discreetTitleEnabled: asBoolean(
      raw.discreetTitleEnabled,
      false,
      'settings.discreetTitleEnabled'
    ),
    programStartDate: startDate,
    manualWeekOverride: manualWeek === undefined ? null : (manualWeek as number | null),
    lastWorkoutType: (lastWt as 'A' | 'B' | null) ?? null,
    includeWarmupByDefault: asBoolean(
      raw.includeWarmupByDefault,
      true,
      'settings.includeWarmupByDefault'
    ),
    peakDropsetEnabled: asBoolean(raw.peakDropsetEnabled, false, 'settings.peakDropsetEnabled'),
  };
}

function validateWorkoutSessions(raw: unknown): WorkoutSession[] {
  if (!Array.isArray(raw)) {
    throw new Error('Backup "workoutSessions" must be an array.');
  }
  if (raw.length > 5000) {
    throw new Error('Backup contains too many workoutSessions (max 5000).');
  }
  return raw.map((item, idx) => {
    if (!isRecord(item)) {
      throw new Error(`Invalid workoutSessions[${idx}]: expected object.`);
    }
    const wt = String(item.workoutType);
    if (!VALID_WORKOUT_TYPES.has(wt)) {
      throw new Error(`Invalid workoutSessions[${idx}].workoutType.`);
    }
    const unit = String(item.unit ?? 'kg');
    if (!VALID_UNITS.has(unit)) {
      throw new Error(`Invalid workoutSessions[${idx}].unit.`);
    }
    const phase = Math.round(asFiniteNumber(item.phase, 1, 3, `workoutSessions[${idx}].phase`));
    return {
      id: Math.round(asFiniteNumber(item.id ?? idx + 1, 1, 1_000_000, `workoutSessions[${idx}].id`)),
      date: asDateString(item.date, `workoutSessions[${idx}].date`),
      workoutType: wt as 'A' | 'B',
      title: asSafeString(item.title, 120, `workoutSessions[${idx}].title`),
      week: Math.round(asFiniteNumber(item.week, 1, 104, `workoutSessions[${idx}].week`)),
      phase: phase as 1 | 2 | 3,
      isDeload: asBoolean(item.isDeload, false, `workoutSessions[${idx}].isDeload`),
      startedAt: asSafeString(item.startedAt, 64, `workoutSessions[${idx}].startedAt`),
      completedAt: asSafeString(item.completedAt, 64, `workoutSessions[${idx}].completedAt`),
      durationSec: Math.round(
        asFiniteNumber(item.durationSec, 0, 14_400, `workoutSessions[${idx}].durationSec`)
      ),
      totalVolume: asFiniteNumber(item.totalVolume ?? 0, 0, 500_000, `workoutSessions[${idx}].totalVolume`),
      unit: unit as 'kg' | 'lbs',
      totalSetsCompleted: Math.round(
        asFiniteNumber(item.totalSetsCompleted ?? 0, 0, 200, `workoutSessions[${idx}].totalSetsCompleted`)
      ),
      prsBeaten: Math.round(
        asFiniteNumber(item.prsBeaten ?? 0, 0, 100, `workoutSessions[${idx}].prsBeaten`)
      ),
      equipmentSnapshot: asSafeString(
        item.equipmentSnapshot ?? '{}',
        300,
        `workoutSessions[${idx}].equipmentSnapshot`
      ),
      notes: asSafeString(item.notes ?? '', 1000, `workoutSessions[${idx}].notes`),
    };
  });
}

function validateSetLogs(raw: unknown, validSessionIds: Set<number>): SetLog[] {
  if (!Array.isArray(raw)) {
    throw new Error('Backup "setLogs" must be an array.');
  }
  if (raw.length > 100_000) {
    throw new Error('Backup contains too many setLogs (max 100000).');
  }
  return raw.map((item, idx) => {
    if (!isRecord(item)) {
      throw new Error(`Invalid setLogs[${idx}]: expected object.`);
    }
    const sessionId = Math.round(
      asFiniteNumber(item.sessionId, 1, 1_000_000, `setLogs[${idx}].sessionId`)
    );
    if (!validSessionIds.has(sessionId)) {
      throw new Error(`Invalid setLogs[${idx}]: references missing sessionId ${sessionId}.`);
    }
    const wt = String(item.workoutType);
    if (!VALID_WORKOUT_TYPES.has(wt)) {
      throw new Error(`Invalid setLogs[${idx}].workoutType.`);
    }
    const slot = String(item.movementSlot);
    if (!VALID_SLOTS.has(slot as MovementSlot)) {
      throw new Error(`Invalid setLogs[${idx}].movementSlot: "${slot}".`);
    }
    const side = String(item.side ?? 'both');
    if (!VALID_SIDES.has(side)) {
      throw new Error(`Invalid setLogs[${idx}].side.`);
    }
    const unit = String(item.unit ?? 'kg');
    if (!VALID_UNITS.has(unit)) {
      throw new Error(`Invalid setLogs[${idx}].unit.`);
    }
    const durationSec =
      item.durationSec === null || item.durationSec === undefined
        ? null
        : Math.round(asFiniteNumber(item.durationSec, 0, 3600, `setLogs[${idx}].durationSec`));

    return {
      id: Math.round(asFiniteNumber(item.id ?? idx + 1, 1, 10_000_000, `setLogs[${idx}].id`)),
      sessionId,
      date: asDateString(item.date, `setLogs[${idx}].date`),
      workoutType: wt as 'A' | 'B',
      movementSlot: slot as MovementSlot,
      exerciseId: asSafeString(item.exerciseId, 80, `setLogs[${idx}].exerciseId`),
      setNumber: Math.round(asFiniteNumber(item.setNumber, 1, 20, `setLogs[${idx}].setNumber`)),
      side: side as 'both' | 'left' | 'right',
      weight: asFiniteNumber(item.weight, 0, 500, `setLogs[${idx}].weight`),
      unit: unit as 'kg' | 'lbs',
      reps: Math.round(asFiniteNumber(item.reps, 0, 200, `setLogs[${idx}].reps`)),
      durationSec,
      rir: Math.round(asFiniteNumber(item.rir ?? 2, 0, 10, `setLogs[${idx}].rir`)),
      tempoLabel: asSafeString(item.tempoLabel ?? '3-1-1', 20, `setLogs[${idx}].tempoLabel`),
      completedAt: asSafeString(item.completedAt, 64, `setLogs[${idx}].completedAt`),
    };
  });
}

function validateNutritionLogs(raw: unknown): NutritionLog[] {
  if (!Array.isArray(raw)) {
    throw new Error('Backup "nutritionLogs" must be an array.');
  }
  if (raw.length > 5000) {
    throw new Error('Backup contains too many nutritionLogs (max 5000).');
  }
  return raw.map((item, idx) => {
    if (!isRecord(item)) {
      throw new Error(`Invalid nutritionLogs[${idx}]: expected object.`);
    }
    return {
      date: asDateString(item.date, `nutritionLogs[${idx}].date`),
      protein: asBoolean(item.protein, false, `nutritionLogs[${idx}].protein`),
      healthyFats: asBoolean(item.healthyFats, false, `nutritionLogs[${idx}].healthyFats`),
      omega3VitD: asBoolean(item.omega3VitD, false, `nutritionLogs[${idx}].omega3VitD`),
      zincMagnesium: asBoolean(item.zincMagnesium, false, `nutritionLogs[${idx}].zincMagnesium`),
      garlicAntioxidants: asBoolean(
        item.garlicAntioxidants,
        false,
        `nutritionLogs[${idx}].garlicAntioxidants`
      ),
      recoveryHabits: asBoolean(item.recoveryHabits, false, `nutritionLogs[${idx}].recoveryHabits`),
      sleepHours: asFiniteNumber(item.sleepHours ?? 7.5, 0, 24, `nutritionLogs[${idx}].sleepHours`),
      hydrationLiters: asFiniteNumber(
        item.hydrationLiters ?? 2.5,
        0,
        15,
        `nutritionLogs[${idx}].hydrationLiters`
      ),
      alcoholFree: asBoolean(item.alcoholFree, true, `nutritionLogs[${idx}].alcoholFree`),
      glassContainers: asBoolean(item.glassContainers, true, `nutritionLogs[${idx}].glassContainers`),
      notes: asSafeString(item.notes ?? '', 1000, `nutritionLogs[${idx}].notes`),
      updatedAt: asSafeString(item.updatedAt ?? new Date().toISOString(), 64, `nutritionLogs[${idx}].updatedAt`),
    };
  });
}

/**
 * Strictly validates an untrusted JSON backup payload BEFORE any local table is cleared.
 */
export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!isRecord(raw)) {
    throw new Error('Backup payload must be a JSON object.');
  }
  if (raw.app !== 'IronVital') {
    throw new Error('Not a valid IronVital backup (expected app: "IronVital").');
  }
  const version = asFiniteNumber(raw.schemaVersion, 1, SCHEMA_VERSION + 5, 'schemaVersion');
  if (version > SCHEMA_VERSION) {
    throw new Error(
      `Backup schemaVersion ${version} is newer than this app supports (${SCHEMA_VERSION}).`
    );
  }

  const equipment = validateEquipment(raw.equipment);
  const settings = validateSettings(raw.settings);
  const workoutSessions = validateWorkoutSessions(raw.workoutSessions);
  const validSessionIds = new Set(workoutSessions.map((s) => s.id));
  const setLogs = validateSetLogs(raw.setLogs, validSessionIds);
  const nutritionLogs = validateNutritionLogs(raw.nutritionLogs ?? []);

  return {
    app: 'IronVital',
    schemaVersion: Math.round(version),
    exportedAt: asSafeString(raw.exportedAt ?? new Date().toISOString(), 64, 'exportedAt'),
    settings,
    equipment,
    workoutSessions,
    setLogs,
    nutritionLogs,
  };
}

import * as SQLite from 'expo-sqlite';
import { validateBackupPayload } from '../logic/backupValidation';
import {
  EquipmentSettings,
  NutritionLog,
  PlayerDraftSet,
  SavedActiveSession,
  SetLog,
  UserSettings,
  WorkoutSession,
} from '../types';
import {
  createEmptyNutritionLog,
  DEFAULT_EQUIPMENT_SETTINGS,
  DEFAULT_USER_SETTINGS,
  SCHEMA_SQL,
  SCHEMA_VERSION,
  todayDateString,
} from './schema';

const DB_NAME = 'ironvital.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let dbInitPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(SCHEMA_SQL);

  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion < SCHEMA_VERSION) {
    // Future ALTER TABLE migrations keyed by version belong here
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
  }

  // Ensure default equipment_settings row exists
  const eqExists = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM equipment_settings WHERE id = 1'
  );
  if (!eqExists) {
    await db.runAsync(
      `INSERT INTO equipment_settings (
        id, has_dumbbells, has_bench, has_pullup_stand, unit,
        owned_weights_json, increment_step, updated_at
      ) VALUES (1, 1, 0, 0, ?, ?, ?, ?)`,
      [
        DEFAULT_EQUIPMENT_SETTINGS.unit,
        JSON.stringify(DEFAULT_EQUIPMENT_SETTINGS.ownedWeights),
        DEFAULT_EQUIPMENT_SETTINGS.incrementStep,
        new Date().toISOString(),
      ]
    );
  }
}

/**
 * Serialized singleton DB opener so concurrent cold-start reads never race schema creation.
 */
export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;
  if (dbInitPromise) return dbInitPromise;

  dbInitPromise = (async () => {
    try {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await runMigrations(db);
      dbInstance = db;
      return db;
    } catch (err) {
      dbInitPromise = null;
      throw err;
    }
  })();

  return dbInitPromise;
}

async function runExclusive(
  db: SQLite.SQLiteDatabase,
  task: (txn: SQLite.SQLiteDatabase) => Promise<void>
): Promise<void> {
  if (typeof db.withExclusiveTransactionAsync === 'function') {
    await db.withExclusiveTransactionAsync(async (txn) => {
      await task(txn);
    });
  } else {
    await db.withTransactionAsync(async () => {
      await task(db);
    });
  }
}

export async function getSettings(): Promise<UserSettings> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM user_settings'
  );
  const result: UserSettings = { ...DEFAULT_USER_SETTINGS };
  const map = new Map(rows.map((r) => [r.key, r.value]));

  for (const key of Object.keys(DEFAULT_USER_SETTINGS) as (keyof UserSettings)[]) {
    if (!map.has(key)) continue;
    try {
      (result as unknown as Record<string, unknown>)[key] = JSON.parse(map.get(key)!);
    } catch {
      // Keep default on malformed value
    }
  }
  return result;
}

export async function saveSettings(partial: Partial<UserSettings>): Promise<UserSettings> {
  const db = await getDb();
  await runExclusive(db, async (txn) => {
    for (const [key, val] of Object.entries(partial)) {
      await txn.runAsync(
        `INSERT INTO user_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        [key, JSON.stringify(val)]
      );
    }
  });
  return getSettings();
}

export async function getEquipmentSettings(): Promise<EquipmentSettings> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    has_dumbbells: number;
    has_bench: number;
    has_pullup_stand: number;
    unit: string;
    owned_weights_json: string;
    increment_step: number;
  }>('SELECT * FROM equipment_settings WHERE id = 1');

  if (!row) return { ...DEFAULT_EQUIPMENT_SETTINGS };
  let ownedWeights = DEFAULT_EQUIPMENT_SETTINGS.ownedWeights;
  try {
    const parsed = JSON.parse(row.owned_weights_json);
    if (Array.isArray(parsed) && parsed.length > 0) {
      ownedWeights = parsed
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n) && n > 0)
        .sort((a, b) => a - b);
    }
  } catch {
    // keep default
  }
  return {
    hasDumbbells: true,
    hasBench: row.has_bench === 1,
    hasPullUpStand: row.has_pullup_stand === 1,
    unit: row.unit === 'lbs' ? 'lbs' : 'kg',
    ownedWeights,
    incrementStep: row.increment_step > 0 ? row.increment_step : DEFAULT_EQUIPMENT_SETTINGS.incrementStep,
  };
}

export async function saveEquipmentSettings(
  partial: Partial<EquipmentSettings>
): Promise<EquipmentSettings> {
  const db = await getDb();
  const current = await getEquipmentSettings();
  const next: EquipmentSettings = {
    ...current,
    ...partial,
    hasDumbbells: true, // Always on
    ownedWeights: Array.from(
      new Set((partial.ownedWeights ?? current.ownedWeights).filter((w) => Number.isFinite(w) && w > 0))
    ).sort((a, b) => a - b),
  };

  await db.runAsync(
    `INSERT INTO equipment_settings (
      id, has_dumbbells, has_bench, has_pullup_stand, unit,
      owned_weights_json, increment_step, updated_at
    ) VALUES (1, 1, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      has_dumbbells = 1,
      has_bench = excluded.has_bench,
      has_pullup_stand = excluded.has_pullup_stand,
      unit = excluded.unit,
      owned_weights_json = excluded.owned_weights_json,
      increment_step = excluded.increment_step,
      updated_at = excluded.updated_at`,
    [
      next.hasBench ? 1 : 0,
      next.hasPullUpStand ? 1 : 0,
      next.unit,
      JSON.stringify(next.ownedWeights.length > 0 ? next.ownedWeights : DEFAULT_EQUIPMENT_SETTINGS.ownedWeights),
      next.incrementStep,
      new Date().toISOString(),
    ]
  );
  return getEquipmentSettings();
}

export async function getWorkoutSessions(): Promise<WorkoutSession[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: number;
    date: string;
    workout_type: string;
    title: string;
    week: number;
    phase: number;
    is_deload: number;
    started_at: string;
    completed_at: string;
    duration_sec: number;
    total_volume: number;
    unit: string;
    total_sets_completed: number;
    prs_beaten: number;
    equipment_snapshot: string;
    notes: string;
  }>('SELECT * FROM workout_sessions ORDER BY completed_at DESC');

  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    workoutType: r.workout_type === 'B' ? 'B' : 'A',
    title: r.title,
    week: r.week,
    phase: (r.phase === 2 ? 2 : r.phase === 3 ? 3 : 1) as 1 | 2 | 3,
    isDeload: r.is_deload === 1,
    startedAt: r.started_at,
    completedAt: r.completed_at,
    durationSec: r.duration_sec,
    totalVolume: r.total_volume,
    unit: r.unit === 'lbs' ? 'lbs' : 'kg',
    totalSetsCompleted: r.total_sets_completed,
    prsBeaten: r.prs_beaten,
    equipmentSnapshot: r.equipment_snapshot,
    notes: r.notes ?? '',
  }));
}

export async function getSetLogs(): Promise<SetLog[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: number;
    session_id: number;
    date: string;
    workout_type: string;
    movement_slot: string;
    exercise_id: string;
    set_number: number;
    side: string;
    weight: number;
    unit: string;
    reps: number;
    duration_sec: number | null;
    rir: number;
    tempo_label: string;
    completed_at: string;
  }>('SELECT * FROM set_logs ORDER BY completed_at DESC, id DESC');

  return rows.map((r) => ({
    id: r.id,
    sessionId: r.session_id,
    date: r.date,
    workoutType: r.workout_type === 'B' ? 'B' : 'A',
    movementSlot: r.movement_slot as SetLog['movementSlot'],
    exerciseId: r.exercise_id,
    setNumber: r.set_number,
    side: (r.side === 'left' || r.side === 'right' ? r.side : 'both') as SetLog['side'],
    weight: r.weight,
    unit: r.unit === 'lbs' ? 'lbs' : 'kg',
    reps: r.reps,
    durationSec: r.duration_sec,
    rir: r.rir,
    tempoLabel: r.tempo_label,
    completedAt: r.completed_at,
  }));
}

export async function saveCompletedWorkout(
  session: Omit<WorkoutSession, 'id'>,
  sets: PlayerDraftSet[]
): Promise<number> {
  const db = await getDb();
  let newSessionId = 0;

  await runExclusive(db, async (txn) => {
    const res = await txn.runAsync(
      `INSERT INTO workout_sessions (
        date, workout_type, title, week, phase, is_deload,
        started_at, completed_at, duration_sec, total_volume,
        unit, total_sets_completed, prs_beaten, equipment_snapshot, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        session.date,
        session.workoutType,
        session.title,
        session.week,
        session.phase,
        session.isDeload ? 1 : 0,
        session.startedAt,
        session.completedAt,
        session.durationSec,
        session.totalVolume,
        session.unit,
        session.totalSetsCompleted,
        session.prsBeaten,
        session.equipmentSnapshot,
        session.notes ?? '',
      ]
    );
    newSessionId = res.lastInsertRowId;

    for (const s of sets) {
      await txn.runAsync(
        `INSERT INTO set_logs (
          session_id, date, workout_type, movement_slot, exercise_id,
          set_number, side, weight, unit, reps, duration_sec, rir,
          tempo_label, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newSessionId,
          session.date,
          session.workoutType,
          s.slot,
          s.exerciseId,
          s.setNumber,
          s.side,
          s.weight,
          session.unit,
          s.reps,
          s.durationSec,
          s.rir,
          s.tempoLabel,
          s.completedAt,
        ]
      );
    }

    await txn.runAsync(
      `INSERT INTO user_settings (key, value) VALUES ('lastWorkoutType', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [JSON.stringify(session.workoutType)]
    );

    await txn.runAsync('DELETE FROM active_session_state WHERE id = 1');
  });

  return newSessionId;
}

export async function getNutritionLogs(): Promise<NutritionLog[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    date: string;
    protein: number;
    healthy_fats: number;
    omega3_vitd: number;
    zinc_magnesium: number;
    garlic_antioxidants: number;
    recovery_habits: number;
    sleep_hours: number;
    hydration_liters: number;
    alcohol_free: number;
    glass_containers: number;
    notes: string;
    updated_at: string;
  }>('SELECT * FROM nutrition_logs ORDER BY date DESC');

  return rows.map((r) => ({
    date: r.date,
    protein: r.protein === 1,
    healthyFats: r.healthy_fats === 1,
    omega3VitD: r.omega3_vitd === 1,
    zincMagnesium: r.zinc_magnesium === 1,
    garlicAntioxidants: r.garlic_antioxidants === 1,
    recoveryHabits: r.recovery_habits === 1,
    sleepHours: r.sleep_hours,
    hydrationLiters: r.hydration_liters,
    alcoholFree: r.alcohol_free === 1,
    glassContainers: r.glass_containers === 1,
    notes: r.notes ?? '',
    updatedAt: r.updated_at,
  }));
}

export async function upsertNutritionLog(log: NutritionLog): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO nutrition_logs (
      date, protein, healthy_fats, omega3_vitd, zinc_magnesium,
      garlic_antioxidants, recovery_habits, sleep_hours, hydration_liters,
      alcohol_free, glass_containers, notes, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(date) DO UPDATE SET
      protein = excluded.protein,
      healthy_fats = excluded.healthy_fats,
      omega3_vitd = excluded.omega3_vitd,
      zinc_magnesium = excluded.zinc_magnesium,
      garlic_antioxidants = excluded.garlic_antioxidants,
      recovery_habits = excluded.recovery_habits,
      sleep_hours = excluded.sleep_hours,
      hydration_liters = excluded.hydration_liters,
      alcohol_free = excluded.alcohol_free,
      glass_containers = excluded.glass_containers,
      notes = excluded.notes,
      updated_at = excluded.updated_at`,
    [
      log.date,
      log.protein ? 1 : 0,
      log.healthyFats ? 1 : 0,
      log.omega3VitD ? 1 : 0,
      log.zincMagnesium ? 1 : 0,
      log.garlicAntioxidants ? 1 : 0,
      log.recoveryHabits ? 1 : 0,
      log.sleepHours,
      log.hydrationLiters,
      log.alcoholFree ? 1 : 0,
      log.glassContainers ? 1 : 0,
      log.notes ?? '',
      log.updatedAt || new Date().toISOString(),
    ]
  );
}

export async function getTodayNutritionLog(date: string = todayDateString()): Promise<NutritionLog> {
  const logs = await getNutritionLogs();
  return logs.find((l) => l.date === date) ?? createEmptyNutritionLog(date);
}

export async function getActiveSession(): Promise<SavedActiveSession | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    workout_type: string;
    week: number;
    stage: string;
    warmup_index: number;
    exercise_index: number;
    set_number: number;
    side: string;
    remaining_ms: number;
    segment_duration_ms: number;
    elapsed_workout_ms: number;
    started_at: string;
    saved_at: string;
    equipment_snapshot: string;
    completed_sets_json: string;
    pending_weight: number;
    pending_reps: number;
    pending_rir: number;
    next_exercise_index: number;
    next_set_number: number;
    next_side: string;
  }>('SELECT * FROM active_session_state WHERE id = 1');

  if (!row) return null;
  const validStages = new Set(['pre_roll', 'warmup', 'active_set', 'rest']);
  if (!validStages.has(row.stage)) return null;

  let completedSets: PlayerDraftSet[] = [];
  try {
    const parsed = JSON.parse(row.completed_sets_json);
    if (Array.isArray(parsed)) completedSets = parsed;
  } catch {
    completedSets = [];
  }

  return {
    workoutType: row.workout_type === 'B' ? 'B' : 'A',
    week: row.week,
    stage: row.stage as SavedActiveSession['stage'],
    warmupIndex: row.warmup_index,
    exerciseIndex: row.exercise_index,
    setNumber: row.set_number,
    side: (row.side === 'left' || row.side === 'right' ? row.side : 'both') as SavedActiveSession['side'],
    remainingMs: row.remaining_ms,
    segmentDurationMs: row.segment_duration_ms,
    elapsedWorkoutMs: row.elapsed_workout_ms,
    startedAt: row.started_at,
    savedAt: row.saved_at,
    equipmentSnapshot: row.equipment_snapshot,
    completedSets,
    pendingWeight: row.pending_weight,
    pendingReps: row.pending_reps,
    pendingRir: row.pending_rir,
    nextExerciseIndex: row.next_exercise_index,
    nextSetNumber: row.next_set_number,
    nextSide: (row.next_side === 'left' || row.next_side === 'right'
      ? row.next_side
      : 'both') as SavedActiveSession['nextSide'],
  };
}

export async function saveActiveSession(s: SavedActiveSession): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO active_session_state (
      id, workout_type, week, stage, warmup_index, exercise_index,
      set_number, side, remaining_ms, segment_duration_ms, elapsed_workout_ms,
      started_at, saved_at, equipment_snapshot, completed_sets_json,
      pending_weight, pending_reps, pending_rir, next_exercise_index,
      next_set_number, next_side
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      workout_type = excluded.workout_type,
      week = excluded.week,
      stage = excluded.stage,
      warmup_index = excluded.warmup_index,
      exercise_index = excluded.exercise_index,
      set_number = excluded.set_number,
      side = excluded.side,
      remaining_ms = excluded.remaining_ms,
      segment_duration_ms = excluded.segment_duration_ms,
      elapsed_workout_ms = excluded.elapsed_workout_ms,
      started_at = excluded.started_at,
      saved_at = excluded.saved_at,
      equipment_snapshot = excluded.equipment_snapshot,
      completed_sets_json = excluded.completed_sets_json,
      pending_weight = excluded.pending_weight,
      pending_reps = excluded.pending_reps,
      pending_rir = excluded.pending_rir,
      next_exercise_index = excluded.next_exercise_index,
      next_set_number = excluded.next_set_number,
      next_side = excluded.next_side`,
    [
      s.workoutType,
      s.week,
      s.stage,
      s.warmupIndex,
      s.exerciseIndex,
      s.setNumber,
      s.side,
      Math.max(0, Math.round(s.remainingMs)),
      Math.max(1000, Math.round(s.segmentDurationMs)),
      Math.max(0, Math.round(s.elapsedWorkoutMs)),
      s.startedAt,
      s.savedAt,
      s.equipmentSnapshot,
      JSON.stringify(s.completedSets),
      s.pendingWeight,
      s.pendingReps,
      s.pendingRir,
      s.nextExerciseIndex,
      s.nextSetNumber,
      s.nextSide,
    ]
  );
}

export async function clearActiveSession(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM active_session_state WHERE id = 1');
}

export async function exportJsonBackup(): Promise<string> {
  const [settings, equipment, workoutSessions, setLogs, nutritionLogs] = await Promise.all([
    getSettings(),
    getEquipmentSettings(),
    getWorkoutSessions(),
    getSetLogs(),
    getNutritionLogs(),
  ]);

  return JSON.stringify(
    {
      app: 'IronVital',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      settings,
      equipment,
      workoutSessions,
      setLogs,
      nutritionLogs,
    },
    null,
    2
  );
}

export async function importJsonBackup(jsonString: string): Promise<{
  sessionsImported: number;
  setsImported: number;
  nutritionImported: number;
}> {
  if (!jsonString || !jsonString.trim()) {
    throw new Error('Paste an IronVital JSON backup before restoring.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error('Backup text is not valid JSON.');
  }

  // Strictly validate ENTIRE payload before wiping any local data
  const validated = validateBackupPayload(parsed);

  const db = await getDb();
  let sessionsImported = 0;
  let setsImported = 0;
  let nutritionImported = 0;

  await runExclusive(db, async (txn) => {
    await txn.execAsync(
      'DELETE FROM set_logs; DELETE FROM workout_sessions; DELETE FROM nutrition_logs; DELETE FROM user_settings; DELETE FROM active_session_state;'
    );

    await txn.runAsync(
      `INSERT INTO equipment_settings (
        id, has_dumbbells, has_bench, has_pullup_stand, unit,
        owned_weights_json, increment_step, updated_at
      ) VALUES (1, 1, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        has_dumbbells = 1,
        has_bench = excluded.has_bench,
        has_pullup_stand = excluded.has_pullup_stand,
        unit = excluded.unit,
        owned_weights_json = excluded.owned_weights_json,
        increment_step = excluded.increment_step,
        updated_at = excluded.updated_at`,
      [
        validated.equipment.hasBench ? 1 : 0,
        validated.equipment.hasPullUpStand ? 1 : 0,
        validated.equipment.unit,
        JSON.stringify(validated.equipment.ownedWeights),
        validated.equipment.incrementStep,
        new Date().toISOString(),
      ]
    );

    for (const [key, val] of Object.entries(validated.settings)) {
      await txn.runAsync(
        `INSERT INTO user_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        [key, JSON.stringify(val)]
      );
    }

    const oldToNewSessionId = new Map<number, number>();
    for (const s of validated.workoutSessions) {
      const res = await txn.runAsync(
        `INSERT INTO workout_sessions (
          date, workout_type, title, week, phase, is_deload,
          started_at, completed_at, duration_sec, total_volume,
          unit, total_sets_completed, prs_beaten, equipment_snapshot, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          s.date,
          s.workoutType,
          s.title,
          s.week,
          s.phase,
          s.isDeload ? 1 : 0,
          s.startedAt,
          s.completedAt,
          s.durationSec,
          s.totalVolume,
          s.unit,
          s.totalSetsCompleted,
          s.prsBeaten,
          s.equipmentSnapshot,
          s.notes,
        ]
      );
      oldToNewSessionId.set(s.id, res.lastInsertRowId);
      sessionsImported += 1;
    }

    for (const l of validated.setLogs) {
      const mappedSessionId = oldToNewSessionId.get(l.sessionId);
      if (!mappedSessionId) continue;
      await txn.runAsync(
        `INSERT INTO set_logs (
          session_id, date, workout_type, movement_slot, exercise_id,
          set_number, side, weight, unit, reps, duration_sec, rir,
          tempo_label, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          mappedSessionId,
          l.date,
          l.workoutType,
          l.movementSlot,
          l.exerciseId,
          l.setNumber,
          l.side,
          l.weight,
          l.unit,
          l.reps,
          l.durationSec,
          l.rir,
          l.tempoLabel,
          l.completedAt,
        ]
      );
      setsImported += 1;
    }

    for (const n of validated.nutritionLogs) {
      await txn.runAsync(
        `INSERT OR REPLACE INTO nutrition_logs (
          date, protein, healthy_fats, omega3_vitd, zinc_magnesium,
          garlic_antioxidants, recovery_habits, sleep_hours, hydration_liters,
          alcohol_free, glass_containers, notes, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          n.date,
          n.protein ? 1 : 0,
          n.healthyFats ? 1 : 0,
          n.omega3VitD ? 1 : 0,
          n.zincMagnesium ? 1 : 0,
          n.garlicAntioxidants ? 1 : 0,
          n.recoveryHabits ? 1 : 0,
          n.sleepHours,
          n.hydrationLiters,
          n.alcoholFree ? 1 : 0,
          n.glassContainers ? 1 : 0,
          n.notes,
          n.updatedAt,
        ]
      );
      nutritionImported += 1;
    }
  });

  return { sessionsImported, setsImported, nutritionImported };
}

export async function resetAllData(): Promise<void> {
  const db = await getDb();
  await runExclusive(db, async (txn) => {
    await txn.execAsync(
      'DELETE FROM set_logs; DELETE FROM workout_sessions; DELETE FROM nutrition_logs; DELETE FROM user_settings; DELETE FROM active_session_state;'
    );
    await txn.runAsync(
      `INSERT INTO equipment_settings (
        id, has_dumbbells, has_bench, has_pullup_stand, unit,
        owned_weights_json, increment_step, updated_at
      ) VALUES (1, 1, 0, 0, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        has_dumbbells = 1,
        has_bench = 0,
        has_pullup_stand = 0,
        unit = excluded.unit,
        owned_weights_json = excluded.owned_weights_json,
        increment_step = excluded.increment_step,
        updated_at = excluded.updated_at`,
      [
        DEFAULT_EQUIPMENT_SETTINGS.unit,
        JSON.stringify(DEFAULT_EQUIPMENT_SETTINGS.ownedWeights),
        DEFAULT_EQUIPMENT_SETTINGS.incrementStep,
        new Date().toISOString(),
      ]
    );
  });
}

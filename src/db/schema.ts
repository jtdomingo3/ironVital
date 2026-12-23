import { EquipmentSettings, NutritionLog, UserSettings } from '../types';

/**
 * SQLite schema for IronVital (100% local offline database, zero cloud sync).
 */
export const SCHEMA_VERSION = 1;

export const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS workout_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  workout_type TEXT NOT NULL CHECK (workout_type IN ('A', 'B')),
  title TEXT NOT NULL,
  week INTEGER NOT NULL,
  phase INTEGER NOT NULL,
  is_deload INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  duration_sec INTEGER NOT NULL,
  total_volume REAL NOT NULL DEFAULT 0,
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'lbs')) DEFAULT 'kg',
  total_sets_completed INTEGER NOT NULL DEFAULT 0,
  prs_beaten INTEGER NOT NULL DEFAULT 0,
  equipment_snapshot TEXT NOT NULL DEFAULT '{}',
  notes TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_workout_sessions_date ON workout_sessions(date);

CREATE TABLE IF NOT EXISTS set_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  workout_type TEXT NOT NULL CHECK (workout_type IN ('A', 'B')),
  movement_slot TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  set_number INTEGER NOT NULL,
  side TEXT NOT NULL CHECK (side IN ('both', 'left', 'right')) DEFAULT 'both',
  weight REAL NOT NULL DEFAULT 0,
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'lbs')) DEFAULT 'kg',
  reps INTEGER NOT NULL DEFAULT 0,
  duration_sec INTEGER,
  rir INTEGER NOT NULL DEFAULT 2,
  tempo_label TEXT NOT NULL DEFAULT '3-1-1',
  completed_at TEXT NOT NULL,
  FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_set_logs_slot_date ON set_logs(movement_slot, date);
CREATE INDEX IF NOT EXISTS idx_set_logs_exercise ON set_logs(exercise_id);
CREATE INDEX IF NOT EXISTS idx_set_logs_session ON set_logs(session_id);

CREATE TABLE IF NOT EXISTS equipment_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  has_dumbbells INTEGER NOT NULL DEFAULT 1,
  has_bench INTEGER NOT NULL DEFAULT 0,
  has_pullup_stand INTEGER NOT NULL DEFAULT 0,
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'lbs')) DEFAULT 'kg',
  owned_weights_json TEXT NOT NULL,
  increment_step REAL NOT NULL DEFAULT 2.5,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS nutrition_logs (
  date TEXT PRIMARY KEY,
  protein INTEGER NOT NULL DEFAULT 0,
  healthy_fats INTEGER NOT NULL DEFAULT 0,
  omega3_vitd INTEGER NOT NULL DEFAULT 0,
  zinc_magnesium INTEGER NOT NULL DEFAULT 0,
  garlic_antioxidants INTEGER NOT NULL DEFAULT 0,
  recovery_habits INTEGER NOT NULL DEFAULT 0,
  sleep_hours REAL NOT NULL DEFAULT 7.5,
  hydration_liters REAL NOT NULL DEFAULT 2.5,
  alcohol_free INTEGER NOT NULL DEFAULT 1,
  glass_containers INTEGER NOT NULL DEFAULT 1,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS active_session_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  workout_type TEXT NOT NULL CHECK (workout_type IN ('A', 'B')),
  week INTEGER NOT NULL,
  stage TEXT NOT NULL,
  warmup_index INTEGER NOT NULL DEFAULT 0,
  exercise_index INTEGER NOT NULL DEFAULT 0,
  set_number INTEGER NOT NULL DEFAULT 1,
  side TEXT NOT NULL DEFAULT 'both',
  remaining_ms INTEGER NOT NULL,
  segment_duration_ms INTEGER NOT NULL,
  elapsed_workout_ms INTEGER NOT NULL,
  started_at TEXT NOT NULL,
  saved_at TEXT NOT NULL,
  equipment_snapshot TEXT NOT NULL DEFAULT '{}',
  completed_sets_json TEXT NOT NULL DEFAULT '[]',
  pending_weight REAL NOT NULL DEFAULT 0,
  pending_reps INTEGER NOT NULL DEFAULT 10,
  pending_rir INTEGER NOT NULL DEFAULT 2,
  next_exercise_index INTEGER NOT NULL DEFAULT 0,
  next_set_number INTEGER NOT NULL DEFAULT 1,
  next_side TEXT NOT NULL DEFAULT 'both'
);
`;

export function todayDateString(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DEFAULT_EQUIPMENT_SETTINGS: EquipmentSettings = {
  hasDumbbells: true,
  hasBench: false,
  hasPullUpStand: false,
  unit: 'kg',
  ownedWeights: [4, 6, 8, 10, 12.5, 15, 17.5, 20, 22.5, 25],
  incrementStep: 2.5,
};

export const DEFAULT_USER_SETTINGS: UserSettings = {
  darkMode: true, // Obsidian Slate default
  defaultCompoundRestSec: 75,
  defaultAccessoryRestSec: 60,
  chimesEnabled: true,
  voiceCuesEnabled: true,
  hapticsEnabled: true,
  reminderEnabled: false,
  reminderHour: 17,
  reminderMinute: 30,
  appLockEnabled: false,
  pinCode: '',
  discreetTitleEnabled: false,
  programStartDate: todayDateString(),
  manualWeekOverride: null,
  lastWorkoutType: null,
  includeWarmupByDefault: true,
  peakDropsetEnabled: false,
};

export function createEmptyNutritionLog(date: string = todayDateString()): NutritionLog {
  return {
    date,
    protein: false,
    healthyFats: false,
    omega3VitD: false,
    zincMagnesium: false,
    garlicAntioxidants: false,
    recoveryHabits: false,
    sleepHours: 7.5,
    hydrationLiters: 2.5,
    alcoholFree: true,
    glassContainers: true,
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}

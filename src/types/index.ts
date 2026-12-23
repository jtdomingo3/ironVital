export type WeightUnit = 'kg' | 'lbs';

export type EquipmentTier = 'dumbbells' | 'bench' | 'pullup' | 'bodyweight';

export type MovementSlot =
  | 'horizontal_push_a'
  | 'horizontal_push_b'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'knee_dominant_a'
  | 'knee_dominant_b'
  | 'hip_hinge_a'
  | 'hip_hinge_b'
  | 'vertical_push'
  | 'power_metabolic'
  | 'core_antirotation'
  | 'loaded_carry';

export type ExerciseCategory =
  | 'warmup'
  | 'compound'
  | 'accessory'
  | 'power'
  | 'core'
  | 'carry';

export type PoseId =
  // Warm-up (4 unique)
  | 'warmup_cat_cow'
  | 'warmup_bw_hinge'
  | 'warmup_shoulder_circles'
  | 'warmup_hip_openers'
  // Dumbbells-only primary & optional catalog (13 unique)
  | 'db_floor_press'
  | 'db_close_grip_floor_press'
  | 'db_one_arm_row'
  | 'db_bent_over_dual_row'
  | 'db_floor_pullover'
  | 'db_goblet_squat'
  | 'db_reverse_lunge'
  | 'db_rdl'
  | 'db_floor_glute_bridge'
  | 'db_overhead_press'
  | 'db_push_press'
  | 'db_clean_and_press'
  | 'db_dead_bug'
  | 'db_suitcase_carry'
  | 'db_lateral_hammer_superset'
  // Bench-enabled (6 unique)
  | 'bench_flat_db_press'
  | 'bench_incline_db_press'
  | 'bench_chest_supported_row'
  | 'bench_db_pullover'
  | 'bench_bulgarian_split_squat'
  | 'bench_db_hip_thrust'
  | 'bench_seated_db_ohp'
  // Pull-up enabled (2 unique)
  | 'pullup_chinup'
  | 'pullup_hanging_knee_raise';

export type WorkoutType = 'A' | 'B';

export interface TempoSpec {
  eccentricSec: number; // lowering phase (INHALE)
  pauseSec: number; // bottom / stretch control pause
  concentricSec: number; // lifting phase (EXHALE)
  label: string; // e.g., "3-1-1"
}

export interface Exercise {
  id: string;
  name: string;
  shortName: string;
  movementSlot?: MovementSlot;
  category: ExerciseCategory;
  equipmentRequired: EquipmentTier;
  requiresBench?: boolean;
  requiresPullUpStand?: boolean;
  poseId: PoseId;
  unilateral: boolean;
  usesDumbbells: boolean;
  isLoadPerHand: boolean; // true when DB weight represents 1 dumbbell per hand (or goblet single DB = false)
  isBodyweight?: boolean;
  isTimedHold?: boolean; // e.g. carry or dead bug seconds
  primaryMuscles: string[];
  secondaryMuscles: string[];
  howTo: string[];
  pelvicSafetyTip: string;
  breathCue: string;
  defaultTempo: TempoSpec;
  defaultDurationSec?: number; // for warmups / timed holds
}

export interface EquipmentSettings {
  hasDumbbells: boolean; // always true
  hasBench: boolean;
  hasPullUpStand: boolean;
  unit: WeightUnit;
  ownedWeights: number[]; // single dumbbell weights in current unit (e.g. [5, 7.5, 10, 12.5, 15, 20])
  incrementStep: number; // e.g. 2.5 kg or 5 lbs
}

export interface UserSettings {
  darkMode: boolean;
  defaultCompoundRestSec: number; // 60–75s
  defaultAccessoryRestSec: number; // 45–60s
  chimesEnabled: boolean;
  voiceCuesEnabled: boolean;
  hapticsEnabled: boolean;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  appLockEnabled: boolean;
  pinCode: string;
  discreetTitleEnabled: boolean;
  programStartDate: string; // YYYY-MM-DD
  manualWeekOverride: number | null;
  lastWorkoutType: WorkoutType | null;
  includeWarmupByDefault: boolean;
  peakDropsetEnabled: boolean; // optional mechanical drop-set note in Months 4-6
}

export interface WorkoutSlotPrescription {
  slot: MovementSlot;
  label: string;
  isCompound: boolean;
  baseSets: number; // standard Phase 2+ sets
  repMin: number;
  repMax: number;
  restSec: number;
  isTimed?: boolean;
  durationSec?: number;
  overrideExerciseId?: string; // e.g. Farmer's / Suitcase Carry finisher
  optionalNote?: string;
}

export interface WorkoutTemplate {
  type: WorkoutType;
  id: 'workout_a' | 'workout_b';
  title: string;
  subtitle: string;
  estimatedMinRange: string;
  focusTags: string[];
  slots: WorkoutSlotPrescription[];
}

export interface ResolvedWorkoutExercise {
  slot: MovementSlot;
  label: string;
  exercise: Exercise;
  isCompound: boolean;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
  tempo: TempoSpec;
  isTimed: boolean;
  durationSec?: number;
  phaseNote?: string;
  isDeload: boolean;
}

export interface ProgramPhaseInfo {
  week: number;
  phase: 1 | 2 | 3;
  phaseName: string;
  phaseSummary: string;
  isDeloadWeek: boolean;
  tempo: TempoSpec;
  volumeMultiplier: number;
  recommendedWorkoutType: WorkoutType;
  weeklyPattern: WorkoutType[]; // e.g. ['A', 'B', 'A'] or ['B', 'A', 'B']
}

export interface SetLog {
  id: number;
  sessionId: number;
  date: string; // YYYY-MM-DD
  workoutType: WorkoutType;
  movementSlot: MovementSlot;
  exerciseId: string;
  setNumber: number;
  side: 'both' | 'left' | 'right';
  weight: number; // entered value in user's unit at time of log
  unit: WeightUnit;
  reps: number;
  durationSec: number | null;
  rir: number; // 0..4 (target 1-2)
  tempoLabel: string;
  completedAt: string;
}

export interface WorkoutSession {
  id: number;
  date: string; // YYYY-MM-DD
  workoutType: WorkoutType;
  title: string;
  week: number;
  phase: 1 | 2 | 3;
  isDeload: boolean;
  startedAt: string;
  completedAt: string;
  durationSec: number;
  totalVolume: number; // sum of effective load * reps
  unit: WeightUnit;
  totalSetsCompleted: number;
  prsBeaten: number;
  equipmentSnapshot: string; // JSON string of { hasBench, hasPullUpStand }
  notes: string;
}

export type PlayerStage =
  | 'pre_roll'
  | 'warmup'
  | 'active_set'
  | 'rest'
  | 'completed';

export interface PlayerDraftSet {
  slot: MovementSlot;
  exerciseId: string;
  setNumber: number;
  side: 'both' | 'left' | 'right';
  weight: number;
  reps: number;
  durationSec: number | null;
  rir: number;
  tempoLabel: string;
  completedAt: string;
}

export interface SavedActiveSession {
  workoutType: WorkoutType;
  week: number;
  stage: Exclude<PlayerStage, 'completed'>;
  warmupIndex: number;
  exerciseIndex: number;
  setNumber: number;
  side: 'both' | 'left' | 'right';
  remainingMs: number;
  segmentDurationMs: number;
  elapsedWorkoutMs: number;
  startedAt: string;
  savedAt: string;
  equipmentSnapshot: string;
  completedSets: PlayerDraftSet[];
  pendingWeight: number;
  pendingReps: number;
  pendingRir: number;
  nextExerciseIndex: number;
  nextSetNumber: number;
  nextSide: 'both' | 'left' | 'right';
}

export interface ProgressionSuggestion {
  movementSlot: MovementSlot;
  exerciseId: string;
  suggestedWeight: number;
  suggestedRepsLabel: string;
  suggestedTempo: TempoSpec;
  action: 'increase_weight' | 'slow_eccentric' | 'build_reps' | 'deload' | 'start_baseline';
  headline: string;
  detail: string;
  lastBestWeight: number | null;
  lastBestReps: number | null;
  estimated1RM: number | null;
}

export type NutritionPillarKey =
  | 'protein'
  | 'healthy_fats'
  | 'omega3_vitd'
  | 'zinc_magnesium'
  | 'garlic_antioxidants'
  | 'recovery_habits';

export interface NutritionLog {
  date: string; // YYYY-MM-DD
  protein: boolean;
  healthyFats: boolean;
  omega3VitD: boolean;
  zincMagnesium: boolean;
  garlicAntioxidants: boolean;
  recoveryHabits: boolean;
  sleepHours: number;
  hydrationLiters: number;
  alcoholFree: boolean;
  glassContainers: boolean;
  notes: string;
  updatedAt: string;
}

export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'post_workout';

export type MicronutrientBadge =
  | 'Protein'
  | 'Healthy Fats'
  | 'Omega-3'
  | 'Vit D'
  | 'Zinc'
  | 'Mg'
  | 'Antioxidants'
  | 'Allium';

export interface MealIdea {
  id: string;
  title: string;
  category: MealCategory;
  prepMinutes: number;
  budgetTag: 'Budget' | 'Everyday' | 'Special';
  macroSummary: string;
  badges: MicronutrientBadge[];
  ingredients: string[];
  whyMensHealth: string;
  quickNote: string;
}

export interface MealSwapOption {
  title: string;
  action: string;
  nutrientGapFixed: string;
  budgetTip: string;
}

export interface MealHabitPattern {
  id: string;
  label: string;
  shortTag: string;
  currentPattern: string;
  whyItMatters: string;
  swaps: MealSwapOption[];
}

export interface BackupPayload {
  app: 'IronVital';
  schemaVersion: number;
  exportedAt: string;
  settings: UserSettings;
  equipment: EquipmentSettings;
  workoutSessions: WorkoutSession[];
  setLogs: SetLog[];
  nutritionLogs: NutritionLog[];
}

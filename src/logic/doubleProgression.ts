import { computeNutritionScore } from '../data/nutrition';
import { PROGRAM_PHASES, TEMPO_FOUNDATION, TEMPO_SLOW_ECCENTRIC } from '../data/workouts';
import {
  EquipmentSettings,
  MovementSlot,
  NutritionLog,
  PlayerDraftSet,
  ProgramPhaseInfo,
  ProgressionSuggestion,
  SetLog,
  UserSettings,
  WeightUnit,
  WorkoutSession,
  WorkoutType,
} from '../types';
import { snapToOwnedWeight } from './equipmentResolver';

const MS_PER_DAY = 86_400_000;

function parseDateMs(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map((n) => Number(n));
  return Date.UTC(y || 2026, (m || 1) - 1, d || 1);
}

/**
 * Computes current program week (1..24+, loops past 24 if desired).
 */
export function computeCurrentWeek(
  settings: Pick<UserSettings, 'programStartDate' | 'manualWeekOverride'>,
  today: string
): number {
  if (settings.manualWeekOverride && settings.manualWeekOverride >= 1) {
    return Math.min(52, Math.floor(settings.manualWeekOverride));
  }
  const startMs = parseDateMs(settings.programStartDate);
  const todayMs = parseDateMs(today);
  const diffDays = Math.max(0, Math.floor((todayMs - startMs) / MS_PER_DAY));
  return Math.floor(diffDays / 7) + 1;
}

/**
 * Automatic Deload Week every 6th week (Week 6, 12, 18, 24...) to avoid
 * overtraining-driven cortisol spikes & testosterone suppression.
 */
export function isDeloadWeek(week: number): boolean {
  return week >= 6 && week % 6 === 0;
}

export function getWeeklyPattern(week: number): WorkoutType[] {
  // Week 1 (odd): A-B-A | Week 2 (even): B-A-B
  return week % 2 === 1 ? ['A', 'B', 'A'] : ['B', 'A', 'B'];
}

export function getNextWorkoutType(lastWorkoutType: WorkoutType | null): WorkoutType {
  if (!lastWorkoutType) return 'A';
  return lastWorkoutType === 'A' ? 'B' : 'A';
}

export function getProgramPhaseInfo(
  settings: Pick<UserSettings, 'programStartDate' | 'manualWeekOverride' | 'lastWorkoutType'>,
  today: string
): ProgramPhaseInfo {
  const week = computeCurrentWeek(settings, today);
  const phase = week <= 4 ? 1 : week <= 12 ? 2 : 3;
  const meta = PROGRAM_PHASES[phase - 1];
  const deload = isDeloadWeek(week);

  return {
    week,
    phase,
    phaseName: meta.name,
    phaseSummary: deload
      ? 'Deload Week (60% volume) — recover nervous system, protect testosterone & sleep.'
      : meta.summary,
    isDeloadWeek: deload,
    tempo: TEMPO_FOUNDATION,
    volumeMultiplier: deload ? 0.6 : 1.0,
    recommendedWorkoutType: getNextWorkoutType(settings.lastWorkoutType),
    weeklyPattern: getWeeklyPattern(week),
  };
}

/**
 * Epley estimated 1RM formula (accurate for 1–12 rep sets).
 */
export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

/**
 * Evaluates effective lifting volume of a set (per-hand DB loads count both hands!).
 */
export function computeSetVolume(
  weight: number,
  reps: number,
  isLoadPerHand: boolean,
  side: 'both' | 'left' | 'right'
): number {
  if (weight <= 0 || reps <= 0) return 0;
  const multiplier = isLoadPerHand && side === 'both' ? 2 : 1;
  return weight * reps * multiplier;
}

/**
 * Checks whether the user should rest today based on 3 non-consecutive days/week rule.
 */
export function checkRecoveryDayNotice(
  sessions: WorkoutSession[],
  today: string
): { liftedYesterday: boolean; liftedToday: boolean; weeklySessions: number } {
  const todayMs = parseDateMs(today);
  const liftedToday = sessions.some((s) => s.date === today);
  const liftedYesterday = sessions.some((s) => {
    const diff = Math.round((todayMs - parseDateMs(s.date)) / MS_PER_DAY);
    return diff === 1;
  });
  const weeklySessions = sessions.filter((s) => {
    const diff = Math.round((todayMs - parseDateMs(s.date)) / MS_PER_DAY);
    return diff >= 0 && diff < 7;
  }).length;
  return { liftedYesterday, liftedToday, weeklySessions };
}

/**
 * Double Progression engine keyed by `movementSlot` (preserves progression
 * continuity seamlessly even after toggling Bench or Pull-Up Stand!).
 *
 * Rule:
 * - If all working sets in the last session hit `repMax` with clean form (RIR >= 1):
 *   • Prompt to increase dumbbell weight by `incrementStep` (snapped to owned weights), OR
 *   • If already at slow-lower threshold / max rack weight / between fixed jumps, prompt
 *     slowing eccentric tempo to 3 seconds (`3-1-1 (Slow Lower)`).
 * - Otherwise, stay at the same weight and push reps toward `repMax` at 1–2 RIR.
 */
export function computeProgressionSuggestion(
  slot: MovementSlot,
  exerciseId: string,
  repMin: number,
  repMax: number,
  historyLogs: SetLog[],
  equipment: Pick<EquipmentSettings, 'ownedWeights' | 'incrementStep' | 'unit'>,
  isDeload: boolean
): ProgressionSuggestion {
  // Filter by movementSlot first for equipment-upgrade continuity
  const slotLogs = historyLogs.filter((l) => l.movementSlot === slot);

  if (slotLogs.length === 0) {
    return {
      movementSlot: slot,
      exerciseId,
      suggestedWeight: equipment.unit === 'lbs' ? 15 : 8,
      suggestedRepsLabel: `${repMin}–${repMax}`,
      suggestedTempo: TEMPO_FOUNDATION,
      action: 'start_baseline',
      headline: 'Establish Baseline',
      detail: `Pick a weight where ${repMin}–${repMax} reps feels challenging with 1–2 RIR and smooth exhales.`,
      lastBestWeight: null,
      lastBestReps: null,
      estimated1RM: null,
    };
  }

  // Group by most recent session date for this slot
  const latestSessionId = slotLogs[0].sessionId;
  const lastSessionSets = slotLogs.filter((l) => l.sessionId === latestSessionId);

  const lastBestWeight = Math.max(...lastSessionSets.map((s) => s.weight));
  const lastBestReps = Math.max(...lastSessionSets.map((s) => s.reps));
  const best1RM = Math.max(...slotLogs.map((l) => estimate1RM(l.weight, l.reps)));

  if (isDeload) {
    const deloadRaw = Math.max(0, lastBestWeight * 0.85);
    const snapped = snapToOwnedWeight(deloadRaw, equipment.ownedWeights, equipment.incrementStep);
    return {
      movementSlot: slot,
      exerciseId,
      suggestedWeight: lastBestWeight === 0 ? 0 : Math.min(lastBestWeight, snapped.weight),
      suggestedRepsLabel: `${repMin}–${repMax}`,
      suggestedTempo: TEMPO_FOUNDATION,
      action: 'deload',
      headline: 'Deload Week (Light & Crisp)',
      detail: '60% set volume and ~85% weight. Prioritize recovery and 3 RIR.',
      lastBestWeight,
      lastBestReps,
      estimated1RM: best1RM,
    };
  }

  const allHitTop = lastSessionSets.every((s) => s.reps >= repMax);
  const allCleanForm = lastSessionSets.every((s) => s.rir >= 1);
  const alreadySlowEccentric = lastSessionSets.every((s) =>
    s.tempoLabel.toLowerCase().includes('slow')
  );

  if (allHitTop && allCleanForm) {
    if (lastBestWeight === 0) {
      return {
        movementSlot: slot,
        exerciseId,
        suggestedWeight: Math.min(
          equipment.ownedWeights[0] ?? equipment.incrementStep,
          equipment.incrementStep
        ),
        suggestedRepsLabel: `${repMin}–${repMax}`,
        suggestedTempo: TEMPO_SLOW_ECCENTRIC,
        action: 'slow_eccentric',
        headline: 'Add Light DB or 3s Lower',
        detail: `Hit ${repMax} clean reps! Slow eccentric tempo to 3s or hold a light DB.`,
        lastBestWeight,
        lastBestReps,
        estimated1RM: best1RM,
      };
    }

    const targetWeight = lastBestWeight + equipment.incrementStep;
    const snapped = snapToOwnedWeight(targetWeight, equipment.ownedWeights, equipment.incrementStep);
    const cantIncreaseWeight = snapped.weight <= lastBestWeight + 0.01;

    if (cantIncreaseWeight || (snapped.betweenFixedJumps && !alreadySlowEccentric)) {
      return {
        movementSlot: slot,
        exerciseId,
        suggestedWeight: lastBestWeight,
        suggestedRepsLabel: `${repMin}–${repMax}`,
        suggestedTempo: TEMPO_SLOW_ECCENTRIC,
        action: 'slow_eccentric',
        headline: 'Slow Eccentric to 3s',
        detail: cantIncreaseWeight
          ? `Topped out owned DB rack at ${lastBestWeight} ${equipment.unit}. Use a 3s controlled lower for extra stimulus.`
          : `Next DB jump is large (${snapped.weight} ${equipment.unit}). Master ${lastBestWeight} ${equipment.unit} with a 3s slow lower first, or jump to ${snapped.weight} ${equipment.unit} at ${repMin} reps.`,
        lastBestWeight,
        lastBestReps,
        estimated1RM: best1RM,
      };
    }

    return {
      movementSlot: slot,
      exerciseId,
      suggestedWeight: snapped.weight,
      suggestedRepsLabel: `${repMin}–${repMax}`,
      suggestedTempo: TEMPO_FOUNDATION,
      action: 'increase_weight',
      headline: `Bump to ${snapped.weight} ${equipment.unit}`,
      detail: `Hit ${repMax} reps across all sets at 1–2+ RIR. Increase load (or slow eccentric to 3s) next session.`,
      lastBestWeight,
      lastBestReps,
      estimated1RM: best1RM,
    };
  }

  return {
    movementSlot: slot,
    exerciseId,
    suggestedWeight: lastBestWeight,
    suggestedRepsLabel: `${repMin}–${repMax}`,
    suggestedTempo: TEMPO_FOUNDATION,
    action: 'build_reps',
    headline: `Build Toward ${repMax} Reps`,
    detail: `Stay at ${lastBestWeight} ${equipment.unit} and add +1 rep per set with 1–2 RIR and no breath-holding.`,
    lastBestWeight,
    lastBestReps,
    estimated1RM: best1RM,
  };
}

/**
 * Counts how many movement slots beat their prior estimated 1RM in a completed session.
 */
export function countPrsBeaten(
  draftSets: PlayerDraftSet[],
  historicalLogs: SetLog[]
): number {
  const bestBySlot = new Map<MovementSlot, number>();
  for (const log of historicalLogs) {
    const rm = estimate1RM(log.weight, log.reps);
    const prev = bestBySlot.get(log.movementSlot) ?? 0;
    if (rm > prev) bestBySlot.set(log.movementSlot, rm);
  }

  const beatenSlots = new Set<MovementSlot>();
  for (const set of draftSets) {
    if (set.weight <= 0 || set.reps <= 0) continue;
    const prevBest = bestBySlot.get(set.slot) ?? 0;
    const currentRm = estimate1RM(set.weight, set.reps);
    if (prevBest > 0 && currentRm > prevBest + 0.05) {
      beatenSlots.add(set.slot);
    }
  }
  return beatenSlots.size;
}

export interface HeatmapCell {
  date: string;
  count: number;
  workoutType: WorkoutType | null;
  volume: number;
}

/**
 * Builds an 84-day (12-week) consistency heatmap aligned oldest -> today.
 */
export function buildConsistencyHeatmap(
  sessions: WorkoutSession[],
  today: string,
  days: number = 84
): HeatmapCell[] {
  const byDate = new Map<string, WorkoutSession[]>();
  for (const s of sessions) {
    const arr = byDate.get(s.date) ?? [];
    arr.push(s);
    byDate.set(s.date, arr);
  }

  const todayMs = parseDateMs(today);
  const cells: HeatmapCell[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(todayMs - i * MS_PER_DAY);
    const date = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
      d.getUTCDate()
    ).padStart(2, '0')}`;
    const list = byDate.get(date) ?? [];
    cells.push({
      date,
      count: list.length,
      workoutType: list[0]?.workoutType ?? null,
      volume: list.reduce((acc, s) => acc + s.totalVolume, 0),
    });
  }
  return cells;
}

export interface WeeklyMetricPoint {
  weekLabel: string;
  weekStart: string;
  volume: number;
  sessions: number;
  avgNutritionScore: number | null;
  avgSleepHours: number | null;
  strengthIndex: number | null; // avg top e1RM across logged lifts that week
}

export function buildWeeklyTrendPoints(
  sessions: WorkoutSession[],
  setLogs: SetLog[],
  nutritionLogs: NutritionLog[],
  today: string,
  weeks: number = 8
): WeeklyMetricPoint[] {
  const todayMs = parseDateMs(today);
  const points: WeeklyMetricPoint[] = [];

  for (let w = weeks - 1; w >= 0; w--) {
    const endMs = todayMs - w * 7 * MS_PER_DAY;
    const startMs = endMs - 6 * MS_PER_DAY;

    const inRange = (dStr: string) => {
      const ms = parseDateMs(dStr);
      return ms >= startMs && ms <= endMs;
    };

    const weekSessions = sessions.filter((s) => inRange(s.date));
    const weekSets = setLogs.filter((l) => inRange(l.date) && l.weight > 0 && l.reps > 0);
    const weekNutr = nutritionLogs.filter((n) => inRange(n.date));

    const maxBySlot = new Map<string, number>();
    for (const l of weekSets) {
      const rm = estimate1RM(l.weight, l.reps);
      const prev = maxBySlot.get(l.movementSlot) ?? 0;
      if (rm > prev) maxBySlot.set(l.movementSlot, rm);
    }
    const slotVals = Array.from(maxBySlot.values());
    const strengthIndex =
      slotVals.length > 0
        ? Math.round((slotVals.reduce((a, b) => a + b, 0) / slotVals.length) * 10) / 10
        : null;

    const startDate = new Date(startMs);
    const weekStart = `${String(startDate.getUTCMonth() + 1).padStart(2, '0')}/${String(
      startDate.getUTCDate()
    ).padStart(2, '0')}`;

    points.push({
      weekLabel: w === 0 ? 'Now' : `-${w}w`,
      weekStart,
      volume: Math.round(weekSessions.reduce((a, s) => a + s.totalVolume, 0)),
      sessions: weekSessions.length,
      avgNutritionScore:
        weekNutr.length > 0
          ? Math.round(
              (weekNutr.reduce((a, n) => a + computeNutritionScore(n), 0) / weekNutr.length) * 10
            ) / 10
          : null,
      avgSleepHours:
        weekNutr.length > 0
          ? Math.round(
              (weekNutr.reduce((a, n) => a + n.sleepHours, 0) / weekNutr.length) * 10
            ) / 10
          : null,
      strengthIndex,
    });
  }

  return points;
}

export interface LiftSeriesPoint {
  date: string;
  weight: number;
  reps: number;
  e1RM: number;
  exerciseId: string;
}

export function buildSlotProgressionSeries(
  setLogs: SetLog[],
  slot: MovementSlot
): LiftSeriesPoint[] {
  const byDate = new Map<string, SetLog[]>();
  for (const l of setLogs) {
    if (l.movementSlot !== slot) continue;
    const arr = byDate.get(l.date) ?? [];
    arr.push(l);
    byDate.set(l.date, arr);
  }

  return Array.from(byDate.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, list]) => {
      let best = list[0];
      let bestRm = estimate1RM(best.weight, best.reps);
      for (const s of list) {
        const rm = estimate1RM(s.weight, s.reps);
        if (rm > bestRm) {
          best = s;
          bestRm = rm;
        }
      }
      return {
        date,
        weight: best.weight,
        reps: best.reps,
        e1RM: bestRm,
        exerciseId: best.exerciseId,
      };
    });
}

export function convertWeight(value: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return value;
  const raw = from === 'kg' ? value * 2.20462 : value / 2.20462;
  return Math.round(raw * 2) / 2;
}

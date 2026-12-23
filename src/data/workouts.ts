import { TempoSpec, WorkoutTemplate, WorkoutType } from '../types';

export const TEMPO_FOUNDATION: TempoSpec = {
  eccentricSec: 3,
  pauseSec: 1,
  concentricSec: 1,
  label: '3-1-1',
};

export const TEMPO_CONTROLLED: TempoSpec = {
  eccentricSec: 2,
  pauseSec: 1,
  concentricSec: 1,
  label: '2-1-1',
};

export const TEMPO_SLOW_ECCENTRIC: TempoSpec = {
  eccentricSec: 3,
  pauseSec: 1,
  concentricSec: 1,
  label: '3-1-1 (Slow Lower)',
};

export const WORKOUT_TEMPLATES: Record<WorkoutType, WorkoutTemplate> = {
  A: {
    type: 'A',
    id: 'workout_a',
    title: 'Workout A — Strength & Posterior Power',
    subtitle: 'Full-body compounds • Squat, Press, Row, RDL, OHP, Core',
    estimatedMinRange: '35–42 min',
    focusTags: ['Quads & Glutes', 'Horizontal Push/Pull', 'Posterior Chain'],
    slots: [
      {
        slot: 'knee_dominant_a',
        label: 'Knee-Dominant Compound',
        isCompound: true,
        baseSets: 4,
        repMin: 8,
        repMax: 12,
        restSec: 75,
      },
      {
        slot: 'horizontal_push_a',
        label: 'Horizontal Push',
        isCompound: true,
        baseSets: 4,
        repMin: 8,
        repMax: 12,
        restSec: 75,
      },
      {
        slot: 'horizontal_pull',
        label: 'Horizontal Pull',
        isCompound: true,
        baseSets: 4,
        repMin: 8,
        repMax: 12,
        restSec: 60,
      },
      {
        slot: 'hip_hinge_a',
        label: 'Hip Hinge Compound',
        isCompound: true,
        baseSets: 3,
        repMin: 8,
        repMax: 12,
        restSec: 75,
      },
      {
        slot: 'vertical_push',
        label: 'Vertical Push',
        isCompound: true,
        baseSets: 3,
        repMin: 8,
        repMax: 10,
        restSec: 60,
      },
      {
        slot: 'core_antirotation',
        label: 'Anti-Rotation Core',
        isCompound: false,
        baseSets: 3,
        repMin: 10,
        repMax: 12,
        restSec: 45,
        isTimed: true,
        durationSec: 30,
        optionalNote: '10 controlled reps or 30s/side',
      },
    ],
  },
  B: {
    type: 'B',
    id: 'workout_b',
    title: 'Workout B — Hypertrophy, Unilateral & Vertical Pull',
    subtitle: 'Full-body stimulus • Bridge/Thrust, Press, Pull, Lunge, Power, Carry',
    estimatedMinRange: '35–42 min',
    focusTags: ['Glutes & Unilateral', 'Vertical Pull', 'Metabolic Power'],
    slots: [
      {
        slot: 'hip_hinge_b',
        label: 'Glute-Dominant Hinge',
        isCompound: true,
        baseSets: 3,
        repMin: 10,
        repMax: 12,
        restSec: 60,
      },
      {
        slot: 'horizontal_push_b',
        label: 'Secondary Push Angle',
        isCompound: true,
        baseSets: 4,
        repMin: 8,
        repMax: 12,
        restSec: 75,
      },
      {
        slot: 'vertical_pull',
        label: 'Vertical Pull / Upper Back',
        isCompound: true,
        baseSets: 4,
        repMin: 8,
        repMax: 12,
        restSec: 75,
        optionalNote: 'Pull-Ups use 6–10 rep range when stand is enabled',
      },
      {
        slot: 'knee_dominant_b',
        label: 'Unilateral Leg Drive',
        isCompound: true,
        baseSets: 3,
        repMin: 8,
        repMax: 10,
        restSec: 60,
      },
      {
        slot: 'power_metabolic',
        label: 'Power / Metabolic Finisher',
        isCompound: false,
        baseSets: 3,
        repMin: 10,
        repMax: 12,
        restSec: 60,
        optionalNote: 'DB Push Press (or Lateral Raise + Hammer Curl Superset)',
      },
      {
        slot: 'loaded_carry',
        label: 'Loaded Carry Finisher',
        isCompound: false,
        baseSets: 3,
        repMin: 30,
        repMax: 40,
        restSec: 45,
        isTimed: true,
        durationSec: 35,
        overrideExerciseId: 'db_suitcase_carry',
        optionalNote: '30–40s per side with steady breathing',
      },
    ],
  },
};

export const PROGRAM_PHASES = [
  {
    phase: 1 as const,
    weekStart: 1,
    weekEnd: 4,
    name: 'Month 1 — Foundation & Tempo',
    summary:
      '3 sets per exercise at a 3-1-1 controlled tempo. Lock in smooth exhales, 1–2 RIR effort, and crisp joint mechanics.',
  },
  {
    phase: 2 as const,
    weekStart: 5,
    weekEnd: 12,
    name: 'Months 2–3 — Intensity & Overload',
    summary:
      'Full 4 sets on primary compounds, strict 60–75s rest intervals, and double-progression weight jumps.',
  },
  {
    phase: 3 as const,
    weekStart: 13,
    weekEnd: 24,
    name: 'Months 4–6 — Peak Strength & Density',
    summary:
      'Peak compound loading with optional mechanical drop-sets/supersets on accessories and automatic Deload every 6th week.',
  },
];

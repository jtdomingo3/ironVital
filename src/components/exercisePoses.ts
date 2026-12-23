import { PoseId } from '../types';

export interface Vec2 {
  x: number;
  y: number;
}

export interface FigurePose {
  head: Vec2;
  shoulder: Vec2;
  spineMid: Vec2;
  hip: Vec2;
  backElbow: Vec2;
  backHand: Vec2;
  frontElbow: Vec2;
  frontHand: Vec2;
  backKnee: Vec2;
  backAnkle: Vec2;
  frontKnee: Vec2;
  frontAnkle: Vec2;
}

export interface BenchProp {
  kind: 'flat' | 'incline' | 'upright';
  // Pad segment from backrest/head end (x1,y1) to seat/hip end (x2,y2)
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  // Optional seat wedge for incline/upright benches
  seatX1?: number;
  seatY1?: number;
  seatX2?: number;
  seatY2?: number;
  legX1: number;
  legX2: number;
  floorY: number;
}

export interface ChairProp {
  x: number;
  seatY: number;
  width: number;
  topY: number;
  floorY: number;
}

export interface PullUpBarProp {
  leftX: number;
  rightX: number;
  barY: number;
  floorY: number;
}

export interface MotionArrow {
  d: string;
  headX: number;
  headY: number;
  headAngleDeg: number;
}

export type DumbbellMode =
  | 'none'
  | 'dual' // one DB tracked at frontHand, one at backHand
  | 'single_front' // one DB held with both hands at frontHand
  | 'single_hip' // one DB resting across hip crease (bridges/thrusts)
  | 'single_front_side' // suitcase carry side DB at frontHand
  | 'pullup_optional'; // optional ankle weight badge for weighted pull-ups

export interface ExercisePoseConfig {
  id: PoseId;
  // Pose A = Top / Start / Extended (before lowering)
  // Pose B = Bottom / Lowered / Stretched (inhale phase endpoint)
  // Animation cycles A -> B (Inhale / Lower) -> pause -> A (Exhale / Lift)
  poseA: FigurePose;
  poseB: FigurePose;
  inhaleLabel: string; // e.g., "Lower slowly"
  exhaleLabel: string; // e.g., "Press smoothly"
  dumbbellMode: DumbbellMode;
  dumbbellAngleDeg?: number; // orientation of DB plate bar (0 = horizontal, 90 = vertical)
  mat?: boolean;
  chair?: ChairProp;
  bench?: BenchProp;
  pullUpBar?: PullUpBarProp;
  arrows: MotionArrow[];
  canMirrorSide?: boolean; // mirror horizontally when side === 'right'
  barWidth?: number; // custom floor line width if needed
}

// Viewport is 320 x 210, floor line is y = 186
const FLOOR_Y = 186;

export const EXERCISE_POSES: Record<PoseId, ExercisePoseConfig> = {
  // -------------------------------------------------------------------------
  // WARM-UP (4 unique)
  // -------------------------------------------------------------------------
  warmup_cat_cow: {
    id: 'warmup_cat_cow',
    mat: true,
    dumbbellMode: 'none',
    inhaleLabel: 'Inhale • Soft belly dip',
    exhaleLabel: 'Exhale • Gentle arch',
    poseA: {
      // Cow (belly softens down, head lifts gently)
      head: { x: 222, y: 112 },
      shoulder: { x: 202, y: 126 },
      spineMid: { x: 160, y: 141 },
      hip: { x: 118, y: 126 },
      backElbow: { x: 204, y: 152 },
      backHand: { x: 204, y: 180 },
      frontElbow: { x: 196, y: 154 },
      frontHand: { x: 196, y: 182 },
      backKnee: { x: 122, y: 180 },
      backAnkle: { x: 84, y: 180 },
      frontKnee: { x: 114, y: 182 },
      frontAnkle: { x: 76, y: 182 },
    },
    poseB: {
      // Cat (spine rounds upward softly)
      head: { x: 215, y: 130 },
      shoulder: { x: 202, y: 120 },
      spineMid: { x: 160, y: 98 },
      hip: { x: 118, y: 122 },
      backElbow: { x: 204, y: 150 },
      backHand: { x: 204, y: 180 },
      frontElbow: { x: 196, y: 152 },
      frontHand: { x: 196, y: 182 },
      backKnee: { x: 122, y: 180 },
      backAnkle: { x: 84, y: 180 },
      frontKnee: { x: 114, y: 182 },
      frontAnkle: { x: 76, y: 182 },
    },
    arrows: [
      { d: 'M 160 150 L 160 88', headX: 160, headY: 85, headAngleDeg: -90 },
    ],
  },

  warmup_bw_hinge: {
    id: 'warmup_bw_hinge',
    mat: false,
    dumbbellMode: 'none',
    inhaleLabel: 'Inhale • Hips back',
    exhaleLabel: 'Exhale • Stand tall',
    poseA: {
      // Standing tall with hands on hips
      head: { x: 160, y: 42 },
      shoulder: { x: 160, y: 66 },
      spineMid: { x: 158, y: 92 },
      hip: { x: 158, y: 116 },
      backElbow: { x: 146, y: 90 },
      backHand: { x: 154, y: 114 },
      frontElbow: { x: 148, y: 92 },
      frontHand: { x: 162, y: 114 },
      backKnee: { x: 156, y: 150 },
      backAnkle: { x: 152, y: 184 },
      frontKnee: { x: 164, y: 150 },
      frontAnkle: { x: 162, y: 184 },
    },
    poseB: {
      // Bodyweight hip hinge
      head: { x: 214, y: 86 },
      shoulder: { x: 196, y: 94 },
      spineMid: { x: 164, y: 108 },
      hip: { x: 132, y: 118 },
      backElbow: { x: 156, y: 86 },
      backHand: { x: 134, y: 112 },
      frontElbow: { x: 152, y: 92 },
      frontHand: { x: 138, y: 116 },
      backKnee: { x: 150, y: 150 },
      backAnkle: { x: 152, y: 184 },
      frontKnee: { x: 158, y: 152 },
      frontAnkle: { x: 162, y: 184 },
    },
    arrows: [
      { d: 'M 154 114 L 116 114', headX: 113, headY: 114, headAngleDeg: 180 },
    ],
  },

  warmup_shoulder_circles: {
    id: 'warmup_shoulder_circles',
    mat: false,
    dumbbellMode: 'none',
    inhaleLabel: 'Inhale • Sweep up',
    exhaleLabel: 'Exhale • Circle down',
    poseA: {
      // Arms raised overhead-wide arc
      head: { x: 160, y: 40 },
      shoulder: { x: 160, y: 66 },
      spineMid: { x: 160, y: 92 },
      hip: { x: 160, y: 118 },
      backElbow: { x: 180, y: 48 },
      backHand: { x: 194, y: 26 },
      frontElbow: { x: 140, y: 48 },
      frontHand: { x: 126, y: 26 },
      backKnee: { x: 170, y: 152 },
      backAnkle: { x: 174, y: 184 },
      frontKnee: { x: 150, y: 152 },
      frontAnkle: { x: 146, y: 184 },
    },
    poseB: {
      // Arms wide down
      head: { x: 160, y: 42 },
      shoulder: { x: 160, y: 66 },
      spineMid: { x: 160, y: 92 },
      hip: { x: 160, y: 118 },
      backElbow: { x: 204, y: 86 },
      backHand: { x: 222, y: 110 },
      frontElbow: { x: 116, y: 86 },
      frontHand: { x: 98, y: 110 },
      backKnee: { x: 170, y: 152 },
      backAnkle: { x: 174, y: 184 },
      frontKnee: { x: 150, y: 152 },
      frontAnkle: { x: 146, y: 184 },
    },
    arrows: [
      { d: 'M 208 42 A 28 28 0 0 1 226 92', headX: 226, headY: 95, headAngleDeg: 95 },
      { d: 'M 112 42 A 28 28 0 0 0 94 92', headX: 94, headY: 95, headAngleDeg: 85 },
    ],
  },

  warmup_hip_openers: {
    id: 'warmup_hip_openers',
    mat: true,
    dumbbellMode: 'none',
    inhaleLabel: 'Inhale • Sink hip',
    exhaleLabel: 'Exhale • Reach open',
    poseA: {
      // Runner lunge grounded
      head: { x: 214, y: 98 },
      shoulder: { x: 196, y: 116 },
      spineMid: { x: 162, y: 132 },
      hip: { x: 128, y: 144 },
      backElbow: { x: 194, y: 148 },
      backHand: { x: 186, y: 178 },
      frontElbow: { x: 204, y: 148 },
      frontHand: { x: 204, y: 180 },
      backKnee: { x: 108, y: 176 },
      backAnkle: { x: 64, y: 180 },
      frontKnee: { x: 206, y: 146 },
      frontAnkle: { x: 204, y: 182 },
    },
    poseB: {
      // Thoracic twist arm skyward
      head: { x: 206, y: 94 },
      shoulder: { x: 192, y: 114 },
      spineMid: { x: 162, y: 132 },
      hip: { x: 128, y: 148 },
      backElbow: { x: 186, y: 148 },
      backHand: { x: 180, y: 178 },
      frontElbow: { x: 200, y: 78 },
      frontHand: { x: 206, y: 44 },
      backKnee: { x: 108, y: 178 },
      backAnkle: { x: 64, y: 180 },
      frontKnee: { x: 206, y: 148 },
      frontAnkle: { x: 204, y: 182 },
    },
    arrows: [
      { d: 'M 212 162 C 228 124, 224 80, 212 52', headX: 210, headY: 48, headAngleDeg: -105 },
    ],
  },

  // -------------------------------------------------------------------------
  // DUMBBELLS-ONLY PRIMARY & CATALOG (15 unique)
  // -------------------------------------------------------------------------
  db_floor_press: {
    id: 'db_floor_press',
    mat: true,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    inhaleLabel: 'Lower elbows to mat',
    exhaleLabel: 'Press over chest',
    poseA: {
      // Supine knees bent, arms locked vertically above chest
      head: { x: 78, y: 164 },
      shoulder: { x: 108, y: 168 },
      spineMid: { x: 142, y: 169 },
      hip: { x: 174, y: 168 },
      backElbow: { x: 114, y: 132 },
      backHand: { x: 118, y: 98 },
      frontElbow: { x: 108, y: 130 },
      frontHand: { x: 108, y: 94 },
      backKnee: { x: 208, y: 128 },
      backAnkle: { x: 236, y: 178 },
      frontKnee: { x: 216, y: 126 },
      frontAnkle: { x: 244, y: 180 },
    },
    poseB: {
      // Elbows softly touching floor (45 deg tucked)
      head: { x: 78, y: 164 },
      shoulder: { x: 108, y: 168 },
      spineMid: { x: 142, y: 169 },
      hip: { x: 174, y: 168 },
      backElbow: { x: 124, y: 170 },
      backHand: { x: 126, y: 138 },
      frontElbow: { x: 116, y: 174 },
      frontHand: { x: 116, y: 140 },
      backKnee: { x: 208, y: 128 },
      backAnkle: { x: 236, y: 178 },
      frontKnee: { x: 216, y: 126 },
      frontAnkle: { x: 244, y: 180 },
    },
    arrows: [
      { d: 'M 86 140 L 86 98', headX: 86, headY: 94, headAngleDeg: -90 },
    ],
  },

  db_close_grip_floor_press: {
    id: 'db_close_grip_floor_press',
    mat: true,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 90, // neutral grip parallel
    inhaleLabel: 'Lower tucked close',
    exhaleLabel: 'Press straight up',
    poseA: {
      head: { x: 82, y: 164 },
      shoulder: { x: 112, y: 168 },
      spineMid: { x: 144, y: 170 },
      hip: { x: 176, y: 168 },
      backElbow: { x: 126, y: 132 },
      backHand: { x: 126, y: 98 },
      frontElbow: { x: 120, y: 132 },
      frontHand: { x: 118, y: 96 },
      backKnee: { x: 206, y: 132 },
      backAnkle: { x: 232, y: 178 },
      frontKnee: { x: 216, y: 129 },
      frontAnkle: { x: 244, y: 180 },
    },
    poseB: {
      // Narrow tricep/inner chest bottom touch
      head: { x: 82, y: 164 },
      shoulder: { x: 112, y: 168 },
      spineMid: { x: 144, y: 170 },
      hip: { x: 176, y: 168 },
      backElbow: { x: 144, y: 171 },
      backHand: { x: 138, y: 138 },
      frontElbow: { x: 138, y: 174 },
      frontHand: { x: 130, y: 140 },
      backKnee: { x: 206, y: 132 },
      backAnkle: { x: 232, y: 178 },
      frontKnee: { x: 216, y: 129 },
      frontAnkle: { x: 244, y: 180 },
    },
    arrows: [
      { d: 'M 96 144 L 96 98', headX: 96, headY: 94, headAngleDeg: -90 },
    ],
  },

  db_one_arm_row: {
    id: 'db_one_arm_row',
    mat: false,
    dumbbellMode: 'single_front_side',
    dumbbellAngleDeg: 0,
    canMirrorSide: true,
    chair: { x: 218, seatY: 124, width: 38, topY: 82, floorY: FLOOR_Y },
    inhaleLabel: 'Reach DB toward floor',
    exhaleLabel: 'Pull elbow to hip',
    poseA: {
      // Pulled up at hip crease (top)
      head: { x: 204, y: 78 },
      shoulder: { x: 186, y: 88 },
      spineMid: { x: 152, y: 100 },
      hip: { x: 118, y: 110 },
      // Braced back arm on chair seat
      backElbow: { x: 206, y: 106 },
      backHand: { x: 226, y: 122 },
      // Working front arm pulled high
      frontElbow: { x: 146, y: 86 },
      frontHand: { x: 158, y: 114 },
      backKnee: { x: 114, y: 148 },
      backAnkle: { x: 96, y: 184 },
      frontKnee: { x: 162, y: 144 },
      frontAnkle: { x: 168, y: 184 },
    },
    poseB: {
      // Arm extended down
      head: { x: 204, y: 78 },
      shoulder: { x: 186, y: 88 },
      spineMid: { x: 152, y: 100 },
      hip: { x: 118, y: 110 },
      backElbow: { x: 206, y: 106 },
      backHand: { x: 226, y: 122 },
      frontElbow: { x: 186, y: 122 },
      frontHand: { x: 184, y: 154 },
      backKnee: { x: 114, y: 148 },
      backAnkle: { x: 96, y: 184 },
      frontKnee: { x: 162, y: 144 },
      frontAnkle: { x: 168, y: 184 },
    },
    arrows: [
      { d: 'M 176 154 C 160 138, 152 124, 150 100', headX: 150, headY: 96, headAngleDeg: -95 },
    ],
  },

  db_bent_over_dual_row: {
    id: 'db_bent_over_dual_row',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    inhaleLabel: 'Lower under control',
    exhaleLabel: 'Row both to waist',
    poseA: {
      // Pulled up tight to waist
      head: { x: 214, y: 78 },
      shoulder: { x: 194, y: 86 },
      spineMid: { x: 160, y: 100 },
      hip: { x: 124, y: 114 },
      backElbow: { x: 160, y: 76 },
      backHand: { x: 164, y: 108 },
      frontElbow: { x: 154, y: 80 },
      frontHand: { x: 160, y: 112 },
      backKnee: { x: 144, y: 150 },
      backAnkle: { x: 148, y: 184 },
      frontKnee: { x: 154, y: 150 },
      frontAnkle: { x: 158, y: 184 },
    },
    poseB: {
      // Both DBs hanging straight down
      head: { x: 214, y: 78 },
      shoulder: { x: 194, y: 86 },
      spineMid: { x: 160, y: 100 },
      hip: { x: 124, y: 114 },
      backElbow: { x: 196, y: 120 },
      backHand: { x: 198, y: 152 },
      frontElbow: { x: 190, y: 122 },
      frontHand: { x: 190, y: 156 },
      backKnee: { x: 144, y: 150 },
      backAnkle: { x: 148, y: 184 },
      frontKnee: { x: 154, y: 150 },
      frontAnkle: { x: 158, y: 184 },
    },
    arrows: [
      { d: 'M 192 152 L 160 112', headX: 157, headY: 109, headAngleDeg: -130 },
    ],
  },

  db_floor_pullover: {
    id: 'db_floor_pullover',
    mat: true,
    dumbbellMode: 'single_front',
    dumbbellAngleDeg: 90,
    inhaleLabel: 'Arc behind head',
    exhaleLabel: 'Sweep back to chest',
    poseA: {
      head: { x: 106, y: 162 },
      shoulder: { x: 132, y: 166 },
      spineMid: { x: 162, y: 168 },
      hip: { x: 192, y: 166 },
      backElbow: { x: 138, y: 128 },
      backHand: { x: 142, y: 92 },
      frontElbow: { x: 136, y: 128 },
      frontHand: { x: 140, y: 90 },
      backKnee: { x: 222, y: 128 },
      backAnkle: { x: 248, y: 178 },
      frontKnee: { x: 230, y: 126 },
      frontAnkle: { x: 256, y: 180 },
    },
    poseB: {
      // Arms arced overhead near floor
      head: { x: 106, y: 162 },
      shoulder: { x: 132, y: 166 },
      spineMid: { x: 162, y: 166 },
      hip: { x: 192, y: 166 },
      backElbow: { x: 96, y: 148 },
      backHand: { x: 64, y: 156 },
      frontElbow: { x: 94, y: 146 },
      frontHand: { x: 62, y: 154 },
      backKnee: { x: 222, y: 128 },
      backAnkle: { x: 248, y: 178 },
      frontKnee: { x: 230, y: 126 },
      frontAnkle: { x: 256, y: 180 },
    },
    arrows: [
      { d: 'M 66 138 A 66 66 0 0 1 132 82', headX: 136, headY: 82, headAngleDeg: 0 },
    ],
  },

  db_goblet_squat: {
    id: 'db_goblet_squat',
    mat: false,
    dumbbellMode: 'single_front',
    dumbbellAngleDeg: 90,
    inhaleLabel: 'Lower 3s • Soften floor',
    exhaleLabel: 'Drive up smoothly',
    poseA: {
      // Standing tall holding DB at sternum
      head: { x: 162, y: 38 },
      shoulder: { x: 160, y: 64 },
      spineMid: { x: 158, y: 90 },
      hip: { x: 156, y: 116 },
      backElbow: { x: 174, y: 88 },
      backHand: { x: 184, y: 74 },
      frontElbow: { x: 168, y: 92 },
      frontHand: { x: 182, y: 76 },
      backKnee: { x: 160, y: 150 },
      backAnkle: { x: 160, y: 184 },
      frontKnee: { x: 166, y: 150 },
      frontAnkle: { x: 168, y: 184 },
    },
    poseB: {
      // Controlled squat depth (moderate parallel)
      head: { x: 172, y: 78 },
      shoulder: { x: 160, y: 102 },
      spineMid: { x: 140, y: 124 },
      hip: { x: 122, y: 146 },
      backElbow: { x: 182, y: 122 },
      backHand: { x: 188, y: 108 },
      frontElbow: { x: 176, y: 126 },
      frontHand: { x: 186, y: 110 },
      backKnee: { x: 168, y: 142 },
      backAnkle: { x: 160, y: 184 },
      frontKnee: { x: 176, y: 144 },
      frontAnkle: { x: 168, y: 184 },
    },
    arrows: [
      { d: 'M 106 106 L 106 144', headX: 106, headY: 148, headAngleDeg: 90 },
    ],
  },

  db_reverse_lunge: {
    id: 'db_reverse_lunge',
    mat: true,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    canMirrorSide: true,
    inhaleLabel: 'Step back & lower',
    exhaleLabel: 'Drive front leg tall',
    poseA: {
      // Tall standing split-ready with DBs at sides
      head: { x: 174, y: 40 },
      shoulder: { x: 172, y: 66 },
      spineMid: { x: 170, y: 92 },
      hip: { x: 168, y: 118 },
      backElbow: { x: 176, y: 96 },
      backHand: { x: 178, y: 124 },
      frontElbow: { x: 166, y: 98 },
      frontHand: { x: 166, y: 126 },
      backKnee: { x: 162, y: 152 },
      backAnkle: { x: 156, y: 182 },
      frontKnee: { x: 176, y: 152 },
      frontAnkle: { x: 180, y: 182 },
    },
    poseB: {
      // Deep controlled reverse lunge
      head: { x: 164, y: 68 },
      shoulder: { x: 160, y: 92 },
      spineMid: { x: 156, y: 118 },
      hip: { x: 152, y: 142 },
      backElbow: { x: 166, y: 120 },
      backHand: { x: 166, y: 148 },
      frontElbow: { x: 154, y: 122 },
      frontHand: { x: 154, y: 150 },
      backKnee: { x: 132, y: 172 },
      backAnkle: { x: 96, y: 176 },
      frontKnee: { x: 202, y: 142 },
      frontAnkle: { x: 202, y: 182 },
    },
    arrows: [
      { d: 'M 134 150 L 106 164', headX: 102, headY: 166, headAngleDeg: 155 },
    ],
  },

  db_rdl: {
    id: 'db_rdl',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    inhaleLabel: 'Hinge hips back',
    exhaleLabel: 'Tall smooth lockout',
    poseA: {
      // Standing tall holding DBs in front of thighs
      head: { x: 162, y: 38 },
      shoulder: { x: 160, y: 64 },
      spineMid: { x: 158, y: 90 },
      hip: { x: 158, y: 116 },
      backElbow: { x: 168, y: 94 },
      backHand: { x: 172, y: 124 },
      frontElbow: { x: 162, y: 96 },
      frontHand: { x: 166, y: 126 },
      backKnee: { x: 158, y: 150 },
      backAnkle: { x: 156, y: 184 },
      frontKnee: { x: 164, y: 150 },
      frontAnkle: { x: 164, y: 184 },
    },
    poseB: {
      // Hips far back, DBs gliding to mid-shin, flat spine
      head: { x: 218, y: 92 },
      shoulder: { x: 198, y: 98 },
      spineMid: { x: 162, y: 108 },
      hip: { x: 126, y: 116 },
      backElbow: { x: 194, y: 128 },
      backHand: { x: 188, y: 158 },
      frontElbow: { x: 186, y: 130 },
      frontHand: { x: 180, y: 160 },
      backKnee: { x: 146, y: 152 },
      backAnkle: { x: 154, y: 184 },
      frontKnee: { x: 154, y: 152 },
      frontAnkle: { x: 162, y: 184 },
    },
    arrows: [
      { d: 'M 150 116 L 114 116', headX: 110, headY: 116, headAngleDeg: 180 },
      { d: 'M 192 126 L 192 158', headX: 192, headY: 162, headAngleDeg: 90 },
    ],
  },

  db_floor_glute_bridge: {
    id: 'db_floor_glute_bridge',
    mat: true,
    dumbbellMode: 'single_hip',
    dumbbellAngleDeg: 0,
    inhaleLabel: 'Lower hips softly',
    exhaleLabel: 'Lift • No harsh clench',
    poseA: {
      // Top bridge line (shoulder -> hip -> knee straight, tall smooth lockout)
      head: { x: 76, y: 164 },
      shoulder: { x: 106, y: 168 },
      spineMid: { x: 140, y: 146 },
      hip: { x: 172, y: 126 },
      backElbow: { x: 134, y: 144 },
      backHand: { x: 166, y: 126 },
      frontElbow: { x: 142, y: 150 },
      frontHand: { x: 172, y: 128 },
      backKnee: { x: 212, y: 114 },
      backAnkle: { x: 234, y: 178 },
      frontKnee: { x: 222, y: 112 },
      frontAnkle: { x: 244, y: 180 },
    },
    poseB: {
      // Bottom relaxed on mat
      head: { x: 76, y: 164 },
      shoulder: { x: 106, y: 168 },
      spineMid: { x: 140, y: 170 },
      hip: { x: 174, y: 168 },
      backElbow: { x: 136, y: 168 },
      backHand: { x: 168, y: 162 },
      frontElbow: { x: 144, y: 172 },
      frontHand: { x: 174, y: 164 },
      backKnee: { x: 212, y: 124 },
      backAnkle: { x: 234, y: 178 },
      frontKnee: { x: 222, y: 122 },
      frontAnkle: { x: 244, y: 180 },
    },
    arrows: [
      { d: 'M 172 158 L 172 118', headX: 172, headY: 114, headAngleDeg: -90 },
    ],
  },

  db_overhead_press: {
    id: 'db_overhead_press',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    chair: { x: 118, seatY: 132, width: 48, topY: 74, floorY: FLOOR_Y },
    inhaleLabel: 'Lower to shoulders',
    exhaleLabel: 'Press overhead smoothly',
    poseA: {
      // Seated on sturdy chair, arms locked overhead
      head: { x: 144, y: 54 },
      shoulder: { x: 142, y: 80 },
      spineMid: { x: 142, y: 104 },
      hip: { x: 144, y: 128 },
      backElbow: { x: 148, y: 46 },
      backHand: { x: 150, y: 20 },
      frontElbow: { x: 138, y: 46 },
      frontHand: { x: 138, y: 18 },
      backKnee: { x: 186, y: 130 },
      backAnkle: { x: 188, y: 184 },
      frontKnee: { x: 194, y: 132 },
      frontAnkle: { x: 196, y: 184 },
    },
    poseB: {
      // Seated, DBs at ear/shoulder rack
      head: { x: 144, y: 54 },
      shoulder: { x: 142, y: 80 },
      spineMid: { x: 142, y: 104 },
      hip: { x: 144, y: 128 },
      backElbow: { x: 164, y: 86 },
      backHand: { x: 158, y: 56 },
      frontElbow: { x: 154, y: 88 },
      frontHand: { x: 146, y: 58 },
      backKnee: { x: 186, y: 130 },
      backAnkle: { x: 188, y: 184 },
      frontKnee: { x: 194, y: 132 },
      frontAnkle: { x: 196, y: 184 },
    },
    arrows: [
      { d: 'M 178 60 L 178 22', headX: 178, headY: 18, headAngleDeg: -90 },
    ],
  },

  db_push_press: {
    id: 'db_push_press',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    inhaleLabel: 'Shallow knee dip',
    exhaleLabel: 'Drive & press tall',
    poseA: {
      // Full vertical drive overhead
      head: { x: 160, y: 48 },
      shoulder: { x: 160, y: 74 },
      spineMid: { x: 160, y: 98 },
      hip: { x: 160, y: 122 },
      backElbow: { x: 166, y: 44 },
      backHand: { x: 168, y: 18 },
      frontElbow: { x: 154, y: 44 },
      frontHand: { x: 152, y: 16 },
      backKnee: { x: 156, y: 152 },
      backAnkle: { x: 152, y: 184 },
      frontKnee: { x: 166, y: 152 },
      frontAnkle: { x: 168, y: 184 },
    },
    poseB: {
      // Quarter-squat dip with DBs racked on shoulders
      head: { x: 162, y: 66 },
      shoulder: { x: 160, y: 90 },
      spineMid: { x: 154, y: 112 },
      hip: { x: 146, y: 134 },
      backElbow: { x: 180, y: 96 },
      backHand: { x: 172, y: 68 },
      frontElbow: { x: 172, y: 98 },
      frontHand: { x: 164, y: 70 },
      backKnee: { x: 166, y: 156 },
      backAnkle: { x: 152, y: 184 },
      frontKnee: { x: 176, y: 158 },
      frontAnkle: { x: 168, y: 184 },
    },
    arrows: [
      { d: 'M 196 90 L 196 24', headX: 196, headY: 20, headAngleDeg: -90 },
    ],
  },

  db_clean_and_press: {
    id: 'db_clean_and_press',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    inhaleLabel: 'Hinge to thighs',
    exhaleLabel: 'Clean & press tall',
    poseA: {
      // Overhead lockout
      head: { x: 160, y: 46 },
      shoulder: { x: 160, y: 72 },
      spineMid: { x: 160, y: 96 },
      hip: { x: 160, y: 120 },
      backElbow: { x: 168, y: 42 },
      backHand: { x: 172, y: 16 },
      frontElbow: { x: 152, y: 42 },
      frontHand: { x: 150, y: 16 },
      backKnee: { x: 154, y: 152 },
      backAnkle: { x: 150, y: 184 },
      frontKnee: { x: 166, y: 152 },
      frontAnkle: { x: 170, y: 184 },
    },
    poseB: {
      // Hang hinge clean start
      head: { x: 202, y: 80 },
      shoulder: { x: 186, y: 90 },
      spineMid: { x: 158, y: 108 },
      hip: { x: 132, y: 126 },
      backElbow: { x: 184, y: 118 },
      backHand: { x: 182, y: 144 },
      frontElbow: { x: 176, y: 120 },
      frontHand: { x: 172, y: 146 },
      backKnee: { x: 152, y: 154 },
      backAnkle: { x: 150, y: 184 },
      frontKnee: { x: 164, y: 154 },
      frontAnkle: { x: 170, y: 184 },
    },
    arrows: [
      { d: 'M 206 142 C 218 96, 206 54, 188 26', headX: 186, headY: 22, headAngleDeg: -118 },
    ],
  },

  db_lateral_hammer_superset: {
    id: 'db_lateral_hammer_superset',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    inhaleLabel: 'Lower to sides',
    exhaleLabel: 'Raise wide + curl',
    poseA: {
      // Front-facing wide lateral raise position
      head: { x: 160, y: 40 },
      shoulder: { x: 160, y: 66 },
      spineMid: { x: 160, y: 92 },
      hip: { x: 160, y: 118 },
      backElbow: { x: 196, y: 70 },
      backHand: { x: 228, y: 68 },
      frontElbow: { x: 124, y: 70 },
      frontHand: { x: 92, y: 68 },
      backKnee: { x: 172, y: 152 },
      backAnkle: { x: 176, y: 184 },
      frontKnee: { x: 148, y: 152 },
      frontAnkle: { x: 144, y: 184 },
    },
    poseB: {
      // Hammer curl peak tucked at ribs
      head: { x: 160, y: 40 },
      shoulder: { x: 160, y: 66 },
      spineMid: { x: 160, y: 92 },
      hip: { x: 160, y: 118 },
      backElbow: { x: 176, y: 96 },
      backHand: { x: 182, y: 70 },
      frontElbow: { x: 144, y: 96 },
      frontHand: { x: 138, y: 70 },
      backKnee: { x: 172, y: 152 },
      backAnkle: { x: 176, y: 184 },
      frontKnee: { x: 148, y: 152 },
      frontAnkle: { x: 144, y: 184 },
    },
    arrows: [
      { d: 'M 206 108 A 40 40 0 0 0 226 76', headX: 226, headY: 73, headAngleDeg: -80 },
      { d: 'M 114 108 A 40 40 0 0 1 94 76', headX: 94, headY: 73, headAngleDeg: -100 },
    ],
  },

  db_dead_bug: {
    id: 'db_dead_bug',
    mat: true,
    dumbbellMode: 'single_front',
    dumbbellAngleDeg: 0,
    canMirrorSide: true,
    inhaleLabel: 'Extend leg slowly',
    exhaleLabel: 'Return to tabletop',
    poseA: {
      // Tabletop knees bent 90, holding light DB above chest
      head: { x: 84, y: 164 },
      shoulder: { x: 112, y: 168 },
      spineMid: { x: 146, y: 170 },
      hip: { x: 178, y: 168 },
      backElbow: { x: 114, y: 132 },
      backHand: { x: 116, y: 98 },
      frontElbow: { x: 112, y: 132 },
      frontHand: { x: 114, y: 96 },
      backKnee: { x: 182, y: 122 },
      backAnkle: { x: 222, y: 122 },
      frontKnee: { x: 188, y: 124 },
      frontAnkle: { x: 228, y: 124 },
    },
    poseB: {
      // One leg extended low hovering off mat
      head: { x: 84, y: 164 },
      shoulder: { x: 112, y: 168 },
      spineMid: { x: 146, y: 170 },
      hip: { x: 178, y: 168 },
      backElbow: { x: 114, y: 132 },
      backHand: { x: 116, y: 98 },
      frontElbow: { x: 112, y: 132 },
      frontHand: { x: 114, y: 96 },
      backKnee: { x: 182, y: 122 },
      backAnkle: { x: 222, y: 122 },
      frontKnee: { x: 222, y: 164 },
      frontAnkle: { x: 266, y: 166 },
    },
    arrows: [
      { d: 'M 230 132 L 260 156', headX: 263, headY: 158, headAngleDeg: 38 },
    ],
  },

  db_suitcase_carry: {
    id: 'db_suitcase_carry',
    mat: false,
    dumbbellMode: 'single_front_side',
    dumbbellAngleDeg: 0,
    canMirrorSide: true,
    inhaleLabel: 'Inhale • Tall posture',
    exhaleLabel: 'Exhale • Steady march',
    poseA: {
      // Front-facing tall stance, left leg marching up, heavy DB on right side
      head: { x: 160, y: 38 },
      shoulder: { x: 160, y: 64 },
      spineMid: { x: 160, y: 92 },
      hip: { x: 160, y: 118 },
      backElbow: { x: 188, y: 92 },
      backHand: { x: 196, y: 114 },
      frontElbow: { x: 130, y: 94 },
      frontHand: { x: 128, y: 126 },
      backKnee: { x: 176, y: 134 },
      backAnkle: { x: 178, y: 164 },
      frontKnee: { x: 146, y: 152 },
      frontAnkle: { x: 146, y: 184 },
    },
    poseB: {
      // Alternate foot planted, DB steady and level
      head: { x: 160, y: 38 },
      shoulder: { x: 160, y: 64 },
      spineMid: { x: 160, y: 92 },
      hip: { x: 160, y: 118 },
      backElbow: { x: 186, y: 90 },
      backHand: { x: 192, y: 112 },
      frontElbow: { x: 130, y: 94 },
      frontHand: { x: 128, y: 126 },
      backKnee: { x: 174, y: 152 },
      backAnkle: { x: 176, y: 184 },
      frontKnee: { x: 146, y: 132 },
      frontAnkle: { x: 146, y: 162 },
    },
    arrows: [
      { d: 'M 206 168 L 206 132', headX: 206, headY: 128, headAngleDeg: -90 },
    ],
  },

  // -------------------------------------------------------------------------
  // BENCH-ENABLED UPGRADES (7 unique)
  // -------------------------------------------------------------------------
  bench_flat_db_press: {
    id: 'bench_flat_db_press',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    bench: { kind: 'flat', x1: 72, y1: 134, x2: 200, y2: 134, legX1: 88, legX2: 184, floorY: FLOOR_Y },
    inhaleLabel: 'Lower beside chest',
    exhaleLabel: 'Press over sternum',
    poseA: {
      head: { x: 82, y: 118 },
      shoulder: { x: 110, y: 122 },
      spineMid: { x: 144, y: 122 },
      hip: { x: 178, y: 122 },
      backElbow: { x: 114, y: 86 },
      backHand: { x: 116, y: 50 },
      frontElbow: { x: 108, y: 84 },
      frontHand: { x: 108, y: 48 },
      backKnee: { x: 214, y: 134 },
      backAnkle: { x: 214, y: 184 },
      frontKnee: { x: 222, y: 136 },
      frontAnkle: { x: 224, y: 184 },
    },
    poseB: {
      // Deeper stretch below bench line!
      head: { x: 82, y: 118 },
      shoulder: { x: 110, y: 122 },
      spineMid: { x: 144, y: 120 },
      hip: { x: 178, y: 122 },
      backElbow: { x: 122, y: 142 },
      backHand: { x: 122, y: 108 },
      frontElbow: { x: 114, y: 146 },
      frontHand: { x: 112, y: 110 },
      backKnee: { x: 214, y: 134 },
      backAnkle: { x: 214, y: 184 },
      frontKnee: { x: 222, y: 136 },
      frontAnkle: { x: 224, y: 184 },
    },
    arrows: [
      { d: 'M 86 106 L 86 52', headX: 86, headY: 48, headAngleDeg: -90 },
    ],
  },

  bench_incline_db_press: {
    id: 'bench_incline_db_press',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    bench: {
      kind: 'incline',
      x1: 86,
      y1: 92,
      x2: 162,
      y2: 138,
      seatX1: 162,
      seatY1: 138,
      seatX2: 202,
      seatY2: 134,
      legX1: 106,
      legX2: 186,
      floorY: FLOOR_Y,
    },
    inhaleLabel: 'Lower to upper chest',
    exhaleLabel: 'Press straight up',
    poseA: {
      head: { x: 96, y: 74 },
      shoulder: { x: 118, y: 94 },
      spineMid: { x: 146, y: 114 },
      hip: { x: 176, y: 126 },
      backElbow: { x: 126, y: 58 },
      backHand: { x: 130, y: 24 },
      frontElbow: { x: 120, y: 58 },
      frontHand: { x: 124, y: 22 },
      backKnee: { x: 212, y: 138 },
      backAnkle: { x: 212, y: 184 },
      frontKnee: { x: 220, y: 140 },
      frontAnkle: { x: 222, y: 184 },
    },
    poseB: {
      head: { x: 96, y: 74 },
      shoulder: { x: 118, y: 94 },
      spineMid: { x: 146, y: 114 },
      hip: { x: 176, y: 126 },
      backElbow: { x: 114, y: 120 },
      backHand: { x: 128, y: 86 },
      frontElbow: { x: 108, y: 124 },
      frontHand: { x: 120, y: 88 },
      backKnee: { x: 212, y: 138 },
      backAnkle: { x: 212, y: 184 },
      frontKnee: { x: 220, y: 140 },
      frontAnkle: { x: 222, y: 184 },
    },
    arrows: [
      { d: 'M 152 84 L 152 28', headX: 152, headY: 24, headAngleDeg: -90 },
    ],
  },

  bench_chest_supported_row: {
    id: 'bench_chest_supported_row',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    bench: {
      kind: 'incline',
      x1: 204,
      y1: 90,
      x2: 132,
      y2: 138,
      seatX1: 132,
      seatY1: 138,
      seatX2: 100,
      seatY2: 138,
      legX1: 120,
      legX2: 188,
      floorY: FLOOR_Y,
    },
    inhaleLabel: 'Reach arms down',
    exhaleLabel: 'Drive elbows back',
    poseA: {
      // Chest-down on incline pad, elbows pulled high
      head: { x: 216, y: 74 },
      shoulder: { x: 194, y: 86 },
      spineMid: { x: 162, y: 106 },
      hip: { x: 132, y: 126 },
      backElbow: { x: 160, y: 72 },
      backHand: { x: 164, y: 102 },
      frontElbow: { x: 154, y: 76 },
      frontHand: { x: 160, y: 106 },
      backKnee: { x: 108, y: 154 },
      backAnkle: { x: 96, y: 184 },
      frontKnee: { x: 118, y: 154 },
      frontAnkle: { x: 106, y: 184 },
    },
    poseB: {
      // Arms hanging straight below incline bench
      head: { x: 216, y: 74 },
      shoulder: { x: 194, y: 86 },
      spineMid: { x: 162, y: 106 },
      hip: { x: 132, y: 126 },
      backElbow: { x: 194, y: 122 },
      backHand: { x: 194, y: 154 },
      frontElbow: { x: 188, y: 124 },
      frontHand: { x: 188, y: 158 },
      backKnee: { x: 108, y: 154 },
      backAnkle: { x: 96, y: 184 },
      frontKnee: { x: 118, y: 154 },
      frontAnkle: { x: 106, y: 184 },
    },
    arrows: [
      { d: 'M 212 154 L 178 96', headX: 176, headY: 92, headAngleDeg: -120 },
    ],
  },

  bench_db_pullover: {
    id: 'bench_db_pullover',
    mat: false,
    dumbbellMode: 'single_front',
    dumbbellAngleDeg: 90,
    bench: { kind: 'flat', x1: 96, y1: 134, x2: 208, y2: 134, legX1: 110, legX2: 194, floorY: FLOOR_Y },
    inhaleLabel: 'Deep stretch past bench',
    exhaleLabel: 'Pull over chest',
    poseA: {
      head: { x: 102, y: 118 },
      shoulder: { x: 128, y: 122 },
      spineMid: { x: 160, y: 122 },
      hip: { x: 192, y: 122 },
      backElbow: { x: 134, y: 82 },
      backHand: { x: 136, y: 46 },
      frontElbow: { x: 132, y: 82 },
      frontHand: { x: 134, y: 44 },
      backKnee: { x: 222, y: 134 },
      backAnkle: { x: 224, y: 184 },
      frontKnee: { x: 230, y: 136 },
      frontAnkle: { x: 232, y: 184 },
    },
    poseB: {
      // Deeper lat arc behind bench head edge
      head: { x: 102, y: 118 },
      shoulder: { x: 128, y: 122 },
      spineMid: { x: 160, y: 120 },
      hip: { x: 192, y: 122 },
      backElbow: { x: 88, y: 126 },
      backHand: { x: 56, y: 134 },
      frontElbow: { x: 86, y: 124 },
      frontHand: { x: 54, y: 132 },
      backKnee: { x: 222, y: 134 },
      backAnkle: { x: 224, y: 184 },
      frontKnee: { x: 230, y: 136 },
      frontAnkle: { x: 232, y: 184 },
    },
    arrows: [
      { d: 'M 60 114 A 74 74 0 0 1 124 44', headX: 128, headY: 44, headAngleDeg: 0 },
    ],
  },

  bench_bulgarian_split_squat: {
    id: 'bench_bulgarian_split_squat',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    canMirrorSide: true,
    bench: { kind: 'flat', x1: 42, y1: 140, x2: 112, y2: 140, legX1: 54, legX2: 98, floorY: FLOOR_Y },
    inhaleLabel: 'Lower back knee down',
    exhaleLabel: 'Drive front foot up',
    poseA: {
      // Top of split squat with rear foot resting on bench
      head: { x: 174, y: 40 },
      shoulder: { x: 170, y: 66 },
      spineMid: { x: 164, y: 92 },
      hip: { x: 158, y: 118 },
      backElbow: { x: 174, y: 96 },
      backHand: { x: 176, y: 124 },
      frontElbow: { x: 162, y: 98 },
      frontHand: { x: 162, y: 126 },
      backKnee: { x: 128, y: 138 },
      backAnkle: { x: 96, y: 136 },
      frontKnee: { x: 186, y: 150 },
      frontAnkle: { x: 196, y: 184 },
    },
    poseB: {
      // Deep Bulgarian bottom
      head: { x: 178, y: 68 },
      shoulder: { x: 170, y: 92 },
      spineMid: { x: 156, y: 118 },
      hip: { x: 144, y: 142 },
      backElbow: { x: 176, y: 120 },
      backHand: { x: 176, y: 148 },
      frontElbow: { x: 160, y: 122 },
      frontHand: { x: 160, y: 150 },
      backKnee: { x: 126, y: 170 },
      backAnkle: { x: 94, y: 136 },
      frontKnee: { x: 196, y: 144 },
      frontAnkle: { x: 196, y: 184 },
    },
    arrows: [
      { d: 'M 218 98 L 218 142', headX: 218, headY: 146, headAngleDeg: 90 },
    ],
  },

  bench_db_hip_thrust: {
    id: 'bench_db_hip_thrust',
    mat: false,
    dumbbellMode: 'single_hip',
    dumbbellAngleDeg: 0,
    bench: { kind: 'flat', x1: 42, y1: 128, x2: 112, y2: 128, legX1: 52, legX2: 98, floorY: FLOOR_Y },
    inhaleLabel: 'Lower hips softly',
    exhaleLabel: 'Flat tabletop • No clench',
    poseA: {
      // Top flat tabletop thrust, upper back on bench edge
      head: { x: 98, y: 98 },
      shoulder: { x: 114, y: 118 },
      spineMid: { x: 144, y: 118 },
      hip: { x: 174, y: 118 },
      backElbow: { x: 140, y: 110 },
      backHand: { x: 170, y: 118 },
      frontElbow: { x: 146, y: 114 },
      frontHand: { x: 176, y: 118 },
      backKnee: { x: 218, y: 118 },
      backAnkle: { x: 222, y: 184 },
      frontKnee: { x: 226, y: 118 },
      frontAnkle: { x: 230, y: 184 },
    },
    poseB: {
      // Bottom lowered toward floor
      head: { x: 100, y: 104 },
      shoulder: { x: 114, y: 124 },
      spineMid: { x: 142, y: 148 },
      hip: { x: 170, y: 168 },
      backElbow: { x: 138, y: 144 },
      backHand: { x: 168, y: 162 },
      frontElbow: { x: 144, y: 150 },
      frontHand: { x: 174, y: 164 },
      backKnee: { x: 216, y: 126 },
      backAnkle: { x: 222, y: 184 },
      frontKnee: { x: 224, y: 124 },
      frontAnkle: { x: 230, y: 184 },
    },
    arrows: [
      { d: 'M 172 156 L 172 104', headX: 172, headY: 100, headAngleDeg: -90 },
    ],
  },

  bench_seated_db_ohp: {
    id: 'bench_seated_db_ohp',
    mat: false,
    dumbbellMode: 'dual',
    dumbbellAngleDeg: 0,
    bench: {
      kind: 'upright',
      x1: 126,
      y1: 68,
      x2: 142,
      y2: 138,
      seatX1: 142,
      seatY1: 138,
      seatX2: 188,
      seatY2: 134,
      legX1: 136,
      legX2: 178,
      floorY: FLOOR_Y,
    },
    inhaleLabel: 'Lower to shoulder line',
    exhaleLabel: 'Press overhead supported',
    poseA: {
      head: { x: 146, y: 50 },
      shoulder: { x: 146, y: 76 },
      spineMid: { x: 150, y: 102 },
      hip: { x: 158, y: 126 },
      backElbow: { x: 156, y: 42 },
      backHand: { x: 160, y: 16 },
      frontElbow: { x: 142, y: 42 },
      frontHand: { x: 144, y: 14 },
      backKnee: { x: 202, y: 136 },
      backAnkle: { x: 204, y: 184 },
      frontKnee: { x: 210, y: 138 },
      frontAnkle: { x: 212, y: 184 },
    },
    poseB: {
      head: { x: 146, y: 50 },
      shoulder: { x: 146, y: 76 },
      spineMid: { x: 150, y: 102 },
      hip: { x: 158, y: 126 },
      backElbow: { x: 172, y: 84 },
      backHand: { x: 164, y: 54 },
      frontElbow: { x: 162, y: 86 },
      frontHand: { x: 154, y: 56 },
      backKnee: { x: 202, y: 136 },
      backAnkle: { x: 204, y: 184 },
      frontKnee: { x: 210, y: 138 },
      frontAnkle: { x: 212, y: 184 },
    },
    arrows: [
      { d: 'M 192 56 L 192 18', headX: 192, headY: 14, headAngleDeg: -90 },
    ],
  },

  // -------------------------------------------------------------------------
  // PULL-UP STAND / BAR UPGRADES (2 unique)
  // -------------------------------------------------------------------------
  pullup_chinup: {
    id: 'pullup_chinup',
    mat: false,
    dumbbellMode: 'pullup_optional',
    pullUpBar: { leftX: 108, rightX: 212, barY: 32, floorY: FLOOR_Y },
    inhaleLabel: 'Lower slowly to hang',
    exhaleLabel: 'Pull collarbone to bar',
    poseA: {
      // Top pulled up (chin over bar)
      head: { x: 160, y: 26 },
      shoulder: { x: 160, y: 52 },
      spineMid: { x: 160, y: 78 },
      hip: { x: 160, y: 104 },
      backElbow: { x: 196, y: 66 },
      backHand: { x: 186, y: 32 },
      frontElbow: { x: 124, y: 66 },
      frontHand: { x: 134, y: 32 },
      backKnee: { x: 168, y: 136 },
      backAnkle: { x: 170, y: 164 },
      frontKnee: { x: 152, y: 136 },
      frontAnkle: { x: 150, y: 164 },
    },
    poseB: {
      // Active dead hang
      head: { x: 160, y: 64 },
      shoulder: { x: 160, y: 88 },
      spineMid: { x: 160, y: 112 },
      hip: { x: 160, y: 136 },
      backElbow: { x: 182, y: 62 },
      backHand: { x: 186, y: 32 },
      frontElbow: { x: 138, y: 62 },
      frontHand: { x: 134, y: 32 },
      backKnee: { x: 168, y: 162 },
      backAnkle: { x: 168, y: 180 },
      frontKnee: { x: 152, y: 162 },
      frontAnkle: { x: 152, y: 180 },
    },
    arrows: [
      { d: 'M 230 112 L 230 50', headX: 230, headY: 46, headAngleDeg: -90 },
    ],
  },

  pullup_hanging_knee_raise: {
    id: 'pullup_hanging_knee_raise',
    mat: false,
    dumbbellMode: 'none',
    pullUpBar: { leftX: 116, rightX: 204, barY: 28, floorY: FLOOR_Y },
    inhaleLabel: 'Lower legs softly',
    exhaleLabel: 'Curl knees upward',
    poseA: {
      // Hanging knee tuck (top exhale position)
      head: { x: 154, y: 60 },
      shoulder: { x: 156, y: 84 },
      spineMid: { x: 152, y: 108 },
      hip: { x: 160, y: 128 },
      backElbow: { x: 160, y: 58 },
      backHand: { x: 164, y: 28 },
      frontElbow: { x: 150, y: 58 },
      frontHand: { x: 152, y: 28 },
      backKnee: { x: 196, y: 102 },
      backAnkle: { x: 184, y: 130 },
      frontKnee: { x: 202, y: 104 },
      frontAnkle: { x: 190, y: 132 },
    },
    poseB: {
      // Calm decompression hang legs down
      head: { x: 156, y: 60 },
      shoulder: { x: 156, y: 84 },
      spineMid: { x: 156, y: 108 },
      hip: { x: 156, y: 132 },
      backElbow: { x: 160, y: 58 },
      backHand: { x: 164, y: 28 },
      frontElbow: { x: 150, y: 58 },
      frontHand: { x: 152, y: 28 },
      backKnee: { x: 162, y: 158 },
      backAnkle: { x: 160, y: 182 },
      frontKnee: { x: 154, y: 158 },
      frontAnkle: { x: 152, y: 182 },
    },
    arrows: [
      { d: 'M 218 164 C 228 136, 224 114, 212 96', headX: 210, headY: 92, headAngleDeg: -120 },
    ],
  },
};

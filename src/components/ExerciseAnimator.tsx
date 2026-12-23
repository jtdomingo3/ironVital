import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';
import { UNIVERSAL_BREATH_CUE } from '../data/exercises';
import { useTheme } from '../theme/ThemeContext';
import { PoseId, TempoSpec } from '../types';
import { EXERCISE_POSES } from './exercisePoses';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

export interface ExerciseAnimatorProps {
  poseId: PoseId;
  tempo?: TempoSpec;
  side?: 'both' | 'left' | 'right';
  isPlaying?: boolean;
  height?: number;
  showBreathPill?: boolean;
  showUniversalCue?: boolean;
  compact?: boolean;
}

const lerp = (a: number, b: number, t: number) => {
  'worklet';
  return a + (b - a) * t;
};

/**
 * 60 FPS UI-thread vector animator using react-native-svg + react-native-reanimated v3.
 * Renders dynamic tracking dumbbells, yoga mat, sturdy chair, flat/incline/upright bench,
 * pull-up bar frame, directional motion arrows, unilateral LEFT/RIGHT mirroring, and
 * synchronized INHALE (Lower) / EXHALE (Lift) phase badges.
 */
export const ExerciseAnimator: React.FC<ExerciseAnimatorProps> = ({
  poseId,
  tempo = { eccentricSec: 3, pauseSec: 1, concentricSec: 1, label: '3-1-1' },
  side = 'both',
  isPlaying = true,
  height = 220,
  showBreathPill = true,
  showUniversalCue = false,
  compact = false,
}) => {
  const { theme } = useTheme();
  const config = EXERCISE_POSES[poseId];
  const { poseA, poseB } = config;

  // motion: 0 = poseA (top / start), 1 = poseB (bottom / lowered / stretched)
  const motion = useSharedValue(0);
  const arrowPulse = useSharedValue(0);

  // Sync JS breath pill smoothly with tempo cycle (lightweight timer only for text pill)
  const [phaseKind, setPhaseKind] = useState<'inhale' | 'pause' | 'exhale'>('inhale');

  useEffect(() => {
    cancelAnimation(motion);
    cancelAnimation(arrowPulse);

    if (!isPlaying) return;

    const eccMs = Math.max(1.2, tempo.eccentricSec) * 1000;
    const pauseMs = Math.max(0, tempo.pauseSec) * 1000;
    const conMs = Math.max(0.9, tempo.concentricSec) * 1000;

    motion.value = 0;
    motion.value = withRepeat(
      withSequence(
        withTiming(1, { duration: eccMs, easing: Easing.inOut(Easing.quad) }),
        pauseMs > 0
          ? withDelay(pauseMs, withTiming(0, { duration: conMs, easing: Easing.inOut(Easing.cubic) }))
          : withTiming(0, { duration: conMs, easing: Easing.inOut(Easing.cubic) })
      ),
      -1,
      false
    );

    arrowPulse.value = 0;
    arrowPulse.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
      -1,
      true
    );

    if (!showBreathPill) return;

    const cycleMs = eccMs + pauseMs + conMs;
    const startedAt = Date.now();
    const tickId = setInterval(() => {
      const pos = (Date.now() - startedAt) % cycleMs;
      if (pos < eccMs) {
        setPhaseKind('inhale');
      } else if (pos < eccMs + pauseMs) {
        setPhaseKind('pause');
      } else {
        setPhaseKind('exhale');
      }
    }, 150);

    return () => {
      clearInterval(tickId);
      cancelAnimation(motion);
      cancelAnimation(arrowPulse);
    };
  }, [isPlaying, poseId, tempo.eccentricSec, tempo.pauseSec, tempo.concentricSec, showBreathPill, motion, arrowPulse]);

  // Body & Limbs animated props
  const headProps = useAnimatedProps(() => ({
    cx: lerp(poseA.head.x, poseB.head.x, motion.value),
    cy: lerp(poseA.head.y, poseB.head.y, motion.value),
  }));

  const neckProps = useAnimatedProps(() => ({
    x1: lerp(poseA.head.x, poseB.head.x, motion.value),
    y1: lerp(poseA.head.y, poseB.head.y, motion.value),
    x2: lerp(poseA.shoulder.x, poseB.shoulder.x, motion.value),
    y2: lerp(poseA.shoulder.y, poseB.shoulder.y, motion.value),
  }));

  const torsoProps = useAnimatedProps(() => {
    const sx = lerp(poseA.shoulder.x, poseB.shoulder.x, motion.value);
    const sy = lerp(poseA.shoulder.y, poseB.shoulder.y, motion.value);
    const mx = lerp(poseA.spineMid.x, poseB.spineMid.x, motion.value);
    const my = lerp(poseA.spineMid.y, poseB.spineMid.y, motion.value);
    const hx = lerp(poseA.hip.x, poseB.hip.x, motion.value);
    const hy = lerp(poseA.hip.y, poseB.hip.y, motion.value);
    return { d: `M ${sx} ${sy} Q ${mx} ${my} ${hx} ${hy}` };
  });

  const backUpperArmProps = useAnimatedProps(() => ({
    x1: lerp(poseA.shoulder.x, poseB.shoulder.x, motion.value),
    y1: lerp(poseA.shoulder.y, poseB.shoulder.y, motion.value),
    x2: lerp(poseA.backElbow.x, poseB.backElbow.x, motion.value),
    y2: lerp(poseA.backElbow.y, poseB.backElbow.y, motion.value),
  }));
  const backLowerArmProps = useAnimatedProps(() => ({
    x1: lerp(poseA.backElbow.x, poseB.backElbow.x, motion.value),
    y1: lerp(poseA.backElbow.y, poseB.backElbow.y, motion.value),
    x2: lerp(poseA.backHand.x, poseB.backHand.x, motion.value),
    y2: lerp(poseA.backHand.y, poseB.backHand.y, motion.value),
  }));

  const frontUpperArmProps = useAnimatedProps(() => ({
    x1: lerp(poseA.shoulder.x, poseB.shoulder.x, motion.value),
    y1: lerp(poseA.shoulder.y, poseB.shoulder.y, motion.value),
    x2: lerp(poseA.frontElbow.x, poseB.frontElbow.x, motion.value),
    y2: lerp(poseA.frontElbow.y, poseB.frontElbow.y, motion.value),
  }));
  const frontLowerArmProps = useAnimatedProps(() => ({
    x1: lerp(poseA.frontElbow.x, poseB.frontElbow.x, motion.value),
    y1: lerp(poseA.frontElbow.y, poseB.frontElbow.y, motion.value),
    x2: lerp(poseA.frontHand.x, poseB.frontHand.x, motion.value),
    y2: lerp(poseA.frontHand.y, poseB.frontHand.y, motion.value),
  }));

  const backThighProps = useAnimatedProps(() => ({
    x1: lerp(poseA.hip.x, poseB.hip.x, motion.value),
    y1: lerp(poseA.hip.y, poseB.hip.y, motion.value),
    x2: lerp(poseA.backKnee.x, poseB.backKnee.x, motion.value),
    y2: lerp(poseA.backKnee.y, poseB.backKnee.y, motion.value),
  }));
  const backShinProps = useAnimatedProps(() => ({
    x1: lerp(poseA.backKnee.x, poseB.backKnee.x, motion.value),
    y1: lerp(poseA.backKnee.y, poseB.backKnee.y, motion.value),
    x2: lerp(poseA.backAnkle.x, poseB.backAnkle.x, motion.value),
    y2: lerp(poseA.backAnkle.y, poseB.backAnkle.y, motion.value),
  }));

  const frontThighProps = useAnimatedProps(() => ({
    x1: lerp(poseA.hip.x, poseB.hip.x, motion.value),
    y1: lerp(poseA.hip.y, poseB.hip.y, motion.value),
    x2: lerp(poseA.frontKnee.x, poseB.frontKnee.x, motion.value),
    y2: lerp(poseA.frontKnee.y, poseB.frontKnee.y, motion.value),
  }));
  const frontShinProps = useAnimatedProps(() => ({
    x1: lerp(poseA.frontKnee.x, poseB.frontKnee.x, motion.value),
    y1: lerp(poseA.frontKnee.y, poseB.frontKnee.y, motion.value),
    x2: lerp(poseA.frontAnkle.x, poseB.frontAnkle.x, motion.value),
    y2: lerp(poseA.frontAnkle.y, poseB.frontAnkle.y, motion.value),
  }));

  const hipDotProps = useAnimatedProps(() => ({
    cx: lerp(poseA.hip.x, poseB.hip.x, motion.value),
    cy: lerp(poseA.hip.y, poseB.hip.y, motion.value),
  }));

  // Tracking Dumbbells (Front, Back, or Hip)
  const vertical = config.dumbbellAngleDeg === 90;
  const frontDbCenter = (m: number) => {
    'worklet';
    if (config.dumbbellMode === 'single_hip') {
      return {
        cx: lerp(poseA.hip.x, poseB.hip.x, m),
        cy: lerp(poseA.hip.y, poseB.hip.y, m) - 6,
      };
    }
    return {
      cx: lerp(poseA.frontHand.x, poseB.frontHand.x, m),
      cy: lerp(poseA.frontHand.y, poseB.frontHand.y, m),
    };
  };

  const frontDbBarProps = useAnimatedProps(() => {
    const { cx, cy } = frontDbCenter(motion.value);
    return vertical
      ? { x: cx - 2.5, y: cy - 11, width: 5, height: 22 }
      : { x: cx - 11, y: cy - 2.5, width: 22, height: 5 };
  });
  const frontDbPlateAProps = useAnimatedProps(() => {
    const { cx, cy } = frontDbCenter(motion.value);
    return vertical
      ? { x: cx - 8.5, y: cy - 14, width: 17, height: 6.5 }
      : { x: cx - 14, y: cy - 8.5, width: 6.5, height: 17 };
  });
  const frontDbPlateBProps = useAnimatedProps(() => {
    const { cx, cy } = frontDbCenter(motion.value);
    return vertical
      ? { x: cx - 8.5, y: cy + 7.5, width: 17, height: 6.5 }
      : { x: cx + 7.5, y: cy - 8.5, width: 6.5, height: 17 };
  });

  const backDbBarProps = useAnimatedProps(() => {
    const cx = lerp(poseA.backHand.x, poseB.backHand.x, motion.value);
    const cy = lerp(poseA.backHand.y, poseB.backHand.y, motion.value);
    return vertical
      ? { x: cx - 2, y: cy - 9.5, width: 4, height: 19 }
      : { x: cx - 9.5, y: cy - 2, width: 19, height: 4 };
  });
  const backDbPlateAProps = useAnimatedProps(() => {
    const cx = lerp(poseA.backHand.x, poseB.backHand.x, motion.value);
    const cy = lerp(poseA.backHand.y, poseB.backHand.y, motion.value);
    return vertical
      ? { x: cx - 7, y: cy - 12, width: 14, height: 5.5 }
      : { x: cx - 12, y: cy - 7, width: 5.5, height: 14 };
  });
  const backDbPlateBProps = useAnimatedProps(() => {
    const cx = lerp(poseA.backHand.x, poseB.backHand.x, motion.value);
    const cy = lerp(poseA.backHand.y, poseB.backHand.y, motion.value);
    return vertical
      ? { x: cx - 7, y: cy + 6.5, width: 14, height: 5.5 }
      : { x: cx + 6.5, y: cy - 7, width: 5.5, height: 14 };
  });

  const arrowOpacityProps = useAnimatedProps(() => ({
    opacity: interpolate(arrowPulse.value, [0, 1], [0.42, 0.98]),
  }));

  const shouldMirror = side === 'right' && Boolean(config.canMirrorSide);
  const showSideBadge = side === 'left' || side === 'right';
  const showFrontDb =
    config.dumbbellMode === 'dual' ||
    config.dumbbellMode === 'single_front' ||
    config.dumbbellMode === 'single_hip' ||
    config.dumbbellMode === 'single_front_side';
  const showBackDb = config.dumbbellMode === 'dual';

  const pillText =
    phaseKind === 'inhale'
      ? `INHALE (Lower) • ${config.inhaleLabel}`
      : phaseKind === 'pause'
      ? 'CONTROL • No Breath-Hold'
      : `EXHALE (Lift) • ${config.exhaleLabel}`;

  const pillBg =
    phaseKind === 'exhale'
      ? theme.colors.accentSoft
      : phaseKind === 'inhale'
      ? theme.colors.surfaceEmerald
      : theme.colors.surfaceElevated;
  const pillColor =
    phaseKind === 'exhale'
      ? theme.colors.accentBright
      : phaseKind === 'inhale'
      ? theme.colors.primaryLight
      : theme.colors.textSecondary;

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: theme.colors.surfaceSoft,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          paddingTop: compact ? 6 : 10,
          paddingBottom: compact ? 6 : 10,
        },
      ]}
    >
      {showSideBadge && (
        <View
          style={[
            styles.sideBadge,
            {
              backgroundColor:
                side === 'left' ? theme.colors.primary : theme.colors.accent,
            },
          ]}
        >
          <Text
            style={[
              styles.sideBadgeText,
              {
                color:
                  side === 'left'
                    ? theme.colors.textOnPrimary
                    : theme.colors.textOnAccent,
              },
            ]}
          >
            {side === 'left' ? 'LEFT SIDE' : 'RIGHT SIDE'}
          </Text>
        </View>
      )}

      {/* Tempo tag top-right */}
      {!compact && (
        <View
          style={[
            styles.tempoBadge,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Text style={[styles.tempoText, { color: theme.colors.textSecondary }]}>
            {tempo.label}
          </Text>
        </View>
      )}

      <Svg width="100%" height={height} viewBox="0 0 320 205">
        {/* Background athletic focus circle */}
        <Circle
          cx="160"
          cy="108"
          r="90"
          fill={theme.colors.surfaceEmerald}
          opacity={theme.isDark ? 0.45 : 0.65}
        />

        {/* Floor line */}
        <Line
          x1="22"
          y1="186"
          x2="298"
          y2="186"
          stroke={theme.colors.borderStrong}
          strokeWidth="2"
        />

        <G transform={shouldMirror ? 'translate(320, 0) scale(-1, 1)' : undefined}>
          {/* Yoga Mat */}
          {config.mat && (
            <Rect
              x="28"
              y="180"
              width="264"
              height="7"
              rx="3.5"
              fill={theme.colors.mat}
              stroke={theme.colors.matEdge}
              strokeWidth="1.2"
            />
          )}

          {/* Sturdy Chair Prop */}
          {config.chair && (
            <G stroke={theme.colors.propMetal} strokeWidth="3.5" strokeLinecap="round">
              <Line
                x1={config.chair.x}
                y1={config.chair.topY}
                x2={config.chair.x}
                y2={config.chair.floorY}
              />
              <Line
                x1={config.chair.x}
                y1={config.chair.seatY}
                x2={config.chair.x + config.chair.width}
                y2={config.chair.seatY}
                strokeWidth="4.5"
              />
              <Line
                x1={config.chair.x + config.chair.width - 4}
                y1={config.chair.seatY}
                x2={config.chair.x + config.chair.width - 4}
                y2={config.chair.floorY}
              />
              <Line
                x1={config.chair.x}
                y1={config.chair.seatY + 26}
                x2={config.chair.x + config.chair.width - 4}
                y2={config.chair.seatY + 26}
                strokeWidth="2"
              />
            </G>
          )}

          {/* Flat / Incline / Upright Weight Bench Prop */}
          {config.bench && (
            <G>
              {/* Frame legs */}
              <Line
                x1={config.bench.legX1}
                y1={config.bench.kind === 'flat' ? config.bench.y1 : config.bench.y2}
                x2={config.bench.legX1}
                y2={config.bench.floorY}
                stroke={theme.colors.propMetal}
                strokeWidth="5"
                strokeLinecap="round"
              />
              <Line
                x1={config.bench.legX2}
                y1={config.bench.kind === 'flat' ? config.bench.y2 : config.bench.seatY2 ?? config.bench.y2}
                x2={config.bench.legX2}
                y2={config.bench.floorY}
                stroke={theme.colors.propMetal}
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Floor stabilizers */}
              <Line
                x1={config.bench.legX1 - 12}
                y1={config.bench.floorY - 1}
                x2={config.bench.legX1 + 12}
                y2={config.bench.floorY - 1}
                stroke={theme.colors.propMetalDark}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <Line
                x1={config.bench.legX2 - 12}
                y1={config.bench.floorY - 1}
                x2={config.bench.legX2 + 12}
                y2={config.bench.floorY - 1}
                stroke={theme.colors.propMetalDark}
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Backrest / Main Pad */}
              <Line
                x1={config.bench.x1}
                y1={config.bench.y1}
                x2={config.bench.x2}
                y2={config.bench.y2}
                stroke={theme.colors.propBench}
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Subtle emerald trim along top of bench */}
              <Line
                x1={config.bench.x1}
                y1={config.bench.y1 - 4}
                x2={config.bench.x2}
                y2={config.bench.y2 - 4}
                stroke={theme.colors.primaryLight}
                strokeWidth="2"
                opacity={0.45}
                strokeLinecap="round"
              />
              {/* Seat cushion for incline/upright benches */}
              {config.bench.seatX1 !== undefined &&
                config.bench.seatY1 !== undefined &&
                config.bench.seatX2 !== undefined &&
                config.bench.seatY2 !== undefined && (
                  <Line
                    x1={config.bench.seatX1}
                    y1={config.bench.seatY1}
                    x2={config.bench.seatX2}
                    y2={config.bench.seatY2}
                    stroke={theme.colors.propBench}
                    strokeWidth="11"
                    strokeLinecap="round"
                  />
                )}
            </G>
          )}

          {/* Pull-Up Stand / Bar Frame Prop */}
          {config.pullUpBar && (
            <G stroke={theme.colors.propMetal} strokeLinecap="round">
              <Line
                x1={config.pullUpBar.leftX}
                y1={config.pullUpBar.barY - 6}
                x2={config.pullUpBar.leftX}
                y2={config.pullUpBar.floorY}
                strokeWidth="5"
              />
              <Line
                x1={config.pullUpBar.rightX}
                y1={config.pullUpBar.barY - 6}
                x2={config.pullUpBar.rightX}
                y2={config.pullUpBar.floorY}
                strokeWidth="5"
              />
              {/* Top crossbar */}
              <Line
                x1={config.pullUpBar.leftX - 8}
                y1={config.pullUpBar.barY}
                x2={config.pullUpBar.rightX + 8}
                y2={config.pullUpBar.barY}
                stroke={theme.colors.accent}
                strokeWidth="6"
              />
              {/* Base feet */}
              <Line
                x1={config.pullUpBar.leftX - 18}
                y1={config.pullUpBar.floorY - 1}
                x2={config.pullUpBar.leftX + 18}
                y2={config.pullUpBar.floorY - 1}
                strokeWidth="4.5"
              />
              <Line
                x1={config.pullUpBar.rightX - 18}
                y1={config.pullUpBar.floorY - 1}
                x2={config.pullUpBar.rightX + 18}
                y2={config.pullUpBar.floorY - 1}
                strokeWidth="4.5"
              />
            </G>
          )}

          {/* BACK LIMBS */}
          <AnimatedLine
            stroke={theme.colors.figureLimbBack}
            strokeWidth="11.5"
            strokeLinecap="round"
            animatedProps={backThighProps}
          />
          <AnimatedLine
            stroke={theme.colors.figureLimbBack}
            strokeWidth="9.5"
            strokeLinecap="round"
            animatedProps={backShinProps}
          />
          <AnimatedLine
            stroke={theme.colors.figureLimbBack}
            strokeWidth="9"
            strokeLinecap="round"
            animatedProps={backUpperArmProps}
          />
          <AnimatedLine
            stroke={theme.colors.figureLimbBack}
            strokeWidth="8"
            strokeLinecap="round"
            animatedProps={backLowerArmProps}
          />

          {/* BACK DUMBBELL */}
          {showBackDb && (
            <G opacity={0.82}>
              <AnimatedRect rx="1.5" fill={theme.colors.propMetalDark} animatedProps={backDbBarProps} />
              <AnimatedRect rx="2" fill={theme.colors.accent} animatedProps={backDbPlateAProps} />
              <AnimatedRect rx="2" fill={theme.colors.accent} animatedProps={backDbPlateBProps} />
            </G>
          )}

          {/* TORSO & NECK */}
          <AnimatedLine
            stroke={theme.colors.figureBody}
            strokeWidth="10.5"
            strokeLinecap="round"
            animatedProps={neckProps}
          />
          <AnimatedPath
            fill="none"
            stroke={theme.colors.figureBody}
            strokeWidth="19"
            strokeLinecap="round"
            animatedProps={torsoProps}
          />

          {/* FRONT LIMBS */}
          <AnimatedLine
            stroke={theme.colors.figureBody}
            strokeWidth="12"
            strokeLinecap="round"
            animatedProps={frontThighProps}
          />
          <AnimatedLine
            stroke={theme.colors.figureBody}
            strokeWidth="10"
            strokeLinecap="round"
            animatedProps={frontShinProps}
          />
          <AnimatedLine
            stroke={theme.colors.figureBody}
            strokeWidth="9.5"
            strokeLinecap="round"
            animatedProps={frontUpperArmProps}
          />
          <AnimatedLine
            stroke={theme.colors.figureBody}
            strokeWidth="8.5"
            strokeLinecap="round"
            animatedProps={frontLowerArmProps}
          />

          {/* HEAD */}
          <AnimatedCircle r="14" fill={theme.colors.figureHead} animatedProps={headProps} />

          {/* Hip anchor dot */}
          <AnimatedCircle r="4" fill={theme.colors.figureAccent} animatedProps={hipDotProps} />

          {/* FRONT / SINGLE DUMBBELL */}
          {showFrontDb && (
            <G>
              <AnimatedRect rx="1.8" fill={theme.colors.propMetal} animatedProps={frontDbBarProps} />
              <AnimatedRect rx="2.2" fill={theme.colors.accentBright} animatedProps={frontDbPlateAProps} />
              <AnimatedRect rx="2.2" fill={theme.colors.accentBright} animatedProps={frontDbPlateBProps} />
            </G>
          )}

          {/* Directional Motion Arrows */}
          {config.arrows.map((arrow, idx) => (
            <G key={`arr-${idx}`}>
              <AnimatedPath
                d={arrow.d}
                fill="none"
                stroke={theme.colors.arrow}
                strokeWidth="2.5"
                strokeDasharray="5 4"
                strokeLinecap="round"
                animatedProps={arrowOpacityProps}
              />
              <G transform={`translate(${arrow.headX}, ${arrow.headY}) rotate(${arrow.headAngleDeg})`}>
                <Polygon points="0,0 -7.5,-4.5 -7.5,4.5" fill={theme.colors.arrow} />
              </G>
            </G>
          ))}
        </G>
      </Svg>

      {showBreathPill && (
        <View style={[styles.breathPill, { backgroundColor: pillBg, borderColor: theme.colors.border }]}>
          <View style={[styles.breathDot, { backgroundColor: pillColor }]} />
          <Text style={[styles.breathPillText, { color: pillColor }]} numberOfLines={1}>
            {pillText}
          </Text>
        </View>
      )}

      {showUniversalCue && (
        <Text style={[styles.universalCue, { color: theme.colors.textSecondary }]}>
          {UNIVERSAL_BREATH_CUE}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  sideBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sideBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  tempoBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  tempoText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  breathPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 2,
    marginHorizontal: 12,
  },
  breathDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  breathPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  universalCue: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 14,
  },
});

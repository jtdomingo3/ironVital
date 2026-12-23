import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { HeatmapCell, LiftSeriesPoint, WeeklyMetricPoint } from '../logic/doubleProgression';
import { useTheme } from '../theme/ThemeContext';
import { WeightUnit } from '../types';

/**
 * 12-week workout consistency heatmap (84 days, 12 columns × 7 rows).
 */
export const ConsistencyHeatmap: React.FC<{ cells: HeatmapCell[] }> = ({ cells }) => {
  const { theme } = useTheme();
  const cols = 12;
  const rows = 7;
  const size = 18;
  const gap = 5;
  const width = cols * (size + gap) - gap;
  const height = rows * (size + gap) - gap;

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width="100%" height={height + 4} viewBox={`0 0 ${width} ${height}`}>
        {cells.slice(-84).map((cell, idx) => {
          const col = Math.floor(idx / 7);
          const row = idx % 7;
          const fill =
            cell.count === 0
              ? theme.colors.surfaceSoft
              : cell.workoutType === 'A'
              ? theme.colors.primaryLight
              : theme.colors.accent;
          const stroke = cell.count === 0 ? theme.colors.border : 'none';
          return (
            <Rect
              key={cell.date}
              x={col * (size + gap)}
              y={row * (size + gap)}
              width={size}
              height={size}
              rx={4}
              fill={fill}
              stroke={stroke}
              strokeWidth={1}
              opacity={cell.count === 0 ? 0.9 : 1}
            />
          );
        })}
      </Svg>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: theme.colors.primaryLight }]} />
          <Text style={[styles.legendText, { color: theme.colors.textMuted }]}>Workout A</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: theme.colors.accent }]} />
          <Text style={[styles.legendText, { color: theme.colors.textMuted }]}>Workout B</Text>
        </View>
        <View style={styles.legendItem}>
          <View
            style={[
              styles.swatch,
              {
                backgroundColor: theme.colors.surfaceSoft,
                borderColor: theme.colors.border,
                borderWidth: 1,
              },
            ]}
          />
          <Text style={[styles.legendText, { color: theme.colors.textMuted }]}>Rest / Recovery</Text>
        </View>
      </View>
    </View>
  );
};

export const WeeklyVolumeBarChart: React.FC<{
  points: WeeklyMetricPoint[];
  unit: WeightUnit;
}> = ({ points, unit }) => {
  const { theme } = useTheme();
  const maxVol = Math.max(100, ...points.map((p) => p.volume));
  const w = 310;
  const h = 150;
  const padL = 10;
  const padB = 26;
  const padT = 18;
  const chartH = h - padB - padT;
  const barSlot = (w - padL * 2) / Math.max(1, points.length);
  const barW = Math.max(12, barSlot * 0.56);

  return (
    <View>
      <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
        <Line
          x1={padL}
          y1={h - padB}
          x2={w - padL}
          y2={h - padB}
          stroke={theme.colors.borderStrong}
          strokeWidth="1.2"
        />
        {points.map((p, idx) => {
          const x = padL + idx * barSlot + (barSlot - barW) / 2;
          const barH = p.volume > 0 ? Math.max(4, (p.volume / maxVol) * chartH) : 2;
          const y = h - padB - barH;
          return (
            <React.Fragment key={`${p.weekStart}-${idx}`}>
              <Rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={4}
                fill={p.volume > 0 ? theme.colors.chartVolume : theme.colors.border}
              />
              {p.volume > 0 && (
                <SvgText
                  x={x + barW / 2}
                  y={y - 4}
                  fontSize="8.5"
                  fontWeight="700"
                  fill={theme.colors.textSecondary}
                  textAnchor="middle"
                >
                  {p.volume >= 1000 ? `${(p.volume / 1000).toFixed(1)}k` : `${p.volume}`}
                </SvgText>
              )}
              <SvgText
                x={x + barW / 2}
                y={h - 9}
                fontSize="9"
                fontWeight="600"
                fill={theme.colors.textMuted}
                textAnchor="middle"
              >
                {p.weekLabel}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
      <Text style={[styles.caption, { color: theme.colors.textMuted }]}>
        Weekly total volume ({unit}) • Optimal target: 3 non-consecutive lifting days/wk
      </Text>
    </View>
  );
};

export const LiftProgressionChart: React.FC<{
  points: LiftSeriesPoint[];
  unit: WeightUnit;
}> = ({ points, unit }) => {
  const { theme } = useTheme();
  if (points.length === 0) {
    return (
      <Text style={[styles.empty, { color: theme.colors.textMuted }]}>
        Complete a session containing this movement slot to plot your e1RM & working weight trend.
      </Text>
    );
  }

  const w = 310;
  const h = 152;
  const padL = 34;
  const padR = 14;
  const padT = 18;
  const padB = 26;
  const vals = points.flatMap((p) => [p.weight, p.e1RM]);
  const minVal = Math.max(0, Math.floor(Math.min(...vals) * 0.85));
  const maxVal = Math.max(minVal + 5, Math.ceil(Math.max(...vals) * 1.1));
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const getX = (i: number) =>
    points.length === 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;
  const getY = (v: number) => padT + innerH - ((v - minVal) / (maxVal - minVal)) * innerH;

  const pathRm = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.e1RM)}`)
    .join(' ');
  const pathWt = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.weight)}`)
    .join(' ');

  return (
    <View>
      <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
        {[0, 0.5, 1].map((t) => {
          const val = Math.round(minVal + (maxVal - minVal) * t);
          const y = getY(val);
          return (
            <React.Fragment key={t}>
              <Line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke={theme.colors.border}
                strokeDasharray="3 3"
              />
              <SvgText
                x={padL - 6}
                y={y + 3}
                fontSize="9"
                fill={theme.colors.textMuted}
                textAnchor="end"
              >
                {val}
              </SvgText>
            </React.Fragment>
          );
        })}

        {points.length > 1 && (
          <>
            <Path d={pathRm} fill="none" stroke={theme.colors.chartStrength} strokeWidth="2.5" />
            <Path
              d={pathWt}
              fill="none"
              stroke={theme.colors.primaryLight}
              strokeWidth="2"
              strokeDasharray="4 3"
            />
          </>
        )}

        {points.map((p, i) => (
          <React.Fragment key={p.date}>
            <Circle cx={getX(i)} cy={getY(p.e1RM)} r="4" fill={theme.colors.chartStrength} />
            <Circle cx={getX(i)} cy={getY(p.weight)} r="3.2" fill={theme.colors.primaryLight} />
            {(i === 0 || i === points.length - 1 || points.length <= 5) && (
              <SvgText
                x={getX(i)}
                y={h - 9}
                fontSize="8.5"
                fill={theme.colors.textMuted}
                textAnchor="middle"
              >
                {p.date.slice(5)}
              </SvgText>
            )}
          </React.Fragment>
        ))}
      </Svg>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: theme.colors.chartStrength }]} />
          <Text style={[styles.legendText, { color: theme.colors.textMuted }]}>
            Est. 1RM ({unit})
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: theme.colors.primaryLight }]} />
          <Text style={[styles.legendText, { color: theme.colors.textMuted }]}>
            Working Weight ({unit})
          </Text>
        </View>
      </View>
    </View>
  );
};

/**
 * Dual-metric overlay: Nutrition Pillar Score (0-6) & Sleep Hours vs Strength Index.
 */
export const NutritionStrengthTrendChart: React.FC<{
  points: WeeklyMetricPoint[];
}> = ({ points }) => {
  const { theme } = useTheme();
  const hasData = points.some(
    (p) => p.avgNutritionScore !== null || p.avgSleepHours !== null || p.strengthIndex !== null
  );
  if (!hasData) {
    return (
      <Text style={[styles.empty, { color: theme.colors.textMuted }]}>
        Check off daily nutrition pillars & log workouts to see how sleep and whole foods correlate with strength gains.
      </Text>
    );
  }

  const w = 310;
  const h = 152;
  const padL = 22;
  const padR = 22;
  const padT = 18;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const maxStr = Math.max(10, ...points.map((p) => p.strengthIndex ?? 0));

  const getX = (i: number) =>
    points.length === 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;
  const yNutr = (score: number) => padT + innerH - (Math.min(6, Math.max(0, score)) / 6) * innerH;
  const ySleep = (hrs: number) => padT + innerH - (Math.min(10, Math.max(0, hrs)) / 10) * innerH;
  const yStr = (val: number) => padT + innerH - (Math.max(0, val) / maxStr) * innerH;

  const buildPath = (
    getter: (p: WeeklyMetricPoint) => number | null,
    mapper: (v: number) => number
  ) => {
    const segs: string[] = [];
    let started = false;
    points.forEach((p, i) => {
      const v = getter(p);
      if (v === null) {
        started = false;
        return;
      }
      segs.push(`${started ? 'L' : 'M'} ${getX(i)} ${mapper(v)}`);
      started = true;
    });
    return segs.join(' ');
  };

  return (
    <View>
      <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
        <Line
          x1={padL}
          y1={h - padB}
          x2={w - padR}
          y2={h - padB}
          stroke={theme.colors.borderStrong}
        />
        <Line
          x1={padL}
          y1={padT + innerH / 2}
          x2={w - padR}
          y2={padT + innerH / 2}
          stroke={theme.colors.border}
          strokeDasharray="3 3"
        />

        {/* Bars for Nutrition Pillar Score (0-6) */}
        {points.map((p, i) => {
          if (p.avgNutritionScore === null) return null;
          const x = getX(i) - 6;
          const y = yNutr(p.avgNutritionScore);
          return (
            <Rect
              key={`n-${i}`}
              x={x}
              y={y}
              width={12}
              height={Math.max(2, h - padB - y)}
              rx={3}
              fill={theme.colors.chartNutrition}
              opacity={0.38}
            />
          );
        })}

        {/* Lines for Sleep (hrs/10) & Strength Index */}
        <Path
          d={buildPath((p) => p.avgSleepHours, ySleep)}
          fill="none"
          stroke={theme.colors.chartSleep}
          strokeWidth="2"
        />
        <Path
          d={buildPath((p) => p.strengthIndex, yStr)}
          fill="none"
          stroke={theme.colors.chartStrength}
          strokeWidth="2.5"
        />

        {points.map((p, i) => (
          <React.Fragment key={`lbl-${i}`}>
            {p.avgSleepHours !== null && (
              <Circle cx={getX(i)} cy={ySleep(p.avgSleepHours)} r="3" fill={theme.colors.chartSleep} />
            )}
            {p.strengthIndex !== null && (
              <Circle
                cx={getX(i)}
                cy={yStr(p.strengthIndex)}
                r="3.6"
                fill={theme.colors.chartStrength}
              />
            )}
            <SvgText
              x={getX(i)}
              y={h - 9}
              fontSize="8.5"
              fill={theme.colors.textMuted}
              textAnchor="middle"
            >
              {p.weekLabel}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: theme.colors.chartNutrition, opacity: 0.6 }]} />
          <Text style={[styles.legendText, { color: theme.colors.textMuted }]}>Pillars (/6)</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: theme.colors.chartSleep }]} />
          <Text style={[styles.legendText, { color: theme.colors.textMuted }]}>Sleep (hrs)</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: theme.colors.chartStrength }]} />
          <Text style={[styles.legendText, { color: theme.colors.textMuted }]}>Strength Index</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    marginTop: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
  },
  caption: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
  },
  empty: {
    fontSize: 12.5,
    textAlign: 'center',
    paddingVertical: 20,
    lineHeight: 18,
  },
});

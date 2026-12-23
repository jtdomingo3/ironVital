import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ConsistencyHeatmap,
  LiftProgressionChart,
  NutritionStrengthTrendChart,
  WeeklyVolumeBarChart,
} from '../components/ProgressCharts';
import { Card, Chip, SecondaryButton, SectionHeader } from '../components/ui';
import { useApp } from '../context/AppContext';
import {
  buildConsistencyHeatmap,
  buildSlotProgressionSeries,
  buildWeeklyTrendPoints,
} from '../logic/doubleProgression';
import { resolveExerciseForSlot } from '../logic/equipmentResolver';
import { exportSummaryCsv, exportSummaryPdf } from '../services/exportService';
import { useTheme } from '../theme/ThemeContext';
import { MovementSlot } from '../types';

const TRACKED_SLOTS: { slot: MovementSlot; label: string }[] = [
  { slot: 'horizontal_push_a', label: 'Press A' },
  { slot: 'knee_dominant_a', label: 'Squat' },
  { slot: 'hip_hinge_a', label: 'RDL' },
  { slot: 'horizontal_pull', label: 'Row' },
  { slot: 'vertical_push', label: 'OHP' },
  { slot: 'vertical_pull', label: 'Vert Pull' },
];

export const ProgressScreen: React.FC = () => {
  const { theme } = useTheme();
  const { today, sessions, setLogs, nutritionLogs, equipment, phaseInfo } = useApp();
  const [selectedSlot, setSelectedSlot] = useState<MovementSlot>('horizontal_push_a');
  const [exporting, setExporting] = useState(false);

  const heatmap = useMemo(
    () => buildConsistencyHeatmap(sessions, today, 84),
    [sessions, today]
  );
  const weeklyPoints = useMemo(
    () => buildWeeklyTrendPoints(sessions, setLogs, nutritionLogs, today, 8),
    [sessions, setLogs, nutritionLogs, today]
  );
  const liftSeries = useMemo(
    () => buildSlotProgressionSeries(setLogs, selectedSlot),
    [setLogs, selectedSlot]
  );

  const activeLiftExercise = useMemo(
    () => resolveExerciseForSlot(selectedSlot, equipment),
    [selectedSlot, equipment]
  );

  const totalVolume = sessions.reduce((acc, s) => acc + s.totalVolume, 0);
  const totalPrs = sessions.reduce((acc, s) => acc + s.prsBeaten, 0);

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      await exportSummaryPdf(sessions, setLogs, nutritionLogs, phaseInfo, equipment, today);
    } catch (e) {
      Alert.alert('PDF Export Failed', e instanceof Error ? e.message : 'Unable to export PDF.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await exportSummaryCsv(sessions, setLogs, nutritionLogs, today);
    } catch (e) {
      Alert.alert('CSV Export Failed', e instanceof Error ? e.message : 'Unable to export CSV.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Progress & Trends</Text>
        <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
          Continuous slot tracking across Dumbbell, Bench & Pull-Up upgrades.
        </Text>

        {/* Top KPI Strip */}
        <View style={styles.kpiRow}>
          <Card style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: theme.colors.primaryLight }]}>
              {sessions.length}
            </Text>
            <Text style={[styles.kpiLbl, { color: theme.colors.textMuted }]}>Workouts</Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: theme.colors.text }]}>
              {totalVolume >= 1000 ? `${(totalVolume / 1000).toFixed(1)}k` : Math.round(totalVolume)}
            </Text>
            <Text style={[styles.kpiLbl, { color: theme.colors.textMuted }]}>
              Volume ({equipment.unit})
            </Text>
          </Card>
          <Card style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: theme.colors.accentBright }]}>{totalPrs}</Text>
            <Text style={[styles.kpiLbl, { color: theme.colors.textMuted }]}>PRs Beaten</Text>
          </Card>
        </View>

        {/* Consistency Heatmap */}
        <Card style={{ gap: 10 }}>
          <SectionHeader
            title="12-Week Consistency Heatmap"
            subtitle="Target: 3 non-consecutive lifting days per week"
          />
          <ConsistencyHeatmap cells={heatmap} />
        </Card>

        {/* Weekly Volume Bar Chart */}
        <Card style={{ gap: 8 }}>
          <SectionHeader title="Weekly Lifting Volume" subtitle="Last 8 weeks" />
          <WeeklyVolumeBarChart points={weeklyPoints} unit={equipment.unit} />
        </Card>

        {/* Key Lift Progression Line Chart */}
        <Card style={{ gap: 10 }}>
          <SectionHeader
            title="Key Lift Progression"
            subtitle={`Slot: ${activeLiftExercise.name}`}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {TRACKED_SLOTS.map((s) => (
              <Chip
                key={s.slot}
                label={s.label}
                active={selectedSlot === s.slot}
                tone="amber"
                onPress={() => setSelectedSlot(s.slot)}
              />
            ))}
          </ScrollView>
          <LiftProgressionChart points={liftSeries} unit={equipment.unit} />
        </Card>

        {/* Nutrition & Sleep Adherence vs Strength Trend */}
        <Card style={{ gap: 8 }}>
          <SectionHeader
            title="Nutrition & Sleep vs. Strength"
            subtitle="Watch whole-food pillars & REM sleep fuel lift progress"
          />
          <NutritionStrengthTrendChart points={weeklyPoints} />
        </Card>

        {/* Offline Exports */}
        <Card style={{ gap: 10 }}>
          <SectionHeader
            title="Offline Export"
            subtitle="Share or archive PDF & CSV locally (no cloud sync)"
          />
          <View style={styles.exportRow}>
            <SecondaryButton
              label={exporting ? 'Working...' : 'Export PDF Report'}
              icon="document-text-outline"
              style={{ flex: 1 }}
              onPress={handleExportPdf}
            />
            <SecondaryButton
              label="Export CSV"
              icon="grid-outline"
              style={{ flex: 1 }}
              onPress={handleExportCsv}
            />
          </View>
        </Card>

        {/* Recent History */}
        <Card style={{ gap: 8 }}>
          <SectionHeader title="Recent Sessions" />
          {sessions.length === 0 ? (
            <Text style={[styles.empty, { color: theme.colors.textMuted }]}>
              No sessions completed yet. Start Workout A or B from Today!
            </Text>
          ) : (
            sessions.slice(0, 10).map((s) => (
              <View key={s.id} style={[styles.histRow, { borderTopColor: theme.colors.border }]}>
                <View style={[styles.typeBadge, { backgroundColor: s.workoutType === 'A' ? theme.colors.surfaceEmerald : theme.colors.accentSoft }]}>
                  <Text style={[styles.typeText, { color: s.workoutType === 'A' ? theme.colors.primaryLight : theme.colors.accentBright }]}>
                    {s.workoutType}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.histTitle, { color: theme.colors.text }]}>
                    {s.date} • Week {s.week}
                    {s.isDeload ? ' (Deload)' : ''}
                  </Text>
                  <Text style={[styles.histSub, { color: theme.colors.textMuted }]}>
                    {s.totalSetsCompleted} sets • {Math.round(s.durationSec / 60)} min •{' '}
                    {Math.round(s.totalVolume).toLocaleString()} {s.unit}
                  </Text>
                </View>
                {s.prsBeaten > 0 ? (
                  <Text style={[styles.prBadge, { color: theme.colors.accentBright }]}>
                    {s.prsBeaten} PR
                  </Text>
                ) : null}
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  title: { fontSize: 24, fontWeight: '900', letterSpacing: -0.4 },
  sub: { fontSize: 13, marginTop: -8, lineHeight: 18 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  kpiVal: { fontSize: 22, fontWeight: '900' },
  kpiLbl: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  chipRow: { gap: 8 },
  exportRow: { flexDirection: 'row', gap: 10 },
  empty: { fontSize: 12.5, paddingVertical: 8 },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  typeBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeText: { fontSize: 13, fontWeight: '900' },
  histTitle: { fontSize: 13.5, fontWeight: '800' },
  histSub: { fontSize: 11.5, marginTop: 1 },
  prBadge: { fontSize: 11.5, fontWeight: '900' },
});

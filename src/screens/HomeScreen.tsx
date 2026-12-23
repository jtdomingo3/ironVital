import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BreathBanner,
  Card,
  Chip,
  PrimaryButton,
  ScoreRing,
  SecondaryButton,
  SectionHeader,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import {
  computeNutritionScore,
  NUTRITION_PILLARS,
} from '../data/nutrition';
import { WORKOUT_TEMPLATES } from '../data/workouts';
import { checkRecoveryDayNotice } from '../logic/doubleProgression';
import {
  getEquipmentBadgeLabel,
  resolveWorkoutExercises,
} from '../logic/equipmentResolver';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useTheme } from '../theme/ThemeContext';
import { WorkoutType } from '../types';

export const HomeScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    today,
    settings,
    equipment,
    sessions,
    todayNutrition,
    activeSession,
    phaseInfo,
    updateEquipment,
    saveNutrition,
    discardActiveSession,
  } = useApp();

  const [previewType, setPreviewType] = useState<WorkoutType>(phaseInfo.recommendedWorkoutType);

  useEffect(() => {
    setPreviewType(phaseInfo.recommendedWorkoutType);
  }, [phaseInfo.recommendedWorkoutType]);

  const selectedType = previewType;
  const template = WORKOUT_TEMPLATES[selectedType];
  const resolvedExercises = useMemo(
    () => resolveWorkoutExercises(template, equipment, phaseInfo, settings),
    [template, equipment, phaseInfo, settings]
  );

  const nutritionScore = computeNutritionScore(todayNutrition);
  const recovery = useMemo(
    () => checkRecoveryDayNotice(sessions, today),
    [sessions, today]
  );

  const equipBadge = getEquipmentBadgeLabel(equipment);

  const togglePillar = async (field: (typeof NUTRITION_PILLARS)[number]['logField']) => {
    await saveNutrition({
      ...todayNutrition,
      [field]: !todayNutrition[field],
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.brand, { color: theme.colors.primaryLight }]}>IRONVITAL</Text>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Week {phaseInfo.week} • {phaseInfo.isDeloadWeek ? 'Deload' : `Phase ${phaseInfo.phase}`}
            </Text>
          </View>
          <View
            style={[
              styles.patternPill,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderStrong,
              },
            ]}
          >
            <Ionicons name="calendar-outline" size={13} color={theme.colors.accentBright} />
            <Text style={[styles.patternText, { color: theme.colors.text }]}>
              {phaseInfo.weeklyPattern.join('-')}
            </Text>
          </View>
        </View>

        {/* Crash-recovery Resume Banner */}
        {activeSession ? (
          <Card
            style={[
              styles.bannerCard,
              {
                backgroundColor: theme.colors.accentSoft,
                borderColor: theme.colors.accent,
              },
            ]}
          >
            <View style={styles.bannerHeader}>
              <Ionicons name="play-circle" size={22} color={theme.colors.accentBright} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.bannerTitle, { color: theme.colors.text }]}>
                  Unfinished Workout {activeSession.workoutType}
                </Text>
                <Text style={[styles.bannerSub, { color: theme.colors.textSecondary }]}>
                  {activeSession.completedSets.length} sets saved • Auto-paused safely
                </Text>
              </View>
            </View>
            <View style={styles.bannerBtns}>
              <PrimaryButton
                label="Resume Session"
                icon="play"
                tone="amber"
                style={{ flex: 1, paddingVertical: 10 }}
                onPress={() =>
                  navigation.navigate('WorkoutPlayer', {
                    workoutType: activeSession.workoutType,
                    resume: true,
                  })
                }
              />
              <SecondaryButton
                label="Discard"
                onPress={() => discardActiveSession()}
              />
            </View>
          </Card>
        ) : null}

        {/* Deload or Recovery Day Notice */}
        {phaseInfo.isDeloadWeek ? (
          <View
            style={[
              styles.noticeBar,
              {
                backgroundColor: theme.colors.accentSoft,
                borderColor: theme.colors.accent,
              },
            ]}
          >
            <Ionicons name="battery-charging-outline" size={18} color={theme.colors.accentBright} />
            <Text style={[styles.noticeText, { color: theme.colors.text }]}>
              Automatic Deload Week (60% volume). Keep sets crisp at 3 RIR to protect recovery and testosterone.
            </Text>
          </View>
        ) : recovery.liftedYesterday ? (
          <View
            style={[
              styles.noticeBar,
              {
                backgroundColor: theme.colors.surfaceEmerald,
                borderColor: theme.colors.primaryLight,
              },
            ]}
          >
            <Ionicons name="moon-outline" size={18} color={theme.colors.primaryLight} />
            <Text style={[styles.noticeText, { color: theme.colors.text }]}>
              Recovery day recommended: you lifted yesterday. Space your 3 weekly sessions on non-consecutive days.
            </Text>
          </View>
        ) : null}

        {/* Quick Equipment Status Chips */}
        <View style={styles.equipSection}>
          <Text style={[styles.equipLabel, { color: theme.colors.textMuted }]}>
            ACTIVE SETUP • {equipBadge.toUpperCase()}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            <Chip label="Dumbbells" active icon="barbell-outline" />
            <Chip
              label={equipment.hasBench ? '+ Bench (ON)' : '+ Weight Bench'}
              active={equipment.hasBench}
              tone="amber"
              icon={equipment.hasBench ? 'checkmark-circle' : 'add-circle-outline'}
              onPress={() => updateEquipment({ hasBench: !equipment.hasBench })}
            />
            <Chip
              label={equipment.hasPullUpStand ? '+ Pull-Up (ON)' : '+ Pull-Up Stand'}
              active={equipment.hasPullUpStand}
              tone="amber"
              icon={equipment.hasPullUpStand ? 'checkmark-circle' : 'add-circle-outline'}
              onPress={() => updateEquipment({ hasPullUpStand: !equipment.hasPullUpStand })}
            />
          </ScrollView>
        </View>

        {/* Next Scheduled Session Hero Card */}
        <Card elevated style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.abToggle}>
              {(['A', 'B'] as WorkoutType[]).map((t) => {
                const active = selectedType === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setPreviewType(t)}
                    style={[
                      styles.abBtn,
                      {
                        backgroundColor: active
                          ? theme.colors.primary
                          : theme.colors.surfaceSoft,
                        borderColor: active
                          ? theme.colors.primaryLight
                          : theme.colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.abBtnText,
                        { color: active ? theme.colors.textOnPrimary : theme.colors.textMuted },
                      ]}
                    >
                      Workout {t}
                      {t === phaseInfo.recommendedWorkoutType ? ' ★' : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={[styles.timeBadge, { backgroundColor: theme.colors.surfaceSoft }]}>
              <Ionicons name="time-outline" size={12} color={theme.colors.accentBright} />
              <Text style={[styles.timeText, { color: theme.colors.textSecondary }]}>
                {template.estimatedMinRange}
              </Text>
            </View>
          </View>

          <Text style={[styles.heroTitle, { color: theme.colors.text }]}>{template.title}</Text>
          <Text style={[styles.heroSub, { color: theme.colors.textSecondary }]}>
            {phaseInfo.phaseName} • {phaseInfo.tempo.label} tempo • 1–2 RIR target
          </Text>

          <BreathBanner compact />

          {/* Preview of dynamically resolved exercises */}
          <View style={styles.exerciseList}>
            {resolvedExercises.map((item, idx) => (
              <View
                key={`${item.slot}-${item.exercise.id}`}
                style={[styles.exerciseRow, { borderTopColor: theme.colors.border }]}
              >
                <View style={[styles.indexBadge, { backgroundColor: theme.colors.surfaceSoft }]}>
                  <Text style={[styles.indexText, { color: theme.colors.primaryLight }]}>
                    {idx + 1}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.exName, { color: theme.colors.text }]} numberOfLines={1}>
                    {item.exercise.shortName}
                    {item.exercise.requiresBench ? '  • Bench' : ''}
                    {item.exercise.requiresPullUpStand ? '  • Bar' : ''}
                  </Text>
                  <Text style={[styles.exMeta, { color: theme.colors.textMuted }]}>
                    {item.sets} sets × {item.isTimed ? `${item.durationSec ?? 30}s` : `${item.repMin}–${item.repMax} reps`}
                    {item.exercise.unilateral ? '/side' : ''} • Rest {item.restSec}s
                  </Text>
                </View>
              </View>
            ))}
          </View>

          <PrimaryButton
            label={`Start Workout ${selectedType} (3m Warm-Up + Lift)`}
            icon="play"
            onPress={() => navigation.navigate('WorkoutPlayer', { workoutType: selectedType })}
          />
          <Text style={[styles.handoffNote, { color: theme.colors.textMuted }]}>
            Finish with 1-tap PelviFlow 15-min pelvic relaxation cool-down
          </Text>
        </Card>

        {/* Men's Health Nutrition Score Ring Card */}
        <Card>
          <SectionHeader
            title="Men's Health Nutrition"
            subtitle={`Today's whole-food checklist • Sleep ${todayNutrition.sleepHours}h`}
            right={
              <ScoreRing
                value={nutritionScore}
                max={6}
                size={68}
                strokeWidth={7}
                label="PILLARS"
                color={nutritionScore >= 5 ? theme.colors.primaryLight : theme.colors.accent}
              />
            }
          />
          <View style={styles.pillarGrid}>
            {NUTRITION_PILLARS.map((p) => {
              const checked = Boolean(todayNutrition[p.logField]);
              return (
                <Pressable
                  key={p.key}
                  onPress={() => togglePillar(p.logField)}
                  style={[
                    styles.pillarBtn,
                    {
                      backgroundColor: checked
                        ? theme.colors.surfaceEmerald
                        : theme.colors.surfaceSoft,
                      borderColor: checked ? theme.colors.primaryLight : theme.colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={checked ? theme.colors.primaryLight : theme.colors.textMuted}
                  />
                  <Text
                    style={[
                      styles.pillarBtnText,
                      { color: checked ? theme.colors.text : theme.colors.textSecondary },
                    ]}
                    numberOfLines={1}
                  >
                    {p.shortTitle}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Weekly Snapshot Strip */}
        <View style={styles.statRow}>
          <Card style={styles.statCard}>
            <Text style={[styles.statVal, { color: theme.colors.primaryLight }]}>
              {recovery.weeklySessions}/3
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>Lifts This Wk</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={[styles.statVal, { color: theme.colors.accentBright }]}>
              {sessions.length}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>Total Sessions</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={[styles.statVal, { color: theme.colors.text }]}>
              {equipment.unit.toUpperCase()}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>Unit Step {equipment.incrementStep}</Text>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 30, gap: 14 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2.2,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  patternPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  patternText: { fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  bannerCard: { gap: 12 },
  bannerHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bannerTitle: { fontSize: 15, fontWeight: '800' },
  bannerSub: { fontSize: 12, marginTop: 1 },
  bannerBtns: { flexDirection: 'row', gap: 10 },
  noticeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  noticeText: { flex: 1, fontSize: 12.5, fontWeight: '600', lineHeight: 17 },
  equipSection: { gap: 7 },
  equipLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  chipRow: { gap: 8 },
  heroCard: { gap: 12 },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  abToggle: { flexDirection: 'row', gap: 6 },
  abBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  abBtnText: { fontSize: 12, fontWeight: '800' },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  timeText: { fontSize: 11, fontWeight: '700' },
  heroTitle: { fontSize: 19, fontWeight: '900', letterSpacing: -0.3 },
  heroSub: { fontSize: 12.5, marginTop: -6 },
  exerciseList: { marginTop: 2 },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  indexBadge: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: { fontSize: 12, fontWeight: '900' },
  exName: { fontSize: 14, fontWeight: '700' },
  exMeta: { fontSize: 11.5, marginTop: 1 },
  handoffNote: { fontSize: 11, textAlign: 'center', marginTop: -4 },
  pillarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pillarBtn: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  pillarBtnText: { fontSize: 12.5, fontWeight: '700', flex: 1 },
  statRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  statVal: { fontSize: 20, fontWeight: '900' },
  statLabel: { fontSize: 11, fontWeight: '600', marginTop: 2, textAlign: 'center' },
});

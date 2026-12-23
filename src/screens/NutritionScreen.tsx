import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Chip, ScoreRing, SectionHeader } from '../components/ui';
import { useApp } from '../context/AppContext';
import {
  computeNutritionScore,
  MEAL_HABIT_PATTERNS,
  MEAL_IDEAS,
  NUTRITION_PILLARS,
} from '../data/nutrition';
import { useTheme } from '../theme/ThemeContext';
import { MealCategory } from '../types';

type MealFilter = 'all' | MealCategory;

export const NutritionScreen: React.FC = () => {
  const { theme } = useTheme();
  const { todayNutrition, saveNutrition } = useApp();
  const [mealFilter, setMealFilter] = useState<MealFilter>('all');
  const [expandedMealId, setExpandedMealId] = useState<string | null>(null);
  const [selectedHabitId, setSelectedHabitId] = useState<string>(MEAL_HABIT_PATTERNS[0].id);

  const score = computeNutritionScore(todayNutrition);

  const filteredMeals = useMemo(() => {
    if (mealFilter === 'all') return MEAL_IDEAS;
    return MEAL_IDEAS.filter((m) => m.category === mealFilter);
  }, [mealFilter]);

  const selectedHabit = useMemo(
    () => MEAL_HABIT_PATTERNS.find((h) => h.id === selectedHabitId) ?? MEAL_HABIT_PATTERNS[0],
    [selectedHabitId]
  );

  const toggleField = async (
    field: 'protein' | 'healthyFats' | 'omega3VitD' | 'zincMagnesium' | 'garlicAntioxidants' | 'recoveryHabits' | 'alcoholFree' | 'glassContainers'
  ) => {
    await saveNutrition({
      ...todayNutrition,
      [field]: !todayNutrition[field],
    });
  };

  const adjustMetric = async (field: 'sleepHours' | 'hydrationLiters', delta: number, min: number, max: number) => {
    const next = Math.max(min, Math.min(max, Math.round((todayNutrition[field] + delta) * 10) / 10));
    await saveNutrition({ ...todayNutrition, [field]: next });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Meals & Men&apos;s Health</Text>
        <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
          Simple whole-food habits for natural testosterone, muscle recovery & vascular health — no calorie counting.
        </Text>

        {/* Daily Nutrient Pillars Checklist */}
        <Card style={{ gap: 12 }}>
          <SectionHeader
            title="Daily Nutrient Targets"
            subtitle="Tap each pillar as you hit it with real food today"
            right={
              <ScoreRing
                value={score}
                max={6}
                size={68}
                strokeWidth={7}
                label="TODAY"
                color={score >= 5 ? theme.colors.primaryLight : theme.colors.accent}
              />
            }
          />
          {NUTRITION_PILLARS.map((p) => {
            const done = Boolean(todayNutrition[p.logField]);
            return (
              <Pressable
                key={p.key}
                onPress={() => toggleField(p.logField)}
                style={[
                  styles.pillarRow,
                  {
                    backgroundColor: done ? theme.colors.surfaceEmerald : theme.colors.surfaceSoft,
                    borderColor: done ? theme.colors.primaryLight : theme.colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={done ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={done ? theme.colors.primaryLight : theme.colors.textMuted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.pillarTitle, { color: theme.colors.text }]}>{p.title}</Text>
                  <Text style={[styles.pillarEx, { color: theme.colors.textMuted }]}>
                    {p.examples}
                  </Text>
                </View>
              </Pressable>
            );
          })}

          {/* Sleep, Hydration & Endocrine-Safe Quick Controls */}
          <View style={[styles.habitsBox, { borderTopColor: theme.colors.border }]}>
            <View style={styles.habitStepper}>
              <Text style={[styles.habitLbl, { color: theme.colors.textSecondary }]}>Sleep (7–8h REM)</Text>
              <View style={styles.stepper}>
                <Pressable
                  onPress={() => adjustMetric('sleepHours', -0.5, 2, 12)}
                  style={[styles.miniBtn, { borderColor: theme.colors.borderStrong }]}
                >
                  <Ionicons name="remove" size={14} color={theme.colors.text} />
                </Pressable>
                <Text style={[styles.miniVal, { color: theme.colors.text }]}>
                  {todayNutrition.sleepHours}h
                </Text>
                <Pressable
                  onPress={() => adjustMetric('sleepHours', 0.5, 2, 12)}
                  style={[styles.miniBtn, { borderColor: theme.colors.borderStrong }]}
                >
                  <Ionicons name="add" size={14} color={theme.colors.text} />
                </Pressable>
              </View>
            </View>
            <View style={styles.habitStepper}>
              <Text style={[styles.habitLbl, { color: theme.colors.textSecondary }]}>Water</Text>
              <View style={styles.stepper}>
                <Pressable
                  onPress={() => adjustMetric('hydrationLiters', -0.5, 0.5, 8)}
                  style={[styles.miniBtn, { borderColor: theme.colors.borderStrong }]}
                >
                  <Ionicons name="remove" size={14} color={theme.colors.text} />
                </Pressable>
                <Text style={[styles.miniVal, { color: theme.colors.text }]}>
                  {todayNutrition.hydrationLiters}L
                </Text>
                <Pressable
                  onPress={() => adjustMetric('hydrationLiters', 0.5, 0.5, 8)}
                  style={[styles.miniBtn, { borderColor: theme.colors.borderStrong }]}
                >
                  <Ionicons name="add" size={14} color={theme.colors.text} />
                </Pressable>
              </View>
            </View>
            <View style={styles.chipRow}>
              <Chip
                label={todayNutrition.alcoholFree ? 'Zero Alcohol ✓' : 'Alcohol Today'}
                active={todayNutrition.alcoholFree}
                onPress={() => toggleField('alcoholFree')}
              />
              <Chip
                label={todayNutrition.glassContainers ? 'Glass (No BPA) ✓' : 'Plastic Used'}
                active={todayNutrition.glassContainers}
                onPress={() => toggleField('glassContainers')}
              />
            </View>
          </View>
        </Card>

        {/* Interactive "Improve My Meal" Smart Swapper */}
        <Card
          elevated
          style={{
            borderColor: theme.colors.accent,
            gap: 12,
          }}
        >
          <SectionHeader
            title="Improve My Meal"
            subtitle="Pick your current meal or habit for instant budget-friendly swaps"
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {MEAL_HABIT_PATTERNS.map((h) => (
              <Chip
                key={h.id}
                label={h.shortTag}
                active={selectedHabitId === h.id}
                tone="amber"
                onPress={() => setSelectedHabitId(h.id)}
              />
            ))}
          </ScrollView>

          <View style={[styles.habitCurrent, { backgroundColor: theme.colors.surfaceSoft }]}>
            <Text style={[styles.habitCurLbl, { color: theme.colors.accentBright }]}>
              CURRENT: {selectedHabit.currentPattern}
            </Text>
            <Text style={[styles.habitCurWhy, { color: theme.colors.textSecondary }]}>
              {selectedHabit.whyItMatters}
            </Text>
          </View>

          {selectedHabit.swaps.map((sw, idx) => (
            <View
              key={sw.title}
              style={[styles.swapCard, { backgroundColor: theme.colors.surfaceEmerald, borderColor: theme.colors.primaryLight }]}
            >
              <Text style={[styles.swapTitle, { color: theme.colors.text }]}>
                {idx + 1}. {sw.title}
              </Text>
              <Text style={[styles.swapAction, { color: theme.colors.textSecondary }]}>
                {sw.action}
              </Text>
              <Text style={[styles.swapGap, { color: theme.colors.primaryLight }]}>
                ✓ {sw.nutrientGapFixed}
              </Text>
              <Text style={[styles.swapBudget, { color: theme.colors.textMuted }]}>
                Budget note: {sw.budgetTip}
              </Text>
            </View>
          ))}
        </Card>

        {/* Curated 24-Meal Library */}
        <SectionHeader
          title={`Whole-Food Meal Ideas (${filteredMeals.length})`}
          subtitle="Tap any meal to inspect ingredients & hormone/recovery benefits"
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {([
            ['all', 'All (24)'],
            ['breakfast', 'Breakfast'],
            ['lunch', 'Lunch'],
            ['dinner', 'Dinner'],
            ['post_workout', 'Post-Workout'],
          ] as [MealFilter, string][]).map(([key, lbl]) => (
            <Chip
              key={key}
              label={lbl}
              active={mealFilter === key}
              onPress={() => setMealFilter(key)}
            />
          ))}
        </ScrollView>

        <View style={{ gap: 10 }}>
          {filteredMeals.map((meal) => {
            const open = expandedMealId === meal.id;
            return (
              <Pressable
                key={meal.id}
                onPress={() => setExpandedMealId(open ? null : meal.id)}
              >
                <Card style={{ gap: 8 }}>
                  <View style={styles.mealHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.mealTitle, { color: theme.colors.text }]}>
                        {meal.title}
                      </Text>
                      <Text style={[styles.mealMeta, { color: theme.colors.textMuted }]}>
                        {meal.prepMinutes} min • {meal.budgetTag} • {meal.macroSummary}
                      </Text>
                    </View>
                    <Ionicons
                      name={open ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={theme.colors.textMuted}
                    />
                  </View>

                  <View style={styles.badgeWrap}>
                    {meal.badges.map((b) => (
                      <View
                        key={b}
                        style={[styles.microBadge, { backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.border }]}
                      >
                        <Text style={[styles.microText, { color: theme.colors.primaryLight }]}>{b}</Text>
                      </View>
                    ))}
                  </View>

                  <Text style={[styles.mealWhy, { color: theme.colors.textSecondary }]}>
                    {meal.whyMensHealth}
                  </Text>

                  {open ? (
                    <View style={[styles.mealExpand, { borderTopColor: theme.colors.border }]}>
                      <Text style={[styles.expandLbl, { color: theme.colors.accentBright }]}>
                        INGREDIENTS
                      </Text>
                      {meal.ingredients.map((ing) => (
                        <Text key={ing} style={[styles.ingText, { color: theme.colors.text }]}>
                          • {ing}
                        </Text>
                      ))}
                      <Text style={[styles.quickNote, { color: theme.colors.textMuted }]}>
                        Tip: {meal.quickNote}
                      </Text>
                    </View>
                  ) : null}
                </Card>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  title: { fontSize: 24, fontWeight: '900', letterSpacing: -0.4 },
  sub: { fontSize: 13, marginTop: -8, lineHeight: 18 },
  pillarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillarTitle: { fontSize: 13.5, fontWeight: '800' },
  pillarEx: { fontSize: 11.5, marginTop: 1 },
  habitsBox: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  habitStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  habitLbl: { fontSize: 13, fontWeight: '700' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  miniBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniVal: { fontSize: 14, fontWeight: '900', minWidth: 38, textAlign: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  habitCurrent: { padding: 12, borderRadius: 12, gap: 4 },
  habitCurLbl: { fontSize: 12, fontWeight: '800' },
  habitCurWhy: { fontSize: 12, lineHeight: 17 },
  swapCard: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 4 },
  swapTitle: { fontSize: 13.5, fontWeight: '800' },
  swapAction: { fontSize: 12.5, lineHeight: 17 },
  swapGap: { fontSize: 11.5, fontWeight: '800', marginTop: 2 },
  swapBudget: { fontSize: 11 },
  mealHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  mealTitle: { fontSize: 14.5, fontWeight: '800' },
  mealMeta: { fontSize: 11.5, marginTop: 2 },
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  microBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  microText: { fontSize: 10, fontWeight: '800' },
  mealWhy: { fontSize: 12.5, lineHeight: 17 },
  mealExpand: { paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, gap: 4 },
  expandLbl: { fontSize: 10.5, fontWeight: '900', letterSpacing: 0.9, marginBottom: 2 },
  ingText: { fontSize: 12.5, lineHeight: 18 },
  quickNote: { fontSize: 11.5, marginTop: 4, fontStyle: 'italic' },
});

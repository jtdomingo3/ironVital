import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExerciseAnimator } from '../components/ExerciseAnimator';
import { BreathBanner, Card, Chip } from '../components/ui';
import { useApp } from '../context/AppContext';
import { EXERCISE_LIST } from '../data/exercises';
import { useTheme } from '../theme/ThemeContext';
import { EquipmentTier, Exercise } from '../types';

type FilterTab = 'all' | EquipmentTier;

export const LibraryScreen: React.FC = () => {
  const { theme } = useTheme();
  const { equipment, updateEquipment } = useApp();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [selected, setSelected] = useState<Exercise | null>(null);
  const [previewSide, setPreviewSide] = useState<'left' | 'right'>('left');

  const filtered = useMemo(() => {
    if (filter === 'all') return EXERCISE_LIST;
    return EXERCISE_LIST.filter((e) => e.equipmentRequired === filter);
  }, [filter]);

  const filters: { key: FilterTab; label: string }[] = [
    { key: 'all', label: `All (${EXERCISE_LIST.length})` },
    { key: 'dumbbells', label: 'Dumbbells' },
    { key: 'bench', label: 'Bench' },
    { key: 'pullup', label: 'Pull-Up' },
    { key: 'bodyweight', label: 'Warm-Up' },
  ];

  const tierLabel = (e: Exercise) => {
    if (e.equipmentRequired === 'bench') return 'Weight Bench';
    if (e.equipmentRequired === 'pullup') return 'Pull-Up Stand';
    if (e.equipmentRequired === 'bodyweight') return 'Bodyweight Warm-Up';
    return 'Dumbbells Only';
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Exercises & Equipment</Text>
        <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
          Toggle owned gear to auto-upgrade Workout A/B slots without losing lift history.
        </Text>

        {/* Quick Equipment Header Toggles */}
        <Card style={{ gap: 10 }}>
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.toggleTitle, { color: theme.colors.text }]}>
                Flat / Incline Weight Bench
              </Text>
              <Text style={[styles.toggleSub, { color: theme.colors.textMuted }]}>
                Unlocks Bench Press, Incline, Chest-Supported Row, Hip Thrust & Bulgarian Split Squat
              </Text>
            </View>
            <Chip
              label={equipment.hasBench ? 'ON' : 'OFF'}
              active={equipment.hasBench}
              tone="amber"
              onPress={() => updateEquipment({ hasBench: !equipment.hasBench })}
            />
          </View>
          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.toggleTitle, { color: theme.colors.text }]}>
                Pull-Up Stand / Bar
              </Text>
              <Text style={[styles.toggleSub, { color: theme.colors.textMuted }]}>
                Unlocks Pull-Ups / Chin-Ups & Hanging Knee Raises
              </Text>
            </View>
            <Chip
              label={equipment.hasPullUpStand ? 'ON' : 'OFF'}
              active={equipment.hasPullUpStand}
              tone="amber"
              onPress={() => updateEquipment({ hasPullUpStand: !equipment.hasPullUpStand })}
            />
          </View>
        </Card>

        {/* Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {filters.map((f) => (
            <Chip
              key={f.key}
              label={f.label}
              active={filter === f.key}
              onPress={() => setFilter(f.key)}
            />
          ))}
        </ScrollView>

        {/* Exercise Cards */}
        <View style={{ gap: 12 }}>
          {filtered.map((ex) => (
            <Pressable
              key={ex.id}
              onPress={() => {
                setPreviewSide('left');
                setSelected(ex);
              }}
            >
              <Card style={{ gap: 10 }}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.exName, { color: theme.colors.text }]}>{ex.name}</Text>
                    <Text style={[styles.exMuscles, { color: theme.colors.textMuted }]}>
                      {ex.primaryMuscles.join(' • ')}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.tierPill,
                      {
                        backgroundColor:
                          ex.equipmentRequired === 'bench' || ex.equipmentRequired === 'pullup'
                            ? theme.colors.accentSoft
                            : theme.colors.surfaceEmerald,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tierText,
                        {
                          color:
                            ex.equipmentRequired === 'bench' || ex.equipmentRequired === 'pullup'
                              ? theme.colors.accentBright
                              : theme.colors.primaryLight,
                        },
                      ]}
                    >
                      {tierLabel(ex)}
                    </Text>
                  </View>
                </View>

                <ExerciseAnimator
                  poseId={ex.poseId}
                  tempo={ex.defaultTempo}
                  side={ex.unilateral ? 'left' : 'both'}
                  height={160}
                  compact
                  showBreathPill
                />

                <View style={styles.cardFooter}>
                  <Text style={[styles.tipPreview, { color: theme.colors.textSecondary }]} numberOfLines={2}>
                    {ex.pelvicSafetyTip}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* Exercise Detail Modal */}
      <Modal
        visible={selected !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelected(null)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlay }]}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            {selected ? (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: theme.colors.text }]} numberOfLines={2}>
                    {selected.name}
                  </Text>
                  <Pressable onPress={() => setSelected(null)} hitSlop={10}>
                    <Ionicons name="close-circle" size={28} color={theme.colors.textMuted} />
                  </Pressable>
                </View>

                <BreathBanner compact />

                <ExerciseAnimator
                  poseId={selected.poseId}
                  tempo={selected.defaultTempo}
                  side={selected.unilateral ? previewSide : 'both'}
                  height={220}
                  showBreathPill
                />

                {selected.unilateral ? (
                  <View style={styles.sideSwitchRow}>
                    <Chip
                      label="Preview Left Side"
                      active={previewSide === 'left'}
                      onPress={() => setPreviewSide('left')}
                    />
                    <Chip
                      label="Preview Right Side"
                      active={previewSide === 'right'}
                      tone="amber"
                      onPress={() => setPreviewSide('right')}
                    />
                  </View>
                ) : null}

                <Text style={[styles.sectionLbl, { color: theme.colors.primaryLight }]}>
                  TARGET MUSCLES
                </Text>
                <Text style={[styles.bodyText, { color: theme.colors.text }]}>
                  Primary: {selected.primaryMuscles.join(', ')}
                  {'\n'}
                  Secondary: {selected.secondaryMuscles.join(', ')}
                </Text>

                <Text style={[styles.sectionLbl, { color: theme.colors.primaryLight }]}>
                  HOW TO EXECUTE
                </Text>
                {selected.howTo.map((step, i) => (
                  <Text key={i} style={[styles.bodyText, { color: theme.colors.textSecondary }]}>
                    {i + 1}. {step}
                  </Text>
                ))}

                <View
                  style={[
                    styles.safetyBox,
                    { backgroundColor: theme.colors.surfaceEmerald, borderColor: theme.colors.primaryLight },
                  ]}
                >
                  <Text style={[styles.sectionLbl, { color: theme.colors.primaryLight }]}>
                    PELVIC-SAFE BREATHING TIP
                  </Text>
                  <Text style={[styles.bodyText, { color: theme.colors.text }]}>
                    {selected.pelvicSafetyTip}
                  </Text>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  title: { fontSize: 24, fontWeight: '900', letterSpacing: -0.4 },
  sub: { fontSize: 13, marginTop: -8, lineHeight: 18 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toggleTitle: { fontSize: 14, fontWeight: '800' },
  toggleSub: { fontSize: 11.5, marginTop: 2, lineHeight: 15 },
  divider: { height: StyleSheet.hairlineWidth },
  chipRow: { gap: 8 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  exName: { fontSize: 15, fontWeight: '800' },
  exMuscles: { fontSize: 11.5, marginTop: 2 },
  tierPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  tierText: { fontSize: 10, fontWeight: '800' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tipPreview: { flex: 1, fontSize: 12, lineHeight: 16 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end' },
  modalSheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 18,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  modalTitle: { flex: 1, fontSize: 20, fontWeight: '900' },
  sideSwitchRow: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  sectionLbl: { fontSize: 11, fontWeight: '900', letterSpacing: 1, marginTop: 4 },
  bodyText: { fontSize: 13, lineHeight: 19 },
  safetyBox: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 4, marginBottom: 12 },
});

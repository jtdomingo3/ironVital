import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Chip, PrimaryButton, SecondaryButton, SectionHeader } from '../components/ui';
import { useApp } from '../context/AppContext';
import { exportJsonBackup } from '../db/database';
import { launchPelviFlowCoolDown } from '../services/companionService';
import { shareJsonBackupFile } from '../services/exportService';
import { scheduleDailyReminder } from '../services/notificationService';
import { useTheme } from '../theme/ThemeContext';

export const SettingsScreen: React.FC = () => {
  const { theme, toggleDarkMode } = useTheme();
  const {
    today,
    settings,
    equipment,
    phaseInfo,
    updateSettings,
    updateEquipment,
    restoreBackup,
    wipeAllData,
  } = useApp();

  const [newWeightInput, setNewWeightInput] = useState('');
  const [pinInput, setPinInput] = useState(settings.pinCode);
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [backupJsonInput, setBackupJsonInput] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const addOwnedWeight = async () => {
    const val = Number(newWeightInput.trim());
    if (!Number.isFinite(val) || val <= 0 || val > 250) {
      Alert.alert('Invalid Weight', 'Enter a dumbbell weight between 0.5 and 250.');
      return;
    }
    const next = Array.from(new Set([...equipment.ownedWeights, val])).sort((a, b) => a - b);
    await updateEquipment({ ownedWeights: next });
    setNewWeightInput('');
  };

  const removeOwnedWeight = async (val: number) => {
    if (equipment.ownedWeights.length <= 1) {
      Alert.alert('Keep One Weight', 'Maintain at least one dumbbell weight in inventory.');
      return;
    }
    await updateEquipment({
      ownedWeights: equipment.ownedWeights.filter((w) => w !== val),
    });
  };

  const toggleReminder = async (enabled: boolean) => {
    const res = await scheduleDailyReminder(
      enabled,
      settings.reminderHour,
      settings.reminderMinute
    );
    await updateSettings({ reminderEnabled: enabled && res.ok });
    setStatusMsg(res.message);
  };

  const savePin = async () => {
    const clean = pinInput.trim();
    if (clean !== '' && !/^\d{4,8}$/.test(clean)) {
      Alert.alert('Invalid PIN', 'Enter 4–8 digits (or leave empty to rely on biometrics).');
      return;
    }
    await updateSettings({ pinCode: clean });
    setStatusMsg(clean ? 'PIN saved locally.' : 'PIN cleared.');
  };

  const handleExportBackup = async () => {
    try {
      const json = await exportJsonBackup();
      await shareJsonBackupFile(json, today);
      setStatusMsg('JSON backup generated offline.');
    } catch (e) {
      Alert.alert('Backup Error', e instanceof Error ? e.message : 'Unable to export backup.');
    }
  };

  const handleImportBackup = async () => {
    try {
      const res = await restoreBackup(backupJsonInput);
      setRestoreModalOpen(false);
      setBackupJsonInput('');
      Alert.alert(
        'Backup Restored',
        `Imported ${res.sessionsImported} sessions, ${res.setsImported} sets, and ${res.nutritionImported} nutrition logs.`
      );
    } catch (e) {
      Alert.alert('Restore Rejected', e instanceof Error ? e.message : 'Invalid backup JSON.');
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset All Local Data?',
      'This permanently clears all workouts, sets, nutrition logs, and settings from this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Wipe Everything',
          style: 'destructive',
          onPress: async () => {
            await wipeAllData();
            setStatusMsg('All local data reset.');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Settings</Text>
        <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
          100% offline • Android cloud backup disabled (allowBackup=false)
        </Text>

        {statusMsg ? (
          <View
            style={[
              styles.statusBar,
              { backgroundColor: theme.colors.surfaceEmerald, borderColor: theme.colors.primaryLight },
            ]}
          >
            <Text style={[styles.statusText, { color: theme.colors.primaryLight }]}>{statusMsg}</Text>
          </View>
        ) : null}

        {/* Dynamic Equipment & Dumbbell Inventory */}
        <Card style={{ gap: 12 }}>
          <SectionHeader
            title="Equipment & Dumbbells"
            subtitle="Changes immediately adapt Workout A/B slots"
          />

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Dumbbells (Required)</Text>
              <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>Always enabled</Text>
            </View>
            <Switch value disabled trackColor={{ true: theme.colors.primary }} />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Flat / Incline Weight Bench</Text>
              <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>
                Upgrades presses, rows, hip thrust & split squat
              </Text>
            </View>
            <Switch
              value={equipment.hasBench}
              onValueChange={(v) => { void updateEquipment({ hasBench: v }); }}
              trackColor={{ true: theme.colors.accent }}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Pull-Up Stand / Bar</Text>
              <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>
                Upgrades vertical pull & hanging core
              </Text>
            </View>
            <Switch
              value={equipment.hasPullUpStand}
              onValueChange={(v) => { void updateEquipment({ hasPullUpStand: v }); }}
              trackColor={{ true: theme.colors.accent }}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />

          <View style={styles.inlineBetween}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Weight Unit</Text>
            <View style={styles.rowGap}>
              <Chip
                label="kg"
                active={equipment.unit === 'kg'}
                onPress={() => updateEquipment({ unit: 'kg', incrementStep: 2.5 })}
              />
              <Chip
                label="lbs"
                active={equipment.unit === 'lbs'}
                onPress={() => updateEquipment({ unit: 'lbs', incrementStep: 5 })}
              />
            </View>
          </View>

          <View style={styles.inlineBetween}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Default Step</Text>
            <View style={styles.rowGap}>
              {(equipment.unit === 'kg' ? [1.25, 2.5, 5] : [2.5, 5, 10]).map((st) => (
                <Chip
                  key={st}
                  label={`+${st}`}
                  active={equipment.incrementStep === st}
                  tone="amber"
                  onPress={() => updateEquipment({ incrementStep: st })}
                />
              ))}
            </View>
          </View>

          <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>
            Owned Single Dumbbell Weights ({equipment.unit}) — tap to remove
          </Text>
          <View style={styles.weightWrap}>
            {equipment.ownedWeights.map((w) => (
              <Pressable
                key={w}
                onPress={() => removeOwnedWeight(w)}
                style={[styles.weightChip, { backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.borderStrong }]}
              >
                <Text style={[styles.weightText, { color: theme.colors.text }]}>{w}</Text>
                <Ionicons name="close" size={11} color={theme.colors.textMuted} />
              </Pressable>
            ))}
          </View>
          <View style={styles.rowGap}>
            <TextInput
              value={newWeightInput}
              onChangeText={setNewWeightInput}
              keyboardType="decimal-pad"
              placeholder={`Add ${equipment.unit}...`}
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  flex: 1,
                  backgroundColor: theme.colors.surfaceSoft,
                  borderColor: theme.colors.borderStrong,
                  color: theme.colors.text,
                },
              ]}
            />
            <SecondaryButton label="Add" icon="add" onPress={addOwnedWeight} />
          </View>
        </Card>

        {/* Training Timers & Program Block */}
        <Card style={{ gap: 12 }}>
          <SectionHeader title="Training & Rest Timers" />
          <View style={styles.inlineBetween}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Compound Rest</Text>
            <View style={styles.rowGap}>
              {[60, 75].map((s) => (
                <Chip
                  key={s}
                  label={`${s}s`}
                  active={settings.defaultCompoundRestSec === s}
                  tone="amber"
                  onPress={() => updateSettings({ defaultCompoundRestSec: s })}
                />
              ))}
            </View>
          </View>
          <View style={styles.inlineBetween}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Accessory Rest</Text>
            <View style={styles.rowGap}>
              {[45, 60].map((s) => (
                <Chip
                  key={s}
                  label={`${s}s`}
                  active={settings.defaultAccessoryRestSec === s}
                  tone="amber"
                  onPress={() => updateSettings({ defaultAccessoryRestSec: s })}
                />
              ))}
            </View>
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              Include 3-Min Dynamic Warm-Up
            </Text>
            <Switch
              value={settings.includeWarmupByDefault}
              onValueChange={(v) => { void updateSettings({ includeWarmupByDefault: v }); }}
              trackColor={{ true: theme.colors.primary }}
            />
          </View>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                Months 4–6 Optional Drop-Sets
              </Text>
              <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>
                Current: Week {phaseInfo.week} ({phaseInfo.isDeloadWeek ? 'Deload' : `Phase ${phaseInfo.phase}`})
              </Text>
            </View>
            <Switch
              value={settings.peakDropsetEnabled}
              onValueChange={(v) => { void updateSettings({ peakDropsetEnabled: v }); }}
              trackColor={{ true: theme.colors.primary }}
            />
          </View>
        </Card>

        {/* Appearance, Audio & Reminders */}
        <Card style={{ gap: 12 }}>
          <SectionHeader title="Display, Audio & Reminders" />
          <View style={styles.switchRow}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              Obsidian Dark Mode
            </Text>
            <Switch
              value={settings.darkMode}
              onValueChange={toggleDarkMode}
              trackColor={{ true: theme.colors.primary }}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Local Audio Chimes</Text>
            <Switch
              value={settings.chimesEnabled}
              onValueChange={(v) => { void updateSettings({ chimesEnabled: v }); }}
              trackColor={{ true: theme.colors.primary }}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Spoken Voice Cues</Text>
            <Switch
              value={settings.voiceCuesEnabled}
              onValueChange={(v) => { void updateSettings({ voiceCuesEnabled: v }); }}
              trackColor={{ true: theme.colors.primary }}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>Haptic Feedback</Text>
            <Switch
              value={settings.hapticsEnabled}
              onValueChange={(v) => { void updateSettings({ hapticsEnabled: v }); }}
              trackColor={{ true: theme.colors.primary }}
            />
          </View>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                Discreet Daily Reminder ({String(settings.reminderHour).padStart(2, '0')}:
                {String(settings.reminderMinute).padStart(2, '0')})
              </Text>
              <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>
                Zero sensitive wording on lock screen
              </Text>
            </View>
            <Switch
              value={settings.reminderEnabled}
              onValueChange={toggleReminder}
              trackColor={{ true: theme.colors.primary }}
            />
          </View>
        </Card>

        {/* Privacy Lock */}
        <Card style={{ gap: 12 }}>
          <SectionHeader
            title="Privacy & App Lock"
            subtitle="Auto-locks after 60s in background (suppressed for share sheets)"
          />
          <View style={styles.switchRow}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              Biometric / PIN Lock
            </Text>
            <Switch
              value={settings.appLockEnabled}
              onValueChange={(v) => { void updateSettings({ appLockEnabled: v }); }}
              trackColor={{ true: theme.colors.primary }}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              Discreet Lock Title (&quot;Training Log&quot;)
            </Text>
            <Switch
              value={settings.discreetTitleEnabled}
              onValueChange={(v) => { void updateSettings({ discreetTitleEnabled: v }); }}
              trackColor={{ true: theme.colors.primary }}
            />
          </View>
          <View style={styles.rowGap}>
            <TextInput
              value={pinInput}
              onChangeText={setPinInput}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={8}
              placeholder="4–8 digit PIN"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  flex: 1,
                  backgroundColor: theme.colors.surfaceSoft,
                  borderColor: theme.colors.borderStrong,
                  color: theme.colors.text,
                },
              ]}
            />
            <SecondaryButton label="Save PIN" onPress={savePin} />
          </View>
        </Card>

        {/* Companion App Check */}
        <Card style={{ gap: 10 }}>
          <SectionHeader
            title="PelviFlow Companion"
            subtitle="Opens com.pelviflow.app for your 15-min post-lift cool-down"
          />
          <SecondaryButton
            label="Test Launch PelviFlow"
            icon="open-outline"
            onPress={async () => {
              const res = await launchPelviFlowCoolDown();
              if (!res.launched) {
                Alert.alert('PelviFlow Reminder', res.message);
              }
            }}
          />
        </Card>

        {/* Backup & Reset */}
        <Card style={{ gap: 10 }}>
          <SectionHeader
            title="Local Backup & Restore"
            subtitle="Strict pre-delete schema validation before restoring"
          />
          <View style={styles.rowGap}>
            <SecondaryButton
              label="Export JSON"
              icon="download-outline"
              style={{ flex: 1 }}
              onPress={handleExportBackup}
            />
            <SecondaryButton
              label="Paste & Restore"
              icon="push-outline"
              style={{ flex: 1 }}
              onPress={() => setRestoreModalOpen(true)}
            />
          </View>
          <PrimaryButton
            label="Reset All Local Data"
            icon="trash-outline"
            tone="danger"
            onPress={handleReset}
          />
        </Card>
      </ScrollView>

      {/* Paste JSON Restore Modal */}
      <Modal
        visible={restoreModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setRestoreModalOpen(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: theme.colors.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Restore JSON Backup
            </Text>
            <Text style={[styles.rowSub, { color: theme.colors.textMuted }]}>
              Payload is strictly validated before replacing existing local records.
            </Text>
            <TextInput
              value={backupJsonInput}
              onChangeText={setBackupJsonInput}
              multiline
              placeholder='Paste {"app":"IronVital", ...} here'
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.jsonInput,
                {
                  backgroundColor: theme.colors.surfaceSoft,
                  borderColor: theme.colors.borderStrong,
                  color: theme.colors.text,
                },
              ]}
            />
            <View style={styles.rowGap}>
              <SecondaryButton
                label="Cancel"
                style={{ flex: 1 }}
                onPress={() => setRestoreModalOpen(false)}
              />
              <PrimaryButton
                label="Validate & Restore"
                style={{ flex: 1 }}
                onPress={handleImportBackup}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 36, gap: 14 },
  title: { fontSize: 24, fontWeight: '900', letterSpacing: -0.4 },
  sub: { fontSize: 12.5, marginTop: -8 },
  statusBar: { padding: 10, borderRadius: 10, borderWidth: 1 },
  statusText: { fontSize: 12.5, fontWeight: '700' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  inlineBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowTitle: { fontSize: 13.5, fontWeight: '700' },
  rowSub: { fontSize: 11.5, marginTop: 1 },
  divider: { height: StyleSheet.hairlineWidth },
  weightWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  weightChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  weightText: { fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: { flex: 1, justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '900' },
  jsonInput: {
    height: 180,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 12,
    textAlignVertical: 'top',
  },
});

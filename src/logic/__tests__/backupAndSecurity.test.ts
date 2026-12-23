import assert from 'node:assert/strict';
import { DEFAULT_EQUIPMENT_SETTINGS, DEFAULT_USER_SETTINGS, SCHEMA_VERSION } from '../../db/schema';
import {
  BACKGROUND_LOCK_TIMEOUT_MS,
  beginLockSuppression,
  endLockSuppression,
  isLockSuppressed,
  resetLockSuppressionForTest,
  shouldRelockAfterBackground,
} from '../../services/lockGuard';
import { validateBackupPayload } from '../backupValidation';

const validBackup = {
  app: 'IronVital',
  schemaVersion: SCHEMA_VERSION,
  exportedAt: '2026-03-08T10:00:00Z',
  settings: { ...DEFAULT_USER_SETTINGS, pinCode: '1234' },
  equipment: { ...DEFAULT_EQUIPMENT_SETTINGS, hasBench: true },
  workoutSessions: [
    {
      id: 1,
      date: '2026-03-07',
      workoutType: 'A',
      title: 'Workout A',
      week: 1,
      phase: 1,
      isDeload: false,
      startedAt: '2026-03-07T10:00:00Z',
      completedAt: '2026-03-07T10:40:00Z',
      durationSec: 2400,
      totalVolume: 2800,
      unit: 'kg',
      totalSetsCompleted: 18,
      prsBeaten: 1,
      equipmentSnapshot: '{}',
      notes: 'Felt strong',
    },
  ],
  setLogs: [
    {
      id: 1,
      sessionId: 1,
      date: '2026-03-07',
      workoutType: 'A',
      movementSlot: 'horizontal_push_a',
      exerciseId: 'bench_flat_db_press',
      setNumber: 1,
      side: 'both',
      weight: 15,
      unit: 'kg',
      reps: 10,
      durationSec: null,
      rir: 2,
      tempoLabel: '3-1-1',
      completedAt: '2026-03-07T10:15:00Z',
    },
  ],
  nutritionLogs: [
    {
      date: '2026-03-07',
      protein: true,
      healthyFats: true,
      omega3VitD: false,
      zincMagnesium: true,
      garlicAntioxidants: true,
      recoveryHabits: true,
      sleepHours: 7.5,
      hydrationLiters: 2.5,
      alcoholFree: true,
      glassContainers: true,
      notes: '',
      updatedAt: '2026-03-07T20:00:00Z',
    },
  ],
};

// 1. Valid backup passes cleanly
const validated = validateBackupPayload(validBackup);
assert.equal(validated.app, 'IronVital');
assert.equal(validated.workoutSessions.length, 1);
assert.equal(validated.equipment.hasDumbbells, true);

// 2. Reject invalid app name
assert.throws(() => validateBackupPayload({ ...validBackup, app: 'PelviFlow' }));

// 3. Reject newer schemaVersion
assert.throws(() => validateBackupPayload({ ...validBackup, schemaVersion: 99 }));

// 4. Reject dangling sessionId FK
assert.throws(() =>
  validateBackupPayload({
    ...validBackup,
    setLogs: [{ ...validBackup.setLogs[0], sessionId: 999 }],
  })
);

// 5. Reject invalid movementSlot & bad PIN
assert.throws(() =>
  validateBackupPayload({
    ...validBackup,
    setLogs: [{ ...validBackup.setLogs[0], movementSlot: 'unknown_slot' }],
  })
);
assert.throws(() =>
  validateBackupPayload({
    ...validBackup,
    settings: { ...validBackup.settings, pinCode: 'abc' },
  })
);

// 6. Reject out-of-range weight / bad date
assert.throws(() =>
  validateBackupPayload({
    ...validBackup,
    setLogs: [{ ...validBackup.setLogs[0], weight: 9999 }],
  })
);
assert.throws(() =>
  validateBackupPayload({
    ...validBackup,
    workoutSessions: [{ ...validBackup.workoutSessions[0], date: '03/07/2026' }],
  })
);

// 7. 60s Lock-guard behavior + share/biometric suppression
resetLockSuppressionForTest();
assert.equal(shouldRelockAfterBackground(1000, 1000 + BACKGROUND_LOCK_TIMEOUT_MS, true, false), false);
assert.equal(shouldRelockAfterBackground(1000, 1000 + BACKGROUND_LOCK_TIMEOUT_MS + 1, true, false), true);
assert.equal(shouldRelockAfterBackground(1000, 1000 + BACKGROUND_LOCK_TIMEOUT_MS + 5000, false, false), false);
assert.equal(shouldRelockAfterBackground(1000, 1000 + BACKGROUND_LOCK_TIMEOUT_MS + 5000, true, true), false);

beginLockSuppression();
assert.equal(isLockSuppressed(10_000), true);
endLockSuppression(2_000, 10_000);
assert.equal(isLockSuppressed(11_500), true, 'Still suppressed during 2s return grace');
assert.equal(isLockSuppressed(12_500), false, 'Grace expired');

console.log('✓ backupAndSecurity.test.ts passed');

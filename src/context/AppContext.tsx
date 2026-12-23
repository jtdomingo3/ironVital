import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearActiveSession,
  getActiveSession,
  getEquipmentSettings,
  getNutritionLogs,
  getSetLogs,
  getSettings,
  getTodayNutritionLog,
  getWorkoutSessions,
  importJsonBackup,
  resetAllData,
  saveActiveSession,
  saveCompletedWorkout,
  saveEquipmentSettings,
  saveSettings,
  upsertNutritionLog,
} from '../db/database';
import {
  createEmptyNutritionLog,
  DEFAULT_EQUIPMENT_SETTINGS,
  DEFAULT_USER_SETTINGS,
  todayDateString,
} from '../db/schema';
import { getProgramPhaseInfo } from '../logic/doubleProgression';
import {
  EquipmentSettings,
  NutritionLog,
  PlayerDraftSet,
  ProgramPhaseInfo,
  SavedActiveSession,
  SetLog,
  UserSettings,
  WorkoutSession,
} from '../types';

interface AppContextValue {
  ready: boolean;
  today: string;
  settings: UserSettings;
  equipment: EquipmentSettings;
  sessions: WorkoutSession[];
  setLogs: SetLog[];
  nutritionLogs: NutritionLog[];
  todayNutrition: NutritionLog;
  activeSession: SavedActiveSession | null;
  phaseInfo: ProgramPhaseInfo;
  reloadAll: () => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<UserSettings>;
  updateEquipment: (partial: Partial<EquipmentSettings>) => Promise<EquipmentSettings>;
  saveNutrition: (log: NutritionLog) => Promise<void>;
  completeWorkout: (
    session: Omit<WorkoutSession, 'id'>,
    sets: PlayerDraftSet[]
  ) => Promise<number>;
  persistActiveSession: (session: SavedActiveSession) => Promise<void>;
  discardActiveSession: () => Promise<void>;
  restoreBackup: (json: string) => Promise<{
    sessionsImported: number;
    setsImported: number;
    nutritionImported: number;
  }>;
  wipeAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(todayDateString());
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [equipment, setEquipment] = useState<EquipmentSettings>(DEFAULT_EQUIPMENT_SETTINGS);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [setLogs, setSetLogs] = useState<SetLog[]>([]);
  const [nutritionLogs, setNutritionLogs] = useState<NutritionLog[]>([]);
  const [todayNutrition, setTodayNutrition] = useState<NutritionLog>(
    createEmptyNutritionLog(todayDateString())
  );
  const [activeSession, setActiveSession] = useState<SavedActiveSession | null>(null);

  const reloadAll = useCallback(async () => {
    const d = todayDateString();
    setToday(d);
    const [s, eq, ws, sl, nl, tn, active] = await Promise.all([
      getSettings(),
      getEquipmentSettings(),
      getWorkoutSessions(),
      getSetLogs(),
      getNutritionLogs(),
      getTodayNutritionLog(d),
      getActiveSession(),
    ]);
    setSettings(s);
    setEquipment(eq);
    setSessions(ws);
    setSetLogs(sl);
    setNutritionLogs(nl);
    setTodayNutrition(tn);
    setActiveSession(active);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await reloadAll();
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [reloadAll]);

  const updateSettings = useCallback(async (partial: Partial<UserSettings>) => {
    const updated = await saveSettings(partial);
    setSettings(updated);
    return updated;
  }, []);

  const updateEquipment = useCallback(async (partial: Partial<EquipmentSettings>) => {
    const updated = await saveEquipmentSettings(partial);
    setEquipment(updated);
    return updated;
  }, []);

  const saveNutrition = useCallback(
    async (log: NutritionLog) => {
      const stamped: NutritionLog = { ...log, updatedAt: new Date().toISOString() };
      await upsertNutritionLog(stamped);
      const all = await getNutritionLogs();
      setNutritionLogs(all);
      if (stamped.date === today) {
        setTodayNutrition(stamped);
      }
    },
    [today]
  );

  const completeWorkout = useCallback(
    async (session: Omit<WorkoutSession, 'id'>, sets: PlayerDraftSet[]) => {
      const id = await saveCompletedWorkout(session, sets);
      await reloadAll();
      return id;
    },
    [reloadAll]
  );

  const persistActiveSession = useCallback(async (session: SavedActiveSession) => {
    await saveActiveSession(session);
    setActiveSession(session);
  }, []);

  const discardActiveSession = useCallback(async () => {
    await clearActiveSession();
    setActiveSession(null);
  }, []);

  const restoreBackup = useCallback(
    async (json: string) => {
      const res = await importJsonBackup(json);
      await reloadAll();
      return res;
    },
    [reloadAll]
  );

  const wipeAllData = useCallback(async () => {
    await resetAllData();
    await reloadAll();
  }, [reloadAll]);

  const phaseInfo = useMemo(
    () => getProgramPhaseInfo(settings, today),
    [settings, today]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      today,
      settings,
      equipment,
      sessions,
      setLogs,
      nutritionLogs,
      todayNutrition,
      activeSession,
      phaseInfo,
      reloadAll,
      updateSettings,
      updateEquipment,
      saveNutrition,
      completeWorkout,
      persistActiveSession,
      discardActiveSession,
      restoreBackup,
      wipeAllData,
    }),
    [
      ready,
      today,
      settings,
      equipment,
      sessions,
      setLogs,
      nutritionLogs,
      todayNutrition,
      activeSession,
      phaseInfo,
      reloadAll,
      updateSettings,
      updateEquipment,
      saveNutrition,
      completeWorkout,
      persistActiveSession,
      discardActiveSession,
      restoreBackup,
      wipeAllData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

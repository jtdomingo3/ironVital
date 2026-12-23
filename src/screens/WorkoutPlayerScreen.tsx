import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircularTimer } from '../components/CircularTimer';
import { ExerciseAnimator } from '../components/ExerciseAnimator';
import {
  BreathBanner,
  Card,
  PrimaryButton,
  SecondaryButton,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { WARMUP_EXERCISES } from '../data/exercises';
import { WORKOUT_TEMPLATES } from '../data/workouts';
import {
  computeProgressionSuggestion,
  computeSetVolume,
  countPrsBeaten,
} from '../logic/doubleProgression';
import { resolveWorkoutExercises } from '../logic/equipmentResolver';
import {
  adjustRestSeconds,
  advanceCountdownTimer,
  CountdownTimerState,
  createCountdownTimer,
  formatMMSS,
  pauseCountdownTimer,
  PRE_ROLL_DURATION_SEC,
  resumeCountdownFromSnapshot,
  resumeCountdownTimer,
  WARMUP_SEGMENT_DURATION_SEC,
} from '../logic/timerEngine';
import { RootStackParamList } from '../navigation/RootNavigator';
import {
  playChime,
  playChimeThenSpeak,
  stopSpeech,
  triggerHaptic,
} from '../services/audioService';
import { launchPelviFlowCoolDown } from '../services/companionService';
import { useTheme } from '../theme/ThemeContext';
import {
  PlayerDraftSet,
  PlayerStage,
  ProgressionSuggestion,
  SavedActiveSession,
} from '../types';

const WAKE_LOCK_TAG = 'ironvital-workout-player';

export const WorkoutPlayerScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'WorkoutPlayer'>>();
  const {
    today,
    settings,
    equipment,
    setLogs,
    activeSession,
    phaseInfo,
    completeWorkout,
    persistActiveSession,
    discardActiveSession,
  } = useApp();

  const workoutType = route.params.workoutType;
  const shouldResume = Boolean(route.params.resume && activeSession);
  const template = WORKOUT_TEMPLATES[workoutType];

  const resolvedExercises = useMemo(
    () => resolveWorkoutExercises(template, equipment, phaseInfo, settings),
    [template, equipment, phaseInfo, settings]
  );

  // Progression suggestions computed per movement slot for pre-filled targets
  const suggestions = useMemo(() => {
    const map = new Map<string, ProgressionSuggestion>();
    for (const ex of resolvedExercises) {
      map.set(
        ex.slot,
        computeProgressionSuggestion(
          ex.slot,
          ex.exercise.id,
          ex.repMin,
          ex.repMax,
          setLogs,
          equipment,
          ex.isDeload
        )
      );
    }
    return map;
  }, [resolvedExercises, setLogs, equipment]);

  const initialStage: PlayerStage = shouldResume
    ? activeSession!.stage
    : 'pre_roll';

  const [stage, setStage] = useState<PlayerStage>(initialStage);
  const [warmupIndex, setWarmupIndex] = useState(shouldResume ? activeSession!.warmupIndex : 0);
  const [exerciseIndex, setExerciseIndex] = useState(
    shouldResume ? Math.min(resolvedExercises.length - 1, activeSession!.exerciseIndex) : 0
  );
  const [setNumber, setSetNumber] = useState(shouldResume ? activeSession!.setNumber : 1);
  const [side, setSide] = useState<'both' | 'left' | 'right'>(
    shouldResume
      ? activeSession!.side
      : resolvedExercises[0]?.exercise.unilateral
      ? 'left'
      : 'both'
  );
  const [completedSets, setCompletedSets] = useState<PlayerDraftSet[]>(
    shouldResume ? activeSession!.completedSets : []
  );

  // Next pointer used during rest overlay
  const [nextPtr, setNextPtr] = useState<{
    exerciseIndex: number;
    setNumber: number;
    side: 'both' | 'left' | 'right';
  }>({
    exerciseIndex: shouldResume
      ? Math.min(Math.max(0, resolvedExercises.length - 1), activeSession!.nextExerciseIndex)
      : 0,
    setNumber: shouldResume ? activeSession!.nextSetNumber : 1,
    side: shouldResume ? activeSession!.nextSide : 'both',
  });

  const firstItem = resolvedExercises[exerciseIndex];
  const firstSug = firstItem ? suggestions.get(firstItem.slot) : undefined;

  const [weight, setWeight] = useState<number>(
    shouldResume ? activeSession!.pendingWeight : firstSug?.suggestedWeight ?? 10
  );
  const [reps, setReps] = useState<number>(
    shouldResume
      ? activeSession!.pendingReps
      : firstItem?.isTimed
      ? firstItem.durationSec ?? 30
      : firstItem?.repMin ?? 10
  );
  const [rir, setRir] = useState<number>(shouldResume ? activeSession!.pendingRir : 2);

  const startedAtRef = useRef<string>(
    shouldResume ? activeSession!.startedAt : new Date().toISOString()
  );
  const elapsedWorkoutMsRef = useRef<number>(
    shouldResume ? activeSession!.elapsedWorkoutMs : 0
  );
  const completedFlagRef = useRef(false);

  // Summary data after finish
  const [summary, setSummary] = useState<{
    totalVolume: number;
    durationSec: number;
    prsBeaten: number;
    setsCount: number;
    nextSuggestions: { name: string; headline: string; detail: string }[];
  } | null>(null);
  const [pelviFlowFallback, setPelviFlowFallback] = useState<string | null>(null);

  // Wall-clock drift-free countdown timer state
  const [timerState, setTimerState] = useState<CountdownTimerState>(() => {
    if (shouldResume && activeSession && activeSession.stage !== 'active_set') {
      return resumeCountdownFromSnapshot(
        activeSession.stage,
        activeSession.remainingMs,
        activeSession.segmentDurationMs,
        activeSession.elapsedWorkoutMs
      );
    }
    return createCountdownTimer('pre_roll', PRE_ROLL_DURATION_SEC);
  });

  // Track active unpaused workout/rest strictly for wake lock
  const isWakeLocked = stage !== 'completed' && (stage === 'active_set' || !timerState.isPaused);

  useEffect(() => {
    if (isWakeLocked) {
      activateKeepAwakeAsync(WAKE_LOCK_TAG).catch(() => {});
    } else {
      deactivateKeepAwake(WAKE_LOCK_TAG);
    }
    return () => {
      deactivateKeepAwake(WAKE_LOCK_TAG);
    };
  }, [isWakeLocked]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const currentExercise = resolvedExercises[exerciseIndex];
  const nextExercise = resolvedExercises[nextPtr.exerciseIndex];

  const loadInputsForItem = useCallback(
    (exIdx: number, prevCompleted: PlayerDraftSet[]) => {
      const target = resolvedExercises[exIdx];
      if (!target) return;
      const lastInSession = [...prevCompleted]
        .reverse()
        .find((s) => s.slot === target.slot);
      if (lastInSession) {
        setWeight(lastInSession.weight);
        setReps(target.isTimed ? lastInSession.durationSec ?? target.durationSec ?? 30 : lastInSession.reps);
        setRir(lastInSession.rir);
        return;
      }
      const sug = suggestions.get(target.slot);
      setWeight(sug?.suggestedWeight ?? (equipment.unit === 'lbs' ? 15 : 8));
      setReps(target.isTimed ? target.durationSec ?? 30 : target.repMin);
      setRir(target.isDeload ? 3 : 2);
    },
    [resolvedExercises, suggestions, equipment.unit]
  );

  const buildSnapshot = useCallback(
    (timerOverride?: CountdownTimerState): SavedActiveSession | null => {
      if (stage === 'completed' || completedFlagRef.current) return null;
      const t = timerOverride ?? timerState;
      return {
        workoutType,
        week: phaseInfo.week,
        stage,
        warmupIndex,
        exerciseIndex,
        setNumber,
        side,
        remainingMs: t.remainingMs,
        segmentDurationMs: t.segmentDurationMs,
        elapsedWorkoutMs: Math.max(elapsedWorkoutMsRef.current, t.elapsedWorkoutMs),
        startedAt: startedAtRef.current,
        savedAt: new Date().toISOString(),
        equipmentSnapshot: JSON.stringify({
          hasBench: equipment.hasBench,
          hasPullUpStand: equipment.hasPullUpStand,
        }),
        completedSets,
        pendingWeight: weight,
        pendingReps: reps,
        pendingRir: rir,
        nextExerciseIndex: nextPtr.exerciseIndex,
        nextSetNumber: nextPtr.setNumber,
        nextSide: nextPtr.side,
      };
    },
    [
      stage,
      timerState,
      workoutType,
      phaseInfo.week,
      warmupIndex,
      exerciseIndex,
      setNumber,
      side,
      equipment.hasBench,
      equipment.hasPullUpStand,
      completedSets,
      weight,
      reps,
      rir,
      nextPtr,
    ]
  );

  // Persist snapshot + auto-pause when AppState goes background / inactive
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        if (stage === 'completed' || completedFlagRef.current) return;
        setTimerState((prev) => {
          const paused = stage === 'active_set' ? prev : pauseCountdownTimer(prev, Date.now());
          const snap = buildSnapshot(paused);
          if (snap) {
            persistActiveSession(snap).catch(() => {});
          }
          return paused;
        });
      }
    });
    return () => sub.remove();
  }, [stage, buildSnapshot, persistActiveSession]);

  // Intercept Android hardware / gesture Back button during active workout
  const handleConfirmExit = useCallback(() => {
    if (stage === 'completed') {
      navigation.goBack();
      return;
    }
    Alert.alert(
      'Pause Workout?',
      'Save your progress to resume right where you left off, or discard this session.',
      [
        { text: 'Keep Lifting', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: async () => {
            completedFlagRef.current = true;
            stopSpeech();
            await discardActiveSession();
            navigation.goBack();
          },
        },
        {
          text: 'Save & Pause',
          onPress: async () => {
            stopSpeech();
            const paused = stage === 'active_set' ? timerState : pauseCountdownTimer(timerState, Date.now());
            const snap = buildSnapshot(paused);
            if (snap) {
              await persistActiveSession(snap);
            }
            navigation.goBack();
          },
        },
      ]
    );
  }, [stage, timerState, buildSnapshot, persistActiveSession, discardActiveSession, navigation]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleConfirmExit();
      return true;
    });
    return () => sub.remove();
  }, [handleConfirmExit]);

  // Transition helper when a timed segment finishes (pre_roll, warmup, rest)
  const handleSegmentComplete = useCallback(
    (completedMode: CountdownTimerState['mode']) => {
      if (completedMode === 'pre_roll') {
        if (settings.includeWarmupByDefault) {
          setStage('warmup');
          setWarmupIndex(0);
          setTimerState(
            createCountdownTimer('warmup', WARMUP_SEGMENT_DURATION_SEC, {
              elapsedWorkoutMs: elapsedWorkoutMsRef.current,
            })
          );
          playChimeThenSpeak(
            'rest_end',
            `Warm up. ${WARMUP_EXERCISES[0].shortName}`,
            settings.chimesEnabled,
            settings.voiceCuesEnabled
          );
        } else {
          setStage('active_set');
          playChimeThenSpeak(
            'rest_end',
            `Begin ${resolvedExercises[0]?.exercise.shortName ?? 'first exercise'}`,
            settings.chimesEnabled,
            settings.voiceCuesEnabled
          );
        }
      } else if (completedMode === 'warmup') {
        const nextIdx = warmupIndex + 1;
        if (nextIdx < WARMUP_EXERCISES.length) {
          setWarmupIndex(nextIdx);
          setTimerState(
            createCountdownTimer('warmup', WARMUP_SEGMENT_DURATION_SEC, {
              elapsedWorkoutMs: elapsedWorkoutMsRef.current,
            })
          );
          playChimeThenSpeak(
            'set_complete',
            `Next warm up: ${WARMUP_EXERCISES[nextIdx].shortName}`,
            settings.chimesEnabled,
            settings.voiceCuesEnabled
          );
        } else {
          setStage('active_set');
          playChimeThenSpeak(
            'rest_end',
            `Warm up complete. Start ${resolvedExercises[0]?.exercise.shortName ?? 'lifting'}`,
            settings.chimesEnabled,
            settings.voiceCuesEnabled
          );
          triggerHaptic('success', settings.hapticsEnabled);
        }
      } else if (completedMode === 'rest') {
        setExerciseIndex(nextPtr.exerciseIndex);
        setSetNumber(nextPtr.setNumber);
        setSide(nextPtr.side);
        setStage('active_set');
        const nextEx = resolvedExercises[nextPtr.exerciseIndex];
        playChimeThenSpeak(
          'rest_end',
          `Next set: ${nextEx?.exercise.shortName ?? 'go'}${nextPtr.side === 'right' ? ', right side' : ''}`,
          settings.chimesEnabled,
          settings.voiceCuesEnabled
        );
        triggerHaptic('medium', settings.hapticsEnabled);
      }
    },
    [
      settings.includeWarmupByDefault,
      settings.chimesEnabled,
      settings.voiceCuesEnabled,
      settings.hapticsEnabled,
      warmupIndex,
      nextPtr,
      resolvedExercises,
    ]
  );

  // 100ms wall-clock polling interval during pre_roll / warmup / rest
  useEffect(() => {
    if (stage === 'active_set' || stage === 'completed' || timerState.isPaused) {
      return;
    }

    const id = setInterval(() => {
      const now = Date.now();
      setTimerState((prev) => {
        if (prev.isPaused) return prev;
        const { state: next, events } = advanceCountdownTimer(prev, now);
        elapsedWorkoutMsRef.current = next.elapsedWorkoutMs;

        for (const ev of events) {
          if (ev.type === 'REST_WARNING_10S') {
            playChime('rest_warning', settings.chimesEnabled);
            triggerHaptic('warning', settings.hapticsEnabled);
          } else if (ev.type === 'COUNTDOWN_TICK') {
            playChime('tick', settings.chimesEnabled);
            triggerHaptic('light', settings.hapticsEnabled);
          } else if (ev.type === 'SEGMENT_COMPLETE') {
            setTimeout(() => handleSegmentComplete(ev.mode), 0);
          }
        }
        return next;
      });
    }, 100);

    return () => clearInterval(id);
  }, [
    stage,
    timerState.isPaused,
    settings.chimesEnabled,
    settings.hapticsEnabled,
    handleSegmentComplete,
  ]);

  // Also track active lifting elapsed seconds gently
  useEffect(() => {
    if (stage !== 'active_set') return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      elapsedWorkoutMsRef.current += now - last;
      last = now;
    }, 1000);
    return () => clearInterval(id);
  }, [stage]);

  const finishSession = useCallback(
    async (allSets: PlayerDraftSet[]) => {
      completedFlagRef.current = true;
      const completedAt = new Date().toISOString();
      const durationSec = Math.max(
        60,
        Math.round(elapsedWorkoutMsRef.current / 1000)
      );

      let totalVolume = 0;
      for (const s of allSets) {
        const ex = resolvedExercises.find((e) => e.slot === s.slot)?.exercise;
        totalVolume += computeSetVolume(
          s.weight,
          s.durationSec ? 1 : s.reps,
          Boolean(ex?.isLoadPerHand),
          s.side
        );
      }
      totalVolume = Math.round(totalVolume);
      const prsBeaten = countPrsBeaten(allSets, setLogs);

      await completeWorkout(
        {
          date: today,
          workoutType,
          title: template.title,
          week: phaseInfo.week,
          phase: phaseInfo.phase,
          isDeload: phaseInfo.isDeloadWeek,
          startedAt: startedAtRef.current,
          completedAt,
          durationSec,
          totalVolume,
          unit: equipment.unit,
          totalSetsCompleted: allSets.length,
          prsBeaten,
          equipmentSnapshot: JSON.stringify({
            hasBench: equipment.hasBench,
            hasPullUpStand: equipment.hasPullUpStand,
          }),
          notes: '',
        },
        allSets
      );

      // Compute next-session double-progression recommendations including today's sets
      const fakeTodayLogs = allSets.map((s, idx) => ({
        id: 1_000_000 + idx,
        sessionId: 999_999,
        date: today,
        workoutType,
        movementSlot: s.slot,
        exerciseId: s.exerciseId,
        setNumber: s.setNumber,
        side: s.side,
        weight: s.weight,
        unit: equipment.unit,
        reps: s.reps,
        durationSec: s.durationSec,
        rir: s.rir,
        tempoLabel: s.tempoLabel,
        completedAt: s.completedAt,
      }));
      const combined = [...fakeTodayLogs, ...setLogs];
      const nextSuggestions = resolvedExercises.map((ex) => {
        const sug = computeProgressionSuggestion(
          ex.slot,
          ex.exercise.id,
          ex.repMin,
          ex.repMax,
          combined,
          equipment,
          phaseInfo.isDeloadWeek
        );
        return {
          name: ex.exercise.shortName,
          headline: sug.headline,
          detail: sug.detail,
        };
      });

      setSummary({
        totalVolume,
        durationSec,
        prsBeaten,
        setsCount: allSets.length,
        nextSuggestions,
      });
      setStage('completed');
      playChimeThenSpeak(
        'workout_complete',
        'Workout complete. Great job. Ready for your PelviFlow cool down.',
        settings.chimesEnabled,
        settings.voiceCuesEnabled
      );
      triggerHaptic('success', settings.hapticsEnabled);
    },
    [
      resolvedExercises,
      setLogs,
      completeWorkout,
      today,
      workoutType,
      template.title,
      phaseInfo,
      equipment,
      settings.chimesEnabled,
      settings.voiceCuesEnabled,
      settings.hapticsEnabled,
    ]
  );

  const handleCompleteSet = useCallback(async () => {
    if (!currentExercise) return;
    const draft: PlayerDraftSet = {
      slot: currentExercise.slot,
      exerciseId: currentExercise.exercise.id,
      setNumber,
      side,
      weight,
      reps: currentExercise.isTimed ? 1 : reps,
      durationSec: currentExercise.isTimed ? reps : null,
      rir,
      tempoLabel: currentExercise.tempo.label,
      completedAt: new Date().toISOString(),
    };
    const updatedSets = [...completedSets, draft];
    setCompletedSets(updatedSets);

    playChime('set_complete', settings.chimesEnabled);
    triggerHaptic('success', settings.hapticsEnabled);

    // Determine next (exerciseIndex, setNumber, side)
    let nEx = exerciseIndex;
    let nSet = setNumber;
    let nSide: 'both' | 'left' | 'right' = side;
    let restSec = currentExercise.restSec;

    if (currentExercise.exercise.unilateral && side === 'left') {
      nSide = 'right';
      restSec = Math.min(20, restSec); // quick brief breath switch between left & right
    } else if (setNumber < currentExercise.sets) {
      nSet = setNumber + 1;
      nSide = currentExercise.exercise.unilateral ? 'left' : 'both';
    } else if (exerciseIndex + 1 < resolvedExercises.length) {
      nEx = exerciseIndex + 1;
      nSet = 1;
      nSide = resolvedExercises[nEx].exercise.unilateral ? 'left' : 'both';
      loadInputsForItem(nEx, updatedSets);
    } else {
      await finishSession(updatedSets);
      return;
    }

    setNextPtr({ exerciseIndex: nEx, setNumber: nSet, side: nSide });
    const nextTimer = createCountdownTimer('rest', restSec, {
      elapsedWorkoutMs: elapsedWorkoutMsRef.current,
    });
    setTimerState(nextTimer);
    setStage('rest');

    // Persist snapshot immediately after every logged set for crash safety
    const snap = buildSnapshot(nextTimer);
    if (snap) {
      snap.completedSets = updatedSets;
      snap.stage = 'rest';
      snap.nextExerciseIndex = nEx;
      snap.nextSetNumber = nSet;
      snap.nextSide = nSide;
      persistActiveSession(snap).catch(() => {});
    }
  }, [
    currentExercise,
    setNumber,
    side,
    weight,
    reps,
    rir,
    completedSets,
    exerciseIndex,
    resolvedExercises,
    settings.chimesEnabled,
    settings.hapticsEnabled,
    loadInputsForItem,
    finishSession,
    buildSnapshot,
    persistActiveSession,
  ]);

  const handleLaunchPelviFlow = async () => {
    const res = await launchPelviFlowCoolDown();
    if (!res.launched) {
      setPelviFlowFallback(res.message);
    }
  };

  // Pre-Roll Stage (3s "Get Ready")
  if (stage === 'pre_roll') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
        <View style={styles.centerScreen}>
          <Text style={[styles.kicker, { color: theme.colors.accentBright }]}>
            WORKOUT {workoutType} • GET READY
          </Text>
          <CircularTimer
            remainingMs={timerState.remainingMs}
            totalDurationMs={timerState.segmentDurationMs}
            size={210}
            label="STARTING"
            isPaused={timerState.isPaused}
          />
          <Text style={[styles.readySub, { color: theme.colors.textSecondary }]}>
            Set your space and breathe smoothly. Never hold your breath on heavy reps.
          </Text>
          <View style={styles.rowBtns}>
            <SecondaryButton
              label={timerState.isPaused ? 'Resume' : 'Pause'}
              icon={timerState.isPaused ? 'play' : 'pause'}
              onPress={() =>
                setTimerState((prev) =>
                  prev.isPaused ? resumeCountdownTimer(prev) : pauseCountdownTimer(prev)
                )
              }
            />
            <PrimaryButton
              label="Skip to Start"
              icon="arrow-forward"
              onPress={() => handleSegmentComplete('pre_roll')}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // Dynamic 3-Minute Warm-Up Stage
  if (stage === 'warmup') {
    const drill = WARMUP_EXERCISES[warmupIndex] ?? WARMUP_EXERCISES[0];
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
        <ScrollView contentContainerStyle={styles.playerScroll}>
          <View style={styles.playerHeader}>
            <Pressable onPress={handleConfirmExit} hitSlop={10}>
              <Ionicons name="close" size={26} color={theme.colors.text} />
            </Pressable>
            <Text style={[styles.headerBadge, { color: theme.colors.accentBright }]}>
              DYNAMIC WARM-UP • {warmupIndex + 1}/{WARMUP_EXERCISES.length}
            </Text>
            <Pressable
              onPress={() => {
                setStage('active_set');
                triggerHaptic('light', settings.hapticsEnabled);
              }}
              hitSlop={10}
            >
              <Text style={[styles.skipLink, { color: theme.colors.primaryLight }]}>Skip Warm-Up</Text>
            </Pressable>
          </View>

          <Text style={[styles.exerciseTitle, { color: theme.colors.text }]}>{drill.name}</Text>
          <ExerciseAnimator
            poseId={drill.poseId}
            tempo={drill.defaultTempo}
            isPlaying={!timerState.isPaused}
            height={215}
            showBreathPill
            showUniversalCue
          />

          <View style={{ alignItems: 'center', marginVertical: 6 }}>
            <CircularTimer
              remainingMs={timerState.remainingMs}
              totalDurationMs={timerState.segmentDurationMs}
              size={140}
              strokeWidth={10}
              label="WARM-UP"
              accentColor={theme.colors.primaryLight}
              isPaused={timerState.isPaused}
            />
          </View>

          <Card style={{ gap: 6 }}>
            <Text style={[styles.tipTitle, { color: theme.colors.primaryLight }]}>
              Pelvic-Safe Cue
            </Text>
            <Text style={[styles.tipBody, { color: theme.colors.textSecondary }]}>
              {drill.pelvicSafetyTip}
            </Text>
          </Card>

          <View style={styles.rowBtns}>
            <SecondaryButton
              label={timerState.isPaused ? 'Resume' : 'Pause'}
              icon={timerState.isPaused ? 'play' : 'pause'}
              style={{ flex: 1 }}
              onPress={() =>
                setTimerState((prev) =>
                  prev.isPaused ? resumeCountdownTimer(prev) : pauseCountdownTimer(prev)
                )
              }
            />
            <PrimaryButton
              label={warmupIndex + 1 < WARMUP_EXERCISES.length ? 'Next Drill' : 'Start Lifting'}
              icon="arrow-forward"
              style={{ flex: 1 }}
              onPress={() => handleSegmentComplete('warmup')}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Completed Summary Stage + PelviFlow Handoff
  if (stage === 'completed' && summary) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
        <ScrollView contentContainerStyle={styles.playerScroll}>
          <View style={styles.doneHero}>
            <View
              style={[
                styles.doneIcon,
                { backgroundColor: theme.colors.surfaceEmerald, borderColor: theme.colors.primaryLight },
              ]}
            >
              <Ionicons name="trophy" size={38} color={theme.colors.accentBright} />
            </View>
            <Text style={[styles.doneTitle, { color: theme.colors.text }]}>
              Session Complete
            </Text>
            <Text style={[styles.doneSub, { color: theme.colors.textSecondary }]}>
              Workout {workoutType} • Week {phaseInfo.week} ({phaseInfo.isDeloadWeek ? 'Deload' : `Phase ${phaseInfo.phase}`})
            </Text>
          </View>

          {/* Summary KPI Row */}
          <View style={styles.kpiRow}>
            <Card style={styles.kpiCard}>
              <Text style={[styles.kpiVal, { color: theme.colors.primaryLight }]}>
                {summary.totalVolume.toLocaleString()}
              </Text>
              <Text style={[styles.kpiLbl, { color: theme.colors.textMuted }]}>
                Volume ({equipment.unit})
              </Text>
            </Card>
            <Card style={styles.kpiCard}>
              <Text style={[styles.kpiVal, { color: theme.colors.accentBright }]}>
                {summary.prsBeaten}
              </Text>
              <Text style={[styles.kpiLbl, { color: theme.colors.textMuted }]}>PRs Beaten</Text>
            </Card>
            <Card style={styles.kpiCard}>
              <Text style={[styles.kpiVal, { color: theme.colors.text }]}>
                {formatMMSS(summary.durationSec)}
              </Text>
              <Text style={[styles.kpiLbl, { color: theme.colors.textMuted }]}>Duration</Text>
            </Card>
          </View>

          {/* Prominent PelviFlow Companion Cool-Down Handoff */}
          <Card
            style={{
              backgroundColor: theme.colors.surfaceEmerald,
              borderColor: theme.colors.primaryLight,
              gap: 10,
            }}
          >
            <Text style={[styles.handoffTitle, { color: theme.colors.text }]}>
              Cool Down in PelviFlow
            </Text>
            <Text style={[styles.handoffDesc, { color: theme.colors.textSecondary }]}>
              Follow your lifting session immediately with a 15-minute pelvic-floor relaxation & reverse-breathing routine.
            </Text>
            <PrimaryButton
              label="Launch PelviFlow Cool-Down"
              icon="open-outline"
              tone="amber"
              onPress={handleLaunchPelviFlow}
            />
            {pelviFlowFallback ? (
              <View
                style={[
                  styles.fallbackBox,
                  { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                ]}
              >
                <Ionicons name="information-circle-outline" size={18} color={theme.colors.accentBright} />
                <Text style={[styles.fallbackText, { color: theme.colors.textSecondary }]}>
                  {pelviFlowFallback}
                </Text>
              </View>
            ) : null}
          </Card>

          {/* Double Progression Suggestions for Next Session */}
          <Card style={{ gap: 10 }}>
            <Text style={[styles.tipTitle, { color: theme.colors.text }]}>
              Next Session Progression Targets
            </Text>
            {summary.nextSuggestions.map((item) => (
              <View
                key={item.name}
                style={[styles.sugRow, { borderTopColor: theme.colors.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sugName, { color: theme.colors.text }]}>{item.name}</Text>
                  <Text style={[styles.sugDetail, { color: theme.colors.textMuted }]}>
                    {item.detail}
                  </Text>
                </View>
                <Text style={[styles.sugBadge, { color: theme.colors.accentBright }]}>
                  {item.headline}
                </Text>
              </View>
            ))}
          </Card>

          <SecondaryButton
            label="Done — Return to Today"
            icon="home-outline"
            onPress={() => navigation.goBack()}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Automatic Rest Overlay Stage
  if (stage === 'rest' && nextExercise) {
    const nextSug = suggestions.get(nextExercise.slot);
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
        <ScrollView contentContainerStyle={styles.playerScroll}>
          <View style={styles.playerHeader}>
            <Pressable onPress={handleConfirmExit} hitSlop={10}>
              <Ionicons name="close" size={26} color={theme.colors.text} />
            </Pressable>
            <Text style={[styles.headerBadge, { color: theme.colors.accentBright }]}>
              REST INTERVAL • {formatMMSS(Math.floor(elapsedWorkoutMsRef.current / 1000))}
            </Text>
            <Text style={[styles.setCountTop, { color: theme.colors.textMuted }]}>
              {completedSets.length} logged
            </Text>
          </View>

          <View style={{ alignItems: 'center', marginVertical: 8 }}>
            <CircularTimer
              remainingMs={timerState.remainingMs}
              totalDurationMs={timerState.segmentDurationMs}
              size={196}
              strokeWidth={13}
              label="RECOVER"
              isPaused={timerState.isPaused}
            />
          </View>

          <View style={styles.restBtnRow}>
            <SecondaryButton
              label="-15s"
              onPress={() => setTimerState((prev) => adjustRestSeconds(prev, -15))}
              style={{ flex: 1 }}
            />
            <SecondaryButton
              label={timerState.isPaused ? 'Resume' : 'Pause'}
              icon={timerState.isPaused ? 'play' : 'pause'}
              onPress={() =>
                setTimerState((prev) =>
                  prev.isPaused ? resumeCountdownTimer(prev) : pauseCountdownTimer(prev)
                )
              }
              style={{ flex: 1.2 }}
            />
            <SecondaryButton
              label="+15s"
              onPress={() => setTimerState((prev) => adjustRestSeconds(prev, 15))}
              style={{ flex: 1 }}
            />
          </View>

          <PrimaryButton
            label="Skip Rest → Start Next Set"
            icon="play-skip-forward"
            tone="amber"
            onPress={() => handleSegmentComplete('rest')}
          />

          {/* Live animated preview of NEXT set / exercise */}
          <Card style={{ gap: 8 }}>
            <Text style={[styles.nextLabel, { color: theme.colors.primaryLight }]}>
              UP NEXT • SET {nextPtr.setNumber}/{nextExercise.sets}
              {nextPtr.side !== 'both' ? ` • ${nextPtr.side.toUpperCase()} SIDE` : ''}
            </Text>
            <Text style={[styles.nextTitle, { color: theme.colors.text }]}>
              {nextExercise.exercise.name}
            </Text>
            <Text style={[styles.nextSub, { color: theme.colors.textSecondary }]}>
              Suggested: {nextSug?.suggestedWeight ?? weight} {equipment.unit} ×{' '}
              {nextExercise.isTimed
                ? `${nextExercise.durationSec ?? 30}s`
                : `${nextExercise.repMin}–${nextExercise.repMax} reps`}{' '}
              • {nextSug?.headline ?? '1–2 RIR'}
            </Text>
            <ExerciseAnimator
              poseId={nextExercise.exercise.poseId}
              tempo={nextExercise.tempo}
              side={nextPtr.side}
              height={165}
              compact
              showBreathPill
            />
          </Card>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Active Working Set Player Stage
  const activeSug = currentExercise ? suggestions.get(currentExercise.slot) : undefined;
  const weightStep = equipment.incrementStep;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.playerScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.playerHeader}>
          <Pressable onPress={handleConfirmExit} hitSlop={10}>
            <Ionicons name="pause-circle-outline" size={28} color={theme.colors.text} />
          </Pressable>
          <Text style={[styles.headerBadge, { color: theme.colors.primaryLight }]}>
            {exerciseIndex + 1}/{resolvedExercises.length} • SET {setNumber}/
            {currentExercise?.sets ?? 3}
            {side !== 'both' ? ` (${side.toUpperCase()})` : ''}
          </Text>
          <Text style={[styles.setCountTop, { color: theme.colors.textMuted }]}>
            {formatMMSS(Math.floor(elapsedWorkoutMsRef.current / 1000))}
          </Text>
        </View>

        {currentExercise ? (
          <>
            <View>
              <Text style={[styles.exerciseTitle, { color: theme.colors.text }]}>
                {currentExercise.exercise.name}
              </Text>
              <Text style={[styles.exerciseMeta, { color: theme.colors.textSecondary }]}>
                Target: {currentExercise.isTimed ? `${currentExercise.durationSec ?? 30}s` : `${currentExercise.repMin}–${currentExercise.repMax} reps`}
                {currentExercise.exercise.unilateral ? '/side' : ''} • Rest {currentExercise.restSec}s •{' '}
                {activeSug?.headline ?? '1–2 RIR'}
              </Text>
            </View>

            <BreathBanner compact />

            <ExerciseAnimator
              poseId={currentExercise.exercise.poseId}
              tempo={activeSug?.suggestedTempo ?? currentExercise.tempo}
              side={side}
              height={210}
              showBreathPill
            />

            {/* Set Logger Card */}
            <Card style={{ gap: 14 }}>
              <View style={styles.loggerGrid}>
                {/* Weight Stepper */}
                <View style={styles.stepperCol}>
                  <Text style={[styles.inputLabel, { color: theme.colors.textMuted }]}>
                    {currentExercise.exercise.isBodyweight
                      ? `ADDED DB (${equipment.unit})`
                      : currentExercise.exercise.isLoadPerHand
                      ? `PER HAND (${equipment.unit})`
                      : `WEIGHT (${equipment.unit})`}
                  </Text>
                  <View style={styles.stepperRow}>
                    <Pressable
                      onPress={() => setWeight((w) => Math.max(0, Math.round((w - weightStep) * 100) / 100))}
                      style={[styles.stepBtn, { backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.borderStrong }]}
                    >
                      <Ionicons name="remove" size={20} color={theme.colors.text} />
                    </Pressable>
                    <Text style={[styles.stepVal, { color: theme.colors.text }]}>{weight}</Text>
                    <Pressable
                      onPress={() => setWeight((w) => Math.round((w + weightStep) * 100) / 100)}
                      style={[styles.stepBtn, { backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.borderStrong }]}
                    >
                      <Ionicons name="add" size={20} color={theme.colors.text} />
                    </Pressable>
                  </View>
                </View>

                {/* Reps / Seconds Stepper */}
                <View style={styles.stepperCol}>
                  <Text style={[styles.inputLabel, { color: theme.colors.textMuted }]}>
                    {currentExercise.isTimed ? 'SECONDS HELD' : 'REPS DONE'}
                  </Text>
                  <View style={styles.stepperRow}>
                    <Pressable
                      onPress={() => setReps((r) => Math.max(1, r - (currentExercise.isTimed ? 5 : 1)))}
                      style={[styles.stepBtn, { backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.borderStrong }]}
                    >
                      <Ionicons name="remove" size={20} color={theme.colors.text} />
                    </Pressable>
                    <Text style={[styles.stepVal, { color: theme.colors.text }]}>
                      {reps}
                      {currentExercise.isTimed ? 's' : ''}
                    </Text>
                    <Pressable
                      onPress={() => setReps((r) => r + (currentExercise.isTimed ? 5 : 1))}
                      style={[styles.stepBtn, { backgroundColor: theme.colors.surfaceSoft, borderColor: theme.colors.borderStrong }]}
                    >
                      <Ionicons name="add" size={20} color={theme.colors.text} />
                    </Pressable>
                  </View>
                </View>
              </View>

              {/* RIR Selector (highlighting 1–2 RIR target) */}
              <View style={{ gap: 6 }}>
                <Text style={[styles.inputLabel, { color: theme.colors.textMuted }]}>
                  REPS IN RESERVE (TARGET: 1–2 RIR)
                </Text>
                <View style={styles.rirRow}>
                  {[0, 1, 2, 3].map((val) => {
                    const active = rir === val;
                    const isSweetSpot = val === 1 || val === 2;
                    return (
                      <Pressable
                        key={val}
                        onPress={() => setRir(val)}
                        style={[
                          styles.rirPill,
                          {
                            backgroundColor: active
                              ? isSweetSpot
                                ? theme.colors.primary
                                : theme.colors.accent
                              : theme.colors.surfaceSoft,
                            borderColor: active
                              ? isSweetSpot
                                ? theme.colors.primaryLight
                                : theme.colors.accentBright
                              : theme.colors.borderStrong,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.rirText,
                            {
                              color: active
                                ? isSweetSpot
                                  ? theme.colors.textOnPrimary
                                  : theme.colors.textOnAccent
                                : theme.colors.textSecondary,
                            },
                          ]}
                        >
                          {val === 3 ? '3+ RIR' : `${val} RIR`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <PrimaryButton
                label="Complete Set → Start Rest Timer"
                icon="checkmark-circle"
                tone="amber"
                onPress={handleCompleteSet}
              />
            </Card>

            {/* Pelvic-Safe Form Tip */}
            <Card style={{ gap: 4 }}>
              <Text style={[styles.tipTitle, { color: theme.colors.primaryLight }]}>
                Pelvic-Safe Lifting Tip
              </Text>
              <Text style={[styles.tipBody, { color: theme.colors.textSecondary }]}>
                {currentExercise.exercise.pelvicSafetyTip}
              </Text>
            </Card>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  centerScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 24,
  },
  kicker: { fontSize: 13, fontWeight: '900', letterSpacing: 2 },
  readySub: { fontSize: 14, textAlign: 'center', lineHeight: 20, maxWidth: 280 },
  rowBtns: { flexDirection: 'row', gap: 10, width: '100%' },
  playerScroll: { padding: 16, paddingBottom: 32, gap: 12 },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBadge: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  skipLink: { fontSize: 12.5, fontWeight: '800' },
  setCountTop: { fontSize: 12, fontWeight: '700' },
  exerciseTitle: { fontSize: 21, fontWeight: '900', letterSpacing: -0.3 },
  exerciseMeta: { fontSize: 12.5, marginTop: 2 },
  loggerGrid: { flexDirection: 'row', gap: 12 },
  stepperCol: { flex: 1, gap: 6 },
  inputLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: { fontSize: 22, fontWeight: '900' },
  rirRow: { flexDirection: 'row', gap: 8 },
  rirPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  rirText: { fontSize: 12, fontWeight: '800' },
  tipTitle: { fontSize: 12.5, fontWeight: '800', letterSpacing: 0.3 },
  tipBody: { fontSize: 12.5, lineHeight: 18 },
  restBtnRow: { flexDirection: 'row', gap: 10 },
  nextLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  nextTitle: { fontSize: 17, fontWeight: '900' },
  nextSub: { fontSize: 12.5 },
  doneHero: { alignItems: 'center', paddingVertical: 12, gap: 6 },
  doneIcon: {
    width: 78,
    height: 78,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  doneTitle: { fontSize: 26, fontWeight: '900' },
  doneSub: { fontSize: 13, fontWeight: '600' },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  kpiVal: { fontSize: 22, fontWeight: '900' },
  kpiLbl: { fontSize: 11, fontWeight: '600', marginTop: 2, textAlign: 'center' },
  handoffTitle: { fontSize: 18, fontWeight: '900' },
  handoffDesc: { fontSize: 13, lineHeight: 18 },
  fallbackBox: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  fallbackText: { flex: 1, fontSize: 12, lineHeight: 17 },
  sugRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  sugName: { fontSize: 13.5, fontWeight: '800' },
  sugDetail: { fontSize: 11.5, marginTop: 1 },
  sugBadge: { fontSize: 11.5, fontWeight: '900', textAlign: 'right', maxWidth: 110 },
});

import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';

export type ChimeKey =
  | 'set_complete'
  | 'rest_warning'
  | 'rest_end'
  | 'workout_complete'
  | 'tick';

const CHIME_SOURCES: Record<ChimeKey, number> = {
  set_complete: require('../../assets/audio/set_complete.wav'),
  rest_warning: require('../../assets/audio/rest_warning.wav'),
  rest_end: require('../../assets/audio/rest_end.wav'),
  workout_complete: require('../../assets/audio/workout_complete.wav'),
  tick: require('../../assets/audio/tick.wav'),
};

const CHIME_DURATION_MS: Record<ChimeKey, number> = {
  set_complete: 580,
  rest_warning: 540,
  rest_end: 760,
  workout_complete: 1480,
  tick: 150,
};

let audioConfigured = false;
let lifecycleGeneration = 0;
let speechSequenceId = 0;
let speechTimeout: ReturnType<typeof setTimeout> | null = null;
const activeSounds: Partial<Record<ChimeKey, Audio.Sound>> = {};

function clearSpeechTimer(): void {
  if (speechTimeout !== null) {
    clearTimeout(speechTimeout);
    speechTimeout = null;
  }
}

export async function initAudioMode(): Promise<void> {
  if (audioConfigured) return;
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      interruptionModeIOS: InterruptionModeIOS.MixWithOthers,
      shouldDuckAndroid: true,
      interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
      staysActiveInBackground: false,
      playThroughEarpieceAndroid: false,
    });
    audioConfigured = true;
  } catch {
    // Non-fatal on emulators/web
  }
}

export async function playChime(key: ChimeKey, enabled: boolean): Promise<void> {
  if (!enabled) return;
  const gen = lifecycleGeneration;
  try {
    await initAudioMode();
    if (gen !== lifecycleGeneration) return;

    let sound = activeSounds[key];
    if (!sound) {
      const created = await Audio.Sound.createAsync(CHIME_SOURCES[key], {
        shouldPlay: false,
        volume: 0.78,
      });
      if (gen !== lifecycleGeneration) {
        await created.sound.unloadAsync().catch(() => {});
        return;
      }
      sound = created.sound;
      activeSounds[key] = sound;
    }
    await sound.setPositionAsync(0).catch(() => {});
    await sound.playAsync();
  } catch {
    // Graceful fallback if audio unavailable
  }
}

export function speakCue(text: string, enabled: boolean): void {
  speechSequenceId += 1;
  clearSpeechTimer();
  if (!enabled || !text) return;
  try {
    Speech.stop();
    Speech.speak(text, {
      language: 'en-US',
      rate: 0.96,
      pitch: 0.98,
    });
  } catch {
    // ignore speech engine errors
  }
}

/**
 * Sequences a chime followed by spoken coaching so voice cues NEVER overlap
 * with chimes and never permanently kill background workout music.
 */
export function playChimeThenSpeak(
  key: ChimeKey,
  text: string,
  chimeEnabled: boolean,
  voiceEnabled: boolean
): void {
  speechSequenceId += 1;
  clearSpeechTimer();
  try {
    Speech.stop();
  } catch {
    // ignore
  }

  if (chimeEnabled) {
    playChime(key, true).catch(() => {});
  }

  if (voiceEnabled && text) {
    const gen = lifecycleGeneration;
    const seq = speechSequenceId;
    const delayMs = chimeEnabled ? Math.min(820, CHIME_DURATION_MS[key]) : 0;
    if (delayMs === 0) {
      speakCue(text, true);
    } else {
      speechTimeout = setTimeout(() => {
        speechTimeout = null;
        if (gen !== lifecycleGeneration || seq !== speechSequenceId) return;
        speakCue(text, true);
      }, delayMs);
    }
  }
}

export function stopSpeech(): void {
  speechSequenceId += 1;
  clearSpeechTimer();
  try {
    Speech.stop();
  } catch {
    // ignore
  }
}

export async function triggerHaptic(
  kind: 'light' | 'medium' | 'success' | 'warning',
  enabled: boolean
): Promise<void> {
  if (!enabled) return;
  try {
    if (kind === 'light') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (kind === 'medium') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else if (kind === 'success') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  } catch {
    // ignore on unsupported devices
  }
}

export async function unloadChimes(): Promise<void> {
  lifecycleGeneration += 1;
  stopSpeech();
  for (const key of Object.keys(activeSounds) as ChimeKey[]) {
    const s = activeSounds[key];
    delete activeSounds[key];
    if (s) {
      try {
        await s.stopAsync().catch(() => {});
        await s.unloadAsync();
      } catch {
        // ignore
      }
    }
  }
  audioConfigured = false;
}

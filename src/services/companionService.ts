import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';
import { withLockSuppression } from './lockGuard';

export const PELVIFLOW_PACKAGE = 'com.pelviflow.app';

export interface CompanionLaunchResult {
  launched: boolean;
  message: string;
}

/**
 * Attempts to open the standalone PelviFlow companion app (com.pelviflow.app)
 * directly after an IronVital lifting session for the 15-minute pelvic relaxation cool-down.
 */
export async function launchPelviFlowCoolDown(): Promise<CompanionLaunchResult> {
  if (Platform.OS !== 'android') {
    return {
      launched: false,
      message:
        'PelviFlow handoff uses Android package launching. Please open PelviFlow manually for your 15-minute pelvic floor relaxation routine.',
    };
  }

  try {
    await withLockSuppression(() =>
      IntentLauncher.startActivityAsync('android.intent.action.MAIN', {
        packageName: PELVIFLOW_PACKAGE,
        category: 'android.intent.category.LAUNCHER',
      })
    );
    return { launched: true, message: 'Opening PelviFlow...' };
  } catch {
    // Fallback attempt via Android intent URI before reporting app missing
    try {
      const intentUri = `intent://#Intent;package=${PELVIFLOW_PACKAGE};action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end`;
      const canOpen = await Linking.canOpenURL(intentUri).catch(() => false);
      if (canOpen) {
        await withLockSuppression(() => Linking.openURL(intentUri));
        return { launched: true, message: 'Opening PelviFlow...' };
      }
    } catch {
      // fall through to clean reminder
    }

    return {
      launched: false,
      message:
        'PelviFlow (com.pelviflow.app) was not detected on this device. Take 15 minutes now for your pelvic-floor relaxation cool-down: diaphragmatic belly breathing, Happy Baby, Deep Squat stretch, and Child’s Pose with zero clenching.',
    };
  }
}

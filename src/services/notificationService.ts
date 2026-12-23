import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'ironvital-reminders';
const REMINDER_TAG = 'ironvital-training-reminder';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermissions(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Strength Training Reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 180, 100, 180],
        lightColor: '#0F4C3A',
      });
    }
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

/**
 * Schedules a discreet daily training reminder with zero sensitive words on the lock screen.
 */
export async function scheduleDailyReminder(
  enabled: boolean,
  hour: number,
  minute: number
): Promise<{ ok: boolean; message: string }> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item.identifier === REMINDER_TAG || item.content.data?.tag === REMINDER_TAG) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }

    if (!enabled) {
      return { ok: true, message: 'Daily training reminder turned off.' };
    }

    const granted = await ensureNotificationPermissions();
    if (!granted) {
      return { ok: false, message: 'Notification permission was not granted.' };
    }

    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_TAG,
      content: {
        title: 'IronVital Check-In',
        body: '35–40 min full-body session or nutrition check awaits today.',
        sound: true,
        data: { tag: REMINDER_TAG },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: Math.max(0, Math.min(23, hour)),
        minute: Math.max(0, Math.min(59, minute)),
        channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
      },
    });

    const hh = String(hour).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');
    return { ok: true, message: `Discreet daily reminder set for ${hh}:${mm}.` };
  } catch {
    return {
      ok: false,
      message: 'Local reminders could not be scheduled on this device.',
    };
  }
}

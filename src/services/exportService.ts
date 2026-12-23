import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { computeNutritionScore } from '../data/nutrition';
import {
  EquipmentSettings,
  NutritionLog,
  ProgramPhaseInfo,
  SetLog,
  WorkoutSession,
} from '../types';
import { withLockSuppression } from './lockGuard';

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function csvCell(raw: string | number | boolean | null | undefined): string {
  const s = String(raw ?? '');
  // Neutralize spreadsheet formula injection (CSV Injection / CWE-1236)
  const neutralized =
    typeof raw === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (neutralized.includes(',') || neutralized.includes('"') || neutralized.includes('\n')) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildProgressCsv(
  sessions: WorkoutSession[],
  setLogs: SetLog[],
  nutritionLogs: NutritionLog[]
): string {
  const lines: string[] = [];
  lines.push('RECORD_TYPE,DATE,WORKOUT,SLOT,EXERCISE_ID,SET,SIDE,WEIGHT,UNIT,REPS,RIR,TEMPO,VOLUME,DURATION_SEC,NUTRITION_SCORE,SLEEP_HRS');

  for (const s of sessions) {
    lines.push(
      [
        'SESSION',
        s.date,
        s.workoutType,
        '',
        '',
        s.totalSetsCompleted,
        '',
        '',
        s.unit,
        '',
        '',
        '',
        Math.round(s.totalVolume),
        s.durationSec,
        '',
        '',
      ]
        .map(csvCell)
        .join(',')
    );
  }

  for (const l of setLogs) {
    lines.push(
      [
        'SET',
        l.date,
        l.workoutType,
        l.movementSlot,
        l.exerciseId,
        l.setNumber,
        l.side,
        l.weight,
        l.unit,
        l.reps,
        l.rir,
        l.tempoLabel,
        Math.round(l.weight * l.reps),
        l.durationSec ?? '',
        '',
        '',
      ]
        .map(csvCell)
        .join(',')
    );
  }

  for (const n of nutritionLogs) {
    lines.push(
      [
        'NUTRITION',
        n.date,
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        `${computeNutritionScore(n)}/6`,
        n.sleepHours,
      ]
        .map(csvCell)
        .join(',')
    );
  }

  return lines.join('\n');
}

export async function exportSummaryPdf(
  sessions: WorkoutSession[],
  setLogs: SetLog[],
  nutritionLogs: NutritionLog[],
  phase: ProgramPhaseInfo,
  equipment: EquipmentSettings,
  today: string
): Promise<{ uri: string; shared: boolean }> {
  const recentSessions = sessions.slice(0, 30);
  const totalVol = sessions.reduce((acc, s) => acc + s.totalVolume, 0);
  const totalPRs = sessions.reduce((acc, s) => acc + s.prsBeaten, 0);
  const avgNutrition =
    nutritionLogs.length > 0
      ? (
          nutritionLogs.reduce((acc, n) => acc + computeNutritionScore(n), 0) /
          nutritionLogs.length
        ).toFixed(1)
      : '—';
  const avgSleep =
    nutritionLogs.length > 0
      ? (
          nutritionLogs.reduce((acc, n) => acc + n.sleepHours, 0) / nutritionLogs.length
        ).toFixed(1)
      : '—';

  const equipText = [
    'Dumbbells',
    equipment.hasBench ? 'Weight Bench' : null,
    equipment.hasPullUpStand ? 'Pull-Up Stand' : null,
  ]
    .filter(Boolean)
    .join(' + ');

  const rowsHtml = recentSessions
    .map(
      (s) => `
      <tr>
        <td>${escapeHtml(s.date)}</td>
        <td>Workout ${escapeHtml(s.workoutType)}</td>
        <td>W${s.week} / P${s.phase}${s.isDeload ? ' (Deload)' : ''}</td>
        <td>${Math.round(s.durationSec / 60)} min</td>
        <td>${s.totalSetsCompleted}</td>
        <td>${Math.round(s.totalVolume).toLocaleString()} ${escapeHtml(s.unit)}</td>
        <td>${s.prsBeaten}</td>
      </tr>`
    )
    .join('');

  const html = `
  <!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #121619; padding: 28px; background: #F6F8F7; }
        .header { border-bottom: 4px solid #0F4C3A; padding-bottom: 14px; margin-bottom: 20px; }
        h1 { margin: 0; color: #0F4C3A; font-size: 24px; }
        .sub { color: #47555B; font-size: 13px; margin-top: 4px; }
        .grid { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 20px; }
        .card { background: #FFFFFF; border: 1px solid #D5DEE0; border-radius: 10px; padding: 12px 16px; min-width: 135px; flex: 1; }
        .label { font-size: 11px; color: #6B7A80; text-transform: uppercase; letter-spacing: 0.6px; }
        .val { font-size: 22px; font-weight: 700; color: #0F4C3A; margin-top: 4px; }
        .amber { color: #D97706; }
        .note-box { background: #E2EFEA; border-left: 4px solid #0F4C3A; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 13px; }
        table { width: 100%; border-collapse: collapse; background: #FFFFFF; font-size: 11px; }
        th { background: #0F4C3A; color: #F6F8F7; text-align: left; padding: 8px; }
        td { border-bottom: 1px solid #D5DEE0; padding: 7px 8px; }
        .footer { margin-top: 22px; font-size: 11px; color: #6B7A80; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>IronVital — Strength & Men's Health Summary</h1>
        <div class="sub">Exported: ${escapeHtml(today)} • Week ${phase.week} (${escapeHtml(phase.phaseName)}) • Active Setup: ${escapeHtml(equipText)}</div>
      </div>
      <div class="grid">
        <div class="card"><div class="label">Sessions Logged</div><div class="val">${sessions.length}</div></div>
        <div class="card"><div class="label">Lifetime Volume</div><div class="val">${Math.round(totalVol).toLocaleString()} ${escapeHtml(equipment.unit)}</div></div>
        <div class="card"><div class="label">PRs Beaten</div><div class="val amber">${totalPRs}</div></div>
        <div class="card"><div class="label">Avg Pillars / Sleep</div><div class="val">${avgNutrition}/6 • ${avgSleep}h</div></div>
      </div>
      <div class="note-box">
        <strong>Safety & Recovery Protocol:</strong><br/>
        • Active lifting capped at 35–45 min, 3 non-consecutive days/week (A/B split).<br/>
        • Continuous breathing cue: <em>Inhale on lower → Exhale smoothly on effort (No Valsalva)</em>, targeting 1–2 RIR.<br/>
        • Total working sets archived: <strong>${setLogs.length}</strong> across ${nutritionLogs.length} nutrition check-in days.
      </div>
      <h3 style="color:#0F4C3A; font-size: 15px; margin-bottom: 8px;">Recent Sessions (${recentSessions.length})</h3>
      <table>
        <thead>
          <tr><th>Date</th><th>Session</th><th>Block</th><th>Duration</th><th>Sets</th><th>Volume</th><th>PRs</th></tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="7">No sessions logged yet.</td></tr>'}
        </tbody>
      </table>
      <div class="footer">Generated 100% offline by IronVital. Follow every lifting session with your PelviFlow 15-minute pelvic relaxation cool-down.</div>
    </body>
  </html>`;

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await withLockSuppression(() =>
      Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Share IronVital Strength Summary PDF',
        UTI: 'com.adobe.pdf',
      })
    );
  }
  return { uri, shared: canShare };
}

export async function exportSummaryCsv(
  sessions: WorkoutSession[],
  setLogs: SetLog[],
  nutritionLogs: NutritionLog[],
  today: string
): Promise<string> {
  const csv = buildProgressCsv(sessions, setLogs, nutritionLogs);
  const fileUri = `${FileSystem.documentDirectory}ironvital-export-${today}.csv`;
  await FileSystem.writeAsStringAsync(fileUri, csv, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await withLockSuppression(() =>
      Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: 'Share IronVital CSV Export',
      })
    );
  }
  return fileUri;
}

export async function shareJsonBackupFile(jsonString: string, today: string): Promise<string> {
  const fileUri = `${FileSystem.documentDirectory}ironvital-backup-${today}.json`;
  await FileSystem.writeAsStringAsync(fileUri, jsonString, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await withLockSuppression(() =>
      Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle: 'Export IronVital Backup JSON',
      })
    );
  }
  return fileUri;
}

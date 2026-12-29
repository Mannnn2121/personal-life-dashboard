import type {
  GymGoal,
  GymSession,
  GymSet,
  PersonalRecord,
  WeightUnit,
} from '../types';
import { estimate1RM, getMonthISO, kgToDisplay, offsetDateISO, toLocalDateISO } from './format';

export interface GymMonthlySummary {
  sessionsCount: number;
  totalVolumeKg: number;
  totalSets: number;
  totalReps: number;
  totalMinutes: number;
  weeklyFrequency: number;
  newPRsCount: number;
}

export interface ExerciseSnapshot {
  lastDate: string | null;
  lastSummary: string;
  lastSets: GymSet[];
  maxWeightKg: number;
  maxVolumeKg: number;
  bestEst1RMKg: number;
}

export type GymChartMetric = 'best_weight' | 'session_volume' | 'reps_at_weight';
export type GymChartRange = '1m' | '3m' | '6m' | 'all';

export interface GymChartPoint {
  date: string;
  value: number;
  detail: string;
}

export function computeAllPersonalRecords(
  sessions: GymSession[],
  sets: GymSet[]
): PersonalRecord[] {
  const sessionMap = new Map(sessions.map((s) => [s.id, s]));
  const groupedByExSession = new Map<string, { exId: string; sessionId: string; date: string; sets: GymSet[] }>();

  for (const s of sets) {
    if (!s.completed || s.reps <= 0 || s.weightKg < 0) continue;
    const session = sessionMap.get(s.sessionId);
    if (!session) continue;
    const key = `${s.exerciseId}::${s.sessionId}`;
    const existing = groupedByExSession.get(key);
    if (existing) {
      existing.sets.push(s);
    } else {
      groupedByExSession.set(key, {
        exId: s.exerciseId,
        sessionId: s.sessionId,
        date: session.date,
        sets: [s],
      });
    }
  }

  const maxWeight = new Map<string, PersonalRecord>();
  const maxVolume = new Map<string, PersonalRecord>();
  const best1RM = new Map<string, PersonalRecord>();

  for (const entry of groupedByExSession.values()) {
    const { exId, sessionId, date, sets: exSets } = entry;
    const topWeight = Math.max(...exSets.map((x) => x.weightKg));
    const totalVol = exSets.reduce((acc, x) => acc + x.weightKg * x.reps, 0);
    const top1RM = Math.max(...exSets.map((x) => estimate1RM(x.weightKg, x.reps)));

    const prevW = maxWeight.get(exId);
    if (!prevW || topWeight > prevW.value || (topWeight === prevW.value && date > prevW.date)) {
      maxWeight.set(exId, {
        id: `pr_w_${exId}`,
        exerciseId: exId,
        type: 'max_weight',
        value: Math.round(topWeight * 10) / 10,
        date,
        sourceSessionId: sessionId,
      });
    }

    const prevV = maxVolume.get(exId);
    if (!prevV || totalVol > prevV.value || (totalVol === prevV.value && date > prevV.date)) {
      maxVolume.set(exId, {
        id: `pr_v_${exId}`,
        exerciseId: exId,
        type: 'max_volume',
        value: Math.round(totalVol * 10) / 10,
        date,
        sourceSessionId: sessionId,
      });
    }

    const prevR = best1RM.get(exId);
    if (!prevR || top1RM > prevR.value || (top1RM === prevR.value && date > prevR.date)) {
      best1RM.set(exId, {
        id: `pr_1rm_${exId}`,
        exerciseId: exId,
        type: 'est_1rm',
        value: Math.round(top1RM * 10) / 10,
        date,
        sourceSessionId: sessionId,
      });
    }
  }

  return [...maxWeight.values(), ...maxVolume.values(), ...best1RM.values()];
}

export function computeMonthlySummary(
  sessions: GymSession[],
  sets: GymSet[],
  monthISO: string = getMonthISO()
): GymMonthlySummary {
  const monthSessions = sessions.filter((s) => s.date.startsWith(monthISO));
  const sessionIds = new Set(monthSessions.map((s) => s.id));
  const monthSets = sets.filter((s) => sessionIds.has(s.sessionId) && s.completed);

  const totalVolumeKg = monthSets.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
  const totalReps = monthSets.reduce((sum, s) => sum + s.reps, 0);
  const totalMinutes = monthSessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

  // Weekly frequency calculated over the past 28 days for a calm, fair average
  const cutoff28 = offsetDateISO(-27);
  const recentSessions = sessions.filter((s) => s.date >= cutoff28 && s.date <= toLocalDateISO());
  const weeklyFrequency = Math.round((recentSessions.length / 4) * 10) / 10;

  // Count genuine new Max Weight PR milestones achieved this month (beating previous best weight)
  const chronological = sessions
    .slice()
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  const bestWeightSoFar = new Map<string, number>();
  let newPRsCount = 0;

  for (const session of chronological) {
    const sSets = sets.filter((s) => s.sessionId === session.id && s.completed && s.reps > 0 && s.weightKg > 0);
    const exMax = new Map<string, number>();
    for (const st of sSets) {
      exMax.set(st.exerciseId, Math.max(exMax.get(st.exerciseId) ?? 0, st.weightKg));
    }
    for (const [exId, weight] of exMax.entries()) {
      const prevBest = bestWeightSoFar.get(exId);
      if (prevBest === undefined) {
        bestWeightSoFar.set(exId, weight);
      } else if (weight > prevBest) {
        if (session.date.startsWith(monthISO)) {
          newPRsCount += 1;
        }
        bestWeightSoFar.set(exId, weight);
      }
    }
  }

  return {
    sessionsCount: monthSessions.length,
    totalVolumeKg: Math.round(totalVolumeKg),
    totalSets: monthSets.length,
    totalReps,
    totalMinutes,
    weeklyFrequency,
    newPRsCount,
  };
}

export function getExerciseSnapshot(
  exerciseId: string,
  sessions: GymSession[],
  sets: GymSet[],
  unit: WeightUnit
): ExerciseSnapshot {
  const sessionMap = new Map(sessions.map((s) => [s.id, s]));
  const exSets = sets.filter((s) => s.exerciseId === exerciseId && s.completed);

  if (exSets.length === 0) {
    return {
      lastDate: null,
      lastSummary: 'Belum ada catatan',
      lastSets: [],
      maxWeightKg: 0,
      maxVolumeKg: 0,
      bestEst1RMKg: 0,
    };
  }

  const bySession = new Map<string, { session: GymSession; sets: GymSet[] }>();
  for (const s of exSets) {
    const sess = sessionMap.get(s.sessionId);
    if (!sess) continue;
    const entry = bySession.get(s.sessionId);
    if (entry) entry.sets.push(s);
    else bySession.set(s.sessionId, { session: sess, sets: [s] });
  }

  const sorted = [...bySession.values()].sort((a, b) =>
    `${b.session.date} ${b.session.time}`.localeCompare(`${a.session.date} ${a.session.time}`)
  );

  const latest = sorted[0];
  const latestSets = latest.sets.sort((a, b) => a.setNumber - b.setNumber);
  const avgWeight = Math.max(...latestSets.map((s) => s.weightKg));
  const avgReps = Math.round(latestSets.reduce((sum, s) => sum + s.reps, 0) / latestSets.length);
  const displayWeight = kgToDisplay(avgWeight, unit);

  const allPRs = computeAllPersonalRecords(sessions, sets).filter((p) => p.exerciseId === exerciseId);

  return {
    lastDate: latest.session.date,
    lastSummary: `${displayWeight} ${unit} • ${latestSets.length} × ${avgReps}`,
    lastSets: latestSets,
    maxWeightKg: allPRs.find((p) => p.type === 'max_weight')?.value ?? 0,
    maxVolumeKg: allPRs.find((p) => p.type === 'max_volume')?.value ?? 0,
    bestEst1RMKg: allPRs.find((p) => p.type === 'est_1rm')?.value ?? 0,
  };
}

export function getAvailableWeightsForExercise(
  exerciseId: string,
  sets: GymSet[],
  unit: WeightUnit
): number[] {
  const weights = new Set<number>();
  for (const s of sets) {
    if (s.exerciseId === exerciseId && s.completed && s.weightKg > 0) {
      weights.add(kgToDisplay(s.weightKg, unit));
    }
  }
  return [...weights].sort((a, b) => a - b);
}

export function buildExerciseChartData(
  exerciseId: string,
  sessions: GymSession[],
  sets: GymSet[],
  metric: GymChartMetric,
  range: GymChartRange,
  unit: WeightUnit,
  targetWeightDisplay?: number
): GymChartPoint[] {
  const cutoff =
    range === '1m'
      ? offsetDateISO(-30)
      : range === '3m'
        ? offsetDateISO(-90)
        : range === '6m'
          ? offsetDateISO(-180)
          : '0000-00-00';

  const filteredSessions = sessions
    .filter((s) => s.date >= cutoff)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const points: GymChartPoint[] = [];

  for (const session of filteredSessions) {
    const exSets = sets.filter(
      (s) => s.sessionId === session.id && s.exerciseId === exerciseId && s.completed
    );
    if (exSets.length === 0) continue;

    if (metric === 'best_weight') {
      const bestKg = Math.max(...exSets.map((s) => s.weightKg));
      const val = kgToDisplay(bestKg, unit);
      points.push({
        date: session.date,
        value: val,
        detail: `${val} ${unit} (terbaik dari ${exSets.length} set)`,
      });
    } else if (metric === 'session_volume') {
      const volKg = exSets.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
      const val = Math.round(unit === 'lb' ? volKg * 2.20462262 : volKg);
      points.push({
        date: session.date,
        value: val,
        detail: `${val.toLocaleString('id-ID')} ${unit} total volume`,
      });
    } else {
      const target = targetWeightDisplay ?? kgToDisplay(exSets[0].weightKg, unit);
      const matching = exSets.filter((s) => Math.abs(kgToDisplay(s.weightKg, unit) - target) <= 0.6);
      if (matching.length === 0) continue;
      const totalReps = matching.reduce((sum, s) => sum + s.reps, 0);
      points.push({
        date: session.date,
        value: totalReps,
        detail: `${totalReps} reps total di ${target} ${unit} (${matching.length} set)`,
      });
    }
  }

  return points;
}

export interface GoalProgressResult {
  currentValue: number;
  targetValue: number;
  percent: number;
  unitLabel: string;
  definitionLabel: string;
  isReached: boolean;
}

export function computeGoalProgress(
  goal: GymGoal,
  sessions: GymSession[],
  sets: GymSet[],
  unit: WeightUnit
): GoalProgressResult {
  const monthSessions = sessions.filter((s) => s.date.startsWith(goal.month));
  const sessionIds = new Set(monthSessions.map((s) => s.id));
  const monthSets = sets.filter((s) => sessionIds.has(s.sessionId) && s.completed);

  if (goal.type === 'sessions_count') {
    const current = monthSessions.length;
    return {
      currentValue: current,
      targetValue: goal.targetValue,
      percent: Math.min(100, Math.round((current / Math.max(1, goal.targetValue)) * 100)),
      unitLabel: 'sesi',
      definitionLabel: 'Jumlah sesi tersimpan bulan ini',
      isReached: current >= goal.targetValue,
    };
  }

  if (goal.type === 'monthly_hours') {
    const hours = Math.round((monthSessions.reduce((sum, s) => sum + s.durationMinutes, 0) / 60) * 10) / 10;
    return {
      currentValue: hours,
      targetValue: goal.targetValue,
      percent: Math.min(100, Math.round((hours / Math.max(0.1, goal.targetValue)) * 100)),
      unitLabel: 'jam',
      definitionLabel: 'Total durasi latihan bulan ini',
      isReached: hours >= goal.targetValue,
    };
  }

  if (goal.type === 'weekly_frequency') {
    const cutoff28 = offsetDateISO(-27);
    const freq = Math.round((sessions.filter((s) => s.date >= cutoff28).length / 4) * 10) / 10;
    return {
      currentValue: freq,
      targetValue: goal.targetValue,
      percent: Math.min(100, Math.round((freq / Math.max(0.1, goal.targetValue)) * 100)),
      unitLabel: '×/minggu',
      definitionLabel: 'Rata-rata frekuensi 4 minggu terakhir',
      isReached: freq >= goal.targetValue,
    };
  }

  const exSets = monthSets.filter((s) => s.exerciseId === goal.exerciseId);
  const allExSets = sets.filter((s) => s.exerciseId === goal.exerciseId && s.completed);
  const pool = exSets.length > 0 ? exSets : allExSets;

  if (goal.type === 'exercise_weight_1set') {
    const bestKg = pool.length > 0 ? Math.max(...pool.map((s) => s.weightKg)) : 0;
    const current = kgToDisplay(bestKg, unit);
    const target = kgToDisplay(goal.targetValue, unit);
    return {
      currentValue: current,
      targetValue: target,
      percent: Math.min(100, Math.round((current / Math.max(1, target)) * 100)),
      unitLabel: unit,
      definitionLabel: 'Definisi: Beban terbaik 1 set',
      isReached: current >= target,
    };
  }

  // exercise_est_1rm
  const best1RMKg = pool.length > 0 ? Math.max(...pool.map((s) => estimate1RM(s.weightKg, s.reps))) : 0;
  const current = kgToDisplay(best1RMKg, unit);
  const target = kgToDisplay(goal.targetValue, unit);
  return {
    currentValue: current,
    targetValue: target,
    percent: Math.min(100, Math.round((current / Math.max(1, target)) * 100)),
    unitLabel: unit,
    definitionLabel: 'Definisi: Estimasi 1RM (rumus Epley)',
    isReached: current >= target,
  };
}

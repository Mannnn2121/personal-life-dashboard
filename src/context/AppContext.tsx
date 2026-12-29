import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import type {
  ActivityLog,
  AppState,
  AppView,
  BodyMetric,
  Budget,
  Course,
  DailyTask,
  Exercise,
  FocusSession,
  GymGoal,
  GymSchedule,
  GymSession,
  GymSet,
  Habit,
  HomeWidgetConfig,
  MathScore,
  PlaylistTrack,
  ShoppingItem,
  SleepLog,
  StoredFile,
  StudyMaterial,
  StudyTask,
  ToolId,
  Transaction,
  UserProfile,
  WaterLog,
  WeightUnit,
} from '../types';
import { createEmptyData, createSeedData } from '../db/seedData';
import { deleteFilePayload, loadAppState, saveAppState, saveFilePayload } from '../db/storage';
import { createId, toLocalDateISO } from '../utils/format';
import {
  formatReminderLead,
  getAlarmModeLabel,
  getEffectiveAlarmMode,
  getUpcomingAlarmTrigger,
  initNativeNotificationChannels,
  playGentleAlarmChime,
  showBrowserCourseNotification,
  syncNativeCourseAlarms,
} from '../utils/courseAlarm';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'calm' | 'success' | 'warn';
}

export interface ComputedNotification {
  id: string;
  title: string;
  detail: string;
  targetView: AppView;
  tone: 'info' | 'amber' | 'sage';
}

interface AppContextValue {
  state: AppState;
  loaded: boolean;
  view: AppView;
  setView: (v: AppView) => void;
  selectedGymExerciseId: string | null;
  setSelectedGymExerciseId: (id: string | null) => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  unlockedPin: string | null;
  setUnlockedPin: (pin: string | null) => void;
  notifications: ComputedNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Profile & global
  completeOnboarding: (opts: { name: string; startMode: 'seed' | 'empty'; weightUnit: WeightUnit }) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateHomeWidgets: (widgets: HomeWidgetConfig[]) => void;
  replaceAllState: (next: AppState) => void;
  resetToSeedData: () => void;
  resetToEmptyData: () => void;

  // Study
  addCourse: (course: Omit<Course, 'id'>) => void;
  addCoursesBatch: (courses: Omit<Course, 'id'>[]) => void;
  updateCourse: (course: Course) => void;
  deleteCourse: (id: string) => void;
  activeAlarm: { course: Course; firedAt: string } | null;
  dismissActiveAlarm: () => void;
  triggerTestAlarm: (course: Course) => void;
  addStudyTask: (task: Omit<StudyTask, 'id' | 'createdAt'>) => void;
  updateStudyTask: (task: StudyTask) => void;
  deleteStudyTask: (id: string) => void;
  addStudyMaterial: (mat: Omit<StudyMaterial, 'id' | 'updatedAt' | 'linkedFileId'>) => void;
  deleteStudyMaterial: (id: string) => void;

  // Finance
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (tx: Transaction) => void;
  deleteTransaction: (id: string) => void;
  upsertBudget: (budget: Budget) => void;

  // Health
  addWaterLog: (amountMl: number, noteTime?: string) => void;
  deleteWaterLog: (id: string) => void;
  addSleepLog: (log: Omit<SleepLog, 'id'>) => void;
  deleteSleepLog: (id: string) => void;
  addBodyMetric: (metric: Omit<BodyMetric, 'id'>) => void;
  deleteBodyMetric: (id: string) => void;
  upsertManualActivity: (date: string, steps: number, minutes: number, note?: string) => void;

  // Gym
  addExercise: (ex: Omit<Exercise, 'id'>) => Exercise;
  saveGymWorkout: (payload: {
    sessionId?: string;
    date: string;
    time: string;
    durationMinutes: number;
    note: string;
    sets: { exerciseId: string; setNumber: number; weightKg: number; reps: number; completed: boolean }[];
  }) => void;
  deleteGymSession: (sessionId: string) => void;
  addGymGoal: (goal: Omit<GymGoal, 'id'>) => void;
  deleteGymGoal: (id: string) => void;
  addGymSchedule: (sch: Omit<GymSchedule, 'id' | 'completed'>) => void;
  toggleGymScheduleDone: (id: string) => void;
  deleteGymSchedule: (id: string) => void;

  // Files
  addStoredFile: (meta: Omit<StoredFile, 'id' | 'createdAt' | 'lastOpenedAt'>, payload?: string) => Promise<StoredFile>;
  updateStoredFile: (file: StoredFile) => void;
  markFileOpened: (id: string) => void;
  deleteStoredFile: (id: string) => Promise<void>;

  // Productivity
  addDailyTask: (task: Omit<DailyTask, 'id' | 'createdAt'>) => void;
  updateDailyTask: (task: DailyTask) => void;
  deleteDailyTask: (id: string) => void;
  addHabit: (habit: Omit<Habit, 'id' | 'completedDates'>) => void;
  toggleHabitDate: (habitId: string, dateISO: string) => void;
  skipHabitDate: (habitId: string, dateISO: string) => void;
  deleteHabit: (id: string) => void;
  addFocusSession: (session: Omit<FocusSession, 'id' | 'completedAt'>) => void;

  // Tools
  addShoppingItem: (item: Omit<ShoppingItem, 'id' | 'createdAt' | 'checked'>) => void;
  updateShoppingItem: (item: ShoppingItem) => void;
  deleteShoppingItem: (id: string) => void;
  addMathScore: (score: Omit<MathScore, 'id'>) => void;
  addPlaylistTrack: (track: PlaylistTrack) => void;
  deletePlaylistTrack: (id: string) => void;
  trackRecentTool: (toolId: ToolId) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => createSeedData());
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<AppView>('beranda');
  const [selectedGymExerciseId, setSelectedGymExerciseId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [unlockedPin, setUnlockedPin] = useState<string | null>(null);
  const [activeAlarm, setActiveAlarm] = useState<{ course: Course; firedAt: string } | null>(null);
  const firedAlarmKeysRef = useRef<Set<string>>(new Set());
  const alarmChimeTimerRef = useRef<number | null>(null);
  const saveTimer = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    loadAppState().then((saved) => {
      if (!active) return;
      if (saved && saved.version === 1) {
        setState(saved);
      } else {
        const seed = createSeedData();
        setState(seed);
        saveAppState(seed);
      }
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveAppState(state);
    }, 220);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [state, loaded]);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'calm') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /* ==================== Computed Notifications ==================== */
  const notifications = useMemo<ComputedNotification[]>(() => {
    const list: ComputedNotification[] = [];
    const today = toLocalDateISO();
    const todayDow = new Date().getDay();
    const thisMonth = today.slice(0, 7);

    // Upcoming classes today with alarm mode info
    for (const c of state.courses.filter((x) => x.dayOfWeek === todayDow)) {
      const mode = getEffectiveAlarmMode(c);
      const alarmInfo =
        mode === 'off'
          ? 'Alarm mati'
          : `${getAlarmModeLabel(c)} (${formatReminderLead(c.reminderMinutes)})`;
      list.push({
        id: `notif_cls_${c.id}_${today}`,
        title: `Kelas hari ini: ${c.name}`,
        detail: `${c.startTime}–${c.endTime} • ${c.location} • ${alarmInfo}`,
        targetView: 'study',
        tone: mode === 'sound' ? 'amber' : 'info',
      });
    }

    // Pending study tasks due within 2 days
    const soon = new Date();
    soon.setDate(soon.getDate() + 2);
    const soonISO = toLocalDateISO(soon);
    for (const t of state.studyTasks.filter((x) => x.status !== 'selesai' && x.dueDate <= soonISO)) {
      list.push({
        id: `notif_task_${t.id}`,
        title: `Tugas mendatang: ${t.title}`,
        detail: `${t.courseName} • Tenggat ${t.dueDate}`,
        targetView: 'study',
        tone: 'amber',
      });
    }

    // Gym schedule today or tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowISO = toLocalDateISO(tomorrow);
    for (const gs of state.gymSchedules.filter((x) => !x.completed && (x.date === today || x.date === tomorrowISO))) {
      list.push({
        id: `notif_gym_${gs.id}`,
        title: `Jadwal gym: ${gs.title}`,
        detail: `${gs.date === today ? 'Hari ini' : 'Besok'} pukul ${gs.time} • ${gs.muscleFocus}`,
        targetView: 'gym',
        tone: 'sage',
      });
    }

    // Budget notice (>= 80% used)
    for (const b of state.budgets) {
      if (b.monthlyLimit <= 0) continue;
      const spent = state.transactions
        .filter((t) => t.type === 'pengeluaran' && t.category === b.category && t.date.startsWith(thisMonth))
        .reduce((sum, t) => sum + t.amount, 0);
      const pct = Math.round((spent / b.monthlyLimit) * 100);
      if (pct >= 80) {
        list.push({
          id: `notif_bdg_${b.category}_${thisMonth}`,
          title: `Perhatian ringan anggaran ${b.category}`,
          detail: `Terpakai ${pct}% dari anggaran bulanan.`,
          targetView: 'finance',
          tone: 'amber',
        });
      }
    }

    // Water gentle reminder
    const waterToday = state.waterLogs
      .filter((w) => w.date === today)
      .reduce((sum, w) => sum + w.amountMl, 0);
    if (waterToday < state.profile.waterTargetMl) {
      const sisa = state.profile.waterTargetMl - waterToday;
      list.push({
        id: `notif_water_${today}`,
        title: 'Pengingat minum air',
        detail: `Tercatat ${waterToday.toLocaleString('id-ID')} ml. Masih ada sekitar ${sisa.toLocaleString('id-ID')} ml menuju target harianmu.`,
        targetView: 'health',
        tone: 'info',
      });
    }

    return list;
  }, [state]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !state.readNotificationIds.includes(n.id)).length,
    [notifications, state.readNotificationIds]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) =>
      prev.readNotificationIds.includes(id)
        ? prev
        : { ...prev, readNotificationIds: [...prev.readNotificationIds, id] }
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      readNotificationIds: Array.from(new Set([...prev.readNotificationIds, ...notifications.map((n) => n.id)])),
    }));
  }, [notifications]);

  /* ==================== Profile & Reset ==================== */
  const completeOnboarding = useCallback(
    (opts: { name: string; startMode: 'seed' | 'empty'; weightUnit: WeightUnit }) => {
      const cleanName = opts.name.trim() || 'Pengguna';
      const base = opts.startMode === 'seed' ? createSeedData(cleanName) : createEmptyData(cleanName);
      const next: AppState = {
        ...base,
        profile: {
          ...base.profile,
          name: cleanName,
          weightUnit: opts.weightUnit,
          onboardingCompleted: true,
        },
      };
      setState(next);
      saveAppState(next);
      setView('beranda');
      setUnlockedPin(null);
      notify(`Selamat datang, ${cleanName}!`, 'success');
    },
    [notify]
  );

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  const updateHomeWidgets = useCallback((widgets: HomeWidgetConfig[]) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, homeWidgets: widgets } }));
  }, []);

  const replaceAllState = useCallback((next: AppState) => {
    setState(next);
    saveAppState(next);
  }, []);

  const resetToSeedData = useCallback(() => {
    const keepName = state.profile.name || 'Pengguna';
    const keepUnit = state.profile.weightUnit;
    const base = createSeedData(keepName);
    const seed: AppState = {
      ...base,
      profile: {
        ...base.profile,
        name: keepName,
        weightUnit: keepUnit,
        onboardingCompleted: true,
      },
    };
    setState(seed);
    saveAppState(seed);
    setUnlockedPin(null);
    notify('Data contoh berhasil dipulihkan', 'success');
  }, [state.profile.name, state.profile.weightUnit, notify]);

  const resetToEmptyData = useCallback(() => {
    const keepName = state.profile.name || 'Pengguna';
    const keepUnit = state.profile.weightUnit;
    const base = createEmptyData(keepName);
    const empty: AppState = {
      ...base,
      profile: {
        ...base.profile,
        name: keepName,
        weightUnit: keepUnit,
        onboardingCompleted: true,
      },
    };
    setState(empty);
    saveAppState(empty);
    setUnlockedPin(null);
    notify('Semua data telah dikosongkan. Siap dimulai dari awal.', 'calm');
  }, [state.profile.name, state.profile.weightUnit, notify]);

  /* ==================== Study & Course Alarms ==================== */
  const stopAlarmChimes = useCallback(() => {
    if (alarmChimeTimerRef.current) {
      window.clearInterval(alarmChimeTimerRef.current);
      alarmChimeTimerRef.current = null;
    }
  }, []);

  const dismissActiveAlarm = useCallback(() => {
    stopAlarmChimes();
    setActiveAlarm(null);
  }, [stopAlarmChimes]);

  const fireCourseAlarm = useCallback(
    (course: Course) => {
      const mode = getEffectiveAlarmMode(course);
      if (mode === 'off') return;
      const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      const lead = formatReminderLead(course.reminderMinutes);

      showBrowserCourseNotification(course, mode);

      if (mode === 'silent') {
        notify(`Pengingat tanpa suara: ${course.name} (${course.startTime}, ${lead})`, 'calm');
        return;
      }

      // Sound alarm mode
      stopAlarmChimes();
      setActiveAlarm({ course, firedAt: nowTime });
      playGentleAlarmChime();
      let repeats = 0;
      alarmChimeTimerRef.current = window.setInterval(() => {
        repeats += 1;
        if (repeats >= 4) {
          stopAlarmChimes();
          return;
        }
        playGentleAlarmChime();
      }, 4200);
    },
    [notify, stopAlarmChimes]
  );

  const triggerTestAlarm = useCallback(
    (course: Course) => {
      const mode = getEffectiveAlarmMode(course);
      if (mode === 'off') {
        notify(`Alarm untuk ${course.name} sedang dimatikan.`, 'calm');
        return;
      }
      fireCourseAlarm(course);
    },
    [fireCourseAlarm, notify]
  );

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      initNativeNotificationChannels();
    }
  }, []);

  useEffect(() => {
    if (!loaded || !Capacitor.isNativePlatform()) return;
    syncNativeCourseAlarms(state.courses);
  }, [loaded, state.courses]);

  useEffect(() => {
    if (!loaded) return;
    const checkAlarms = () => {
      const hit = getUpcomingAlarmTrigger(state.courses, new Date(), firedAlarmKeysRef.current);
      if (hit) {
        firedAlarmKeysRef.current.add(hit.fireKey);
        fireCourseAlarm(hit.course);
      }
    };
    checkAlarms();
    const id = window.setInterval(checkAlarms, 15000);
    return () => window.clearInterval(id);
  }, [loaded, state.courses, fireCourseAlarm]);

  useEffect(() => () => stopAlarmChimes(), [stopAlarmChimes]);

  const addCourse = useCallback((course: Omit<Course, 'id'>) => {
    setState((prev) => ({
      ...prev,
      courses: [...prev.courses, { alarmMode: 'silent', ...course, id: createId('crs') }],
    }));
    notify('Jadwal kuliah ditambahkan', 'success');
  }, [notify]);

  const addCoursesBatch = useCallback((courses: Omit<Course, 'id'>[]) => {
    if (courses.length === 0) return;
    const created = courses.map((c) => ({ alarmMode: 'silent' as const, ...c, id: createId('crs') }));
    setState((prev) => ({ ...prev, courses: [...prev.courses, ...created] }));
    notify(`${created.length} jadwal kuliah berhasil ditambahkan`, 'success');
  }, [notify]);

  const updateCourse = useCallback((course: Course) => {
    setState((prev) => ({ ...prev, courses: prev.courses.map((c) => (c.id === course.id ? course : c)) }));
    notify('Jadwal kuliah diperbarui', 'success');
  }, [notify]);

  const deleteCourse = useCallback((id: string) => {
    setState((prev) => ({ ...prev, courses: prev.courses.filter((c) => c.id !== id) }));
    notify('Jadwal kuliah dihapus');
  }, [notify]);

  const addStudyTask = useCallback((task: Omit<StudyTask, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      studyTasks: [{ ...task, id: createId('st'), createdAt: toLocalDateISO() }, ...prev.studyTasks],
    }));
    notify('Tugas kuliah berhasil disimpan', 'success');
  }, [notify]);

  const updateStudyTask = useCallback((task: StudyTask) => {
    setState((prev) => ({ ...prev, studyTasks: prev.studyTasks.map((t) => (t.id === task.id ? task : t)) }));
  }, []);

  const deleteStudyTask = useCallback((id: string) => {
    setState((prev) => ({ ...prev, studyTasks: prev.studyTasks.filter((t) => t.id !== id) }));
    notify('Tugas dihapus');
  }, [notify]);

  const addStudyMaterial = useCallback((mat: Omit<StudyMaterial, 'id' | 'updatedAt' | 'linkedFileId'>) => {
    const today = toLocalDateISO();
    const linkedFileId = createId('file');
    const newFile: StoredFile = {
      id: linkedFileId,
      name: `${mat.title}${mat.type === 'catatan' ? '.txt' : mat.type === 'pdf' ? '.pdf' : '.url'}`,
      folder: 'kuliah',
      kind: mat.type === 'pdf' ? 'pdf' : 'text',
      mimeType: mat.type === 'pdf' ? 'application/pdf' : 'text/plain',
      sizeBytes: Math.max(120, new Blob([mat.content]).size),
      isFavorite: false,
      isProtected: false,
      previewNote: mat.content,
      createdAt: today,
      lastOpenedAt: today,
    };
    setState((prev) => ({
      ...prev,
      studyMaterials: [{ ...mat, id: createId('mat'), linkedFileId, updatedAt: today }, ...prev.studyMaterials],
      files: [newFile, ...prev.files],
    }));
    notify('Materi disimpan & ditautkan ke Dokumen Kuliah', 'success');
  }, [notify]);

  const deleteStudyMaterial = useCallback((id: string) => {
    setState((prev) => ({ ...prev, studyMaterials: prev.studyMaterials.filter((m) => m.id !== id) }));
    notify('Materi dihapus');
  }, [notify]);

  /* ==================== Finance ==================== */
  const addTransaction = useCallback((tx: Omit<Transaction, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      transactions: [{ ...tx, id: createId('tx'), createdAt: toLocalDateISO() }, ...prev.transactions],
    }));
    notify('Transaksi berhasil dicatat', 'success');
  }, [notify]);

  const updateTransaction = useCallback((tx: Transaction) => {
    setState((prev) => ({ ...prev, transactions: prev.transactions.map((t) => (t.id === tx.id ? tx : t)) }));
    notify('Transaksi diperbarui', 'success');
  }, [notify]);

  const deleteTransaction = useCallback((id: string) => {
    setState((prev) => ({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) }));
    notify('Transaksi dihapus');
  }, [notify]);

  const upsertBudget = useCallback((budget: Budget) => {
    setState((prev) => {
      const exists = prev.budgets.some((b) => b.category === budget.category);
      const next = exists
        ? prev.budgets.map((b) => (b.category === budget.category ? budget : b))
        : [...prev.budgets, budget];
      return { ...prev, budgets: next };
    });
    notify(`Anggaran ${budget.category} disimpan`, 'success');
  }, [notify]);

  /* ==================== Health ==================== */
  const addWaterLog = useCallback((amountMl: number, noteTime?: string) => {
    const now = new Date();
    const time = noteTime ?? `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const log: WaterLog = { id: createId('w'), date: toLocalDateISO(), amountMl, time };
    setState((prev) => ({ ...prev, waterLogs: [...prev.waterLogs, log] }));
    notify(`+${amountMl} ml air tercatat`, 'success');
  }, [notify]);

  const deleteWaterLog = useCallback((id: string) => {
    setState((prev) => ({ ...prev, waterLogs: prev.waterLogs.filter((w) => w.id !== id) }));
  }, []);

  const addSleepLog = useCallback((log: Omit<SleepLog, 'id'>) => {
    setState((prev) => ({
      ...prev,
      sleepLogs: [...prev.sleepLogs.filter((x) => x.date !== log.date), { ...log, id: createId('sl') }].sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    }));
    notify('Catatan tidur disimpan', 'success');
  }, [notify]);

  const deleteSleepLog = useCallback((id: string) => {
    setState((prev) => ({ ...prev, sleepLogs: prev.sleepLogs.filter((x) => x.id !== id) }));
  }, []);

  const addBodyMetric = useCallback((metric: Omit<BodyMetric, 'id'>) => {
    setState((prev) => ({
      ...prev,
      bodyMetrics: [...prev.bodyMetrics.filter((x) => x.date !== metric.date), { ...metric, id: createId('bm') }].sort(
        (a, b) => a.date.localeCompare(b.date)
      ),
    }));
    notify('Pengukuran tubuh disimpan', 'success');
  }, [notify]);

  const deleteBodyMetric = useCallback((id: string) => {
    setState((prev) => ({ ...prev, bodyMetrics: prev.bodyMetrics.filter((x) => x.id !== id) }));
  }, []);

  const upsertManualActivity = useCallback((date: string, steps: number, minutes: number, note = '') => {
    setState((prev) => {
      const existing = prev.activityLogs.find((a) => a.date === date && a.source === 'manual');
      if (existing) {
        return {
          ...prev,
          activityLogs: prev.activityLogs.map((a) =>
            a.id === existing.id ? { ...a, steps, minutes, note } : a
          ),
        };
      }
      const log: ActivityLog = { id: createId('act'), date, steps, minutes, source: 'manual', note };
      return { ...prev, activityLogs: [...prev.activityLogs, log] };
    });
    notify('Aktivitas harian diperbarui', 'success');
  }, [notify]);

  /* ==================== Gym ==================== */
  const addExercise = useCallback((ex: Omit<Exercise, 'id'>): Exercise => {
    const created: Exercise = { ...ex, id: createId('ex') };
    setState((prev) => ({ ...prev, exercises: [...prev.exercises, created] }));
    notify(`Alat "${ex.name}" ditambahkan ke katalog`, 'success');
    return created;
  }, [notify]);

  const saveGymWorkout = useCallback(
    (payload: {
      sessionId?: string;
      date: string;
      time: string;
      durationMinutes: number;
      note: string;
      sets: { exerciseId: string; setNumber: number; weightKg: number; reps: number; completed: boolean }[];
    }) => {
      const sessionId = payload.sessionId ?? createId('gs');
      setState((prev) => {
        const exists = prev.gymSessions.some((s) => s.id === sessionId);
        const sessionObj: GymSession = {
          id: sessionId,
          date: payload.date,
          time: payload.time,
          durationMinutes: payload.durationMinutes,
          note: payload.note,
          createdAt: exists
            ? prev.gymSessions.find((s) => s.id === sessionId)!.createdAt
            : new Date().toISOString(),
        };

        const nextSessions = exists
          ? prev.gymSessions.map((s) => (s.id === sessionId ? sessionObj : s))
          : [sessionObj, ...prev.gymSessions];

        const nextSets: GymSet[] = [
          ...prev.gymSets.filter((s) => s.sessionId !== sessionId),
          ...payload.sets.map((s, idx) => ({
            id: createId(`gset${idx}`),
            sessionId,
            exerciseId: s.exerciseId,
            setNumber: s.setNumber,
            weightKg: s.weightKg,
            reps: s.reps,
            completed: s.completed,
          })),
        ];

        // Integrate gym session into Health Activity Log without duplicating
        const existingGymAct = prev.activityLogs.find((a) => a.gymSessionId === sessionId);
        const nextActivityLogs = existingGymAct
          ? prev.activityLogs.map((a) =>
              a.id === existingGymAct.id
                ? { ...a, date: payload.date, minutes: payload.durationMinutes, note: payload.note || 'Sesi gym tersimpan' }
                : a
            )
          : [
              ...prev.activityLogs,
              {
                id: createId('act'),
                date: payload.date,
                steps: 0,
                minutes: payload.durationMinutes,
                source: 'gym' as const,
                gymSessionId: sessionId,
                note: payload.note || 'Sesi gym tersimpan',
              },
            ];

        return {
          ...prev,
          gymSessions: nextSessions,
          gymSets: nextSets,
          activityLogs: nextActivityLogs,
        };
      });
      notify(payload.sessionId ? 'Sesi gym diperbarui' : 'Latihan berhasil disimpan', 'success');
    },
    [notify]
  );

  const deleteGymSession = useCallback((sessionId: string) => {
    setState((prev) => ({
      ...prev,
      gymSessions: prev.gymSessions.filter((s) => s.id !== sessionId),
      gymSets: prev.gymSets.filter((s) => s.sessionId !== sessionId),
      activityLogs: prev.activityLogs.filter((a) => a.gymSessionId !== sessionId),
    }));
    notify('Sesi latihan dihapus');
  }, [notify]);

  const addGymGoal = useCallback((goal: Omit<GymGoal, 'id'>) => {
    setState((prev) => ({ ...prev, gymGoals: [...prev.gymGoals, { ...goal, id: createId('goal') }] }));
    notify('Target bulanan ditambahkan', 'success');
  }, [notify]);

  const deleteGymGoal = useCallback((id: string) => {
    setState((prev) => ({ ...prev, gymGoals: prev.gymGoals.filter((g) => g.id !== id) }));
    notify('Target dihapus');
  }, [notify]);

  const addGymSchedule = useCallback((sch: Omit<GymSchedule, 'id' | 'completed'>) => {
    setState((prev) => ({
      ...prev,
      gymSchedules: [...prev.gymSchedules, { ...sch, id: createId('gsch'), completed: false }],
    }));
    notify('Jadwal gym ditambahkan & muncul di Agenda', 'success');
  }, [notify]);

  const toggleGymScheduleDone = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      gymSchedules: prev.gymSchedules.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g)),
    }));
  }, []);

  const deleteGymSchedule = useCallback((id: string) => {
    setState((prev) => ({ ...prev, gymSchedules: prev.gymSchedules.filter((g) => g.id !== id) }));
    notify('Jadwal gym dihapus');
  }, [notify]);

  /* ==================== Files ==================== */
  const addStoredFile = useCallback(
    async (meta: Omit<StoredFile, 'id' | 'createdAt' | 'lastOpenedAt'>, payload?: string): Promise<StoredFile> => {
      const today = toLocalDateISO();
      const created: StoredFile = {
        ...meta,
        id: createId('file'),
        createdAt: today,
        lastOpenedAt: today,
      };
      if (payload) {
        await saveFilePayload(created.id, payload);
      }
      setState((prev) => ({ ...prev, files: [created, ...prev.files] }));
      notify('Dokumen berhasil disimpan', 'success');
      return created;
    },
    [notify]
  );

  const updateStoredFile = useCallback((file: StoredFile) => {
    setState((prev) => ({ ...prev, files: prev.files.map((f) => (f.id === file.id ? file : f)) }));
  }, []);

  const markFileOpened = useCallback((id: string) => {
    const today = toLocalDateISO();
    setState((prev) => ({
      ...prev,
      files: prev.files.map((f) => (f.id === id ? { ...f, lastOpenedAt: today } : f)),
    }));
  }, []);

  const deleteStoredFile = useCallback(
    async (id: string) => {
      await deleteFilePayload(id);
      setState((prev) => ({ ...prev, files: prev.files.filter((f) => f.id !== id) }));
      notify('Dokumen dihapus');
    },
    [notify]
  );

  /* ==================== Productivity ==================== */
  const addDailyTask = useCallback((task: Omit<DailyTask, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      dailyTasks: [{ ...task, id: createId('dt'), createdAt: toLocalDateISO() }, ...prev.dailyTasks],
    }));
    notify('Aktivitas harian ditambahkan', 'success');
  }, [notify]);

  const updateDailyTask = useCallback((task: DailyTask) => {
    setState((prev) => ({ ...prev, dailyTasks: prev.dailyTasks.map((t) => (t.id === task.id ? task : t)) }));
  }, []);

  const deleteDailyTask = useCallback((id: string) => {
    setState((prev) => ({ ...prev, dailyTasks: prev.dailyTasks.filter((t) => t.id !== id) }));
    notify('Aktivitas dihapus');
  }, [notify]);

  const addHabit = useCallback((habit: Omit<Habit, 'id' | 'completedDates'>) => {
    setState((prev) => ({ ...prev, habits: [...prev.habits, { ...habit, id: createId('hb'), completedDates: [] }] }));
    notify('Kebiasaan baru ditambahkan', 'success');
  }, [notify]);

  const toggleHabitDate = useCallback((habitId: string, dateISO: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const has = h.completedDates.includes(dateISO);
        const completedDates = has
          ? h.completedDates.filter((d) => d !== dateISO)
          : [...h.completedDates, dateISO];
        const skippedDates = (h.skippedDates ?? []).filter((d) => d !== dateISO);
        return { ...h, completedDates, skippedDates };
      }),
    }));
  }, []);

  const skipHabitDate = useCallback((habitId: string, dateISO: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const completedDates = h.completedDates.filter((d) => d !== dateISO);
        const skippedDates = Array.from(new Set([...(h.skippedDates ?? []), dateISO]));
        return { ...h, completedDates, skippedDates };
      }),
    }));
    notify('Tidak apa-apa, dilewati untuk hari ini.', 'calm');
  }, [notify]);

  const deleteHabit = useCallback((id: string) => {
    setState((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }));
    notify('Kebiasaan dihapus');
  }, [notify]);

  const addFocusSession = useCallback((session: Omit<FocusSession, 'id' | 'completedAt'>) => {
    setState((prev) => ({
      ...prev,
      focusSessions: [
        { ...session, id: createId('fs'), completedAt: new Date().toISOString() },
        ...prev.focusSessions,
      ],
    }));
    notify('Sesi fokus tersimpan ke riwayat', 'success');
  }, [notify]);

  /* ==================== Tools ==================== */
  const addShoppingItem = useCallback((item: Omit<ShoppingItem, 'id' | 'createdAt' | 'checked'>) => {
    setState((prev) => ({
      ...prev,
      shoppingItems: [{ ...item, id: createId('sh'), checked: false, createdAt: toLocalDateISO() }, ...prev.shoppingItems],
    }));
    notify('Barang ditambahkan ke daftar', 'success');
  }, [notify]);

  const updateShoppingItem = useCallback((item: ShoppingItem) => {
    setState((prev) => ({ ...prev, shoppingItems: prev.shoppingItems.map((x) => (x.id === item.id ? item : x)) }));
  }, []);

  const deleteShoppingItem = useCallback((id: string) => {
    setState((prev) => ({ ...prev, shoppingItems: prev.shoppingItems.filter((x) => x.id !== id) }));
  }, []);

  const addMathScore = useCallback((score: Omit<MathScore, 'id'>) => {
    setState((prev) => ({ ...prev, mathScores: [{ ...score, id: createId('ms') }, ...prev.mathScores].slice(0, 20) }));
  }, []);

  const addPlaylistTrack = useCallback((track: PlaylistTrack) => {
    setState((prev) => ({ ...prev, playlist: [...prev.playlist, track] }));
    notify('Trek ditambahkan ke playlist', 'success');
  }, [notify]);

  const deletePlaylistTrack = useCallback((id: string) => {
    setState((prev) => ({ ...prev, playlist: prev.playlist.filter((t) => t.id !== id) }));
  }, []);

  const trackRecentTool = useCallback((toolId: ToolId) => {
    setState((prev) => ({
      ...prev,
      recentTools: [toolId, ...prev.recentTools.filter((id) => id !== toolId)].slice(0, 6),
    }));
  }, []);

  const value: AppContextValue = {
    state,
    loaded,
    view,
    setView,
    selectedGymExerciseId,
    setSelectedGymExerciseId,
    toasts,
    notify,
    dismissToast,
    unlockedPin,
    setUnlockedPin,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    completeOnboarding,
    updateProfile,
    updateHomeWidgets,
    replaceAllState,
    resetToSeedData,
    resetToEmptyData,
    addCourse,
    addCoursesBatch,
    updateCourse,
    deleteCourse,
    activeAlarm,
    dismissActiveAlarm,
    triggerTestAlarm,
    addStudyTask,
    updateStudyTask,
    deleteStudyTask,
    addStudyMaterial,
    deleteStudyMaterial,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    upsertBudget,
    addWaterLog,
    deleteWaterLog,
    addSleepLog,
    deleteSleepLog,
    addBodyMetric,
    deleteBodyMetric,
    upsertManualActivity,
    addExercise,
    saveGymWorkout,
    deleteGymSession,
    addGymGoal,
    deleteGymGoal,
    addGymSchedule,
    toggleGymScheduleDone,
    deleteGymSchedule,
    addStoredFile,
    updateStoredFile,
    markFileOpened,
    deleteStoredFile,
    addDailyTask,
    updateDailyTask,
    deleteDailyTask,
    addHabit,
    toggleHabitDate,
    skipHabitDate,
    deleteHabit,
    addFocusSession,
    addShoppingItem,
    updateShoppingItem,
    deleteShoppingItem,
    addMathScore,
    addPlaylistTrack,
    deletePlaylistTrack,
    trackRecentTool,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp harus digunakan di dalam AppProvider');
  return ctx;
}

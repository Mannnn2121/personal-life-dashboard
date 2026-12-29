import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Course, CourseAlarmMode } from '../types';
import { toLocalDateISO } from './format';

const SILENT_CHANNEL_ID = 'course_alarm_silent';
const SOUND_CHANNEL_ID = 'course_alarm_sound';
const COURSE_NOTIF_BASE_ID = 10000;
const COURSE_NOTIF_MAX_ID = 19999;

export function formatReminderLead(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m === 0) return 'saat kuliah dimulai';
  if (m < 60) return `${m} menit sebelumnya`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem === 0 ? `${h} jam sebelumnya` : `${h} jam ${rem} menit sebelumnya`;
}

export function getEffectiveAlarmMode(course: Course): CourseAlarmMode {
  return course.alarmMode ?? 'silent';
}

export function getAlarmModeLabel(course: Course): string {
  const mode = getEffectiveAlarmMode(course);
  if (mode === 'sound') return 'Alarm suara';
  if (mode === 'silent') return 'Notifikasi tanpa suara';
  return 'Alarm mati';
}

export async function initNativeNotificationChannels(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: SILENT_CHANNEL_ID,
      name: 'Pengingat Kuliah (Tanpa Suara)',
      description: 'Notifikasi jadwal kuliah yang tenang tanpa suara.',
      importance: 3,
      visibility: 1,
      vibration: false,
      lights: true,
      lightColor: '#285B59',
    });

    await LocalNotifications.createChannel({
      id: SOUND_CHANNEL_ID,
      name: 'Alarm Kuliah (Dengan Suara)',
      description: 'Pengingat jadwal kuliah disertai suara dan getaran.',
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#285B59',
    });
  } catch {
    // Ignore safely if channel creation fails
  }
}

export async function syncNativeCourseAlarms(courses: Course[]): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;

    // Cancel previously scheduled course notifications (10000..19999)
    const pending = await LocalNotifications.getPending();
    const toCancel = pending.notifications
      .filter((n) => n.id >= COURSE_NOTIF_BASE_ID && n.id <= COURSE_NOTIF_MAX_ID)
      .map((n) => ({ id: n.id }));
    if (toCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: toCancel });
    }

    const notificationsToSchedule = courses
      .map((course, idx) => {
        const mode = getEffectiveAlarmMode(course);
        if (mode === 'off') return null;
        const [sh, sm] = course.startTime.split(':').map(Number);
        if (Number.isNaN(sh) || Number.isNaN(sm)) return null;

        const lead = Math.max(0, Math.round(course.reminderMinutes || 0));
        let totalMins = sh * 60 + sm - lead;
        let dayOfWeek = course.dayOfWeek; // JS: 0=Sunday..6=Saturday
        while (totalMins < 0) {
          totalMins += 24 * 60;
          dayOfWeek = (dayOfWeek + 6) % 7;
        }
        const hour = Math.floor(totalMins / 60) % 24;
        const minute = totalMins % 60;
        // Capacitor weekday: 1=Sunday, 2=Monday, ..., 7=Saturday
        const weekday = dayOfWeek + 1;

        return {
          id: Math.min(COURSE_NOTIF_MAX_ID, COURSE_NOTIF_BASE_ID + idx + 1),
          title:
            mode === 'sound'
              ? `Alarm Kuliah: ${course.name}`
              : `Pengingat Kuliah: ${course.name}`,
          body: `${course.startTime}–${course.endTime} • ${course.lecturer} • ${course.location}`,
          channelId: mode === 'sound' ? SOUND_CHANNEL_ID : SILENT_CHANNEL_ID,
          smallIcon: 'ic_stat_notify',
          iconColor: '#285B59',
          schedule: {
            on: { weekday, hour, minute },
            repeats: true,
            allowWhileIdle: true,
          },
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (notificationsToSchedule.length > 0) {
      await LocalNotifications.schedule({ notifications: notificationsToSchedule });
    }
  } catch {
    // Keep app running smoothly even if native scheduling fails
  }
}

export async function requestNotificationPermissionIfNeeded(): Promise<NotificationPermission | 'unsupported'> {
  if (Capacitor.isNativePlatform()) {
    try {
      const current = await LocalNotifications.checkPermissions();
      if (current.display === 'granted') return 'granted';
      const req = await LocalNotifications.requestPermissions();
      return req.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'default') {
    try {
      return await Notification.requestPermission();
    } catch {
      return Notification.permission;
    }
  }
  return Notification.permission;
}

export function showBrowserCourseNotification(course: Course, mode: CourseAlarmMode) {
  const lead = formatReminderLead(course.reminderMinutes);

  if (Capacitor.isNativePlatform()) {
    LocalNotifications.checkPermissions()
      .then((perm) => {
        if (perm.display !== 'granted') return;
        return LocalNotifications.schedule({
          notifications: [
            {
              id: 20000 + Math.floor(Math.random() * 9000),
              title:
                mode === 'sound'
                  ? `Alarm Kuliah: ${course.name}`
                  : `Pengingat Kuliah: ${course.name}`,
              body: `${course.startTime}–${course.endTime} • ${course.lecturer} • ${course.location} (${lead})`,
              channelId: mode === 'sound' ? SOUND_CHANNEL_ID : SILENT_CHANNEL_ID,
              smallIcon: 'ic_stat_notify',
              iconColor: '#285B59',
              schedule: { at: new Date(Date.now() + 400) },
            },
          ],
        });
      })
      .catch(() => {});
    return;
  }

  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(`Kuliah segera dimulai: ${course.name}`, {
      body: `${course.startTime}–${course.endTime} • ${course.lecturer} • ${course.location} (${lead})`,
      silent: mode === 'silent',
      tag: `course_${course.id}_${toLocalDateISO()}`,
    });
  } catch {
    // Ignore notification display failures in restricted browser environments
  }
}

export function playGentleAlarmChime() {
  if (typeof window === 'undefined') return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = [523.25, 659.25, 783.99]; // Calm C5 - E5 - G5 triad
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.22);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.22 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.22 + 0.9);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.22);
      osc.stop(now + idx * 0.22 + 0.95);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 2000);
  } catch {
    // Ignore audio context autoplay restrictions quietly
  }
}

export function getUpcomingAlarmTrigger(
  courses: Course[],
  now: Date,
  firedKeys: Set<string>
): { course: Course; fireKey: string } | null {
  const todayDow = now.getDay();
  const todayISO = toLocalDateISO(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  for (const course of courses) {
    if (course.dayOfWeek !== todayDow) continue;
    const mode = getEffectiveAlarmMode(course);
    if (mode === 'off') continue;

    const [sh, sm] = course.startTime.split(':').map(Number);
    if (Number.isNaN(sh) || Number.isNaN(sm)) continue;
    const startTotal = sh * 60 + sm;
    const triggerTotal = startTotal - Math.max(0, course.reminderMinutes || 0);

    const fireKey = `${todayISO}_${course.id}_${course.startTime}_${course.reminderMinutes}_${mode}`;
    if (firedKeys.has(fireKey)) continue;

    if (nowMinutes >= triggerTotal && nowMinutes <= startTotal) {
      return { course, fireKey };
    }
  }
  return null;
}

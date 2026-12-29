import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Dumbbell,
  Plus,
  SkipForward,
  ArrowRight,
  CalendarPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateLong, formatRelativeDay, offsetDateISO, toLocalDateISO } from '../utils/format';
import { Badge } from '../components/ui/Badge';
import { QuickActionModal } from '../components/QuickActionModal';

export function AgendaPage() {
  const {
    state,
    setView,
    updateDailyTask,
    toggleGymScheduleDone,
    toggleHabitDate,
    skipHabitDate,
    notify,
  } = useApp();

  const [quickAdd, setQuickAdd] = useState(false);

  const today = toLocalDateISO();
  const tomorrow = offsetDateISO(1);
  const todayDow = new Date().getDay();

  const todayCourses = useMemo(
    () =>
      state.courses
        .filter((c) => c.dayOfWeek === todayDow)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [state.courses, todayDow]
  );

  const upcomingGym = useMemo(
    () =>
      state.gymSchedules
        .filter((g) => g.date >= today && g.date <= offsetDateISO(6))
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [state.gymSchedules, today]
  );

  const todayTasks = useMemo(
    () => state.dailyTasks.filter((t) => t.date === today),
    [state.dailyTasks, today]
  );

  const dueStudyTasks = useMemo(
    () =>
      state.studyTasks
        .filter((t) => t.status !== 'selesai')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [state.studyTasks]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#24343A]">Agenda</h1>
          <p className="text-sm text-[#55666C] mt-0.5">{formatDateLong(today)}</p>
        </div>
        <button type="button" onClick={() => setQuickAdd(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          Tambah aktivitas
        </button>
      </div>

      {/* Unified timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 columns: today's flow */}
        <div className="lg:col-span-2 space-y-5">
          {/* Today's classes & gym */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#24343A] flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-[#285B59]" />
                Jadwal kuliah & gym
              </h2>
              <button
                type="button"
                onClick={() => setView('study')}
                className="text-xs font-semibold text-[#285B59] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Kelola kuliah <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {todayCourses.length === 0 && upcomingGym.length === 0 && (
                <div className="card-calm p-5 text-sm text-[#55666C]">
                  Belum ada jadwal kuliah atau gym terdekat. Hari yang lapang!
                </div>
              )}

              {todayCourses.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-2xl bg-[#E8EFF4]/75 border border-[#CDDCE6] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white text-[#294A60] flex items-center justify-center shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#24343A] truncate">{c.name}</div>
                      <div className="text-xs text-[#55666C] mt-0.5 flex items-center gap-2 flex-wrap">
                        <span>{c.startTime}–{c.endTime}</span>
                        <span>• {c.location}</span>
                      </div>
                    </div>
                  </div>
                  <Badge tone="blue">Kuliah</Badge>
                </div>
              ))}

              {upcomingGym.map((g) => (
                <div
                  key={g.id}
                  className="p-4 rounded-2xl bg-[#EAF2EE]/80 border border-[#CBE0D5] flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleGymScheduleDone(g.id)}
                    className="flex items-center gap-3.5 min-w-0 text-left flex-1 cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white text-[#285B59] flex items-center justify-center shrink-0">
                      {g.completed ? <CheckCircle2 className="w-5 h-5" /> : <Dumbbell className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className={`text-sm font-bold truncate ${g.completed ? 'line-through text-[#55666C]' : 'text-[#24343A]'}`}>
                        {g.title}
                      </div>
                      <div className="text-xs text-[#55666C] mt-0.5">
                        {formatRelativeDay(g.date)} • {g.time} • {g.muscleFocus}
                      </div>
                    </div>
                  </button>
                  <Badge tone="sage">{g.completed ? 'Selesai' : 'Gym'}</Badge>
                </div>
              ))}
            </div>
          </section>

          {/* Daily tasks */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#24343A]">Aktivitas harian</h2>
              <button
                type="button"
                onClick={() => setView('productivity')}
                className="text-xs font-semibold text-[#285B59] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Buka Produktivitas & Fokus <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {todayTasks.length === 0 ? (
                <div className="card-calm p-5 text-sm text-[#55666C]">
                  Belum ada aktivitas harian untuk hari ini. Tambahkan yang ringan saja.
                </div>
              ) : (
                todayTasks.map((t) => {
                  const isDone = t.status === 'selesai';
                  const isSkipped = t.status === 'dilewati';
                  return (
                    <div key={t.id} className="card-calm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateDailyTask({ ...t, status: isDone ? 'belum_dimulai' : 'selesai' })
                        }
                        className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-[#285B59] mt-0.5 shrink-0" />
                        ) : (
                          <Circle className="w-5 h-5 text-[#8A989E] mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-semibold ${
                              isDone
                                ? 'line-through text-[#55666C]'
                                : isSkipped
                                  ? 'text-[#55666C] italic'
                                  : 'text-[#24343A]'
                            }`}
                          >
                            {t.title}
                          </div>
                          <div className="text-xs text-[#55666C] mt-0.5 flex items-center gap-2 flex-wrap">
                            {t.durationMinutes && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {t.durationMinutes} menit
                              </span>
                            )}
                            <span>
                              {isDone
                                ? 'Selesai'
                                : isSkipped
                                  ? 'Dilewati hari ini'
                                  : t.status === 'berjalan'
                                    ? 'Berjalan'
                                    : 'Belum dimulai'}
                            </span>
                          </div>
                        </div>
                      </button>

                      {!isDone && (
                        <div className="flex items-center gap-1.5 pl-8 sm:pl-0 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              updateDailyTask({ ...t, date: tomorrow, status: 'belum_dimulai' });
                              notify('Dijadwalkan ulang untuk besok. Tidak apa-apa.', 'calm');
                            }}
                            className="min-h-[36px] px-2.5 rounded-xl bg-[#F2F0E8] hover:bg-[#E7E4D9] text-xs font-semibold text-[#24343A] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            Besok
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateDailyTask({ ...t, status: 'dilewati' });
                              notify('Aktivitas dilewati hari ini.', 'calm');
                            }}
                            className="min-h-[36px] px-2.5 rounded-xl bg-[#F8EEDC] hover:bg-[#F1E2C6] text-xs font-semibold text-[#7A5416] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <SkipForward className="w-3.5 h-3.5" />
                            Lewati
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Right column: Habits & Study deadlines */}
        <div className="space-y-5">
          <section className="card-calm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#24343A]">Kebiasaan hari ini</h2>
              <span className="text-xs font-semibold text-[#285B59]">
                {state.habits.filter((h) => h.completedDates.includes(today)).length}/{state.habits.length}
              </span>
            </div>
            <div className="space-y-2">
              {state.habits.map((h) => {
                const done = h.completedDates.includes(today);
                const skipped = (h.skippedDates ?? []).includes(today);
                return (
                  <div
                    key={h.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                      done
                        ? 'bg-[#EAF2EE] border-[#C9DBD1]'
                        : skipped
                          ? 'bg-[#F8EEDC]/60 border-[#EAD6B3]'
                          : 'bg-[#FAF9F5] border-[#E4E1D6]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleHabitDate(h.id, today)}
                      className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-[#285B59] shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#8A989E] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#24343A] leading-snug">{h.name}</div>
                        <div className="text-[11px] text-[#55666C]">
                          {skipped ? 'Dilewati hari ini' : h.targetLabel}
                        </div>
                      </div>
                    </button>
                    {!done && !skipped && (
                      <button
                        type="button"
                        onClick={() => skipHabitDate(h.id, today)}
                        className="text-[11px] font-semibold text-[#7A5416] hover:underline px-1.5 py-1 cursor-pointer shrink-0"
                      >
                        Lewati
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card-calm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#24343A]">Tenggat tugas kuliah</h2>
              <button
                type="button"
                onClick={() => setView('study')}
                className="text-xs font-semibold text-[#285B59] hover:underline cursor-pointer"
              >
                Lihat
              </button>
            </div>
            {dueStudyTasks.length === 0 ? (
              <p className="text-sm text-[#55666C]">Semua tugas kuliah sudah selesai.</p>
            ) : (
              <div className="space-y-2">
                {dueStudyTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setView('study')}
                    className="w-full text-left p-3 rounded-2xl bg-[#FAF9F5] border border-[#E4E1D6] hover:bg-[#F2F0E8] cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-[#24343A] truncate">{t.title}</div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-xs text-[#55666C] truncate">{t.courseName}</span>
                      <Badge tone={t.priority === 'tinggi' ? 'amber' : t.priority === 'sedang' ? 'blue' : 'neutral'}>
                        {formatRelativeDay(t.dueDate)}
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <QuickActionModal kind={quickAdd ? 'task' : null} onClose={() => setQuickAdd(false)} />
    </div>
  );
}

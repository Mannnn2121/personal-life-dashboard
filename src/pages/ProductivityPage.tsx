import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Dumbbell,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Timer,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRelativeDay, offsetDateISO, toLocalDateISO } from '../utils/format';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export function ProductivityPage() {
  const {
    state,
    setView,
    addDailyTask,
    updateDailyTask,
    deleteDailyTask,
    addHabit,
    toggleHabitDate,
    skipHabitDate,
    deleteHabit,
    addFocusSession,
    notify,
  } = useApp();

  const today = toLocalDateISO();
  const tomorrow = offsetDateISO(1);

  // Focus Timer (Pomodoro)
  const [focusTitle, setFocusTitle] = useState('Belajar tenang');
  const [durationMins, setDurationMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<number | null>(null);

  // Add modals
  const [taskModal, setTaskModal] = useState(false);
  const [tTitle, setTTitle] = useState('');
  const [tMins, setTMins] = useState('30');

  const [habitModal, setHabitModal] = useState(false);
  const [hName, setHName] = useState('');
  const [hTarget, setHTarget] = useState('Setiap hari');

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          addFocusSession({
            title: focusTitle.trim() || 'Sesi fokus',
            durationMinutes: durationMins,
            date: today,
          });
          return durationMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running, focusTitle, durationMins, today, addFocusSession]);

  const selectPreset = (mins: number) => {
    setRunning(false);
    setDurationMins(mins);
    setSecondsLeft(mins * 60);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const last7Days = useMemo(() => {
    const arr: string[] = [];
    for (let i = 6; i >= 0; i--) arr.push(offsetDateISO(-i));
    return arr;
  }, []);

  const combinedHistory = useMemo(() => {
    const items: { id: string; date: string; title: string; kind: string }[] = [];
    for (const fs of state.focusSessions) {
      items.push({ id: fs.id, date: fs.date, title: `${fs.title} (${fs.durationMinutes} menit)`, kind: 'Fokus' });
    }
    for (const gs of state.gymSessions.slice(0, 5)) {
      items.push({ id: gs.id, date: gs.date, title: `Latihan Gym (${gs.durationMinutes} menit)`, kind: 'Gym' });
    }
    for (const dt of state.dailyTasks.filter((t) => t.status === 'selesai')) {
      items.push({ id: dt.id, date: dt.date, title: dt.title, kind: 'Selesai' });
    }
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  }, [state.focusSessions, state.gymSessions, state.dailyTasks]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) return;
    addDailyTask({
      title: tTitle.trim(),
      date: today,
      durationMinutes: Number(tMins) > 0 ? Number(tMins) : undefined,
      status: 'belum_dimulai',
    });
    setTTitle('');
    setTaskModal(false);
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hName.trim()) return;
    addHabit({ name: hName.trim(), icon: 'sparkles', targetLabel: hTarget.trim() || 'Setiap hari' });
    setHName('');
    setHabitModal(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => setView('beranda')}
          className="btn-ghost !min-h-[36px] !px-0 mb-1 text-xs font-semibold text-[#285B59]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#24343A]">Produktivitas & Fokus</h1>
        <p className="text-sm text-[#55666C]">
          Daftar tugas harian, kebiasaan, dan timer fokus tanpa pesan yang menghakimi.
        </p>
      </div>

      {/* Focus Timer Card */}
      <section className="rounded-3xl bg-[#EAF2EE] border border-[#CFE0D5] p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-5 items-center">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#285B59] uppercase tracking-wide">
              <Timer className="w-4 h-4" /> Focus Timer / Pomodoro
            </div>
            <input
              type="text"
              value={focusTitle}
              onChange={(e) => setFocusTitle(e.target.value)}
              className="input-calm max-w-sm bg-white"
              placeholder="Sedang fokus mengerjakan apa?"
            />
            <div className="flex flex-wrap gap-2">
              {[
                { label: '25 mnt', val: 25 },
                { label: '45 mnt', val: 45 },
                { label: '15 mnt', val: 15 },
                { label: 'Istirahat 5 mnt', val: 5 },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => selectPreset(p.val)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                    durationMins === p.val
                      ? 'bg-[#285B59] text-white border-[#285B59]'
                      : 'bg-white text-[#285B59] border-[#CFE0D5]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 p-4 rounded-2xl bg-white/85 border border-[#CFE0D5] min-w-[210px]">
            <div className="text-4xl font-bold text-[#285B59] tracking-tight tabular-nums">
              {mm}:{ss}
            </div>
            <div className="flex gap-2 w-full">
              <button
                type="button"
                onClick={() => setRunning((v) => !v)}
                className="btn-primary flex-1 !min-h-[42px]"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {running ? 'Jeda' : 'Mulai'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(durationMins * 60);
                }}
                className="btn-secondary !min-h-[42px] !px-3"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                addFocusSession({
                  title: focusTitle.trim() || 'Sesi fokus',
                  durationMinutes: Math.max(1, durationMins),
                  date: today,
                });
                setSecondsLeft(durationMins * 60);
              }}
              className="text-xs font-semibold text-[#285B59] hover:underline cursor-pointer"
            >
              Simpan selesai sekarang
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Daily tasks */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#24343A]">Tugas harian</h2>
            <button type="button" onClick={() => setTaskModal(true)} className="btn-secondary !min-h-[38px] text-xs">
              <Plus className="w-3.5 h-3.5" /> Tambah
            </button>
          </div>

          <div className="space-y-2.5">
            {state.dailyTasks.map((t) => {
              const isDone = t.status === 'selesai';
              const isSkipped = t.status === 'dilewati';
              return (
                <div
                  key={t.id}
                  className={`p-4 rounded-2xl border space-y-2.5 ${
                    isDone
                      ? 'bg-[#EAF2EE]/80 border-[#CBE0D5]'
                      : t.status === 'berjalan'
                        ? 'bg-[#E8EFF4]/75 border-[#CDDCE6]'
                        : isSkipped
                          ? 'bg-[#F8EEDC]/65 border-[#EAD8B7]'
                          : 'bg-white border-[#E4E1D6]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateDailyTask({ ...t, status: isDone ? 'belum_dimulai' : 'selesai' })
                      }
                      className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-[#285B59] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#8A989E] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className={`text-sm font-bold ${isDone ? 'line-through text-[#55666C]' : 'text-[#24343A]'}`}>
                          {t.title}
                        </div>
                        <div className="text-xs text-[#55666C] mt-0.5">
                          {formatRelativeDay(t.date)} •{' '}
                          {isDone ? 'Selesai' : isSkipped ? 'Dilewati' : t.status === 'berjalan' ? 'Berjalan' : 'Belum dimulai'}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDailyTask(t.id)}
                      className="btn-ghost !min-h-[34px] !px-2 text-[#8E3030]"
                      aria-label="Hapus aktivitas"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {!isDone && (
                    <div className="flex flex-wrap gap-1.5 pl-7">
                      {t.status !== 'berjalan' && (
                        <button
                          type="button"
                          onClick={() => updateDailyTask({ ...t, status: 'berjalan' })}
                          className="text-xs font-semibold px-2.5 py-1 rounded-xl bg-white border border-[#D9D5C9] text-[#294A60] cursor-pointer"
                        >
                          Mulai
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          updateDailyTask({ ...t, date: tomorrow, status: 'belum_dimulai' });
                          notify('Dijadwalkan ke besok dengan tenang.', 'calm');
                        }}
                        className="text-xs font-semibold px-2.5 py-1 rounded-xl bg-white border border-[#D9D5C9] text-[#24343A] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CalendarPlus className="w-3 h-3" /> Besok saja
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateDailyTask({ ...t, status: 'dilewati' });
                          notify('Tidak masalah, aktivitas dilewati hari ini.', 'calm');
                        }}
                        className="text-xs font-semibold px-2.5 py-1 rounded-xl bg-white border border-[#EAD8B7] text-[#7A5416] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <SkipForward className="w-3 h-3" /> Lewati
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Habit tracker */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#24343A]">Habit tracker (7 hari)</h2>
            <button type="button" onClick={() => setHabitModal(true)} className="btn-secondary !min-h-[38px] text-xs">
              <Plus className="w-3.5 h-3.5" /> Tambah
            </button>
          </div>

          <div className="space-y-2.5">
            {state.habits.map((h) => {
              const doneToday = h.completedDates.includes(today);
              return (
                <div key={h.id} className="card-calm p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleHabitDate(h.id, today)}
                      className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {doneToday ? (
                        <CheckCircle2 className="w-5 h-5 text-[#285B59] shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#8A989E] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#24343A] truncate">{h.name}</div>
                        <div className="text-xs text-[#55666C]">{h.targetLabel}</div>
                      </div>
                    </button>
                    <div className="flex items-center gap-1">
                      {!doneToday && (
                        <button
                          type="button"
                          onClick={() => skipHabitDate(h.id, today)}
                          className="text-xs font-medium text-[#7A5416] px-2 py-1 rounded-lg hover:bg-[#F8EEDC] cursor-pointer"
                        >
                          Lewati
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteHabit(h.id)}
                        className="btn-ghost !min-h-[34px] !px-2 text-[#8E3030]"
                        aria-label={`Hapus kebiasaan ${h.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 justify-between pt-1 border-t border-[#F0EDE3]">
                    {last7Days.map((d) => {
                      const done = h.completedDates.includes(d);
                      const skipped = (h.skippedDates ?? []).includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleHabitDate(h.id, d)}
                          className={`flex-1 h-7 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors ${
                            done
                              ? 'bg-[#285B59] text-white border-[#285B59]'
                              : skipped
                                ? 'bg-[#F8EEDC] text-[#7A5416] border-[#EAD6B3]'
                                : 'bg-[#FAF9F5] text-[#55666C] border-[#E4E1D6]'
                          }`}
                          title={d}
                        >
                          {d.slice(-2)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Combined activity history */}
      <section className="card-calm p-5 space-y-3">
        <h2 className="text-base font-bold text-[#24343A]">Riwayat aktivitas terbaru</h2>
        <div className="space-y-2">
          {combinedHistory.map((item) => (
            <div key={`${item.kind}_${item.id}`} className="flex items-center justify-between gap-3 py-2 border-b border-[#F0EDE3] last:border-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {item.kind === 'Gym' && <Dumbbell className="w-4 h-4 text-[#285B59] shrink-0" />}
                <span className="text-sm font-medium text-[#24343A] truncate">{item.title}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge tone={item.kind === 'Gym' ? 'sage' : item.kind === 'Fokus' ? 'blue' : 'teal'}>
                  {item.kind}
                </Badge>
                <span className="text-xs text-[#55666C]">{formatRelativeDay(item.date)}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Tambah tugas harian">
        <form onSubmit={handleAddTask} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Nama tugas</label>
            <input type="text" value={tTitle} onChange={(e) => setTTitle(e.target.value)} className="input-calm" placeholder="Mis: Merapikan meja belajar" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Durasi perkiraan (menit)</label>
            <input type="number" min="0" value={tMins} onChange={(e) => setTMins(e.target.value)} className="input-calm" />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setTaskModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan</button>
          </div>
        </form>
      </Modal>

      <Modal open={habitModal} onClose={() => setHabitModal(false)} title="Tambah kebiasaan">
        <form onSubmit={handleAddHabit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Nama kebiasaan</label>
            <input type="text" value={hName} onChange={(e) => setHName(e.target.value)} className="input-calm" placeholder="Mis: Minum teh hangat tanpa gula" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Waktu / keterangan</label>
            <input type="text" value={hTarget} onChange={(e) => setHTarget(e.target.value)} className="input-calm" />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setHabitModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

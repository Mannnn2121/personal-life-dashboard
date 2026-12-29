import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ChevronRight,
  Dumbbell,
  Eye,
  EyeOff,
  FileText,
  Heart,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { AppView, HomeWidgetConfig, HomeWidgetId } from '../types';
import { useApp } from '../context/AppContext';
import {
  formatCurrency,
  formatDateLong,
  formatRelativeDay,
  getGreeting,
  getMonthISO,
  toLocalDateISO,
} from '../utils/format';
import { Modal } from '../components/ui/Modal';
import { QuickActionModal, type QuickActionKind } from '../components/QuickActionModal';

const WIDGET_META: Record<
  HomeWidgetId,
  { label: string; view: AppView; bg: string; border: string; iconBg: string; icon: React.ReactNode }
> = {
  study: {
    label: 'Kuliah',
    view: 'study',
    bg: 'bg-[#E8EFF4]',
    border: 'border-[#D1DFEA]',
    iconBg: 'bg-white/75 text-[#294A60]',
    icon: <BookOpen className="w-5 h-5" />,
  },
  finance: {
    label: 'Keuangan',
    view: 'finance',
    bg: 'bg-[#F8EEDC]',
    border: 'border-[#EAD8B7]',
    iconBg: 'bg-white/75 text-[#7A5416]',
    icon: <Wallet className="w-5 h-5" />,
  },
  gym: {
    label: 'Gym',
    view: 'gym',
    bg: 'bg-[#EAF2EE]',
    border: 'border-[#CBE0D5]',
    iconBg: 'bg-white/75 text-[#285B59]',
    icon: <Dumbbell className="w-5 h-5" />,
  },
  habits: {
    label: 'Kebiasaan',
    view: 'productivity',
    bg: 'bg-[#EFEBF3]',
    border: 'border-[#DCD2E6]',
    iconBg: 'bg-white/75 text-[#4F3D63]',
    icon: <CheckSquare className="w-5 h-5" />,
  },
  health: {
    label: 'Kesehatan',
    view: 'health',
    bg: 'bg-[#EAF2EE]',
    border: 'border-[#D0E1D7]',
    iconBg: 'bg-white/75 text-[#285B59]',
    icon: <Heart className="w-5 h-5" />,
  },
  files: {
    label: 'Dokumen',
    view: 'files',
    bg: 'bg-[#F2F0E8]',
    border: 'border-[#E0DCD0]',
    iconBg: 'bg-white/80 text-[#24343A]',
    icon: <FileText className="w-5 h-5" />,
  },
  tools: {
    label: 'Tools',
    view: 'tools',
    bg: 'bg-[#E8EFF4]/75',
    border: 'border-[#D3DFE8]',
    iconBg: 'bg-white/80 text-[#285B59]',
    icon: <Wrench className="w-5 h-5" />,
  },
};

export function HomePage() {
  const { state, setView, updateHomeWidgets } = useApp();
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [quickKind, setQuickKind] = useState<QuickActionKind>(null);

  const today = toLocalDateISO();
  const thisMonth = getMonthISO();
  const todayDow = new Date().getDay();

  const stats = useMemo(() => {
    const todayClasses = state.courses
      .filter((c) => c.dayOfWeek === todayDow)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const pendingStudyTasks = state.studyTasks.filter((t) => t.status !== 'selesai');
    const dueSoonTask = pendingStudyTasks
      .slice()
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

    const todayExpense = state.transactions
      .filter((t) => t.type === 'pengeluaran' && t.date === today)
      .reduce((sum, t) => sum + t.amount, 0);

    const monthExpense = state.transactions
      .filter((t) => t.type === 'pengeluaran' && t.date.startsWith(thisMonth))
      .reduce((sum, t) => sum + t.amount, 0);

    const latestGym = state.gymSessions
      .slice()
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))[0];

    const todayGymDone = latestGym?.date === today;

    const totalHabits = state.habits.length;
    const doneHabits = state.habits.filter((h) => h.completedDates.includes(today)).length;

    const todayDailyTasks = state.dailyTasks.filter((t) => t.date === today && t.status !== 'dilewati');
    const doneDailyTasks = todayDailyTasks.filter((t) => t.status === 'selesai').length;

    const waterToday = state.waterLogs
      .filter((w) => w.date === today)
      .reduce((sum, w) => sum + w.amountMl, 0);

    const totalTargets = Math.max(1, totalHabits + todayDailyTasks.length);
    const doneTargets = doneHabits + doneDailyTasks;
    const pct = Math.min(100, Math.round((doneTargets / totalTargets) * 100));

    const upcomingGym = state.gymSchedules
      .filter((g) => !g.completed && g.date >= today)
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];

    return {
      todayClasses,
      pendingStudyTasks,
      dueSoonTask,
      todayExpense,
      monthExpense,
      latestGym,
      todayGymDone,
      totalHabits,
      doneHabits,
      doneTargets,
      totalTargets,
      pct,
      waterToday,
      upcomingGym,
    };
  }, [state, today, thisMonth, todayDow]);

  const orderedWidgets = useMemo(
    () => state.profile.homeWidgets.slice().sort((a, b) => a.order - b.order),
    [state.profile.homeWidgets]
  );

  const visibleWidgets = orderedWidgets.filter((w) => w.visible);

  const getWidgetSummary = (id: HomeWidgetId): { main: string; sub: string } => {
    switch (id) {
      case 'study':
        return {
          main: `${stats.todayClasses.length} agenda hari ini`,
          sub: `${stats.pendingStudyTasks.length} tugas belum selesai`,
        };
      case 'finance':
        return {
          main: formatCurrency(stats.todayExpense),
          sub: `Bulan ini: ${formatCurrency(stats.monthExpense)}`,
        };
      case 'gym':
        return {
          main: stats.todayGymDone ? 'Latihan selesai' : stats.latestGym ? `Terakhir: ${formatRelativeDay(stats.latestGym.date)}` : 'Belum ada sesi',
          sub: `${state.gymSessions.filter((s) => s.date.startsWith(thisMonth)).length} sesi bulan ini`,
        };
      case 'habits':
        return {
          main: `${stats.doneHabits} dari ${stats.totalHabits}`,
          sub: 'Kebiasaan hari ini',
        };
      case 'health':
        return {
          main: `${stats.waterToday.toLocaleString('id-ID')} / ${state.profile.waterTargetMl.toLocaleString('id-ID')} ml`,
          sub: 'Asupan air hari ini',
        };
      case 'files':
        return {
          main: `${state.files.length} dokumen`,
          sub: `${state.files.filter((f) => f.isFavorite).length} favorit tersimpan`,
        };
      case 'tools':
        return {
          main: '6 utilitas siap pakai',
          sub: 'QR, converter, belanja, fokus',
        };
    }
  };

  const toggleWidgetVisible = (id: HomeWidgetId) => {
    const next = orderedWidgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w));
    updateHomeWidgets(next);
  };

  const moveWidget = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= orderedWidgets.length) return;
    const copy = orderedWidgets.map((w) => ({ ...w }));
    const tmp = copy[index];
    copy[index] = copy[target];
    copy[target] = tmp;
    const reordered: HomeWidgetConfig[] = copy.map((w, i) => ({ ...w, order: i }));
    updateHomeWidgets(reordered);
  };

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Greeting */}
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm sm:text-base text-[#55666C] font-medium">{getGreeting()}</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#24343A] tracking-tight mt-0.5">
            {state.profile.name}.
          </h1>
          <p className="text-sm text-[#55666C] mt-1">{formatDateLong(today)}</p>
        </div>
        <button
          type="button"
          onClick={() => setCustomizeOpen(true)}
          className="btn-secondary !min-h-[42px] text-sm"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#285B59]" />
          Atur tampilan
        </button>
      </section>

      {/* Main daily focus summary card */}
      <section className="rounded-3xl bg-[#EAF2EE] border border-[#CFE0D5] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#285B59] uppercase tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              Ringkasan hari ini
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#24343A]">
              {stats.doneTargets} dari {stats.totalTargets} target selesai
            </h2>
            <p className="text-sm text-[#55666C]">
              Jalani satu per satu dengan tenang. Tidak harus selesai semuanya sekaligus.
            </p>
          </div>
          <div className="flex sm:flex-col items-baseline sm:items-end gap-2 sm:gap-0 shrink-0">
            <span className="text-2xl font-bold text-[#285B59]">{stats.pct}%</span>
            <p className="text-xs text-[#55666C]">Progres harian</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-4 h-3 rounded-full bg-white/80 overflow-hidden border border-[#CFE0D5]">
          <div
            className="h-full rounded-full bg-[#285B59] transition-all duration-300"
            style={{ width: `${stats.pct}%` }}
          />
        </div>

        {/* 4 human-readable summary statements per PDF Page 3 */}
        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => setView('study')}
            className="text-left px-3.5 py-2.5 rounded-2xl bg-white/80 border border-[#D4E3DA] hover:bg-white transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#55666C]">Agenda hari ini</div>
            <div className="text-sm font-bold text-[#24343A] mt-0.5">
              {stats.todayClasses.length} agenda hari ini
            </div>
          </button>
          <button
            type="button"
            onClick={() => setView('study')}
            className="text-left px-3.5 py-2.5 rounded-2xl bg-white/80 border border-[#D4E3DA] hover:bg-white transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#55666C]">Perlu diperhatikan</div>
            <div className="text-sm font-bold text-[#24343A] mt-0.5">
              {stats.pendingStudyTasks.length} tugas belum selesai
            </div>
          </button>
          <button
            type="button"
            onClick={() => setView('gym')}
            className="text-left px-3.5 py-2.5 rounded-2xl bg-white/80 border border-[#D4E3DA] hover:bg-white transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#55666C]">Jurnal gym</div>
            <div className="text-sm font-bold text-[#24343A] mt-0.5">
              Gym terakhir: {stats.latestGym ? formatRelativeDay(stats.latestGym.date).toLowerCase() : 'belum ada'}
            </div>
          </button>
          <button
            type="button"
            onClick={() => setView('finance')}
            className="text-left px-3.5 py-2.5 rounded-2xl bg-white/80 border border-[#D4E3DA] hover:bg-white transition-colors cursor-pointer"
          >
            <div className="text-xs text-[#55666C]">Pengeluaran bulan ini</div>
            <div className="text-sm font-bold text-[#24343A] mt-0.5">
              {formatCurrency(stats.monthExpense)}
            </div>
          </button>
        </div>
      </section>

      {/* Quick actions */}
      <section className="space-y-2.5">
        <h2 className="text-base font-bold text-[#24343A]">Aksi cepat</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setQuickKind('task')}
            className="btn-primary justify-start sm:justify-center"
          >
            <Plus className="w-4 h-4" />
            Tambah tugas
          </button>
          <button
            type="button"
            onClick={() => setQuickKind('transaction')}
            className="btn-secondary justify-start sm:justify-center"
          >
            <Wallet className="w-4 h-4 text-[#7A5416]" />
            Catat transaksi
          </button>
          <button
            type="button"
            onClick={() => setView('gym')}
            className="btn-secondary justify-start sm:justify-center"
          >
            <Dumbbell className="w-4 h-4 text-[#285B59]" />
            Catat latihan
          </button>
        </div>
      </section>

      {/* Nearest agenda / attention card */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#24343A]">Agenda & perhatian terdekat</h2>
          <button
            type="button"
            onClick={() => setView('agenda')}
            className="text-sm font-semibold text-[#285B59] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Lihat semua <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {stats.todayClasses[0] ? (
            <button
              type="button"
              onClick={() => setView('study')}
              className="card-calm card-interactive p-4 text-left flex items-start gap-3.5 cursor-pointer bg-[#E8EFF4]/65 border-[#CDDCE6]"
            >
              <div className="w-10 h-10 rounded-xl bg-white text-[#294A60] flex items-center justify-center shrink-0">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#294A60]">Kelas berikutnya</div>
                <div className="text-sm font-bold text-[#24343A] truncate mt-0.5">
                  {stats.todayClasses[0].name}
                </div>
                <div className="text-xs text-[#55666C] mt-0.5">
                  {stats.todayClasses[0].startTime} • {stats.todayClasses[0].location}
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setView('study')}
              className="card-calm card-interactive p-4 text-left flex items-start gap-3.5 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#E8EFF4] text-[#294A60] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#55666C]">Jadwal kuliah</div>
                <div className="text-sm font-bold text-[#24343A] mt-0.5">Tidak ada kelas hari ini</div>
                <div className="text-xs text-[#55666C] mt-0.5">Waktu yang tenang untuk review materi.</div>
              </div>
            </button>
          )}

          {stats.dueSoonTask ? (
            <button
              type="button"
              onClick={() => setView('study')}
              className="card-calm card-interactive p-4 text-left flex items-start gap-3.5 cursor-pointer bg-[#F8EEDC]/70 border-[#EAD8B7]"
            >
              <div className="w-10 h-10 rounded-xl bg-white text-[#7A5416] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#7A5416]">Tugas mendatang</div>
                <div className="text-sm font-bold text-[#24343A] truncate mt-0.5">
                  {stats.dueSoonTask.title}
                </div>
                <div className="text-xs text-[#55666C] mt-0.5">
                  {formatRelativeDay(stats.dueSoonTask.dueDate)} • Prioritas {stats.dueSoonTask.priority}
                </div>
              </div>
            </button>
          ) : null}

          {stats.upcomingGym ? (
            <button
              type="button"
              onClick={() => setView('gym')}
              className="card-calm card-interactive p-4 text-left flex items-start gap-3.5 cursor-pointer bg-[#EAF2EE]/75 border-[#CBE0D5]"
            >
              <div className="w-10 h-10 rounded-xl bg-white text-[#285B59] flex items-center justify-center shrink-0">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#285B59]">Jadwal gym terdekat</div>
                <div className="text-sm font-bold text-[#24343A] truncate mt-0.5">
                  {stats.upcomingGym.title}
                </div>
                <div className="text-xs text-[#55666C] mt-0.5">
                  {formatRelativeDay(stats.upcomingGym.date)} • {stats.upcomingGym.time}
                </div>
              </div>
            </button>
          ) : null}
        </div>
      </section>

      {/* Activity space grid (Ruang aktivitas) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#24343A]">Ruang aktivitas</h2>
            <p className="text-xs text-[#55666C]">Tekan kartu untuk membuka detail modul terkait.</p>
          </div>
        </div>

        {visibleWidgets.length === 0 ? (
          <div className="card-calm p-6 text-center text-sm text-[#55666C]">
            Semua kartu sedang disembunyikan. Tekan <strong>Atur tampilan</strong> untuk memunculkannya kembali.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {visibleWidgets.map((w) => {
              const meta = WIDGET_META[w.id];
              const summary = getWidgetSummary(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setView(meta.view)}
                  className={`card-interactive text-left p-5 rounded-3xl border ${meta.bg} ${meta.border} cursor-pointer flex flex-col justify-between min-h-[144px]`}
                >
                  <div className="flex items-start justify-between gap-3 w-full">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${meta.iconBg}`}>
                      {meta.icon}
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#55666C] mt-1" />
                  </div>
                  <div className="mt-4">
                    <div className="text-base font-bold text-[#24343A]">{meta.label}</div>
                    <div className="text-sm font-semibold text-[#285B59] mt-1">{summary.main}</div>
                    <div className="text-xs text-[#55666C] mt-0.5">{summary.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Customize widgets modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Atur ruang aktivitas"
        subtitle="Sembunyikan atau ubah urutan kartu yang tampil di Beranda."
      >
        <div className="space-y-2.5">
          {orderedWidgets.map((w, idx) => {
            const meta = WIDGET_META[w.id];
            return (
              <div
                key={w.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#FAF9F5] border border-[#E4E1D6]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${meta.iconBg} border border-[#E4E1D6]`}>
                    {meta.icon}
                  </div>
                  <span className="text-sm font-semibold text-[#24343A] truncate">{meta.label}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveWidget(idx, -1)}
                    disabled={idx === 0}
                    className="min-h-[38px] w-9 rounded-xl bg-white border border-[#DFDCD0] flex items-center justify-center text-[#24343A] disabled:opacity-35 cursor-pointer"
                    aria-label={`Geser ${meta.label} ke atas`}
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveWidget(idx, 1)}
                    disabled={idx === orderedWidgets.length - 1}
                    className="min-h-[38px] w-9 rounded-xl bg-white border border-[#DFDCD0] flex items-center justify-center text-[#24343A] disabled:opacity-35 cursor-pointer"
                    aria-label={`Geser ${meta.label} ke bawah`}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWidgetVisible(w.id)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      w.visible
                        ? 'bg-[#EAF2EE] border-[#A9C4B5] text-[#285B59]'
                        : 'bg-white border-[#DFDCD0] text-[#55666C]'
                    }`}
                  >
                    {w.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {w.visible ? 'Tampil' : 'Sembunyi'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      <QuickActionModal kind={quickKind} onClose={() => setQuickKind(null)} />
    </div>
  );
}

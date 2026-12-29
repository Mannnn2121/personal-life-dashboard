import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Edit3,
  Info,
  Plus,
  Search,
  Target,
  Trash2,
  Trophy,
  Wallet,
} from 'lucide-react';
import type {
  Exercise,
  GymGoalType,
  GymSession,
  GymSet,
  MuscleGroup,
} from '../types';
import { useApp } from '../context/AppContext';
import {
  displayToKg,
  formatDateLong,
  formatDuration,
  formatMonthName,
  formatNumber,
  formatRelativeDay,
  formatWeight,
  getMonthISO,
  kgToDisplay,
  MUSCLE_LABELS,
  offsetDateISO,
  toLocalDateISO,
} from '../utils/format';
import {
  buildExerciseChartData,
  computeGoalProgress,
  computeMonthlySummary,
  getAvailableWeightsForExercise,
  getExerciseSnapshot,
  type GymChartMetric,
  type GymChartRange,
} from '../utils/gymAnalytics';
import { MachineIllustration } from '../components/gym/MachineIllustration';
import { WorkoutLogModal } from '../components/gym/WorkoutLogModal';
import { LineChart } from '../components/charts/LineChart';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

type GymTab = 'katalog' | 'riwayat' | 'grafik' | 'target';

const MUSCLE_FILTERS: ('semua' | MuscleGroup)[] = [
  'semua',
  'dada',
  'punggung',
  'bahu',
  'lengan',
  'kaki',
  'perut',
  'kardio',
];

const RANGE_LABELS: Record<GymChartRange, string> = {
  '1m': '1 bulan terakhir',
  '3m': '3 bulan terakhir',
  '6m': '6 bulan terakhir',
  all: 'Semua riwayat',
};

export function GymPage() {
  const {
    state,
    selectedGymExerciseId,
    setSelectedGymExerciseId,
    addExercise,
    deleteGymSession,
    addGymGoal,
    deleteGymGoal,
    addGymSchedule,
    addTransaction,
  } = useApp();

  const unit = state.profile.weightUnit;
  const thisMonth = getMonthISO();

  const [tab, setTab] = useState<GymTab>('katalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<'semua' | MuscleGroup>('semua');

  // Logging modal state
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [editingSession, setEditingSession] = useState<GymSession | null>(null);
  const [editingSets, setEditingSets] = useState<GymSet[]>([]);

  // History expanded dates
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  // Chart controls
  const [chartExId, setChartExId] = useState<string>(state.exercises[0]?.id ?? 'ex_chest_press');
  const [chartRange, setChartRange] = useState<GymChartRange>('3m');
  const [chartMetric, setChartMetric] = useState<GymChartMetric>('best_weight');
  const [targetWeightFilter, setTargetWeightFilter] = useState<string>('');

  // Modals
  const [addMachineOpen, setAddMachineOpen] = useState(false);
  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState<MuscleGroup>('dada');
  const [newExEquip, setNewExEquip] = useState<Exercise['equipmentType']>('Mesin');

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalType, setGoalType] = useState<GymGoalType>('sessions_count');
  const [goalExId, setGoalExId] = useState(state.exercises[0]?.id ?? 'ex_chest_press');
  const [goalTarget, setGoalTarget] = useState('12');

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [schTitle, setSchTitle] = useState('Upper Body');
  const [schFocus, setSchFocus] = useState('Dada, Punggung, Bahu');
  const [schDate, setSchDate] = useState(offsetDateISO(1));
  const [schTime, setSchTime] = useState('17:30');

  const [gearModalOpen, setGearModalOpen] = useState(false);
  const [gearAmount, setGearAmount] = useState('');
  const [gearNote, setGearNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'session' | 'goal'; id: string; label: string } | null>(null);

  // Open exercise if routed from global search
  useEffect(() => {
    if (selectedGymExerciseId) {
      const found = state.exercises.find((e) => e.id === selectedGymExerciseId);
      if (found) {
        setEditingSession(null);
        setEditingSets([]);
        setActiveExercise(found);
      }
      setSelectedGymExerciseId(null);
    }
  }, [selectedGymExerciseId, state.exercises, setSelectedGymExerciseId]);

  const summary = useMemo(
    () => computeMonthlySummary(state.gymSessions, state.gymSets, thisMonth),
    [state.gymSessions, state.gymSets, thisMonth]
  );

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.exercises.filter((ex) => {
      if (muscleFilter !== 'semua' && ex.muscleGroup !== muscleFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        MUSCLE_LABELS[ex.muscleGroup].toLowerCase().includes(q) ||
        ex.equipmentType.toLowerCase().includes(q)
      );
    });
  }, [state.exercises, searchQuery, muscleFilter]);

  // History grouped by date
  const groupedHistory = useMemo(() => {
    const map = new Map<string, GymSession[]>();
    const sorted = state.gymSessions
      .slice()
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
    for (const s of sorted) {
      const list = map.get(s.date) ?? [];
      list.push(s);
      map.set(s.date, list);
    }
    return [...map.entries()];
  }, [state.gymSessions]);

  const availableWeights = useMemo(
    () => getAvailableWeightsForExercise(chartExId, state.gymSets, unit),
    [chartExId, state.gymSets, unit]
  );

  useEffect(() => {
    if (chartMetric === 'reps_at_weight' && availableWeights.length > 0) {
      if (!targetWeightFilter || !availableWeights.includes(Number(targetWeightFilter))) {
        setTargetWeightFilter(String(availableWeights[availableWeights.length - 1]));
      }
    }
  }, [chartMetric, availableWeights]);

  const chartData = useMemo(() => {
    const targetNum = targetWeightFilter ? Number(targetWeightFilter) : undefined;
    return buildExerciseChartData(
      chartExId,
      state.gymSessions,
      state.gymSets,
      chartMetric,
      chartRange,
      unit,
      targetNum
    ).map((p) => ({ label: p.date, value: p.value, detail: p.detail }));
  }, [chartExId, state.gymSessions, state.gymSets, chartMetric, chartRange, unit, targetWeightFilter]);

  const chartExObj = state.exercises.find((e) => e.id === chartExId);
  const chartUnit = chartMetric === 'reps_at_weight' ? 'reps' : unit;
  const chartTitle =
    chartMetric === 'best_weight'
      ? `Beban terbaik per sesi • ${chartExObj?.name ?? ''}`
      : chartMetric === 'session_volume'
        ? `Total volume per sesi • ${chartExObj?.name ?? ''}`
        : `Repetisi pada ${targetWeightFilter || '-'} ${unit} • ${chartExObj?.name ?? ''}`;

  const exMap = useMemo(() => new Map(state.exercises.map((e) => [e.id, e])), [state.exercises]);

  const openLogModal = (exercise: Exercise) => {
    setEditingSession(null);
    setEditingSets([]);
    setActiveExercise(exercise);
  };

  const openEditExerciseInSession = (session: GymSession, exerciseId: string) => {
    const ex = exMap.get(exerciseId);
    if (!ex) return;
    const sSets = state.gymSets.filter((s) => s.sessionId === session.id && s.exerciseId === exerciseId);
    setEditingSession(session);
    setEditingSets(sSets);
    setActiveExercise(ex);
  };

  const handleAddMachine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExName.trim()) return;
    addExercise({
      name: newExName.trim(),
      muscleGroup: newExMuscle,
      equipmentType: newExEquip,
      illustrationKey: 'generic',
      unit,
    });
    setNewExName('');
    setAddMachineOpen(false);
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(goalTarget);
    if (!goalTitle.trim() || Number.isNaN(num) || num <= 0) return;
    const isWeightGoal = goalType === 'exercise_weight_1set' || goalType === 'exercise_est_1rm';
    addGymGoal({
      month: thisMonth,
      title: goalTitle.trim(),
      type: goalType,
      exerciseId: isWeightGoal ? goalExId : undefined,
      targetValue: isWeightGoal ? displayToKg(num, unit) : num,
    });
    setGoalTitle('');
    setGoalTarget('12');
    setGoalModalOpen(false);
  };

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schTitle.trim()) return;
    addGymSchedule({
      title: schTitle.trim(),
      muscleFocus: schFocus.trim() || 'Full Body',
      date: schDate,
      time: schTime,
    });
    setScheduleModalOpen(false);
  };

  const handleRecordGear = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(gearAmount);
    if (!amt || Number.isNaN(amt) || amt <= 0) return;
    addTransaction({
      type: 'pengeluaran',
      amount: Math.round(amt),
      category: 'Gym',
      date: toLocalDateISO(),
      paymentMethod: 'QRIS',
      note: gearNote.trim() || 'Perlengkapan gym',
    });
    setGearAmount('');
    setGearNote('');
    setGearModalOpen(false);
  };

  const displayTotalVol = Math.round(kgToDisplay(summary.totalVolumeKg, unit));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#24343A]">Gym</h1>
          <p className="text-sm text-[#55666C] mt-0.5">
            Perjalanan latihanmu • dihitung dari sesi yang benar-benar disimpan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setScheduleModalOpen(true)}
            className="btn-secondary !min-h-[42px] text-sm"
          >
            <CalendarPlus className="w-4 h-4 text-[#285B59]" />
            Jadwalkan
          </button>
          <button
            type="button"
            onClick={() => setGearModalOpen(true)}
            className="btn-secondary !min-h-[42px] text-sm"
          >
            <Wallet className="w-4 h-4 text-[#7A5416]" />
            Catat biaya gym
          </button>
        </div>
      </div>

      {/* Summary banner */}
      <section className="rounded-3xl bg-[#EAF2EE] border border-[#CFE0D5] p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[#285B59] uppercase tracking-wide">
              Ringkasan {formatMonthName(thisMonth)}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#24343A] mt-0.5">
              {summary.sessionsCount} sesi • {summary.newPRsCount} PR baru
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#285B59] bg-white/80 px-3 py-1 rounded-full border border-[#CFE0D5]">
            Satuan aktif: {unit}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-2xl bg-white/80 border border-[#D4E3DA]">
            <div className="text-xs text-[#55666C]">Total volume</div>
            <div className="text-base font-bold text-[#24343A] mt-0.5">
              {formatNumber(displayTotalVol)} {unit}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-white/80 border border-[#D4E3DA]">
            <div className="text-xs text-[#55666C]">Total set & reps</div>
            <div className="text-base font-bold text-[#24343A] mt-0.5">
              {summary.totalSets} set • {summary.totalReps} reps
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-white/80 border border-[#D4E3DA]">
            <div className="text-xs text-[#55666C]">Frekuensi mingguan</div>
            <div className="text-base font-bold text-[#24343A] mt-0.5">
              {formatNumber(summary.weeklyFrequency, 1)} ×/mgg
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-white/80 border border-[#D4E3DA]">
            <div className="text-xs text-[#55666C]">Total durasi</div>
            <div className="text-base font-bold text-[#24343A] mt-0.5">
              {formatDuration(summary.totalMinutes)}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#55666C] flex items-start gap-2 leading-relaxed">
          <Info className="w-4 h-4 text-[#285B59] shrink-0 mt-0.5" />
          <span>
            Angka beban mesin sebaiknya dipahami sesuai angka yang tertera pada mesin tersebut. Rasio pulley dan karakter mesin bisa berbeda antar-gym.
          </span>
        </p>
      </section>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <div className="inline-flex p-1 rounded-2xl bg-[#ECE9DF] gap-1 w-full sm:w-auto">
          {(
            [
              { id: 'katalog', label: 'Katalog Alat', short: 'Katalog' },
              { id: 'riwayat', label: 'Riwayat', short: 'Riwayat' },
              { id: 'grafik', label: 'Grafik', short: 'Grafik' },
              { id: 'target', label: 'Target Bulanan', short: 'Target' },
            ] as { id: GymTab; label: string; short: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 sm:flex-initial min-h-[42px] px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                tab === item.id ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C]'
              }`}
            >
              <span className="sm:hidden">{item.short}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Machine Library */}
      {tab === 'katalog' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#55666C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama alat atau otot..."
                className="input-calm !pl-10"
              />
            </div>
            <button type="button" onClick={() => setAddMachineOpen(true)} className="btn-secondary shrink-0">
              <Plus className="w-4 h-4" />
              Tambah alat
            </button>
          </div>

          {/* 7 muscle group filters */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {MUSCLE_FILTERS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMuscleFilter(m)}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  muscleFilter === m
                    ? 'bg-[#285B59] text-white border-[#285B59]'
                    : 'bg-white text-[#55666C] border-[#DFDCD0] hover:bg-[#F2F0E8]'
                }`}
              >
                {m === 'semua' ? 'Semua otot' : MUSCLE_LABELS[m]}
              </button>
            ))}
          </div>

          {filteredExercises.length === 0 ? (
            <EmptyState
              icon={<Dumbbell className="w-6 h-6" />}
              title="Alat tidak ditemukan"
              description="Coba ubah kata kunci pencarian atau pilih filter kelompok otot lain."
              actionLabel="Tambah alat baru"
              onAction={() => setAddMachineOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredExercises.map((ex) => {
                const snap = getExerciseSnapshot(ex.id, state.gymSessions, state.gymSets, unit);
                const tintClass =
                  ex.muscleGroup === 'dada' || ex.muscleGroup === 'lengan'
                    ? 'bg-[#EAF2EE]'
                    : ex.muscleGroup === 'punggung' || ex.muscleGroup === 'perut'
                      ? 'bg-[#E8EFF4]'
                      : ex.muscleGroup === 'kaki' || ex.muscleGroup === 'kardio'
                        ? 'bg-[#F8EEDC]'
                        : 'bg-[#EFEBF3]';

                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => openLogModal(ex)}
                    className="card-calm card-interactive p-4 text-left flex flex-col justify-between gap-3 cursor-pointer"
                  >
                    <div className={`h-28 rounded-2xl ${tintClass} flex items-center justify-center p-3`}>
                      <MachineIllustration illustrationKey={ex.illustrationKey} />
                    </div>
                    <div className="space-y-1.5 w-full">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-bold text-[#24343A] leading-snug">{ex.name}</h3>
                        <Badge tone="neutral">{MUSCLE_LABELS[ex.muscleGroup]}</Badge>
                      </div>
                      <div className="text-xs text-[#55666C]">{ex.equipmentType}</div>
                      <div className="pt-2 border-t border-[#F0EDE3] flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#55666C] truncate">
                          {snap.lastDate ? `Terakhir: ${snap.lastSummary}` : 'Belum pernah dicatat'}
                        </span>
                        {snap.maxWeightKg > 0 && (
                          <span className="font-semibold text-[#285B59] shrink-0 inline-flex items-center gap-1">
                            <Trophy className="w-3 h-3" /> {formatWeight(snap.maxWeightKg, unit)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Riwayat Harian */}
      {tab === 'riwayat' && (
        <div className="space-y-5">
          {groupedHistory.length === 0 ? (
            <EmptyState
              icon={<Clock className="w-6 h-6" />}
              title="Belum ada riwayat latihan"
              description="Pilih alat di tab Katalog Alat lalu catat set latihan pertamamu."
              actionLabel="Buka Katalog Alat"
              onAction={() => setTab('katalog')}
            />
          ) : (
            groupedHistory.map(([date, sessions]) => (
              <div key={date} className="space-y-2.5">
                <h3 className="text-sm font-bold text-[#285B59] flex items-center gap-2">
                  <span>{formatRelativeDay(date)}</span>
                  <span className="text-xs font-medium text-[#55666C]">• {formatDateLong(date)}</span>
                </h3>

                {sessions.map((session) => {
                  const sSets = state.gymSets.filter((s) => s.sessionId === session.id);
                  const totalVolKg = sSets
                    .filter((s) => s.completed)
                    .reduce((sum, s) => sum + s.weightKg * s.reps, 0);
                  const groupedByEx = new Map<string, GymSet[]>();
                  for (const s of sSets) {
                    const list = groupedByEx.get(s.exerciseId) ?? [];
                    list.push(s);
                    groupedByEx.set(s.exerciseId, list);
                  }
                  const isExpanded = expandedSessionId === session.id;

                  return (
                    <div key={session.id} className="card-calm overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                        className="w-full p-4 sm:p-5 text-left flex items-start justify-between gap-3 cursor-pointer hover:bg-[#FAF9F5]"
                      >
                        <div className="min-w-0">
                          <div className="text-base font-bold text-[#24343A]">
                            {[...groupedByEx.keys()]
                              .map((id) => exMap.get(id)?.name ?? id)
                              .join(', ')}
                          </div>
                          <div className="text-xs text-[#55666C] mt-1 flex flex-wrap gap-2">
                            <span>{session.time}</span>
                            <span>• {session.durationMinutes} menit</span>
                            <span>• {sSets.length} set</span>
                            <span>
                              • Volume: {formatNumber(Math.round(kgToDisplay(totalVolKg, unit)))} {unit}
                            </span>
                          </div>
                          {session.note && (
                            <p className="text-xs text-[#55666C] mt-1.5 italic">"{session.note}"</p>
                          )}
                        </div>
                        <div className="text-[#55666C] shrink-0 mt-1">
                          {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-[#F0EDE3] bg-[#FAF9F5] space-y-3">
                          {[...groupedByEx.entries()].map(([exId, exSets]) => {
                            const ex = exMap.get(exId);
                            return (
                              <div key={exId} className="p-3 rounded-2xl bg-white border border-[#E4E1D6]">
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <span className="text-sm font-bold text-[#24343A]">
                                    {ex?.name ?? exId}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => openEditExerciseInSession(session, exId)}
                                    className="text-xs font-semibold text-[#285B59] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" /> Edit set
                                  </button>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {exSets
                                    .slice()
                                    .sort((a, b) => a.setNumber - b.setNumber)
                                    .map((st) => (
                                      <span
                                        key={st.id}
                                        className="text-xs font-medium px-2.5 py-1 rounded-xl bg-[#EAF2EE] text-[#285B59]"
                                      >
                                        Set {st.setNumber}: {formatWeight(st.weightKg, unit)} × {st.reps}
                                      </span>
                                    ))}
                                </div>
                              </div>
                            );
                          })}
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  kind: 'session',
                                  id: session.id,
                                  label: `Sesi ${formatDateLong(session.date)}`,
                                })
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8E3030] px-3 py-2 rounded-xl hover:bg-[#FBECEC] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Hapus sesi ini
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: Grafik per alat */}
      {tab === 'grafik' && (
        <div className="space-y-4">
          <div className="card-calm p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#55666C] mb-1">Pilih alat</label>
              <select
                value={chartExId}
                onChange={(e) => setChartExId(e.target.value)}
                className="input-calm"
              >
                {state.exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({MUSCLE_LABELS[ex.muscleGroup]})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#55666C] mb-1">Metrik grafik (1 garis)</label>
              <select
                value={chartMetric}
                onChange={(e) => setChartMetric(e.target.value as GymChartMetric)}
                className="input-calm"
              >
                <option value="best_weight">Beban terbaik per sesi</option>
                <option value="session_volume">Total volume per sesi</option>
                <option value="reps_at_weight">Repetisi pada beban tertentu</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#55666C] mb-1">Rentang waktu</label>
              <select
                value={chartRange}
                onChange={(e) => setChartRange(e.target.value as GymChartRange)}
                className="input-calm"
              >
                <option value="1m">1 Bulan</option>
                <option value="3m">3 Bulan</option>
                <option value="6m">6 Bulan</option>
                <option value="all">Semua</option>
              </select>
            </div>

            {chartMetric === 'reps_at_weight' && (
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-[#55666C] mb-1">
                  Pilih beban acuan ({unit})
                </label>
                {availableWeights.length === 0 ? (
                  <p className="text-xs text-[#55666C]">Belum ada catatan beban untuk alat ini.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {availableWeights.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setTargetWeightFilter(String(w))}
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                          Number(targetWeightFilter) === w
                            ? 'bg-[#285B59] text-white border-[#285B59]'
                            : 'bg-white text-[#55666C] border-[#DFDCD0]'
                        }`}
                      >
                        {w} {unit}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <LineChart
            title={chartTitle}
            unit={chartUnit}
            dateRangeLabel={RANGE_LABELS[chartRange]}
            data={chartData}
            decimals={chartMetric === 'best_weight' ? 1 : 0}
            emptyMessage="Belum ada sesi tercatat untuk alat dan rentang waktu ini."
          />
        </div>
      )}

      {/* TAB 4: Target Bulanan */}
      {tab === 'target' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#24343A]">
                Target bulan {formatMonthName(thisMonth)}
              </h2>
              <p className="text-xs text-[#55666C]">
                Progres dihitung otomatis dari riwayat latihan yang tersimpan.
              </p>
            </div>
            <button type="button" onClick={() => setGoalModalOpen(true)} className="btn-primary !min-h-[42px]">
              <Plus className="w-4 h-4" />
              Tambah target
            </button>
          </div>

          {state.gymGoals.length === 0 ? (
            <EmptyState
              icon={<Target className="w-6 h-6" />}
              title="Belum ada target bulanan"
              description="Buat target realistis seperti 12 sesi sebulan atau target beban Chest Press."
              actionLabel="Buat target pertama"
              onAction={() => setGoalModalOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {state.gymGoals.map((goal) => {
                const prog = computeGoalProgress(goal, state.gymSessions, state.gymSets, unit);
                return (
                  <div
                    key={goal.id}
                    className={`p-5 rounded-3xl border space-y-3 ${
                      prog.isReached
                        ? 'bg-[#EAF2EE] border-[#A9C4B5]'
                        : 'bg-[#F8EEDC]/65 border-[#EAD8B7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[#24343A]">{goal.title}</h3>
                        <p className="text-xs text-[#55666C] mt-0.5">{prog.definitionLabel}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'goal', id: goal.id, label: goal.title })}
                        className="btn-ghost !min-h-[36px] !px-2 text-[#8E3030]"
                        aria-label={`Hapus target ${goal.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-lg font-bold text-[#285B59]">
                        {formatNumber(prog.currentValue, prog.currentValue % 1 === 0 ? 0 : 1)} /{' '}
                        {formatNumber(prog.targetValue, prog.targetValue % 1 === 0 ? 0 : 1)} {prog.unitLabel}
                      </span>
                      <Badge tone={prog.isReached ? 'sage' : 'amber'}>
                        {prog.isReached ? 'Tercapai' : `${prog.percent}%`}
                      </Badge>
                    </div>

                    <div className="h-3 rounded-full bg-white/80 overflow-hidden border border-[#E4E1D6]">
                      <div
                        className="h-full rounded-full bg-[#285B59] transition-all duration-300"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Workout Log Modal */}
      <WorkoutLogModal
        open={Boolean(activeExercise)}
        exercise={activeExercise}
        editingSession={editingSession}
        editingSets={editingSets}
        onClose={() => {
          setActiveExercise(null);
          setEditingSession(null);
          setEditingSets([]);
        }}
      />

      {/* Add machine modal */}
      <Modal
        open={addMachineOpen}
        onClose={() => setAddMachineOpen(false)}
        isDirty={newExName.trim().length > 0}
        title="Tambah alat latihan"
      >
        <form onSubmit={handleAddMachine} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Nama alat</label>
            <input type="text" value={newExName} onChange={(e) => setNewExName(e.target.value)} className="input-calm" placeholder="Mis: Pec Deck Fly" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">Kelompok otot</label>
              <select value={newExMuscle} onChange={(e) => setNewExMuscle(e.target.value as MuscleGroup)} className="input-calm">
                {(Object.keys(MUSCLE_LABELS) as MuscleGroup[]).map((m) => (
                  <option key={m} value={m}>{MUSCLE_LABELS[m]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Jenis alat</label>
              <select value={newExEquip} onChange={(e) => setNewExEquip(e.target.value as Exercise['equipmentType'])} className="input-calm">
                <option value="Mesin">Mesin</option>
                <option value="Kabel">Kabel</option>
                <option value="Dumbbell">Dumbbell</option>
                <option value="Kardio">Kardio</option>
                <option value="Berat badan">Berat badan</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setAddMachineOpen(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan alat</button>
          </div>
        </form>
      </Modal>

      {/* Add goal modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        isDirty={goalTitle.trim().length > 0}
        title="Buat target bulanan"
        subtitle="Tentukan metrik yang konsisten agar progres mudah diikuti."
      >
        <form onSubmit={handleAddGoal} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Judul target</label>
            <input type="text" value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} className="input-calm" placeholder="Mis: Target Lat Pulldown 45 kg" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Jenis target</label>
            <select value={goalType} onChange={(e) => setGoalType(e.target.value as GymGoalType)} className="input-calm">
              <option value="sessions_count">Jumlah sesi dalam sebulan</option>
              <option value="exercise_weight_1set">Target beban alat (beban terbaik 1 set)</option>
              <option value="exercise_est_1rm">Target beban alat (estimasi 1RM)</option>
              <option value="weekly_frequency">Frekuensi latihan per minggu</option>
              <option value="monthly_hours">Total jam latihan dalam sebulan</option>
            </select>
          </div>
          {(goalType === 'exercise_weight_1set' || goalType === 'exercise_est_1rm') && (
            <div>
              <label className="block text-sm font-semibold mb-1">Pilih alat</label>
              <select value={goalExId} onChange={(e) => setGoalExId(e.target.value)} className="input-calm">
                {state.exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold mb-1">
              Angka target{' '}
              {goalType === 'sessions_count'
                ? '(sesi)'
                : goalType === 'weekly_frequency'
                  ? '(kali/minggu)'
                  : goalType === 'monthly_hours'
                    ? '(jam)'
                    : `(${unit})`}
            </label>
            <input type="number" min="1" step="0.5" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} className="input-calm" />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setGoalModalOpen(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan target</button>
          </div>
        </form>
      </Modal>

      {/* Schedule gym modal */}
      <Modal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Jadwalkan sesi gym"
        subtitle="Otomatis muncul sebagai agenda di menu Agenda."
      >
        <form onSubmit={handleAddSchedule} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Judul sesi</label>
            <input type="text" value={schTitle} onChange={(e) => setSchTitle(e.target.value)} className="input-calm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Fokus otot</label>
            <input type="text" value={schFocus} onChange={(e) => setSchFocus(e.target.value)} className="input-calm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">Tanggal</label>
              <input type="date" value={schDate} onChange={(e) => setSchDate(e.target.value)} className="input-calm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Waktu</label>
              <input type="time" value={schTime} onChange={(e) => setSchTime(e.target.value)} className="input-calm" />
            </div>
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setScheduleModalOpen(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan jadwal</button>
          </div>
        </form>
      </Modal>

      {/* Record gym gear expense */}
      <Modal
        open={gearModalOpen}
        onClose={() => setGearModalOpen(false)}
        title="Catat biaya gym ke Keuangan"
        subtitle="Otomatis tersimpan di modul Keuangan dengan kategori Gym."
      >
        <form onSubmit={handleRecordGear} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Nominal (Rp)</label>
            <input type="number" min="0" inputMode="numeric" value={gearAmount} onChange={(e) => setGearAmount(e.target.value)} className="input-calm" placeholder="Mis: 150000" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Catatan</label>
            <input type="text" value={gearNote} onChange={(e) => setGearNote(e.target.value)} className="input-calm" placeholder="Mis: strap / sarung tangan / iuran" />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setGearModalOpen(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan ke Keuangan</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'session' ? 'Hapus sesi latihan?' : 'Hapus target bulanan?'}
        description={`"${deleteTarget?.label}" akan dihapus secara permanen.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.kind === 'session') deleteGymSession(deleteTarget.id);
          else deleteGymGoal(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

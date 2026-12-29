import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Trophy,
  AlertCircle,
  Pause,
} from 'lucide-react';
import type { Exercise, GymSession, GymSet } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  displayToKg,
  formatWeight,
  kgToDisplay,
  MUSCLE_LABELS,
  toLocalDateISO,
} from '../../utils/format';
import { getExerciseSnapshot } from '../../utils/gymAnalytics';
import { Modal } from '../ui/Modal';
import { MachineIllustration } from './MachineIllustration';

interface EditableSetRow {
  localId: string;
  weight: string;
  reps: string;
  completed: boolean;
}

interface WorkoutLogModalProps {
  open: boolean;
  exercise: Exercise | null;
  editingSession?: GymSession | null;
  editingSets?: GymSet[];
  onClose: () => void;
}

export function WorkoutLogModal({
  open,
  exercise,
  editingSession,
  editingSets,
  onClose,
}: WorkoutLogModalProps) {
  const { state, saveGymWorkout } = useApp();
  const unit = state.profile.weightUnit;

  const [rows, setRows] = useState<EditableSetRow[]>([]);
  const [date, setDate] = useState(toLocalDateISO());
  const [time, setTime] = useState('17:30');
  const [duration, setDuration] = useState('45');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  // Rest timer
  const [restSeconds, setRestSeconds] = useState(90);
  const [timerRemaining, setTimerRemaining] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<number | null>(null);

  const snapshot = useMemo(() => {
    if (!exercise) return null;
    return getExerciseSnapshot(exercise.id, state.gymSessions, state.gymSets, unit);
  }, [exercise, state.gymSessions, state.gymSets, unit]);

  useEffect(() => {
    if (!open || !exercise) return;
    setErrorMsg(null);
    setIsDirty(false);
    setTimerRunning(false);
    setTimerRemaining(0);

    if (editingSession && editingSets && editingSets.length > 0) {
      setDate(editingSession.date);
      setTime(editingSession.time);
      setDuration(String(editingSession.durationMinutes || 45));
      setNote(editingSession.note || '');
      setRows(
        editingSets
          .slice()
          .sort((a, b) => a.setNumber - b.setNumber)
          .map((s, idx) => ({
            localId: `edit_${idx}_${Date.now()}`,
            weight: String(kgToDisplay(s.weightKg, unit)),
            reps: String(s.reps),
            completed: s.completed,
          }))
      );
    } else {
      const now = new Date();
      setDate(toLocalDateISO(now));
      setTime(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
      setDuration('45');
      setNote('');

      const lastSets = snapshot?.lastSets ?? [];
      if (lastSets.length > 0) {
        setRows(
          lastSets.slice(0, 3).map((s, idx) => ({
            localId: `init_${idx}_${Date.now()}`,
            weight: String(kgToDisplay(s.weightKg, unit)),
            reps: String(s.reps),
            completed: true,
          }))
        );
      } else {
        setRows([
          { localId: `r1_${Date.now()}`, weight: '30', reps: '10', completed: true },
          { localId: `r2_${Date.now()}`, weight: '30', reps: '10', completed: true },
          { localId: `r3_${Date.now()}`, weight: '30', reps: '10', completed: true },
        ]);
      }
    }
  }, [open, exercise?.id, editingSession?.id]);

  useEffect(() => {
    if (!timerRunning) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [timerRunning]);

  if (!exercise || !snapshot) return null;

  const updateRow = (localId: string, patch: Partial<EditableSetRow>) => {
    setRows((prev) => prev.map((r) => (r.localId === localId ? { ...r, ...patch } : r)));
    setIsDirty(true);
    setErrorMsg(null);
  };

  const addSetRow = () => {
    const last = rows[rows.length - 1];
    setRows((prev) => [
      ...prev,
      {
        localId: `new_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        weight: last?.weight ?? '20',
        reps: last?.reps ?? '10',
        completed: true,
      },
    ]);
    setIsDirty(true);
  };

  const removeSetRow = (localId: string) => {
    if (rows.length <= 1) {
      setErrorMsg('Minimal harus ada 1 set untuk dicatat.');
      return;
    }
    setRows((prev) => prev.filter((r) => r.localId !== localId));
    setIsDirty(true);
  };

  const handleSave = () => {
    if (rows.length === 0) {
      setErrorMsg('Tambahkan minimal satu set latihan terlebih dahulu.');
      return;
    }

    const durNum = Number(duration);
    if (Number.isNaN(durNum) || durNum < 0) {
      setErrorMsg('Durasi latihan tidak boleh bernilai negatif.');
      return;
    }

    const parsedSets: { exerciseId: string; setNumber: number; weightKg: number; reps: number; completed: boolean }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const w = Number(row.weight);
      const r = Number(row.reps);
      if (row.weight.trim() === '' || Number.isNaN(w) || w < 0) {
        setErrorMsg(`Set ${i + 1}: beban tidak boleh negatif atau kosong.`);
        return;
      }
      if (row.reps.trim() === '' || Number.isNaN(r) || r <= 0) {
        setErrorMsg(`Set ${i + 1}: repetisi harus berupa angka positif (lebih dari 0).`);
        return;
      }
      parsedSets.push({
        exerciseId: exercise.id,
        setNumber: i + 1,
        weightKg: displayToKg(w, unit),
        reps: Math.round(r),
        completed: row.completed,
      });
    }

    // If editing a multi-exercise session, preserve the other exercises' sets
    const preservedOtherSets =
      editingSession
        ? state.gymSets
            .filter((s) => s.sessionId === editingSession.id && s.exerciseId !== exercise.id)
            .map((s) => ({
              exerciseId: s.exerciseId,
              setNumber: s.setNumber,
              weightKg: s.weightKg,
              reps: s.reps,
              completed: s.completed,
            }))
        : [];

    saveGymWorkout({
      sessionId: editingSession?.id,
      date,
      time,
      durationMinutes: Math.max(0, Math.round(durNum)),
      note: note.trim(),
      sets: [...preservedOtherSets, ...parsedSets],
    });
    setIsDirty(false);
    onClose();
  };

  const totalPreviewVolume = rows.reduce((sum, r) => {
    const w = Number(r.weight);
    const reps = Number(r.reps);
    if (!r.completed || Number.isNaN(w) || Number.isNaN(reps) || w < 0 || reps < 0) return sum;
    return sum + w * reps;
  }, 0);

  const startRestTimer = (secs: number) => {
    setRestSeconds(secs);
    setTimerRemaining(secs);
    setTimerRunning(true);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      isDirty={isDirty}
      size="lg"
      title={exercise.name}
      subtitle={`${MUSCLE_LABELS[exercise.muscleGroup]} • ${exercise.equipmentType}`}
      footer={
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-[#55666C]">
            Estimasi volume sesi:{' '}
            <strong className="text-[#285B59]">
              {Math.round(totalPreviewVolume).toLocaleString('id-ID')} {unit}
            </strong>
          </div>
          <div className="flex gap-2.5">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 sm:flex-initial">
              Batal
            </button>
            <button type="button" onClick={handleSave} className="btn-primary flex-1 sm:flex-initial">
              <Save className="w-4 h-4" />
              Simpan latihan
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Equipment header & PR summary */}
        <div className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-4 p-4 rounded-2xl bg-[#FAF9F5] border border-[#E4E1D6]">
          <div className="h-24 sm:h-28 rounded-xl bg-[#EAF2EE] flex items-center justify-center p-2">
            <MachineIllustration illustrationKey={exercise.illustrationKey} />
          </div>
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EAF2EE] text-[#285B59] text-sm font-medium">
              <Clock className="w-4 h-4 shrink-0" />
              <span>Terakhir: {snapshot.lastSummary}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-white border border-[#E4E1D6]">
                <div className="text-[11px] text-[#55666C] flex items-center gap-1">
                  <Trophy className="w-3 h-3 text-[#285B59]" /> Max Weight
                </div>
                <div className="text-sm font-bold text-[#24343A] mt-0.5">
                  {snapshot.maxWeightKg > 0 ? formatWeight(snapshot.maxWeightKg, unit) : '—'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-[#E4E1D6]">
                <div className="text-[11px] text-[#55666C]">Volume PR</div>
                <div className="text-sm font-bold text-[#24343A] mt-0.5">
                  {snapshot.maxVolumeKg > 0
                    ? `${Math.round(kgToDisplay(snapshot.maxVolumeKg, unit)).toLocaleString('id-ID')} ${unit}`
                    : '—'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-[#E4E1D6]">
                <div className="text-[11px] text-[#55666C]">Estimasi 1RM*</div>
                <div className="text-sm font-bold text-[#24343A] mt-0.5">
                  {snapshot.bestEst1RMKg > 0 ? formatWeight(snapshot.bestEst1RMKg, unit) : '—'}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[#55666C] leading-snug">
              *Estimasi 1RM adalah perkiraan hitungan, bukan hasil tes maksimal. Angka beban mesin bisa berbeda antar-gym.
            </p>
          </div>
        </div>

        {/* Inline validation error */}
        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FBECEC] border border-[#ECCBCB] text-[#8E3030] text-sm font-medium">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Set input rows */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#24343A]">Catat set hari ini</h3>
            <span className="text-xs font-semibold text-[#55666C]">Satuan: {unit}</span>
          </div>

          <div className="space-y-2.5">
            {rows.map((row, idx) => (
              <div
                key={row.localId}
                className={`p-3 rounded-2xl border transition-colors ${
                  row.completed
                    ? 'bg-white border-[#D6DFDA]'
                    : 'bg-[#FAF9F5] border-[#E4E1D6] opacity-85'
                }`}
              >
                <div className="grid grid-cols-12 gap-2.5 items-end">
                  <div className="col-span-12 sm:col-span-2 flex sm:flex-col items-center sm:items-start justify-between sm:justify-center pb-0 sm:pb-2">
                    <span className="text-xs font-bold tracking-wide text-[#285B59] uppercase">
                      Set {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSetRow(row.localId)}
                      className="sm:hidden inline-flex items-center gap-1 text-xs text-[#8E3030] font-medium px-2 py-1 rounded-lg hover:bg-[#FBECEC] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>

                  <div className="col-span-5 sm:col-span-4">
                    <label className="block text-xs font-medium text-[#55666C] mb-1">
                      Beban ({unit})
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      inputMode="decimal"
                      value={row.weight}
                      onChange={(e) => updateRow(row.localId, { weight: e.target.value })}
                      className="input-calm !min-h-[44px]"
                      placeholder="0"
                    />
                  </div>

                  <div className="col-span-4 sm:col-span-3">
                    <label className="block text-xs font-medium text-[#55666C] mb-1">
                      Reps
                    </label>
                    <input
                      type="number"
                      step="1"
                      inputMode="numeric"
                      value={row.reps}
                      onChange={(e) => updateRow(row.localId, { reps: e.target.value })}
                      className="input-calm !min-h-[44px]"
                      placeholder="10"
                    />
                  </div>

                  <div className="col-span-3 sm:col-span-3 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateRow(row.localId, { completed: !row.completed })}
                      className={`min-h-[44px] px-2.5 sm:px-3 rounded-xl border font-semibold text-xs inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                        row.completed
                          ? 'bg-[#EAF2EE] border-[#A9C4B5] text-[#285B59]'
                          : 'bg-white border-[#D9D5C9] text-[#55666C]'
                      }`}
                      aria-label={`Tandai set ${idx + 1} selesai`}
                    >
                      <Check className="w-4 h-4" />
                      <span className="hidden sm:inline">{row.completed ? 'Selesai' : 'Tunda'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSetRow(row.localId)}
                      className="hidden sm:inline-flex min-h-[44px] w-10 items-center justify-center rounded-xl text-[#8E3030] hover:bg-[#FBECEC] cursor-pointer"
                      aria-label={`Hapus set ${idx + 1}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button type="button" onClick={addSetRow} className="btn-secondary w-full">
            <Plus className="w-4 h-4" />
            Tambah baris set
          </button>
        </div>

        {/* Optional rest timer */}
        <div className="p-4 rounded-2xl bg-[#F8EEDC]/55 border border-[#EADBBF]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-[#7A5416]">Timer istirahat (opsional)</div>
              <div className="text-xs text-[#7A5416]/80">
                {timerRemaining > 0
                  ? `Sisa waktu: ${Math.floor(timerRemaining / 60)}:${String(timerRemaining % 60).padStart(2, '0')}`
                  : `Pilih durasi cepat (bawaan ${restSeconds} detik)`}
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => startRestTimer(sec)}
                  className="min-h-[38px] px-3 rounded-xl bg-white border border-[#E4D1AE] text-xs font-semibold text-[#7A5416] hover:bg-[#F8EEDC] cursor-pointer"
                >
                  {sec} dtk
                </button>
              ))}
              {timerRemaining > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setTimerRunning((v) => !v)}
                    className="min-h-[38px] px-2.5 rounded-xl bg-[#285B59] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {timerRunning ? 'Jeda' : 'Lanjut'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerRemaining(0);
                    }}
                    className="min-h-[38px] px-2.5 rounded-xl bg-white border border-[#E4D1AE] text-[#7A5416] text-xs inline-flex items-center cursor-pointer"
                    aria-label="Reset timer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Date, time, duration, note */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#55666C] mb-1">Tanggal</label>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setIsDirty(true);
              }}
              className="input-calm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#55666C] mb-1">Waktu</label>
            <input
              type="time"
              value={time}
              onChange={(e) => {
                setTime(e.target.value);
                setIsDirty(true);
              }}
              className="input-calm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#55666C] mb-1">Durasi (menit)</label>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={duration}
              onChange={(e) => {
                setDuration(e.target.value);
                setIsDirty(true);
                setErrorMsg(null);
              }}
              className="input-calm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#55666C] mb-1">
            Catatan latihan (opsional)
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setIsDirty(true);
            }}
            placeholder="Misalnya: tempo lambat, terasa nyaman di bahu, naik beban minggu depan..."
            className="input-calm py-2.5 resize-none"
          />
        </div>
      </div>
    </Modal>
  );
}

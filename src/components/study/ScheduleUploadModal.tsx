import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  BellRing,
  Check,
  FileUp,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { CourseAlarmMode } from '../../types';
import { useApp } from '../../context/AppContext';
import { getDayName } from '../../utils/format';
import { formatReminderLead, requestNotificationPermissionIfNeeded } from '../../utils/courseAlarm';
import {
  extractTextFromScheduleFile,
  parseScheduleText,
  SAMPLE_SCHEDULE_TEXT,
  type ParsedCourseCandidate,
} from '../../utils/scheduleParser';
import { Modal } from '../ui/Modal';

interface ScheduleUploadModalProps {
  open: boolean;
  onClose: () => void;
}

const LEAD_PRESETS: { label: string; value: number; unit: 'menit' | 'jam' }[] = [
  { label: '15 menit', value: 15, unit: 'menit' },
  { label: '30 menit', value: 30, unit: 'menit' },
  { label: '1 jam', value: 1, unit: 'jam' },
  { label: '2 jam', value: 2, unit: 'jam' },
];

export function ScheduleUploadModal({ open, onClose }: ScheduleUploadModalProps) {
  const { addCoursesBatch, notify } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<'upload' | 'review'>('upload');
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [candidates, setCandidates] = useState<ParsedCourseCandidate[]>([]);

  // Alarm confirmation settings
  const [alarmMode, setAlarmMode] = useState<CourseAlarmMode>('silent');
  const [leadValue, setLeadValue] = useState('30');
  const [leadUnit, setLeadUnit] = useState<'menit' | 'jam'>('menit');

  const isDirty = rawText.trim().length > 0 || candidates.length > 0;

  const resetAndClose = () => {
    setStep('upload');
    setRawText('');
    setFileName(null);
    setProcessing(false);
    setProgressLabel('');
    setProgressPct(0);
    setError(null);
    setCandidates([]);
    setAlarmMode('silent');
    setLeadValue('30');
    setLeadUnit('menit');
    onClose();
  };

  const runDetection = (text: string) => {
    const parsed = parseScheduleText(text);
    if (parsed.length === 0) {
      setError(
        'Belum ada mata kuliah dan jam yang terdeteksi. Pastikan teks memuat minimal jam kuliah (mis. 08:00 - 09:40), atau coba tombol "Coba contoh jadwal".'
      );
      return;
    }
    setError(null);
    setCandidates(parsed);
    setStep('review');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setFileName(file.name);
    setProcessing(true);
    setProgressLabel('Menyiapkan file jadwal...');
    setProgressPct(10);

    try {
      const extracted = await extractTextFromScheduleFile(file, (label, pct) => {
        setProgressLabel(label);
        setProgressPct(pct);
      });
      setRawText(extracted);
      const parsed = parseScheduleText(extracted);
      if (parsed.length > 0) {
        setCandidates(parsed);
        setStep('review');
      } else {
        setError(
          'Teks berhasil dibaca, tetapi format jadwal belum terdeteksi otomatis. Silakan periksa teks di bawah lalu tekan "Deteksi jadwal".'
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file jadwal.');
    } finally {
      setProcessing(false);
      e.target.value = '';
    }
  };

  const updateCandidate = (id: string, patch: Partial<ParsedCourseCandidate>) => {
    setCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const addEmptyRow = () => {
    setCandidates((prev) => [
      ...prev,
      {
        id: `manual_${Date.now()}`,
        selected: true,
        name: '',
        lecturer: '',
        dayOfWeek: 1,
        startTime: '08:00',
        endTime: '09:40',
        location: '-',
      },
    ]);
  };

  const removeRow = (id: string) => {
    setCandidates((prev) => prev.filter((c) => c.id !== id));
  };

  const computedReminderMinutes = () => {
    const num = Math.max(0, Number(leadValue) || 0);
    return Math.round(leadUnit === 'jam' ? num * 60 : num);
  };

  const selectedCount = candidates.filter((c) => c.selected && c.name.trim().length > 0).length;

  const handleConfirmSave = async () => {
    const chosen = candidates.filter((c) => c.selected && c.name.trim().length > 0);
    if (chosen.length === 0) {
      setError('Pilih minimal satu mata kuliah dengan nama yang terisi.');
      return;
    }

    const reminderMinutes = computedReminderMinutes();
    if (alarmMode !== 'off' && (Number.isNaN(Number(leadValue)) || Number(leadValue) < 0)) {
      setError('Waktu pengingat sebelum kuliah tidak boleh bernilai negatif.');
      return;
    }

    if (alarmMode !== 'off') {
      const perm = await requestNotificationPermissionIfNeeded();
      if (perm === 'denied') {
        notify('Izin notifikasi browser ditolak — pengingat tetap muncul di dalam aplikasi.', 'calm');
      }
    }

    addCoursesBatch(
      chosen.map((c) => ({
        name: c.name.trim(),
        lecturer: c.lecturer.trim() || '-',
        dayOfWeek: c.dayOfWeek,
        startTime: c.startTime,
        endTime: c.endTime,
        location: c.location.trim() || '-',
        reminderMinutes,
        alarmMode,
      }))
    );

    resetAndClose();
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      isDirty={isDirty}
      size="xl"
      title={step === 'upload' ? 'Unggah jadwal kuliah' : 'Periksa jadwal & konfirmasi alarm'}
      subtitle={
        step === 'upload'
          ? 'Unggah screenshot KRS, file PDF, CSV/TXT, atau tempel teks jadwal. Sistem akan mendeteksi mata kuliah, dosen, dan jam otomatis.'
          : 'Pastikan data hasil deteksi sudah benar, lalu pilih mode alarm yang paling nyaman untukmu.'
      }
      footer={
        step === 'upload' ? (
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <button type="button" onClick={resetAndClose} className="btn-secondary">
              Batal
            </button>
            <button
              type="button"
              disabled={processing || !rawText.trim()}
              onClick={() => runDetection(rawText)}
              className="btn-primary"
            >
              <Sparkles className="w-4 h-4" />
              Deteksi jadwal
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep('upload');
              }}
              className="btn-secondary"
            >
              Kembali
            </button>
            <div className="flex gap-2.5">
              <button type="button" onClick={resetAndClose} className="btn-ghost">
                Batal
              </button>
              <button
                type="button"
                disabled={selectedCount === 0}
                onClick={handleConfirmSave}
                className="btn-primary flex-1 sm:flex-initial"
              >
                <Check className="w-4 h-4" />
                Simpan {selectedCount} jadwal
              </button>
            </div>
          </div>
        )
      }
    >
      {error && (
        <div className="mb-4 flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FBECEC] border border-[#ECCBCB] text-[#8E3030] text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {step === 'upload' ? (
        <div className="space-y-5">
          {/* File Drop Zone */}
          <div className="p-6 rounded-3xl border-2 border-dashed border-[#C9DBD1] bg-[#EAF2EE]/55 text-center space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.csv,.tsv,.txt"
              className="hidden"
              onChange={handleFileChange}
            />
            <div className="w-12 h-12 rounded-2xl bg-white border border-[#CFE0D5] text-[#285B59] flex items-center justify-center mx-auto">
              <FileUp className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#24343A]">
                {fileName ? `File dipilih: ${fileName}` : 'Pilih file jadwal kuliah'}
              </h3>
              <p className="text-xs text-[#55666C] mt-1">
                Mendukung Gambar/Screenshot (PNG, JPG, WebP via OCR), PDF, CSV, dan TXT.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => fileInputRef.current?.click()}
                className="btn-primary"
              >
                <FileUp className="w-4 h-4" />
                Unggah file jadwal
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => {
                  setRawText(SAMPLE_SCHEDULE_TEXT);
                  setError(null);
                  runDetection(SAMPLE_SCHEDULE_TEXT);
                }}
                className="btn-secondary"
              >
                <Sparkles className="w-4 h-4 text-[#285B59]" />
                Coba contoh jadwal
              </button>
            </div>

            {processing && (
              <div className="max-w-sm mx-auto pt-2 space-y-1.5">
                <div className="flex justify-between text-xs font-medium text-[#285B59]">
                  <span>{progressLabel}</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-white overflow-hidden border border-[#CFE0D5]">
                  <div
                    className="h-full bg-[#285B59] rounded-full transition-all duration-200"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Paste text option */}
          <div className="space-y-2">
            <label htmlFor="schedule-paste-text" className="block text-sm font-bold text-[#24343A]">
              Atau tempel teks jadwal kuliah di sini
            </label>
            <textarea
              id="schedule-paste-text"
              rows={5}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setError(null);
              }}
              placeholder={'Contoh:\nSenin\n08:00 - 09:40 | Pemrograman Web | Dr. Budi Santoso, M.Kom | Lab 1\n10:00 - 11:40 | Basis Data | Ibu Sari Dewi, M.T. | R.302'}
              className="input-calm py-3 text-sm font-mono leading-relaxed"
            />
            <p className="text-xs text-[#55666C]">
              Seluruh pembacaan file (PDF & OCR gambar) diproses langsung di perangkatmu untuk menjaga privasi.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Detected course cards */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#24343A]">
                Hasil deteksi ({candidates.length} jadwal)
              </h3>
              <button type="button" onClick={addEmptyRow} className="btn-secondary !min-h-[38px] text-xs">
                <Plus className="w-3.5 h-3.5" /> Tambah baris
              </button>
            </div>

            <div className="space-y-3">
              {candidates.map((c) => (
                <div
                  key={c.id}
                  className={`p-4 rounded-2xl border transition-opacity ${
                    c.selected
                      ? 'bg-[#FAF9F5] border-[#D8D4C7]'
                      : 'bg-[#FAF9F5]/50 border-[#E4E1D6] opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={c.selected}
                      onChange={(e) => updateCandidate(c.id, { selected: e.target.checked })}
                      className="w-5 h-5 mt-1 accent-[#285B59] shrink-0 cursor-pointer"
                      aria-label={`Pilih ${c.name || 'jadwal'}`}
                    />
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block text-[11px] font-semibold text-[#55666C] mb-0.5">
                          Mata Kuliah
                        </label>
                        <input
                          type="text"
                          value={c.name}
                          onChange={(e) => updateCandidate(c.id, { name: e.target.value })}
                          className="input-calm !min-h-[40px] text-sm font-semibold"
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block text-[11px] font-semibold text-[#55666C] mb-0.5">
                          Dosen
                        </label>
                        <input
                          type="text"
                          value={c.lecturer}
                          onChange={(e) => updateCandidate(c.id, { lecturer: e.target.value })}
                          className="input-calm !min-h-[40px] text-sm"
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#55666C] mb-0.5">
                          Hari
                        </label>
                        <select
                          value={c.dayOfWeek}
                          onChange={(e) => updateCandidate(c.id, { dayOfWeek: Number(e.target.value) })}
                          className="input-calm !min-h-[40px] text-sm"
                        >
                          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                            <option key={d} value={d}>
                              {getDayName(d)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#55666C] mb-0.5">
                          Mulai
                        </label>
                        <input
                          type="time"
                          value={c.startTime}
                          onChange={(e) => updateCandidate(c.id, { startTime: e.target.value })}
                          className="input-calm !min-h-[40px] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#55666C] mb-0.5">
                          Selesai
                        </label>
                        <input
                          type="time"
                          value={c.endTime}
                          onChange={(e) => updateCandidate(c.id, { endTime: e.target.value })}
                          className="input-calm !min-h-[40px] text-sm"
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#55666C] mb-0.5">
                          Lokasi / Ruang
                        </label>
                        <input
                          type="text"
                          value={c.location}
                          onChange={(e) => updateCandidate(c.id, { location: e.target.value })}
                          className="input-calm !min-h-[40px] text-sm"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRow(c.id)}
                      className="btn-ghost !min-h-[36px] !px-2 text-[#8E3030] shrink-0"
                      aria-label="Hapus baris"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Alarm Confirmation Section */}
          <div className="p-5 rounded-3xl bg-[#F8EEDC]/65 border border-[#EAD6B3] space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#24343A]">
                Apakah jadwal ini ingin dijadikan alarm?
              </h3>
              <p className="text-xs text-[#55666C] mt-0.5">
                Pilih apakah pengingat kuliah hanya muncul sebagai notifikasi tanpa suara, atau dengan bunyi alarm lembut.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    id: 'silent',
                    title: 'Alarm tanpa suara',
                    desc: 'Hanya muncul di notifikasi & pusat pengingat, tanpa bunyi.',
                    icon: <Bell className="w-5 h-5 text-[#294A60]" />,
                  },
                  {
                    id: 'sound',
                    title: 'Alarm dengan suara',
                    desc: 'Tampil sebagai pengingat disertai bunyi chime lembut.',
                    icon: <BellRing className="w-5 h-5 text-[#7A5416]" />,
                  },
                  {
                    id: 'off',
                    title: 'Tidak perlu alarm',
                    desc: 'Hanya simpan ke daftar jadwal kuliah tanpa pengingat otomatis.',
                    icon: <BellOff className="w-5 h-5 text-[#55666C]" />,
                  },
                ] as { id: CourseAlarmMode; title: string; desc: string; icon: React.ReactNode }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAlarmMode(opt.id)}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                    alarmMode === opt.id
                      ? 'bg-white border-[#285B59] ring-2 ring-[#285B59]/15'
                      : 'bg-white/65 border-[#E4D1AE] hover:bg-white'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">{opt.icon}</div>
                  <div>
                    <div className="text-sm font-bold text-[#24343A]">{opt.title}</div>
                    <div className="text-[11px] text-[#55666C] mt-0.5 leading-snug">{opt.desc}</div>
                  </div>
                </button>
              ))}
            </div>

            {alarmMode !== 'off' && (
              <div className="pt-2 border-t border-[#EAD6B3] space-y-3">
                <div className="text-sm font-bold text-[#24343A]">
                  Nyalakan alarm berapa menit / jam sebelum kuliah dimulai?
                </div>
                <div className="flex flex-wrap gap-2">
                  {LEAD_PRESETS.map((p) => {
                    const isActive = Number(leadValue) === p.value && leadUnit === p.unit;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setLeadValue(String(p.value));
                          setLeadUnit(p.unit);
                        }}
                        className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                          isActive
                            ? 'bg-[#285B59] text-white border-[#285B59]'
                            : 'bg-white text-[#24343A] border-[#DFDCD0] hover:bg-[#FAF9F5]'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    value={leadValue}
                    onChange={(e) => setLeadValue(e.target.value)}
                    className="input-calm w-28 !min-h-[42px] bg-white"
                    aria-label="Waktu sebelum kuliah"
                  />
                  <select
                    value={leadUnit}
                    onChange={(e) => setLeadUnit(e.target.value as 'menit' | 'jam')}
                    className="input-calm w-32 !min-h-[42px] bg-white"
                    aria-label="Satuan waktu alarm"
                  >
                    <option value="menit">menit</option>
                    <option value="jam">jam</option>
                  </select>
                  <span className="text-xs text-[#55666C]">
                    sebelum kuliah dimulai (aktif{' '}
                    <strong className="text-[#285B59]">
                      {formatReminderLead(computedReminderMinutes())}
                    </strong>
                    )
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

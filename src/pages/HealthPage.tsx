import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Droplets,
  Dumbbell,
  Info,
  Moon,
  Plus,
  Scale,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateShort, formatNumber, offsetDateISO, toLocalDateISO } from '../utils/format';
import { BarChart } from '../components/charts/BarChart';
import { LineChart } from '../components/charts/LineChart';
import { Modal } from '../components/ui/Modal';

export function HealthPage() {
  const {
    state,
    setView,
    addWaterLog,
    addSleepLog,
    addBodyMetric,
    upsertManualActivity,
  } = useApp();

  const today = toLocalDateISO();
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [customWater, setCustomWater] = useState('300');

  const [sleepModal, setSleepModal] = useState(false);
  const [sleepDate, setSleepDate] = useState(today);
  const [sleepHours, setSleepHours] = useState('7.5');
  const [sleepQuality, setSleepQuality] = useState<'nyenyak' | 'cukup' | 'kurang'>('nyenyak');
  const [sleepNote, setSleepNote] = useState('');

  const [bodyModal, setBodyModal] = useState(false);
  const [bodyWeight, setBodyWeight] = useState('58.5');
  const [bodyWaist, setBodyWaist] = useState('');
  const [bodyChest, setBodyChest] = useState('');
  const [bodyNote, setBodyNote] = useState('');

  const [actModal, setActModal] = useState(false);
  const [stepsInput, setStepsInput] = useState('5000');
  const [actMinsInput, setActMinsInput] = useState('30');

  const summary = useMemo(() => {
    const waterToday = state.waterLogs
      .filter((w) => w.date === today)
      .reduce((s, w) => s + w.amountMl, 0);
    const latestSleep = state.sleepLogs
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    const latestBody = state.bodyMetrics
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    const todayManual = state.activityLogs.find((a) => a.date === today && a.source === 'manual');
    const todayGymMins = state.activityLogs
      .filter((a) => a.date === today && a.source === 'gym')
      .reduce((s, a) => s + a.minutes, 0);

    const daysCount = range === '7d' ? 7 : 30;
    const dates: string[] = [];
    for (let i = daysCount - 1; i >= 0; i--) dates.push(offsetDateISO(-i));

    const waterChart = dates.map((d) => ({
      label: d,
      value: state.waterLogs.filter((w) => w.date === d).reduce((s, w) => s + w.amountMl, 0),
    }));

    const sleepChart = state.sleepLogs
      .filter((s) => s.date >= offsetDateISO(-(daysCount - 1)))
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((s) => ({ label: s.date, value: s.hours, detail: s.quality }));

    const weightChart = state.bodyMetrics
      .filter((b) => range === '7d' ? b.date >= offsetDateISO(-14) : true)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((b) => ({ label: b.date, value: b.weightKg }));

    return {
      waterToday,
      waterPct: Math.min(100, Math.round((waterToday / Math.max(1, state.profile.waterTargetMl)) * 100)),
      latestSleep,
      latestBody,
      todaySteps: todayManual?.steps ?? 0,
      todayActiveMins: (todayManual?.minutes ?? 0) + todayGymMins,
      todayGymMins,
      waterChart: range === '7d' ? waterChart : waterChart.slice(-14),
      sleepChart,
      weightChart,
    };
  }, [state, today, range]);

  const handleSaveSleep = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(sleepHours);
    if (Number.isNaN(h) || h <= 0 || h > 24) return;
    addSleepLog({ date: sleepDate, hours: h, quality: sleepQuality, note: sleepNote.trim() });
    setSleepNote('');
    setSleepModal(false);
  };

  const handleSaveBody = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(bodyWeight);
    if (Number.isNaN(w) || w <= 0) return;
    addBodyMetric({
      date: today,
      weightKg: w,
      waistCm: bodyWaist ? Number(bodyWaist) : undefined,
      chestCm: bodyChest ? Number(bodyChest) : undefined,
      note: bodyNote.trim(),
    });
    setBodyNote('');
    setBodyModal(false);
  };

  const handleSaveAct = (e: React.FormEvent) => {
    e.preventDefault();
    upsertManualActivity(today, Math.max(0, Number(stepsInput) || 0), Math.max(0, Number(actMinsInput) || 0));
    setActModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => setView('beranda')}
            className="btn-ghost !min-h-[36px] !px-0 mb-1 text-xs font-semibold text-[#285B59]"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#24343A]">Kesehatan</h1>
          <p className="text-sm text-[#55666C]">Catatan air minum, tidur, berat badan, dan aktivitas harian.</p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-[#ECE9DF]">
          <button
            type="button"
            onClick={() => setRange('7d')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
              range === '7d' ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C]'
            }`}
          >
            7 Hari
          </button>
          <button
            type="button"
            onClick={() => setRange('30d')}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
              range === '30d' ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C]'
            }`}
          >
            30 Hari
          </button>
        </div>
      </div>

      {/* Gentle non-medical note */}
      <div className="p-3.5 rounded-2xl bg-[#E8EFF4]/75 border border-[#CDDCE6] text-xs text-[#294A60] flex items-start gap-2.5">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>Data ini adalah catatan pribadi untuk membantumu mengenali rutinitas, bukan diagnosis medis.</span>
      </div>

      {/* 4 soft summary cards matching PDF page 9 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* Water */}
        <div className="p-5 rounded-3xl bg-[#E8EFF4] border border-[#CDDCE6] flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-[#294A60]">
              <span className="text-sm font-bold">Air minum</span>
              <Droplets className="w-5 h-5" />
            </div>
            <div className="text-lg font-bold text-[#24343A] mt-2 whitespace-nowrap">
              {formatNumber(summary.waterToday)} / {formatNumber(state.profile.waterTargetMl)} ml
            </div>
            <div className="mt-2 h-2.5 rounded-full bg-white/80 overflow-hidden">
              <div className="h-full rounded-full bg-[#285B59]" style={{ width: `${summary.waterPct}%` }} />
            </div>
          </div>
          <div className="flex gap-1.5">
            <button type="button" onClick={() => addWaterLog(250)} className="flex-1 min-h-[38px] px-2.5 rounded-xl bg-white text-xs font-semibold text-[#285B59] border border-[#CDDCE6] cursor-pointer hover:bg-[#F7F6F1] whitespace-nowrap">
              +250 ml
            </button>
            <button type="button" onClick={() => addWaterLog(500)} className="flex-1 min-h-[38px] px-2.5 rounded-xl bg-white text-xs font-semibold text-[#285B59] border border-[#CDDCE6] cursor-pointer hover:bg-[#F7F6F1] whitespace-nowrap">
              +500 ml
            </button>
          </div>
        </div>

        {/* Sleep */}
        <div className="p-5 rounded-3xl bg-[#EFEBF3] border border-[#DCD2E6] flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-[#4F3D63]">
              <span className="text-sm font-bold">Tidur</span>
              <Moon className="w-5 h-5" />
            </div>
            <div className="text-lg font-bold text-[#24343A] mt-2">
              {summary.latestSleep ? `${formatNumber(summary.latestSleep.hours, 1)} jam` : 'Belum dicatat'}
            </div>
            <div className="text-xs text-[#55666C] mt-1">
              {summary.latestSleep
                ? `${formatDateShort(summary.latestSleep.date)} • Kualitas ${summary.latestSleep.quality}`
                : 'Catat durasi istirahat malam'}
            </div>
          </div>
          <button type="button" onClick={() => setSleepModal(true)} className="btn-secondary !min-h-[38px] text-xs w-full">
            <Plus className="w-3.5 h-3.5" /> Catat tidur
          </button>
        </div>

        {/* Body weight */}
        <div className="p-5 rounded-3xl bg-[#EAF2EE] border border-[#CBE0D5] flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-[#285B59]">
              <span className="text-sm font-bold">Berat badan</span>
              <Scale className="w-5 h-5" />
            </div>
            <div className="text-lg font-bold text-[#24343A] mt-2">
              {summary.latestBody ? `${formatNumber(summary.latestBody.weightKg, 1)} kg` : 'Belum dicatat'}
            </div>
            <div className="text-xs text-[#55666C] mt-1">
              {summary.latestBody?.waistCm
                ? `Lingkar pinggang: ${summary.latestBody.waistCm} cm`
                : 'Catat pengukuran berkala'}
            </div>
          </div>
          <button type="button" onClick={() => setBodyModal(true)} className="btn-secondary !min-h-[38px] text-xs w-full">
            <Plus className="w-3.5 h-3.5" /> Catat berat
          </button>
        </div>

        {/* Activity */}
        <div className="p-5 rounded-3xl bg-[#F8EEDC] border border-[#EAD8B7] flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-[#7A5416]">
              <span className="text-sm font-bold">Aktivitas</span>
              <Activity className="w-5 h-5" />
            </div>
            <div className="text-lg font-bold text-[#24343A] mt-2">
              {formatNumber(summary.todaySteps)} langkah
            </div>
            <div className="text-xs text-[#55666C] mt-1 flex items-center gap-1.5 flex-wrap">
              <span>{summary.todayActiveMins} menit aktif</span>
              {summary.todayGymMins > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/75 text-[#285B59] font-semibold">
                  <Dumbbell className="w-3 h-3" /> {summary.todayGymMins}m gym
                </span>
              )}
            </div>
          </div>
          <button type="button" onClick={() => setActModal(true)} className="btn-secondary !min-h-[38px] text-xs w-full">
            <Plus className="w-3.5 h-3.5" /> Perbarui langkah
          </button>
        </div>
      </div>

      {/* Custom water input */}
      <div className="card-calm p-4 flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold text-[#24343A]">Tambah air minum khusus:</span>
        <input
          type="number"
          min="1"
          inputMode="numeric"
          value={customWater}
          onChange={(e) => setCustomWater(e.target.value)}
          className="input-calm !w-28 !min-h-[40px]"
        />
        <span className="text-xs text-[#55666C]">ml</span>
        <button
          type="button"
          onClick={() => {
            const val = Number(customWater);
            if (val > 0) addWaterLog(Math.round(val));
          }}
          className="btn-primary !min-h-[40px] text-xs"
        >
          Tambah
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <BarChart
          title="Konsumsi air minum harian"
          unit="ml"
          dateRangeLabel={range === '7d' ? '7 hari terakhir' : '14 hari terakhir'}
          data={summary.waterChart}
          barColor="#A9C4B5"
        />
        <LineChart
          title="Durasi tidur"
          unit="jam"
          dateRangeLabel={range === '7d' ? '7 hari terakhir' : '30 hari terakhir'}
          data={summary.sleepChart}
          decimals={1}
          strokeColor="#4F3D63"
        />
      </div>

      <LineChart
        title="Perkembangan berat badan"
        unit="kg"
        dateRangeLabel={range === '7d' ? '2 minggu terakhir' : 'Semua catatan tersimpan'}
        data={summary.weightChart}
        decimals={1}
      />

      {/* Modals */}
      <Modal open={sleepModal} onClose={() => setSleepModal(false)} title="Catat waktu tidur">
        <form onSubmit={handleSaveSleep} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">Tanggal bangun</label>
              <input type="date" value={sleepDate} onChange={(e) => setSleepDate(e.target.value)} className="input-calm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Durasi (jam)</label>
              <input type="number" step="0.1" min="0.5" max="24" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} className="input-calm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Kualitas tidur</label>
            <select value={sleepQuality} onChange={(e) => setSleepQuality(e.target.value as 'nyenyak' | 'cukup' | 'kurang')} className="input-calm">
              <option value="nyenyak">Nyenyak</option>
              <option value="cukup">Cukup</option>
              <option value="kurang">Kurang nyenyak</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Catatan (opsional)</label>
            <input type="text" value={sleepNote} onChange={(e) => setSleepNote(e.target.value)} className="input-calm" />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setSleepModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan catatan</button>
          </div>
        </form>
      </Modal>

      <Modal open={bodyModal} onClose={() => setBodyModal(false)} title="Catat pengukuran tubuh">
        <form onSubmit={handleSaveBody} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Berat badan (kg)</label>
            <input type="number" step="0.1" min="1" value={bodyWeight} onChange={(e) => setBodyWeight(e.target.value)} className="input-calm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">Lingkar pinggang (cm)</label>
              <input type="number" step="0.5" value={bodyWaist} onChange={(e) => setBodyWaist(e.target.value)} className="input-calm" placeholder="Opsional" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Lingkar dada (cm)</label>
              <input type="number" step="0.5" value={bodyChest} onChange={(e) => setBodyChest(e.target.value)} className="input-calm" placeholder="Opsional" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Catatan (opsional)</label>
            <input type="text" value={bodyNote} onChange={(e) => setBodyNote(e.target.value)} className="input-calm" />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setBodyModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan pengukuran</button>
          </div>
        </form>
      </Modal>

      <Modal open={actModal} onClose={() => setActModal(false)} title="Perbarui aktivitas harian">
        <form onSubmit={handleSaveAct} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Jumlah langkah hari ini</label>
            <input type="number" min="0" value={stepsInput} onChange={(e) => setStepsInput(e.target.value)} className="input-calm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Durasi jalan / gerak ringan (menit)</label>
            <input type="number" min="0" value={actMinsInput} onChange={(e) => setActMinsInput(e.target.value)} className="input-calm" />
          </div>
          <p className="text-xs text-[#55666C]">
            Sesi gym yang kamu simpan otomatis terhitung di total menit aktif tanpa menggandakan catatan.
          </p>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setActModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan aktivitas</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

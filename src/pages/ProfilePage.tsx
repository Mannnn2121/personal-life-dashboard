import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Lock,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import type { AppState, WeightUnit } from '../types';
import { useApp } from '../context/AppContext';
import { hashPin } from '../db/storage';
import {
  exportFinanceCSV,
  exportFullBackupJSON,
  exportGymCSV,
  exportHealthCSV,
  openPrintableReport,
} from '../utils/export';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Badge } from '../components/ui/Badge';

export function ProfilePage() {
  const {
    state,
    updateProfile,
    replaceAllState,
    resetToSeedData,
    resetToEmptyData,
    setUnlockedPin,
    notify,
  } = useApp();

  const [name, setName] = useState(state.profile.name);
  const [waterTarget, setWaterTarget] = useState(String(state.profile.waterTargetMl));
  const [newPin, setNewPin] = useState('');

  useEffect(() => {
    setName(state.profile.name);
    setWaterTarget(String(state.profile.waterTargetMl));
  }, [state.profile.name, state.profile.waterTargetMl]);
  const [confirmMode, setConfirmMode] = useState<'seed' | 'empty' | 'removePin' | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateProfile({
      name: name.trim(),
      waterTargetMl: Math.max(500, Number(waterTarget) || 2000),
    });
    notify('Profil berhasil diperbarui', 'success');
  };

  const handleUnitChange = (unit: WeightUnit) => {
    updateProfile({ weightUnit: unit });
    notify(`Satuan beban diubah ke ${unit}`, 'success');
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.trim().length < 4) {
      notify('PIN minimal 4 karakter/angka.', 'warn');
      return;
    }
    const hashed = await hashPin(newPin.trim());
    updateProfile({ pinHash: hashed });
    setUnlockedPin(newPin.trim());
    setNewPin('');
    notify('PIN keamanan aktif & dokumen terproteksi siap digunakan.', 'success');
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (!parsed || parsed.version !== 1 || !parsed.profile || !Array.isArray(parsed.exercises)) {
          notify('File cadangan tidak dikenali atau versinya tidak cocok.', 'warn');
          return;
        }
        replaceAllState(parsed);
        setName(parsed.profile.name);
        setWaterTarget(String(parsed.profile.waterTargetMl));
        notify('Data cadangan berhasil dipulihkan!', 'success');
      } catch {
        notify('Gagal membaca file JSON cadangan.', 'warn');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#24343A]">Profil & Pengaturan</h1>
        <p className="text-sm text-[#55666C] mt-0.5">
          Semua data pribadimu disimpan secara lokal di perangkat ini secara default (offline-first).
        </p>
      </div>

      {/* Profile info */}
      <form onSubmit={handleSaveProfile} className="card-calm p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF2EE] text-[#285B59] flex items-center justify-center shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#24343A]">Identitas & Preferensi</h2>
            <p className="text-xs text-[#55666C]">Digunakan untuk sapaan di Beranda dan target harian.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-sm font-semibold mb-1">Nama panggilan</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-calm" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Target air minum harian (ml)</label>
            <input type="number" min="500" step="100" value={waterTarget} onChange={(e) => setWaterTarget(e.target.value)} className="input-calm" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[#24343A]">Satuan beban Gym:</span>
            <div className="inline-flex p-1 rounded-xl bg-[#ECE9DF]">
              {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => handleUnitChange(u)}
                  className={`min-h-[36px] px-4 rounded-lg text-xs font-bold uppercase cursor-pointer ${
                    state.profile.weightUnit === u ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C]'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="btn-primary">
            <Save className="w-4 h-4" /> Simpan profil
          </button>
        </div>
      </form>

      {/* Security PIN */}
      <section className="card-calm p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#F8EEDC] text-[#7A5416] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#24343A]">Keamanan Dokumen Sensitif</h2>
              <p className="text-xs text-[#55666C]">Melindungi catatan terenkripsi (AES-GCM) di menu Dokumen.</p>
            </div>
          </div>
          <Badge tone={state.profile.pinHash ? 'sage' : 'neutral'}>
            {state.profile.pinHash ? 'PIN Aktif' : 'Belum diatur'}
          </Badge>
        </div>

        <form onSubmit={handleSetPin} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="password"
            inputMode="numeric"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value)}
            placeholder={state.profile.pinHash ? 'Masukkan PIN baru (min 4 karakter)' : 'Buat PIN (min 4 karakter)'}
            className="input-calm flex-1"
          />
          <button type="submit" className="btn-secondary shrink-0">
            <ShieldCheck className="w-4 h-4 text-[#285B59]" />
            {state.profile.pinHash ? 'Ubah PIN' : 'Aktifkan PIN'}
          </button>
          {state.profile.pinHash && (
            <button
              type="button"
              onClick={() => setConfirmMode('removePin')}
              className="btn-ghost text-[#8E3030] shrink-0"
            >
              Nonaktifkan
            </button>
          )}
        </form>
      </section>

      {/* Export & Backup */}
      <section className="card-calm p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#24343A]">Ekspor, Backup & Restore</h2>
          <p className="text-xs text-[#55666C] mt-0.5">
            Unduh salinan data kapan saja dalam format JSON, CSV, atau cetak sebagai PDF.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <button type="button" onClick={() => exportFullBackupJSON(state)} className="btn-primary justify-start">
            <Download className="w-4 h-4" /> Backup Lengkap (JSON)
          </button>
          <input ref={importRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportJSON} />
          <button type="button" onClick={() => importRef.current?.click()} className="btn-secondary justify-start">
            <Upload className="w-4 h-4 text-[#285B59]" /> Pulihkan Backup (JSON)
          </button>
          <button type="button" onClick={() => openPrintableReport(state)} className="btn-secondary justify-start">
            <Printer className="w-4 h-4 text-[#285B59]" /> Cetak Ringkasan (PDF)
          </button>
          <button type="button" onClick={() => exportFinanceCSV(state)} className="btn-secondary justify-start">
            <FileSpreadsheet className="w-4 h-4 text-[#7A5416]" /> Ekspor Keuangan (CSV)
          </button>
          <button type="button" onClick={() => exportGymCSV(state)} className="btn-secondary justify-start">
            <FileSpreadsheet className="w-4 h-4 text-[#285B59]" /> Ekspor Riwayat Gym (CSV)
          </button>
          <button type="button" onClick={() => exportHealthCSV(state)} className="btn-secondary justify-start">
            <FileSpreadsheet className="w-4 h-4 text-[#294A60]" /> Ekspor Kesehatan (CSV)
          </button>
        </div>
      </section>

      {/* Data Reset */}
      <section className="card-calm p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#24343A]">Kelola Data Contoh</h2>
          <p className="text-xs text-[#55666C] mt-0.5">
            Kamu bisa mengembalikan data ilustrasi awal atau mengosongkan semua catatan untuk mulai dari nol.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={() => setConfirmMode('seed')} className="btn-secondary">
            <RotateCcw className="w-4 h-4 text-[#285B59]" /> Reset ke data contoh
          </button>
          <button
            type="button"
            onClick={() => setConfirmMode('empty')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-[14px] bg-[#FBECEC] border border-[#ECCBCB] text-[#8E3030] font-semibold text-sm cursor-pointer hover:bg-[#F5DFDF]"
          >
            <Trash2 className="w-4 h-4" /> Kosongkan semua data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmMode === 'seed'}
        title="Kembalikan ke data contoh?"
        description="Semua perubahan saat ini akan diganti dengan data contoh bawaan Personal Life Dashboard."
        confirmLabel="Ya, reset"
        tone="warn"
        onCancel={() => setConfirmMode(null)}
        onConfirm={() => {
          resetToSeedData();
          setConfirmMode(null);
        }}
      />

      <ConfirmDialog
        open={confirmMode === 'empty'}
        title="Kosongkan semua data pribadi?"
        description="Semua transaksi, jadwal, riwayat gym, dokumen, dan kebiasaan akan dihapus (katalog alat gym bawaan tetap ada)."
        confirmLabel="Ya, kosongkan"
        tone="danger"
        onCancel={() => setConfirmMode(null)}
        onConfirm={() => {
          resetToEmptyData();
          setConfirmMode(null);
        }}
      />

      <ConfirmDialog
        open={confirmMode === 'removePin'}
        title="Nonaktifkan PIN?"
        description="PIN keamanan akan dihapus. Pastikan dokumen terenkripsi tidak lagi membutuhkannya."
        confirmLabel="Nonaktifkan"
        tone="warn"
        onCancel={() => setConfirmMode(null)}
        onConfirm={() => {
          updateProfile({ pinHash: undefined });
          setUnlockedPin(null);
          notify('PIN dinonaktifkan');
          setConfirmMode(null);
        }}
      />
    </div>
  );
}

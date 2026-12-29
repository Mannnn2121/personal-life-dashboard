import React, { useState } from 'react';
import { ArrowRight, AlertCircle, Lock, Sparkles } from 'lucide-react';
import type { WeightUnit } from '../types';
import { useApp } from '../context/AppContext';

export function OnboardingView() {
  const { completeOnboarding } = useApp();
  const [name, setName] = useState('');
  const [startMode, setStartMode] = useState<'seed' | 'empty'>('seed');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setError('Tuliskan nama panggilanmu terlebih dahulu agar sapaan terasa lebih personal.');
      return;
    }
    completeOnboarding({ name: cleaned, startMode, weightUnit });
  };

  return (
    <div className="min-h-screen bg-[#F7F6F1] text-[#24343A] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5 animate-modal">
        {/* Subtle brand mark */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-16 h-16 rounded-3xl bg-white border border-[#E4E1D6] shadow-sm flex items-center justify-center p-2.5">
            <img src="/icon.svg" alt="Personal Life Dashboard" className="w-full h-full rounded-xl" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#24343A] tracking-tight">
              Selamat datang
            </h1>
            <p className="text-sm text-[#55666C] leading-relaxed max-w-xs mx-auto">
              Satu ruang yang tenang untuk mengelola kuliah, keuangan, gym, kesehatan, dokumen, dan rutinitas harianmu.
            </p>
          </div>
        </div>

        {/* Calm onboarding card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-[#E4E1D6] shadow-sm p-6 sm:p-7 space-y-5"
          noValidate
        >
          <div>
            <label
              htmlFor="onboarding-name"
              className="block text-sm font-bold text-[#24343A] mb-1.5"
            >
              Siapa nama panggilanmu?
            </label>
            <input
              id="onboarding-name"
              type="text"
              autoFocus
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Masukkan namamu..."
              className={`input-calm text-base ${error ? '!border-[#8E3030]' : ''}`}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'onboarding-name-error' : undefined}
            />
            {error && (
              <p
                id="onboarding-name-error"
                className="mt-2 flex items-start gap-1.5 text-xs font-medium text-[#8E3030] bg-[#FBECEC] border border-[#ECCBCB] rounded-xl px-3 py-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </p>
            )}
          </div>

          {/* Starting data preference */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#55666C] uppercase tracking-wide">
              Tampilan awal data
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStartMode('seed')}
                className={`min-h-[52px] px-3.5 py-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                  startMode === 'seed'
                    ? 'bg-[#EAF2EE] border-[#285B59] text-[#24343A]'
                    : 'bg-[#FAF9F5] border-[#E4E1D6] text-[#55666C] hover:bg-[#F2F0E8]'
                }`}
              >
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#285B59] shrink-0" />
                  Sertakan data contoh
                </div>
                <div className="text-[11px] text-[#55666C] mt-0.5">Langsung terisi & bisa direset</div>
              </button>
              <button
                type="button"
                onClick={() => setStartMode('empty')}
                className={`min-h-[52px] px-3.5 py-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                  startMode === 'empty'
                    ? 'bg-[#EAF2EE] border-[#285B59] text-[#24343A]'
                    : 'bg-[#FAF9F5] border-[#E4E1D6] text-[#55666C] hover:bg-[#F2F0E8]'
                }`}
              >
                <div className="text-xs font-bold">Mulai kosong</div>
                <div className="text-[11px] text-[#55666C] mt-0.5">Bersih, siap diisi sendiri</div>
              </button>
            </div>
          </div>

          {/* Gym weight unit preference */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <div>
              <div className="text-xs font-semibold text-[#24343A]">Satuan beban gym</div>
              <div className="text-[11px] text-[#55666C]">Bisa diubah kapan saja di Profil.</div>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-[#ECE9DF] shrink-0">
              {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setWeightUnit(u)}
                  className={`min-h-[36px] px-4 rounded-lg text-xs font-bold uppercase cursor-pointer transition-colors ${
                    weightUnit === u ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C]'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn-primary w-full !min-h-[48px] text-base">
            <span>Mulai gunakan aplikasi</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Privacy reassurance */}
        <p className="text-xs text-[#55666C] text-center flex items-center justify-center gap-1.5 leading-relaxed px-2">
          <Lock className="w-3.5 h-3.5 text-[#285B59] shrink-0" />
          <span>Semua data disimpan secara lokal di perangkatmu (offline-first). Tanpa akun, tanpa login.</span>
        </p>
      </div>
    </div>
  );
}

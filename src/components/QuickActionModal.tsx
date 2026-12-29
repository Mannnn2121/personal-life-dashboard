import React, { useState } from 'react';
import { CheckSquare, Dumbbell, Wallet, Save } from 'lucide-react';
import type { ExpenseCategory, PaymentMethod, TransactionType } from '../types';
import { useApp } from '../context/AppContext';
import { toLocalDateISO } from '../utils/format';
import { Modal } from './ui/Modal';

export type QuickActionKind = 'task' | 'transaction' | null;

const CATEGORIES: ExpenseCategory[] = ['Makan', 'Transportasi', 'Kuliah', 'Hiburan', 'Belanja', 'Gym'];
const PAYMENTS: PaymentMethod[] = ['QRIS', 'Tunai', 'Transfer', 'E-Wallet', 'Kartu'];

export function QuickActionModal({
  kind,
  onClose,
}: {
  kind: QuickActionKind;
  onClose: () => void;
}) {
  const { addDailyTask, addTransaction } = useApp();

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDate, setTaskDate] = useState(toLocalDateISO());
  const [taskDuration, setTaskDuration] = useState('30');
  const [taskNote, setTaskNote] = useState('');

  // Transaction state
  const [txType, setTxType] = useState<TransactionType>('pengeluaran');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState<ExpenseCategory>('Makan');
  const [txDate, setTxDate] = useState(toLocalDateISO());
  const [txMethod, setTxMethod] = useState<PaymentMethod>('QRIS');
  const [txNote, setTxNote] = useState('');

  const [error, setError] = useState<string | null>(null);

  const resetAndClose = () => {
    setError(null);
    setTaskTitle('');
    setTaskNote('');
    setTxAmount('');
    setTxNote('');
    onClose();
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      setError('Tuliskan nama tugas atau aktivitas terlebih dahulu.');
      return;
    }
    addDailyTask({
      title: taskTitle.trim(),
      date: taskDate,
      durationMinutes: Number(taskDuration) > 0 ? Number(taskDuration) : undefined,
      status: 'belum_dimulai',
      note: taskNote.trim(),
    });
    resetAndClose();
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(txAmount);
    if (!txAmount || Number.isNaN(amount) || amount <= 0) {
      setError('Masukkan nominal transaksi yang lebih dari Rp 0.');
      return;
    }
    addTransaction({
      type: txType,
      amount: Math.round(amount),
      category: txType === 'pemasukan' ? 'Pemasukan' : txCategory,
      date: txDate,
      paymentMethod: txMethod,
      note: txNote.trim(),
    });
    resetAndClose();
  };

  if (kind === 'task') {
    return (
      <Modal
        open
        onClose={resetAndClose}
        isDirty={taskTitle.trim().length > 0 || taskNote.trim().length > 0}
        title="Tambah tugas hari ini"
        subtitle="Formulir singkat — isi seperlunya saja."
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-[#FBECEC] text-[#8E3030] text-sm font-medium">{error}</div>
          )}
          <div>
            <label className="block text-sm font-semibold text-[#24343A] mb-1.5">
              Nama tugas / aktivitas
            </label>
            <input
              type="text"
              autoFocus
              value={taskTitle}
              onChange={(e) => {
                setTaskTitle(e.target.value);
                setError(null);
              }}
              placeholder="Misalnya: Rangkum bab 4 atau jalan sore"
              className="input-calm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#24343A] mb-1.5">Tanggal</label>
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="input-calm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#24343A] mb-1.5">
                Perkiraan durasi (menit)
              </label>
              <input
                type="number"
                min="0"
                value={taskDuration}
                onChange={(e) => setTaskDuration(e.target.value)}
                className="input-calm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#24343A] mb-1.5">
              Catatan singkat (opsional)
            </label>
            <input
              type="text"
              value={taskNote}
              onChange={(e) => setTaskNote(e.target.value)}
              placeholder="Boleh dikosongkan"
              className="input-calm"
            />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={resetAndClose} className="btn-secondary flex-1">
              Batal
            </button>
            <button type="submit" className="btn-primary flex-1">
              <CheckSquare className="w-4 h-4" />
              Simpan tugas
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  if (kind === 'transaction') {
    return (
      <Modal
        open
        onClose={resetAndClose}
        isDirty={txAmount.trim().length > 0 || txNote.trim().length > 0}
        title="Catat transaksi cepat"
        subtitle="Simpan pemasukan atau pengeluaran harianmu."
      >
        <form onSubmit={handleSaveTx} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-[#FBECEC] text-[#8E3030] text-sm font-medium">{error}</div>
          )}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F2F0E8]">
            <button
              type="button"
              onClick={() => setTxType('pengeluaran')}
              className={`min-h-[42px] rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                txType === 'pengeluaran' ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C]'
              }`}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => setTxType('pemasukan')}
              className={`min-h-[42px] rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                txType === 'pemasukan' ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C]'
              }`}
            >
              Pemasukan
            </button>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#24343A] mb-1.5">Nominal (Rp)</label>
            <input
              type="number"
              autoFocus
              min="0"
              inputMode="numeric"
              value={txAmount}
              onChange={(e) => {
                setTxAmount(e.target.value);
                setError(null);
              }}
              placeholder="45000"
              className="input-calm text-lg font-semibold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {txType === 'pengeluaran' && (
              <div>
                <label className="block text-sm font-semibold text-[#24343A] mb-1.5">Kategori</label>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value as ExpenseCategory)}
                  className="input-calm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={txType === 'pemasukan' ? 'col-span-2' : ''}>
              <label className="block text-sm font-semibold text-[#24343A] mb-1.5">Metode bayar</label>
              <select
                value={txMethod}
                onChange={(e) => setTxMethod(e.target.value as PaymentMethod)}
                className="input-calm"
              >
                {PAYMENTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-[#24343A] mb-1.5">Tanggal</label>
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="input-calm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#24343A] mb-1.5">Catatan</label>
              <input
                type="text"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                placeholder="Mis: makan siang"
                className="input-calm"
              />
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={resetAndClose} className="btn-secondary flex-1">
              Batal
            </button>
            <button type="submit" className="btn-primary flex-1">
              <Save className="w-4 h-4" />
              Simpan transaksi
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  return null;
}

export { Dumbbell, Wallet };

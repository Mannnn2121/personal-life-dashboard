import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Plus,
  ReceiptText,
  Save,
  Trash2,
  Wallet,
} from 'lucide-react';
import type { ExpenseCategory, PaymentMethod, TransactionType } from '../types';
import { useApp } from '../context/AppContext';
import {
  formatCurrency,
  formatMonthName,
  formatRelativeDay,
  getMonthISO,
  toLocalDateISO,
} from '../utils/format';
import { BarChart } from '../components/charts/BarChart';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

type FinanceTab = 'ringkasan' | 'anggaran' | 'laporan';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Makan',
  'Transportasi',
  'Kuliah',
  'Hiburan',
  'Belanja',
  'Gym',
];
const PAYMENT_METHODS: PaymentMethod[] = ['QRIS', 'Tunai', 'Transfer', 'E-Wallet', 'Kartu'];

export function FinancePage() {
  const { state, setView, addTransaction, deleteTransaction, upsertBudget } = useApp();
  const [tab, setTab] = useState<FinanceTab>('ringkasan');
  const [filterCat, setFilterCat] = useState<string>('semua');
  const [addModal, setAddModal] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptText, setReceiptText] = useState('');
  const [receiptParsedNote, setReceiptParsedNote] = useState('');
  const [deleteId, setDeleteId] = useState<{ id: string; label: string } | null>(null);

  // Add tx form
  const [type, setType] = useState<TransactionType>('pengeluaran');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Makan');
  const [date, setDate] = useState(toLocalDateISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [note, setNote] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);

  // Budget editing
  const [budgetDrafts, setBudgetDrafts] = useState<Record<string, string>>({});

  const thisMonth = getMonthISO();

  const metrics = useMemo(() => {
    const totalIncome = state.transactions
      .filter((t) => t.type === 'pemasukan')
      .reduce((s, t) => s + t.amount, 0);
    const totalExpense = state.transactions
      .filter((t) => t.type === 'pengeluaran')
      .reduce((s, t) => s + t.amount, 0);
    const balance = totalIncome - totalExpense;

    const monthExpenses = state.transactions.filter(
      (t) => t.type === 'pengeluaran' && t.date.startsWith(thisMonth)
    );
    const monthIncome = state.transactions
      .filter((t) => t.type === 'pemasukan' && t.date.startsWith(thisMonth))
      .reduce((s, t) => s + t.amount, 0);
    const monthTotalExpense = monthExpenses.reduce((s, t) => s + t.amount, 0);

    const byCategory = EXPENSE_CATEGORIES.map((cat) => ({
      category: cat,
      total: monthExpenses.filter((t) => t.category === cat).reduce((s, t) => s + t.amount, 0),
    })).sort((a, b) => b.total - a.total);

    const topCategory = byCategory[0]?.total > 0 ? byCategory[0] : null;

    // Daily spending chart (last 7 logged days in month or recent dates)
    const dailyMap = new Map<string, number>();
    for (const tx of state.transactions.filter((t) => t.type === 'pengeluaran')) {
      dailyMap.set(tx.date, (dailyMap.get(tx.date) ?? 0) + tx.amount);
    }
    const dailyChart = [...dailyMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-7)
      .map(([d, v]) => ({ label: d, value: v }));

    return {
      balance,
      monthIncome,
      monthTotalExpense,
      byCategory,
      topCategory,
      dailyChart,
    };
  }, [state.transactions, thisMonth]);

  const filteredTx = useMemo(() => {
    const list = state.transactions
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    if (filterCat === 'semua') return list;
    return list.filter((t) => t.category === filterCat);
  }, [state.transactions, filterCat]);

  const handleParseReceiptText = () => {
    const raw = receiptText.trim();
    if (!raw) return;
    // Pick largest Rp/numeric total as candidate
    const matches = raw.match(/(?:rp\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{4,7})/gi) ?? [];
    const nums = matches
      .map((m) => Number(m.replace(/[^0-9]/g, '')))
      .filter((n) => !Number.isNaN(n) && n >= 1000 && n < 50000000);
    const maxNum = nums.length > 0 ? Math.max(...nums) : 0;

    if (maxNum > 0) setAmount(String(maxNum));
    const lower = raw.toLowerCase();
    if (/makan|resto|kopi|cafe|nasi|warung|indomaret|alfamart/.test(lower)) setCategory('Makan');
    else if (/bensin|pertamina|gojek|grab|parkir|tol/.test(lower)) setCategory('Transportasi');
    else if (/gym|fitness|whey|protein/.test(lower)) setCategory('Gym');
    else if (/buku|print|kampus|fotokopi/.test(lower)) setCategory('Kuliah');

    setType('pengeluaran');
    setNote(raw.split('\n')[0].slice(0, 48));
    setReceiptParsedNote(
      'Hasil pembacaan telah dimasukkan ke formulir di bawah. Mohon periksa kembali nominal & kategori sebelum menyimpan.'
    );
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!amount || Number.isNaN(num) || num <= 0) {
      setFormErr('Masukkan nominal yang lebih dari Rp 0.');
      return;
    }
    addTransaction({
      type,
      amount: Math.round(num),
      category: type === 'pemasukan' ? 'Pemasukan' : category,
      date,
      paymentMethod,
      note: note.trim(),
    });
    setAmount('');
    setNote('');
    setReceiptText('');
    setReceiptParsedNote('');
    setReceiptOpen(false);
    setFormErr(null);
    setAddModal(false);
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
          <h1 className="text-2xl sm:text-3xl font-bold text-[#24343A]">Keuangan</h1>
          <p className="text-sm text-[#55666C]">Ringkasan saldo, pencatatan cepat, dan anggaran {formatMonthName(thisMonth)}.</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormErr(null);
            setReceiptParsedNote('');
            setAddModal(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Catat transaksi
        </button>
      </div>

      {/* Balance card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-5 rounded-3xl bg-[#EAF2EE] border border-[#CBE0D5]">
          <div className="text-xs font-semibold text-[#285B59]">Saldo tersedia</div>
          <div className="text-2xl font-bold text-[#24343A] mt-1">{formatCurrency(metrics.balance)}</div>
          <div className="text-xs text-[#55666C] mt-1">Berdasarkan semua catatan tersimpan</div>
        </div>
        <div className="p-5 rounded-3xl bg-[#F8EEDC] border border-[#EAD8B7]">
          <div className="text-xs font-semibold text-[#7A5416]">Pengeluaran bulan ini</div>
          <div className="text-2xl font-bold text-[#24343A] mt-1">{formatCurrency(metrics.monthTotalExpense)}</div>
          <div className="text-xs text-[#55666C] mt-1">
            {metrics.topCategory
              ? `Terbesar: ${metrics.topCategory.category} (${formatCurrency(metrics.topCategory.total)})`
              : 'Belum ada pengeluaran bulan ini'}
          </div>
        </div>
        <div className="p-5 rounded-3xl bg-[#E8EFF4] border border-[#CDDCE6]">
          <div className="text-xs font-semibold text-[#294A60]">Pemasukan bulan ini</div>
          <div className="text-2xl font-bold text-[#24343A] mt-1">{formatCurrency(metrics.monthIncome)}</div>
          <div className="text-xs text-[#55666C] mt-1">Selisih: {formatCurrency(metrics.monthIncome - metrics.monthTotalExpense)}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-2xl bg-[#ECE9DF] gap-1 w-full sm:w-auto">
        {(
          [
            { id: 'ringkasan', label: 'Riwayat' },
            { id: 'anggaran', label: 'Anggaran' },
            { id: 'laporan', label: 'Laporan' },
          ] as { id: FinanceTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex-1 sm:flex-initial min-h-[42px] px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              tab === item.id ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'ringkasan' && (
        <div className="space-y-4">
          {/* Category chips */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {['semua', ...EXPENSE_CATEGORIES, 'Pemasukan'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  filterCat === cat
                    ? 'bg-[#285B59] text-white border-[#285B59]'
                    : 'bg-white text-[#55666C] border-[#DFDCD0] hover:bg-[#F2F0E8]'
                }`}
              >
                {cat === 'semua' ? 'Semua kategori' : cat}
              </button>
            ))}
          </div>

          {filteredTx.length === 0 ? (
            <EmptyState
              icon={<Wallet className="w-6 h-6" />}
              title="Belum ada transaksi tercatat"
              description="Catat pemasukan atau pengeluaran pertamamu dengan formulir singkat."
              actionLabel="Catat transaksi"
              onAction={() => setAddModal(true)}
            />
          ) : (
            <div className="space-y-2.5">
              {filteredTx.map((tx) => {
                const isIn = tx.type === 'pemasukan';
                return (
                  <div key={tx.id} className="card-calm p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isIn ? 'bg-[#EAF2EE] text-[#285B59]' : 'bg-[#F8EEDC] text-[#7A5416]'
                        }`}
                      >
                        {isIn ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#24343A] truncate">
                          {tx.note || tx.category}
                        </div>
                        <div className="text-xs text-[#55666C] mt-0.5 flex flex-wrap gap-1.5 items-center">
                          <span>{tx.category}</span>
                          <span>• {tx.paymentMethod}</span>
                          <span>• {formatRelativeDay(tx.date)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-sm font-bold ${isIn ? 'text-[#285B59]' : 'text-[#24343A]'}`}>
                        {isIn ? '+' : '-'}{formatCurrency(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDeleteId({ id: tx.id, label: tx.note || tx.category })}
                        className="btn-ghost !min-h-[36px] !px-2 text-[#8E3030]"
                        aria-label="Hapus transaksi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'anggaran' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {EXPENSE_CATEGORIES.map((cat) => {
            const budgetObj = state.budgets.find((b) => b.category === cat);
            const limit = budgetObj?.monthlyLimit ?? 0;
            const spent = metrics.byCategory.find((c) => c.category === cat)?.total ?? 0;
            const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
            const over = limit > 0 && spent > limit;
            const draft = budgetDrafts[cat] ?? String(limit);

            return (
              <div key={cat} className="card-calm p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#24343A]">{cat}</h3>
                  <Badge tone={over ? 'amber' : pct >= 80 ? 'amber' : 'sage'}>
                    {over ? 'Melewati batas' : `${pct}% terpakai`}
                  </Badge>
                </div>
                <div className="text-sm text-[#55666C]">
                  Terpakai <strong className="text-[#24343A]">{formatCurrency(spent)}</strong> dari{' '}
                  <strong className="text-[#24343A]">{formatCurrency(limit)}</strong>
                </div>
                <div className="h-2.5 rounded-full bg-[#EFECE3] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${over || pct >= 80 ? 'bg-[#C49245]' : 'bg-[#285B59]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    min="0"
                    inputMode="numeric"
                    value={draft}
                    onChange={(e) => setBudgetDrafts((p) => ({ ...p, [cat]: e.target.value }))}
                    className="input-calm !min-h-[40px] text-sm"
                    aria-label={`Anggaran ${cat}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      upsertBudget({ category: cat, monthlyLimit: Math.max(0, Number(draft) || 0) })
                    }
                    className="btn-secondary !min-h-[40px] shrink-0 text-xs"
                  >
                    <Save className="w-3.5 h-3.5" /> Simpan
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'laporan' && (
        <div className="space-y-4">
          <BarChart
            title="Tren pengeluaran harian"
            unit="Rp"
            dateRangeLabel="7 hari transaksi terakhir"
            data={metrics.dailyChart}
            barColor="#A9C4B5"
            formatValue={(v) => formatCurrency(v)}
            emptyMessage="Belum ada data pengeluaran untuk digambarkan."
          />

          <div className="card-calm p-5 space-y-3">
            <h3 className="text-base font-bold text-[#24343A]">
              Rincian kategori bulan {formatMonthName(thisMonth)}
            </h3>
            <div className="space-y-2.5">
              {metrics.byCategory.map((item) => {
                const share =
                  metrics.monthTotalExpense > 0
                    ? Math.round((item.total / metrics.monthTotalExpense) * 100)
                    : 0;
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-[#24343A]">{item.category}</span>
                      <span className="text-[#55666C]">
                        <strong className="text-[#24343A]">{formatCurrency(item.total)}</strong> ({share}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EFECE3] overflow-hidden">
                      <div className="h-full rounded-full bg-[#285B59]" style={{ width: `${share}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Add transaction modal */}
      <Modal
        open={addModal}
        onClose={() => setAddModal(false)}
        isDirty={amount.trim().length > 0 || note.trim().length > 0}
        title="Catat transaksi"
        subtitle="Isi data seperlunya — cepat dan nyaman."
      >
        <form onSubmit={handleSaveTx} className="space-y-4">
          {/* Optional Receipt Reader */}
          <div className="rounded-2xl bg-[#FAF9F5] border border-[#E4E1D6] p-3">
            <button
              type="button"
              onClick={() => setReceiptOpen((v) => !v)}
              className="w-full flex items-center justify-between text-sm font-semibold text-[#285B59] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <ReceiptText className="w-4 h-4" /> Baca struk (opsional)
              </span>
              <span className="text-xs font-medium text-[#55666C]">
                {receiptOpen ? 'Sembunyikan' : 'Buka'}
              </span>
            </button>
            {receiptOpen && (
              <div className="mt-3 space-y-2.5">
                <p className="text-xs text-[#55666C] leading-relaxed">
                  Tempel teks struk belanja di bawah. Aplikasi akan mencoba membaca nominal dan kategori sebagai draf — <strong>kamu tetap wajib memeriksa hasilnya sebelum menyimpan</strong>.
                </p>
                <textarea
                  rows={3}
                  value={receiptText}
                  onChange={(e) => setReceiptText(e.target.value)}
                  placeholder="Contoh:&#10;Warung Nasi Padang&#10;Total Rp 45.000&#10;QRIS"
                  className="input-calm py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleParseReceiptText}
                  className="btn-secondary !min-h-[38px] text-xs"
                >
                  Ambil data ke formulir
                </button>
                {receiptParsedNote && (
                  <p className="text-xs text-[#7A5416] bg-[#F8EEDC] p-2.5 rounded-xl">
                    {receiptParsedNote}
                  </p>
                )}
              </div>
            )}
          </div>

          {formErr && <div className="p-3 rounded-xl bg-[#FBECEC] text-[#8E3030] text-sm">{formErr}</div>}

          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F2F0E8]">
            <button
              type="button"
              onClick={() => setType('pengeluaran')}
              className={`min-h-[42px] rounded-xl text-sm font-semibold cursor-pointer ${
                type === 'pengeluaran' ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C]'
              }`}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => setType('pemasukan')}
              className={`min-h-[42px] rounded-xl text-sm font-semibold cursor-pointer ${
                type === 'pemasukan' ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C]'
              }`}
            >
              Pemasukan
            </button>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Nominal (Rp)</label>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setFormErr(null);
              }}
              placeholder="45000"
              className="input-calm text-lg font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {type === 'pengeluaran' && (
              <div>
                <label className="block text-sm font-semibold mb-1">Kategori</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="input-calm"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            )}
            <div className={type === 'pemasukan' ? 'col-span-2' : ''}>
              <label className="block text-sm font-semibold mb-1">Metode bayar</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="input-calm"
              >
                {PAYMENT_METHODS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">Tanggal</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-calm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Catatan</label>
              <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Opsional" className="input-calm" />
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setAddModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan transaksi</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Hapus transaksi?"
        description={`Catatan "${deleteId?.label}" akan dihapus dari riwayat keuanganmu.`}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) deleteTransaction(deleteId.id);
          setDeleteId(null);
        }}
      />
    </div>
  );
}

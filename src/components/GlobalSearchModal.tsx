import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  Dumbbell,
  FileText,
  Search,
  Wallet,
  Wrench,
  ArrowRight,
} from 'lucide-react';
import type { AppView } from '../types';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils/format';
import { Modal } from './ui/Modal';

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  targetView: AppView;
  icon: React.ReactNode;
  extraAction?: () => void;
}

export function GlobalSearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setView, setSelectedGymExerciseId } = useApp();
  const [query, setQuery] = useState('');

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const items: SearchResult[] = [];

    for (const c of state.courses) {
      items.push({
        id: `c_${c.id}`,
        title: c.name,
        subtitle: `${c.startTime}–${c.endTime} • ${c.location}`,
        category: 'Kuliah',
        targetView: 'study',
        icon: <BookOpen className="w-4 h-4 text-[#294A60]" />,
      });
    }
    for (const t of state.studyTasks) {
      items.push({
        id: `st_${t.id}`,
        title: t.title,
        subtitle: `${t.courseName} • Tenggat ${t.dueDate}`,
        category: 'Tugas Kuliah',
        targetView: 'study',
        icon: <BookOpen className="w-4 h-4 text-[#294A60]" />,
      });
    }
    for (const tx of state.transactions) {
      items.push({
        id: `tx_${tx.id}`,
        title: `${tx.category}: ${tx.note || tx.paymentMethod}`,
        subtitle: `${tx.date} • ${formatCurrency(tx.amount)}`,
        category: 'Keuangan',
        targetView: 'finance',
        icon: <Wallet className="w-4 h-4 text-[#7A5416]" />,
      });
    }
    for (const ex of state.exercises) {
      items.push({
        id: `ex_${ex.id}`,
        title: ex.name,
        subtitle: `Alat gym • ${ex.equipmentType}`,
        category: 'Gym',
        targetView: 'gym',
        icon: <Dumbbell className="w-4 h-4 text-[#285B59]" />,
        extraAction: () => setSelectedGymExerciseId(ex.id),
      });
    }
    for (const f of state.files) {
      items.push({
        id: `f_${f.id}`,
        title: f.name,
        subtitle: `Folder ${f.folder} • ${f.isProtected ? 'Dilindungi PIN' : f.kind.toUpperCase()}`,
        category: 'Dokumen',
        targetView: 'files',
        icon: <FileText className="w-4 h-4 text-[#285B59]" />,
      });
    }
    for (const dt of state.dailyTasks) {
      items.push({
        id: `dt_${dt.id}`,
        title: dt.title,
        subtitle: `${dt.date} • Status: ${dt.status.replace('_', ' ')}`,
        category: 'Produktivitas',
        targetView: 'productivity',
        icon: <CheckSquare className="w-4 h-4 text-[#4F3D63]" />,
      });
    }
    const tools: { id: string; title: string; subtitle: string }[] = [
      { id: 't_conv', title: 'File Converter', subtitle: 'Konversi gambar PNG/JPEG/WebP, JSON↔CSV, Markdown' },
      { id: 't_math', title: 'Math Practice', subtitle: 'Latihan hitung dengan level dan skor' },
      { id: 't_price', title: 'Price Scanner', subtitle: 'Daftar belanja dan bandingkan harga' },
      { id: 't_music', title: 'Music Player', subtitle: 'Suara fokus tenang & playlist lokal' },
      { id: 't_dev', title: 'Developer Toolkit', subtitle: 'JSON, Base64, regex, timestamp, unit, color' },
      { id: 't_qr', title: 'QR Toolkit', subtitle: 'Buat & pindai QR Wi-Fi, kontak, tautan' },
    ];
    for (const tl of tools) {
      items.push({
        id: tl.id,
        title: tl.title,
        subtitle: tl.subtitle,
        category: 'Tools',
        targetView: 'tools',
        icon: <Wrench className="w-4 h-4 text-[#285B59]" />,
      });
    }

    if (!q) return items.slice(0, 8);
    return items
      .filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.subtitle.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [query, state, setSelectedGymExerciseId]);

  const handleSelect = (item: SearchResult) => {
    setView(item.targetView);
    item.extraAction?.();
    setQuery('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pencarian cepat"
      subtitle="Cari tugas, transaksi, alat gym, dokumen, atau utilitas."
      size="lg"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-[#55666C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik misalnya: Chest Press, Basis Data, Makan, QR..."
            className="input-calm !pl-11"
          />
        </div>

        <div className="space-y-1.5 max-h-[52vh] overflow-y-auto pr-1">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#55666C]">
              Tidak ditemukan hasil untuk <strong>"{query}"</strong>. Coba kata kunci lain.
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                className="w-full flex items-center gap-3 p-3 rounded-2xl border border-transparent hover:border-[#E4E1D6] hover:bg-[#FAF9F5] text-left transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F2F0E8] flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-[#24343A] truncate">{item.title}</div>
                  <div className="text-xs text-[#55666C] truncate mt-0.5">{item.subtitle}</div>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#EFECE3] text-[#55666C] shrink-0">
                  {item.category}
                </span>
                <ArrowRight className="w-4 h-4 text-[#55666C] shrink-0 hidden sm:block" />
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}

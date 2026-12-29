import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Circle,
  Code2,
  Download,
  FileType,
  Music2,
  Pause,
  Play,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  Upload,
  Volume2,
  Wallet,
} from 'lucide-react';
import type { ExpenseCategory, ToolId } from '../types';
import { useApp } from '../context/AppContext';
import { formatCurrency, toLocalDateISO } from '../utils/format';
import { Badge } from '../components/ui/Badge';

const TOOL_CARDS: { id: ToolId; title: string; desc: string; bg: string; icon: React.ReactNode }[] = [
  {
    id: 'converter',
    title: 'File Converter',
    desc: 'Ubah format gambar (PNG/JPEG/WebP), JSON ↔ CSV, atau Markdown ke teks/HTML.',
    bg: 'bg-[#E8EFF4] border-[#CDDCE6]',
    icon: <FileType className="w-5 h-5 text-[#294A60]" />,
  },
  {
    id: 'math',
    title: 'Math Practice',
    desc: 'Latihan hitung dengan level mudah, sedang, sulit, timer, dan riwayat skor.',
    bg: 'bg-[#EAF2EE] border-[#CBE0D5]',
    icon: <Calculator className="w-5 h-5 text-[#285B59]" />,
  },
  {
    id: 'price_scanner',
    title: 'Price Scanner',
    desc: 'Simpan daftar barang belanja, harga, dan catat langsung ke Keuangan.',
    bg: 'bg-[#F8EEDC] border-[#EAD8B7]',
    icon: <ShoppingBag className="w-5 h-5 text-[#7A5416]" />,
  },
  {
    id: 'music',
    title: 'Music Player',
    desc: 'Suara latar fokus offline (Hujan, Hangat, White Noise) & putar audio lokal.',
    bg: 'bg-[#EFEBF3] border-[#DCD2E6]',
    icon: <Music2 className="w-5 h-5 text-[#4F3D63]" />,
  },
  {
    id: 'dev_toolkit',
    title: 'Developer Toolkit',
    desc: 'JSON formatter, Base64, regex tester, timestamp, unit & color converter.',
    bg: 'bg-[#F2F0E8] border-[#DFDCD0]',
    icon: <Code2 className="w-5 h-5 text-[#24343A]" />,
  },
  {
    id: 'qr_toolkit',
    title: 'QR Toolkit',
    desc: 'Buat & unduh kode QR (tautan, Wi-Fi, kontak) serta pindai dari gambar.',
    bg: 'bg-[#EAF2EE] border-[#CBE0D5]',
    icon: <QrCode className="w-5 h-5 text-[#285B59]" />,
  },
];

export function ToolsPage() {
  const { setView, trackRecentTool } = useApp();
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);

  const openTool = (id: ToolId) => {
    setActiveTool(id);
    trackRecentTool(id);
  };

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => (activeTool ? setActiveTool(null) : setView('beranda'))}
          className="btn-ghost !min-h-[36px] !px-0 mb-1 text-xs font-semibold text-[#285B59]"
        >
          <ArrowLeft className="w-4 h-4" />{' '}
          {activeTool ? 'Kembali ke Rak Tools' : 'Kembali ke Beranda'}
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#24343A]">
          {activeTool ? TOOL_CARDS.find((t) => t.id === activeTool)?.title : 'Tools & Utilitas'}
        </h1>
        <p className="text-sm text-[#55666C]">
          {activeTool
            ? TOOL_CARDS.find((t) => t.id === activeTool)?.desc
            : 'Rak utilitas ringan untuk kebutuhan sehari-hari — semuanya berjalan offline di browser.'}
        </p>
      </div>

      {!activeTool ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {TOOL_CARDS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => openTool(t.id)}
              className={`card-interactive text-left p-5 rounded-3xl border ${t.bg} flex flex-col justify-between gap-4 cursor-pointer min-h-[155px]`}
            >
              <div className="w-11 h-11 rounded-2xl bg-white/85 flex items-center justify-center">
                {t.icon}
              </div>
              <div>
                <h2 className="text-base font-bold text-[#24343A]">{t.title}</h2>
                <p className="text-xs text-[#55666C] mt-1 leading-relaxed">{t.desc}</p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="card-calm p-5 sm:p-6">
          {activeTool === 'converter' && <FileConverterTool />}
          {activeTool === 'math' && <MathPracticeTool />}
          {activeTool === 'price_scanner' && <PriceScannerTool />}
          {activeTool === 'music' && <MusicPlayerTool />}
          {activeTool === 'dev_toolkit' && <DevToolkitTool />}
          {activeTool === 'qr_toolkit' && <QrToolkitTool />}
        </div>
      )}
    </div>
  );
}

/* ==================== 1. FILE CONVERTER ==================== */
function FileConverterTool() {
  const { notify } = useApp();
  const [mode, setMode] = useState<'image' | 'json_csv' | 'md'>('image');
  const [targetFmt, setTargetFmt] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/webp');
  const [textIn, setTextIn] = useState('[{"nama":"Buku","harga":45000},{"nama":"Kopi","harga":18000}]');
  const [textOut, setTextOut] = useState('');

  const handleImageConvert = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0);
      const ext = targetFmt.split('/')[1];
      canvas.toBlob((blob) => {
        if (!blob) return;
        const dl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = dl;
        a.download = `${file.name.replace(/\.[^.]+$/, '')}.${ext}`;
        a.click();
        URL.revokeObjectURL(dl);
        URL.revokeObjectURL(url);
        notify(`Gambar berhasil dikonversi ke ${ext.toUpperCase()}`, 'success');
      }, targetFmt, 0.9);
    };
    img.src = url;
    e.target.value = '';
  };

  const jsonToCsv = () => {
    try {
      const arr = JSON.parse(textIn);
      if (!Array.isArray(arr) || arr.length === 0) throw new Error('Harus berupa array JSON');
      const keys = Object.keys(arr[0]);
      const rows = [keys.join(','), ...arr.map((o) => keys.map((k) => JSON.stringify(o[k] ?? '')).join(','))];
      setTextOut(rows.join('\n'));
    } catch {
      notify('Format JSON tidak valid (gunakan array objek).', 'warn');
    }
  };

  const mdToText = () => {
    const stripped = textIn
      .replace(/^#+\s*/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`(.*?)`/g, '$1');
    setTextOut(stripped);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'image', label: 'Konversi Gambar' },
            { id: 'json_csv', label: 'JSON ke CSV' },
            { id: 'md', label: 'Markdown ke Teks' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setMode(m.id);
              setTextOut('');
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold border cursor-pointer ${
              mode === m.id ? 'bg-[#285B59] text-white border-[#285B59]' : 'bg-white text-[#55666C] border-[#DFDCD0]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'image' && (
        <div className="p-5 rounded-2xl bg-[#FAF9F5] border border-[#E4E1D6] space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1.5">Format hasil</label>
            <select value={targetFmt} onChange={(e) => setTargetFmt(e.target.value as typeof targetFmt)} className="input-calm max-w-xs">
              <option value="image/webp">WebP (ringan & modern)</option>
              <option value="image/png">PNG (tanpa kompresi)</option>
              <option value="image/jpeg">JPEG (foto standar)</option>
            </select>
          </div>
          <label className="btn-primary inline-flex cursor-pointer">
            <Upload className="w-4 h-4" /> Pilih gambar & konversi
            <input type="file" accept="image/*" className="hidden" onChange={handleImageConvert} />
          </label>
        </div>
      )}

      {mode !== 'image' && (
        <div className="space-y-3">
          <textarea rows={4} value={textIn} onChange={(e) => setTextIn(e.target.value)} className="input-calm font-mono text-xs py-2.5" />
          <button type="button" onClick={mode === 'json_csv' ? jsonToCsv : mdToText} className="btn-primary">
            Konversi sekarang
          </button>
          {textOut && (
            <textarea rows={4} readOnly value={textOut} className="input-calm font-mono text-xs py-2.5 bg-[#FAF9F5]" />
          )}
        </div>
      )}
    </div>
  );
}

/* ==================== 2. MATH PRACTICE ==================== */
function MathPracticeTool() {
  const { state, addMathScore } = useApp();
  const [level, setLevel] = useState<'mudah' | 'sedang' | 'sulit'>('mudah');
  const [active, setActive] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [question, setQuestion] = useState({ text: '', answer: 0 });
  const [answerInput, setAnswerInput] = useState('');
  const [startedAt, setStartedAt] = useState(0);
  const TOTAL = 5;

  const makeQuestion = (lvl: typeof level) => {
    const max = lvl === 'mudah' ? 20 : lvl === 'sedang' ? 60 : 120;
    const a = Math.floor(Math.random() * max) + 2;
    const b = Math.floor(Math.random() * (lvl === 'mudah' ? 15 : 30)) + 2;
    const op = lvl === 'mudah' ? (Math.random() > 0.5 ? '+' : '-') : Math.random() > 0.45 ? '×' : '+';
    if (op === '+') return { text: `${a} + ${b}`, answer: a + b };
    if (op === '-') {
      const hi = Math.max(a, b);
      const lo = Math.min(a, b);
      return { text: `${hi} − ${lo}`, answer: hi - lo };
    }
    const ma = Math.floor(Math.random() * (lvl === 'sulit' ? 18 : 12)) + 2;
    const mb = Math.floor(Math.random() * 12) + 2;
    return { text: `${ma} × ${mb}`, answer: ma * mb };
  };

  const start = () => {
    setScore(0);
    setQIdx(0);
    setAnswerInput('');
    setQuestion(makeQuestion(level));
    setStartedAt(Date.now());
    setActive(true);
  };

  const submitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const isCorrect = Number(answerInput) === question.answer;
    const nextScore = isCorrect ? score + 1 : score;
    setScore(nextScore);
    setAnswerInput('');

    if (qIdx + 1 >= TOTAL) {
      const dur = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      addMathScore({ level, score: nextScore, totalQuestions: TOTAL, durationSeconds: dur, date: toLocalDateISO() });
      setActive(false);
    } else {
      setQIdx((i) => i + 1);
      setQuestion(makeQuestion(level));
    }
  };

  return (
    <div className="space-y-5">
      {!active ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['mudah', 'sedang', 'sulit'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLevel(l)}
                className={`min-h-[40px] px-4 rounded-xl text-sm font-semibold capitalize border cursor-pointer ${
                  level === l ? 'bg-[#285B59] text-white border-[#285B59]' : 'bg-white text-[#55666C] border-[#DFDCD0]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <button type="button" onClick={start} className="btn-primary">
            <Play className="w-4 h-4" /> Mulai latihan ({TOTAL} soal)
          </button>

          {state.mathScores.length > 0 && (
            <div className="pt-4 border-t border-[#ECE9DF] space-y-2">
              <h3 className="text-sm font-bold text-[#24343A]">Riwayat skor terakhir</h3>
              {state.mathScores.slice(0, 5).map((ms) => (
                <div key={ms.id} className="flex items-center justify-between text-sm p-3 rounded-xl bg-[#FAF9F5] border border-[#E4E1D6]">
                  <span className="capitalize font-semibold">{ms.level} • {ms.date}</span>
                  <Badge tone="sage">
                    {ms.score}/{ms.totalQuestions} • {ms.durationSeconds} dtk
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={submitAnswer} className="p-6 rounded-2xl bg-[#EAF2EE] border border-[#CBE0D5] text-center space-y-4">
          <div className="text-xs font-semibold text-[#285B59]">
            Soal {qIdx + 1} dari {TOTAL} • Skor sementara: {score}
          </div>
          <div className="text-4xl font-bold text-[#24343A]">{question.text} = ?</div>
          <input
            type="number"
            autoFocus
            inputMode="numeric"
            value={answerInput}
            onChange={(e) => setAnswerInput(e.target.value)}
            className="input-calm max-w-[180px] mx-auto text-center text-xl font-bold"
          />
          <div>
            <button type="submit" className="btn-primary">Jawab</button>
          </div>
        </form>
      )}
    </div>
  );
}

/* ==================== 3. PRICE SCANNER / DAFTAR BELANJA ==================== */
function PriceScannerTool() {
  const { state, addShoppingItem, updateShoppingItem, deleteShoppingItem, addTransaction } = useApp();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('1');
  const [store, setStore] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Belanja');

  const totalCost = state.shoppingItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price) return;
    addShoppingItem({
      name: name.trim(),
      price: Math.max(0, Number(price) || 0),
      quantity: Math.max(1, Number(qty) || 1),
      store: store.trim() || '-',
      category,
    });
    setName('');
    setPrice('');
    setQty('1');
    setStore('');
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama barang" className="input-calm sm:col-span-2" />
        <input type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Harga (Rp)" className="input-calm" />
        <input type="text" value={store} onChange={(e) => setStore(e.target.value)} placeholder="Toko" className="input-calm" />
        <button type="submit" className="btn-primary">
          <Plus className="w-4 h-4" /> Tambah
        </button>
      </form>

      <div className="p-4 rounded-2xl bg-[#F8EEDC]/70 border border-[#EAD8B7] flex items-center justify-between">
        <span className="text-sm font-semibold text-[#7A5416]">Total estimasi daftar belanja</span>
        <span className="text-lg font-bold text-[#24343A]">{formatCurrency(totalCost)}</span>
      </div>

      <div className="space-y-2.5">
        {state.shoppingItems.map((item) => (
          <div key={item.id} className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-[#E4E1D6] flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => updateShoppingItem({ ...item, checked: !item.checked })}
              className="flex items-center gap-2.5 text-left flex-1 min-w-[180px] cursor-pointer"
            >
              {item.checked ? (
                <CheckCircle2 className="w-5 h-5 text-[#285B59] shrink-0" />
              ) : (
                <Circle className="w-5 h-5 text-[#8A989E] shrink-0" />
              )}
              <div>
                <div className={`text-sm font-bold ${item.checked ? 'line-through text-[#55666C]' : 'text-[#24343A]'}`}>
                  {item.name} ({item.quantity}×)
                </div>
                <div className="text-xs text-[#55666C]">
                  {formatCurrency(item.price * item.quantity)} • {item.store} • {item.category}
                </div>
              </div>
            </button>
            <div className="flex items-center gap-1.5">
              {!item.loggedToFinance && (
                <button
                  type="button"
                  onClick={() => {
                    addTransaction({
                      type: 'pengeluaran',
                      amount: item.price * item.quantity,
                      category: item.category,
                      date: toLocalDateISO(),
                      paymentMethod: 'QRIS',
                      note: `Belanja: ${item.name}`,
                    });
                    updateShoppingItem({ ...item, checked: true, loggedToFinance: true });
                  }}
                  className="btn-secondary !min-h-[36px] text-xs"
                >
                  <Wallet className="w-3.5 h-3.5 text-[#7A5416]" /> Catat ke Keuangan
                </button>
              )}
              <button
                type="button"
                onClick={() => deleteShoppingItem(item.id)}
                className="btn-ghost !min-h-[36px] !px-2 text-[#8E3030]"
                aria-label="Hapus barang"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== 4. MUSIC PLAYER (Offline Web Audio Ambient) ==================== */
function MusicPlayerTool() {
  const { state, addPlaylistTrack } = useApp();
  const [currentId, setCurrentId] = useState(state.playlist[0]?.id ?? 'trk_rain');
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.35);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const localAudioRef = useRef<HTMLAudioElement | null>(null);
  const localUrls = useRef<Map<string, string>>(new Map());

  const stopAll = () => {
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
      gainRef.current = null;
    }
    if (localAudioRef.current) {
      localAudioRef.current.pause();
    }
  };

  useEffect(() => {
    return () => stopAll();
  }, []);

  useEffect(() => {
    if (gainRef.current) gainRef.current.gain.value = volume * 0.22;
    if (localAudioRef.current) localAudioRef.current.volume = volume;
  }, [volume]);

  const togglePlay = (trackId: string = currentId) => {
    const track = state.playlist.find((t) => t.id === trackId);
    if (!track) return;

    if (playing && trackId === currentId) {
      stopAll();
      setPlaying(false);
      return;
    }

    stopAll();
    setCurrentId(trackId);

    if (track.type === 'local') {
      const url = localUrls.current.get(track.id);
      if (url) {
        const audio = new Audio(url);
        audio.volume = volume;
        audio.loop = true;
        audio.play().catch(() => {});
        localAudioRef.current = audio;
        setPlaying(true);
      }
      return;
    }

    // Built-in gentle Web Audio ambient sound generator
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const gain = ctx.createGain();
    gain.gain.value = volume * 0.22;
    gain.connect(ctx.destination);

    if (track.builtinMode === 'warm') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.value = 174;
      osc2.frequency.value = 261.6;
      const g2 = ctx.createGain();
      g2.gain.value = 0.25;
      osc1.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      osc1.start();
      osc2.start();
    } else {
      const bufSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        if (track.builtinMode === 'rain') {
          data[i] = (lastOut + 0.04 * white) / 1.04;
          lastOut = data[i];
          data[i] *= 2.5;
        } else {
          data[i] = white * 0.4;
        }
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = track.builtinMode === 'rain' ? 750 : 1200;
      noise.connect(filter);
      filter.connect(gain);
      noise.start();
    }

    audioCtxRef.current = ctx;
    gainRef.current = gain;
    setPlaying(true);
  };

  const handleUploadAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const id = `trk_${Date.now()}`;
    const url = URL.createObjectURL(file);
    localUrls.current.set(id, url);
    addPlaylistTrack({
      id,
      title: file.name.replace(/\.[^.]+$/, ''),
      artist: 'File Lokal',
      type: 'local',
      durationLabel: 'Lokal',
    });
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#EFEBF3] border border-[#DCD2E6] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-[#4F3D63]">Sedang dipilih</div>
          <div className="text-base font-bold text-[#24343A]">
            {state.playlist.find((t) => t.id === currentId)?.title}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => togglePlay(currentId)} className="btn-primary !min-h-[42px]">
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {playing ? 'Jeda' : 'Putar'}
          </button>
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[#55666C]" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-24 accent-[#285B59]"
              aria-label="Volume"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {state.playlist.map((trk) => (
          <button
            key={trk.id}
            type="button"
            onClick={() => togglePlay(trk.id)}
            className={`w-full p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer text-left ${
              currentId === trk.id
                ? 'bg-[#EAF2EE] border-[#A9C4B5]'
                : 'bg-[#FAF9F5] border-[#E4E1D6] hover:bg-[#F2F0E8]'
            }`}
          >
            <div>
              <div className="text-sm font-bold text-[#24343A]">{trk.title}</div>
              <div className="text-xs text-[#55666C]">{trk.artist} • {trk.durationLabel}</div>
            </div>
            {currentId === trk.id && playing ? (
              <Badge tone="sage">Diputar</Badge>
            ) : (
              <Play className="w-4 h-4 text-[#285B59]" />
            )}
          </button>
        ))}
      </div>

      <label className="btn-secondary inline-flex cursor-pointer">
        <Upload className="w-4 h-4" /> Tambah file audio lokal (.mp3/.wav)
        <input type="file" accept="audio/*" className="hidden" onChange={handleUploadAudio} />
      </label>
    </div>
  );
}

/* ==================== 5. DEVELOPER TOOLKIT ==================== */
function DevToolkitTool() {
  const [sub, setSub] = useState<'json' | 'base64' | 'regex' | 'time' | 'unit' | 'color'>('json');
  const [input, setInput] = useState('{"nama":"Luqman","fokus":"Personal Life Dashboard"}');
  const [output, setOutput] = useState('');
  const [regexPat, setRegexPat] = useState('\\d+');
  const [hexColor, setHexColor] = useState('#285B59');
  const [unitKm, setUnitKm] = useState('5');

  const hexToRgb = (hex: string) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return '-';
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgb(${r}, ${g}, ${b})`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'json', label: 'JSON' },
            { id: 'base64', label: 'Base64' },
            { id: 'regex', label: 'Regex' },
            { id: 'time', label: 'Timestamp' },
            { id: 'unit', label: 'Unit' },
            { id: 'color', label: 'Warna' },
          ] as const
        ).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setSub(s.id);
              setOutput('');
            }}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border cursor-pointer ${
              sub === s.id ? 'bg-[#285B59] text-white border-[#285B59]' : 'bg-white text-[#55666C] border-[#DFDCD0]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {sub === 'json' && (
        <div className="space-y-3">
          <textarea rows={4} value={input} onChange={(e) => setInput(e.target.value)} className="input-calm font-mono text-xs py-2.5" />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                try {
                  setOutput(JSON.stringify(JSON.parse(input), null, 2));
                } catch (err) {
                  setOutput(`JSON tidak valid: ${String(err)}`);
                }
              }}
              className="btn-primary !min-h-[40px] text-xs"
            >
              Rapikan (Format)
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  setOutput(JSON.stringify(JSON.parse(input)));
                } catch (err) {
                  setOutput(`JSON tidak valid: ${String(err)}`);
                }
              }}
              className="btn-secondary !min-h-[40px] text-xs"
            >
              Padatkan (Minify)
            </button>
          </div>
          {output && <pre className="p-3.5 rounded-xl bg-[#FAF9F5] border border-[#E4E1D6] text-xs overflow-x-auto font-mono">{output}</pre>}
        </div>
      )}

      {sub === 'base64' && (
        <div className="space-y-3">
          <textarea rows={3} value={input} onChange={(e) => setInput(e.target.value)} className="input-calm font-mono text-xs py-2.5" />
          <div className="flex gap-2">
            <button type="button" onClick={() => setOutput(btoa(unescape(encodeURIComponent(input))))} className="btn-primary !min-h-[40px] text-xs">Encode</button>
            <button
              type="button"
              onClick={() => {
                try {
                  setOutput(decodeURIComponent(escape(atob(input))));
                } catch {
                  setOutput('Input Base64 tidak valid.');
                }
              }}
              className="btn-secondary !min-h-[40px] text-xs"
            >
              Decode
            </button>
          </div>
          {output && <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-[#E4E1D6] text-xs font-mono break-all">{output}</div>}
        </div>
      )}

      {sub === 'regex' && (
        <div className="space-y-3">
          <input type="text" value={regexPat} onChange={(e) => setRegexPat(e.target.value)} placeholder="Pola regex" className="input-calm font-mono text-sm" />
          <textarea rows={3} value={input} onChange={(e) => setInput(e.target.value)} className="input-calm text-sm py-2" placeholder="Teks uji" />
          <button
            type="button"
            onClick={() => {
              try {
                const m = input.match(new RegExp(regexPat, 'g'));
                setOutput(m ? `Cocok (${m.length}): ${m.join(', ')}` : 'Tidak ada kecocokan.');
              } catch (err) {
                setOutput(`Regex tidak valid: ${String(err)}`);
              }
            }}
            className="btn-primary !min-h-[40px] text-xs"
          >
            Uji regex
          </button>
          {output && <div className="p-3 rounded-xl bg-[#FAF9F5] border border-[#E4E1D6] text-xs font-mono">{output}</div>}
        </div>
      )}

      {sub === 'time' && (
        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-[#FAF9F5] border border-[#E4E1D6] space-y-1 text-sm">
            <div>Unix sekarang (detik): <strong className="font-mono">{Math.floor(Date.now() / 1000)}</strong></div>
            <div>ISO 8601: <strong className="font-mono">{new Date().toISOString()}</strong></div>
          </div>
        </div>
      )}

      {sub === 'unit' && (
        <div className="space-y-3 max-w-sm">
          <label className="block text-sm font-semibold">Konversi Kilometer (km) ke Mil & Meter</label>
          <input type="number" value={unitKm} onChange={(e) => setUnitKm(e.target.value)} className="input-calm" />
          <div className="p-4 rounded-2xl bg-[#FAF9F5] border border-[#E4E1D6] text-sm space-y-1">
            <div>Meter: <strong>{((Number(unitKm) || 0) * 1000).toLocaleString('id-ID')} m</strong></div>
            <div>Mil: <strong>{((Number(unitKm) || 0) * 0.621371).toFixed(2)} mi</strong></div>
          </div>
        </div>
      )}

      {sub === 'color' && (
        <div className="flex flex-wrap items-center gap-4">
          <input type="color" value={hexColor} onChange={(e) => setHexColor(e.target.value)} className="w-16 h-16 rounded-2xl border border-[#DFDCD0] cursor-pointer" />
          <div className="space-y-1 text-sm">
            <div>HEX: <strong className="font-mono uppercase">{hexColor}</strong></div>
            <div>RGB: <strong className="font-mono">{hexToRgb(hexColor)}</strong></div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== 6. QR TOOLKIT ==================== */
function QrToolkitTool() {
  const { notify } = useApp();
  const [kind, setKind] = useState<'url' | 'wifi' | 'contact'>('url');
  const [urlText, setUrlText] = useState('https://example.com');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [decodedText, setDecodedText] = useState('');

  const payload =
    kind === 'url'
      ? urlText
      : kind === 'wifi'
        ? `WIFI:T:WPA;S:${wifiSsid};P:${wifiPass};;`
        : `BEGIN:VCARD\nVERSION:3.0\nFN:${contactName}\nTEL:${contactPhone}\nEND:VCARD`;

  useEffect(() => {
    if (!payload.trim()) return;
    QRCode.toDataURL(payload, { width: 240, margin: 2, color: { dark: '#24343A', light: '#FFFFFF' } })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [payload]);

  const handleScanImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imgData.data, imgData.width, imgData.height);
      if (code) {
        setDecodedText(code.data);
        notify('Kode QR berhasil dibaca!', 'success');
      } else {
        setDecodedText('Kode QR tidak ditemukan pada gambar tersebut.');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-4">
        <h3 className="text-base font-bold text-[#24343A]">Buat Kode QR</h3>
        <div className="flex gap-2">
          {(['url', 'wifi', 'contact'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                kind === k ? 'bg-[#285B59] text-white border-[#285B59]' : 'bg-white text-[#55666C] border-[#DFDCD0]'
              }`}
            >
              {k === 'url' ? 'Tautan / Teks' : k === 'wifi' ? 'Wi-Fi' : 'Kontak'}
            </button>
          ))}
        </div>

        {kind === 'url' && (
          <input type="text" value={urlText} onChange={(e) => setUrlText(e.target.value)} className="input-calm" placeholder="Masukkan tautan atau teks" />
        )}
        {kind === 'wifi' && (
          <div className="space-y-2.5">
            <input type="text" value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} className="input-calm" placeholder="Nama Wi-Fi (SSID)" />
            <input type="text" value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} className="input-calm" placeholder="Password Wi-Fi" />
          </div>
        )}
        {kind === 'contact' && (
          <div className="space-y-2.5">
            <input type="text" value={contactName} onChange={(e) => setContactName(e.target.value)} className="input-calm" placeholder="Nama lengkap" />
            <input type="text" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="input-calm" placeholder="Nomor telepon" />
          </div>
        )}

        <div className="pt-4 border-t border-[#ECE9DF] space-y-2.5">
          <h3 className="text-base font-bold text-[#24343A]">Pindai QR dari Gambar</h3>
          <label className="btn-secondary inline-flex cursor-pointer">
            <Upload className="w-4 h-4" /> Pilih gambar QR
            <input type="file" accept="image/*" className="hidden" onChange={handleScanImage} />
          </label>
          {decodedText && (
            <div className="p-3 rounded-xl bg-[#EAF2EE] border border-[#CFE0D5] text-sm text-[#24343A] break-all">
              {decodedText}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-[#FAF9F5] border border-[#E4E1D6] gap-4">
        {qrDataUrl && <img src={qrDataUrl} alt="Kode QR" className="w-52 h-52 rounded-2xl border border-[#E4E1D6] bg-white p-2" />}
        {qrDataUrl && (
          <a href={qrDataUrl} download={`qr-${kind}.png`} className="btn-primary">
            <Download className="w-4 h-4" /> Unduh PNG
          </a>
        )}
      </div>
    </div>
  );
}

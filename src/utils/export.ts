import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { AppState } from '../types';
import { formatCurrency, formatDateLong, formatDuration, toLocalDateISO } from './format';

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  if (Capacitor.isNativePlatform()) {
    Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    })
      .then((res) =>
        Share.share({
          title: filename,
          url: res.uri,
          dialogTitle: `Bagikan / Simpan ${filename}`,
        })
      )
      .catch(() => {});
    return;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportFinanceCSV(state: AppState) {
  const header = ['Tanggal', 'Jenis', 'Kategori', 'Nominal (Rp)', 'Metode Pembayaran', 'Catatan'];
  const rows = state.transactions
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((t) => [t.date, t.type, t.category, t.amount, t.paymentMethod, t.note]);
  const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
  downloadBlob(`\uFEFF${csv}`, `keuangan-${toLocalDateISO()}.csv`, 'text/csv;charset=utf-8');
}

export function exportGymCSV(state: AppState) {
  const exMap = new Map(state.exercises.map((e) => [e.id, e]));
  const header = ['Tanggal', 'Waktu', 'Durasi (menit)', 'Alat', 'Kelompok Otot', 'Set', 'Beban (kg)', 'Repetisi', 'Volume (kg)', 'Catatan Sesi'];
  const rows: (string | number)[][] = [];
  for (const session of state.gymSessions.slice().sort((a, b) => b.date.localeCompare(a.date))) {
    const sSets = state.gymSets
      .filter((s) => s.sessionId === session.id)
      .sort((a, b) => a.setNumber - b.setNumber);
    for (const s of sSets) {
      const ex = exMap.get(s.exerciseId);
      rows.push([
        session.date,
        session.time,
        session.durationMinutes,
        ex?.name ?? s.exerciseId,
        ex?.muscleGroup ?? '',
        s.setNumber,
        s.weightKg,
        s.reps,
        Math.round(s.weightKg * s.reps),
        session.note,
      ]);
    }
  }
  const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
  downloadBlob(`\uFEFF${csv}`, `riwayat-gym-${toLocalDateISO()}.csv`, 'text/csv;charset=utf-8');
}

export function exportHealthCSV(state: AppState) {
  const header = ['Tanggal', 'Jenis Data', 'Nilai', 'Satuan', 'Catatan'];
  const rows: (string | number)[][] = [];
  state.waterLogs.forEach((w) => rows.push([w.date, 'Air Minum', w.amountMl, 'ml', w.time]));
  state.sleepLogs.forEach((s) => rows.push([s.date, 'Tidur', s.hours, 'jam', `${s.quality} - ${s.note}`]));
  state.bodyMetrics.forEach((b) => rows.push([b.date, 'Berat Badan', b.weightKg, 'kg', b.note]));
  rows.sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
  downloadBlob(`\uFEFF${csv}`, `kesehatan-${toLocalDateISO()}.csv`, 'text/csv;charset=utf-8');
}

export function exportFullBackupJSON(state: AppState) {
  const json = JSON.stringify(state, null, 2);
  downloadBlob(json, `personal-life-dashboard-backup-${toLocalDateISO()}.json`, 'application/json');
}

export function openPrintableReport(state: AppState) {
  const totalIncome = state.transactions
    .filter((t) => t.type === 'pemasukan')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = state.transactions
    .filter((t) => t.type === 'pengeluaran')
    .reduce((sum, t) => sum + t.amount, 0);
  const pendingTasks = state.studyTasks.filter((t) => t.status !== 'selesai').length;
  const totalGymSets = state.gymSets.filter((s) => s.completed).length;
  const totalGymDuration = state.gymSessions.reduce((sum, s) => sum + s.durationMinutes, 0);

  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Ringkasan Personal Life Dashboard</title>
<style>
  body { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; color: #24343A; background: #fff; padding: 32px; max-width: 780px; margin: 0 auto; line-height: 1.5; }
  h1 { color: #285B59; margin-bottom: 4px; }
  h2 { color: #285B59; border-bottom: 1px solid #E4E1D6; padding-bottom: 6px; margin-top: 28px; }
  .meta { color: #55666C; font-size: 14px; margin-bottom: 24px; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 16px 0; }
  .box { background: #F7F6F1; border: 1px solid #E4E1D6; border-radius: 12px; padding: 14px; }
  .box .label { font-size: 12px; color: #55666C; }
  .box .val { font-size: 20px; font-weight: 700; color: #285B59; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
  th, td { text-align: left; padding: 8px; border-bottom: 1px solid #ECE9DF; }
  th { color: #55666C; font-weight: 600; }
  @media print { button { display: none; } }
</style>
</head>
<body>
  <button onclick="window.print()" style="background:#285B59;color:#fff;border:none;padding:10px 18px;border-radius:10px;font-weight:600;cursor:pointer;margin-bottom:16px;">Cetak / Simpan sebagai PDF</button>
  <h1>Personal Life Dashboard</h1>
  <div class="meta">Ringkasan pribadi milik <strong>${state.profile.name}</strong> • Dicetak ${formatDateLong(toLocalDateISO())}</div>
  <div class="grid">
    <div class="box"><div class="label">Saldo Tercatat</div><div class="val">${formatCurrency(totalIncome - totalExpense)}</div></div>
    <div class="box"><div class="label">Sesi Gym Tersimpan</div><div class="val">${state.gymSessions.length} sesi</div></div>
    <div class="box"><div class="label">Tugas Kuliah Tertunda</div><div class="val">${pendingTasks} tugas</div></div>
  </div>
  <h2>Ringkasan Gym</h2>
  <p>Total set selesai: <strong>${totalGymSets} set</strong> • Total durasi: <strong>${formatDuration(totalGymDuration)}</strong></p>
  <table>
    <thead><tr><th>Tanggal</th><th>Durasi</th><th>Catatan</th></tr></thead>
    <tbody>
      ${state.gymSessions.slice(0, 12).map((s) => `<tr><td>${s.date}</td><td>${s.durationMinutes} menit</td><td>${s.note || '-'}</td></tr>`).join('')}
    </tbody>
  </table>
  <h2>Riwayat Transaksi Terbaru</h2>
  <table>
    <thead><tr><th>Tanggal</th><th>Kategori</th><th>Metode</th><th>Nominal</th><th>Catatan</th></tr></thead>
    <tbody>
      ${state.transactions.slice(0, 15).map((t) => `<tr><td>${t.date}</td><td>${t.category}</td><td>${t.paymentMethod}</td><td>${t.type === 'pemasukan' ? '+' : '-'}${formatCurrency(t.amount)}</td><td>${t.note || '-'}</td></tr>`).join('')}
    </tbody>
  </table>
</body>
</html>`;

  if (Capacitor.isNativePlatform()) {
    const filename = `ringkasan-dashboard-${toLocalDateISO()}.html`;
    downloadBlob(html, filename, 'text/html;charset=utf-8');
    return;
  }

  const w = window.open('', '_blank', 'width=860,height=720');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}

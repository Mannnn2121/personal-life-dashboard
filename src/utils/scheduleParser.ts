import { createId } from './format';

export interface ParsedCourseCandidate {
  id: string;
  selected: boolean;
  name: string;
  lecturer: string;
  dayOfWeek: number; // 0=Minggu .. 6=Sabtu
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  location: string;
}

export const SAMPLE_SCHEDULE_TEXT = `Senin
08:00 - 09:40 | Pemrograman Web | Dr. Budi Santoso, M.Kom | Lab Komputer 1
10:00 - 11:40 | Basis Data Lanjut | Ibu Sari Dewi, M.T. | Ruang C.302

Selasa
13:00 - 14:40 | Jaringan Komputer | Bapak Agus Pratama, S.Kom, M.Sc | Gedung B R.204

Kamis
09:00 - 10:40 | Kecerdasan Buatan | Prof. Dr. Andi Wijaya, M.Si | Ruang Seminar A`;

const DAY_PATTERNS: { regex: RegExp; day: number }[] = [
  { regex: /\b(senin|monday|sen)\b/i, day: 1 },
  { regex: /\b(selasa|tuesday|sel)\b/i, day: 2 },
  { regex: /\b(rabu|wednesday|rab)\b/i, day: 3 },
  { regex: /\b(kamis|thursday|kam)\b/i, day: 4 },
  { regex: /\b(jum'?at|friday|jum)\b/i, day: 5 },
  { regex: /\b(sabtu|saturday|sab)\b/i, day: 6 },
  { regex: /\b(minggu|ahad|sunday|min)\b/i, day: 0 },
];

const LECTURER_TITLE_REGEX =
  /\b(prof\.?|dr\.?|ir\.?|drs\.?|dra\.?|bpk\.?|bapak|ibu|dosen|s\.kom|m\.kom|s\.t\.?|m\.t\.?|s\.si|m\.si|m\.sc|ph\.d|s\.pd|m\.pd|s\.e\.?|m\.m\.?|s\.h\.?|m\.h\.?)\b/i;

const LOCATION_REGEX =
  /\b(ruang|r\.?\s*\d|lab\b|laboratorium|gedung|gd\.?|aula|lt\.?\s*\d|lantai|zoom|meet|gmeet|online|hybrid|kelas\s+[a-z0-9])/i;

function padTime(h: string, m: string): string {
  const hh = String(Math.min(23, Math.max(0, Number(h)))).padStart(2, '0');
  const mm = String(Math.min(59, Math.max(0, Number(m)))).padStart(2, '0');
  return `${hh}:${mm}`;
}

function addMinutesToTime(hhmm: string, add: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (h * 60 + m + add) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function detectDayInText(text: string): number | null {
  for (const p of DAY_PATTERNS) {
    if (p.regex.test(text)) return p.day;
  }
  return null;
}

function extractTimeRange(text: string): { startTime: string; endTime: string; rawMatch: string } | null {
  const rangeRegex =
    /(\d{1,2})[:.](\d{2})\s*(?:-|–|—|s\/?d\.?|sampai|to)\s*(\d{1,2})[:.](\d{2})/i;
  const rm = text.match(rangeRegex);
  if (rm) {
    return {
      startTime: padTime(rm[1], rm[2]),
      endTime: padTime(rm[3], rm[4]),
      rawMatch: rm[0],
    };
  }
  const singleRegex = /\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/;
  const sm = text.match(singleRegex);
  if (sm) {
    const startTime = padTime(sm[1], sm[2]);
    return {
      startTime,
      endTime: addMinutesToTime(startTime, 100),
      rawMatch: sm[0],
    };
  }
  return null;
}

function cleanCell(s: string): string {
  return s
    .replace(/^(mata\s*kuliah|matkul|mk|dosen|pengampu|ruang|lokasi|kelas)\s*[:=-]\s*/i, '')
    .replace(/^[\s\-•|;,]+|[\s\-•|;,]+$/g, '')
    .trim();
}

function isHeaderRow(parts: string[]): boolean {
  const joined = parts.join(' ').toLowerCase();
  return (
    /(hari|day)/.test(joined) &&
    /(jam|waktu|time)/.test(joined) &&
    /(mata\s*kuliah|matkul|course)/.test(joined)
  );
}

function parseDelimitedLine(parts: string[], fallbackDay: number): ParsedCourseCandidate | null {
  if (isHeaderRow(parts)) return null;
  const cleaned = parts.map((p) => p.trim()).filter(Boolean);
  if (cleaned.length < 2) return null;

  let day = fallbackDay;
  let time: { startTime: string; endTime: string; rawMatch: string } | null = null;
  let name = '';
  let lecturer = '';
  let location = '';
  const leftovers: string[] = [];

  for (const part of cleaned) {
    const foundDay = detectDayInText(part);
    const foundTime = extractTimeRange(part);

    if (foundTime && part.replace(foundTime.rawMatch, '').replace(/wib|wita|wit/gi, '').trim().length <= 4) {
      time = foundTime;
      if (foundDay !== null) day = foundDay;
      continue;
    }
    if (foundDay !== null && part.replace(/\b(senin|selasa|rabu|kamis|jum'?at|sabtu|minggu|ahad|monday|tuesday|wednesday|thursday|friday|saturday|sunday|sen|sel|rab|kam|jum|sab|min)\b/gi, '').trim().length <= 3) {
      day = foundDay;
      continue;
    }
    if (foundTime && !time) {
      time = foundTime;
      if (foundDay !== null) day = foundDay;
      const remainder = cleanCell(part.replace(foundTime.rawMatch, '').replace(/wib|wita|wit/gi, ''));
      if (remainder.length > 2) leftovers.push(remainder);
      continue;
    }
    if (!lecturer && (LECTURER_TITLE_REGEX.test(part) || /^dosen\s*[:=-]/i.test(part))) {
      lecturer = cleanCell(part);
      continue;
    }
    if (!location && (LOCATION_REGEX.test(part) || /^(ruang|lokasi)\s*[:=-]/i.test(part))) {
      location = cleanCell(part);
      continue;
    }
    leftovers.push(cleanCell(part));
  }

  if (!time) return null;
  if (leftovers.length > 0) name = leftovers[0];
  if (!lecturer && leftovers.length > 1) lecturer = leftovers[1];
  if (!location && leftovers.length > 2) location = leftovers[2];

  if (!name || name.length < 2) return null;

  return {
    id: createId('cand'),
    selected: true,
    name,
    lecturer: lecturer || 'Belum terdeteksi',
    dayOfWeek: day,
    startTime: time.startTime,
    endTime: time.endTime,
    location: location || '-',
  };
}

export function parseScheduleText(rawText: string): ParsedCourseCandidate[] {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const candidates: ParsedCourseCandidate[] = [];
  let currentDay = new Date().getDay();
  let pending: ParsedCourseCandidate | null = null;

  const flushPending = () => {
    if (pending && pending.name) {
      candidates.push(pending);
    }
    pending = null;
  };

  for (const rawLine of lines) {
    // 1. Check delimited table rows (pipe |, tab, semicolon, or CSV comma with 3+ parts)
    const pipeParts = rawLine.includes('|') ? rawLine.split('|') : null;
    const tabParts = !pipeParts && rawLine.includes('\t') ? rawLine.split('\t') : null;
    const semiParts = !pipeParts && !tabParts && rawLine.includes(';') ? rawLine.split(';') : null;
    const commaParts =
      !pipeParts && !tabParts && !semiParts && (rawLine.match(/,/g) ?? []).length >= 2
        ? rawLine.split(',')
        : null;

    const delimited = pipeParts || tabParts || semiParts || commaParts;
    if (delimited) {
      const parsed = parseDelimitedLine(delimited, currentDay);
      if (parsed) {
        flushPending();
        currentDay = parsed.dayOfWeek;
        candidates.push(parsed);
        continue;
      }
    }

    // 2. Standalone day heading line (e.g. "Senin", "HARI: SELASA")
    const foundDay = detectDayInText(rawLine);
    const foundTime = extractTimeRange(rawLine);
    if (foundDay !== null && !foundTime && rawLine.length <= 22) {
      flushPending();
      currentDay = foundDay;
      continue;
    }

    // 3. Free-form line containing a time range -> starts a course block
    if (foundTime) {
      flushPending();
      if (foundDay !== null) currentDay = foundDay;

      let cleaned = rawLine.replace(foundTime.rawMatch, ' ').replace(/\b(wib|wita|wit)\b/gi, ' ');
      if (foundDay !== null) {
        cleaned = cleaned.replace(
          /\b(senin|selasa|rabu|kamis|jum'?at|sabtu|minggu|ahad|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
          ' '
        );
      }

      const chunks = cleaned
        .split(/\s*(?:\||•|–|—|\/)\s*/)
        .map((c) => cleanCell(c))
        .filter((c) => c.length > 1);

      let name = '';
      let lecturer = '';
      let location = '';

      for (const ch of chunks) {
        if (!lecturer && LECTURER_TITLE_REGEX.test(ch)) lecturer = ch;
        else if (!location && LOCATION_REGEX.test(ch)) location = ch;
        else if (!name) name = ch;
        else if (!lecturer) lecturer = ch;
        else if (!location) location = ch;
      }

      if (!name) name = cleanCell(cleaned);

      pending = {
        id: createId('cand'),
        selected: true,
        name: name || 'Mata Kuliah',
        lecturer: lecturer || '',
        dayOfWeek: currentDay,
        startTime: foundTime.startTime,
        endTime: foundTime.endTime,
        location: location || '',
      };
      continue;
    }

    // 4. Continuation lines for pending OCR/free-form course block (e.g. Dosen / Ruang on next line)
    if (pending) {
      if (!pending.lecturer && (LECTURER_TITLE_REGEX.test(rawLine) || /^dosen/i.test(rawLine))) {
        pending.lecturer = cleanCell(rawLine);
      } else if (!pending.location && (LOCATION_REGEX.test(rawLine) || /^(ruang|lokasi|kelas)/i.test(rawLine))) {
        pending.location = cleanCell(rawLine);
      } else if (pending.name === 'Mata Kuliah' && rawLine.length >= 3) {
        pending.name = cleanCell(rawLine);
      } else if (!pending.lecturer && rawLine.length >= 3 && rawLine.length <= 50) {
        pending.lecturer = cleanCell(rawLine);
      }
    }
  }

  flushPending();

  return candidates.map((c) => ({
    ...c,
    lecturer: c.lecturer || 'Belum terdeteksi',
    location: c.location || '-',
  }));
}

export async function extractTextFromScheduleFile(
  file: File,
  onProgress?: (label: string, percent: number) => void
): Promise<string> {
  const nameLower = file.name.toLowerCase();

  // Plain text / CSV / TSV / JSON
  if (
    file.type.startsWith('text/') ||
    nameLower.endsWith('.txt') ||
    nameLower.endsWith('.csv') ||
    nameLower.endsWith('.tsv') ||
    nameLower.endsWith('.json')
  ) {
    onProgress?.('Membaca isi file teks...', 60);
    const text = await file.text();
    onProgress?.('Selesai membaca file', 100);
    return text;
  }

  // PDF extraction using pdfjs-dist (dynamic import)
  if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
    onProgress?.('Membuka dokumen PDF...', 15);
    const pdfjs = await import('pdfjs-dist');
    const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

    const buffer = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data: buffer }).promise;
    const allLines: string[] = [];

    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
      onProgress?.(
        `Membaca halaman PDF ${pageNum} dari ${doc.numPages}...`,
        Math.round(15 + (pageNum / doc.numPages) * 80)
      );
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const rows = new Map<number, { x: number; str: string }[]>();

      for (const item of content.items) {
        if (!('str' in item) || !item.str.trim()) continue;
        const y = Math.round((item.transform?.[5] ?? 0) / 6) * 6;
        const x = item.transform?.[4] ?? 0;
        const existing = rows.get(y) ?? [];
        existing.push({ x, str: item.str.trim() });
        rows.set(y, existing);
      }

      const sortedY = [...rows.keys()].sort((a, b) => b - a);
      for (const y of sortedY) {
        const line = rows
          .get(y)!
          .sort((a, b) => a.x - b.x)
          .map((item) => item.str)
          .join(' | ');
        if (line.trim()) allLines.push(line);
      }
    }

    onProgress?.('Selesai membaca PDF', 100);
    return allLines.join('\n');
  }

  // Image OCR using tesseract.js (dynamic import)
  if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(nameLower)) {
    onProgress?.('Menyiapkan pembacaan teks dari gambar (OCR)...', 10);
    const { createWorker } = await import('tesseract.js');
    const url = URL.createObjectURL(file);
    try {
      let worker;
      try {
        worker = await createWorker('ind+eng', 1, {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              onProgress?.('Membaca teks jadwal dari gambar...', Math.round(25 + m.progress * 70));
            }
          },
        });
      } catch {
        worker = await createWorker('eng', 1, {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              onProgress?.('Membaca teks jadwal dari gambar...', Math.round(25 + m.progress * 70));
            }
          },
        });
      }

      const {
        data: { text },
      } = await worker.recognize(url);
      await worker.terminate();
      onProgress?.('Selesai membaca gambar', 100);
      return text;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  throw new Error('Format file belum didukung. Gunakan gambar (PNG/JPG/WebP), PDF, CSV, atau TXT.');
}

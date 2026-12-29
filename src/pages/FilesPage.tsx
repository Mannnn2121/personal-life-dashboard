import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  FileText,
  Folder,
  Image as ImageIcon,
  Lock,
  Plus,
  Search,
  Star,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import type { FileFolder, FileKind, StoredFile } from '../types';
import { useApp } from '../context/AppContext';
import { decryptText, encryptText, getFilePayload, hashPin } from '../db/storage';
import { formatFileSize, formatRelativeDay } from '../utils/format';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

type FolderFilter = 'semua' | FileFolder | 'favorit';

export function FilesPage() {
  const {
    state,
    setView,
    addStoredFile,
    updateStoredFile,
    markFileOpened,
    deleteStoredFile,
    unlockedPin,
    setUnlockedPin,
    notify,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [folderFilter, setFolderFilter] = useState<FolderFilter>('semua');
  const [kindFilter, setKindFilter] = useState<'semua' | FileKind>('semua');
  const [search, setSearch] = useState('');

  // Create note modal
  const [noteModal, setNoteModal] = useState(false);
  const [noteName, setNoteName] = useState('');
  const [noteFolder, setNoteFolder] = useState<FileFolder>('pribadi');
  const [noteContent, setNoteContent] = useState('');
  const [noteProtect, setNoteProtect] = useState(false);

  // Preview modal
  const [previewFile, setPreviewFile] = useState<StoredFile | null>(null);
  const [previewContent, setPreviewContent] = useState<string | null>(null);

  // PIN unlock dialog
  const [pinPromptFile, setPinPromptFile] = useState<StoredFile | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<StoredFile | null>(null);

  const folderCounts = useMemo(() => ({
    kuliah: state.files.filter((f) => f.folder === 'kuliah').length,
    keuangan: state.files.filter((f) => f.folder === 'keuangan').length,
    pribadi: state.files.filter((f) => f.folder === 'pribadi').length,
    favorit: state.files.filter((f) => f.isFavorite).length,
  }), [state.files]);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.files
      .filter((f) => {
        if (folderFilter === 'favorit' && !f.isFavorite) return false;
        if (folderFilter !== 'semua' && folderFilter !== 'favorit' && f.folder !== folderFilter) return false;
        if (kindFilter !== 'semua' && f.kind !== kindFilter) return false;
        if (q && !f.name.toLowerCase().includes(q) && !f.folder.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.lastOpenedAt.localeCompare(a.lastOpenedAt));
  }, [state.files, folderFilter, kindFilter, search]);

  const openFilePreview = async (file: StoredFile, pinOverride?: string) => {
    if (file.isProtected) {
      const activePin = pinOverride ?? unlockedPin;
      if (!activePin) {
        setPinPromptFile(file);
        setPinInput('');
        setPinError(null);
        return;
      }
      try {
        const plain = file.encryptedText
          ? await decryptText(file.encryptedText, activePin)
          : file.previewNote ?? '';
        setPreviewContent(plain);
      } catch {
        setPinPromptFile(file);
        setPinInput('');
        setPinError('PIN tidak cocok untuk membuka dokumen ini.');
        return;
      }
    } else {
      const stored = await getFilePayload(file.id);
      setPreviewContent(stored ?? file.previewNote ?? 'Tidak ada pratinjau isi file.');
    }
    markFileOpened(file.id);
    setPreviewFile(file);
  };

  const handlePinUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinPromptFile) return;
    if (state.profile.pinHash) {
      const hashed = await hashPin(pinInput);
      if (hashed !== state.profile.pinHash) {
        setPinError('PIN yang dimasukkan salah.');
        return;
      }
    }
    setUnlockedPin(pinInput);
    const target = pinPromptFile;
    setPinPromptFile(null);
    await openFilePreview(target, pinInput);
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteName.trim() || !noteContent.trim()) return;
    if (noteProtect && !state.profile.pinHash) {
      notify('Atur PIN dulu di menu Profil untuk mengenkripsi dokumen sensitif.', 'warn');
      return;
    }
    if (noteProtect && !unlockedPin) {
      notify('Buka kunci PIN dulu di menu Profil atau saat membuka dokumen terproteksi.', 'warn');
      return;
    }

    const encryptedText =
      noteProtect && unlockedPin ? await encryptText(noteContent.trim(), unlockedPin) : undefined;

    await addStoredFile(
      {
        name: noteName.trim().endsWith('.txt') ? noteName.trim() : `${noteName.trim()}.txt`,
        folder: noteFolder,
        kind: 'text',
        mimeType: 'text/plain',
        sizeBytes: new Blob([noteContent]).size,
        isFavorite: false,
        isProtected: noteProtect,
        encryptedText,
        previewNote: noteProtect ? undefined : noteContent.trim(),
      },
      noteProtect ? undefined : noteContent.trim()
    );
    setNoteName('');
    setNoteContent('');
    setNoteProtect(false);
    setNoteModal(false);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      notify('Ukuran file maksimal 4 MB agar tetap ringan disimpan secara offline.', 'warn');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const result = String(reader.result ?? '');
      const kind: FileKind = file.type.includes('pdf')
        ? 'pdf'
        : file.type.startsWith('image/')
          ? 'image'
          : file.type.startsWith('text/')
            ? 'text'
            : 'other';
      const targetFolder: FileFolder =
        folderFilter === 'kuliah' || folderFilter === 'keuangan' || folderFilter === 'pribadi'
          ? folderFilter
          : 'pribadi';

      await addStoredFile(
        {
          name: file.name,
          folder: targetFolder,
          kind,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          isFavorite: false,
          isProtected: false,
          previewNote: kind === 'text' ? result.slice(0, 4000) : undefined,
        },
        result
      );
    };
    if (file.type.startsWith('text/')) reader.readAsText(file);
    else reader.readAsDataURL(file);
    e.target.value = '';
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
          <h1 className="text-2xl sm:text-3xl font-bold text-[#24343A]">Dokumen</h1>
          <p className="text-sm text-[#55666C]">Folder rapi untuk kuliah, keuangan, pribadi, dan favorit.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/*,.txt,.md,.csv,.json"
            className="hidden"
            onChange={handleUploadFile}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary"
          >
            <Upload className="w-4 h-4" /> Unggah file
          </button>
          <button type="button" onClick={() => setNoteModal(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Buat catatan
          </button>
        </div>
      </div>

      {/* Folder cards matching PDF Page 9 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(
          [
            { id: 'kuliah', label: 'Kuliah', count: folderCounts.kuliah, cls: 'bg-[#E8EFF4] border-[#CDDCE6]' },
            { id: 'keuangan', label: 'Keuangan', count: folderCounts.keuangan, cls: 'bg-[#F8EEDC] border-[#EAD8B7]' },
            { id: 'pribadi', label: 'Pribadi', count: folderCounts.pribadi, cls: 'bg-[#EFEBF3] border-[#DCD2E6]' },
            { id: 'favorit', label: 'Favorit', count: folderCounts.favorit, cls: 'bg-[#EAF2EE] border-[#CBE0D5]' },
          ] as { id: FolderFilter; label: string; count: number; cls: string }[]
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFolderFilter(folderFilter === f.id ? 'semua' : f.id)}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${f.cls} ${
              folderFilter === f.id ? 'ring-2 ring-[#285B59] ring-offset-2 ring-offset-[#F7F6F1]' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#24343A]">{f.label}</span>
              {f.id === 'favorit' ? (
                <Star className="w-4 h-4 text-[#285B59] fill-[#A9C4B5]" />
              ) : (
                <Folder className="w-4 h-4 text-[#55666C]" />
              )}
            </div>
            <div className="text-xs text-[#55666C] mt-1">{f.count} file</div>
          </button>
        ))}
      </div>

      {/* Search & kind filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#55666C] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama dokumen..."
            className="input-calm !pl-10"
          />
        </div>
        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as 'semua' | FileKind)}
          className="input-calm sm:w-44"
        >
          <option value="semua">Semua jenis</option>
          <option value="pdf">PDF</option>
          <option value="image">Gambar</option>
          <option value="text">Teks / Catatan</option>
        </select>
      </div>

      {/* File list */}
      {filteredFiles.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title="Belum ada dokumen di sini"
          description="Unggah PDF, gambar, atau buat catatan baru. Semua tersimpan secara lokal di perangkatmu."
          actionLabel="Buat catatan baru"
          onAction={() => setNoteModal(true)}
        />
      ) : (
        <div className="space-y-2.5">
          {filteredFiles.map((file) => (
            <div key={file.id} className="card-calm p-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => openFilePreview(file)}
                className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#F2F0E8] text-[#285B59] flex items-center justify-center shrink-0">
                  {file.isProtected ? (
                    <Lock className="w-5 h-5" />
                  ) : file.kind === 'image' ? (
                    <ImageIcon className="w-5 h-5" />
                  ) : (
                    <FileText className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#24343A] truncate">{file.name}</div>
                  <div className="text-xs text-[#55666C] mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span className="capitalize">{file.folder}</span>
                    <span>• {formatFileSize(file.sizeBytes)}</span>
                    <span>• Dibuka {formatRelativeDay(file.lastOpenedAt)}</span>
                    {file.isProtected && <Badge tone="amber">Terkunci PIN</Badge>}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => updateStoredFile({ ...file, isFavorite: !file.isFavorite })}
                  className="btn-ghost !min-h-[38px] !px-2"
                  aria-label="Tandai favorit"
                >
                  <Star
                    className={`w-4 h-4 ${
                      file.isFavorite ? 'text-[#285B59] fill-[#A9C4B5]' : 'text-[#8A989E]'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(file)}
                  className="btn-ghost !min-h-[38px] !px-2 text-[#8E3030]"
                  aria-label={`Hapus ${file.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Note Modal */}
      <Modal
        open={noteModal}
        onClose={() => setNoteModal(false)}
        isDirty={noteName.trim().length > 0 || noteContent.trim().length > 0}
        title="Buat catatan dokumen"
      >
        <form onSubmit={handleCreateNote} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Nama file / judul</label>
            <input type="text" value={noteName} onChange={(e) => setNoteName(e.target.value)} className="input-calm" placeholder="Mis: Nomor Penting Keluarga" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Folder</label>
            <select value={noteFolder} onChange={(e) => setNoteFolder(e.target.value as FileFolder)} className="input-calm">
              <option value="pribadi">Pribadi</option>
              <option value="kuliah">Kuliah</option>
              <option value="keuangan">Keuangan</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Isi catatan</label>
            <textarea rows={4} value={noteContent} onChange={(e) => setNoteContent(e.target.value)} className="input-calm py-2" />
          </div>
          <label className="flex items-center gap-2.5 text-sm text-[#24343A] cursor-pointer p-3 rounded-xl bg-[#FAF9F5] border border-[#E4E1D6]">
            <input
              type="checkbox"
              checked={noteProtect}
              onChange={(e) => setNoteProtect(e.target.checked)}
              className="w-4 h-4 accent-[#285B59]"
            />
            <span>Enkripsi dokumen ini dengan PIN Profil (AES-GCM lokal)</span>
          </label>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setNoteModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan dokumen</button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewFile)}
        onClose={() => {
          setPreviewFile(null);
          setPreviewContent(null);
        }}
        title={previewFile?.name ?? 'Pratinjau'}
        subtitle={previewFile ? `Folder ${previewFile.folder} • ${formatFileSize(previewFile.sizeBytes)}` : ''}
        size="lg"
      >
        {previewFile?.kind === 'image' && previewContent?.startsWith('data:image') ? (
          <img src={previewContent} alt={previewFile.name} className="max-w-full rounded-2xl mx-auto border border-[#E4E1D6]" />
        ) : previewFile?.kind === 'pdf' && previewContent?.startsWith('data:application/pdf') ? (
          <iframe src={previewContent} title={previewFile.name} className="w-full h-[60vh] rounded-2xl border border-[#E4E1D6]" />
        ) : (
          <div className="p-4 rounded-2xl bg-[#FAF9F5] border border-[#E4E1D6] text-sm text-[#24343A] whitespace-pre-wrap leading-relaxed min-h-[160px]">
            {previewContent}
          </div>
        )}
      </Modal>

      {/* PIN Unlock Modal */}
      <Modal
        open={Boolean(pinPromptFile)}
        onClose={() => setPinPromptFile(null)}
        title="Dokumen dilindungi PIN"
        subtitle="Masukkan PIN keamananmu untuk mendekripsi isi dokumen."
        size="sm"
      >
        <form onSubmit={handlePinUnlock} className="space-y-4">
          {pinError && <div className="p-3 rounded-xl bg-[#FBECEC] text-[#8E3030] text-sm">{pinError}</div>}
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError(null);
            }}
            placeholder="Masukkan PIN"
            className="input-calm text-center tracking-widest text-lg"
          />
          <button type="submit" className="btn-primary w-full">
            <Unlock className="w-4 h-4" /> Buka dokumen
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus dokumen?"
        description={`"${deleteTarget?.name}" akan dihapus permanen dari penyimpanan lokal perangkat ini.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await deleteStoredFile(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

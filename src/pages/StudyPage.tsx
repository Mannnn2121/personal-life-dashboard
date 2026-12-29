import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  FileText,
  FileUp,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  User,
} from 'lucide-react';
import type { Course, CourseAlarmMode, StudyTaskStatus, TaskPriority } from '../types';
import { useApp } from '../context/AppContext';
import { formatRelativeDay, getDayName, toLocalDateISO } from '../utils/format';
import {
  formatReminderLead,
  getAlarmModeLabel,
  getEffectiveAlarmMode,
  requestNotificationPermissionIfNeeded,
} from '../utils/courseAlarm';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { ScheduleUploadModal } from '../components/study/ScheduleUploadModal';

type StudyTab = 'jadwal' | 'tugas' | 'materi';

export function StudyPage() {
  const {
    state,
    setView,
    addCourse,
    updateCourse,
    deleteCourse,
    triggerTestAlarm,
    addStudyTask,
    updateStudyTask,
    deleteStudyTask,
    addStudyMaterial,
    deleteStudyMaterial,
    notify,
  } = useApp();

  const [tab, setTab] = useState<StudyTab>('tugas');
  const [searchMat, setSearchMat] = useState('');

  // Modals
  const [courseModal, setCourseModal] = useState(false);
  const [uploadModal, setUploadModal] = useState(false);
  const [alarmEditCourse, setAlarmEditCourse] = useState<Course | null>(null);
  const [editAlarmMode, setEditAlarmMode] = useState<CourseAlarmMode>('silent');
  const [editLeadValue, setEditLeadValue] = useState('15');
  const [editLeadUnit, setEditLeadUnit] = useState<'menit' | 'jam'>('menit');
  const [taskModal, setTaskModal] = useState(false);
  const [matModal, setMatModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'course' | 'task' | 'mat'; id: string; label: string } | null>(null);

  // Course form
  const [cName, setCName] = useState('');
  const [cLecturer, setCLecturer] = useState('');
  const [cDay, setCDay] = useState(String(new Date().getDay()));
  const [cStart, setCStart] = useState('08:00');
  const [cEnd, setCEnd] = useState('09:40');
  const [cLoc, setCLoc] = useState('');
  const [cRemVal, setCRemVal] = useState('15');
  const [cRemUnit, setCRemUnit] = useState<'menit' | 'jam'>('menit');
  const [cAlarmMode, setCAlarmMode] = useState<CourseAlarmMode>('silent');

  // Task form
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tCourse, setTCourse] = useState('');
  const [tDue, setTDue] = useState(toLocalDateISO());
  const [tPriority, setTPriority] = useState<TaskPriority>('sedang');

  // Material form
  const [mTitle, setMTitle] = useState('');
  const [mCourse, setMCourse] = useState('');
  const [mType, setMType] = useState<'catatan' | 'pdf' | 'tautan'>('catatan');
  const [mContent, setMContent] = useState('');
  const [mTags, setMTags] = useState('');

  const [formErr, setFormErr] = useState<string | null>(null);

  const todayDow = new Date().getDay();
  const nextClass = useMemo(
    () => state.courses.filter((c) => c.dayOfWeek === todayDow).sort((a, b) => a.startTime.localeCompare(b.startTime))[0],
    [state.courses, todayDow]
  );

  const doneCount = state.studyTasks.filter((t) => t.status === 'selesai').length;
  const pendingTasks = state.studyTasks
    .filter((t) => t.status !== 'selesai')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const filteredMaterials = useMemo(() => {
    const q = searchMat.trim().toLowerCase();
    if (!q) return state.studyMaterials;
    return state.studyMaterials.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.courseName.toLowerCase().includes(q) ||
        m.content.toLowerCase().includes(q) ||
        m.tags.some((tg) => tg.toLowerCase().includes(q))
    );
  }, [state.studyMaterials, searchMat]);

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) {
      setFormErr('Nama mata kuliah wajib diisi.');
      return;
    }
    const rawLead = Number(cRemVal);
    if (cAlarmMode !== 'off' && (Number.isNaN(rawLead) || rawLead < 0)) {
      setFormErr('Waktu alarm tidak boleh bernilai negatif.');
      return;
    }
    const reminderMinutes = Math.max(0, Math.round(cRemUnit === 'jam' ? rawLead * 60 : rawLead));
    if (cAlarmMode !== 'off') {
      await requestNotificationPermissionIfNeeded();
    }
    addCourse({
      name: cName.trim(),
      lecturer: cLecturer.trim() || '-',
      dayOfWeek: Number(cDay),
      startTime: cStart,
      endTime: cEnd,
      location: cLoc.trim() || '-',
      reminderMinutes,
      alarmMode: cAlarmMode,
    });
    setCName('');
    setCLecturer('');
    setCLoc('');
    setCRemVal('15');
    setCRemUnit('menit');
    setCAlarmMode('silent');
    setFormErr(null);
    setCourseModal(false);
  };

  const openAlarmEditor = (course: Course) => {
    setAlarmEditCourse(course);
    setEditAlarmMode(getEffectiveAlarmMode(course));
    if (course.reminderMinutes >= 60 && course.reminderMinutes % 60 === 0) {
      setEditLeadValue(String(course.reminderMinutes / 60));
      setEditLeadUnit('jam');
    } else {
      setEditLeadValue(String(course.reminderMinutes));
      setEditLeadUnit('menit');
    }
  };

  const handleSaveAlarmEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alarmEditCourse) return;
    const raw = Math.max(0, Number(editLeadValue) || 0);
    const reminderMinutes = Math.round(editLeadUnit === 'jam' ? raw * 60 : raw);
    if (editAlarmMode !== 'off') {
      await requestNotificationPermissionIfNeeded();
    }
    updateCourse({ ...alarmEditCourse, alarmMode: editAlarmMode, reminderMinutes });
    notify(`Pengaturan alarm ${alarmEditCourse.name} diperbarui`, 'success');
    setAlarmEditCourse(null);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) {
      setFormErr('Judul tugas wajib diisi.');
      return;
    }
    addStudyTask({
      title: tTitle.trim(),
      description: tDesc.trim(),
      courseName: tCourse.trim() || 'Umum',
      dueDate: tDue,
      priority: tPriority,
      status: 'belum_dimulai',
    });
    setTTitle('');
    setTDesc('');
    setTCourse('');
    setFormErr(null);
    setTaskModal(false);
  };

  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim() || !mContent.trim()) {
      setFormErr('Judul dan isi catatan/tautan materi wajib diisi.');
      return;
    }
    addStudyMaterial({
      title: mTitle.trim(),
      courseName: mCourse.trim() || 'Umum',
      type: mType,
      content: mContent.trim(),
      tags: mTags
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
    });
    setMTitle('');
    setMCourse('');
    setMContent('');
    setMTags('');
    setFormErr(null);
    setMatModal(false);
  };

  const cycleTaskStatus = (s: StudyTaskStatus): StudyTaskStatus =>
    s === 'belum_dimulai' ? 'berjalan' : s === 'berjalan' ? 'selesai' : 'belum_dimulai';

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
          <h1 className="text-2xl sm:text-3xl font-bold text-[#24343A]">Study & Akademik</h1>
          <p className="text-sm text-[#55666C]">Jadwal kuliah, tugas mendatang, dan catatan materi.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {tab === 'jadwal' && (
            <button
              type="button"
              onClick={() => setUploadModal(true)}
              className="btn-secondary"
            >
              <FileUp className="w-4 h-4 text-[#285B59]" />
              Unggah jadwal
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setFormErr(null);
              if (tab === 'jadwal') setCourseModal(true);
              else if (tab === 'tugas') setTaskModal(true);
              else setMatModal(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            {tab === 'jadwal' ? 'Tambah jadwal' : tab === 'tugas' ? 'Tambah tugas' : 'Tambah materi'}
          </button>
        </div>
      </div>

      {/* Summary banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[#E8EFF4] border border-[#CDDCE6]">
          <div className="text-xs font-semibold text-[#294A60]">Kelas berikutnya</div>
          <div className="text-base font-bold text-[#24343A] mt-1 truncate">
            {nextClass ? nextClass.name : 'Tidak ada kelas hari ini'}
          </div>
          <div className="text-xs text-[#55666C] mt-0.5">
            {nextClass ? `${nextClass.startTime} • ${nextClass.location}` : 'Silakan cek tab Jadwal.'}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#F8EEDC] border border-[#EAD8B7]">
          <div className="text-xs font-semibold text-[#7A5416]">Tugas tertunda</div>
          <div className="text-base font-bold text-[#24343A] mt-1">{pendingTasks.length} tugas</div>
          <div className="text-xs text-[#55666C] mt-0.5">
            {pendingTasks[0] ? `Terdekat: ${pendingTasks[0].title}` : 'Semua tugas selesai'}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#EAF2EE] border border-[#CBE0D5]">
          <div className="text-xs font-semibold text-[#285B59]">Tugas selesai</div>
          <div className="text-base font-bold text-[#24343A] mt-1">{doneCount} tugas</div>
          <div className="text-xs text-[#55666C] mt-0.5">{state.studyMaterials.length} materi tersimpan</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 rounded-2xl bg-[#ECE9DF] gap-1 w-full sm:w-auto">
        {(
          [
            { id: 'tugas', label: 'Tugas' },
            { id: 'jadwal', label: 'Jadwal Kuliah' },
            { id: 'materi', label: 'Materi' },
          ] as { id: StudyTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex-1 sm:flex-initial min-h-[42px] px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              tab === item.id ? 'bg-white text-[#285B59] shadow-sm' : 'text-[#55666C] hover:text-[#24343A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'tugas' && (
        <div className="space-y-3">
          {state.studyTasks.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-6 h-6" />}
              title="Belum ada tugas kuliah"
              description="Catat tugas mendatang lengkap dengan tenggat dan prioritas agar mudah dipantau."
              actionLabel="Tambah tugas pertama"
              onAction={() => setTaskModal(true)}
            />
          ) : (
            state.studyTasks
              .slice()
              .sort((a, b) => Number(a.status === 'selesai') - Number(b.status === 'selesai') || a.dueDate.localeCompare(b.dueDate))
              .map((t) => {
                const isDone = t.status === 'selesai';
                return (
                  <div
                    key={t.id}
                    className={`card-calm p-4 sm:p-5 flex items-start justify-between gap-3 ${
                      isDone ? 'opacity-70 bg-[#FAF9F5]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => updateStudyTask({ ...t, status: cycleTaskStatus(t.status) })}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-[#285B59] mt-0.5 shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#8A989E] mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className={`text-base font-bold ${isDone ? 'line-through text-[#55666C]' : 'text-[#24343A]'}`}>
                          {t.title}
                        </div>
                        <div className="text-xs text-[#55666C] mt-0.5">{t.courseName}</div>
                        {t.description && (
                          <p className="text-sm text-[#55666C] mt-1.5 leading-relaxed">{t.description}</p>
                        )}
                        <div className="flex flex-wrap gap-2 mt-2.5">
                          <Badge tone={t.priority === 'tinggi' ? 'amber' : t.priority === 'sedang' ? 'blue' : 'neutral'}>
                            Prioritas {t.priority}
                          </Badge>
                          <Badge tone={isDone ? 'sage' : 'teal'}>
                            {isDone ? 'Selesai' : t.status === 'berjalan' ? 'Berjalan' : 'Belum dimulai'}
                          </Badge>
                          <Badge tone="neutral">
                            <Calendar className="w-3 h-3" /> {formatRelativeDay(t.dueDate)}
                          </Badge>
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ kind: 'task', id: t.id, label: t.title })}
                      className="btn-ghost !min-h-[40px] !px-2.5 text-[#8E3030]"
                      aria-label={`Hapus tugas ${t.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
          )}
        </div>
      )}

      {tab === 'jadwal' && (
        <div className="space-y-4">
          {/* Prominent Upload Schedule Banner */}
          <div className="p-4 sm:p-5 rounded-3xl bg-[#EAF2EE] border border-[#CBE0D5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white text-[#285B59] flex items-center justify-center shrink-0">
                <FileUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#24343A]">
                  Punya screenshot KRS, PDF, atau daftar jadwal?
                </h3>
                <p className="text-xs text-[#55666C] mt-0.5 leading-relaxed">
                  Unggah untuk mendeteksi mata kuliah, dosen, dan jam otomatis — lalu atur alarm tanpa suara atau dengan suara.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUploadModal(true)}
              className="btn-primary shrink-0"
            >
              <FileUp className="w-4 h-4" />
              Unggah jadwal
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {state.courses.length === 0 ? (
              <div className="md:col-span-2">
                <EmptyState
                  icon={<Calendar className="w-6 h-6" />}
                  title="Belum ada jadwal kuliah"
                  description="Unggah file jadwal untuk deteksi otomatis, atau tambahkan mata kuliah secara manual."
                  actionLabel="Unggah jadwal kuliah"
                  onAction={() => setUploadModal(true)}
                />
              </div>
            ) : (
              state.courses
                .slice()
                .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
                .map((c) => {
                  const mode = getEffectiveAlarmMode(c);
                  return (
                    <div key={c.id} className="card-calm p-5 flex flex-col justify-between gap-3">
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Badge tone={c.dayOfWeek === todayDow ? 'teal' : 'blue'}>
                              {getDayName(c.dayOfWeek)} • {c.startTime}–{c.endTime}
                            </Badge>
                            <h3 className="text-base font-bold text-[#24343A] mt-2">{c.name}</h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ kind: 'course', id: c.id, label: c.name })}
                            className="btn-ghost !min-h-[38px] !px-2 text-[#8E3030]"
                            aria-label={`Hapus ${c.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="text-sm text-[#55666C] flex items-center gap-2">
                          <User className="w-4 h-4 shrink-0" /> {c.lecturer}
                        </div>
                        <div className="text-sm text-[#55666C] flex items-center gap-2">
                          <MapPin className="w-4 h-4 shrink-0" /> {c.location}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#F0EDE3] flex flex-wrap items-center justify-between gap-2">
                        <Badge tone={mode === 'sound' ? 'amber' : mode === 'silent' ? 'blue' : 'neutral'}>
                          {mode === 'sound' ? (
                            <BellRing className="w-3.5 h-3.5" />
                          ) : mode === 'silent' ? (
                            <Bell className="w-3.5 h-3.5" />
                          ) : (
                            <BellOff className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {mode === 'off'
                              ? 'Alarm mati'
                              : `${getAlarmModeLabel(c)} • ${formatReminderLead(c.reminderMinutes)}`}
                          </span>
                        </Badge>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openAlarmEditor(c)}
                            className="min-h-[34px] px-2.5 rounded-xl bg-[#F2F0E8] hover:bg-[#E7E4D9] text-xs font-semibold text-[#24343A] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" /> Ubah alarm
                          </button>
                          {mode !== 'off' && (
                            <button
                              type="button"
                              onClick={() => triggerTestAlarm(c)}
                              className="min-h-[34px] px-2.5 rounded-xl bg-white border border-[#DFDCD0] hover:bg-[#FAF9F5] text-xs font-semibold text-[#285B59] cursor-pointer"
                            >
                              Uji
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {tab === 'materi' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#55666C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchMat}
              onChange={(e) => setSearchMat(e.target.value)}
              placeholder="Cari judul materi, mata kuliah, atau tag..."
              className="input-calm !pl-10"
            />
          </div>

          {filteredMaterials.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-6 h-6" />}
              title="Belum ada materi tersimpan"
              description="Simpan catatan kuliah, rangkuman, atau tautan materi. Otomatis terhubung ke folder Dokumen Kuliah."
              actionLabel="Tambah materi"
              onAction={() => setMatModal(true)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredMaterials.map((m) => (
                <div key={m.id} className="card-calm p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Badge tone="blue">{m.type.toUpperCase()} • {m.courseName}</Badge>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete({ kind: 'mat', id: m.id, label: m.title })}
                        className="btn-ghost !min-h-[36px] !px-2 text-[#8E3030]"
                        aria-label={`Hapus materi ${m.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="text-base font-bold text-[#24343A] mt-2">{m.title}</h3>
                    <p className="text-sm text-[#55666C] mt-1.5 leading-relaxed whitespace-pre-line">
                      {m.content}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0EDE3]">
                    <div className="flex flex-wrap gap-1.5">
                      {m.tags.map((tg) => (
                        <span key={tg} className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F2F0E8] text-[#55666C]">
                          #{tg}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setView('files')}
                      className="text-xs font-semibold text-[#285B59] hover:underline cursor-pointer"
                    >
                      Buka di Dokumen
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Course Modal */}
      <Modal
        open={courseModal}
        onClose={() => setCourseModal(false)}
        isDirty={cName.trim().length > 0}
        title="Tambah jadwal kuliah"
      >
        <form onSubmit={handleAddCourse} className="space-y-3.5">
          {formErr && <div className="p-3 rounded-xl bg-[#FBECEC] text-[#8E3030] text-sm">{formErr}</div>}
          <div>
            <label className="block text-sm font-semibold mb-1">Mata kuliah</label>
            <input type="text" value={cName} onChange={(e) => setCName(e.target.value)} className="input-calm" placeholder="Mis: Jaringan Komputer" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Dosen</label>
            <input type="text" value={cLecturer} onChange={(e) => setCLecturer(e.target.value)} className="input-calm" placeholder="Nama dosen" />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-sm font-semibold mb-1">Hari</label>
              <select value={cDay} onChange={(e) => setCDay(e.target.value)} className="input-calm">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <option key={d} value={d}>{getDayName(d)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Mulai</label>
              <input type="time" value={cStart} onChange={(e) => setCStart(e.target.value)} className="input-calm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Selesai</label>
              <input type="time" value={cEnd} onChange={(e) => setCEnd(e.target.value)} className="input-calm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Lokasi / Tautan</label>
            <input type="text" value={cLoc} onChange={(e) => setCLoc(e.target.value)} className="input-calm" placeholder="Ruang / link meet" />
          </div>

          <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-[#E4E1D6] space-y-3">
            <label className="block text-sm font-bold text-[#24343A]">Pengingat / Alarm kuliah</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'silent', label: 'Tanpa suara' },
                  { id: 'sound', label: 'Dengan suara' },
                  { id: 'off', label: 'Mati' },
                ] as { id: CourseAlarmMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCAlarmMode(m.id)}
                  className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    cAlarmMode === m.id
                      ? 'bg-[#285B59] text-white border-[#285B59]'
                      : 'bg-white text-[#55666C] border-[#DFDCD0]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {cAlarmMode !== 'off' && (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  value={cRemVal}
                  onChange={(e) => setCRemVal(e.target.value)}
                  className="input-calm w-24 !min-h-[40px]"
                />
                <select
                  value={cRemUnit}
                  onChange={(e) => setCRemUnit(e.target.value as 'menit' | 'jam')}
                  className="input-calm w-28 !min-h-[40px]"
                >
                  <option value="menit">menit</option>
                  <option value="jam">jam</option>
                </select>
                <span className="text-xs text-[#55666C]">sebelum mulai</span>
              </div>
            )}
          </div>

          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setCourseModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan jadwal</button>
          </div>
        </form>
      </Modal>

      {/* Add Study Task Modal */}
      <Modal
        open={taskModal}
        onClose={() => setTaskModal(false)}
        isDirty={tTitle.trim().length > 0}
        title="Tambah tugas kuliah"
      >
        <form onSubmit={handleAddTask} className="space-y-3.5">
          {formErr && <div className="p-3 rounded-xl bg-[#FBECEC] text-[#8E3030] text-sm">{formErr}</div>}
          <div>
            <label className="block text-sm font-semibold mb-1">Judul tugas</label>
            <input type="text" value={tTitle} onChange={(e) => setTTitle(e.target.value)} className="input-calm" placeholder="Mis: Makalah etika profesi" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Mata kuliah</label>
            <input type="text" value={tCourse} onChange={(e) => setTCourse(e.target.value)} list="course-list" className="input-calm" placeholder="Pilih atau ketik" />
            <datalist id="course-list">
              {state.courses.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">Tenggat</label>
              <input type="date" value={tDue} onChange={(e) => setTDue(e.target.value)} className="input-calm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Prioritas</label>
              <select value={tPriority} onChange={(e) => setTPriority(e.target.value as TaskPriority)} className="input-calm">
                <option value="rendah">Rendah</option>
                <option value="sedang">Sedang</option>
                <option value="tinggi">Tinggi</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Deskripsi singkat (opsional)</label>
            <textarea rows={2} value={tDesc} onChange={(e) => setTDesc(e.target.value)} className="input-calm py-2" />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setTaskModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan tugas</button>
          </div>
        </form>
      </Modal>

      {/* Add Material Modal */}
      <Modal
        open={matModal}
        onClose={() => setMatModal(false)}
        isDirty={mTitle.trim().length > 0 || mContent.trim().length > 0}
        title="Tambah materi kuliah"
        subtitle="Otomatis ikut tersimpan di Dokumen > Kuliah."
      >
        <form onSubmit={handleAddMaterial} className="space-y-3.5">
          {formErr && <div className="p-3 rounded-xl bg-[#FBECEC] text-[#8E3030] text-sm">{formErr}</div>}
          <div>
            <label className="block text-sm font-semibold mb-1">Judul materi</label>
            <input type="text" value={mTitle} onChange={(e) => setMTitle(e.target.value)} className="input-calm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1">Mata kuliah</label>
              <input type="text" value={mCourse} onChange={(e) => setMCourse(e.target.value)} list="course-list" className="input-calm" />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Jenis</label>
              <select value={mType} onChange={(e) => setMType(e.target.value as 'catatan' | 'pdf' | 'tautan')} className="input-calm">
                <option value="catatan">Catatan</option>
                <option value="pdf">Referensi PDF</option>
                <option value="tautan">Tautan</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Isi catatan / tautan</label>
            <textarea rows={3} value={mContent} onChange={(e) => setMContent(e.target.value)} className="input-calm py-2" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Tag (pisahkan dengan koma)</label>
            <input type="text" value={mTags} onChange={(e) => setMTags(e.target.value)} className="input-calm" placeholder="uts, rangkuman, bab-3" />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setMatModal(false)} className="btn-secondary flex-1">Batal</button>
            <button type="submit" className="btn-primary flex-1">Simpan materi</button>
          </div>
        </form>
      </Modal>

      <ScheduleUploadModal open={uploadModal} onClose={() => setUploadModal(false)} />

      {/* Edit single course alarm modal */}
      <Modal
        open={Boolean(alarmEditCourse)}
        onClose={() => setAlarmEditCourse(null)}
        title={`Pengaturan alarm • ${alarmEditCourse?.name ?? ''}`}
        subtitle="Pilih notifikasi tanpa suara atau bunyi alarm lembut."
        size="sm"
      >
        <form onSubmit={handleSaveAlarmEdit} className="space-y-4">
          <div className="space-y-2">
            {(
              [
                { id: 'silent', title: 'Alarm tanpa suara (Notifikasi saja)', desc: 'Muncul di pusat pengingat & notifikasi tanpa bunyi.', icon: <Bell className="w-4 h-4 text-[#294A60]" /> },
                { id: 'sound', title: 'Alarm dengan suara', desc: 'Tampil dengan bunyi chime lembut saat waktunya.', icon: <BellRing className="w-4 h-4 text-[#7A5416]" /> },
                { id: 'off', title: 'Matikan alarm', desc: 'Hanya tersimpan sebagai jadwal kuliah.', icon: <BellOff className="w-4 h-4 text-[#55666C]" /> },
              ] as { id: CourseAlarmMode; title: string; desc: string; icon: React.ReactNode }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setEditAlarmMode(opt.id)}
                className={`w-full p-3 rounded-2xl border text-left flex items-start gap-2.5 cursor-pointer ${
                  editAlarmMode === opt.id ? 'bg-[#EAF2EE] border-[#285B59]' : 'bg-[#FAF9F5] border-[#E4E1D6]'
                }`}
              >
                <span className="mt-0.5 shrink-0">{opt.icon}</span>
                <span>
                  <span className="block text-sm font-bold text-[#24343A]">{opt.title}</span>
                  <span className="block text-xs text-[#55666C]">{opt.desc}</span>
                </span>
              </button>
            ))}
          </div>

          {editAlarmMode !== 'off' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#55666C]">
                Nyalakan sebelum kuliah dimulai
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  value={editLeadValue}
                  onChange={(e) => setEditLeadValue(e.target.value)}
                  className="input-calm w-24 !min-h-[42px]"
                />
                <select
                  value={editLeadUnit}
                  onChange={(e) => setEditLeadUnit(e.target.value as 'menit' | 'jam')}
                  className="input-calm w-28 !min-h-[42px]"
                >
                  <option value="menit">menit</option>
                  <option value="jam">jam</option>
                </select>
                <span className="text-xs text-[#55666C]">sebelum mulai</span>
              </div>
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={() => setAlarmEditCourse(null)} className="btn-secondary flex-1">
              Batal
            </button>
            <button type="submit" className="btn-primary flex-1">
              Simpan alarm
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Hapus data?"
        description={`"${confirmDelete?.label}" akan dihapus secara permanen dari catatanmu.`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.kind === 'course') deleteCourse(confirmDelete.id);
          else if (confirmDelete.kind === 'task') deleteStudyTask(confirmDelete.id);
          else deleteStudyMaterial(confirmDelete.id);
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}

import React from 'react';
import { BellRing, Clock, MapPin, User, VolumeX } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatReminderLead } from '../utils/courseAlarm';

export function CourseAlarmBanner() {
  const { activeAlarm, dismissActiveAlarm, setView } = useApp();
  if (!activeAlarm) return null;

  const { course, firedAt } = activeAlarm;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#24343A]/45 backdrop-blur-[2px] p-4"
      role="alertdialog"
      aria-modal="true"
      aria-label={`Pengingat kuliah ${course.name}`}
    >
      <div className="animate-modal w-full max-w-sm bg-white rounded-3xl border border-[#EAD6B3] shadow-2xl overflow-hidden">
        <div className="bg-[#F8EEDC] px-6 py-5 flex items-center gap-3.5 border-b border-[#EAD6B3]">
          <div className="w-12 h-12 rounded-2xl bg-[#285B59] text-white flex items-center justify-center shrink-0 animate-pulse">
            <BellRing className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wide text-[#7A5416]">
              Pengingat Kuliah • {firedAt}
            </div>
            <h2 className="text-lg font-bold text-[#24343A] leading-snug truncate">
              {course.name}
            </h2>
          </div>
        </div>

        <div className="p-6 space-y-3 text-sm text-[#55666C]">
          <div className="flex items-center gap-2.5 text-[#24343A] font-semibold">
            <Clock className="w-4 h-4 text-[#285B59] shrink-0" />
            <span>
              Mulai {course.startTime}–{course.endTime} ({formatReminderLead(course.reminderMinutes)})
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <User className="w-4 h-4 text-[#55666C] shrink-0" />
            <span>{course.lecturer}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[#55666C] shrink-0" />
            <span>{course.location}</span>
          </div>

          <div className="flex flex-col gap-2 pt-4">
            <button
              type="button"
              onClick={dismissActiveAlarm}
              className="btn-primary w-full"
            >
              <VolumeX className="w-4 h-4" />
              Matikan alarm
            </button>
            <button
              type="button"
              onClick={() => {
                dismissActiveAlarm();
                setView('study');
              }}
              className="btn-secondary w-full"
            >
              Lihat jadwal kuliah
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

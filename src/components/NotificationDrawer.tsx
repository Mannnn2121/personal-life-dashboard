import React from 'react';
import { Bell, CheckCheck, ArrowRight, Info, AlertCircle, Dumbbell } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal } from './ui/Modal';

export function NotificationDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const {
    state,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    setView,
  } = useApp();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pusat pengingat"
      subtitle={
        unreadCount > 0
          ? `${unreadCount} pengingat yang mungkin perlu kamu lihat`
          : 'Semua pengingat sudah dibaca. Tenang saja.'
      }
      size="md"
      footer={
        notifications.length > 0 ? (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="btn-secondary w-full"
          >
            <CheckCheck className="w-4 h-4" />
            Tandai semua sudah dibaca
          </button>
        ) : undefined
      }
    >
      {notifications.length === 0 ? (
        <div className="py-10 text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF2EE] text-[#285B59] flex items-center justify-center">
            <Bell className="w-6 h-6" />
          </div>
          <p className="text-sm text-[#55666C] max-w-xs">
            Belum ada pengingat mendesak hari ini. Nikmati aktivitasmu dengan tenang.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => {
            const isRead = state.readNotificationIds.includes(n.id);
            const toneStyle =
              n.tone === 'amber'
                ? 'bg-[#F8EEDC]/70 border-[#EAD6B3]'
                : n.tone === 'sage'
                  ? 'bg-[#EAF2EE]/80 border-[#C9DBD1]'
                  : 'bg-[#E8EFF4]/75 border-[#CDDCE6]';
            const icon =
              n.tone === 'amber' ? (
                <AlertCircle className="w-4 h-4 text-[#7A5416]" />
              ) : n.tone === 'sage' ? (
                <Dumbbell className="w-4 h-4 text-[#285B59]" />
              ) : (
                <Info className="w-4 h-4 text-[#294A60]" />
              );

            return (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  markNotificationRead(n.id);
                  setView(n.targetView);
                  onClose();
                }}
                className={`w-full text-left p-3.5 rounded-2xl border transition-opacity cursor-pointer flex items-start gap-3 ${toneStyle} ${
                  isRead ? 'opacity-65' : ''
                }`}
              >
                <div className="mt-0.5 shrink-0">{icon}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#24343A] truncate">{n.title}</span>
                    {!isRead && (
                      <span className="w-2 h-2 rounded-full bg-[#285B59] shrink-0" aria-label="Baru" />
                    )}
                  </div>
                  <p className="text-xs text-[#55666C] mt-0.5 leading-relaxed">{n.detail}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#55666C] shrink-0 mt-1" />
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

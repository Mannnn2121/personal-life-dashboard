import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[80] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-md pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto animate-modal flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#24343A] text-white shadow-lg border border-white/10"
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-[#A9C4B5] shrink-0" />
          ) : toast.tone === 'warn' ? (
            <AlertCircle className="w-5 h-5 text-[#F8EEDC] shrink-0" />
          ) : (
            <Info className="w-5 h-5 text-[#E8EFF4] shrink-0" />
          )}
          <span className="text-sm font-medium flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="p-1 rounded-lg text-white/70 hover:text-white cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

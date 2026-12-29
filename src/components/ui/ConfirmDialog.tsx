import React from 'react';
import { AlertCircle, Trash2 } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warn';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#24343A]/45 backdrop-blur-[2px] p-4"
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="animate-modal w-full max-w-sm bg-white rounded-3xl border border-[#E4E1D6] p-6 shadow-2xl">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
            tone === 'danger' ? 'bg-[#FBECEC] text-[#8E3030]' : 'bg-[#F8EEDC] text-[#7A5416]'
          }`}
        >
          {tone === 'danger' ? <Trash2 className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
        </div>
        <h3 className="text-lg font-bold text-[#24343A] leading-snug">{title}</h3>
        <p className="text-sm text-[#55666C] mt-2 leading-relaxed">{description}</p>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 mt-6">
          <button type="button" onClick={onCancel} className="btn-secondary w-full sm:w-auto">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-[14px] font-semibold text-sm cursor-pointer transition-colors w-full sm:w-auto ${
              tone === 'danger'
                ? 'bg-[#8E3030] text-white hover:bg-[#752626]'
                : 'bg-[#285B59] text-white hover:bg-[#1E4644]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  isDirty?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  isDirty = false,
  size = 'md',
  footer,
  children,
}: ModalProps) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const requestClose = () => {
    if (isDirty) {
      setConfirmDiscard(true);
    } else {
      onClose();
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, isDirty]);

  if (!open) return null;

  const sizeClass =
    size === 'sm'
      ? 'sm:max-w-md'
      : size === 'lg'
        ? 'sm:max-w-2xl'
        : size === 'xl'
          ? 'sm:max-w-4xl'
          : 'sm:max-w-lg';

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#24343A]/40 backdrop-blur-[2px] p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => {
          if (e.target === e.currentTarget) requestClose();
        }}
      >
        <div
          className={`animate-modal w-full ${sizeClass} max-h-[92vh] sm:max-h-[88vh] flex flex-col bg-[#FFFFFF] rounded-t-3xl sm:rounded-3xl border border-[#E4E1D6] shadow-2xl overflow-hidden`}
        >
          {/* Mobile drag handle visual */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-1">
            <div className="w-10 h-1 rounded-full bg-[#D8D4C7]" />
          </div>

          <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-[#ECE9DF]">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-[#285B59] leading-snug truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="text-sm text-[#55666C] mt-0.5 leading-snug">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="btn-ghost shrink-0 !min-h-[40px] !px-2.5 text-[#55666C]"
              aria-label="Tutup jendela"
            >
              <X className="w-5 h-5" />
              <span className="hidden sm:inline text-sm">Tutup</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 sm:py-5">
            {children}
          </div>

          {footer && (
            <div className="px-5 sm:px-6 py-3.5 border-t border-[#ECE9DF] bg-[#FAF9F5] safe-bottom">
              {footer}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDiscard}
        title="Buang perubahan yang belum disimpan?"
        description="Kamu sudah mengisi beberapa data. Jika ditutup sekarang, perubahan ini tidak akan tersimpan."
        confirmLabel="Ya, buang"
        cancelLabel="Lanjut mengisi"
        tone="warn"
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          onClose();
        }}
      />
    </>
  );
}

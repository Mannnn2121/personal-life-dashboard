import React from 'react';
import { Plus } from 'lucide-react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="card-calm p-8 text-center flex flex-col items-center justify-center gap-3 bg-[#FAF9F5]">
      <div className="w-14 h-14 rounded-2xl bg-[#E7F0EE] text-[#285B59] flex items-center justify-center">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#24343A] mt-1">{title}</h3>
      <p className="text-sm text-[#55666C] max-w-sm leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="btn-primary mt-2">
          <Plus className="w-4 h-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

import React from 'react';

type BadgeTone = 'teal' | 'sage' | 'amber' | 'blue' | 'lavender' | 'neutral' | 'danger';

const TONE_MAP: Record<BadgeTone, string> = {
  teal: 'bg-[#E7F0EE] text-[#285B59] border-[#CFE0DC]',
  sage: 'bg-[#EAF2EE] text-[#285B59] border-[#C9DBD1]',
  amber: 'bg-[#F8EEDC] text-[#7A5416] border-[#EAD6B3]',
  blue: 'bg-[#E8EFF4] text-[#294A60] border-[#CDDCE6]',
  lavender: 'bg-[#EFEBF3] text-[#4F3D63] border-[#DDD3E7]',
  neutral: 'bg-[#F1EFE8] text-[#4A5A60] border-[#DFDCD0]',
  danger: 'bg-[#FBECEC] text-[#8E3030] border-[#ECCBCB]',
};

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

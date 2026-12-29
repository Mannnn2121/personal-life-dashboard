import React, { useState } from 'react';
import { formatDateShort, formatNumber } from '../../utils/format';

export interface BarChartPoint {
  label: string;
  value: number;
  color?: string;
}

interface BarChartProps {
  title: string;
  unit: string;
  dateRangeLabel: string;
  data: BarChartPoint[];
  barColor?: string;
  emptyMessage?: string;
  formatValue?: (val: number) => string;
  height?: number;
}

export function BarChart({
  title,
  unit,
  dateRangeLabel,
  data,
  barColor = '#A9C4B5',
  emptyMessage = 'Belum ada data untuk ditampilkan.',
  formatValue,
  height = 210,
}: BarChartProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const width = 640;
  const padLeft = 58;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 40;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const formatLabel = (raw: string) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return formatDateShort(raw);
    return raw;
  };

  if (data.length === 0) {
    return (
      <div className="card-calm p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h3 className="text-base font-bold text-[#24343A]">{title}</h3>
          <span className="text-xs text-[#55666C]">
            Satuan: {unit} • Rentang: {dateRangeLabel}
          </span>
        </div>
        <div className="h-36 rounded-2xl bg-[#FAF9F5] border border-dashed border-[#DFDCD0] flex items-center justify-center px-4 text-center text-sm text-[#55666C]">
          {emptyMessage}
        </div>
      </div>
    );
  }

  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const step = chartW / data.length;
  const barW = Math.min(48, Math.max(16, step * 0.58));
  const activePoint = activeIdx !== null ? data[activeIdx] : data[data.length - 1];

  const yTicks = [0, 0.5, 1].map((t) => t * maxVal);

  return (
    <div className="card-calm p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="text-base font-bold text-[#24343A]">{title}</h3>
          <p className="text-xs text-[#55666C] mt-0.5">
            Satuan: <strong className="text-[#24343A]">{unit}</strong> • Rentang:{' '}
            <strong className="text-[#24343A]">{dateRangeLabel}</strong>
          </p>
        </div>
        {activePoint && (
          <div className="px-3 py-1.5 rounded-xl bg-[#FAF9F5] border border-[#E4E1D6] text-right">
            <div className="text-sm font-bold text-[#285B59]">
              {formatValue ? formatValue(activePoint.value) : `${formatNumber(activePoint.value)} ${unit}`}
            </div>
            <div className="text-[11px] text-[#55666C]">{formatLabel(activePoint.label)}</div>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label={`${title} (${unit}), rentang ${dateRangeLabel}`}
      >
        {yTicks.map((tick, idx) => {
          const y = padTop + chartH - (tick / maxVal) * chartH;
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#EAE7DC"
                strokeDasharray="4 4"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#55666C"
                fontFamily="inherit"
              >
                {tick >= 10000 ? `${Math.round(tick / 1000)}rb` : formatNumber(Math.round(tick))}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const cx = padLeft + i * step + step / 2;
          const h = Math.max(4, (d.value / maxVal) * chartH);
          const y = padTop + chartH - h;
          const isActive = activeIdx === i;
          return (
            <g
              key={i}
              className="cursor-pointer"
              onMouseEnter={() => setActiveIdx(i)}
              onClick={() => setActiveIdx(i)}
            >
              <rect
                x={cx - barW / 2}
                y={y}
                width={barW}
                height={h}
                rx="8"
                fill={isActive ? '#285B59' : d.color ?? barColor}
                style={{ transition: 'fill 0.15s ease' }}
              />
              <text
                x={cx}
                y={height - 12}
                textAnchor="middle"
                fontSize="11"
                fill="#55666C"
                fontFamily="inherit"
              >
                {formatLabel(d.label).slice(0, 10)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

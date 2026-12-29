import React, { useState } from 'react';
import { formatDateShort, formatNumber } from '../../utils/format';

export interface LineChartPoint {
  label: string; // YYYY-MM-DD or short label
  value: number;
  detail?: string;
}

interface LineChartProps {
  title: string;
  unit: string;
  dateRangeLabel: string;
  data: LineChartPoint[];
  strokeColor?: string;
  emptyMessage?: string;
  decimals?: number;
  height?: number;
}

export function LineChart({
  title,
  unit,
  dateRangeLabel,
  data,
  strokeColor = '#285B59',
  emptyMessage = 'Belum ada data cukup untuk menampilkan grafik.',
  decimals = 0,
  height = 230,
}: LineChartProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const width = 640;
  const padLeft = 56;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 42;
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
          <span className="text-xs font-medium text-[#55666C]">
            Satuan: {unit} • Rentang: {dateRangeLabel}
          </span>
        </div>
        <div className="h-40 rounded-2xl bg-[#FAF9F5] border border-dashed border-[#DFDCD0] flex items-center justify-center px-4 text-center text-sm text-[#55666C]">
          {emptyMessage}
        </div>
      </div>
    );
  }

  const values = data.map((d) => d.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = rawMax - rawMin || Math.max(1, rawMax * 0.2);
  const minVal = Math.max(0, rawMin - spread * 0.18);
  const maxVal = rawMax + spread * 0.18;
  const range = maxVal - minVal || 1;

  const getX = (i: number) =>
    data.length === 1 ? padLeft + chartW / 2 : padLeft + (i / (data.length - 1)) * chartW;
  const getY = (val: number) => padTop + chartH - ((val - minVal) / range) * chartH;

  const points = data.map((d, i) => ({ x: getX(i), y: getY(d.value), ...d }));
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${padTop + chartH} L ${points[0].x} ${padTop + chartH} Z`
      : '';

  const yTicks = [0, 0.5, 1].map((t) => minVal + t * range);
  const labelStep = Math.max(1, Math.ceil(data.length / 6));
  const activePoint = activeIdx !== null ? points[activeIdx] : points[points.length - 1];

  return (
    <div className="card-calm p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold text-[#24343A]">{title}</h3>
          <p className="text-xs text-[#55666C] mt-0.5">
            Satuan: <strong className="text-[#24343A]">{unit}</strong> • Rentang:{' '}
            <strong className="text-[#24343A]">{dateRangeLabel}</strong>
          </p>
        </div>
        {activePoint && (
          <div className="px-3 py-1.5 rounded-xl bg-[#EAF2EE] border border-[#CFE0DC] text-left sm:text-right shrink-0">
            <div className="text-sm font-bold text-[#285B59]">
              {formatNumber(activePoint.value, decimals)} {unit}
            </div>
            <div className="text-[11px] text-[#55666C]">
              {formatLabel(activePoint.label)}
              {activePoint.detail ? ` • ${activePoint.detail}` : ''}
            </div>
          </div>
        )}
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={`${title} (${unit}), rentang ${dateRangeLabel}`}
        >
          {/* Horizontal grid lines */}
          {yTicks.map((tick, idx) => {
            const y = getY(tick);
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
                  {formatNumber(tick, tick < 10 && decimals > 0 ? 1 : 0)}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          {areaPath && <path d={areaPath} fill="#A9C4B5" fillOpacity="0.22" />}

          {/* Line */}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* X-axis labels */}
          {points.map((p, i) => {
            if (i % labelStep !== 0 && i !== points.length - 1) return null;
            return (
              <text
                key={`lbl_${i}`}
                x={p.x}
                y={height - 12}
                textAnchor="middle"
                fontSize="11"
                fill="#55666C"
                fontFamily="inherit"
              >
                {formatLabel(p.label)}
              </text>
            );
          })}

          {/* Data dots with generous hit targets */}
          {points.map((p, i) => {
            const isSelected = activeIdx === i || (activeIdx === null && i === points.length - 1);
            return (
              <g
                key={i}
                className="cursor-pointer"
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => setActiveIdx(i)}
              >
                <circle cx={p.x} cy={p.y} r="16" fill="transparent" />
                {isSelected && <circle cx={p.x} cy={p.y} r="9" fill="#A9C4B5" fillOpacity="0.45" />}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 5.5 : 4}
                  fill={isSelected ? strokeColor : '#FFFFFF'}
                  stroke={strokeColor}
                  strokeWidth="2.5"
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

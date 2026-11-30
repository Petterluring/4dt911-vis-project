import { useMemo } from 'react';
import { scaleLinear } from 'd3';
import { CHART_COLORS, formatNumber } from '../../utils/explorer';

export interface ParallelRow { id: string; label: string; values: (number | null)[]; hypothetical?: boolean }
export interface ParallelAxis { label: string; integer?: boolean }
interface Props {
  axes: ParallelAxis[]; rows: ParallelRow[];
  hoveredId: string | null; onHover: (id: string | null) => void;
}
const WIDTH = 640, HEIGHT = 190, TOP = 34, BOTTOM = 158, LEFT = 50, RIGHT = 590;

export default function ParallelCoordinates({ axes, rows, hoveredId, onHover }: Props) {
  const xs = useMemo(() => axes.map((_, index) => LEFT + (RIGHT - LEFT) * index / Math.max(1, axes.length - 1)), [axes]);
  const scales = useMemo(() => axes.map((_, index) => {
    const values = rows.flatMap(row => row.values[index] == null ? [] : [row.values[index] as number]);
    const min = values.length ? Math.min(...values) : 0, max = values.length ? Math.max(...values) : 1;
    return scaleLinear().domain(min === max ? [min - 1, max + 1] : [min, max]).nice(4).range([BOTTOM, TOP]);
  }), [axes, rows]);
  const paths = useMemo(() => rows.map(row => {
    let path = '', drawing = false;
    row.values.forEach((value, index) => {
      if (value == null) { drawing = false; return; }
      path += `${drawing ? 'L' : 'M'}${xs[index]} ${scales[index](value)}`;
      drawing = true;
    });
    return path;
  }), [rows, xs, scales]);
  const ordered = rows.map((row, index) => ({ row, path: paths[index] })).sort((a, b) => Number(a.row.id === hoveredId) - Number(b.row.id === hoveredId));
  const hovered = rows.find(row => row.id === hoveredId);
  return <svg className="parallel-coordinates" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width="100%" role="group" aria-label="Parallel coordinates of the property comparison">
    {axes.map((axis, index) => <g key={axis.label}>
      <line className="chart-axis" x1={xs[index]} x2={xs[index]} y1={TOP} y2={BOTTOM} />
      <text className="chart-axis-label" x={xs[index]} y={TOP - 14} textAnchor="middle">{axis.label}</text>
      {scales[index].ticks(4).filter(tick => !axis.integer || Number.isInteger(tick)).map(tick => <text key={tick} className="chart-tick" x={xs[index] + 5} y={scales[index](tick)} dy=".35em">{formatNumber(tick)}</text>)}
    </g>)}
    {ordered.map(({ row, path }) => {
      const active = row.id === hoveredId, dimmed = hoveredId != null && !active;
      return <g key={row.id}>
        <path d={path} fill="none" stroke={row.hypothetical ? '#172B36' : CHART_COLORS.high} strokeWidth={active ? 3.5 : row.hypothetical ? 2.5 : 1.8}
          strokeDasharray={row.hypothetical ? '6 3' : undefined} opacity={dimmed ? .25 : .9} strokeLinejoin="round" pointerEvents="none" />
        <path d={path} fill="none" stroke="transparent" strokeWidth={12} onMouseEnter={() => onHover(row.id)} onMouseLeave={() => onHover(null)}>
          <title>{row.label}</title></path>
        {row.values.map((value, index) => {
          if (value == null || row.values[index - 1] != null || row.values[index + 1] != null) return null;
          return <circle key={axes[index].label} cx={xs[index]} cy={scales[index](value)} r={4}
            fill={row.hypothetical ? '#172B36' : CHART_COLORS.high} opacity={dimmed ? .25 : .9}
            onMouseEnter={() => onHover(row.id)} onMouseLeave={() => onHover(null)}>
            <title>{`${row.label}: ${axes[index].label} ${formatNumber(value)}`}</title>
          </circle>;
        })}
      </g>;
    })}
    {hovered && hovered.values.map((value, index) => value == null ? null : <g key={axes[index].label} pointerEvents="none">
      <circle cx={xs[index]} cy={scales[index](value)} r={4.5} fill={CHART_COLORS.priceRange} stroke="#FFFFFF" />
      <text className="parallel-value" x={xs[index] - 8} y={scales[index](value)} dy=".35em" textAnchor="end">{formatNumber(value)}</text>
    </g>)}
  </svg>;
}

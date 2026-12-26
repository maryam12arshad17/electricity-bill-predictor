import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { type BreakdownResponse } from '../types';
import { formatApplianceName, formatUnits } from '../utils/format';

interface BreakdownChartProps {
  breakdown: BreakdownResponse | null;
  isLoading: boolean;
  error: string | null;
}

const SECONDARY_COLORS = [
  '#0F766E',
  '#2563EB',
  '#475569',
  '#0D9488',
  '#64748B',
  '#1E40AF',
  '#94A3B8',
];
const HIGHEST_COLOR = '#D97706';

interface SliceEntry {
  key: string;
  name: string;
  units: number;
  share: number;
  isHighest: boolean;
  color: string;
}

export function BreakdownChart({
  breakdown,
  isLoading,
  error,
}: BreakdownChartProps) {
  const entries: SliceEntry[] = (() => {
    if (!breakdown?.estimated_units) return [];
    const sorted = Object.entries(breakdown.estimated_units)
      .filter(([, val]) => Number.isFinite(val) && val >= 0)
      .sort((a, b) => b[1] - a[1]);
    const total = sorted.reduce((acc, [, val]) => acc + val, 0);
    let secondaryIdx = 0;

    return sorted.map(([key, units]) => {
      const isHighest = key === breakdown.highest_consumer;
      const color = isHighest
        ? HIGHEST_COLOR
        : SECONDARY_COLORS[secondaryIdx++ % SECONDARY_COLORS.length];
      return {
        key,
        name: formatApplianceName(key),
        units,
        share: total > 0 ? (units / total) * 100 : 0,
        isHighest,
        color,
      };
    });
  })();

  const totalUnits = entries.reduce((sum, e) => sum + e.units, 0);
  const highestEntry = entries.find((e) => e.isHighest) || entries[0];

  return (
    <section
      id="breakdown"
      aria-label="Appliance breakdown"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col scroll-mt-24"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Appliance Breakdown
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Estimated monthly share by appliance · highest consumer highlighted in amber
          </p>
        </div>
        {highestEntry ? (
          <span className="text-xs font-medium text-amber-700 font-mono tabular-nums whitespace-nowrap">
            Top: {highestEntry.name} ({highestEntry.share.toFixed(0)}%)
          </span>
        ) : null}
      </div>

      {isLoading ? (
        <div className="h-[260px] flex items-center justify-center">
          <div className="w-44 h-44 rounded-full border-[22px] border-slate-100 animate-pulse" />
        </div>
      ) : error && !breakdown ? (
        <div className="h-[260px] flex flex-col items-center justify-center text-center px-6">
          <p className="text-sm font-medium text-slate-700">
            Breakdown unavailable
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Could not load appliance estimates from the API.
          </p>
        </div>
      ) : entries.length === 0 ? (
        <div className="h-[260px] flex items-center justify-center text-sm text-slate-500">
          Submit your household profile to view the breakdown.
        </div>
      ) : (
        <>
          <div className="relative h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={entries}
                  dataKey="units"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={94}
                  paddingAngle={2}
                  stroke="#ffffff"
                  strokeWidth={2}
                  isAnimationActive={true}
                  animationDuration={450}
                >
                  {entries.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={entry.color}
                      stroke={entry.isHighest ? '#92400E' : '#ffffff'}
                      strokeWidth={entry.isHighest ? 2 : 2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown, name: unknown) => {
                    const num = Number(value);
                    const pct = totalUnits > 0 ? ((num / totalUnits) * 100).toFixed(1) : '0.0';
                    return [`${formatUnits(num)} (${pct}%)`, String(name)];
                  }}
                  contentStyle={{
                    backgroundColor: '#111827',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#F9FAFB',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                  itemStyle={{ color: '#F9FAFB', fontFamily: 'IBM Plex Mono, monospace' }}
                  labelStyle={{ color: '#9CA3AF', marginBottom: '2px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] font-medium text-slate-500">Total</span>
              <span className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                {Math.round(totalUnits)}
              </span>
              <span className="text-[11px] text-slate-400">kWh</span>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-xs font-medium text-slate-500 border-b border-slate-100">
                  <th className="py-2 pr-3 font-medium">Appliance</th>
                  <th className="py-2 px-3 text-right font-medium">Units</th>
                  <th className="py-2 pl-3 text-right font-medium">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {entries.map((entry) => (
                  <tr
                    key={entry.key}
                    className={entry.isHighest ? 'bg-amber-50/70' : 'hover:bg-slate-50/70'}
                  >
                    <td className="py-2 pr-3 flex items-center gap-2.5 text-slate-800">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: entry.color }}
                        aria-hidden="true"
                      />
                      <span className={entry.isHighest ? 'font-semibold text-amber-900' : 'font-medium'}>
                        {entry.name}
                      </span>
                      {entry.isHighest ? (
                        <span className="text-[11px] font-medium text-amber-700">
                          · Highest
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                      {formatUnits(entry.units)}
                    </td>
                    <td className="py-2 pl-3 text-right font-mono tabular-nums text-slate-500">
                      {entry.share.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

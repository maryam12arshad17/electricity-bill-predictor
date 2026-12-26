import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { type AnalysisResponse, MONTH_SHORT_NAMES } from '../types';
import { formatNumber, formatUnits, getMonthName } from '../utils/format';

interface MonthlyTrendChartProps {
  analysis: AnalysisResponse | null;
  selectedMonth: number;
  isLoading: boolean;
  error: string | null;
}

interface MonthDatum {
  monthNum: number;
  label: string;
  fullName: string;
  units: number;
}

export function MonthlyTrendChart({
  analysis,
  selectedMonth,
  isLoading,
  error,
}: MonthlyTrendChartProps) {
  const data: MonthDatum[] = (() => {
    if (!analysis?.average_units_by_month) return [];
    return Object.entries(analysis.average_units_by_month)
      .map(([monthKey, val]) => {
        const num = Number(monthKey);
        return {
          monthNum: num,
          label: MONTH_SHORT_NAMES[num - 1] ?? `M${monthKey}`,
          fullName: getMonthName(num),
          units: Number(val),
        };
      })
      .filter((d) => Number.isFinite(d.monthNum) && Number.isFinite(d.units))
      .sort((a, b) => a.monthNum - b.monthNum);
  })();

  const activePoint = data.find((d) => d.monthNum === selectedMonth);
  const peakPoint = data.reduce<MonthDatum | null>(
    (best, d) => (!best || d.units > best.units ? d : best),
    null
  );
  const lowPoint = data.reduce<MonthDatum | null>(
    (best, d) => (!best || d.units < best.units ? d : best),
    null
  );

  return (
    <section
      id="trends"
      aria-label="Average units by month"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col scroll-mt-24"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Average Units by Month
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Seasonal baseline across all recorded bills · selected month highlighted
          </p>
        </div>
        {analysis ? (
          <span className="text-xs font-medium text-slate-500 font-mono tabular-nums whitespace-nowrap">
            n = {formatNumber(analysis.total_records)} records
          </span>
        ) : null}
      </div>

      {isLoading ? (
        <div className="h-[260px] flex flex-col justify-end gap-3 pb-6">
          <div className="h-32 w-full bg-slate-100 rounded-lg animate-pulse" />
        </div>
      ) : error && !analysis ? (
        <div className="h-[260px] flex flex-col items-center justify-center text-center px-6">
          <p className="text-sm font-medium text-slate-700">
            Historical trend unavailable
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Could not fetch monthly averages from the analysis endpoint.
          </p>
        </div>
      ) : data.length === 0 ? (
        <div className="h-[260px] flex items-center justify-center text-sm text-slate-500">
          No seasonal average data available.
        </div>
      ) : (
        <>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 14, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E6EB" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748B', fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
                  axisLine={{ stroke: '#E2E6EB' }}
                  tickLine={false}
                  dy={6}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  formatter={(value: unknown) => [formatUnits(Number(value)), 'Avg Units']}
                  labelFormatter={(_, payload) => {
                    const item = payload?.[0]?.payload as MonthDatum | undefined;
                    return item ? `${item.fullName} (Month ${item.monthNum})` : '';
                  }}
                  contentStyle={{
                    backgroundColor: '#111827',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#F9FAFB',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                  itemStyle={{ color: '#5EEAD4', fontFamily: 'IBM Plex Mono, monospace' }}
                  labelStyle={{ color: '#E5E7EB', marginBottom: '2px' }}
                />
                <Line
                  type="monotone"
                  dataKey="units"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#0F766E', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#0F766E', stroke: '#FFFFFF', strokeWidth: 2 }}
                  animationDuration={450}
                />
                {activePoint ? (
                  <ReferenceDot
                    x={activePoint.label}
                    y={activePoint.units}
                    r={6.5}
                    fill="#D97706"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                ) : null}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-4">
            <div>
              <div className="text-xs text-slate-500">Selected Month</div>
              <div className="text-sm font-semibold font-mono tabular-nums text-amber-700 mt-1">
                {activePoint ? formatUnits(activePoint.units) : '—'}
              </div>
              <div className="text-[11px] text-slate-400">
                {getMonthName(selectedMonth)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Peak Month</div>
              <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {peakPoint ? formatUnits(peakPoint.units) : '—'}
              </div>
              <div className="text-[11px] text-slate-400">
                {peakPoint ? peakPoint.fullName : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Lowest Month</div>
              <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {lowPoint ? formatUnits(lowPoint.units) : '—'}
              </div>
              <div className="text-[11px] text-slate-400">
                {lowPoint ? lowPoint.fullName : '—'}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

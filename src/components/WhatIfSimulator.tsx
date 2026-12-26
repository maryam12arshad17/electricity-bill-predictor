import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { type WhatIfResponse } from '../types';
import { formatRs, formatUnits } from '../utils/format';

interface WhatIfSimulatorProps {
  currentAcHours: number;
  newAcHours: number;
  onChangeNewAcHours: (hours: number) => void;
  whatIf: WhatIfResponse | null;
  isLoading: boolean;
  error: string | null;
}

export function WhatIfSimulator({
  currentAcHours,
  newAcHours,
  onChangeNewAcHours,
  whatIf,
  isLoading,
  error,
}: WhatIfSimulatorProps) {
  const hourDelta = newAcHours - currentAcHours;
  const isSaving = whatIf ? whatIf.saving_rs > 0 : false;
  const isIncrease = whatIf ? whatIf.saving_rs < 0 : false;
  const unitDelta = whatIf ? whatIf.current_units - whatIf.new_units : 0;

  const chartData = whatIf
    ? [
        {
          scenario: `Current (${currentAcHours}h/day)`,
          units: Number(whatIf.current_units.toFixed(1)),
          fill: '#475569',
        },
        {
          scenario: `Simulated (${newAcHours}h/day)`,
          units: Number(whatIf.new_units.toFixed(1)),
          fill: isIncrease ? '#DC2626' : '#0F766E',
        },
      ]
    : [];

  const presets = Array.from(
    new Set([2, 4, 6, Math.round(currentAcHours), 12].filter((h) => h >= 0 && h <= 24))
  ).sort((a, b) => a - b);

  return (
    <section
      id="what-if"
      aria-label="What-if AC hours simulator"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 scroll-mt-24"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            What-If AC Simulator
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Drag the slider to compare projected monthly units and bill impact
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
          Current AC: {currentAcHours} hrs/day
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 items-center">
        {/* Left: Slider & Savings Summary */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <label
                htmlFor="what-if-ac-hours"
                className="text-sm font-medium text-slate-700"
              >
                New AC Hours per Day
              </label>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold font-mono tabular-nums text-teal-800">
                  {newAcHours}h
                </span>
                <span
                  className={`text-xs font-mono tabular-nums font-medium ${
                    hourDelta < 0
                      ? 'text-teal-700'
                      : hourDelta > 0
                      ? 'text-red-700'
                      : 'text-slate-500'
                  }`}
                >
                  {hourDelta === 0
                    ? 'no change'
                    : `${hourDelta > 0 ? '+' : ''}${hourDelta}h/day`}
                </span>
              </div>
            </div>

            <input
              id="what-if-ac-hours"
              type="range"
              min={0}
              max={24}
              step={0.5}
              value={newAcHours}
              onChange={(e) => onChangeNewAcHours(Number(e.target.value))}
              className="energy-slider"
              aria-valuemin={0}
              aria-valuemax={24}
              aria-valuenow={newAcHours}
            />

            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
              <span>0h</span>
              <span>6h</span>
              <span>12h</span>
              <span>18h</span>
              <span>24h</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {presets.map((h) => {
                const isActive = Math.abs(newAcHours - h) < 0.01;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onChangeNewAcHours(h)}
                    className={`px-2.5 py-1 text-xs font-mono tabular-nums font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {h === Math.round(currentAcHours) ? `${h}h (now)` : `${h}h`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-5 border-t border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Current</div>
              <div className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-1">
                {whatIf ? formatUnits(whatIf.current_units) : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Simulated</div>
              <div
                className={`text-base font-semibold font-mono tabular-nums mt-1 ${
                  isIncrease ? 'text-red-700' : 'text-teal-800'
                }`}
              >
                {whatIf ? formatUnits(whatIf.new_units) : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">
                {isIncrease ? 'Extra Cost' : 'Monthly Saving'}
              </div>
              <div
                className={`text-base font-semibold font-mono tabular-nums mt-1 ${
                  isSaving
                    ? 'text-teal-700'
                    : isIncrease
                    ? 'text-red-700'
                    : 'text-slate-900'
                }`}
              >
                {whatIf ? formatRs(Math.abs(whatIf.saving_rs)) : '—'}
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-600 min-h-[1.25rem]">
            {isLoading ? (
              <span>Updating simulation...</span>
            ) : error && !whatIf ? (
              <span className="text-red-700">
                Simulation unavailable while the API cannot be reached.
              </span>
            ) : whatIf ? (
              isSaving ? (
                <span>
                  Saves{' '}
                  <strong className="font-mono tabular-nums text-teal-800">
                    {formatUnits(Math.abs(unitDelta))}
                  </strong>{' '}
                  and{' '}
                  <strong className="font-mono tabular-nums text-teal-800">
                    {formatRs(whatIf.saving_rs)}
                  </strong>{' '}
                  each month compared with {currentAcHours}h/day.
                </span>
              ) : isIncrease ? (
                <span>
                  Adds{' '}
                  <strong className="font-mono tabular-nums text-red-700">
                    {formatUnits(Math.abs(unitDelta))}
                  </strong>{' '}
                  and{' '}
                  <strong className="font-mono tabular-nums text-red-700">
                    {formatRs(Math.abs(whatIf.saving_rs))}
                  </strong>{' '}
                  to your monthly bill compared with {currentAcHours}h/day.
                </span>
              ) : (
                <span>
                  No change from your current daily AC schedule ({currentAcHours}h/day).
                </span>
              )
            ) : null}
          </div>
        </div>

        {/* Right: Comparison Bar Chart */}
        <div className="lg:col-span-7">
          {error && !whatIf ? (
            <div className="h-[240px] flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 text-center px-6">
              <p className="text-sm font-medium text-slate-700">
                Comparison chart unavailable
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Reconnect to the API to simulate AC hour changes.
              </p>
            </div>
          ) : !whatIf ? (
            <div className="h-[240px] flex items-end justify-center gap-16 pb-8 rounded-lg bg-slate-50">
              <div className="w-24 h-36 bg-slate-200/80 rounded-t animate-pulse" />
              <div className="w-24 h-28 bg-slate-200/80 rounded-t animate-pulse" />
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 24, right: 20, left: 4, bottom: 4 }}
                  barSize={64}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E6EB" vertical={false} />
                  <XAxis
                    dataKey="scenario"
                    tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                    axisLine={{ stroke: '#E2E6EB' }}
                    tickLine={false}
                    dy={6}
                  />
                  <YAxis
                    tick={{ fill: '#64748B', fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [formatUnits(Number(value)), 'Monthly Usage']}
                    cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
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
                  <Bar dataKey="units" radius={[6, 6, 0, 0]} animationDuration={350}>
                    {chartData.map((entry) => (
                      <Cell key={entry.scenario} fill={entry.fill} />
                    ))}
                    <LabelList
                      dataKey="units"
                      position="top"
                      formatter={(val: unknown) => `${Number(val).toFixed(0)} kWh`}
                      style={{
                        fill: '#1E293B',
                        fontSize: 12,
                        fontWeight: 600,
                        fontFamily: 'IBM Plex Mono, monospace',
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

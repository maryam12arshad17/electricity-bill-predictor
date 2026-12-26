import {
  type AnalysisResponse,
  type BillInput,
  type BreakdownResponse,
  type PredictResponse,
} from '../types';
import {
  formatApplianceName,
  formatNumber,
  formatRs,
  formatUnits,
  getMonthName,
} from '../utils/format';

interface ResultCardsProps {
  input: BillInput;
  prediction: PredictResponse | null;
  breakdown: BreakdownResponse | null;
  analysis: AnalysisResponse | null;
  isLoading: boolean;
  isAnalysisLoading: boolean;
}

function SkeletonValue({ width = 'w-28' }: { width?: string }) {
  return (
    <div className={`h-8 ${width} bg-slate-200/80 rounded animate-pulse`} />
  );
}

export function ResultCards({
  input,
  prediction,
  breakdown,
  analysis,
  isLoading,
  isAnalysisLoading,
}: ResultCardsProps) {
  const monthlyAvg = analysis?.average_units_by_month?.[String(input.month)];
  const vsAvgDelta =
    prediction && monthlyAvg !== undefined && monthlyAvg > 0
      ? ((prediction.predicted_units - monthlyAvg) / monthlyAvg) * 100
      : null;

  const highestUnits =
    breakdown && breakdown.highest_consumer
      ? breakdown.estimated_units[breakdown.highest_consumer]
      : undefined;

  return (
    <section
      id="overview"
      aria-label="Prediction summary"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 scroll-mt-24"
    >
      {/* Card 1: Predicted Units */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
        <div className="text-xs font-medium text-slate-500">
          Predicted Units · {getMonthName(input.month)}
        </div>
        {isLoading ? (
          <SkeletonValue width="w-32" />
        ) : (
          <div className="text-2xl sm:text-[28px] font-semibold font-mono tabular-nums tracking-tight text-slate-900">
            {prediction ? formatUnits(prediction.predicted_units) : '—'}
          </div>
        )}
        <div className="text-xs text-slate-500 leading-snug">
          {vsAvgDelta !== null ? (
            <span
              className={
                vsAvgDelta > 0 ? 'text-amber-700 font-medium' : 'text-teal-700 font-medium'
              }
            >
              {vsAvgDelta > 0 ? '+' : ''}
              {vsAvgDelta.toFixed(1)}% vs {getMonthName(input.month)} avg
            </span>
          ) : (
            <span>Estimated monthly consumption</span>
          )}
        </div>
      </div>

      {/* Card 2: Estimated Bill */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
        <div className="text-xs font-medium text-slate-500">
          Estimated Bill
        </div>
        {isLoading ? (
          <SkeletonValue width="w-36" />
        ) : (
          <div className="text-2xl sm:text-[28px] font-semibold font-mono tabular-nums tracking-tight text-teal-800">
            {prediction ? formatRs(prediction.estimated_bill_rs) : '—'}
          </div>
        )}
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          At Rs {input.rate_per_unit} per kWh tariff
        </div>
      </div>

      {/* Card 3: Highest Consumer */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
        <div className="text-xs font-medium text-slate-500">
          Highest Consumer
        </div>
        {isLoading ? (
          <SkeletonValue width="w-28" />
        ) : (
          <div className="text-2xl sm:text-[26px] font-semibold tracking-tight text-amber-700 truncate">
            {breakdown?.highest_consumer
              ? formatApplianceName(breakdown.highest_consumer)
              : '—'}
          </div>
        )}
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          {highestUnits !== undefined
            ? `${formatUnits(highestUnits)} estimated share`
            : 'From appliance breakdown'}
        </div>
      </div>

      {/* Card 4: Historical Dataset */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
        <div className="text-xs font-medium text-slate-500">
          Historical Records
        </div>
        {isAnalysisLoading ? (
          <SkeletonValue width="w-24" />
        ) : (
          <div className="text-2xl sm:text-[28px] font-semibold font-mono tabular-nums tracking-tight text-slate-900">
            {analysis ? formatNumber(analysis.total_records) : '—'}
          </div>
        )}
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          {monthlyAvg !== undefined
            ? `${getMonthName(input.month)} avg: ${formatUnits(monthlyAvg)}`
            : 'Dataset baseline from analysis API'}
        </div>
      </div>
    </section>
  );
}

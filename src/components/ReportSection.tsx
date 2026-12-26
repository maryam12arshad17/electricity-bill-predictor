import { Download } from 'lucide-react';
import {
  type AnalysisResponse,
  type BillInput,
  type BreakdownResponse,
  type PredictResponse,
  type WhatIfResponse,
} from '../types';
import {
  buildSavingTips,
  formatApplianceName,
  formatRs,
  formatUnits,
  getMonthName,
} from '../utils/format';

interface ReportSectionProps {
  input: BillInput;
  prediction: PredictResponse | null;
  breakdown: BreakdownResponse | null;
  whatIf: WhatIfResponse | null;
  whatIfAcHours: number;
  analysis: AnalysisResponse | null;
  onDownload: () => void;
  canDownload: boolean;
}

export function ReportSection({
  input,
  prediction,
  breakdown,
  whatIf,
  whatIfAcHours,
  analysis,
  onDownload,
  canDownload,
}: ReportSectionProps) {
  const tips = buildSavingTips(input, breakdown, whatIf, whatIfAcHours);
  const monthName = getMonthName(input.month);
  const monthlyAvg = analysis?.average_units_by_month?.[String(input.month)];

  const summarySentence = prediction
    ? `For ${monthName}, a household of ${input.family_members} across ${input.rooms} rooms is projected to use ${formatUnits(
        prediction.predicted_units
      )} for an estimated bill of ${formatRs(prediction.estimated_bill_rs)} at Rs ${
        input.rate_per_unit
      }/kWh.${
        breakdown?.highest_consumer
          ? ` ${formatApplianceName(
              breakdown.highest_consumer
            )} is your largest estimated electricity consumer.`
          : ''
      }${
        monthlyAvg !== undefined
          ? ` The historical average for ${monthName} across the dataset is ${formatUnits(
              monthlyAvg
            )}.`
          : ''
      }`
    : 'Run a prediction with your household profile to generate an energy summary and tailored saving plan.';

  return (
    <section
      id="report"
      aria-label="Energy report and saving tips"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 scroll-mt-24"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Energy Report & Saving Tips
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Concise summary based on your current inputs and live prediction
          </p>
        </div>

        <button
          type="button"
          onClick={onDownload}
          disabled={!canDownload}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Download Report
        </button>
      </div>

      <div className="pt-5 flex flex-col gap-6">
        <p className="text-sm sm:text-[15px] leading-relaxed text-slate-700 max-w-4xl">
          {summarySentence}
        </p>

        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {tips.map((tip, index) => (
            <div
              key={`${tip.appliance}-${tip.title}`}
              className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline"
            >
              <div className="md:col-span-3 flex items-baseline gap-2.5 text-xs text-slate-500">
                <span className="font-mono tabular-nums text-slate-400">
                  0{index + 1}.
                </span>
                <span className="font-medium text-slate-700">
                  {tip.appliance}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    tip.priority === 'Primary'
                      ? 'text-amber-700 font-medium'
                      : 'text-slate-500'
                  }
                >
                  {tip.priority}
                </span>
              </div>
              <div className="md:col-span-9">
                <h3 className="text-sm font-semibold text-slate-900">
                  {tip.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-1">
                  {tip.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

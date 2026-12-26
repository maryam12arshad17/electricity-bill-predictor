/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AlertCircle, Download, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BreakdownChart } from './components/BreakdownChart';
import { InputForm } from './components/InputForm';
import { MonthlyTrendChart } from './components/MonthlyTrendChart';
import { ReportSection } from './components/ReportSection';
import { ResultCards } from './components/ResultCards';
import { WhatIfSimulator } from './components/WhatIfSimulator';
import {
  API_BASE_URL,
  ApiError,
  fetchAnalysis,
  fetchBreakdown,
  fetchPrediction,
  fetchWhatIf,
} from './services/api';
import {
  type AnalysisResponse,
  type BillInput,
  type BreakdownResponse,
  DEFAULT_INPUT,
  type PredictResponse,
  type WhatIfResponse,
} from './types';
import { generateReportText } from './utils/format';

export default function App() {
  const [formInput, setFormInput] = useState<BillInput>(DEFAULT_INPUT);
  const [activeInput, setActiveInput] = useState<BillInput>(DEFAULT_INPUT);
  const [whatIfAcHours, setWhatIfAcHours] = useState<number>(
    Math.max(0, DEFAULT_INPUT.ac_hours - 2)
  );

  const [prediction, setPrediction] = useState<PredictResponse | null>(null);
  const [breakdown, setBreakdown] = useState<BreakdownResponse | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [whatIf, setWhatIf] = useState<WhatIfResponse | null>(null);

  const [isPredicting, setIsPredicting] = useState<boolean>(true);
  const [isAnalysisLoading, setIsAnalysisLoading] = useState<boolean>(true);
  const [isWhatIfLoading, setIsWhatIfLoading] = useState<boolean>(true);

  const [predictError, setPredictError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [whatIfError, setWhatIfError] = useState<string | null>(null);

  const predictAbortRef = useRef<AbortController | null>(null);
  const whatIfAbortRef = useRef<AbortController | null>(null);
  const analysisAbortRef = useRef<AbortController | null>(null);
  const hasMountedRef = useRef(false);

  const runAnalysis = useCallback(async () => {
    analysisAbortRef.current?.abort();
    const controller = new AbortController();
    analysisAbortRef.current = controller;

    setIsAnalysisLoading(true);
    setAnalysisError(null);
    try {
      const data = await fetchAnalysis(controller.signal);
      setAnalysis(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const msg =
        err instanceof ApiError
          ? err.message
          : `Unable to reach ${API_BASE_URL}/analysis.`;
      setAnalysisError(msg);
      setAnalysis(null);
    } finally {
      if (analysisAbortRef.current === controller) {
        setIsAnalysisLoading(false);
      }
    }
  }, []);

  const runForecast = useCallback(async (payload: BillInput) => {
    predictAbortRef.current?.abort();
    const controller = new AbortController();
    predictAbortRef.current = controller;

    setIsPredicting(true);
    setPredictError(null);

    const [predResult, breakResult] = await Promise.allSettled([
      fetchPrediction(payload, controller.signal),
      fetchBreakdown(payload, controller.signal),
    ]);

    if (controller.signal.aborted) return;

    const errors: string[] = [];

    if (predResult.status === 'fulfilled') {
      setPrediction(predResult.value);
    } else if (
      !(
        predResult.reason instanceof DOMException &&
        predResult.reason.name === 'AbortError'
      )
    ) {
      setPrediction(null);
      errors.push(
        predResult.reason instanceof Error
          ? predResult.reason.message
          : 'Prediction request failed.'
      );
    }

    if (breakResult.status === 'fulfilled') {
      setBreakdown(breakResult.value);
    } else if (
      !(
        breakResult.reason instanceof DOMException &&
        breakResult.reason.name === 'AbortError'
      )
    ) {
      setBreakdown(null);
      errors.push(
        breakResult.reason instanceof Error
          ? breakResult.reason.message
          : 'Breakdown request failed.'
      );
    }

    if (errors.length > 0) {
      setPredictError(errors[0]);
    }
    setIsPredicting(false);
  }, []);

  const runWhatIf = useCallback(async (payload: BillInput, newHours: number) => {
    whatIfAbortRef.current?.abort();
    const controller = new AbortController();
    whatIfAbortRef.current = controller;

    setIsWhatIfLoading(true);
    setWhatIfError(null);
    try {
      const data = await fetchWhatIf(payload, newHours, controller.signal);
      if (controller.signal.aborted) return;
      setWhatIf(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setWhatIf(null);
      setWhatIfError(
        err instanceof Error
          ? err.message
          : `Unable to reach ${API_BASE_URL}/what_if.`
      );
    } finally {
      if (whatIfAbortRef.current === controller) {
        setIsWhatIfLoading(false);
      }
    }
  }, []);

  // Initial load of all endpoints on mount
  useEffect(() => {
    if (hasMountedRef.current) return;
    hasMountedRef.current = true;

    runAnalysis();
    runForecast(DEFAULT_INPUT);
    runWhatIf(DEFAULT_INPUT, Math.max(0, DEFAULT_INPUT.ac_hours - 2));

    return () => {
      analysisAbortRef.current?.abort();
      predictAbortRef.current?.abort();
      whatIfAbortRef.current?.abort();
    };
  }, [runAnalysis, runForecast, runWhatIf]);

  // Debounced What-If update when slider moves (or active input changes)
  const isFirstWhatIfEffect = useRef(true);
  useEffect(() => {
    if (isFirstWhatIfEffect.current) {
      isFirstWhatIfEffect.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      runWhatIf(activeInput, whatIfAcHours);
    }, 220);

    return () => window.clearTimeout(timer);
  }, [activeInput, whatIfAcHours, runWhatIf]);

  const handleSubmit = (nextValues: BillInput) => {
    setActiveInput(nextValues);
    // Keep what-if slider within sensible range without overwriting intentional choices unnecessarily
    if (whatIfAcHours === activeInput.ac_hours) {
      setWhatIfAcHours(Math.max(0, nextValues.ac_hours - 2));
    }
    runForecast(nextValues);
  };

  const handleReset = () => {
    setFormInput(DEFAULT_INPUT);
    setActiveInput(DEFAULT_INPUT);
    setWhatIfAcHours(Math.max(0, DEFAULT_INPUT.ac_hours - 2));
    runForecast(DEFAULT_INPUT);
    if (!analysis) {
      runAnalysis();
    }
  };

  const handleRetryAll = () => {
    runAnalysis();
    runForecast(activeInput);
    runWhatIf(activeInput, whatIfAcHours);
  };

  const handleDownloadReport = () => {
    const content = generateReportText(
      activeInput,
      prediction,
      breakdown,
      whatIf,
      whatIfAcHours,
      analysis
    );
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `electricity-bill-report-month-${activeInput.month}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const primaryError = predictError || analysisError || whatIfError;
  const canDownload = Boolean(prediction || breakdown || whatIf || analysis);

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Electricity Bill Predictor
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#overview"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#breakdown"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Breakdown
            </a>
            <a
              href="#trends"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Trends
            </a>
            <a
              href="#what-if"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              What-If
            </a>
            <a
              href="#report"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Report
            </a>
          </nav>

          <button
            type="button"
            onClick={handleDownloadReport}
            disabled={!canDownload}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download Report
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {primaryError ? (
          <div
            role="alert"
            className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-red-900">
                  API Connection Error
                </h2>
                <p className="text-xs sm:text-sm text-red-800 mt-0.5 leading-relaxed">
                  {primaryError}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetryAll}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry Connection
            </button>
          </div>
        ) : null}

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          <InputForm
            values={formInput}
            onChange={setFormInput}
            onSubmit={handleSubmit}
            onReset={handleReset}
            isLoading={isPredicting}
          />

          <div className="flex-1 min-w-0 w-full flex flex-col gap-6">
            <ResultCards
              input={activeInput}
              prediction={prediction}
              breakdown={breakdown}
              analysis={analysis}
              isLoading={isPredicting}
              isAnalysisLoading={isAnalysisLoading}
            />

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
              <BreakdownChart
                breakdown={breakdown}
                isLoading={isPredicting}
                error={predictError}
              />
              <MonthlyTrendChart
                analysis={analysis}
                selectedMonth={activeInput.month}
                isLoading={isAnalysisLoading}
                error={analysisError}
              />
            </div>

            <WhatIfSimulator
              currentAcHours={activeInput.ac_hours}
              newAcHours={whatIfAcHours}
              onChangeNewAcHours={setWhatIfAcHours}
              whatIf={whatIf}
              isLoading={isWhatIfLoading}
              error={whatIfError}
            />

            <ReportSection
              input={activeInput}
              prediction={prediction}
              breakdown={breakdown}
              whatIf={whatIf}
              whatIfAcHours={whatIfAcHours}
              analysis={analysis}
              onDownload={handleDownloadReport}
              canDownload={canDownload}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Electricity Bill Predictor</span>
          <span className="font-mono tabular-nums break-all sm:break-normal text-center sm:text-right">
            {API_BASE_URL}
          </span>
        </div>
      </footer>
    </div>
  );
}

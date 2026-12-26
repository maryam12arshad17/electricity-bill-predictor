import { RotateCcw } from 'lucide-react';
import { type FormEvent } from 'react';
import { type BillInput, MONTH_NAMES } from '../types';

interface InputFormProps {
  values: BillInput;
  onChange: (next: BillInput) => void;
  onSubmit: (values: BillInput) => void;
  onReset: () => void;
  isLoading: boolean;
}

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
}

function NumberField({
  id,
  label,
  value,
  unit,
  min = 0,
  max,
  step = 1,
  onChange,
}: NumberFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-xs font-medium text-slate-700 leading-tight"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={Number.isNaN(value) ? '' : value}
          onChange={(e) => {
            const parsed = e.target.value === '' ? 0 : Number(e.target.value);
            if (!Number.isNaN(parsed)) {
              onChange(Math.max(min, max !== undefined ? Math.min(max, parsed) : parsed));
            }
          }}
          className={`w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-mono tabular-nums text-slate-900 transition-colors hover:border-slate-300 focus:border-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/20 ${
            unit ? 'pr-16' : ''
          }`}
        />
        {unit ? (
          <span className="pointer-events-none absolute right-3 text-xs font-medium text-slate-400">
            {unit}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function InputForm({
  values,
  onChange,
  onSubmit,
  onReset,
  isLoading,
}: InputFormProps) {
  const update = <K extends keyof BillInput>(key: K, value: BillInput[K]) => {
    onChange({ ...values, [key]: value });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(values);
  };

  return (
    <aside
      aria-label="Household inputs"
      className="w-full lg:w-[348px] shrink-0"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-20"
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Household Profile
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust inputs to update your bill forecast
            </p>
          </div>
          <button
            type="button"
            onClick={onReset}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-md hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/30"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {/* Group 1: Household & Tariff */}
          <div className="p-5 flex flex-col gap-3.5">
            <h3 className="text-xs font-semibold text-slate-500">
              Billing & Household
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5 col-span-2">
                <label
                  htmlFor="month"
                  className="text-xs font-medium text-slate-700 leading-tight"
                >
                  Billing Month
                </label>
                <select
                  id="month"
                  value={values.month}
                  onChange={(e) => update('month', Number(e.target.value))}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 transition-colors hover:border-slate-300 focus:border-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700/20 cursor-pointer"
                >
                  {MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={idx + 1}>
                      {idx + 1} · {name}
                    </option>
                  ))}
                </select>
              </div>

              <NumberField
                id="family_members"
                label="Family Members"
                value={values.family_members}
                min={1}
                max={30}
                onChange={(v) => update('family_members', Math.round(v))}
              />
              <NumberField
                id="rooms"
                label="Rooms"
                value={values.rooms}
                min={1}
                max={30}
                onChange={(v) => update('rooms', Math.round(v))}
              />
              <div className="col-span-2">
                <NumberField
                  id="rate_per_unit"
                  label="Tariff Rate"
                  value={values.rate_per_unit}
                  unit="Rs/kWh"
                  min={1}
                  max={500}
                  step={0.5}
                  onChange={(v) => update('rate_per_unit', v)}
                />
              </div>
            </div>
          </div>

          {/* Group 2: Cooling & Air Circulation */}
          <div className="p-5 flex flex-col gap-3.5">
            <h3 className="text-xs font-semibold text-slate-500">
              Cooling & Fans
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <NumberField
                id="ac_count"
                label="AC Units"
                value={values.ac_count}
                min={0}
                max={20}
                onChange={(v) => update('ac_count', Math.round(v))}
              />
              <NumberField
                id="ac_hours"
                label="AC Usage"
                value={values.ac_hours}
                unit="hrs/day"
                min={0}
                max={24}
                step={0.5}
                onChange={(v) => update('ac_hours', v)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-slate-700">
                AC Compressor Type
              </span>
              <div
                role="group"
                aria-label="AC Compressor Type"
                className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => update('inverter_ac', 1)}
                  className={`h-8 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    values.inverter_ac === 1
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Inverter
                </button>
                <button
                  type="button"
                  onClick={() => update('inverter_ac', 0)}
                  className={`h-8 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    values.inverter_ac === 0
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Non-Inverter
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <NumberField
                id="fan_count"
                label="Fans"
                value={values.fan_count}
                min={0}
                max={30}
                onChange={(v) => update('fan_count', Math.round(v))}
              />
              <NumberField
                id="fan_hours"
                label="Fan Usage"
                value={values.fan_hours}
                unit="hrs/day"
                min={0}
                max={24}
                step={0.5}
                onChange={(v) => update('fan_hours', v)}
              />
            </div>
          </div>

          {/* Group 3: Appliances */}
          <div className="p-5 flex flex-col gap-3.5">
            <h3 className="text-xs font-semibold text-slate-500">
              Major Appliances
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <NumberField
                id="fridge_count"
                label="Refrigerators"
                value={values.fridge_count}
                min={0}
                max={10}
                onChange={(v) => update('fridge_count', Math.round(v))}
              />
              <NumberField
                id="motor_hours_day"
                label="Water Motor"
                value={values.motor_hours_day}
                unit="hrs/day"
                min={0}
                max={24}
                step={0.5}
                onChange={(v) => update('motor_hours_day', v)}
              />
              <NumberField
                id="iron_hours_week"
                label="Iron Usage"
                value={values.iron_hours_week}
                unit="hrs/wk"
                min={0}
                max={60}
                step={0.5}
                onChange={(v) => update('iron_hours_week', v)}
              />
              <NumberField
                id="washing_hours_week"
                label="Washing"
                value={values.washing_hours_week}
                unit="hrs/wk"
                min={0}
                max={60}
                step={0.5}
                onChange={(v) => update('washing_hours_week', v)}
              />
            </div>
          </div>
        </div>

        <div className="p-5 pt-4 border-t border-slate-200 bg-slate-50/70">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-lg bg-teal-700 hover:bg-teal-800 active:bg-teal-900 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
          >
            {isLoading ? 'Predicting...' : 'Predict Bill'}
          </button>
        </div>
      </form>
    </aside>
  );
}

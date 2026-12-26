import {
  type AnalysisResponse,
  type BillInput,
  type BreakdownResponse,
  type PredictResponse,
  type WhatIfResponse,
  MONTH_NAMES,
} from '../types';

export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatUnits(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const hasDecimals = Math.abs(value - Math.round(value)) > 0.04;
  return `${formatNumber(value, hasDecimals ? 1 : 0)} kWh`;
}

export function formatRs(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return `Rs ${formatNumber(Math.round(value), 0)}`;
}

export function formatApplianceName(raw: string): string {
  const cleaned = raw.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return 'Other';
  return cleaned
    .split(/\s+/)
    .map((word) => {
      const upper = word.toUpperCase();
      if (upper === 'AC' || upper === 'LED' || upper === 'TV' || upper === 'HVAC') {
        return upper;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

export function getMonthName(monthNumber: number): string {
  const index = Math.max(1, Math.min(12, Math.round(monthNumber))) - 1;
  return MONTH_NAMES[index] ?? `Month ${monthNumber}`;
}

export interface SavingTip {
  appliance: string;
  title: string;
  detail: string;
  priority: 'Primary' | 'Recommended' | 'Habit';
}

export function buildSavingTips(
  input: BillInput,
  breakdown: BreakdownResponse | null,
  whatIf: WhatIfResponse | null,
  whatIfAcHours: number
): SavingTip[] {
  const tips: SavingTip[] = [];
  const highestLower = (breakdown?.highest_consumer || '').toLowerCase();

  if (input.ac_count > 0 && input.ac_hours >= 4) {
    const reducedHours = Math.max(0, input.ac_hours - 2);
    tips.push({
      appliance: 'AC',
      title: `Trim daily AC runtime from ${input.ac_hours}h to ${reducedHours}h`,
      detail:
        'Raising the thermostat to 26°C and running a ceiling fan alongside the AC cuts compressor duty cycles and reduces monthly cooling units significantly.',
      priority: highestLower.includes('ac') || highestLower.includes('air') ? 'Primary' : 'Recommended',
    });
  }

  if (input.ac_count > 0 && input.inverter_ac === 0) {
    tips.push({
      appliance: 'AC',
      title: 'Consider upgrading to an inverter AC unit',
      detail:
        'Your profile is set to a non-inverter AC. Variable-speed inverter compressors modulate output instead of cycling on/off, lowering cooling electricity use during long runs.',
      priority: highestLower.includes('ac') ? 'Primary' : 'Recommended',
    });
  }

  if (whatIf && whatIf.saving_rs > 0 && whatIfAcHours < input.ac_hours) {
    tips.push({
      appliance: 'What-If Scenario',
      title: `Setting AC to ${whatIfAcHours}h/day saves ${formatRs(whatIf.saving_rs)}`,
      detail: `Your current simulation cuts monthly usage from ${formatUnits(whatIf.current_units)} to ${formatUnits(whatIf.new_units)}. Clean AC filters every two weeks to sustain that efficiency.`,
      priority: 'Recommended',
    });
  }

  if (input.fan_count > 0 && input.fan_hours >= 10) {
    tips.push({
      appliance: 'Fans',
      title: 'Switch off fans in unoccupied rooms',
      detail: `With ${input.fan_count} fans running ${input.fan_hours}h/day, fans cool people rather than rooms. Reducing idle runtime or moving to brushless DC (BLDC) fans cuts steady baseload.`,
      priority: highestLower.includes('fan') ? 'Primary' : 'Habit',
    });
  }

  if (input.fridge_count > 0) {
    tips.push({
      appliance: 'Refrigerator',
      title: 'Keep fridge clearance and door seals tight',
      detail:
        'Leave a few inches of airflow behind the condenser coils, avoid placing hot food directly inside, and set the thermostat to 3–4°C instead of maximum cooling.',
      priority: highestLower.includes('fridge') || highestLower.includes('refrig') ? 'Primary' : 'Habit',
    });
  }

  if (input.iron_hours_week >= 2) {
    tips.push({
      appliance: 'Iron',
      title: 'Batch ironing into fewer weekly sessions',
      detail: `You currently iron ${input.iron_hours_week}h/week. Heating the soleplate repeatedly wastes energy; grouping clothes together and starting with lower-heat fabrics is more efficient.`,
      priority: highestLower.includes('iron') ? 'Primary' : 'Habit',
    });
  }

  if (input.washing_hours_week >= 3) {
    tips.push({
      appliance: 'Washing Machine',
      title: 'Run full cold-water wash loads',
      detail: `At ${input.washing_hours_week}h/week, running full loads on cold water avoids electric water-heating spikes and cuts total cycle count.`,
      priority: highestLower.includes('wash') ? 'Primary' : 'Habit',
    });
  }

  if (input.motor_hours_day >= 1) {
    tips.push({
      appliance: 'Water Motor',
      title: 'Inspect pump timers and plumbing leaks',
      detail: `Your motor runs ${input.motor_hours_day}h/day. An automatic float switch prevents tank overflow, and fixing minor valve leaks shortens daily pumping time.`,
      priority: highestLower.includes('motor') || highestLower.includes('pump') ? 'Primary' : 'Habit',
    });
  }

  return tips.slice(0, 5);
}

export function generateReportText(
  input: BillInput,
  prediction: PredictResponse | null,
  breakdown: BreakdownResponse | null,
  whatIf: WhatIfResponse | null,
  whatIfAcHours: number,
  analysis: AnalysisResponse | null
): string {
  const generatedAt = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const monthLabel = getMonthName(input.month);
  const lines: string[] = [
    'ELECTRICITY BILL PREDICTOR — HOUSEHOLD ENERGY REPORT',
    `Generated: ${generatedAt}`,
    `Billing Month: ${monthLabel} (Month ${input.month})`,
    '----------------------------------------------------------------',
    '',
    '1. FORECAST SUMMARY',
  ];

  if (prediction) {
    lines.push(`Predicted Monthly Consumption : ${formatUnits(prediction.predicted_units)}`);
    lines.push(`Estimated Monthly Bill        : ${formatRs(prediction.estimated_bill_rs)}`);
    lines.push(`Electricity Tariff Rate       : Rs ${input.rate_per_unit} / kWh`);
  } else {
    lines.push('Prediction data unavailable.');
  }

  if (analysis) {
    const monthlyAvg = analysis.average_units_by_month[String(input.month)];
    lines.push(`Historical Dataset Size       : ${formatNumber(analysis.total_records)} records`);
    if (monthlyAvg !== undefined) {
      lines.push(`Historical Avg for ${monthLabel} : ${formatUnits(monthlyAvg)}`);
    }
  }

  lines.push('', '2. HOUSEHOLD INPUT PROFILE');
  lines.push(`Family Members        : ${input.family_members}`);
  lines.push(`Rooms                 : ${input.rooms}`);
  lines.push(`AC Units              : ${input.ac_count} (${input.inverter_ac === 1 ? 'Inverter' : 'Non-Inverter'})`);
  lines.push(`AC Usage              : ${input.ac_hours} hrs/day`);
  lines.push(`Fans                  : ${input.fan_count} units at ${input.fan_hours} hrs/day`);
  lines.push(`Refrigerators         : ${input.fridge_count}`);
  lines.push(`Iron Usage            : ${input.iron_hours_week} hrs/week`);
  lines.push(`Washing Machine       : ${input.washing_hours_week} hrs/week`);
  lines.push(`Water Motor           : ${input.motor_hours_day} hrs/day`);

  if (breakdown) {
    const entries = Object.entries(breakdown.estimated_units).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, val]) => sum + Math.max(0, val), 0);
    lines.push('', '3. APPLIANCE BREAKDOWN');
    lines.push(`Highest Consumer      : ${formatApplianceName(breakdown.highest_consumer)}`);
    for (const [name, units] of entries) {
      const share = total > 0 ? ((units / total) * 100).toFixed(1) : '0.0';
      const marker = name === breakdown.highest_consumer ? ' [HIGHEST]' : '';
      lines.push(`- ${formatApplianceName(name).padEnd(22, ' ')} ${formatUnits(units).padStart(12, ' ')} (${share}%)${marker}`);
    }
  }

  if (whatIf) {
    lines.push('', '4. WHAT-IF SCENARIO (AC HOURS)');
    lines.push(`Simulated AC Hours    : ${whatIfAcHours} hrs/day (current: ${input.ac_hours} hrs/day)`);
    lines.push(`Current Usage         : ${formatUnits(whatIf.current_units)}`);
    lines.push(`Projected New Usage   : ${formatUnits(whatIf.new_units)}`);
    if (whatIf.saving_rs >= 0) {
      lines.push(`Projected Savings     : ${formatRs(whatIf.saving_rs)} / month`);
    } else {
      lines.push(`Projected Extra Cost  : ${formatRs(Math.abs(whatIf.saving_rs))} / month`);
    }
  }

  const tips = buildSavingTips(input, breakdown, whatIf, whatIfAcHours);
  lines.push('', '5. ACTIONABLE SAVING TIPS');
  tips.forEach((tip, index) => {
    lines.push(`${index + 1}. ${tip.title}`);
    lines.push(`   ${tip.detail}`);
  });

  lines.push('', '----------------------------------------------------------------');
  lines.push('Source API: https://aloft-mothproof-mutation.ngrok-free.dev');

  return lines.join('\n');
}

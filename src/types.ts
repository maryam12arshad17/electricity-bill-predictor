export interface BillInput {
  month: number;
  family_members: number;
  rooms: number;
  ac_count: number;
  inverter_ac: 0 | 1;
  ac_hours: number;
  fan_count: number;
  fan_hours: number;
  fridge_count: number;
  iron_hours_week: number;
  washing_hours_week: number;
  motor_hours_day: number;
  rate_per_unit: number;
}

export interface PredictResponse {
  predicted_units: number;
  estimated_bill_rs: number;
}

export interface BreakdownResponse {
  estimated_units: Record<string, number>;
  highest_consumer: string;
}

export interface WhatIfResponse {
  current_units: number;
  new_units: number;
  saving_rs: number;
}

export interface AnalysisResponse {
  total_records: number;
  average_units_by_month: Record<string, number>;
}

export const DEFAULT_INPUT: BillInput = {
  month: 7,
  family_members: 5,
  rooms: 3,
  ac_count: 1,
  inverter_ac: 1,
  ac_hours: 8,
  fan_count: 4,
  fan_hours: 14,
  fridge_count: 1,
  iron_hours_week: 3,
  washing_hours_week: 4,
  motor_hours_day: 1,
  rate_per_unit: 50,
};

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

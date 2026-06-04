/**
 * Date range helpers for daily / monthly / yearly report periods.
 */

export const PERIODS = ['daily', 'monthly', 'yearly'];

export function getPeriodRange(period = 'daily', now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (period === 'monthly') {
    start.setDate(1);
  } else if (period === 'yearly') {
    start.setMonth(0, 1);
  }

  return { start, end: now, period };
}

export function periodLabel(period) {
  const labels = { daily: 'Daily', monthly: 'Monthly', yearly: 'Yearly' };
  return labels[period] || 'Daily';
}

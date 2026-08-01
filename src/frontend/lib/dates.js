import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { enUS } from 'date-fns/locale';

//`YYYY-MM-DD` -> `Aug 14, 2026`. Parsed as local time to avoid an off-by-one day.
export function formatDate(iso, pattern = "d MMM yyyy") {
  if (!iso) return '—';
  return format(parseISO(iso), pattern, { locale: enUS });
}

export function formatDateTime(sqliteTimestamp) {
  if (!sqliteTimestamp) return '—';
  const fecha = new Date(`${sqliteTimestamp.replace(' ', 'T')}Z`);
  return Number.isNaN(fecha.getTime())
    ? '—'
    : format(fecha, "d MMM yyyy, HH:mm", { locale: enUS });
}

/** Days remaining (positive) or elapsed (negative). */
export function daysUntil(iso) {
  return differenceInCalendarDays(parseISO(iso), new Date());
}

/** "in 17 days" · "today" · "3 days ago" */
export function relativeDays(iso) {
  const dias = daysUntil(iso);
  if (dias === 0) return 'today';
  if (dias === 1) return 'tomorrow';
  if (dias === -1) return 'yesterday';
  return dias > 0 ? `in ${dias} days` : `${Math.abs(dias)} days ago`;
}

export const todayISO = () => format(new Date(), 'yyyy-MM-dd');

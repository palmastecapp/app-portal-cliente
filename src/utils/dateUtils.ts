import { PeriodPreset } from '@/types/finance';

export function padZero(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateToISO(date: Date): string {
  return `${date.getFullYear()}-${padZero(date.getMonth() + 1)}-${padZero(date.getDate())}`;
}

export function parseISODate(isoStr: string): Date {
  const parts = isoStr.split('T')[0].split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  return new Date(year, month, day);
}

export function formatDateToBR(val: Date | string | null | undefined): string {
  if (!val) return '';
  if (typeof val === 'string') {
    const parts = val.split('T')[0].split('-');
    if (parts.length === 3) {
      return `${padZero(parseInt(parts[2], 10))}/${padZero(parseInt(parts[1], 10))}/${parts[0]}`;
    }
    const d = new Date(val);
    if (isNaN(d.getTime())) return val;
    return `${padZero(d.getDate())}/${padZero(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
  return `${padZero(val.getDate())}/${padZero(val.getMonth() + 1)}/${val.getFullYear()}`;
}

export function parseBRDateToISO(brStr: string): string | null {
  const clean = brStr.trim();
  const parts = clean.split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const year = parseInt(parts[2], 10);

  if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
  if (year < 1900 || year > 2100) return null;
  if (month < 1 || month > 12) return null;

  const daysInMonth = new Date(year, month, 0).getDate();
  if (day < 1 || day > daysInMonth) return null;

  return `${year}-${padZero(month)}-${padZero(day)}`;
}

export function getDaysDifference(targetDate: Date | string, baseDate: Date | string = new Date()): number {
  const targetISO = typeof targetDate === 'string' ? targetDate.split('T')[0] : formatDateToISO(targetDate);
  const baseISO = typeof baseDate === 'string' ? baseDate.split('T')[0] : formatDateToISO(baseDate);
  if (targetISO === baseISO) return 0;
  const dTarget = parseISODate(targetISO);
  const dBase = parseISODate(baseISO);
  const diffTime = dBase.getTime() - dTarget.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

export const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const WEEKDAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export interface CalendarDay {
  date: Date;
  isoString: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export function getCalendarDaysForMonth(year: number, month: number): CalendarDay[] {
  const todayISO = formatDateToISO(new Date());
  const firstDayOfMonth = new Date(year, month, 1);
  const startingDayOfWeek = firstDayOfMonth.getDay();
  const startDate = new Date(year, month, 1 - startingDayOfWeek);
  const days: CalendarDay[] = [];

  for (let i = 0; i < 42; i++) {
    const current = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i
    );
    const isoString = formatDateToISO(current);
    days.push({
      date: current,
      isoString,
      dayNumber: current.getDate(),
      isCurrentMonth: current.getMonth() === month,
      isToday: isoString === todayISO,
    });
  }

  return days;
}

export interface PresetOption {
  label: string;
  value: PeriodPreset;
  getRange: () => { startDate?: string; endDate?: string };
}

export function getPresetOptions(): PresetOption[] {
  const now = new Date();
  const todayISO = formatDateToISO(now);

  const getDayOffsetISO = (days: number): string => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    return formatDateToISO(d);
  };

  return [
    {
      label: 'Hoje',
      value: 'today',
      getRange: () => ({ startDate: todayISO, endDate: todayISO }),
    },
    {
      label: 'Ontem',
      value: 'yesterday',
      getRange: () => {
        const y = getDayOffsetISO(-1);
        return { startDate: y, endDate: y };
      },
    },
    {
      label: 'Esta semana',
      value: 'this_week',
      getRange: () => {
        const day = now.getDay();
        const diffToMonday = day === 0 ? -6 : 1 - day;
        const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
        const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
        return { startDate: formatDateToISO(monday), endDate: formatDateToISO(sunday) };
      },
    },
    {
      label: 'Semana anterior',
      value: 'last_week',
      getRange: () => {
        const day = now.getDay();
        const diffToMonday = (day === 0 ? -6 : 1 - day) - 7;
        const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
        const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
        return { startDate: formatDateToISO(monday), endDate: formatDateToISO(sunday) };
      },
    },
    {
      label: 'Este mês',
      value: 'this_month',
      getRange: () => {
        const first = new Date(now.getFullYear(), now.getMonth(), 1);
        const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return { startDate: formatDateToISO(first), endDate: formatDateToISO(last) };
      },
    },
    {
      label: 'Mês anterior',
      value: 'last_month',
      getRange: () => {
        const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const last = new Date(now.getFullYear(), now.getMonth(), 0);
        return { startDate: formatDateToISO(first), endDate: formatDateToISO(last) };
      },
    },
    {
      label: 'Próximo mês',
      value: 'next_month',
      getRange: () => {
        const first = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        const last = new Date(now.getFullYear(), now.getMonth() + 2, 0);
        return { startDate: formatDateToISO(first), endDate: formatDateToISO(last) };
      },
    },
    {
      label: 'Próximos 30 dias',
      value: 'next_30_days',
      getRange: () => ({ startDate: todayISO, endDate: getDayOffsetISO(30) }),
    },
    {
      label: 'Últimos 30 dias',
      value: 'last_30_days',
      getRange: () => ({ startDate: getDayOffsetISO(-30), endDate: todayISO }),
    },
    {
      label: 'Últimos 90 dias',
      value: 'last_90_days',
      getRange: () => ({ startDate: getDayOffsetISO(-90), endDate: todayISO }),
    },
    {
      label: 'Últimos 180 dias',
      value: 'last_180_days',
      getRange: () => ({ startDate: getDayOffsetISO(-180), endDate: todayISO }),
    },
  ];
}

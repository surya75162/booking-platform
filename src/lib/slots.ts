export interface GeneratedSlot {
  startTime: string;
  endTime: string;
  label: string;
  available: boolean;
  remainingCapacity: number;
}

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return NaN;
  }
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const mins = timeToMinutes(hhmm);
  if (Number.isNaN(mins)) return hhmm;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getDayOfWeekFromDateStr(dateStr: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return -1;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month ||
    dt.getUTCDate() !== day
  ) {
    return -1;
  }
  return dt.getUTCDay();
}

export function getTodayISTDateStr(): string {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  const ist = new Date(istMs);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentISTMinutes(): number {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  const ist = new Date(istMs);
  return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}

export function computeSlotsForDay(params: {
  dateStr: string;
  openTime: string;
  closeTime: string;
  slotDurationMinutes: number;
  bufferMinutes: number;
  maxBookingsPerSlot: number;
  activeBookingsByStartTime: Record<string, number>;
}): GeneratedSlot[] {
  const openMins = timeToMinutes(params.openTime);
  const closeMins = timeToMinutes(params.closeTime);
  if (Number.isNaN(openMins) || Number.isNaN(closeMins) || openMins >= closeMins) {
    return [];
  }

  const duration = Math.max(15, Math.min(240, params.slotDurationMinutes || 45));
  const step = duration + Math.max(0, params.bufferMinutes || 0);
  const maxCap = Math.max(1, params.maxBookingsPerSlot || 1);

  const todayIST = getTodayISTDateStr();
  const currentISTMins = getCurrentISTMinutes();
  const isToday = params.dateStr === todayIST;

  const slots: GeneratedSlot[] = [];
  for (let cursor = openMins; cursor + duration <= closeMins; cursor += step) {
    const startTime = minutesToTime(cursor);
    const endTime = minutesToTime(cursor + duration);
    const bookedCount = params.activeBookingsByStartTime[startTime] ?? 0;
    const remainingCapacity = Math.max(0, maxCap - bookedCount);
    const isPastToday = isToday && cursor <= currentISTMins + 30;
    slots.push({
      startTime,
      endTime,
      label: `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`,
      available: !isPastToday && remainingCapacity > 0,
      remainingCapacity: isPastToday ? 0 : remainingCapacity,
    });
  }

  return slots;
}

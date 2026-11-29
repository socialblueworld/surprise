export interface ElapsedTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isFuture: boolean;
}

/**
 * Calculates elapsed time from a date (YYYY-MM-DD) and time (HH:mm)
 * in Asia/Kolkata (IST, UTC+05:30).
 */
export function calculateElapsedIST(startDate: string, startTime: string): ElapsedTime {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : '2026-11-23';
  const safeTime = /^\d{2}:\d{2}$/.test(startTime) ? startTime : '06:52';

  // IST is permanently UTC+05:30 (no DST)
  const startMs = Date.parse(`${safeDate}T${safeTime}:00+05:30`);
  if (Number.isNaN(startMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isFuture: false };
  }

  const nowMs = Date.now();
  const diffMs = nowMs - startMs;
  const isFuture = diffMs < 0;
  const totalSeconds = Math.floor(Math.abs(diffMs) / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isFuture };
}

export function formatISTDisplay(startDate: string, startTime: string): string {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : '2026-11-23';
  const safeTime = /^\d{2}:\d{2}$/.test(startTime) ? startTime : '06:52';
  const ms = Date.parse(`${safeDate}T${safeTime}:00+05:30`);
  if (Number.isNaN(ms)) return `${safeDate} · ${safeTime} IST`;

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(ms)) + ' IST';
}

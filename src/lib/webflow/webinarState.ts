/**
 * Pure webinar lifecycle state resolver shared between `/resources` and `/webinars/[slug]`.
 *
 * Computes whether a webinar is upcoming (registration open or closed), ended with a
 * published recording, or ended without a recording, respecting both explicit status flags
 * and timezone-aware wall-clock timestamps.
 */

export interface WebinarStateInput {
  status?: string;
  start?: string | number;
  end?: string | number;
  dateLabel?: string;
  timeLabel?: string;
  timezone?: string;
  registration?: string;
  recording?: string;
  calendar?: string;
}

export interface WebinarResolvedState {
  start: number;
  end: number;
  ended: boolean;
  upcoming: boolean;
  register: boolean;
  watch: boolean;
  calendarAvailable: boolean;
  browse: boolean;
  endedMessage: boolean;
  registration: string | null;
  recording: string | null;
  calendar: string | null;
}

const ENDED_STATUS_IDS = new Set([
  '179f7103171c8ca291bb3ba680830b1e',
  'a163bfe0f2a866e11d044813f7ed77ee',
]);
const CLOSED_STATUS_ID = 'ac95f5cc637ec2eb0b1b981db6d17ce0';

export function usableExternalUrl(value?: string | null): string | null {
  if (!value || /^(#|javascript:)/i.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (/(^|\.)psainc\.ca$/i.test(url.hostname) && /^\/(webinars|resources)\/?$/.test(url.pathname)) {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

function readTimestamp(value?: string | number): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : Number.NaN;
  if (typeof value !== 'string' || !value.trim()) return Number.NaN;
  if (/^\d{13}$/.test(value)) return Number(value);
  return /(?:T\d{2}:|\d{1,2}:\d{2})/.test(value) ? Date.parse(value) : Number.NaN;
}

function labelledTimestamp(
  dateLabel?: string,
  timeLabel?: string,
  timezone?: string,
  useEnd = false,
): number {
  const date = new Date(Date.parse(`${dateLabel || ''} 12:00:00 UTC`));
  const text = (timeLabel || '').toLowerCase().replace(/\./g, '');
  const times = [...text.matchAll(/(\d{1,2}):(\d{2})\s*(am|pm)?/g)];
  if (!Number.isFinite(+date) || !times.length || (useEnd && times.length < 2)) return Number.NaN;
  const match = times[useEnd ? 1 : 0];
  const meridiem = match[3] || times[times.length - 1][3];
  let hour = Number(match[1]);
  if (meridiem) hour = (hour % 12) + (meridiem === 'pm' ? 12 : 0);
  const wall = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), hour, Number(match[2]));
  let instant = wall;
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'America/Toronto',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    for (let pass = 0; pass < 2; pass += 1) {
      const parts = Object.fromEntries(formatter.formatToParts(instant).map((part) => [part.type, part.value]));
      const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
      instant = wall - (shown - instant);
    }
    return instant;
  } catch {
    return Number.NaN;
  }
}

function sameDestination(a: string | null, b: string | null): boolean {
  if (!a || !b) return false;
  return a.replace(/#.*$/, '').replace(/\/$/, '') === b.replace(/#.*$/, '').replace(/\/$/, '');
}

export function resolveWebinarState(data: WebinarStateInput, now = Date.now()): WebinarResolvedState {
  const status = String(data.status || '').toLowerCase().trim();
  const manualEnded = status.startsWith('ended') || ENDED_STATUS_IDS.has(status);
  const closed = status === 'upcoming without registration' || status === CLOSED_STATUS_ID;

  let start = readTimestamp(data.start);
  let end = readTimestamp(data.end);
  if (!Number.isFinite(start)) start = labelledTimestamp(data.dateLabel, data.timeLabel, data.timezone, false);
  if (!Number.isFinite(end)) end = labelledTimestamp(data.dateLabel, data.timeLabel, data.timezone, true);

  const registration = usableExternalUrl(data.registration);
  const recording = usableExternalUrl(data.recording);
  const calendar = usableExternalUrl(data.calendar);

  const ended = manualEnded || (Number.isFinite(end) && now >= end);
  const upcoming = !ended && Number.isFinite(start) && now < start;
  const register = upcoming && !closed && Boolean(registration);
  const watch = ended && Boolean(recording);
  const calendarAvailable =
    upcoming && Number.isFinite(end) && end > start && Boolean(calendar) && !sameDestination(calendar, registration);

  return {
    start,
    end,
    ended,
    upcoming,
    register,
    watch,
    calendarAvailable,
    browse: !register && !watch,
    endedMessage: ended && !watch,
    registration,
    recording,
    calendar,
  };
}

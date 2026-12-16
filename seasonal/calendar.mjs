const surfaces = new Set(['landing', 'lobby', 'tv-waiting']);
const dayMillis = 86_400_000;

// Gregorian (Western) Easter, Meeus/Jones/Butcher algorithm.
function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const l = (32 + 2 * e + 2 * Math.floor(c / 4) - h - c % 4) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1);
}

// Priority is declaration order: first eligible event wins. No stacking.
const events = [
  { id: 'hungary-august-20', matches: ({ md, region }) => region === 'HU' && md === 820 },
  { id: 'easter', matches: ({ civil, year }) => Math.abs(civil - easterSunday(year)) <= dayMillis },
  { id: 'halloween', matches: ({ md }) => md === 1031 },
  { id: 'year-end', matches: ({ md }) => md >= 1224 || md === 101 },
];

// The caller injects an instant; locale and browser time zone never choose the calendar.
export function seasonalTheme({ config, surface, now }) {
  if (config?.enabled !== true || !surfaces.has(surface) || !(now instanceof Date) ||
      !Number.isFinite(now.getTime()) || !/^[A-Z]{2}$/.test(config.region ?? '') ||
      typeof config.timeZone !== 'string' || !config.timeZone) return null;

  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: config.timeZone, calendar: 'gregory', numberingSystem: 'latn',
      year: 'numeric', month: 'numeric', day: 'numeric',
    }).formatToParts(now);
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
  const { year, month, day } = Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]));
  const event = events.find(({ matches }) => matches({
    region: config.region, md: month * 100 + day, civil: Date.UTC(year, month - 1, day), year,
  }));
  return event ? { id: event.id } : null;
}

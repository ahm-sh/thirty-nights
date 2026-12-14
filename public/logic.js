// Shared by the page, the server and the tests.
import { FORECAST } from './forecast.js';

export const FIRST_FAST = '2027-02-08'; // expected; the moon decides
export const FASTS = 30;
export const WAIT_DAYS = 90; // gap between donations; the blood bank has the final say
export const GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const DAY = 86400000;
const CITY = { lat: 33.684, lon: 73.048, tz: 5 };

export const toDate = (iso) => new Date(iso + 'T00:00:00Z');
export const toISO = (d) => d.toISOString().slice(0, 10);
export const addDays = (iso, n) => toISO(new Date(toDate(iso).getTime() + n * DAY));
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);

// Sunset in minutes after midnight, local time (NOAA approximation).
export function sunset(iso, { lat, lon, tz } = CITY) {
  const rad = Math.PI / 180;
  const n = daysBetween(iso.slice(0, 4) + '-01-01', iso);
  const g = ((2 * Math.PI) / 365) * (n + 0.25);
  const eq =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g));
  const dec =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);
  const ha =
    Math.acos(
      Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec),
    ) / rad;
  return Math.round(720 - 4 * (lon - ha) - eq + tz * 60);
}
export const clock = (m) =>
  `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${m >= 720 ? 'pm' : 'am'}`;
export const ordinal = (n) =>
  n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

// Eid day itself is left out: nobody should be asked to run a drive on it.
export const NIGHTS = Object.entries(FORECAST)
  .filter(([id]) => id !== 'E1')
  .map(([id, ratio]) => {
    const n = Number(id.slice(1)),
      eid = id[0] === 'E';
    const date = addDays(FIRST_FAST, eid ? FASTS + n - 1 : n - 1);
    return {
      id,
      n,
      eid,
      date,
      drop: Math.max(0, 1 - ratio),
      sunset: sunset(date),
      label: eid ? `Day ${n} of Eid` : `After the ${ordinal(n)} iftar`,
    };
  });
export const night = (id) => NIGHTS.find((x) => x.id === id);

// Can someone who last gave on `last` give on this night?
export function eligibility(nightId, last) {
  const t = night(nightId);
  if (!last) return { ok: true };
  const ready = addDays(last, WAIT_DAYS);
  if (ready <= t.date) return { ok: true };
  return {
    ok: false,
    ready,
    next: NIGHTS.filter((x) => x.date >= ready)
      .sort((a, b) => b.drop - a.drop)
      .map((x) => x.id),
  };
}
// Weakest nights that still need a masjid come first, then nights that still need donors.
// Nights 1 to 29 always happen, so they go ahead of the 30th and the Eid nights.
const certain = (t) => !t.eid && t.n < 30;
export function hardestOpen(claims) {
  const by = [...NIGHTS].sort((a, b) => certain(b) - certain(a) || b.drop - a.drop);
  return (
    by.find((n) => !claims[n.id]) || by.find((n) => claims[n.id].donors.length < claims[n.id].goal) || by[0]
  );
}
const clean = (s, max) =>
  String(s ?? '')
    .replace(/[\u0000-\u001f<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
const validDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(+toDate(s)) && toISO(toDate(s)) === s;

export function checkClaim(b) {
  const masjid = clean(b.masjid, 60),
    area = clean(b.area, 40),
    goal = Math.round(Number(b.goal));
  if (!night(b.night)) return { error: 'Pick a night from the calendar.' };
  if (masjid.length < 3) return { error: 'Enter the name of your masjid.' };
  if (area.length < 2) return { error: 'Enter the area, for example F8.' };
  if (!(goal >= 5 && goal <= 100)) return { error: 'Choose between 5 and 100 donors.' };
  return { value: { masjid, area, goal } };
}
export function checkJoin(b, today) {
  const name = clean(b.name, 24),
    group = GROUPS.includes(b.group) ? b.group : '';
  if (!night(b.night)) return { error: 'Pick a night from the calendar.' };
  if (!name) return { error: 'Enter your first name.' };
  if (b.last) {
    if (!validDate(b.last) || b.last > today) return { error: 'Check the date you last gave blood.' };
    if (!eligibility(b.night, b.last).ok)
      return { error: 'You will not be ready to give again by this night. Pick a later one.' };
  }
  return { value: { name, group } }; // the donation date is checked, never stored
}
export function ics(t, claim, url) {
  const z = (m) => {
    const u = new Date(toDate(t.date).getTime() + (m - CITY.tz * 60) * 60000);
    return u.toISOString().replace(/[-:]|\.\d{3}/g, '');
  };
  const esc = (s) => s.replace(/([\;,])/g, '\\$1');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Thirty Nights//EN',
    'BEGIN:VEVENT',
    `UID:${t.id}-2027@thirty-nights`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART:${z(t.sunset + 60)}`,
    `DTEND:${z(t.sunset + 180)}`,
    `SUMMARY:${esc('Give blood at ' + claim.masjid)}`,
    `LOCATION:${esc(claim.masjid + ', ' + claim.area)}`,
    `DESCRIPTION:${esc('Eat and drink well at iftar first. Please do not give blood elsewhere before tonight, or you may have to wait. ' + url)}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    'DESCRIPTION:Tomorrow is your night to give blood',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

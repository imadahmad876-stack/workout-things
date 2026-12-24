/* Prayer times, worked out on the phone. The location never leaves it. */
import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from '../vendor/adhan.js';

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const METHODS = {
  NorthAmerica: 'ISNA (North America)', MuslimWorldLeague: 'Muslim World League', MoonsightingCommittee: 'Moonsighting Committee', Egyptian: 'Egyptian General Authority',
  UmmAlQura: 'Umm al-Qura, Makkah', Karachi: 'Karachi', Dubai: 'Gulf region', Kuwait: 'Kuwait', Qatar: 'Qatar',
};
export const HIGH = { MiddleOfTheNight: 'Middle of the night', SeventhOfTheNight: 'Seventh of the night', TwilightAngle: 'Twilight angle' };

const LOCAL = { 'Africa/Cairo': 'Egyptian', 'Asia/Riyadh': 'UmmAlQura', 'Asia/Karachi': 'Karachi', 'Asia/Kolkata': 'Karachi', 'Asia/Dhaka': 'Karachi', 'Asia/Dubai': 'Dubai', 'Asia/Kuwait': 'Kuwait', 'Asia/Qatar': 'Qatar' };
/** A sensible first choice of method for where the phone is. */
export const methodFor = zone => LOCAL[zone] || (/^(America|US|Canada)\//.test(zone) ? 'NorthAmerica' : 'MuslimWorldLeague');

/** The five prayers and sunrise for the local day that `day` falls on, or null where the sun gives no answer. */
export function timesFor(s, day) {
  const p = CalculationMethod[s.method]();
  p.madhab = s.asr === 'later' ? Madhab.Hanafi : Madhab.Shafi; p.highLatitudeRule = HighLatitudeRule[s.high];
  const t = new PrayerTimes(new Coordinates(s.lat, s.lon), day, p), out = {};
  for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) { if (isNaN(t[k])) return null; out[k] = new Date(Math.floor(t[k] / 6e4) * 6e4 + (s.prayers[k]?.offset || 0) * 6e4); }
  return out;
}

/** The last prayer that came in and the next one. Looks at three days, because in some places Isha falls after midnight. */
export function around(s, now) {
  const all = [];
  for (const d of [-1, 0, 1]) { const t = timesFor(s, new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 12)); if (t) for (const name of PRAYERS) all.push({ name, at: t[name] }); }
  all.sort((a, b) => a.at - b.at);
  return { last: all.filter(x => x.at <= now).pop() || null, next: all.find(x => x.at > now) || null };
}

/** The same choice the Adhan Hub makes: one line a day for each prayer, moving on by one daily. A prayer with lines of its own gets those now and then, so that each comes round about as often as the shared ones. */
export function reminder(list, prayer, at) {
  const day = Math.round(Date.UTC(at.getFullYear(), at.getMonth(), at.getDate()) / 864e5) + 719163, own = list.filter(r => r.prayers?.includes(prayer)); // counted from the year 1, as the hub does
  const shared = list.filter(r => !r.prayers), every = Math.max(2, Math.floor(shared.length / own.length)); // no lines of its own makes this endless
  if (own.length && day % every === 0) return own[day / every % own.length];
  return shared[(day + PRAYERS.indexOf(prayer) * Math.floor(shared.length / 5)) % shared.length];
}

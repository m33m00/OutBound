import type { Airport, Flight } from '../types';
import { addDays, tzOffsetMin, zonedToUtc } from '../time';

/**
 * The flight network (Jayden, 2026-12-18): one real week of scheduled nonstop flights from a schedule report,
 * repeated every week of the year (a Tuesday search gets the report's Tuesday flights, and so on).
 * week.json is made by scripts/build-network.py; don't hand-edit it. Each airport pair keeps every day it's
 * flown, at most `pairCap` flights a day. Airline codes are the marketing airline (what the ticket and logo show).
 */
interface NetworkFile {
  week: [string, string];
  pairCap: number;
  airlines: string[];
  aircraft: string[];
  /** [code, name, lon, lat, tz, city, region, country, airportName] */
  airports: [string, string, number, number, string, string, string, string, string][];
  /** origin -> destination -> "airline,number,depMin,blockMin,dayMask,aircraft;..." (numbers base 36). */
  routes: Record<string, Record<string, string>>;
}

// require, not import: a typed JSON import makes TypeScript read the whole 4 MB file on every check.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const DATA = require('./week.json') as NetworkFile;

/** The report's week (Monday to Sunday), for the About line. */
export const NETWORK_WEEK: readonly [string, string] = DATA.week;

/** Every airport the network flies to or from. */
export const NETWORK_AIRPORTS: Readonly<Record<string, Airport>> = Object.fromEntries(
  DATA.airports.map(([code, name, lon, lat, tz, city, region, country, airportName]) => [
    code,
    { code, name, lon, lat, tz, city, ...(region ? { region } : {}), country, airportName } satisfies Airport,
  ]),
);

/** Every airline in the network, most flights first. */
export const NETWORK_AIRLINES: readonly string[] = DATA.airlines;

/** Destinations flown nonstop from each airport on any day of the week. */
export function networkRouteMap(): ReadonlyMap<string, readonly string[]> {
  if (!routeMap) routeMap = new Map(Object.entries(DATA.routes).map(([from, d]) => [from, Object.keys(d)]));
  return routeMap;
}
let routeMap: Map<string, string[]> | undefined;

interface ScheduledFlight {
  airline: string;
  flightNumber: string;
  to: string;
  depMin: number;
  blockMin: number;
  /** Bit 0 Monday ... bit 6 Sunday. */
  days: number;
  aircraft?: string;
}

const schedules = new Map<string, ScheduledFlight[]>();

/** One airport's weekly departures, decoded the first time they're asked for. */
function scheduleFrom(origin: string): ScheduledFlight[] {
  let list = schedules.get(origin);
  if (list) return list;
  list = [];
  for (const [to, packed] of Object.entries(DATA.routes[origin] ?? {})) {
    for (const rec of packed.split(';')) {
      const [a, flightNumber, dep, block, mask, ac] = rec.split(',');
      const aircraft = ac ? DATA.aircraft[parseInt(ac, 36)] : undefined;
      list.push({
        airline: DATA.airlines[parseInt(a, 36)],
        flightNumber,
        to,
        depMin: parseInt(dep, 36),
        blockMin: parseInt(block, 36),
        days: parseInt(mask, 36),
        ...(aircraft ? { aircraft } : {}),
      });
    }
  }
  list.sort((x, y) => x.depMin - y.depMin);
  schedules.set(origin, list);
  return list;
}

const MIN = 60_000;

/** Monday 0 ... Sunday 6 for a "YYYY-MM-DD" date. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

/**
 * The network's flights leaving `origin` on local `date`, using the report's flights for that weekday.
 * Ids follow the engine rule (airline + number + date + origin).
 */
export function networkFlightsOn(origin: string, date: string, airports: Readonly<Record<string, Airport>>): Flight[] {
  const tz = airports[origin]?.tz;
  if (!tz) return [];
  const bit = 1 << weekdayOf(date);
  // One offset for the day unless the clocks change that day (then each flight gets its own).
  const midnight = zonedToUtc(date, '00:00', tz);
  const nextMidnight = zonedToUtc(addDays(date, 1), '00:00', tz);
  const steady = tzOffsetMin(midnight, tz) === tzOffsetMin(nextMidnight - MIN, tz);
  const out: Flight[] = [];
  for (const s of scheduleFrom(origin)) {
    if (!(s.days & bit) || !airports[s.to]) continue;
    const departUtc = steady
      ? midnight + s.depMin * MIN
      : zonedToUtc(date, `${Math.floor(s.depMin / 60)}:${String(s.depMin % 60).padStart(2, '0')}`, tz);
    out.push({
      id: `${s.airline}${s.flightNumber}-${date}-${origin}`,
      airline: s.airline,
      flightNumber: s.flightNumber,
      from: origin,
      to: s.to,
      departUtc,
      arriveUtc: departUtc + s.blockMin * MIN,
      ...(s.aircraft ? { aircraft: s.aircraft } : {}),
    });
  }
  return out;
}

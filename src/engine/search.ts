import { endAirports } from './airports';
import { airlineAllowed, leavesInTimes } from './filters';
import { legSeats, routeTier, tierRank } from './seats';
import { addDays, daysBetween, localDate, minutes, zonedToUtc } from './time';
import type {
  Flight,
  FlightDataProvider,
  Itinerary,
  LegSeats,
  SearchOptions,
  PlaceRef,
  SearchOutcome,
  SearchRequest,
} from './types';

const MIN = 60_000;

/** DECISIONS.md "Search" defaults. All adjustable. */
export const DEFAULT_SEARCH_OPTIONS: Omit<SearchOptions, 'now'> = {
  maxStops: 3,
  minConnectSameAirlineMin: 60,
  minConnectSwitchMin: 90,
  maxLayoverMin: 240,
  maxTripMin: 24 * 60,
  departTimes: [],
  avoidAirports: [],
  answeredOnly: false,
  airlines: [],
  airlineRegion: 'all',
  limit: 10,
};

export const MAX_DAYS_OUT = 7;

/**
 * Big-network limits (2026-12-18, the one-week flight network). Once this many routes are found, search
 * stops looking for routes with more stops. Provisional, not John-decided.
 */
export const ENOUGH_ROUTES = 30;
/** Safety cap on connection checks for one search, so a phone never stalls on a huge market. */
export const WORK_BUDGET = 400_000;

/** Index of the first flight leaving at or after `utc` in a list sorted by departure. */
function firstAtOrAfter(list: readonly Flight[], utc: number): number {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].departUtc < utc) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Fewest legs from each airport to any destination over `routes` (origin -> nonstop destinations), up to
 * `maxLegs`. Airports that can't make it within that are left out.
 */
export function legsToDestination(
  routes: ReadonlyMap<string, readonly string[]>,
  destinations: Iterable<string>,
  maxLegs: number,
): Map<string, number> {
  const into = new Map<string, string[]>();
  for (const [from, tos] of routes) {
    for (const to of tos) {
      const list = into.get(to);
      if (list) list.push(from);
      else into.set(to, [from]);
    }
  }
  const dist = new Map<string, number>();
  let frontier = [...destinations];
  for (const d of frontier) dist.set(d, 0);
  for (let legs = 1; legs <= maxLegs && frontier.length; legs++) {
    const next: string[] = [];
    for (const code of frontier) {
      for (const from of into.get(code) ?? []) {
        if (dist.has(from)) continue;
        dist.set(from, legs);
        next.push(from);
      }
    }
    frontier = next;
  }
  return dist;
}

/**
 * Default sort (John, 2026-10-30): departure time, earliest first. Ties go to
 * the earlier arrival, then fewer stops, then best availability (route tier,
 * Q-013), then id so the order is stable. Full routes are not demoted.
 */
export function compareItineraries(a: Itinerary, b: Itinerary): number {
  return (
    a.departUtc - b.departUtc ||
    a.arriveUtc - b.arriveUtc ||
    a.stops - b.stops ||
    tierRank(a.tier) - tierRank(b.tier) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}

/** At most this many routes that already left (by schedule) make the list once it's over the limit. */
export const KEEP_LEFT = 3;

/**
 * The `limit` routes to show, still in departure order. In departure order a
 * plain cut would fill the list with the day's early flights that have already
 * left, so once there are more than `limit`, keep only the KEEP_LEFT routes
 * that left most recently and fill the rest with routes still to leave (more
 * that left fill in if fewer are still to leave). Provisional, not John-decided.
 */
export function pickResults(sorted: Itinerary[], now: number, limit: number): Itinerary[] {
  if (sorted.length <= limit) return sorted;
  const left = sorted.filter((it) => it.departUtc < now);
  const ahead = sorted.filter((it) => it.departUtc >= now);
  const aheadCount = Math.min(ahead.length, Math.max(limit - KEEP_LEFT, limit - left.length));
  const leftCount = Math.min(left.length, limit - aheadCount);
  const picked = [...left.slice(left.length - leftCount), ...ahead.slice(0, aheadCount)];
  return withNonstops(sorted, picked, now);
}

/**
 * Every nonstop still to leave always makes the list (John, 2026-11-02: "Always show nonstops"), so a
 * crowd of 2 and 3 stop routes can't push one out. Each one that was cut takes the place of a
 * connecting route: the one with the most stops, latest first. The list never grows past the limit;
 * departure order is kept.
 */
function withNonstops(sorted: Itinerary[], picked: Itinerary[], now: number): Itinerary[] {
  const chosen = new Set(picked.map((it) => it.id));
  const missing = sorted.filter((it) => it.stops === 0 && it.departUtc >= now && !chosen.has(it.id));
  if (!missing.length) return picked;
  const droppable = picked.filter((it) => it.stops > 0).sort((a, b) => b.stops - a.stops || b.departUtc - a.departUtc);
  for (const nonstop of missing) {
    // Nonstops only push out connections; when nonstops alone fill the list it stays at the limit.
    const out = droppable.shift();
    if (!out) break;
    chosen.delete(out.id);
    chosen.add(nonstop.id);
  }
  return sorted.filter((it) => chosen.has(it.id));
}

/**
 * Find itineraries from `origin` to `destination` with 0-3 stops, departing
 * on the request's local date. Reads only from the provider. Flights that
 * already left are kept, at the top in time order (Q-047, 2026-10-30); live
 * status grays them.
 */
export async function searchItineraries(
  provider: FlightDataProvider,
  request: SearchRequest,
  options: Partial<SearchOptions> = {},
): Promise<Itinerary[]> {
  const all = await findAll(provider, request, options);
  return pickResults(all, options.now ?? Date.now(), options.limit ?? DEFAULT_SEARCH_OPTIONS.limit);
}

/**
 * Search plus what the app needs when nothing shows (Q-047). When the
 * filters (`options`) leave no routes, the same search runs again with
 * `looseOptions` (the loosest filter values) to tell "the market has no
 * flights that day" (hiddenCount 0) from "your filters hid N routes".
 */
export async function searchRoutes(
  provider: FlightDataProvider,
  request: SearchRequest,
  options: Partial<SearchOptions> = {},
  looseOptions: Partial<SearchOptions> = {},
): Promise<SearchOutcome> {
  const limit = options.limit ?? DEFAULT_SEARCH_OPTIONS.limit;
  const now = options.now ?? Date.now();
  const results = pickResults(await findAll(provider, request, options), now, limit);
  if (results.length) return { results, hiddenCount: 0, hiddenResults: [] };
  const loose = await findAll(provider, request, { ...options, ...looseOptions });
  return { results, hiddenCount: loose.length, hiddenResults: pickResults(loose, now, limit) };
}

/** Every matching itinerary, sorted, before the result limit. */
async function findAll(
  provider: FlightDataProvider,
  request: SearchRequest,
  options: Partial<SearchOptions>,
): Promise<Itinerary[]> {
  const opt: SearchOptions = { ...DEFAULT_SEARCH_OPTIONS, now: Date.now(), ...options };
  const originAirport = provider.getAirport(request.origin);
  if (!originAirport) throw new RangeError(`Unknown airport ${request.origin}`);
  if (!provider.getAirport(request.destination)) {
    throw new RangeError(`Unknown airport ${request.destination}`);
  }

  const daysOut = daysBetween(localDate(opt.now, originAirport.tz), request.date);
  if (daysOut < 0 || daysOut > MAX_DAYS_OUT) {
    throw new RangeError(`Date ${request.date} is not 0-${MAX_DAYS_OUT} days out`);
  }

  // Area toggle on (Q-048): that end searches every airport in its area. An avoided area airport is
  // dropped, but the airport typed in From or To always stays (round 174).
  const avoid = new Set(opt.avoidAirports.filter((c) => c !== request.origin && c !== request.destination));
  // A whole country, state or city (round 224) searches every airport in it, with no transfer time to show.
  const endOf = (code: string, wholeArea: boolean, group?: PlaceRef): [string, number | null][] =>
    group ? group.airports.map((c) => [c, null]) : endAirports(code, wholeArea);
  const origins = new Map(endOf(request.origin, !!request.originArea, request.originGroup).filter(([c]) => !avoid.has(c)));
  const destinations = new Map(
    endOf(request.destination, !!request.destinationArea, request.destinationGroup).filter(([c]) => !avoid.has(c)),
  );
  const airlineOk = (f: Flight) => airlineAllowed(f.airline, opt.airlines, opt.airlineRegion);
  // Intermediate stops never use an airport in the origin's or destination's area (Dallas: DAL and DFW),
  // whether or not the area pill is on, so a route never flies away and connects back through the city it
  // left or is headed to (Jayden, 2026-11-13: DAL > DEN > DFW > BNA).
  // A group end counts the same way: no connection back through Texas on a Texas search.
  const ends = new Set(
    [
      ...(request.originGroup?.airports ?? [request.origin]),
      ...(request.destinationGroup?.airports ?? [request.destination]),
    ].flatMap((code) => endAirports(code, true).map(([c]) => c)),
  );

  // One fetch per airport, wide enough for the date plus a full-length trip. Kept in departure order so a
  // connection only looks at flights inside its layover window.
  const windowStart = zonedToUtc(addDays(request.date, -1), '00:00', originAirport.tz);
  const windowEnd = zonedToUtc(addDays(request.date, 3), '00:00', originAirport.tz);
  const departures = new Map<string, Promise<Flight[]>>();
  const departuresFrom = (code: string) => {
    let p = departures.get(code);
    if (!p) {
      p = provider
        .getDepartures(code, windowStart, windowEnd)
        .then((list) => [...list].sort((a, b) => a.departUtc - b.departUtc));
      departures.set(code, p);
    }
    return p;
  };

  // Legs still needed from each airport to reach the destination, when the provider knows its routes
  // (the full network): a connection that can't get there in the stops left is never followed.
  const maxLegs = opt.maxStops + 1;
  const legsToGo = provider.routeMap ? legsToDestination(provider.routeMap(), destinations.keys(), maxLegs) : null;
  const canReach = (code: string, legsLeft: number) => !legsToGo || (legsToGo.get(code) ?? Infinity) <= legsLeft;
  const minConnectAny = Math.min(opt.minConnectSameAirlineMin, opt.minConnectSwitchMin);

  const found: Flight[][] = [];
  let work = 0;

  async function extend(path: Flight[], visited: Set<string>, legs: number): Promise<void> {
    const last = path[path.length - 1];
    if (destinations.has(last.to)) {
      if (path.length === legs) found.push(path);
      return;
    }
    if (path.length >= legs) return;
    const list = await departuresFrom(last.to);
    for (let i = firstAtOrAfter(list, last.arriveUtc + minConnectAny * MIN); i < list.length; i++) {
      const next = list[i];
      const layover = (next.departUtc - last.arriveUtc) / MIN;
      if (layover > opt.maxLayoverMin) break;
      if (++work > WORK_BUDGET) return;
      const minConnect = next.airline === last.airline ? opt.minConnectSameAirlineMin : opt.minConnectSwitchMin;
      if (layover < minConnect) continue;
      if (visited.has(next.to)) continue;
      if (avoid.has(next.to) || !airlineOk(next)) continue;
      if (ends.has(next.to) && !destinations.has(next.to)) continue;
      if ((next.arriveUtc - path[0].departUtc) / MIN > opt.maxTripMin) continue;
      if (!canReach(next.to, legs - path.length - 1)) continue;
      await extend([...path, next], new Set(visited).add(next.to), legs);
    }
  }

  // Fewest stops first. On a big network a market can have thousands of 2 and 3 stop routes; once
  // ENOUGH_ROUTES are found, routes with more stops aren't looked for (only 10 show).
  for (let legs = 1; legs <= maxLegs && found.length < ENOUGH_ROUTES && work <= WORK_BUDGET; legs++) {
    for (const code of origins.keys()) {
      const airport = provider.getAirport(code);
      if (!airport) continue;
      for (const f of await departuresFrom(code)) {
        if (localDate(f.departUtc, airport.tz) !== request.date) continue;
        if (!leavesInTimes(f.departUtc, airport.tz, opt.departTimes)) continue;
        if (avoid.has(f.to) || !airlineOk(f)) continue;
        if (f.to === code || (ends.has(f.to) && !destinations.has(f.to))) continue;
        if ((f.arriveUtc - f.departUtc) / MIN > opt.maxTripMin) continue;
        if (!canReach(f.to, legs - 1)) continue;
        await extend([f], new Set([code, f.to]), legs);
      }
    }
  }

  const seats = new Map<string, Promise<LegSeats>>();
  const seatsFor = (id: string) => {
    let p = seats.get(id);
    if (!p) {
      p = provider.getSeatReports(id).then(legSeats);
      seats.set(id, p);
    }
    return p;
  };

  const itineraries = await Promise.all(
    found.map(async (flights): Promise<Itinerary> => {
      const legSeatList = await Promise.all(flights.map((f) => seatsFor(f.id)));
      const first = flights[0];
      const last = flights[flights.length - 1];
      const tier = routeTier(legSeatList);
      return {
        id: flights.map((f) => f.id).join('+'),
        pathKey: [first.from, ...flights.map((f) => f.to)].join('>'),
        legs: flights.map((flight, i) => ({ flight, seats: legSeatList[i] })),
        stops: flights.length - 1,
        connections: flights.slice(1).map((f, i) => ({
          airport: f.from,
          layoverMin: minutes(f.departUtc - flights[i].arriveUtc),
          sameAirline: f.airline === flights[i].airline,
        })),
        departUtc: first.departUtc,
        arriveUtc: last.arriveUtc,
        totalMin: minutes(last.arriveUtc - first.departUtc),
        // A group end has no one airport you asked for, so no "Leaves from AUS, near DAL" note.
        requestedOrigin: request.originGroup ? first.from : request.origin,
        requestedDestination: request.destinationGroup ? last.to : request.destination,
        origin: first.from,
        destination: last.to,
        originTransferMin: origins.get(first.from) ?? null,
        destinationTransferMin: destinations.get(last.to) ?? null,
        tier,
        isFull: tier === 'full',
      };
    }),
  );

  // Only answered loads (round 174): every flight has a load someone reported.
  const kept = opt.answeredOnly ? itineraries.filter((it) => it.legs.every((l) => l.seats.source === 'reported')) : itineraries;
  return kept.sort(compareItineraries);
}

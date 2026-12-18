import { AIRPORTS } from '../airports';
import { sampleSeatReport } from '../sample/sampleProvider';
import { addDays, localDate } from '../time';
import type { Flight, FlightDataProvider } from '../types';

import { networkFlightsOn, networkRouteMap } from './network';

/**
 * Search over the one-week flight network (src/engine/network), every week of the year alike. Flights are
 * built per airport and day the first time a search asks, so the phone never holds the whole year.
 * Seats are SAMPLE DATA (made up, stable per flight) like the old sample schedule's, until real loads exist.
 */
export function createNetworkProvider(now = Date.now()): FlightDataProvider {
  const days = new Map<string, Flight[]>();
  const flightsOn = (origin: string, date: string) => {
    const key = `${origin}|${date}`;
    let list = days.get(key);
    if (!list) {
      list = networkFlightsOn(origin, date, AIRPORTS);
      days.set(key, list);
    }
    return list;
  };

  return {
    async getDepartures(airport, fromUtc, toUtc) {
      const tz = AIRPORTS[airport]?.tz;
      if (!tz || toUtc <= fromUtc) return [];
      const out: Flight[] = [];
      // Every local date the window touches.
      const last = localDate(toUtc - 1, tz);
      for (let date = localDate(fromUtc, tz), n = 0; date <= last && n < 40; date = addDays(date, 1), n++) {
        for (const f of flightsOn(airport, date)) if (f.departUtc >= fromUtc && f.departUtc < toUtc) out.push(f);
      }
      return out;
    },
    async getSeatReports(flightId) {
      const report = sampleSeatReport(flightId, now);
      return report ? [report] : [];
    },
    getAirport(code) {
      return AIRPORTS[code];
    },
    routeMap: networkRouteMap,
  };
}

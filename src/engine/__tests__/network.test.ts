// The real one-week network, not the empty one jest/network.js gives every other test.
jest.unmock('../network/week.json');

import { AIRPORTS } from '../airports';
import {
  NETWORK_AIRLINES,
  NETWORK_AIRPORTS,
  NETWORK_WEEK,
  networkFlightsOn,
  networkRouteMap,
  weekdayOf,
} from '../network/network';
import { createNetworkProvider } from '../network/networkProvider';
import { legsToDestination, searchRoutes } from '../search';
import { addDays, localDate } from '../time';

const NOW = Date.UTC(2026, 11, 18, 14); // Fri Dec 18 2026, 8 AM in Dallas
const TODAY = localDate(NOW, 'America/Chicago');
const numbers = (code: string, date: string) =>
  networkFlightsOn(code, date, AIRPORTS).map((f) => `${f.airline}${f.flightNumber}>${f.to}`);

describe('one-week flight network (2026-12-18)', () => {
  it('is the report week, Monday to Sunday', () => {
    expect(NETWORK_WEEK).toEqual(['2027-03-08', '2027-03-14']);
    expect(weekdayOf(NETWORK_WEEK[0])).toBe(0);
    expect(weekdayOf(NETWORK_WEEK[1])).toBe(6);
  });

  it('knows thousands of airports, each placed and with a time zone, and keeps the hand-written names', () => {
    const codes = Object.keys(NETWORK_AIRPORTS);
    expect(codes.length).toBeGreaterThan(3000);
    for (const code of codes) {
      const a = AIRPORTS[code];
      expect(Math.abs(a.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(a.lon)).toBeLessThanOrEqual(180);
      expect(() => localDate(NOW, a.tz)).not.toThrow();
    }
    expect(AIRPORTS.DFW.name).toBe('Dallas/Fort Worth');
    expect(AIRPORTS.EWR.country).toBe('US');
  });

  it('has an airport at both ends of every route', () => {
    for (const [from, tos] of networkRouteMap()) {
      expect(AIRPORTS[from]).toBeDefined();
      for (const to of tos) expect(AIRPORTS[to]).toBeDefined();
    }
    expect(NETWORK_AIRLINES).toEqual(expect.arrayContaining(['AA', 'DL', 'UA', 'WN', 'AS', 'B6']));
  });

  it('repeats the same week all year: a weekday has the same flights a week and a year of weeks later', () => {
    for (let d = 0; d < 7; d++) {
      const date = addDays(TODAY, d);
      expect(numbers('DFW', date).length).toBeGreaterThan(100);
      expect(numbers('DFW', addDays(date, 7))).toEqual(numbers('DFW', date));
      expect(numbers('DFW', addDays(date, 7 * 51))).toEqual(numbers('DFW', date));
    }
  });

  it('keeps at most 4 flights a day on one airport pair, and has DFW to LAX nonstops every day', () => {
    for (let d = 0; d < 7; d++) {
      const byPair = new Map<string, number>();
      for (const f of networkFlightsOn('ATL', addDays(TODAY, d), AIRPORTS)) byPair.set(f.to, (byPair.get(f.to) ?? 0) + 1);
      expect(Math.max(...byPair.values())).toBeLessThanOrEqual(4);
      expect(networkFlightsOn('DFW', addDays(TODAY, d), AIRPORTS).filter((f) => f.to === 'LAX').length).toBeGreaterThan(0);
    }
  });

  it('gives each flight its local departure time and a later arrival', () => {
    for (const f of networkFlightsOn('LHR', TODAY, AIRPORTS)) {
      expect(localDate(f.departUtc, 'Europe/London')).toBe(TODAY);
      expect(f.arriveUtc).toBeGreaterThan(f.departUtc);
      expect(f.id).toBe(`${f.airline}${f.flightNumber}-${TODAY}-LHR`);
    }
  });

  it('searches big and small markets quickly', async () => {
    const provider = createNetworkProvider(NOW);
    const date = addDays(TODAY, 1);
    for (const [origin, destination] of [
      ['DFW', 'LAX'],
      ['JFK', 'NRT'],
      ['MSO', 'BTV'],
    ]) {
      const started = Date.now();
      const { results } = await searchRoutes(provider, { origin, destination, date }, { now: NOW });
      expect(Date.now() - started).toBeLessThan(5000);
      expect(results.length).toBeGreaterThan(0);
      for (const it of results) {
        expect(it.origin).toBe(origin);
        expect(it.destination).toBe(destination);
      }
    }
  });
});

describe('legsToDestination', () => {
  it('counts the fewest legs to the destination and leaves out airports too far away', () => {
    const routes = new Map([
      ['A', ['B']],
      ['B', ['C']],
      ['C', ['D']],
      ['X', ['A']],
    ]);
    expect(Object.fromEntries(legsToDestination(routes, ['D'], 3))).toEqual({ D: 0, C: 1, B: 2, A: 3 });
  });
});

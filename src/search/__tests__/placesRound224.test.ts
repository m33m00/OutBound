/**
 * Rounds 224 to 226: countries and cities in the airport picker, US states back in 226 (the US only), and where
 * the globe rests.
 */
import { AIRPORTS, type Airport } from '@/engine';
import { previewLines, PREVIEW_MAX, type PreviewEnd } from '@/map/previewLines';

import { searchAirports } from '../airports';
import { otherEndExcludes, searchRequest } from '../areas';
import { allPlaces, findPlace, flagOf, matchPlaces, placeCodes, placeRef, placeTree, restBetween } from '../places';

const all = searchAirports(false);
const tree = placeTree(all);
const names = (kids: { place?: { name: string }; airport?: Airport }[]) =>
  kids.map((k) => (k.place ? k.place.name : k.airport!.code));

describe('place tree', () => {
  it('lists countries with the United States first, then A to Z', () => {
    expect(tree.map((p) => p.name)).toEqual(['United States', 'Canada', 'Japan', 'Mexico', 'Spain', 'United Kingdom']);
    expect(tree[0].airports).toHaveLength(all.filter((a) => a.country === 'US').length);
  });

  it('goes country, state, city in the US (round 226), and country, city everywhere else', () => {
    const us = findPlace(tree, 'country:US')!;
    expect(us.children.every((k) => 'place' in k && k.place.kind === 'state')).toBe(true);
    const texas = findPlace(tree, 'state:US-TX')!;
    expect(texas.name).toBe('Texas');
    expect(texas.parent).toBe('country:US');
    expect(names(findPlace(tree, 'city:US-Dallas')!.children)).toEqual(['DAL', 'DFW']);
    expect(findPlace(tree, 'city:US-Dallas')!.parent).toBe('state:US-TX');
    expect(names(findPlace(tree, 'country:ES')!.children)).toEqual(['BCN', 'MAD']);
    expect(findPlace(tree, 'country:ES')!.airports).toEqual(['BCN', 'MAD']);
    // Canada keeps going straight to its cities: states are for the US only.
    expect(
      allPlaces(tree)
        .filter((p) => p.kind === 'state')
        .every((p) => p.country === 'US'),
    ).toBe(true);
  });

  it('a state with one airport is still a state, holding just that airport', () => {
    const arizona = findPlace(tree, 'state:US-AZ')!;
    expect(arizona.airports).toEqual(['PHX']);
    expect(names(arizona.children)).toEqual(['PHX']);
  });

  it('a one-airport city is that airport, and every place points back up', () => {
    expect(findPlace(tree, 'city:US-Austin')).toBeNull();
    expect(names(findPlace(tree, 'state:US-TX')!.children)).toContain('AUS');
    for (const p of allPlaces(tree)) if (p.parent) expect(findPlace(tree, p.parent)).not.toBeNull();
  });

  it('keeps two cities with the same name apart by their state', () => {
    const a = { code: 'PDX', name: 'Portland', city: 'Portland', region: 'OR', country: 'US', lon: -122.6, lat: 45.6 } as Airport;
    const b = { code: 'PWM', name: 'Portland', city: 'Portland', region: 'ME', country: 'US', lon: -70.3, lat: 43.6 } as Airport;
    const c = { code: 'XXA', name: 'Portland', city: 'Portland', region: 'OR', country: 'US', lon: -122.5, lat: 45.5 } as Airport;
    const t = placeTree([a, b, c]);
    expect(names(t[0].children)).toEqual(['Maine', 'Oregon']);
    expect(names(findPlace(t, 'state:US-OR')!.children)).toEqual(['PDX', 'XXA']);
    expect(names(findPlace(t, 'state:US-ME')!.children)).toEqual(['PWM']);
  });

  it('gives each country its flag', () => {
    expect(flagOf('US')).toBe('\u{1F1FA}\u{1F1F8}');
    expect(flagOf('ES')).toBe('\u{1F1EA}\u{1F1F8}');
    expect(flagOf('usa')).toBeNull();
  });

  it('is built from the airports this end offers, so no place is empty', () => {
    const noDallas = placeTree(all.filter((a) => !otherEndExcludes('DAL').includes(a.code)));
    expect(findPlace(noDallas, 'city:US-Dallas')).toBeNull();
    // With live schedules on, only the airports the live pull covers: no Spain at all.
    expect(placeTree(searchAirports(true)).map((p) => p.name)).toEqual(['United States']);
  });

  it('finds places by name as you type, countries first, then states, then cities', () => {
    expect(matchPlaces(tree, 'spa').map((p) => p.name)).toEqual(['Spain']);
    // States again (round 226), by name or postal code.
    expect(matchPlaces(tree, 'tex').map((p) => p.key)).toEqual(['state:US-TX']);
    expect(matchPlaces(tree, 'tx').map((p) => p.key)).toEqual(['state:US-TX']);
    expect(matchPlaces(tree, 'dallas').map((p) => p.key)).toEqual(['city:US-Dallas']);
    expect(matchPlaces(tree, 'united').map((p) => p.name)).toEqual(['United Kingdom', 'United States']);
    expect(matchPlaces(tree, 'es').map((p) => p.name)).toEqual(['Spain']);
    expect(matchPlaces(tree, '')).toEqual([]);
  });

  it('says a place by its codes while short, then by count', () => {
    expect(placeCodes(['BCN', 'MAD'])).toBe('BCN, MAD');
    expect(placeCodes(tree[0].airports)).toBe(`${tree[0].airports.length} airports`);
    expect(placeRef(findPlace(tree, 'country:ES')!)).toEqual({ key: 'country:ES', name: 'Spain', airports: ['BCN', 'MAD'] });
  });
});

describe('searching a place', () => {
  const spain = placeRef(findPlace(tree, 'country:ES')!);
  it('sends the place with the request, and no area toggle on that end', () => {
    expect(searchRequest('DAL', 'BCN', '2026-11-18', { BCN: true, DAL: true }, undefined, { destination: spain })).toEqual({
      origin: 'DAL',
      destination: 'BCN',
      date: '2026-11-18',
      originArea: true,
      destinationArea: false,
      destinationGroup: spain,
    });
  });
  it('leaves every airport in the place out of the other end', () => {
    expect(otherEndExcludes('BCN', spain).sort()).toEqual(['BCN', 'MAD']);
    const dallas = placeRef(findPlace(tree, 'city:US-Dallas')!);
    expect(otherEndExcludes('DAL', dallas).sort()).toEqual(['DAL', 'DFW']);
  });
});

describe('preview lines', () => {
  const end = (code: string): PreviewEnd => ({
    code,
    coord: [AIRPORTS[code].lon, AIRPORTS[code].lat],
    city: AIRPORTS[code].city,
  });
  const us = tree[0].airports.map(end);

  it('one line between two airports', () => {
    expect(previewLines([end('DAL')], [end('MAD')]).map((l) => `${l.from.code}-${l.to.code}`)).toEqual(['DAL-MAD']);
  });

  it(`a fan of at most ${PREVIEW_MAX} from across the United States to Madrid, one per city`, () => {
    const lines = previewLines(us, [end('MAD')]);
    expect(lines).toHaveLength(PREVIEW_MAX);
    for (const l of lines) expect(l.to.code).toBe('MAD');
    const cities = lines.map((l) => l.from.city);
    expect(new Set(cities).size).toBe(cities.length);
    // Spread to the edges: the west coast and the east coast both get one.
    expect(lines.some((l) => l.from.coord[0] < -115)).toBe(true);
    expect(lines.some((l) => l.from.coord[0] > -82)).toBe(true);
  });

  it('every airport on the smaller side gets a line, so Spain shows Barcelona too', () => {
    const lines = previewLines(us, [end('MAD'), end('BCN')]);
    expect(new Set(lines.map((l) => l.to.code))).toEqual(new Set(['MAD', 'BCN']));
    const back = previewLines([end('MAD'), end('BCN')], us);
    expect(new Set(back.map((l) => l.from.code))).toEqual(new Set(['MAD', 'BCN']));
  });

  it('rests the globe halfway between the two sides', () => {
    const [lon, lat] = restBetween(tree[0].airports, ['MAD']);
    expect(lon).toBeGreaterThan(-60);
    expect(lon).toBeLessThan(-30);
    expect(lat).toBeGreaterThan(35);
    expect(restBetween(['DAL', 'DFW'], [])[0]).toBeCloseTo((AIRPORTS.DAL.lon + AIRPORTS.DFW.lon) / 2);
  });
});

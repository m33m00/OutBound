/**
 * Pure helpers for the flat country map in the From and To pickers (round 226, John: "could we have a map view
 * as an alternative option to select countries. Like tap to select which countries to search flights from or
 * arrive to"). Country shapes come from the bundled world-atlas 110m countries (Natural Earth, see README);
 * no network.
 */
import { geoContains, geoNaturalEarth1, type GeoProjection } from 'd3-geo';
import type { Feature, Geometry } from 'geojson';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';

/** ISO 3166 numeric (world-atlas ids) to the two-letter codes the airports use. Places with no airports can be left out. */
export const ISO_NUMERIC: Readonly<Record<string, string>> = {
  '840': 'US',
  '124': 'CA',
  '484': 'MX',
  '826': 'GB',
  '724': 'ES',
  '392': 'JP',
  '250': 'FR',
  '276': 'DE',
  '380': 'IT',
  '528': 'NL',
  '372': 'IE',
  '620': 'PT',
  '756': 'CH',
  '040': 'AT',
  '056': 'BE',
  '208': 'DK',
  '752': 'SE',
  '578': 'NO',
  '246': 'FI',
  '352': 'IS',
  '300': 'GR',
  '792': 'TR',
  '784': 'AE',
  '634': 'QA',
  '376': 'IL',
  '356': 'IN',
  '156': 'CN',
  '344': 'HK',
  '158': 'TW',
  '410': 'KR',
  '702': 'SG',
  '764': 'TH',
  '608': 'PH',
  '036': 'AU',
  '554': 'NZ',
  '076': 'BR',
  '032': 'AR',
  '152': 'CL',
  '170': 'CO',
  '604': 'PE',
  '188': 'CR',
  '591': 'PA',
  '214': 'DO',
  '388': 'JM',
  '044': 'BS',
  '630': 'PR',
};

export interface CountryShape {
  /** Two-letter code when we know it, else null (drawn as plain land, never tappable). */
  code: string | null;
  feature: Feature<Geometry>;
}

let shapes: CountryShape[] | null = null;

/** Every country but Antarctica, decoded once. */
export function countryShapes(): CountryShape[] {
  if (shapes) return shapes;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const topo = require('world-atlas/countries-110m.json') as Topology;
  const fc = feature(topo, topo.objects.countries as GeometryCollection) as unknown as {
    features: Feature<Geometry>[];
  };
  shapes = fc.features
    .filter((f) => f.id !== '010')
    .map((f) => ({ code: f.id != null ? (ISO_NUMERIC[String(f.id)] ?? null) : null, feature: f }));
  return shapes;
}

/** The world from the far south of South America to the Arctic: the box the base projection fits. */
const WORLD_BOX = {
  type: 'MultiPoint' as const,
  coordinates: [
    [-180, -56],
    [180, -56],
    [-180, 78],
    [180, 78],
    [0, 78],
    [0, -56],
    [-90, 0],
    [90, 0],
  ],
};

/** A flat Natural Earth map fitted to `width`, with its height. */
export function flatProjection(width: number): { projection: GeoProjection; height: number } {
  const projection = geoNaturalEarth1().fitWidth(width, WORLD_BOX);
  // Natural Earth's y depends on latitude alone: slide the map up so its top edge sits at 0.
  const y0 = projection([0, 78])![1];
  const [tx, ty] = projection.translate();
  projection.translate([tx, ty - y0]);
  return { projection, height: projection([0, -56])![1] };
}

/** How far you're zoomed and moved: a point p on the base map shows at k * p + (x, y). */
export interface MapView {
  k: number;
  x: number;
  y: number;
}

export const MAX_ZOOM = 8;

/**
 * Keeps the map on screen: zoom between `min` and MAX_ZOOM, and no gap past the map's edges once it's bigger
 * than the view (centered while it's smaller).
 */
export function clampView(
  v: MapView,
  view: { width: number; height: number },
  map: { width: number; height: number },
  min = 1,
): MapView {
  const k = Math.min(MAX_ZOOM, Math.max(min, v.k));
  const fit = (pos: number, size: number, viewSize: number) =>
    size * k <= viewSize ? (viewSize - size * k) / 2 : Math.min(0, Math.max(viewSize - size * k, pos));
  return { k, x: fit(v.x, map.width, view.width), y: fit(v.y, map.height, view.height) };
}

/** Zoom by `factor` around the screen point (fx, fy), so what's under your fingers stays there. */
export function zoomAround(v: MapView, factor: number, fx: number, fy: number): MapView {
  const k = v.k * factor;
  return { k, x: fx - (fx - v.x) * factor, y: fy - (fy - v.y) * factor };
}

/** The view that shows `lonLat` in the middle at zoom k. */
export function viewOn(
  projection: GeoProjection,
  lonLat: [number, number],
  k: number,
  view: { width: number; height: number },
): MapView {
  const p = projection(lonLat) ?? [0, 0];
  return { k, x: view.width / 2 - p[0] * k, y: view.height / 2 - p[1] * k };
}

export interface MapDot {
  country: string;
  lon: number;
  lat: number;
}

/**
 * Which country a tap at screen (sx, sy) picks, of the `pickable` ones: the shape under the finger, or else the
 * nearest airport dot within `reach` points (small places such as Singapore have no shape at this scale).
 */
export function countryAt(
  sx: number,
  sy: number,
  v: MapView,
  projection: GeoProjection,
  pickable: ReadonlySet<string>,
  dots: readonly MapDot[],
  reach = 24,
): string | null {
  const lonLat = projection.invert?.([(sx - v.x) / v.k, (sy - v.y) / v.k]);
  if (lonLat) {
    const hit = countryShapes().find((s) => s.code && pickable.has(s.code) && geoContains(s.feature, lonLat));
    if (hit?.code) return hit.code;
  }
  let best: { code: string; d: number } | null = null;
  for (const dot of dots) {
    if (!pickable.has(dot.country)) continue;
    const p = projection([dot.lon, dot.lat]);
    if (!p) continue;
    const d = Math.hypot(p[0] * v.k + v.x - sx, p[1] * v.k + v.y - sy);
    if (d <= reach && (!best || d < best.d)) best = { code: dot.country, d };
  }
  return best?.code ?? null;
}

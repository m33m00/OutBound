/** Round 226 (John): "When I select the United States and Spain. It zooms into the ocean and doesn't show the lines". */
import { AIRPORTS } from '@/engine';
import { searchAirports } from '@/search/airports';

import { cameraForTarget, normalizeInsets, projectionFor } from '../camera';
import { HOME_ZOOM } from '../framing';
import { previewFrame, previewLines } from '../previewLines';
import type { LonLat } from '../types';

const coord = (code: string): LonLat => [AIRPORTS[code].lon, AIRPORTS[code].lat];
const end = (code: string) => ({ code, coord: coord(code), city: AIRPORTS[code].city });

describe('framing a picked place (round 226)', () => {
  // A phone's map area with the search panel over its lower half.
  const vp = { width: 390, height: 760, insets: normalizeInsets({ bottom: 380 }) };
  const us = searchAirports(false).filter((a) => a.country === 'US').map((a) => a.code);
  const spain = ['BCN', 'MAD'];
  const lines = previewLines(us.map(end), spain.map(end)).map((l) => ({ from: l.from.coord, to: l.to.coord }));
  const points = previewFrame([...us, ...spain].map(coord), lines);

  it('includes every airport, every line end and each line’s middle', () => {
    expect(points.length).toBe(us.length + spain.length + lines.length * 3);
  });

  it('shows both countries and the lines in the space above the panel, not a zoomed-in ocean', () => {
    const cam = cameraForTarget({ kind: 'fit', points }, vp, null);
    const zoomedIn = cameraForTarget({ kind: 'center', center: [-50, 40], zoom: HOME_ZOOM }, vp, null);
    expect(cam.radius).toBeLessThan(zoomedIn.radius);
    const proj = projectionFor(cam, vp);
    for (const p of points) {
      const xy = proj([p[0], p[1]]);
      expect(xy).not.toBeNull();
      const [x, y] = xy!;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(vp.width);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(vp.height - vp.insets.bottom);
    }
  });
});

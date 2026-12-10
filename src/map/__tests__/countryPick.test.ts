/** Round 226: the flat country map in the From and To pickers. */
import { clampView, countryAt, countryShapes, flatProjection, MAX_ZOOM, viewOn, zoomAround } from '../countryPick';

describe('country map', () => {
  const { projection, height } = flatProjection(400);
  const map = { width: 400, height };
  const screen = { width: 400, height: 600 };
  const one = { k: 1, x: 0, y: 0 };
  const at = (lonLat: [number, number], v = one) => {
    const p = projection(lonLat)!;
    return [p[0] * v.k + v.x, p[1] * v.k + v.y] as const;
  };

  it('knows the countries the airports are in, and leaves out Antarctica', () => {
    const codes = countryShapes().map((s) => s.code);
    for (const cc of ['US', 'CA', 'MX', 'GB', 'ES', 'JP']) expect(codes).toContain(cc);
    expect(countryShapes().some((s) => s.feature.id === '010')).toBe(false);
  });

  it('fits the world across the width, top edge at 0', () => {
    expect(height).toBeGreaterThan(150);
    expect(height).toBeLessThan(260);
    expect(projection([0, 78])![1]).toBeCloseTo(0, 3);
  });

  it('picks the country under the finger, only if it can be picked', () => {
    const can = new Set(['US', 'ES']);
    expect(countryAt(...at([-98, 39]), one, projection, can, [])).toBe('US');
    expect(countryAt(...at([-3.7, 40.4]), one, projection, can, [])).toBe('ES');
    // France has no airports here: nothing.
    expect(countryAt(...at([2.3, 46.8]), one, projection, can, [])).toBeNull();
  });

  it('falls back to the nearest airport dot for places too small to have a shape', () => {
    const dots = [{ country: 'SG', lon: 103.99, lat: 1.36 }];
    const [x, y] = at([103.99, 1.36]);
    expect(countryAt(x + 5, y, one, projection, new Set(['SG']), dots)).toBe('SG');
    expect(countryAt(x + 60, y, one, projection, new Set(['SG']), dots)).toBeNull();
  });

  it('still finds the country once zoomed and moved', () => {
    const v = viewOn(projection, [-3.7, 40.4], 4, screen);
    expect(countryAt(200, 300, v, projection, new Set(['ES']), [])).toBe('ES');
  });

  it('keeps the map on screen and zoom in range', () => {
    expect(clampView({ k: 100, x: 0, y: 0 }, screen, map).k).toBe(MAX_ZOOM);
    expect(clampView({ k: 0.2, x: 0, y: 0 }, screen, map).k).toBe(1);
    // Smaller than the screen: centered.
    expect(clampView({ k: 1, x: 50, y: 50 }, screen, map)).toEqual({ k: 1, x: 0, y: (600 - height) / 2 });
    // Bigger: no gap past an edge.
    const big = clampView({ k: 5, x: 100, y: -5000 }, screen, map);
    expect(big.x).toBe(0);
    expect(big.y).toBe(600 - height * 5);
  });

  it('zooms around the fingers', () => {
    const z = zoomAround({ k: 1, x: 0, y: 0 }, 2, 100, 100);
    expect(z).toEqual({ k: 2, x: -100, y: -100 });
  });
});

/**
 * A flat world map for the From and To pickers (round 226, John: "could we have a map view as an alternative
 * option to select countries. Like tap to select which countries to search flights from or arrive to").
 *
 * Countries you can fly from or to are a light boarding-blue wash (blue is for what you can tap), with a dot at
 * each airport; everything else is plain gray land. The picked country is solid blue. Drag to move, pinch to zoom,
 * tap a country to pick it, double tap to zoom in. It opens zoomed in a little, over the Atlantic, so the Americas
 * and Europe both show. No motion, so nothing changes with Reduce Motion.
 */
import { Canvas, Circle, Group, Path, Skia, type SkPath } from '@shopify/react-native-skia';
import { geoPath } from 'd3-geo';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type AccessibilityActionEvent, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';

import { useColors, useColorSchemeName } from '@/theme';

import {
  clampView,
  countryAt,
  countryShapes,
  flatProjection,
  viewOn,
  zoomAround,
  type MapDot,
  type MapView,
} from './countryPick';

export interface CountryPickerMapProps {
  /** Countries you can pick, by two-letter code, with a spoken name each, in list order. */
  countries: readonly { code: string; name: string }[];
  /** Airports to dot, each with its country. */
  dots: readonly MapDot[];
  /** The country shown picked (solid blue). */
  picked: string | null;
  onTap: (code: string) => void;
}

/** Where the map rests when it opens: over the Atlantic, so the US and Europe both show. */
const START: [number, number] = [-40, 32];
const START_ZOOM = 2;
const TAP_SLOP = 10;

export function CountryPickerMap({ countries, dots, picked, onTap }: CountryPickerMapProps) {
  const c = useColors();
  const scheme = useColorSchemeName();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0 && (width !== size?.width || height !== size?.height)) setSize({ width, height });
  };

  const base = useMemo(() => (size ? flatProjection(size.width) : null), [size]);
  const mapBox = useMemo(() => (size && base ? { width: size.width, height: base.height } : null), [size, base]);
  // The whole world fits the width at k = 1. Start zoomed in toward filling the height, but no more than 2x, so
  // the US west coast and Europe both still show.
  const fill = size && base ? Math.min(START_ZOOM, Math.max(1, size.height / base.height)) : 1;
  const [view, setView] = useState<MapView | null>(null);
  useEffect(() => {
    if (size && base && mapBox) setView(clampView(viewOn(base.projection, START, fill, size), size, mapBox));
  }, [size, base, mapBox, fill]);

  const pickable = useMemo(() => new Set(countries.map((x) => x.code)), [countries]);

  // Every country's outline as one Skia path, on the base map; zoom and pan only move the group.
  const paths = useMemo(() => {
    if (!base) return [];
    const draw = geoPath(base.projection).digits(1);
    return countryShapes().flatMap((s) => {
      const d = draw(s.feature);
      const path: SkPath | null = d ? Skia.Path.MakeFromSVGString(d) : null;
      return path ? [{ code: s.code, path }] : [];
    });
  }, [base]);
  const points = useMemo(
    () =>
      base
        ? dots.flatMap((d) => {
            const p = base.projection([d.lon, d.lat]);
            return p && pickable.has(d.country) ? [{ ...d, x: p[0], y: p[1] }] : [];
          })
        : [],
    [base, dots, pickable],
  );

  const viewRef = useRef(view);
  viewRef.current = view;
  const start = useRef<MapView | null>(null);
  const pinchFrom = useRef<MapView | null>(null);
  const tapRef = useRef<(x: number, y: number) => void>(() => {});
  tapRef.current = (x, y) => {
    if (!view || !base) return;
    const code = countryAt(x, y, view, base.projection, pickable, dots);
    if (code) onTap(code);
  };

  const gesture = useMemo(() => {
    const keep = (v: MapView) => (size && mapBox ? clampView(v, size, mapBox) : v);
    const pan = Gesture.Pan()
      .runOnJS(true)
      .minDistance(TAP_SLOP)
      .onStart(() => {
        start.current = viewRef.current;
      })
      .onUpdate((e) => {
        const s = start.current;
        if (s) setView(keep({ k: s.k, x: s.x + e.translationX, y: s.y + e.translationY }));
      })
      .onFinalize(() => {
        start.current = null;
      });
    const pinch = Gesture.Pinch()
      .runOnJS(true)
      .onStart(() => {
        pinchFrom.current = viewRef.current;
      })
      .onUpdate((e) => {
        const s = pinchFrom.current;
        if (s) setView(keep(zoomAround(s, e.scale, e.focalX, e.focalY)));
      })
      .onFinalize(() => {
        pinchFrom.current = null;
      });
    const tap = Gesture.Tap()
      .runOnJS(true)
      .maxDistance(TAP_SLOP)
      .onEnd((e, success) => {
        if (success) tapRef.current(e.x, e.y);
      });
    // Double tap zooms in on the spot, like Maps.
    const zoomIn = Gesture.Tap()
      .runOnJS(true)
      .numberOfTaps(2)
      .maxDistance(TAP_SLOP)
      .onEnd((e, success) => {
        const v = viewRef.current;
        if (success && v) setView(keep(zoomAround(v, 2, e.x, e.y)));
      });
    return Gesture.Race(Gesture.Simultaneous(pan, pinch), Gesture.Exclusive(zoomIn, tap));
  }, [size, mapBox]);

  // VoiceOver: swipe up or down to step through the countries you can pick; each step picks it.
  const onA11y = (e: AccessibilityActionEvent) => {
    if (!countries.length) return;
    const i = countries.findIndex((x) => x.code === picked);
    const step = e.nativeEvent.actionName === 'increment' ? 1 : e.nativeEvent.actionName === 'decrement' ? -1 : 0;
    if (step) onTap(countries[(i + step + countries.length) % countries.length].code);
  };
  const pickedName = countries.find((x) => x.code === picked)?.name;

  const k = view?.k ?? 1;
  return (
    <GestureHandlerRootView style={styles.fill}>
      <GestureDetector gesture={gesture}>
        <View
          style={styles.fill}
          onLayout={onLayout}
          testID="country-map"
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={`World map, ${countries.length} countries to pick`}
          accessibilityValue={pickedName ? { text: pickedName } : undefined}
          accessibilityActions={[
            { name: 'increment', label: 'Next country' },
            { name: 'decrement', label: 'Previous country' },
          ]}
          onAccessibilityAction={onA11y}>
          {view ? (
            // Keyed on the scheme so a Skia canvas never keeps the first scheme's colors (round 213).
            <Canvas key={scheme} style={styles.fill}>
              <Group transform={[{ translateX: view.x }, { translateY: view.y }, { scale: k }]}>
                {paths.map(({ code, path }, i) => {
                  const on = code != null && code === picked;
                  const can = code != null && pickable.has(code);
                  return (
                    <Group key={`${code ?? 'x'}-${i}`}>
                      <Path path={path} color={can ? c.accent : c.line} opacity={on ? 1 : can ? 0.22 : 1} />
                      <Path
                        path={path}
                        style="stroke"
                        strokeWidth={(can ? 1 : 0.6) / k}
                        color={can ? c.accent : c.bg}
                        opacity={can ? 0.6 : 1}
                      />
                    </Group>
                  );
                })}
                {points.map((p) => (
                  <Circle
                    key={`${p.country}-${p.lon}-${p.lat}`}
                    cx={p.x}
                    cy={p.y}
                    r={2.6 / k}
                    color={p.country === picked ? c.onAccent : c.accent}
                  />
                ))}
              </Group>
            </Canvas>
          ) : null}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});

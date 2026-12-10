import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { placeLabel, type Airport, type PlaceRef } from '@/engine';
import { matchAirports, pickerSections, SEARCH_AIRPORTS } from '@/search/airports';
import { findPlace, flagOf, matchPlaces, placeCodes, placeRef, placeTree, type PlaceNode } from '@/search/places';
import { fonts, minTapTarget, radius, spacing, textStyles, useColors } from '@/theme';

import { AirportSummarySheet } from './AirportSummary';
import { Button, PillButton } from './Buttons';
import { useCardSurface } from './cardSurface';
import { selectionTick } from './haptics';
import { Icon } from './Icon';
import { SheetHeader } from './SheetHeader';

export interface AirportPickerProps {
  visible: boolean;
  title: string;
  onPick: (code: string) => void;
  onClose: () => void;
  /** Airport shown with a check (the one being changed). */
  current?: string | null;
  /** Quick picks above the full list (design round 3). */
  nearest?: string | null;
  homes?: readonly { code: string; main: boolean }[];
  /** Airports not offered at all: the other end's area (round 138, John). */
  exclude?: readonly string[];
  /**
   * A whole country, US state or city picked (round 224; states for the US only since round 226). Without it the
   * picker offers airports only, and no map.
   */
  onPickGroup?: (group: PlaceRef) => void;
  /** The place picked now, checked on its "All of" row. */
  currentGroup?: string | null;
}

/**
 * One row of the list: an airport, a country or US state to open, a whole place to pick ("Anywhere in Spain",
 * "Anywhere in Texas", "All Dallas airports"), or the way back up.
 */
type Row =
  | { kind: 'airport'; airport: Airport; tag?: string }
  | { kind: 'country'; place: PlaceNode }
  | { kind: 'state'; place: PlaceNode }
  | { kind: 'group'; place: PlaceNode }
  | { kind: 'back'; to: string | null; label: string };

interface Section {
  title: string | null;
  data: Row[];
}

const airportCount = (n: number) => `${n} airport${n === 1 ? '' : 's'}`;

/**
 * What a whole-place row says: the country or state's own name ("United States" with its flag, "Texas"), or "All
 * Dallas airports" for a city. Round 226, John: "Don't put "Anywhere in 'Country'" it should be "Country Name" and
 * the flag symbol".
 */
const groupTitle = (p: PlaceNode) => (p.kind === 'city' ? `All ${p.name} airports` : p.name);

/** Whether a place opens onto states (the US, round 226) or cities. */
const hasStates = (p: PlaceNode) => p.children.some((ch) => 'place' in ch && ch.place.kind === 'state');

/** List or map (round 226): the map picks a whole country with a tap. */
type PickerMode = 'list' | 'map';

type MapModule = typeof import('@/map');
let mapModule: MapModule | null | undefined;
/** The map loads Skia only when it's first shown, so the list never waits on it; null where it can't load. */
function loadMap(): MapModule | null {
  if (mapModule === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      mapModule = require('@/map') as MapModule;
    } catch {
      mapModule = null;
    }
  }
  return mapModule;
}

export function AirportPicker({
  visible,
  title,
  onPick,
  onClose,
  current,
  nearest,
  homes,
  exclude,
  onPickGroup,
  currentGroup,
}: AirportPickerProps) {
  const c = useColors();
  const searchCard = useCardSurface({ lift: false });
  const [query, setQuery] = useState('');
  // Hold a row for its airport summary (round 174); the sheet lives inside this modal so it can open over it.
  const [info, setInfo] = useState<string | null>(null);
  const [mode, setMode] = useState<PickerMode>('list');
  // The country tapped on the map, waiting for Choose or See.
  const [tapped, setTapped] = useState<string | null>(null);
  // Countries, US states and cities (round 224; states for the US only since 226), from the airports this end can use.
  const offered = useMemo(
    () => (exclude?.length ? SEARCH_AIRPORTS.filter((a) => !exclude.includes(a.code)) : SEARCH_AIRPORTS),
    [exclude],
  );
  const tree = useMemo(() => (onPickGroup ? placeTree(offered) : []), [onPickGroup, offered]);
  // Which country or state is open; null is the top. Opens on the picked place's own page (a country or state)
  // or the page it sits on (a city), so its check shows.
  const [at, setAt] = useState<string | null>(null);
  useEffect(() => {
    const picked = findPlace(tree, currentGroup);
    if (visible) {
      setTapped(null);
      setAt(picked ? (picked.kind !== 'city' && picked.airports.length > 1 ? picked.key : picked.parent) : null);
    }
    // Only when the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  const open = findPlace(tree, at);

  const sections = useMemo<Section[]>(() => {
    const airportRows = (items: { airport: Airport; tag?: string }[]): Row[] =>
      items.map((i) => ({ kind: 'airport', airport: i.airport, ...(i.tag ? { tag: i.tag } : {}) }));
    const typed = query.trim();
    if (typed) {
      // Places first ("Spain", "Dallas"), then the airports, those in a matching place included.
      const places = matchPlaces(tree, typed);
      const inPlaces = new Set(places.flatMap((p) => p.airports));
      const matched = matchAirports(typed, offered);
      const more = offered.filter((a) => inPlaces.has(a.code) && !matched.includes(a));
      return [
        {
          title: null,
          data: [
            ...places.map((place): Row => (place.kind === 'city' ? { kind: 'group', place } : { kind: place.kind, place })),
            ...airportRows([...matched, ...more].map((airport) => ({ airport }))),
          ],
        },
      ];
    }
    if (open) {
      // One country or US state: "Anywhere in Spain", then what's in it A to Z. The United States lists its states
      // (round 226), each opening the same way. A city with more than one airport gets an "All Dallas airports" row
      // with its airports right under it, so a city never needs a page of its own (round 225).
      const rows: Row[] = [{ kind: 'group', place: open }];
      for (const ch of open.children) {
        if ('airport' in ch) rows.push({ kind: 'airport', airport: ch.airport });
        else if (ch.place.kind === 'state') rows.push({ kind: 'state', place: ch.place });
        else {
          rows.push({ kind: 'group', place: ch.place });
          for (const k of ch.place.children) if ('airport' in k) rows.push({ kind: 'airport', airport: k.airport });
        }
      }
      const up = findPlace(tree, open.parent);
      return [
        { title: null, data: [{ kind: 'back', to: up?.key ?? null, label: up?.name ?? 'All airports' }] },
        { title: open.name, data: rows },
      ];
    }
    // No Recent section any more (round 226, John: "can you remove the Recent options").
    const plain = pickerSections('', { nearest, homes, exclude });
    // With places on, "All airports" lists countries to open (round 224).
    return plain.map((sec) =>
      sec.title === 'All airports' && tree.length
        ? { title: sec.title, data: tree.map((place): Row => ({ kind: 'country', place })) }
        : { title: sec.title, data: airportRows(sec.data) },
    );
  }, [query, tree, offered, open, nearest, homes, exclude]);
  const empty = sections.every((s) => s.data.length === 0);
  // Same tick as every other pick (design round 10).
  const pick = (code: string) => {
    selectionTick();
    setQuery('');
    setAt(null);
    setTapped(null);
    onPick(code);
  };
  const pickGroup = (place: PlaceNode) => {
    selectionTick();
    setQuery('');
    setAt(null);
    setTapped(null);
    onPickGroup?.(placeRef(place));
  };
  const go = (key: string | null) => {
    selectionTick();
    setQuery('');
    setAt(key);
  };
  // Return picks the top airport match once something is typed (design round 29).
  const topMatch = query.trim()
    ? sections.flatMap((s) => s.data).find((r): r is Extract<Row, { kind: 'airport' }> => r.kind === 'airport')?.airport.code
    : undefined;

  const close = () => {
    setQuery('');
    setAt(null);
    setTapped(null);
    onClose();
  };

  // The map (round 226): the countries you can pick, and a dot for each of their airports.
  const mapCountries = useMemo(() => tree.map((p) => ({ code: p.country, name: p.name })), [tree]);
  const mapDots = useMemo(() => offered.map((a) => ({ country: a.country ?? 'US', lon: a.lon, lat: a.lat })), [offered]);
  const tappedPlace = tapped ? findPlace(tree, `country:${tapped}`) : null;
  const pickedPlace = findPlace(tree, currentGroup);
  const mapPicked = tapped ?? (pickedPlace?.kind === 'country' ? pickedPlace.country : null);
  const CountryPickerMap = mode === 'map' && onPickGroup ? loadMap()?.CountryPickerMap : undefined;
  const showMap = !!CountryPickerMap;
  const switchMode = (next: PickerMode) => {
    selectionTick();
    setQuery('');
    setTapped(null);
    setAt(null);
    setMode(next);
  };
  // "See states" or "See cities": the list, opened on that country.
  const seeInside = (place: PlaceNode) => {
    selectionTick();
    setTapped(null);
    setMode('list');
    setAt(place.key);
  };

  // "‹ United States": the way back up a level, in blue like every other thing you press.
  const renderBack = (item: Extract<Row, { kind: 'back' }>) => (
    <Pressable
      onPress={() => go(item.to)}
      accessibilityRole="button"
      accessibilityLabel={`Back to ${item.label}`}
      testID="place-back"
      hitSlop={4}
      style={({ pressed }) => [styles.back, pressed && { opacity: 0.6 }]}>
      <Icon
        name="chevron.left"
        size={15}
        weight="semibold"
        tintColor={c.accent}
        fallback={<Text style={[textStyles.bodyStrong, { color: c.accent }]}>‹</Text>}
      />
      <Text style={[textStyles.bodyStrong, { color: c.accent }]} numberOfLines={1}>
        {item.label}
      </Text>
    </Pressable>
  );

  const check = (
    <Icon
      name="checkmark"
      size={16}
      weight="semibold"
      tintColor={c.accent}
      fallback={<Text style={[textStyles.bodyStrong, { color: c.accent }]}>✓</Text>}
    />
  );

  // A country (round 225) or US state (round 226): the country's flag, its name on one line, and how many
  // airports, then a chevron to open it. A place with one airport is that airport, so its row picks it.
  const renderCountry = (place: PlaceNode, index: number) => {
    const lone = place.airports.length === 1 ? offered.find((a) => a.code === place.airports[0]) : undefined;
    const flag = place.kind === 'country' ? flagOf(place.country) : null;
    return (
      <Pressable
        onPress={lone ? () => pick(lone.code) : () => go(place.key)}
        accessibilityRole="button"
        accessibilityLabel={`${place.name}, ${lone ? lone.code : airportCount(place.airports.length)}`}
        accessibilityHint={lone ? undefined : hasStates(place) ? 'Shows its states' : 'Shows its cities and airports'}
        testID="place-row"
        style={({ pressed }) => [styles.item, pressed && { backgroundColor: c.surface2 }]}>
        {index === 0 ? null : <View style={[styles.sep, { backgroundColor: c.line }]} />}
        <View style={styles.codeSlot}>
          {flag ? (
            <Text style={styles.flag} maxFontSizeMultiplier={1.4} testID="place-flag">
              {flag}
            </Text>
          ) : place.kind === 'country' ? (
            <Icon name="globe" size={18} tintColor={c.accent} fallback={null} />
          ) : null}
        </View>
        <Text style={[textStyles.bodyStrong, styles.name, { color: c.text }]} numberOfLines={1}>
          {place.name}
        </Text>
        {lone ? (
          <Text style={[styles.code, styles.trail, { color: c.accent }]} maxFontSizeMultiplier={1.4} testID="airport-code">
            {lone.code}
          </Text>
        ) : (
          <>
            <Text style={[textStyles.small, { color: c.muted }]} numberOfLines={1} testID="place-codes">
              {airportCount(place.airports.length)}
            </Text>
            <Icon name="chevron.right" size={14} tintColor={c.faint} fallback={null} />
          </>
        )}
      </Pressable>
    );
  };

  // A whole place to pick: the country with its flag ("🇪🇸 Spain"), a state with a pin ("Texas"), or "All Dallas
  // airports" (rounds 225 and 226), the codes under it, checked when it's the pick.
  const renderGroup = (place: PlaceNode, index: number) => {
    const on = place.key === currentGroup;
    const titleText = groupTitle(place);
    const sub = placeCodes(place.airports, 6);
    return (
      <Pressable
        onPress={() => pickGroup(place)}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${titleText}, ${sub}`}
        accessibilityHint={place.kind === 'city' ? undefined : 'Picks every airport in it'}
        testID="place-all"
        style={({ pressed }) => [styles.item, pressed && { backgroundColor: c.surface2 }]}>
        {index === 0 ? null : <View style={[styles.sep, { backgroundColor: c.line }]} />}
        <View style={styles.codeSlot}>
          {place.kind === 'country' && flagOf(place.country) ? (
            <Text style={styles.flag} maxFontSizeMultiplier={1.4} testID="place-all-flag">
              {flagOf(place.country)}
            </Text>
          ) : (
            <Icon name="mappin.and.ellipse" size={18} tintColor={c.accent} fallback={null} />
          )}
        </View>
        <View style={styles.name}>
          <Text style={[textStyles.bodyStrong, { color: c.text }]} numberOfLines={1}>
            {titleText}
          </Text>
          <Text style={[textStyles.small, { color: c.muted }]} numberOfLines={1} testID="place-codes">
            {sub}
          </Text>
        </View>
        {on ? check : null}
      </Pressable>
    );
  };

  // Plain rows on the sheet, no card or outline around them (round 214, John: "Fix all of them"), with
  // hairlines between that start at the airport's name.
  const renderItem = ({ item, index }: { item: Row; index: number }) => {
    if (item.kind === 'back') return renderBack(item);
    if (item.kind === 'country' || item.kind === 'state') return renderCountry(item.place, index);
    if (item.kind === 'group') return renderGroup(item.place, index);
    const { airport, tag } = item;
    const on = airport.code === current;
    const first = index === 0;
    const place = placeLabel(airport.code);
    // The airport's own name on top and the city under it, so "Atlanta" isn't said twice (round 214).
    const name = airport.airportName ?? airport.name;
    return (
      <Pressable
        onPress={() => pick(airport.code)}
        onLongPress={() => {
          selectionTick();
          setInfo(airport.code);
        }}
        delayLongPress={350}
        accessibilityActions={[{ name: 'airportInfo', label: 'Airport info' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'airportInfo') setInfo(airport.code);
        }}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={[airport.code, name, place !== airport.code ? place : null, tag].filter(Boolean).join(', ')}
        testID="airport-row"
        style={({ pressed }) => [styles.item, pressed && { backgroundColor: c.surface2 }]}>
        {first ? null : <View style={[styles.sep, { backgroundColor: c.line }]} />}
        {/* The code on its own in boarding blue, no bubble (round 214). */}
        <Text style={[styles.code, { color: c.accent }]} maxFontSizeMultiplier={1.4} testID="airport-code">
          {airport.code}
        </Text>
        <View style={styles.name}>
          <Text lineBreakStrategyIOS="push-out" style={[textStyles.bodyStrong, { color: c.text }]} numberOfLines={2}>
            {name}
          </Text>
          {place !== airport.code ? (
            <Text
              lineBreakStrategyIOS="push-out"
              style={[textStyles.small, { color: c.muted }]}
              numberOfLines={1}
              testID="airport-place">
              {place}
            </Text>
          ) : null}
        </View>
        {tag ? (
          // Amber = "you" (DECISIONS.md): your homes and where you are.
          <View style={[styles.tag, { backgroundColor: c.youBg }]}>
            <Text lineBreakStrategyIOS="push-out" style={[textStyles.small, styles.tagText, { color: c.youText }]}>
              {tag}
            </Text>
          </View>
        ) : null}
        {on ? (
          <Icon
            name="checkmark"
            size={16}
            weight="semibold"
            tintColor={c.accent}
            fallback={<Text style={[textStyles.bodyStrong, { color: c.accent }]}>✓</Text>}
          />
        ) : null}
      </Pressable>
    );
  };

  // The country tapped on the map (round 226): its flag and name, its airports, and two buttons: Choose picks the
  // whole country (or its one airport), See states or See cities opens it in the list.
  const renderTapped = (place: PlaceNode) => {
    const lone = place.airports.length === 1 ? place.airports[0] : null;
    const flag = flagOf(place.country);
    const on = lone ? lone === current : place.key === currentGroup;
    return (
      <View style={styles.tapped} testID="map-picked">
        <View style={styles.tappedTitle}>
          {flag ? (
            <Text style={styles.flag} maxFontSizeMultiplier={1.4}>
              {flag}
            </Text>
          ) : null}
          <View style={styles.name}>
            <Text
              style={[textStyles.title, { color: c.text }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              accessibilityRole="header">
              {place.name}
            </Text>
            <Text style={[styles.code, styles.trail, { color: c.muted }]} numberOfLines={1}>
              {placeCodes(place.airports, 6)}
            </Text>
          </View>
          {on ? check : null}
        </View>
        <View style={styles.tappedButtons}>
          {lone ? null : (
            <Button
              kind="secondary"
              label={hasStates(place) ? 'See States' : 'See Cities'}
              onPress={() => seeInside(place)}
              style={styles.tappedButton}
            />
          )}
          <Button
            label={lone ? `Choose ${lone}` : `Choose ${place.name}`}
            accessibilityLabel={lone ? `Choose ${lone}, ${place.name}` : `Choose ${place.name}`}
            onPress={() => {
              if (lone) pick(lone);
              else pickGroup(place);
            }}
            style={styles.tappedButton}
          />
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
        <SheetHeader title={title} action="Cancel" onAction={close} centered />
        <View style={styles.searchRow}>
          <View style={[searchCard, styles.input]}>
            <Icon name="magnifyingglass" size={16} tintColor={c.faint} fallback={null} />
            <TextInput
              value={query}
              onChangeText={(t) => {
                setQuery(t);
                // Typing always answers in the list.
                if (t.trim() && mode === 'map') {
                  setTapped(null);
                  setMode('list');
                }
              }}
              placeholder={onPickGroup ? 'Airport, city or country' : 'Airport code or city'}
              placeholderTextColor={c.faint}
              autoFocus={!showMap}
              autoCapitalize="characters"
              autoCorrect={false}
              clearButtonMode="while-editing"
              returnKeyType={topMatch ? 'go' : 'done'}
              onSubmitEditing={() => topMatch && pick(topMatch)}
              accessibilityLabel="Search airports"
              style={[textStyles.body, styles.field, { color: c.text }]}
            />
          </View>
          {onPickGroup ? (
            // List or map (round 226): one soft pill beside the search, saying where it takes you.
            <PillButton
              label={showMap ? 'List' : 'Map'}
              leading={showMap ? 'list.bullet' : 'map'}
              onPress={() => switchMode(showMap ? 'list' : 'map')}
              accessibilityLabel={showMap ? 'Show the list' : 'Show the map'}
              testID="picker-mode"
              style={styles.modePill}
            />
          ) : null}
        </View>
        {CountryPickerMap ? (
          <View style={styles.mapArea}>
            <View style={[styles.map, { backgroundColor: c.bg }]}>
              <CountryPickerMap
                countries={mapCountries}
                dots={mapDots}
                picked={mapPicked}
                onTap={(code) => {
                  selectionTick();
                  setTapped(code);
                }}
              />
            </View>
            {tappedPlace ? renderTapped(tappedPlace) : null}
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item, i) =>
              item.kind === 'airport'
                ? `${item.tag ? 'quick' : 'all'}-${item.airport.code}-${i}`
                : item.kind === 'back'
                  ? `back-${item.to}`
                  : `${item.kind}-${item.place.key}`
            }
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            stickySectionHeadersEnabled={false}
            // A country's page is short; draw it all at once so a city far down is there to tap.
            initialNumToRender={32}
            renderItem={renderItem}
            renderSectionHeader={({ section }) =>
              section.title ? (
                <Text style={[textStyles.small, styles.sectionTitle, { color: c.muted }]} accessibilityRole="header">
                  {section.title.toUpperCase()}
                </Text>
              ) : null
            }
            // A typed query with no match still has one (empty) section, so this is a footer.
            ListFooterComponent={
              empty ? (
                <Text lineBreakStrategyIOS="push-out" style={[textStyles.body, styles.empty, { color: c.muted }]}>
                  No {onPickGroup ? 'airports or places' : 'airports'} match “{query.trim()}”.
                </Text>
              ) : undefined
            }
          />
        )}
        <AirportSummarySheet code={info} onClose={() => setInfo(null)} />
      </SafeAreaView>
    </Modal>
  );
}

/** Room for a three-letter code in the mono face. */
const CODE_WIDTH = 44;

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.page },
  searchRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.group },
  modePill: { marginTop: (minTapTarget - 36) / 2 },
  mapArea: { flex: 1, gap: spacing.section, paddingBottom: spacing.group },
  map: { flex: 1, borderRadius: radius.all, overflow: 'hidden' },
  tapped: { gap: spacing.section },
  tappedTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.section, paddingHorizontal: spacing.rowX },
  tappedButtons: { flexDirection: 'row', gap: spacing.group },
  tappedButton: { flex: 1 },
  input: {
    flex: 1,
    minHeight: minTapTarget,
    borderRadius: radius.all,
    paddingHorizontal: spacing.rowX,
    marginBottom: spacing.group,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.group,
  },
  field: { flex: 1, minHeight: minTapTarget },
  sectionTitle: { letterSpacing: 0.6, paddingTop: spacing.page, paddingBottom: spacing.group, paddingHorizontal: spacing.rowX },
  item: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.section,
    paddingVertical: spacing.rowY,
    paddingHorizontal: spacing.rowX,
    borderRadius: radius.all,
  },
  // Starts at the airport's name, past the code.
  sep: {
    position: 'absolute',
    top: 0,
    left: spacing.rowX + CODE_WIDTH + spacing.section,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  codeSlot: { width: CODE_WIDTH, alignItems: 'flex-start', justifyContent: 'center' },
  back: {
    minHeight: minTapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.rowX - 4,
    alignSelf: 'flex-start',
  },
  code: { width: CODE_WIDTH, fontFamily: fonts.mono, fontSize: 15, lineHeight: 20, letterSpacing: 0.4 },
  trail: { width: undefined },
  flag: { fontSize: 22, lineHeight: 26 },
  name: { flex: 1, gap: 1 },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  tagText: { fontFamily: fonts.bodySemiBold },
  empty: { paddingVertical: spacing.page, textAlign: 'center' },
});

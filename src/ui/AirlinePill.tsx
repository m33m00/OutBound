import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fonts, radius, textStyles, useColors } from '@/theme';

import { Icon } from './Icon';

/**
 * Each airline's mark (round 132, John: "can we not use airline logos? Instead of WN, UA, DL, AA"): a
 * small tail in the airline's own colors with a plane on it, so you know the airline at a glance
 * without reading a code. These are our own simple marks in each airline's colors, not their logos,
 * which are trademarks. The name is still spoken. An airline we don't know shows its code as before.
 */
export interface AirlineMarkStyle {
  name: string;
  /** The tail's color, the stripe across its corner, and the plane's color. */
  tail: string;
  stripe: string;
  glyph: string;
  /** The airline's web domain, which is how the logo service finds its logo. */
  domain: string;
}

export const AIRLINE_MARKS: Record<string, AirlineMarkStyle> = {
  AA: { name: 'American', tail: '#0078D2', stripe: '#C30019', glyph: '#FFFFFF', domain: 'aa.com' },
  AC: { name: 'Air Canada', tail: '#1A1A1A', stripe: '#F01428', glyph: '#FFFFFF', domain: 'aircanada.com' },
  AS: { name: 'Alaska', tail: '#01426A', stripe: '#48A9C5', glyph: '#FFFFFF', domain: 'alaskaair.com' },
  B6: { name: 'JetBlue', tail: '#003876', stripe: '#1E90FF', glyph: '#FFFFFF', domain: 'jetblue.com' },
  DL: { name: 'Delta', tail: '#003366', stripe: '#C8102E', glyph: '#FFFFFF', domain: 'delta.com' },
  F9: { name: 'Frontier', tail: '#248168', stripe: '#9BD3AE', glyph: '#FFFFFF', domain: 'flyfrontier.com' },
  NK: { name: 'Spirit', tail: '#FFE500', stripe: '#1A1A1A', glyph: '#1A1A1A', domain: 'spirit.com' },
  UA: { name: 'United', tail: '#0033A0', stripe: '#6CACE4', glyph: '#FFFFFF', domain: 'united.com' },
  WN: { name: 'Southwest', tail: '#304CB2', stripe: '#FFBF27', glyph: '#FFFFFF', domain: 'southwest.com' },
};

/**
 * The flight network's other big airlines (2026-12-18), so their tickets show a real logo (Logo.dev, by the
 * airline's web domain, like the ones above) and their name instead of a code. Simple tail marks in their colors
 * show when logos are off. They aren't Filters choices; that list stays the airlines above. An airline in
 * neither table still shows its code.
 */
export const NETWORK_AIRLINE_MARKS: Record<string, AirlineMarkStyle> = {
  '3U': { name: 'Sichuan Airlines', tail: '#CC0000', stripe: '#FFCC00', glyph: '#FFFFFF', domain: 'sichuanair.com' },
  '5J': { name: 'Cebu Pacific', tail: '#FFD400', stripe: '#00A3E0', glyph: '#1A1A1A', domain: 'cebupacificair.com' },
  '6E': { name: 'IndiGo', tail: '#001B94', stripe: '#5C7CFA', glyph: '#FFFFFF', domain: 'goindigo.in' },
  A3: { name: 'Aegean', tail: '#0E2A55', stripe: '#4A90E2', glyph: '#FFFFFF', domain: 'aegeanair.com' },
  AD: { name: 'Azul', tail: '#003B71', stripe: '#1E90FF', glyph: '#FFFFFF', domain: 'voeazul.com.br' },
  AF: { name: 'Air France', tail: '#002157', stripe: '#ED1C24', glyph: '#FFFFFF', domain: 'airfrance.com' },
  AH: { name: 'Air Algérie', tail: '#D2232A', stripe: '#00843D', glyph: '#FFFFFF', domain: 'airalgerie.dz' },
  AI: { name: 'Air India', tail: '#DA0E29', stripe: '#F7A600', glyph: '#FFFFFF', domain: 'airindia.com' },
  AK: { name: 'AirAsia', tail: '#FF0000', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'airasia.com' },
  AM: { name: 'Aeroméxico', tail: '#0B2343', stripe: '#C8102E', glyph: '#FFFFFF', domain: 'aeromexico.com' },
  AR: { name: 'Aerolíneas Argentinas', tail: '#00A0DC', stripe: '#002B5C', glyph: '#FFFFFF', domain: 'aerolineas.com.ar' },
  AT: { name: 'Royal Air Maroc', tail: '#C8102E', stripe: '#00703C', glyph: '#FFFFFF', domain: 'royalairmaroc.com' },
  AV: { name: 'Avianca', tail: '#E4002B', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'avianca.com' },
  AY: { name: 'Finnair', tail: '#0B1560', stripe: '#7EB3E3', glyph: '#FFFFFF', domain: 'finnair.com' },
  AZ: { name: 'ITA Airways', tail: '#1B3B6F', stripe: '#4AA8E0', glyph: '#FFFFFF', domain: 'ita-airways.com' },
  BA: { name: 'British Airways', tail: '#075AAA', stripe: '#EB2226', glyph: '#FFFFFF', domain: 'britishairways.com' },
  BR: { name: 'EVA Air', tail: '#00703C', stripe: '#F7931E', glyph: '#FFFFFF', domain: 'evaair.com' },
  CA: { name: 'Air China', tail: '#C8102E', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'airchina.com.cn' },
  CI: { name: 'China Airlines', tail: '#1D3E7A', stripe: '#E8A0B4', glyph: '#FFFFFF', domain: 'china-airlines.com' },
  CM: { name: 'Copa', tail: '#0032A0', stripe: '#9EA2A2', glyph: '#FFFFFF', domain: 'copaair.com' },
  CX: { name: 'Cathay Pacific', tail: '#006564', stripe: '#B9B9B9', glyph: '#FFFFFF', domain: 'cathaypacific.com' },
  CZ: { name: 'China Southern', tail: '#0A4DA2', stripe: '#E60012', glyph: '#FFFFFF', domain: 'csair.com' },
  DE: { name: 'Condor', tail: '#FDB913', stripe: '#1A1A1A', glyph: '#1A1A1A', domain: 'condor.com' },
  DY: { name: 'Norwegian', tail: '#D81939', stripe: '#003251', glyph: '#FFFFFF', domain: 'norwegian.com' },
  EI: { name: 'Aer Lingus', tail: '#006272', stripe: '#7AC143', glyph: '#FFFFFF', domain: 'aerlingus.com' },
  EK: { name: 'Emirates', tail: '#D71921', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'emirates.com' },
  ET: { name: 'Ethiopian', tail: '#0A7A3E', stripe: '#FCDD09', glyph: '#FFFFFF', domain: 'ethiopianairlines.com' },
  EW: { name: 'Eurowings', tail: '#A6005B', stripe: '#00B4E6', glyph: '#FFFFFF', domain: 'eurowings.com' },
  EY: { name: 'Etihad', tail: '#BD8B13', stripe: '#4F3E2E', glyph: '#FFFFFF', domain: 'etihad.com' },
  FI: { name: 'Icelandair', tail: '#003B7A', stripe: '#FFC72C', glyph: '#FFFFFF', domain: 'icelandair.com' },
  FR: { name: 'Ryanair', tail: '#073590', stripe: '#F1C933', glyph: '#FFFFFF', domain: 'ryanair.com' },
  FZ: { name: 'flydubai', tail: '#00447C', stripe: '#F26722', glyph: '#FFFFFF', domain: 'flydubai.com' },
  G3: { name: 'GOL', tail: '#FF6600', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'voegol.com.br' },
  G4: { name: 'Allegiant', tail: '#003B71', stripe: '#F7931E', glyph: '#FFFFFF', domain: 'allegiantair.com' },
  HA: { name: 'Hawaiian', tail: '#5A2D82', stripe: '#E10A8B', glyph: '#FFFFFF', domain: 'hawaiianairlines.com' },
  HU: { name: 'Hainan Airlines', tail: '#C8102E', stripe: '#F2A900', glyph: '#FFFFFF', domain: 'hainanairlines.com' },
  HV: { name: 'Transavia', tail: '#00A651', stripe: '#003B5C', glyph: '#FFFFFF', domain: 'transavia.com' },
  IB: { name: 'Iberia', tail: '#D7192D', stripe: '#FFCC00', glyph: '#FFFFFF', domain: 'iberia.com' },
  IX: { name: 'Air India Express', tail: '#E05206', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'airindiaexpress.com' },
  JA: { name: 'JetSMART', tail: '#00205B', stripe: '#E4002B', glyph: '#FFFFFF', domain: 'jetsmart.com' },
  JL: { name: 'Japan Airlines', tail: '#C8102E', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'jal.co.jp' },
  JQ: { name: 'Jetstar', tail: '#FF5E1F', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'jetstar.com' },
  KE: { name: 'Korean Air', tail: '#00A1E0', stripe: '#C8102E', glyph: '#FFFFFF', domain: 'koreanair.com' },
  KL: { name: 'KLM', tail: '#00A1DE', stripe: '#003082', glyph: '#FFFFFF', domain: 'klm.com' },
  LA: { name: 'LATAM', tail: '#1B0088', stripe: '#E8114B', glyph: '#FFFFFF', domain: 'latamairlines.com' },
  LH: { name: 'Lufthansa', tail: '#05164D', stripe: '#FFAD00', glyph: '#FFFFFF', domain: 'lufthansa.com' },
  LO: { name: 'LOT', tail: '#11397E', stripe: '#A1B4D8', glyph: '#FFFFFF', domain: 'lot.com' },
  LS: { name: 'Jet2', tail: '#E30613', stripe: '#FFD100', glyph: '#FFFFFF', domain: 'jet2.com' },
  LX: { name: 'SWISS', tail: '#E2001A', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'swiss.com' },
  MH: { name: 'Malaysia Airlines', tail: '#00305C', stripe: '#D6001C', glyph: '#FFFFFF', domain: 'malaysiaairlines.com' },
  MS: { name: 'EgyptAir', tail: '#00265D', stripe: '#C8A24A', glyph: '#FFFFFF', domain: 'egyptair.com' },
  MU: { name: 'China Eastern', tail: '#1A2E6E', stripe: '#C8102E', glyph: '#FFFFFF', domain: 'ceair.com' },
  MX: { name: 'Breeze', tail: '#0A2240', stripe: '#3FB4E5', glyph: '#FFFFFF', domain: 'flybreeze.com' },
  NH: { name: 'ANA', tail: '#13448F', stripe: '#00A3E0', glyph: '#FFFFFF', domain: 'ana.co.jp' },
  NZ: { name: 'Air New Zealand', tail: '#1A1A1A', stripe: '#00A6D6', glyph: '#FFFFFF', domain: 'airnewzealand.co.nz' },
  OS: { name: 'Austrian', tail: '#E2001A', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'austrian.com' },
  PC: { name: 'Pegasus', tail: '#FDC300', stripe: '#E30613', glyph: '#1A1A1A', domain: 'flypgs.com' },
  PD: { name: 'Porter', tail: '#1A2A4F', stripe: '#8C9BB5', glyph: '#FFFFFF', domain: 'flyporter.com' },
  PR: { name: 'Philippine Airlines', tail: '#002F87', stripe: '#CE1126', glyph: '#FFFFFF', domain: 'philippineairlines.com' },
  QF: { name: 'Qantas', tail: '#E40000', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'qantas.com' },
  QR: { name: 'Qatar Airways', tail: '#5C0632', stripe: '#A6A8AB', glyph: '#FFFFFF', domain: 'qatarairways.com' },
  SK: { name: 'SAS', tail: '#00205B', stripe: '#C8102E', glyph: '#FFFFFF', domain: 'flysas.com' },
  SN: { name: 'Brussels Airlines', tail: '#00235F', stripe: '#E30613', glyph: '#FFFFFF', domain: 'brusselsairlines.com' },
  SQ: { name: 'Singapore Airlines', tail: '#1D2B5C', stripe: '#F7A600', glyph: '#FFFFFF', domain: 'singaporeair.com' },
  SV: { name: 'Saudia', tail: '#006C35', stripe: '#C9A464', glyph: '#FFFFFF', domain: 'saudia.com' },
  SY: { name: 'Sun Country', tail: '#F7941D', stripe: '#002F5F', glyph: '#FFFFFF', domain: 'suncountry.com' },
  TG: { name: 'Thai Airways', tail: '#4B1E6F', stripe: '#D4A017', glyph: '#FFFFFF', domain: 'thaiairways.com' },
  TK: { name: 'Turkish Airlines', tail: '#C8102E', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'turkishairlines.com' },
  TP: { name: 'TAP Air Portugal', tail: '#00A859', stripe: '#E4002B', glyph: '#FFFFFF', domain: 'flytap.com' },
  U2: { name: 'easyJet', tail: '#FF6600', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'easyjet.com' },
  UX: { name: 'Air Europa', tail: '#00205B', stripe: '#F7A600', glyph: '#FFFFFF', domain: 'aireuropa.com' },
  VB: { name: 'Viva Aerobus', tail: '#00A94F', stripe: '#1A1A1A', glyph: '#FFFFFF', domain: 'vivaaerobus.com' },
  VN: { name: 'Vietnam Airlines', tail: '#00677F', stripe: '#D4A017', glyph: '#FFFFFF', domain: 'vietnamairlines.com' },
  VS: { name: 'Virgin Atlantic', tail: '#E10A0A', stripe: '#5A2D82', glyph: '#FFFFFF', domain: 'virginatlantic.com' },
  VY: { name: 'Vueling', tail: '#FFCC00', stripe: '#4D4D4D', glyph: '#1A1A1A', domain: 'vueling.com' },
  W4: { name: 'Wizz Air', tail: '#C6007E', stripe: '#2E2A73', glyph: '#FFFFFF', domain: 'wizzair.com' },
  W6: { name: 'Wizz Air', tail: '#C6007E', stripe: '#2E2A73', glyph: '#FFFFFF', domain: 'wizzair.com' },
  WS: { name: 'WestJet', tail: '#00A1B5', stripe: '#005568', glyph: '#FFFFFF', domain: 'westjet.com' },
  XP: { name: 'Avelo', tail: '#4B2E83', stripe: '#FFB81C', glyph: '#FFFFFF', domain: 'aveloair.com' },
  Y4: { name: 'Volaris', tail: '#A12182', stripe: '#00B2A9', glyph: '#FFFFFF', domain: 'volaris.com' },
};

/** Every airline the app knows by name and logo. */
const ALL_MARKS: Record<string, AirlineMarkStyle> = { ...NETWORK_AIRLINE_MARKS, ...AIRLINE_MARKS };

/** The airline's look, or undefined for one the app doesn't know. */
export function airlineMark(code: string): AirlineMarkStyle | undefined {
  return ALL_MARKS[code];
}

/**
 * Real airline logos (round 133, John: "Yes, find real logos") come from Logo.dev, whose terms allow
 * showing logos in an app to identify a brand, with a visible "Logos provided by Logo.dev" link on
 * the free plan. Its publishable key is public by design (like the Supabase anon key) and comes from
 * the build env, never from git. With no key, or when a logo fails to load, the tail mark shows.
 */
const LOGO_KEY = process.env.EXPO_PUBLIC_LOGO_DEV_KEY;

/** True when real logos are switched on, so Settings shows the Logo.dev credit. */
export function logosOn(key = LOGO_KEY): boolean {
  return !!key;
}

/** The logo's address for an airline at `size` points, or null when logos are off or unknown. */
export function airlineLogoUrl(code: string, size: number, key = LOGO_KEY, dark = false): string | null {
  const m = ALL_MARKS[code];
  if (!key || !m) return null;
  const px = Math.round(size * 2);
  // On a dark background Logo.dev lightens a dark logo so it doesn't vanish (round 134).
  return `https://img.logo.dev/${m.domain}?token=${encodeURIComponent(key)}&size=${px}&format=png&retina=true&fallback=404${
    dark ? '&theme=dark' : ''
  }`;
}

/** The airline's name for speech and labels, or its code when we don't know it. */
export function airlineName(code: string): string {
  return ALL_MARKS[code]?.name ?? code;
}

/**
 * The airline's logo in a round badge, the same circle for every airline (round 161, John: "Can the airline
 * logos all be in a round circle badges so it's all consistent"). The logo fills a white disc with a hairline
 * ring, so a logo that comes as a colored square (Delta's navy one) reads as a colored circle like the rest.
 * With no logo, the disc takes the airline's tail color with a white plane. `size` points across.
 */
export function AirlineMark({
  airline,
  size = 18,
  logoKey = LOGO_KEY,
}: {
  airline: string;
  size?: number;
  logoKey?: string;
  /** Kept for callers; every mark is the same round badge now (round 161). */
  bare?: boolean;
}) {
  const c = useColors();
  const m = ALL_MARKS[airline];
  const [failed, setFailed] = useState(false);
  if (!m) return null;
  // The disc is always white, so the logo is asked for in its light form.
  const url = failed ? null : airlineLogoUrl(airline, size, logoKey, false);
  const disc = { width: size, height: size, borderRadius: size / 2, borderColor: c.line };
  if (url) {
    return (
      <View style={[styles.mark, styles.badge, disc, { backgroundColor: '#ffffff' }]} testID="airline-logo">
        <Image
          source={{ uri: url }}
          style={{ width: size, height: size }}
          contentFit="cover"
          cachePolicy="disk"
          accessibilityIgnoresInvertColors
          onError={() => setFailed(true)}
        />
      </View>
    );
  }
  return (
    <View style={[styles.mark, styles.badge, disc, { backgroundColor: m.tail }]} testID="airline-mark">
      <Icon
        name="airplane"
        size={size * 0.56}
        tintColor={m.glyph}
        fallback={<Text style={{ color: m.glyph, fontSize: size * 0.5, lineHeight: size * 0.65 }}>✈</Text>}
      />
    </View>
  );
}

/**
 * Airline badge: the airline's mark and the flight number in mono (round 132). Unknown airlines keep
 * the earlier neutral pill with a plane and the code.
 */
export function AirlinePill({
  airline,
  flightNumber,
  large,
}: {
  airline: string;
  flightNumber: string;
  /** Body-size text, for the route view. */
  large?: boolean;
}) {
  const c = useColors();
  const text = large ? textStyles.bodyStrong : textStyles.small;
  const known = !!ALL_MARKS[airline];
  return (
    <View
      // Plain like the airport pills beside it: black text, no navy (round 136, John).
      style={[styles.pill, { backgroundColor: c.surface, borderColor: c.line }]}
      accessible
      accessibilityLabel={`${airlineName(airline)} ${flightNumber}`}
      testID="airline-pill">
      {known ? (
        <AirlineMark airline={airline} size={logosOn() ? (large ? 28 : 22) : large ? 20 : 16} />
      ) : (
        <Icon
          name="airplane"
          size={large ? 13 : 11}
          tintColor={c.muted}
          fallback={<Text style={[textStyles.small, { color: c.muted }]}>✈</Text>}
        />
      )}
      <Text style={[text, { fontFamily: fonts.mono, color: c.text }]}>{`${airline} ${flightNumber}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 3,
    paddingRight: 8,
    paddingVertical: 2,
    borderRadius: radius.all - 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  mark: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  badge: { borderWidth: StyleSheet.hairlineWidth },
});

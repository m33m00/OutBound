#!/usr/bin/env python3
"""
Builds src/engine/network/week.json, the one-week flight network the app searches (Jayden, 2026-12-18:
"upload a sample set of flights for a week ... assume the same week schedule for all 52 weeks").

Input: a "Schedule Daily Extract Report" .xlsx (one row per operated nonstop flight for one Monday-Sunday week;
columns Date, Mkt Al, Alliance, Op Al, Orig, Dest, Miles, Flight, Stops, Equip, Seats, Dep Term, Arr Term,
Dep Time, Arr Time, Block Mins, ...). The report itself is not kept in git (62 MB); only the trimmed output is.

Airport names, coordinates and time zones come from two open datasets:
  OurAirports airports.csv (public domain)  https://github.com/davidmegginson/ourairports-data
  mwgg/Airports airports.json (MIT)          https://github.com/mwgg/Airports
Both are downloaded when no local copy is given.

Trim (the full week is 730k flights, too much to ship in the app): every airport pair keeps every day it is
flown, with at most PAIR_CAP flights a day, picked spread across the day. So every city pair in the report
keeps at least one route.

Usage:
  python3 scripts/build-network.py <report.xlsx> [--ourairports airports.csv] [--mwgg airports.json]
"""

import argparse
import collections
import csv
import datetime
import io
import json
import math
import os
import re
import sys
import urllib.request
import zipfile

PAIR_CAP = 4
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'engine', 'network', 'week.json')
OURAIRPORTS_URL = 'https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv'
MWGG_URL = 'https://raw.githubusercontent.com/mwgg/Airports/master/airports.json'

# IATA equipment code -> the short name crews use (what aircraftLabel shows). Codes not listed show no type.
EQUIPMENT = {
    '318': 'A318', '319': 'A319', '320': 'A320', '321': 'A321', '31N': 'A319neo', '32N': 'A320neo', '32Q': 'A321neo',
    '32A': 'A320', '32B': 'A321', '32S': 'A320', '221': 'A220-100', '223': 'A220-300', '330': 'A330', '332': 'A330-200',
    '333': 'A330-300', '338': 'A330-800', '339': 'A330-900', '340': 'A340', '343': 'A340-300', '350': 'A350',
    '351': 'A350-1000', '359': 'A350-900', '388': 'A380', '717': '717', '733': '737-300', '734': '737-400',
    '735': '737-500', '736': '737-600', '737': '737', '73G': '737-700', '73C': '737-300', '73E': '737-500',
    '73H': '737-800', '73J': '737-900', '73W': '737-700', '73M': '737-200', '73N': '737-300', '73R': '737-700',
    '73L': '737-200', '738': '737-800', '739': '737-900', '7M7': '737 MAX 7', '7M8': '737 MAX 8', '7M9': '737 MAX 9',
    '7S7': '737-700', '7S8': '737-800', '752': '757-200', '753': '757-300', '757': '757', '75W': '757-200',
    '763': '767-300', '764': '767-400', '76W': '767-300', '772': '777-200', '773': '777-300', '777': '777',
    '77L': '777-200LR', '77W': '777-300ER', '781': '787-10', '787': '787', '788': '787-8', '789': '787-9',
    '744': '747-400', '747': '747', '74H': '747-8', 'E70': 'E170', 'E75': 'E175', 'E7W': 'E175', 'E90': 'E190',
    'E95': 'E195', '290': 'E190-E2', '295': 'E195-E2', 'ER3': 'ERJ-135', 'ER4': 'ERJ-145', 'ERD': 'ERJ-140',
    'ERJ': 'ERJ', 'EM2': 'EMB 120', 'CR1': 'CRJ100', 'CR2': 'CRJ200', 'CR5': 'CRJ550', 'CR7': 'CRJ700',
    'CR9': 'CRJ900', 'CRK': 'CRJ1000', 'CRJ': 'CRJ', 'AT4': 'ATR 42', 'AT7': 'ATR 72', 'ATR': 'ATR', 'DH1': 'Dash 8-100',
    'DH2': 'Dash 8-200', 'DH3': 'Dash 8-300', 'DH4': 'Dash 8-400', 'DH8': 'Dash 8', 'DHT': 'Twin Otter',
    'SU9': 'Superjet 100', 'C09': 'C909', '909': 'C909', '919': 'C919', 'M80': 'MD-80', 'F70': 'Fokker 70',
    'F50': 'Fokker 50', 'SF3': 'Saab 340', 'S20': 'Saab 2000', 'J31': 'Jetstream 31', 'J41': 'Jetstream 41',
    'CNC': 'Caravan', 'CN1': 'Cessna', 'CN2': 'Cessna', 'CNA': 'Cessna', 'CNF': 'Caravan', 'BNI': 'Islander',
    'PL2': 'PC-12', 'BE1': 'Beech 1900', 'BEH': 'Beech 1900', 'SWM': 'Metro', 'ARJ': 'Avro RJ', '146': 'BAe 146',
    'AR8': 'Avro RJ85', 'CS4': 'C295', '100': 'Fokker 100', '220': 'A220',
}

US_STATES_TO_CODE = {}  # filled from OurAirports iso_region (US-TX -> TX)


def fetch(url, path):
    if path:
        return open(path, 'rb').read()
    print(f'downloading {url}', file=sys.stderr)
    with urllib.request.urlopen(url) as r:
        return r.read()


def read_report(path):
    """Yields each flight row of the report as a list of 19 cell strings (A..S)."""
    cell = re.compile(r'<c r="([A-Z]+)\d+"[^>]*?(?:/>|>(.*?)</c>)', re.S)
    val = re.compile(r'<v>(.*?)</v>|<t[^>]*>(.*?)</t>', re.S)
    cols = 'ABCDEFGHIJKLMNOPQRS'
    with zipfile.ZipFile(path) as z:
        sheet = next(n for n in z.namelist() if n.startswith('xl/worksheets/sheet'))
        if any(n == 'xl/sharedStrings.xml' for n in z.namelist()):
            if b'<si>' in z.read('xl/sharedStrings.xml'):
                sys.exit('report uses shared strings; save it as the original export (inline strings)')
        buf = ''
        with z.open(sheet) as f:
            while True:
                chunk = f.read(1 << 24)
                if not chunk:
                    break
                buf += chunk.decode('utf-8')
                parts = buf.split('</row>')
                buf = parts.pop()
                for p in parts:
                    i = p.find('<row ')
                    if i < 0:
                        continue
                    row = {}
                    for col, inner in cell.findall(p[i:]):
                        m = val.search(inner or '')
                        row[col] = ((m.group(1) if m.group(1) is not None else m.group(2)) if m else '') or ''
                    r = [row.get(c, '') for c in cols]
                    # Flight rows start with an Excel date serial in column A.
                    if re.fullmatch(r'\d{5}(\.0)?', r[0]):
                        yield r


def excel_date(serial):
    return datetime.date(1899, 12, 30) + datetime.timedelta(days=int(float(serial)))


def num(s):
    return int(float(s)) if s else 0


def to36(n):
    if n < 0:
        raise ValueError(n)
    digits = '0123456789abcdefghijklmnopqrstuvwxyz'
    out = ''
    while True:
        n, r = divmod(n, 36)
        out = digits[r] + out
        if n == 0:
            return out


def clean_airport_name(name):
    name = re.sub(r'\s+', ' ', name or '').strip()
    name = re.sub(r'\s+Airport$', '', name)
    name = re.sub(r'\s+Airfield$', '', name)
    return name


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('report')
    ap.add_argument('--ourairports')
    ap.add_argument('--mwgg')
    ap.add_argument('--out', default=OUT)
    args = ap.parse_args()

    # Airport metadata.
    oa = {}
    for r in csv.DictReader(io.StringIO(fetch(OURAIRPORTS_URL, args.ourairports).decode('utf-8'))):
        code = r['iata_code']
        if not code or len(code) != 3:
            continue
        # Prefer the airport with scheduled service when two share a code.
        if code not in oa or (r['scheduled_service'] == 'yes' and oa[code]['scheduled_service'] != 'yes'):
            oa[code] = r
    mw_all = json.loads(fetch(MWGG_URL, args.mwgg))
    mw = {v['iata']: v for v in mw_all.values() if v.get('iata') and v.get('tz')}
    tz_points = [(math.radians(v['lat']), math.radians(v['lon']), v['tz'], v['country']) for v in mw_all.values() if v.get('tz')]

    def nearest_tz(lat, lon, country):
        la, lo = math.radians(lat), math.radians(lon)
        best = None
        for pla, plo, tz, c in tz_points:
            if c != country:
                continue
            d = (pla - la) ** 2 + ((plo - lo) * math.cos(la)) ** 2
            if best is None or d < best[0]:
                best = (d, tz)
        return best[1] if best else None

    # Flights.
    flights = []
    for r in read_report(args.report):
        date = excel_date(r[0])
        flights.append({
            'date': date,
            'wd': date.weekday(),  # Monday 0
            'airline': r[1].strip(),
            'number': str(num(r[7])),
            'from': r[4].strip(),
            'to': r[5].strip(),
            'dep': r[13].strip().zfill(4),
            'block': num(r[15]),
            'equip': r[9].strip(),
        })
    total = len(flights)
    week = sorted({f['date'] for f in flights})

    # Airports we can place on the map and give a clock.
    airports = {}
    for code in sorted({f['from'] for f in flights} | {f['to'] for f in flights}):
        o, m = oa.get(code), mw.get(code)
        if not o and not m:
            continue
        lat = float(o['latitude_deg']) if o else m['lat']
        lon = float(o['longitude_deg']) if o else m['lon']
        country = (o['iso_country'] if o else m['country']) or ''
        tz = m['tz'] if m else nearest_tz(lat, lon, country)
        if not tz:
            continue
        city = ((o['municipality'] if o else '') or (m['city'] if m else '') or '').strip()
        region = (o['iso_region'].split('-', 1)[1] if o and '-' in o['iso_region'] else '') or ''
        airport_name = clean_airport_name(o['name'] if o else m['name'])
        airports[code] = {
            'code': code, 'lon': round(lon, 4), 'lat': round(lat, 4), 'tz': tz,
            'city': city or airport_name, 'region': region, 'country': country, 'airportName': airport_name,
        }
    # Short display name: the city, or city plus airport where a city has more than one.
    per_city = collections.Counter((a['city'], a['country']) for a in airports.values())
    for a in airports.values():
        a['name'] = a['city'] if per_city[(a['city'], a['country'])] == 1 else f"{a['city']} {a['airportName']}"
        if len(a['name']) > 40:
            a['name'] = a['city']

    kept_flights = [f for f in flights if f['from'] in airports and f['to'] in airports and f['from'] != f['to']]
    kept_flights = [f for f in kept_flights if 0 < f['block'] <= 24 * 60 and re.fullmatch(r'([01]\d|2[0-3])[0-5]\d', f['dep'])]

    # Trim: at most PAIR_CAP flights per pair per day, spread through the day.
    by_pair_day = collections.defaultdict(list)
    for f in kept_flights:
        by_pair_day[(f['from'], f['to'], f['date'])].append(f)
    picked = []
    for group in by_pair_day.values():
        group.sort(key=lambda f: (f['dep'], f['airline'], f['number']))
        if len(group) <= PAIR_CAP:
            picked += group
        else:
            idx = sorted({round(i * (len(group) - 1) / (PAIR_CAP - 1)) for i in range(PAIR_CAP)})
            picked += [group[i] for i in idx]

    # One record per scheduled flight, with the weekdays it flies as a bit mask (bit 0 Monday). One id per day.
    seen_ids = set()
    records = collections.OrderedDict()
    for f in sorted(picked, key=lambda f: (f['from'], f['to'], f['dep'], f['airline'], f['number'], f['date'])):
        fid = (f['airline'], f['number'], f['date'], f['from'])
        if fid in seen_ids:
            continue
        seen_ids.add(fid)
        key = (f['from'], f['to'], f['airline'], f['number'], f['dep'], f['block'], EQUIPMENT.get(f['equip'], ''))
        records[key] = records.get(key, 0) | (1 << f['wd'])

    airline_count = collections.Counter(k[2] for k in records)
    airlines = [a for a, _ in airline_count.most_common()]
    airline_idx = {a: i for i, a in enumerate(airlines)}
    aircraft = sorted({k[6] for k in records if k[6]})
    aircraft_idx = {a: i for i, a in enumerate(aircraft)}

    routes = collections.defaultdict(lambda: collections.defaultdict(list))
    for (frm, to, airline, number, dep, block, ac), mask in records.items():
        dep_min = int(dep[:2]) * 60 + int(dep[2:])
        rec = ','.join([
            to36(airline_idx[airline]), number, to36(dep_min), to36(block), to36(mask),
            to36(aircraft_idx[ac]) if ac else '',
        ])
        routes[frm][to].append(rec)

    used = set(routes) | {to for d in routes.values() for to in d}
    out = {
        'about': 'Generated by scripts/build-network.py from a one-week schedule report. Do not hand-edit.',
        'week': [str(week[0]), str(week[-1])],
        'pairCap': PAIR_CAP,
        'airlines': airlines,
        'aircraft': aircraft,
        'airports': [
            [a['code'], a['name'], a['lon'], a['lat'], a['tz'], a['city'], a['region'], a['country'], a['airportName']]
            for a in sorted(airports.values(), key=lambda a: a['code'])
            if a['code'] in used
        ],
        'routes': {frm: {to: ';'.join(recs) for to, recs in sorted(d.items())} for frm, d in sorted(routes.items())},
    }
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, 'w') as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
    weekly = sum(bin(m).count('1') for m in records.values())
    pairs_in = len({(f['from'], f['to']) for f in flights})
    pairs_out = sum(len(d) for d in routes.values())
    print(json.dumps({
        'report_flights': total, 'week': out['week'], 'report_airports': len({f['from'] for f in flights} | {f['to'] for f in flights}),
        'airports_kept': len(out['airports']), 'report_pairs': pairs_in, 'pairs_kept': pairs_out,
        'weekly_flights_kept': weekly, 'records': len(records), 'airlines': len(airlines),
        'bytes': os.path.getsize(args.out),
    }, indent=1))


if __name__ == '__main__':
    main()

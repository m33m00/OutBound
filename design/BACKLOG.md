# Backlog (top = next)

Each item names its owner. One item per work session. spec-keeper runs a pre-flight check first; qa-runner and design-critic review after. "main" = the main Claude Code session (no specialist agent).

| # | Item | Owner | Priority | Status |
|---|---|---|---|---|
| 0 | Project foundation: clear the Expo template's example screens; add `typecheck` and `test` (jest-expo) scripts; folders `src/engine`, `src/map`, `src/live`, `src/theme`; Ice Mix theme tokens (light/dark) and fonts | main | P0 | Done |
| 1 | Itinerary engine from DECISIONS.md "Search": 0–3 stops, connection rules, nearby airports, earliest-arrival sort, sample flight data behind a `FlightDataProvider` interface; full unit tests | main | P0 | Done |
| 2 | `src/map/` with the `GlobeMap` interface + Globe v1: orthographic Skia globe, land/ocean, state lines, cached static layer | globe-porter | P0 | Done |
| 3 | FAA NAS status Edge Function + cache + `useAirportStatus` hook (fixtures in tests) | live-ops | P0 | Done (deployed 2026-10-14) |
| 4 | Arcs with tier colors and line styles, tap to select (28pt), camera fly-to, top 10 routes | globe-porter | P0 | Done |
| 5 | METAR/TAF Edge Function + disruption classifier (Caution / Likely delays) | live-ops | P0 | Done (deployed 2026-10-14) |
| 6 | Search + results screens wired to the engine and globe; each result row shows the seat tier and reserves a slot for delay/weather badges (Q-001), filled in item 7 | main | P0 | Done |
| 7 | Delay and weather badges on every results row and airports on the globe | live-ops → globe-porter | P0 | Done |
| 8 | Flight status for opened flights (AeroDataBox) with unit logging toward the spend cap | live-ops | P0 | Built (fixtures); deploy pending AeroDataBox key |
| 9 | Map marks: home house pin, origin dot, destination rings, label flipping, chevrons | globe-porter | P0 | Done |
| 10 | Radar tile source (RainViewer vs NOAA MRMS; confirm terms) | live-ops | P1 | Done (research; Q-031: NOAA) |
| 11 | Globe polish: day/night, spin-in, flight preview | globe-porter | P1 | Done |
| 12 | Leave-by card + tester settings screen (airport buffer, default 75 min; Q-003) | main | P0 | Done |
| 13 | `live-radar` Edge Function: latest NOAA MRMS frame per region (CONUS, AK, HI, Caribbean) as a cached lat/lon PNG with observedAt; polite fetching, stale fallback | live-ops | P1 | Done (deployed 2026-10-14) |
| 14 | Radar overlay on the globe (Skia mesh/shader from lat/lon image), on/off toggle, age shown, hidden past 30 min; no time slider or color key | globe-porter | P1 | Done |
| 15 | Leg flight-time labels on the selected route (H:MM, subtle, on the line) | globe-porter | P1 | Done |
| 16 | Bottom tab bar: Search · Feed · My Trips · Profile (replaces top-bar Requests pill); Feed/My Trips screens as placeholders until requests backend exists | main | P1 | Done |
| 17 | Android tab bar icons: tab icons are SF Symbols (iOS only), so Android shows labels with no icons; add an Android icon set (e.g. Material symbols) | main | P2 | Done (design round 14) |
| 18 | Combined route legend: one list of tier + source rows ("Good (Estimate)"), swatch in the row's line style (Q-044); RouteLegend in `src/map/` | globe-porter | P1 | Done |
| 19 | Date row: 4 chips (Today, Tomorrow, next two days) + calendar button for later dates, 0-7 days (Q-045); `src/search/dates.ts`, `src/ui/SearchPanel.tsx` | main | P1 | Done |
| 20 | Filters button SF Symbol icon (Q-046) | main | P1 | Done |
| 22 | Airport areas ("5a"): Area toggle on From/To cards ("+ All Dallas" / "✓ All Dallas"), IATA metro groupings with 2+ airports in data, remembered per airport, remove Nearby airports filter, Get Home searches whole area (Q-048) | main | P1 | Done |
| 23 | Default origin ("5b"): nearest airport to the user, launch opt-in card (Allow / Not Now), refresh on open if location >20 min old, fallbacks main home then last origin (Q-051) | main | P1 | Done |
| 21 | Results and status ("4"): banners (no flights / hidden by filters), departed flights shown, live status on every row with tags, Connection at risk (Q-047, Q-049, Q-050); engine departed rule changes; shared-cache status per flight, usage logging, no spend cap | main + live-ops | P1 | Done (2026-10-21, branch backlog-21-results-status). Works with fixtures until the AeroDataBox key is added; canceled tag color pending Q-053 |
| 24 | Upgrade to Expo SDK 58: the App Store Expo Go on iPhone now only opens SDK 58 projects. All SDK packages bumped with `expo install --fix`; lockfile regenerated (the old one hit an npm peer conflict on the datetimepicker bump); `react-test-renderer` added as a dev dependency (jest-expo 58 no longer brings it). Gesture Handler 3 still runs the existing `Gesture.*` code through its legacy detector | main | P0 | Done (2026-10-29, branch claude/outbound-poc-next-2go7rl); confirm on device |
| 25 | Schedule DB (fixtures-first): `flight_schedules` table; `sync-schedules` Edge Function pulls AeroDataBox FIDS departures per airport-day (secret-protected, daily via pg_cron) and `live-schedules` serves them to the app; search reads it when `EXPO_PUBLIC_SCHEDULES=live`, else sample flights. Real flights show Unknown seats and live status tags | live-ops + main | P0 | Built (fixtures); deploy pending AeroDataBox key and Q-054 |
| 26 | Design round 1, tab pages: Feed and My Trips get real empty states (icon, heading, what will show there; My Trips has Find Routes); Profile shows your setup at a glance (main home, other homes, buffer, location, search defaults; each row opens Settings) and an About group with data credits and the loads notice | main | P1 | Built (2026-10-30, branch claude/project-thread-fzqwou); confirm on device |
| 27 | Design round 2, pressed feedback: every button, chip, card, row and link dims while your finger is on it (fills 75%, text links 50%), so taps feel answered; shared `pressStyle` in `src/ui/press.ts`. No motion, so Reduce Motion is unaffected | main | P1 | Built (2026-10-30, branch claude/project-thread-fzqwou); confirm on device |
| 28 | Design round 3, airport picker: with nothing typed, "Your airports" (nearest, main home, other homes; small amber tags) sits above "All airports"; the airport being changed has a check; search box gets a magnifier and clear button; keyboard hides on scroll | main | P1 | Built (2026-10-30, branch claude/project-thread-fzqwou); confirm on device |
| 29 | Design round 4, flight status sheet: while statuses are sample, tapping a flight opens the same sample status its row tag shows (labeled "Sample status", no Refresh) instead of "not connected yet"; sample arrival times match the row; the status word gets the row tag colors (Q-050) in a pill; header is the flight number with route and date under it. Shared tone colors in `src/ui/statusTone.ts` | main | P1 | Built (2026-10-30, branch claude/project-thread-fzqwou); confirm on device |
| 30 | Design round 5, consistency: iOS-style chevron back buttons (Settings, results) via `BackButton`; results loading shows "Finding routes…" beside the spinner; load error gets an icon, a heading and a hint before Try Again; Delays and weather sheet shows the route under its title and a Sample delays chip like the results | main | P2 | Built (2026-10-30, branch claude/project-thread-fzqwou); confirm on device |
| 31 | Design round 6, app identity: app name "OutBound" (was "outbound"); splash is the OutBound wordmark (Big Shoulders, ink blue / dark-mode blue) on the theme background instead of Expo's blue; location permission text now says it also picks the nearest airport. App icon still Expo's default (Q-055) | main | P2 | Built (2026-10-30, branch claude/project-thread-fzqwou); splash shows in installed builds, Expo Go may show its own loading screen |
| 32 | Design round 7, Settings layout: same grouped style as Profile (small uppercase headers above cards, explanations under them); Location gets its own group (it now picks From too, not only leave-by); home rows divided by hairlines, main home labeled in amber (you) | main | P2 | Built (2026-10-30, branch claude/project-thread-fzqwou); confirm on device |
| 33 | Design round 8, app icon (Q-055): ink blue background, white arc from an amber origin dot, white plane; iOS, Android adaptive (foreground, background, monochrome) and favicon; replaces Expo's icon. Generator in `design/assets/make-icon.py` | main | P1 | Built (2026-10-30, branch claude/project-thread-fzqwou); shows on the home screen in installed builds |
| 34 | Design round 9, review fixes: airport codes no longer clip at large text sizes (picker and Settings), picker names wrap to 2 lines; gray status pill in the flight sheet gets an edge like the row tag; load error wording only mentions the connection when flights are live; header-to-card gap on the spacing scale (8); every home caption in Settings is amber, matching the picker tags; the flight sheet never asks the live service while flights are sample | main | P2 | Built (2026-10-30, branch claude/project-thread-fzqwou) |
| 35 | Design round 10, haptics: a light selection tick when you pick a date chip, toggle an area, swap From/To, pick max stops, step a setting, toggle radar or select a route (`expo-haptics`, in Expo Go; iOS skips it when System Haptics is off). New dependency: run `npm install` after pulling | main | P2 | Built (2026-10-30, branch claude/project-thread-fzqwou); confirm on device |
| 36 | Design round 11, selected route: leave-by card and Preview Flight move under the picked row inside the list, so the half-height panel still shows the route you tapped; picked row scrolls to the top; VoiceOver hears the leave-by line and can open each leg's flight status from the row's actions; stops line drops the repeated connection airports | main | P1 | Done |
| 37 | Design round 12, larger text on Search: date chips wrap two to a row from 1.2x text size; From/To label and area pill capped at 1.3x so they don't collide; area pill grows instead of clipping; flight status sheet uses curly apostrophes like the rest of the app | main | P1 | Done |
| 38 | Design round 13, area in results header: a line under the date says when a side searched its whole area ("Landing at any Dallas airport (DAL, DFW)"), so Get Home's title no longer looks like it searched only one airport | main | P1 | Done |
| 39 | Design round 14, Android icons (backlog 17): shared `Icon` draws SF Symbols on iPhone and the closest Material icon on Android and web (tab bar, buttons, chevrons, sheets, badges); adds `@expo/vector-icons` | main | P2 | Done |
| 40 | Design round 15, area pill (Q-056): outline gray "+ Area" when off, solid blue "✓ All Dallas" when on | main | P1 | Done |
| 41 | Design round 16, seats first (Q-059): result rows lead with a seat summary for the weakest leg ("Tight · 3 open", tier colors) on the top line, before the delay badge; a nonstop's leg line then keeps only "Reported 5m ago" | main | P1 | Done |
| 42 | Change date and filters from the results (Q-057) | main | P1 | Done (design round 18) |
| 43 | Sort control on results: earliest arrival (default), most seats (Q-058) | main | P1 | On hold (Q-060: default is now departure time) |
| 44 | Remove Flight preview (John, 2026-10-30): Preview Flight button, plane layer, simulated sky clock and their tests removed; leg times, radar and day/night no longer have preview cases | main | P1 | Done |
| 45 | Results in departure order, routes that already left on top and grayed (John, 2026-10-30) | main | P1 | Done (design round 19) |
| 46 | Results take over: tall list, slim rows, route card on select (Q-062, John 2026-10-30) | main | P1 | Done (design round 21) |
| 47 | Picked route: own view, Leave By on top, larger type, taller panel; review fixes (John 2026-10-30) | main | P1 | Done (design round 22) |
| 48 | Full-width day switcher on results (John 2026-10-30); review fixes: route card stays open on tap, outlined Use Location, Find Routes above the fold | main | P1 | Built (design round 23, branch claude/project-thread-fzqwou); confirm on device |
| 49 | Get Home is the main button when away from home (Q-063, John 2026-10-30); shared sheet header with Done/Cancel text buttons; VoiceOver swipe to flip routes | main | P1 | Built (design round 24, branch claude/project-thread-fzqwou); confirm on device |
| 50 | Design round 25, review fixes: empty-search notice at the top, delay badge names the airport, expected arrival on late rows, "Get Home · Dallas", amber "You're at", "Departed" in the flight sheet, reset asks first, handle steps down one size | main | P1 | Built (design round 25, branch claude/project-thread-fzqwou); confirm on device |
| 51 | Your answers on round 25 (John 2026-10-30): reset clears everything after a confirm (Q-064), seat text shows open and listed (Q-065), today's list opens at the "Now" line (Q-066) | main | P1 | Built (design round 25, branch claude/project-thread-fzqwou); confirm on device |
| 52 | Design round 26, accessibility: big-text row layout (seat chip under times, no clipping), spoken words instead of shorthand, sheet cards read as sentences and wrap, airport names two lines, radar caption hidden from VoiceOver | main | P1 | Built (design round 26, branch claude/project-thread-fzqwou); confirm on device |
| 53 | Saved routes (Q-043, John 2026-10-30): Save Route in a picked route's view; My Trips lists saved routes (no limit, on the phone) with remove; opening one re-runs that day's search and opens the same flights | main | P1 | Built (design round 27, branch claude/project-thread-fzqwou); confirm on device |
| 54 | Design round 28, saved routes polish: bookmark on saved rows in the results list (and in the VoiceOver label), VoiceOver announces save and remove, My Trips cards say Today or Tomorrow | main | P2 | Built (design round 28, branch claude/project-thread-fzqwou); confirm on device |
| 55 | Design round 29, motion and navigation audit (John 2026-10-30): one sheet spring, panel fades, route push, globe glides with the panel, one-step back (Android back, Search tab re-tap, globe tap), sheets keep content while closing, Filters re-run only on change, VoiceOver focus follows panels, haptics and Return in the airport picker | main | P1 | Built (design round 29, branch claude/project-thread-fzqwou); confirm on device |
| 56 | Profile rows open Settings scrolled to the section you tapped (audit finding, round 29) | main | P3 | Built (design round 31, branch claude/project-thread-fzqwou) |
| 57 | Design round 30 (John 2026-10-30): sample and placeholder labels removed everywhere (sample content stays); globe flick-to-spin that flows straight back to your location in one motion (John's correction; coasts and stays with a route open, plain jump under Reduce Motion); globe rests on your From airport | main | P1 | Built (design round 30, branch claude/project-thread-fzqwou); confirm on device |
| 58 | Design round 31: Feed and My Trips show example load requests (Answer opens Report Load: big steppers, live tier, Submit Report; Answered / Waiting in My Trips); your airline is WN for now (Q-067) | main | P1 | Built (design round 31, branch claude/project-thread-fzqwou); confirm on device |
| 59 | Design round 32: Report Load and Ask for Load from the flight sheet in Search (Seats card; report window; one ask per flight, max 5 waiting; asks show in My Trips) | main | P1 | Built (design round 32, branch claude/project-thread-fzqwou); confirm on device |
| 60 | Design round 33: at-airport shortcut (DECISIONS.md): "At DAL? Report a load" card on Search within 4 km of an airport; departures board (30 min back to 5 h ahead, your airline first) opens Report Load in the same sheet | main | P1 | Built (design round 33, branch claude/project-thread-fzqwou); confirm on device at an airport |
| 61 | Design round 34: My Trips request rows open the flight sheet; Cancel Request on a waiting ask (frees one of 5); answered asks show the numbers on the Seats card | main | P2 | Built (design round 34, branch claude/project-thread-fzqwou) |
| 62 | Design round 35: Notifications settings (answers to my requests, asks on my airline’s flights, max 5 a day) and a Profile row that opens them | main | P2 | Built (design round 35, branch claude/project-thread-fzqwou) |
| 63 | Design round 36: app-wide wording audit (request as the noun, main home, departure board, Departed, standby list, plain status gaps, VoiceOver labels matching what's shown) | main | P2 | Built (design round 36, branch claude/project-thread-fzqwou) |
| 64 | Design round 37: big text and VoiceOver on the request screens (capped titles, stacking sheet headers, departures and list rows, whole-row switches, one read per field, focus after cancel, delayed announcements) | main | P2 | Built (design round 37, branch claude/project-thread-fzqwou) |
| 65 | Bold Text: follow the iOS Bold Text setting (Manrope weights don't change on their own) | main | P3 | Built (design round 38, branch claude/project-thread-fzqwou); confirm on device |
| 66 | Design round 39: first-run fixes (why Find Routes is off, swap can't wipe To, finding or location-off on the From card, Get Home setup row, My Trips copy) | main | P1 | Built (design round 39, branch claude/project-thread-fzqwou); confirm on device |
| 67 | Design round 40: Profile shows Set Up (blue) for a missing main home | main | P3 | Built (design round 40, branch claude/project-thread-fzqwou) |
| 68 | Design round 41: live-status gaps (refresh row under the status, stale clock, "Just updated" before the 2-minute wait, one failed-status line; delays sheet worst first, "No known disruption" vs "No data yet", empty route line) | main | P2 | Built (design round 41, branch claude/project-thread-fzqwou) |
| 69 | Design round 42: Leave By card says Departed (gray, no location button) when live status says the first flight left | main | P2 | Built (design round 42, branch claude/project-thread-fzqwou) |
| 70 | Design round 43: Radar button light blue while on but nothing drawn yet; radar age read as its VoiceOver value | main | P3 | Built (design round 43, branch claude/project-thread-fzqwou) |
| 71 | Design round 44: "Worst first" caption when the delays sheet reorders airports; radar button VoiceOver tests | main | P3 | Built (design round 44, branch claude/project-thread-fzqwou) |
| 72 | John's answers (2026-10-30): Search starts with To blank (Q-069); Leave By keeps the scheduled time and shows "Flight delayed to …" under it (Q-070) | main | P1 | Built (design round 45, branch claude/project-thread-fzqwou); confirm on device |
| 73 | Design round 46: 44pt bookmark, steppers stack at big text, stop counts with units, shorter flight sheet footer | main | P2 | Built (design round 46, branch claude/project-thread-fzqwou) |
| 74 | John's answers (2026-10-30): notification footer says they start once requests go live (Q-071); row delay badge is just the word (Q-072) | main | P1 | Built (design round 47, branch claude/project-thread-fzqwou); confirm on device |
| 75 | John's feedback (2026-10-30): delayed times lead with the new time (original small and struck); Leave By captions full width, no lone wrapped word; tap the Leave By card for directions (Apple or Google Maps, picked in Settings) | main | P1 | Built (design round 48, branch claude/project-thread-fzqwou); confirm on device |
| 76 | Design round 49: Profile Directions row; VoiceOver reads the current flight time first; new and original times stay together | main | P3 | Built (design round 49, branch claude/project-thread-fzqwou) |
| 77 | Design round 50: My Trips requests show live status (new time first, tag under it) | main | P2 | Built (design round 50, branch claude/project-thread-fzqwou) |
| 78 | Design round 51: Feed requests show live status like My Trips | main | P3 | Built (design round 51, branch claude/project-thread-fzqwou) |
| 79 | Design round 52: no lone wrapped words on buttons, body text and banners; capped Settings title; My Trips points to the bookmark with a Find Routes button; Q-073 asked | main | P2 | Built (design round 52, branch claude/project-thread-fzqwou) |
| 80 | Design round 53: empty From or To says Choose airport in blue; denied location says what to do | main | P2 | Built (design round 53, branch claude/project-thread-fzqwou) |
| 81 | Design round 54: row-shaped placeholders while routes load; couldn't-load says the search is still set | main | P3 | Built (design round 54, branch claude/project-thread-fzqwou) |
| 82 | Design round 55: Try Tomorrow on No Flights Found searches the next day (Q-073, John: B) | main | P2 | Built (design round 55, branch claude/project-thread-fzqwou) |
| 83 | Design round 56: picked route fits on screen; stops read as a compact leg timeline; Q-074 seat labels asked | main | P1 | Built (design round 56, branch claude/project-thread-fzqwou) |
| 84 | Design round 57: seat labels say your chances (Easy, Likely, Maybe, Long shot, Full; typical "Usually ~N open") (Q-074, John: B) | main | P1 | Built (design round 57, branch claude/project-thread-fzqwou) |
| 85 | Design round 58: old times on the left of new ones; tagged flights stack with each tag on its leg; hard pull down moves the panel | main | P1 | Built (design round 58, branch claude/project-thread-fzqwou) |
| 86 | Design round 59: struck original time only in the route card header; legs show the new time or the Canceled tag | main | P1 | Built (design round 59, branch claude/project-thread-fzqwou) |
| 87 | Logbook tab: totals (flights, miles, airports), flights by month; add by scanning a boarding pass, a screenshot, or typing it in (John: A) | main | P1 | Built (branch claude/project-thread-fzqwou) |
| 88 | Design round 60: Add Flight moves box to box from the keyboard; boxes stack at big text | main | P3 | Built (design round 60, branch claude/project-thread-fzqwou) |
| 89 | Design round 61: tap a logged flight to fix its details | main | P2 | Built (design round 61, branch claude/project-thread-fzqwou) |
| 90 | Design round 62: Logbook totals call out your most flown airport and longest flight | main | P3 | Built (design round 62, branch claude/project-thread-fzqwou) |
| 91 | Design round 63: Add to Logbook on a flight's status sheet from two hours before departure | main | P2 | Built (design round 63, branch claude/project-thread-fzqwou) |
| 92 | Design round 64: drop the "Leaves from …, 35 min from …" line under routes (John) | main | P2 | Built (design round 64, branch claude/project-thread-fzqwou) |
| 93 | Design round 65: cut explainer lines across tabs (design audit) | main | P3 | Built (design round 65, branch claude/project-thread-fzqwou) |
| 94 | Design round 66: route card A (one headline, one line per flight, one seat age); cards show just the chance word, numbers in the flight sheet (John) | main | P1 | Built (design round 66, branch claude/project-thread-fzqwou) |
| 95 | Design round 67: flight sheet tidied (age and Refresh on one line, Report and Ask side by side) | main | P2 | Built (design round 67, branch claude/project-thread-fzqwou) |
| 96 | Design round 68: list rows keep flights on one line with one tag that names the flight (John) | main | P2 | Built (design round 68, branch claude/project-thread-fzqwou) |
| 97 | Design round 69: Leave By card without the icon tile; chevron always shows | main | P3 | Built (design round 69, branch claude/project-thread-fzqwou) |
| 98 | Design round 70: My Trips and Logbook empty states down to one line each | main | P3 | Built (design round 70, branch claude/project-thread-fzqwou) |
| 99 | Design round 71: a saved route whose day passed shows a gray Passed tag instead of a sentence | main | P3 | Built (design round 71, branch claude/project-thread-fzqwou) |
| 100 | Design round 72: Feed empty state down to one line, like My Trips and Logbook | main | P3 | Built (design round 72, branch claude/project-thread-fzqwou) |
| 101 | Design round 73: Settings Notifications footer drops the sentence that repeated the switch captions | main | P3 | Built (design round 73, branch claude/project-thread-fzqwou) |
| 102 | Design round 74: route card flight chip right of its tag; connection line centered and labeled "connection at" (John) | main | P1 | Built (design round 74, branch claude/project-thread-fzqwou) |
| 103 | Design round 75: connection label beside the middle of the timeline line, which now runs dot to dot (John) | main | P1 | Built (design round 75, branch claude/project-thread-fzqwou) |
| 104 | Design round 76: route card tag and flight above the first flight's time, below later flights' (John) | main | P1 | Built (design round 76, branch claude/project-thread-fzqwou) |
| 105 | Design round 77: route card tag and flight lines start at the dots' left edge; chevron right after the chip (John) | main | P1 | Built (design round 77, branch claude/project-thread-fzqwou) |
| 106 | Design round 78: Settings Leave-by footer down to one line | main | P3 | Built (design round 78, branch claude/project-thread-fzqwou) |
| 107 | Design round 79: Back, Done, Cancel, banner actions, Refresh, Cancel Request and route/day arrows look like buttons (capsules), not bare words (John) | main | P1 | Built (design round 79, branch claude/project-thread-fzqwou) |
| 108 | Design round 80: each flight in the route card is its own tappable box, no caret (John) | main | P1 | Built (design round 80, branch claude/project-thread-fzqwou) |
| 109 | Design round 81: Save moves into the route card top right; route title truly centered in both result headers (John) | main | P1 | Built (design round 81, branch claude/project-thread-fzqwou) |
| 110 | Design round 82: Leave By drive time from Apple Maps with traffic (live-drive-time function), rough guess as fallback (John) | main | P1 | Built (design round 82, branch claude/project-thread-fzqwou); on once John adds the Apple key and deploys |
| 111 | Design round 83: rain radar switch moves from the map into Settings > Map (John) | main | P2 | Built (design round 83, branch claude/project-thread-fzqwou) |
| 112 | Design round 84: date chips all read the same, weekday over date, fixed sizes (John) | main | P1 | Built (design round 84, branch claude/project-thread-fzqwou) |
| 113 | Design round 85: route arcs on the globe pulse slowly toward the destination (John) | main | P2 | Built (design round 85, branch claude/project-thread-fzqwou) |
| 114 | Design round 86: picked route shows alone on the globe, no ghost lines of the other options (John) | main | P1 | Built (design round 86, branch claude/project-thread-fzqwou) |
| 115 | Design round 87: legend chip never covers the route; Leave By slimmed to one row so the map gets more room (John) | main | P1 | Built (design round 87, branch claude/project-thread-fzqwou) |
| 116 | Design round 88: drawer follows the finger and a hard flick glides to the next size, no stutter or bounce (John) | main | P1 | Built (design round 88, branch claude/project-thread-fzqwou) |
| 117 | Design round 89: drawer drag runs natively, map re-frames after the drawer stops (John: still clunky) | main | P1 | Built (design round 89, branch claude/project-thread-fzqwou) |
| 118 | Design round 90: legend hugs its text top-left; clean collapsed drawer; pager spacing; route title uses its own airports (John) | main | P1 | Built (design round 90, branch claude/project-thread-fzqwou) |
| 119 | Design round 91: drawer locked at the route's size once a route is picked (John) | main | P1 | Built (design round 91, branch claude/project-thread-fzqwou) |
| 120 | Design round 92: diversions name where they went, keep their times, continue to the destination, flag the connection (John) | main | P1 | Built (design round 92, branch claude/project-thread-fzqwou) |
| 121 | Design round 93: one main button when To is home; swap with To empty; search panel fits without scrolling (John) | main | P1 | Built (design round 93, branch claude/project-thread-fzqwou) |
| 122 | Design round 94: globe holds still on a swap; state lines never blink while the globe moves (John) | main | P1 | Built (design round 94, branch claude/project-thread-fzqwou) |
| 123 | Design round 95: press shrink on buttons, swap spin with sliding codes, sliding date highlight (John) | main | P2 | Built (design round 95, branch claude/project-thread-fzqwou) |
| 124 | Design round 96: home pin ripple, From to To preview arc, idle globe sway (John) | main | P2 | Built (design round 96, branch claude/project-thread-fzqwou) |
| 125 | Design round 97: idle globe sway toned down to a barely-there drift (John) | main | P2 | Built (design round 97, branch claude/project-thread-fzqwou) |
| 126 | Design round 98: home globe zoomed in a bit; typical seats read "~N open seats estimated" (John) | main | P2 | Built (design round 98, branch claude/project-thread-fzqwou) |
| 127 | Design round 99: home globe zoomed in further, 1.8x (John) | main | P2 | Built (design round 99, branch claude/project-thread-fzqwou) |
| 128 | Design round 100: status pills share one width so flight number chips line up across legs (John) | main | P2 | Built (design round 100, branch claude/project-thread-fzqwou) |
| 129 | Design round 101: results list fills the screen until a route is picked, no globe sliver (John) | main | P2 | Built (design round 101, branch claude/project-thread-fzqwou) |
| 130 | Design round 102: moved times tinted green to red by how far they moved (John) | main | P2 | Built (design round 102, branch claude/project-thread-fzqwou) |
| 131 | Design round 103: sample flights for every route out of Dallas, varied delays and early arrivals (John) | main | P2 | Built (design round 103, branch claude/project-thread-fzqwou) |
| 132 | Design round 104: seats inside leg dots, no Likely delays pill, seat chip stays beside the times (John) | main | P2 | Built (design round 104, branch claude/project-thread-fzqwou) |
| 133 | Design round 105: nonstops always make the routes shown (John) | main | P2 | Built (design round 105, branch claude/project-thread-fzqwou) |
| 134 | Design round 106: moved times stay on one line, no status banner on the route card (John) | main | P2 | Built (design round 106, branch claude/project-thread-fzqwou) |
| 135 | Design round 107: home drawer fits with no scroll, Report a load card slimmer, globe zoomed in to 2.4 (John) | main | P2 | Built (design round 107, branch claude/project-thread-fzqwou) |
| 136 | Design round 108: both times in each leg box, canceled leg times struck, top times grey not struck (John) | main | P2 | Built (design round 108, branch claude/project-thread-fzqwou) |
| 137 | Design round 109: no idle sway, Report a load drops in from the top, results open at Now, no all-routes overview on the globe (John) | main | P2 | Built (design round 109, branch claude/project-thread-fzqwou) |
| 138 | Design round 110: dismissable Report a load banner, live connection times with Missed flag, one leg box layout, no map diamonds, back lands on Now, one duration format (John) | main | P2 | Built (design round 110, branch claude/project-thread-fzqwou) |
| 139 | Design round 111: Now line only today, corner X on the banner, nonstop times once, diverted TBD arrival, detail on its own line, chip then status pill, Not flyable for a canceled leg (John) | main | P2 | Built (design round 111, branch claude/project-thread-fzqwou) |
| 140 | Design round 112: no Find Routes on My Trips, your requests only for flights still to leave, area pill checked on To (John) | main | P2 | Built (design round 112, branch claude/project-thread-fzqwou) |
| 141 | Design round 113: premium pass, Inter type scale, tabular times, soft card shadows, staggered results, spring press, impact and success haptics (John) | main | P2 | Built (design round 113, branch claude/project-thread-fzqwou) |
| 142 | Design round 114: Boarding pass look (serif titles, DM Sans, DM Mono times, navy ticket stub and torn edge on the route card) (John picked C) | main | P2 | Built (design round 114, branch claude/project-thread-fzqwou) |
| 143 | Design round 115: saved routes in My Trips as boarding passes (navy stub, torn edge, mono flight numbers) (John) | main | P2 | Built (design round 115, branch claude/project-thread-fzqwou) |
| 144 | Design round 116: roomier route map (capped panel, folded Key chip, labels kept clear of the drawer and each other), "change airlines to XX", clock-true sample statuses (John) | main | P2 | Built (design round 116, branch claude/project-thread-fzqwou) |
| 145 | Design round 117: Departure board look (dark only, amber accent, Big Shoulders codes, JetBrains Mono times, Manrope text, flat board panels) replacing the Boarding pass (John picked A) | main | P2 | Built (design round 117, branch claude/project-thread-fzqwou) |
| 146 | Design round 118: light Departure board that follows the phone setting (John) | main | P2 | Built (design round 118, branch claude/project-thread-fzqwou) |
| 147 | Design round 119: mini route line for markets on result cards (DFW ●──●──● LAX, stops above their dots) (John) | main | P2 | Built (design round 119, branch claude/project-thread-fzqwou) |
| 148 | Design round 120: Clean look (Geist, Geist Mono, white floating cards, navy accent, dot seat chances), light and dark, replacing the Departure board; mini route line kept (John picked B) | main | P2 | Built (design round 120, branch claude/project-thread-fzqwou) |
| 149 | Design round 121: subtle boarding pass perforation with edge notches on result rows, the route card and My Trips (John) | main | P2 | Built (design round 121, branch claude/project-thread-fzqwou) |
| 150 | Design round 122: route view bar on one line (back chevron, market never wraps, compact pager), two-row route card header, tighter spacing so a one-stop route fits, mini route stops evenly spaced (John) | main | P2 | Built (design round 122, branch claude/project-thread-fzqwou) |
| 151 | Design round 123: no middle dots between text in the app; items set apart by space, stacked lines, commas or parentheses (John) | main | P2 | Built (design round 123, branch claude/project-thread-fzqwou) |
| 152 | Design round 124: thin dividers between items, "No Estimate", stop count stacked over trip length, seat age labels hidden for now, "Unavailable" for a route with a canceled leg (John) | main | P2 | Built (design round 124, branch claude/project-thread-fzqwou) |
| 153 | Design round 125: saving a route tears a little ticket off and drops it into My Trips (John) | main | P2 | Built (design round 125, branch claude/project-thread-fzqwou) |
| 154 | Design round 126: Save tears the route card header off along its perforation into My Trips; plain-language Map key; seat circle hint on the route card (John) | main | P2 | Built (design round 126, branch claude/project-thread-fzqwou) |
| 155 | Design round 127: the save tear peels the header back and rips it left to right along the perforation (John) | main | P2 | Built (design round 127, branch claude/project-thread-fzqwou) |
| 156 | Design round 128: the save tear folds the header hard back, holds, then rips along the fold (John) | main | P2 | Built (design round 128, branch claude/project-thread-fzqwou) |
| 157 | Design round 129: the whole route card bends back in 3D at the perforation and tears down the crease; "Arrive at DFW by 2:40 PM" beside Leave now (John) | main | P2 | Built (design round 129, branch claude/project-thread-fzqwou) |
| 158 | Design round 130: the torn top curls back on an exponential curve (flat at the perforation, rolling harder toward the edge), rips while curled and flies curled (John) | main | P2 | Built (design round 130, branch claude/project-thread-fzqwou) |
| 159 | Design round 131: the stub is pulled toward you (curls out of the screen) and tears off on a diagonal from the right notch, the card tugging back (John) | main | P2 | Built (design round 131, branch claude/project-thread-fzqwou) |
| 160 | Design round 132: closer home map, smaller home pin saying "Dallas, TX", no seat circle explainer, flight legs as two ends with airport pills, route bar as airport pills, Likely pill above the times, airline color marks, and the save tear as real bent paper (John) | main | P2 | Built (design round 132, branch claude/project-thread-fzqwou) |
| 161 | Design round 133: real airline logos from Logo.dev behind a build key (tails as fallback, credit in Settings); swipe left on the perforation to tear the stub off and save (John) | main | P2 | Built (design round 133, branch claude/project-thread-fzqwou) |
| 162 | Design round 134: swipe to save on a native pan; logos bigger with no tile (theme=dark on dark); home pin back to codes; route bar centered with route dots and swipe to flip (John) | main | P2 | Built (design round 134, branch claude/project-thread-fzqwou) |
| 163 | Design round 135: swipe tear splits down the middle of the dashed perforation; ragged dull-knife edge with fuzzy rim and paper fibres (John) | main | P2 | Built (design round 135, branch claude/project-thread-fzqwou) |
| 164 | Design round 136: Delayed pill over the route line, At risk above the connection centered, airline code on chips, car on Leave now, flat stub tear on the dashes, route paging arrows, card swipe and one-time nudge, one text color rule (John) | main | P2 | Built (design round 136, branch claude/project-thread-fzqwou) |
| 165 | Design round 137: map key labels every line when folded ("Likely seat, reported"), and opened explains the marks drawn now (leave, connect, going, home, weather badges) (John) | main | P2 | Built (design round 137, branch claude/project-thread-fzqwou) |
| 166 | Design round 138: aircraft type on flight boxes and the flight sheet, no "~" or "open" in seat words, tear only from a grab tab at the right notch with a firmer pull, a start tap and Saved/Undo, pickers leave out the other end's area (John) | main | P2 | Built (design round 138, branch claude/project-thread-fzqwou) |
| 167 | Design round 139: boarding blue accent (#1c5fd4 / #7aa7ff), one look per button kind (filled, tint, link), accent off decor, map marks and mini route in ink (John picked B) | main | P2 | Built (design round 139, branch claude/project-thread-fzqwou) |
| 168 | Design round 140: each leg colored on the route line with its seat numbers above it, stop codes under the dots, no chance words anywhere, edge bar dropped, map key by seat counts (John) | main | P2 | Built (design round 140, branch claude/project-thread-fzqwou) |
| 169 | Design round 141: stops and trip length move up beside the times so the route line spans the card at any stop count; no Unavailable word on canceled routes (John) | main | P2 | Built (design round 141, branch claude/project-thread-fzqwou) |
| 170 | Design round 142: stops and trip length on their own one-line row under the times (fixes round 141 squeeze), no dash over canceled legs (John) | main | P1 | Built (design round 142, branch claude/project-thread-fzqwou) |
| 171 | Design round 143: canceled leg red with an X on the route line, At risk on top of its stop, aircraft under each flight chip, map key canceled row (John) | main | P2 | Built (design round 143, branch claude/project-thread-fzqwou) |
| 172 | Design round 144: drop the canceled tag on result cards; the red X on the route line says it (John) | main | P2 | Built (design round 144, branch claude/project-thread-fzqwou) |
| 173 | Design round 145: each leg's airline, flight number and aircraft under its own stretch of the route line, chip row removed (John) | main | P2 | Built (design round 145, branch claude/project-thread-fzqwou) |
| 174 | Design round 146: delay and diversion pills centred over their own leg above the seats, bigger text, taller cards, saved cards get the route line (John) | main | P2 | Built (design round 146, branch claude/project-thread-fzqwou) |
| 175 | Design round 147: tiny seat icon over open seats and person icon over people listed on each leg, explained in the map key (John) | main | P2 | Built (design round 147, branch claude/project-thread-fzqwou) |
| 176 | Design round 148: Delayed pill under the route line, right above its flight number (John) | main | P2 | Built (design round 148, branch claude/project-thread-fzqwou) |
| 177 | Design round 149: durations always "Xh Ym"; stops line reads stops, trip time, then "35m connection at MIA" last (John) | main | P2 | Built (design round 149, branch claude/project-thread-fzqwou) |
| 178 | Design round 150: clearer result ticket edge in light and dark, more space between tickets (John) | main | P2 | Built (design round 150, branch claude/project-thread-fzqwou) |
| 179 | Design round 151: Save and swipe-to-tear on the result tickets, off the opened route; Canceled pill over the X (John) | main | P2 | Built (design round 151, branch claude/project-thread-fzqwou) |
| 180 | Design round 152: canceled tickets fade to gray with a dashed gray edge; red edge stays for full routes (John) | main | P2 | Built (design round 152, branch claude/project-thread-fzqwou) |
| 181 | Design round 153: canceled tickets get a solid gray edge at the normal weight, no dashes (John) | main | P2 | Built (design round 153, branch claude/project-thread-fzqwou) |
| 182 | Design round 154: aircraft type stacked under the flight on the opened route; tickets and saved cards show airline and flight number only (John) | main | P2 | Built (design round 154, branch claude/project-thread-fzqwou) |
| 183 | Design round 155: flight and aircraft stack centred under the route line on the opened route (John) | main | P2 | Built (design round 155, branch claude/project-thread-fzqwou) |
| 184 | Design round 156: logo-only tickets with a tap-to-peek window, plain solid map lines with no key or arrows, dash for no seat reading, sky cyan Departed/Arrived pills (John) | main | P2 | Built (design round 156, branch claude/project-thread-fzqwou) |
| 185 | Design round 157: airline logo above the delay pill under each leg; delays read "25m late" everywhere (John) | main | P2 | Built (design round 157, branch claude/project-thread-fzqwou) |
| 186 | Design round 158: opened route shows logo only with tap-or-hold window; ticket logos sit just under the line; no delay line under Leave By (John) | main | P2 | Built (design round 158, branch claude/project-thread-fzqwou) |
| 187 | Design round 159: one layout for every leg box, no "Continuing to", boarding wording on Leave By, walk to gate at the airport (John) | main | P2 | Built (design round 159, branch claude/project-thread-fzqwou) |
| 188 | Design round 160: no sharing-loads line, centered area notes, canceled nonstop red edge and wash, connections left normal (John) | main | P2 | Built (design round 160, branch claude/project-thread-fzqwou) |
| 189 | Design round 161: logos clear the canceled X, struck canceled nonstop time, round logo badges, state in area notes, no red edge for full, no late pills on tickets, seat icon over dash (John) | main | P2 | Built (design round 161, branch claude/project-thread-fzqwou) |
| 190 | Design round 162: boarding 40m before domestic, 50m before international or widebody (John) | main | P2 | Built (design round 162, branch claude/project-thread-fzqwou) |
| 191 | Design round 163: shared card look on list screens, airport picker as grouped card rows with code pills and city search, logbook highlight rows (John) | main | P2 | Built (design round 163, branch claude/project-thread-fzqwou) |
| 192 | Design round 164: request rows lead with the airline badge, answers as a seat-colored count pill, round status pills (John) | main | P2 | Built (design round 164, branch claude/project-thread-fzqwou) |
| 193 | Design round 165: sheets pass: Report Load icons, tinted tier box and blue steppers; Add flight tiles; Departures board as a card with badges and count pills; segmented Max stops (John) | main | P2 | Built (design round 165, branch claude/project-thread-fzqwou) |
| 194 | Design round 166: icon tiles on Profile rows, filled tab icons, carded date picker, corner-bracket scanner frame (John) | main | P2 | Built (design round 166, branch claude/project-thread-fzqwou) |
| 195 | Design round 167: Requests tab with badge, oldest asks first, ask age on its own, swipe and multiselect delete for saved routes, 24h auto-clear, My Trips section headers (John) | main | P2 | Built (design round 167, branch claude/project-thread-fzqwou) |
| 196 | Merge App Store branch into design rounds so the launch intro and accounts show in Expo Go | Done (round 168) |
| 197 | Native-thread launch exit; Leave By directions as a filled capsule with drive time | Done (round 169) |
| 198 | Curved map route lines (sideways bow per leg); card line curves mocked up | Done (round 170) |
| 199 | Route lines flow gently (map lean through stops, card 2.5pt wave) instead of arching | Reverted in round 172 |
| 200 | Route lines back to straight on map and cards (curves dropped) | Done, round 172 |
| 201 | Appearance setting: Light, Dark, System (default System), saved, whole app follows | Done, round 173 |
| 202 | Filters: time of day, airports to avoid, only answered loads, airline picks, US airlines only | Done, round 174 |
| 203 | Airport summary on hold: transit, hours, rental cars (12 airports checked Nov 7) | Done, round 174 |
| 204 | Profile tab becomes Settings (cog), regrouped | Done, round 174 |
| 205 | Departed pill bottom left, Arrived bottom right on each flight card of the opened route (round 175, John) | Done |
| 206 | Membership plans picked from the Search tab, changeable in Settings (round 176 demo) | Done |
| 207 | Free and Pay as you go: seats hidden until a route is requested for a credit; loads land in My Trips (round 176 demo) | Done |
| 208 | Credits chip and sheet; answering loads earns credits (round 176 demo) | Done |
| 209 | Buying credits on Pay as you go, real plans and server-side credits | Later |
| 210 | Credits chip reads "N credits" (round 177, John) | Done |
| 211 | Results day stepper becomes a labeled row of day buttons (round 177, John) | Done |
| 212 | Appearance stops setting the phone-level override; launch clears an old one (round 178, map and intro fix) | Done |
| 213 | Arrows at both ends of the day buttons row step a day; dim at the ends (round 179) | Done |
| 214 | Day row shows whole buttons only, sized to fit between the arrows (round 180) | Done |
| 215 | Yaoom sound when a request is answered, Sound effects switch in Settings (round 181) | Done |
| 216 | Changing days keeps the last day dimmed in place while the next loads; day row no longer rebuilt (round 181) | Done |
| 217 | Yaoom loads at launch, plays reliably, Sound effects switch plays a preview (round 182) | Done |
| 218 | Yaoom plays from a built-in data URI on iPhone (update files have no extension), Settings says if it fails (round 183) | Done |
| 219 | Design round in About, always-on Sound check line, yaoom plays on silent with a haptic (round 184) | Done |
| 220 | Long yaoooooom (2.4 s, held "ooo"); Sound check only on failure (round 185) | Done |
| 221 | Yoooom: no "a", autotuned ooo (round 186) | Done |
| 222 | More autotune on the yoooom (round 187) | Done |
| 223 | CLAUDE.md guide for two builders; Expo Go publishes every branch (round 188) | Done |
| 224 | Load requests: 1 credit per leg, quick request on each leg, Request All Legs with its cost (round 189) | Done |
| 225 | Request loads from the pass: checked credit box on each leg, request button pinned above the tab bar (round 190) | Done |
| 226 | Departed and Arrived pills over the route line on the opened route; note centred over the request button (round 191) | Done |
| 227 | Leg pills follow the clock and each other; no load requests for canceled, departed or arrived legs; "14 credits remaining"; no Seats are hidden line on results (round 192) | Done |
| 228 | Every Leave By card shows "Arrive at ... to begin boarding", not just Leave now (round 193) | Done |
| 229 | Fart sound for answered requests; requested routes grouped in My Trips; no Departing line, route count beside Leaving from (round 194) | Done |
| 230 | Real fart then a separate moan; delete your requests (swipe, Select, Undo); route count and full count as pills (round 195) | Done |
| 231 | Report banner without "Pick yours from the board"; Departed and Arrived pill beside the ticket times (round 196) | Done |
| 232 | Fart and moan removed; three soft chimes: request answered, request sent, Leave now (round 197) | Done |
| 233 | Animations that mean something; one corner radius (14) everywhere; font pick waiting on OK to add a package (round 198) | Done |
| 234 | Manrope for all text (times stay Geist Mono); canceled leg on the map: red line, X at its middle, red Canceled pill (round 199) | Done |
| 235 | Sora for all text and titles, replacing Manrope (times stay Geist Mono) (round 200) | Done |
| 236 | Routes never connect through the origin's or destination's area (DAL and DFW count as Dallas), even with the area pill off; sample MIA to DAL return added | Done |
| 238 | Departed/Arrived pill next to Save; Arrived graphite, Departed cyan; arrived tickets grayed out (round 201) | Done |
| 239 | Pills and Save line up with the new (late) times; At risk gold and lower on 1-stop routes; area callout shows codes only; Filters matches Search (round 202) | Done |
| 240 | Bold red bar through canceled times; Now line is a solid capsule on a thick rule (round 203) | Done |
| 241 | Now line in the picked-day blue, rule a smidge thinner; no white circle behind the map's canceled X (round 204) | Done |
| 242 | Map canceled X in a small light red circle like the cards; no line over Request Loads or under Leave by and Leave now (round 205) | Done |
| 243 | Clean pass: cut helper and footer lines across Settings, Profile, Filters and empty states; quieter caption weight, tighter headings (round 206) | Done |
| 244 | First-party calm: neutral grays, no outline on grouped cards, lighter ticket edge, no grouping boxes (banner, empty states, icon tiles), Search tab is Home (round 207) | Done |
| 245 | Rename to Jaunt: lowercase jaunt wordmark with the contrail t (header, welcome), tall t app icon, new launch intro, in-app text and permission prompts say Jaunt | Done |
| 246 | Departed pill in boarding blue; Jaunt plane and contrail in place of the arrow in the results title (round 208) | Done |
| 247 | Route mark level (horizontal contrail) and used on every route between airport codes (round 209) | Done |
| 248 | Route mark never wraps apart from its codes, shorter trail, centred on the capitals (round 210) | Done |
| 249 | Liquid Glass on the boxes that stay (tab bar, panel, bars, cards); fewer boxes in the status, delays and credits sheets (round 211) | Done |
| 250 | No flight time pills on the route map; Canceled pill stays (round 212) | Done |
| 251 | Light mode Home: wordmark redraws dark, light map at night, soft map labels, even glass sheet with no seam above the tab bar (round 213) | Done |
| 252 | Airport picker: plain rows, airport name over city, Recent and All airports headings, blue codes, centered header with grabber (round 214) | Done |
| 253 | Results page: only the picked day filled, plain back arrow and Filters, no lines or glass band over the results, connection time on every route with a stop, hairline ticket edges, Jayden's no-backtracking rule brought in (round 215) | Done |
| 254 | Requests tab: light Answer pill, plain rows (no card or heading), flight day and time with when it was asked on one line, no anonymous footer (round 216) | Done |
| 255 | Request rows: canceled asks keep their day and time with the Canceled pill, answered asks show the seat count over the Answered pill with no answered time, flight and market on one line (round 217) | Done |
| 256 | Opened route: no long-drive guesses on Leave by, no credit box or second length on nonstops, no box in the ticket, plain codes, small seat dash, no line over Request Loads (round 218) | Done |
| 257 | Leave by on one line (shorter copy, never wraps beside the buttons); results tickets by destination: muted stripe on the left edge and faint tint under the perforation (round 219) | Done |
| 258 | Destination stripe taken back off tickets; soft paper tear sound when a saved ticket tears (round 220) | Done |
| 259 | Results tickets: paper grain, warmer stub, and a hairline landmark sketch per airport (state outline for others) that draws in once (round 221) | Done; sketches taken off in round 222 |
| 260 | Landmark sketches off the tickets; grain and warmer stub stay (round 222) | Done |
| 261 | One plane and trail loader everywhere something loads (round 223) | Done |
| 262 | From and To by country, state and city, with a gentle curved preview of the lines (round 224) | Done |
| 263 | Map route lines gently curved everywhere; From and To pickers go country then city, no states, with flags and one page per country (round 225) | Done |
| 264 | Build code (the commit's first 7 characters) beside the wordmark on Home and in Profile, so John and Jayden can tell they're on the same update (Dec 10) | Done |
| 265 | Version on Home reads v0.01, v0.02 and up (one step per published update) instead of the commit code; Expo Go update names start with it too (Dec 10) | Done |
| 266 | Flight network from one real week of schedules (Mar 8 to 14, 2027 report, Jayden): 3,824 airports, 49,041 airport pairs, every pair kept with at most 4 flights a day, repeated every week of the year; search reads it in place of the made-up sample (seats stay sample); 80 more airlines get names and Logo.dev logos; search skips connections that can't reach the destination and stops adding stops once 30 routes are found (Dec 18) | Done |

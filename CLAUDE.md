# Jaunt (repo name: OutBound)

An iOS/Android app for airline employees who fly standby (nonrev): find routes home or out, see seat availability, and check real-time flight status, airport delays and weather. Personal/friends project, iPhone first. Renamed from OutBound to Jaunt on 2026-11-14; the Expo project, bundle IDs and repo keep the old name.

Two people build it now: John (owner) and a friend, each working with their own Claude. Read this whole file before you change anything. Expo-specific rules are in `AGENTS.md` (imported at the end).

## Working together (read first)

1. **Start from the latest main, every time.** `git fetch origin main && git checkout -b <your-branch> origin/main`. If you're continuing your own branch, `git pull origin main` into it before you start.
2. **One branch per person per piece of work.** Never push to someone else's branch. Branch names start with `claude/` (or your own prefix) and say what the work is.
3. **Open a PR for every change. John merges.** Don't merge your own PR, don't push to `main` directly, and don't approve PRs on John's behalf.
4. **Keep PRs small and merge often.** One screen or one idea per PR, so main stays current for whoever works next. A PR that sits for days will conflict.
5. **Don't leave work unmerged at the end of a session.** Push it and open the PR, and tell John it's waiting on him to merge. Work that only lives on your machine or branch is invisible to the other person.
6. **Check open PRs before you touch a screen.** `gh pr list` (or the GitHub PR page). If the other person has an open PR on a file or screen, work on something else, or ask John to merge theirs first.
7. **Before you push:** `npx tsc --noEmit`, `npx jest`, and `npx expo export --platform ios` must all pass. Never skip, delete or weaken a test to get green; rewrite a test only when John asked for the behavior it checks to change.
8. **Write down decisions.** New rules John gives go in `design/DECISIONS.md` (newest dated rule wins). Finished work gets a row in `design/BACKLOG.md`.

### Seeing your work on a phone

Every push to `main` or any other branch publishes to Expo Go through the "Publish to Expo Go" GitHub Action (EAS Update, Expo account `outboundapp`). In Expo Go: sign in, Projects > outbound, pick the branch with your branch's name, tap the newest update. You need to be a member of the Expo organization (John invites).

## Stack

- Expo SDK 58, React Native, TypeScript, Expo Router (`src/app/`). Expo Go only: no native code that Expo Go doesn't bundle, no Reanimated (use React Native's `Animated`), and always respect Reduce Motion.
- Tests: Jest (`jest-expo`). Prettier: `npx prettier --single-quote --print-width 130 --bracket-same-line --write <files>`.
- Supabase: Edge Functions in `supabase/functions/` (FAA status, weather, radar, flight status, schedules are live). Still pending: `live-drive-time` needs Apple Maps keys (John's Apple Developer step); aircraft type needs a new schedule column pushed to Supabase; accounts (airline-email sign up/login) are built but stay off until App Store submit time.
- Secrets live only in GitHub repository secrets (`EXPO_TOKEN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `LOGO_DEV_KEY`). Never put a key in code or git.
- Don't add a package John didn't ask for. If one is needed, ask him first.
- Never call `Appearance.setColorScheme` with light or dark; it broke the map and launch animation once.

## John's design rules

Full history in `design/DECISIONS.md`; these are the ones that come up most.

**Look**

- Lead with what matters now. Keep header rows uncrowded. Pills and containers over long rows of text.
- Text: read text black, secondary text gray. **Blue (boarding blue) only for tappable things**, plus the current route dot and the picked card outline. **Amber means "you"** (your airports, your stuff).
- Buttons must look like buttons, not tappable words. One filled main button style, one light tint for secondary.
- Consistent formats and font sizes everywhere. Cards can be taller and text bigger if it helps.
- One font family (round 200, John picked Sora): Sora for all text and titles, Geist Mono only for times, flight numbers and other figures that must line up. The Jaunt wordmark is a drawing, not text: use `JauntWordmark` (`src/brand/`), never type the name in a brand font. Weights come from `src/theme/fonts.ts`; don't add another family. Manrope (round 199) was dropped because it looked almost the same as Geist.
- Animations must mean something (round 198): they show what just changed or where something went, never decoration. Use `src/ui/motion.ts` (useChangePop, useCountRoll, glideNextLayout) or `Pop`. Never on first show, sway toned down, transitions glide not cut, and Reduce Motion means fade only, nothing moves.
- One loader everywhere (round 223, John: "streamline the animation of the T across the app... For anything loading"): `TrailLoader` (`src/ui/TrailLoader.tsx`), the wordmark's t with the plane drawing its contrail crossbar, then taking off. Never use `ActivityIndicator` or another spinner (a test checks). Pass `size`; `color` on filled buttons; `decorative` when words beside it already say what's loading. `Button` takes `busy`. Pictures come from design/assets/make-loader.py.
- One corner radius everywhere (round 198): `radius.all` (14) for every card, ticket, leg box, button, field, sheet, banner, popup, tile and checkbox, nested ones too. Only pills (`radius.pill`) and circles (logo badges, dots, round icons) stay fully round. No other radius numbers.
- Sounds are subtle and only on key moments (round 197): a soft two-note chime when your load request is answered, one light tap when a request goes out, and a three-note falling chime when Leave by turns to Leave now on screen. Nothing jokey, nothing on ordinary taps. All behind Settings > Display > Sound effects. New sounds are original (design/chimes-synth.py), mixed quiet.
- **No middle dots (·) anywhere.** No "~" on estimates. Don't use the word "open".
- No "follow the rules for sharing loads" footer.
- Results tickets keep a plain faint paper grain and nothing else (round 222, John: "Keep the grain"). No destination colors or stripes (taken back in round 220) and no landmark sketches or other destination art (taken back in round 222).

**Times and status**

- New time big; old time small and struck through, only in the header.
- Time colors by lateness: green early, neutral on time, then yellow, orange, red as it gets later.
- Durations always `5h 0m` style.
- Departed pills are solid boarding blue with white words (round 208, John asked), Arrived pills are graphite (round 201). On a results ticket the pill sits just left of Save at the top right, on the same line as the new times (a moved ticket's struck schedule sits above that line, round 202), so pills line up down the list whatever the times' length. A ticket whose flight has arrived is grayed out: its times, stops and route line fade, the pill and Save stay full strength. In the opened route, each leg keeps its own pill over its route line.
- Anywhere a route shows between airport codes, the Jaunt plane and a level contrail sit between them, not an arrow (round 208; level and everywhere since round 209): the results title, the open route's bar, saved routes, requests, My Trips route headings, the logbook and sheet subtitles. Use `RouteText` or `trails()` from src/ui/TrailMark.tsx, which tint assets/images/trail-mark.png boarding blue, size it to the text and keep VoiceOver reading "DAL to LAX". Code, mark, code never wrap apart (no-break joins, round 210), the trail is shorter than the logo's, and the mark sits on the middle of the codes' capitals. The logo and wordmark keep their slanted contrail t. System alerts can't show pictures, so they keep the arrow.
- Requests (round 216): plain rows (`ListGroup plain`), a soft Answer `PillButton`, and every request names its day (`departDay`: Today, Tomorrow, Tue, Nov 17) with when it was asked on the same line.
- Request rows (round 217): a canceled ask keeps its normal day and time (`liveRequestDetail` returns null for canceled); answered asks show no answered time and put `SeatCountPill` over the Answered badge; the title is `numberOfLines={1}` with `adjustsFontSizeToFit` so flight and market never wrap.
- Opened route (round 218): `MAX_ESTIMATE_KM` (100) caps the rough Leave by guess (live drive times keep `MAX_DRIVE_KM`); nonstops show no `LegCreditCheck` and no `leg-length`; the leg box has no fill and codes no bubble; an unreported leg shows `dotPlain` (seat icon over a dash); `RequestLoadsBar` has no top line.
- Round 219: Leave by titles are short and the inline line is `numberOfLines={1}` + `adjustsFontSizeToFit` (min 0.85). The round 219 destination stripe was removed in round 220 (John didn't like it).
- Sounds (round 220): `tear` joins the chimes (design/tear-synth.py, data URI in soundData.ts); it plays from `SaveRouteButton` when a save tears and from `TearSwipe` on a committed swipe, only when Settings > Sound effects is on.
- Ticket paper (round 221, trimmed in 222): `TicketPaper.tsx` draws a results ticket's grain; ResultRow adds the warmer stub (`ticketStub`) from the perforation's onLayout. The landmark sketches and their draw-in were removed in round 222 (John: "Get rid of the backgrounds on the tickets I don't like it", "The landmark work"). Don't bring destination art back unasked.
- Results page (round 215): only the picked day is filled; Back (arrow only), Filters, day arrows and credits are `tone="plain"` blue with no tint; the sheet is solid page color when it holds results or a route; every route with a stop shows its tightest connection; ticket edges are a hairline.
- Airport picker (round 214): plain rows (no card), the airport's own name (`airportName`) over the city and state, blue mono codes with no bubble, headed sections (Your airports, All airports; Recent removed in round 226), and the centered `SheetHeader` with a grabber.
- Places in From and To (round 224; round 225 dropped states, round 226 brought them back for the United States only, John: "when I click the United States I want the option to select it or expand further into states.. select a state or expand further into specific cities"): All airports lists countries (`src/search/places.ts`) with their flag, name and airport count on one line, the US first. A country opens to one page: a row with its flag and name ("🇪🇸 Spain", never "Anywhere in X", round 226) that picks the whole country, then its cities and airports A to Z; the US lists its states instead, and a state opens the same way ("Texas" with a pin, then its cities). A city with more than one airport gets an "All Dallas airports" row with its airports right under it. A one-airport place picks that airport. Picking a place searches all its airports (`PlaceRef` on `SearchRequest.originGroup`/`destinationGroup`); a place search never connects through another airport in the same place. The card shows the place's name big (shrinks, never wraps) and its codes under it. No Recent section (round 226).
- Country map in the pickers (round 226): a Map pill beside the search shows `CountryPickerMap` (src/map), a flat world map where countries you can pick are a light blue wash with airport dots and the picked one solid blue; a tap shows Choose X and See Cities/See States under it. It loads lazily, so tests that open it mock `@/map`.
- Glass where a box stays (round 211, John: "Less containers where you think it's necessary. More glassy look where containers exist"): use `Glass` / `GlassBackdrop` from src/ui/Glass.tsx, which draw iOS Liquid Glass (expo-glass-effect) when the phone has it, a see-through card without it, and a solid card with Reduce Transparency on. Tickets stay solid paper (their torn edges need it), and pills and buttons keep their own fills. Glass bars get a neutral veil so they read as one even gray, and boxes on a glass sheet use `useGlassWell()` (round 213). A Skia `<Canvas>` drawn in theme colors must be keyed on those colors, or it keeps the first scheme's colors (round 213).
- Boarding time = departure minus 40 min domestic, minus 50 min international or widebody.

**Availability**

- Just color and seat numbers. **No chance words**: no Likely, Long shot, Easy, Maybe, Unavailable. Let the user decide.
- Each leg of the route line is colored by its seats, with that leg's numbers (like 40/2) and tiny seat and person icons above it. Stop codes under the dots. Unreported seats show `-`, not 0.

**Routes and map**

- **Route lines on the map are gentle curves everywhere** (round 225, John: "Curves there too", after "I don't like straight lines.." and a hub map in round 224). Every leg bows a little to the side toward the nearer pole (`BOW` = 6% of the leg in `src/map/arcs.ts`), like an airline route map; never a big swoop. The home preview before a search uses the same curve with less lift (`PREVIEW.lift`): thin boarding-blue lines, a small dot at each airport, at most `PREVIEW_MAX` (8) lines spread across a picked place (`src/map/previewLines.ts`). The route line on cards and tickets stays a straight schematic.
- Map: no key or legend, no dotted lines, no direction arrows. Plain gently curved lines in seat colors. A canceled leg (round 199) is a red line with a small X at its middle (in a small light red circle with a red ring, like the cards' X, round 205) and a red Canceled pill just above the X; on a connection only that leg changes. No flight time pills on the map (round 212, John: "Remove the block time on the route map").
- Results header (round 202): a searched area shows as a plane icon and its airport codes only, no city words, so it stays on one line beside the route count pills. Filters is the same pill capsule as Search.
- A canceled flight's time is crossed out by a bold red bar (StrikeOver, 2.5pt, round 203), not text's hairline strike-through. A moved (late) time's struck schedule keeps the normal thin strike.
- The Now line in today's results is a solid boarding-blue capsule (white words) on a 1.5pt blue rule, the same blue as the picked day, so it stands out while scrolling (rounds 203 and 204; John asked for blue here, the one non-tappable use).
- No commentary lines (round 205): the Request Loads bar shows a line over its button only when credits run short; Leave by and Leave now show just the time (VoiceOver still hears the arrive-by line).
- Not too descriptive (round 206): no footers that explain a setting, no helper lines under filters, short empty states. Keep attributions, the independence line, privacy and error lines. Captions (textStyles.small) are regular weight; headings track -0.3.
- Fewer containers (round 207): neutral grays (page #f5f5f7), no outline on grouped cards in light mode, plain icons with no tinted tiles or circles, no box around banners or empty states. Keep a container only when it does a job (a ticket, a tappable leg, Leave By, the main button, the canceled nonstop card, count pills, area code chips). The first tab is Home (house icon).
- Route line spans the full card width, an even share per leg for 0 to 3 stops. Canceled leg: red line with an X and a small red Canceled pill. At risk pill is gold (its own color, not the violet of delays or the amber of "you", round 202) and sits on the connecting stop, just over its dot on a 1-stop route. Late pills only on opened route or flight details, not on result tickets; Diverted stays on tickets.
- Stops line under the times: `2 stops | 11h 30m | 35m connection at MIA`.
- Each flight leg is its own tappable box.

**Results and saving**

- Result tickets: clear borders, airline logo only (round badge; tap or hold for flight number and aircraft). Canceled nonstop: red border, light red tint, struck time. No red border just for a full flight.
- Saving lives on result tickets: bookmark top right, or swipe left to tear and save (Undo bar after). The route card has no Save.
- Departure and arrival can't be the same area (Dallas = DAL + DFW).
- Requests tab (was Feed): oldest first, red count badge on the tab. Requests and saved routes clear 24 hours after landing.

**Settled "no"s** (don't bring these back)

- Art on boarding passes: scrapped.
- Airport message board: not until accounts are switched on (needs report, block and rules for posts).

**Hard rules**

- No scraping airline websites or employee portals.
- Airline logos come only from Logo.dev with the publishable key from `LOGO_DEV_KEY`; keep the Logo.dev credit in Settings.
- Membership is a demo only: no real payments.

**Brand**

- The app is Jaunt. Wordmark: lowercase "jaunt" with the t's crossbar as a contrail rising into a small plane (`src/brand/jauntMark.ts`, made by `design/assets/make-jaunt.py`; don't hand-edit). App icon: white tall t with the contrail and plane on boarding blue. The launch intro draws the same wordmark.

## Agent team

`.claude/agents/` has five specialists (spec-keeper, globe-porter, live-ops, qa-runner, design-critic). Use them when they help: spec-keeper checks a task against `design/DECISIONS.md`, qa-runner runs the checks, design-critic reviews UI changes. `design/DECISIONS.md` is the source of truth and only John changes its rules. Product questions for John go in `design/QUESTIONS.md`. The large reference prototype is `reference/globe-prototype-v9.1.html` (Grep it, don't read it whole).

@AGENTS.md

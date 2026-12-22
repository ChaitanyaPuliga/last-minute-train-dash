# Last-Minute Train Dash: Tatkal Nightmare

**A playable complaint for LARPATHON 2026 — built 22 December 2026.**

Tatkal booking at 11:59 PM is a hostage negotiation with a website. Even if you win a seat, you still
have to survive a crowded junction where half the trains are look-alikes and the PA keeps moving the
goalposts. This game turns that two-part nightly ordeal into two short, fair, cross-checkable acts.

**Play now:** <https://chaitanyapuliga.github.io/last-minute-train-dash/> (single self-contained
`index.html`, works on desktop and phones, ~3 minutes per run).

[![Watch the 84-second demo](demo/poster.png)](demo/last-minute-train-dash-demo.mp4)

**Demo video (84.5 s, under the 90 s limit):**
[`demo/last-minute-train-dash-demo.mp4`](demo/last-minute-train-dash-demo.mp4) — real gameplay
captured from the deployed build, with burned-in captions and an original synth bed. The run shown
finishes with a Confirmed Pass: **1452 / 1566 — Tatkal Legend**.

![Title screen](docs/screenshots/title-desktop.png)

## The real problem

- **Act 1 — Tatkal Nightmare** (the hostile booking portal): seats disappear while you read, trap
  berths hide behind a green "Available", CAPTCHA characters look alike, insurance quietly re-adds
  itself, extra charges reappear at payment, the payment freezes at 99%, and four SMS bubbles
  compete for your one real OTP.
- **Act 2 — Junction Deduction** (the calmer station): your booking succeeds but the junction is
  chaos. Five platforms, look-alike trains, missing name boards, a noisy PA, and a real platform
  swap force you to cross-check train number, direction, coach order and the latest announcement
  before boarding coach `S4`.

## How to play

1. **Beat the booking portal.** Pick a confirmed berth in coach `S4` (look for the berth label, not
   just the green), solve the CAPTCHA, dodge the pre-ticked insurance, uncheck every re-added
   extra, choose a payment method, and read the bank SMS for the real sender, purpose and amount
   before the OTP timer runs out. Every deliberate input keeps the session alive; sitting still
   for 18 seconds expires it.
2. **Cross the junction.** Use the stairs at either end of the platform to switch between five
   platforms. Watch the PA ticker and platform boards — `12728 Godavari Exp` to `VISAKHAPATNAM`
   starts on PF 5 and is rescheduled to PF 1. Board **coach S4** of the right train before the
   departure timer hits zero.

| Scene | Controls |
| --- | --- |
| Booking | Click / tap, or `Tab` + `Enter` |
| Junction | `←` `→` / `A` `D` walk (hold), `↑` `↓` / `W` `S` stairs, `E` / `Space` board |
| Mobile | Hold **LEFT / RIGHT** pad buttons, tap **UP / DOWN** at a staircase, tap **BOARD** |

Screen-reader labels, `aria-live` PA announcements, keyboard operation, visible focus, a sound
mute that persists across runs, and `prefers-reduced-motion` support are included.

### Run setup

Before starting, choose:

- **Difficulty**: `easy`, `normal`, `hard`, or `legend` (changes seat-drop speed, trap count,
  CAPTCHA penalty, OTP time, station timer, and movement speed)
- **Mode**: `story`, `endless`, `daily`, `practice`, `speedrun`, or `no-hints`
- **Hints**: enables hint buttons in Act 1

### Scoring & outcomes

- **Confirmed pass** (right train, right coach `S4`, right direction): `650` + station speed bonus
  (`12 × seconds left`) + booking-survival points — rank **Tatkal Legend** / **Platform Pro**.
- **Scramble board** (right train, wrong coach): `320`, no speed bonus. Walk the rest inside.
- **Lost in transit** (wrong train or opposite-direction look-alike): `0`, ride to the wrong city.
- **Booking failures**: waitlist (`0` seats left), expired session (18 s idle), expired OTP. You
  can retry instantly.
- **Achievements, local leaderboard, and run analytics** are saved in the browser.

![Junction deduction on desktop](docs/screenshots/station-desktop.png)

## How the traps are fair

- The booking state machine is pure and deterministic (`src/game/booking.ts`, seeded RNG): seat
  drops, trap berths, CAPTCHA codes, fare changes and OTP codes are all state you can inspect and
  cross-check in the UI. The CAPTCHA uses confusable glyphs (`0O1l5S8B2Zgq`) on purpose.
- The station simulation is pure too (`src/game/station.ts`). PA updates mutate the *same* train
  records the renderer and boarding check read, and `boardTrain()` verifies the actual door you are
  standing at. A wrong platform, wrong train, wrong direction or wrong coach produces a specific,
  explained outcome.
- Each act is a self-contained React screen; debug scenes only exist behind `?debug=1`.

## Tech

- **React 19 + TypeScript (strict) + Vite 8**, bundled by `vite-plugin-singlefile` into **one
  self-contained `dist/index.html`** (~1.3 MB, fonts and all). No backend, no analytics, no network
  calls at runtime.
- **Phase 1** is DOM/CSS (with a small Canvas CAPTCHA); **Phase 2** is a single Canvas world
  (`1000×600`, DPR-aware) with DOM HUD, boards and controls. Audio is synthesized with Web Audio
  oscillators (`src/game/audio.ts`) and mutes cleanly.
- Fonts: Barlow Condensed and IBM Plex Mono, inlined via `@fontsource`.

### Project layout

```
src/
  App.tsx                 phase orchestration, mute persistence, debug scenes, run finalization
  screens/                Title, Booking, Pass, Station, Result
  game/
    booking.ts            pure booking reducer + seeded RNG + scoring
    station.ts            pure junction simulation (PA swaps, movement, boarding)
    scoring.ts            final score + rank
    renderStation.ts      Canvas junction renderer
    audio.ts              Web Audio synthesized SFX
    config.ts             difficulty, mode and run configuration
    achievements.ts       achievement definitions and evaluation
    leaderboard.ts        local browser leaderboard
  index.css               full visual system, responsive + reduced-motion rules
docs/
  DEVPOST.md              two-sentence Devpost blurb, demo shot list, submission checklist
  screenshots/            README / Devpost images
demo/
  last-minute-train-dash-demo.mp4   84.5 s gameplay demo (H.264 + AAC, 1440×960)
  poster.png                        demo thumbnail (full-size intro card)
```

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest checks across booking, station and scoring
npm run typecheck  # tsc -b (strict)
npm run lint       # oxlint
npm run build      # emits the single-file dist/index.html
npm run preview    # serve the production build
```

### Debug scenes

Append `?debug=1` to the URL (or use the debug drawer on the title screen) and add `&scene=`:

- `booking` — start at the seat map
- `pass` — skip booking, show the boarding pass
- `station` — skip straight to the junction
- `result-win` / `result-scramble` / `result-lost` — inspect the three boarding outcomes

## Submission pack (LARPATHON 2026)

- Playable link: <https://chaitanyapuliga.github.io/last-minute-train-dash/>
- Repo: <https://github.com/ChaitanyaPuliga/last-minute-train-dash> (public, created 22 Dec 2026
  after 11:45 AM IST)
- Demo video (84.5 s, under the 90 s limit):
  [`demo/last-minute-train-dash-demo.mp4`](demo/last-minute-train-dash-demo.mp4) ·
  [`demo/poster.png`](demo/poster.png)
- Devpost blurb and demo shot list: [`docs/DEVPOST.md`](docs/DEVPOST.md)

## Credits

Built solo for LARPATHON 2026. Indian Railways, IRCTC and Tatkal are referenced as parody only —
no real tickets were booked, no real money was charged, and every trap is a real feeling. Released
under the [MIT License](LICENSE). Demo video scored with an original procedural synth bed
(Python + ffmpeg), so there are no third-party audio assets.

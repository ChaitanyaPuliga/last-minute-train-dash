# LARPATHON 2026 — submission pack

## Devpost blurb (two sentences)

Last-Minute Train Dash: Tatkal Nightmare is a playable complaint about trying to book a Tatkal
ticket at 11:59 PM while the IRCTC-style portal drops seats, hides trap berths, resets your
insurance checkbox, and freezes your bank payment at 99% — and then about reaching the real train
at a junction where look-alike trains and a noisy PA keep swapping platforms. You beat it by
reading the berth, the CAPTCHA and the bank SMS carefully, then cross-checking the train number,
direction, coach order and real PA update to board the right coach before the 50-second departure
clock runs out.

## Playable link

<https://chaitanyapuliga.github.io/last-minute-train-dash/>

## 90-second demo video

[![Demo poster](../demo/poster.png)](../demo/last-minute-train-dash-demo.mp4)

**File:** [`demo/last-minute-train-dash-demo.mp4`](../demo/last-minute-train-dash-demo.mp4) —
**84.5 seconds**, 1440×960, 30 fps, H.264 + AAC, 5.5 MB, under the 90-second limit.

- Captured from the live deployed build (<https://chaitanyapuliga.github.io/last-minute-train-dash/>)
  on 22 December 2026 with headed Chromium (Xvfb + ffmpeg x11grab).
- One continuous real playthrough with keyboard/mouse input, no debug jumps, no simulated outcomes
  — opening move is **12728 → coach S4**, finishing **1452 / 1566, Tatkal Legend**. Gameplay is
  slowed to 0.84× so the traps have room to read; all on-screen timers are game time.
- Narration is carried by burned-in captions (kicker + one-line explainer). Audio is an original
  procedural synth bed with a PA chime on the Act 2 card; there is no third-party music and no
  voiceover.
- Intro, Act 2 and outro cards use screenshots from the real build; the rest is unretouched capture
  (cropped 1440×900, plus a 60 px caption strip).

### Actual shot list (84.5 s)

| Time | On screen | Burned-in caption |
| --- | --- | --- |
| 0:00–0:05 | Intro card: "Tatkal at 11:59 PM is a hostage negotiation with a website." | — |
| 0:05–0:11.6 | Live title screen; click **Start the dash** | `ACT 1 · TATKAL NIGHTMARE` — Book a Tatkal ticket at 11:59 PM on a portal that is openly hostile. |
| 0:11.6–0:18 | Seat map; coach `S4`, berth `26 LB` selected as seats drop | `TRAP 01 · SEATS DISAPPEARING` — The seat counter leaks toward zero while trap berths hide behind green 'Available' labels. |
| 0:18–0:22.4 | Look-alike CAPTCHA, typed and verified | `TRAP 02 · LOOK-ALIKE CAPTCHA` — Look-alike glyphs: 0/O, 1/l, 5/S, 8/B, 2/Z, g/q. A wrong guess burns three more seats. |
| 0:22.4–0:29.1 | Insurance modal; click **No, I like risk** | `TRAP 03 · AUTO-RE-ADDED INSURANCE` — Travel insurance is pre-ticked. Say no — then watch it quietly re-add itself when you press Pay. |
| 0:29.1–0:34.6 | Checkout; insurance re-added at Pay, then unchecked | `TRAP 04 · AUTO-RE-CHECKED EXTRAS` — Extras re-check at payment. Uncheck what you didn't ask for — then pay. |
| 0:34.6–0:39.6 | Payment crawls to 99% and freezes | `TRAP 05 · THE 99% BANK FREEZE` — Payment freezes at 99%. Don't retry — every retry adds another freeze. |
| 0:39.6–0:44.8 | Four SMS bubbles; real OTP read from `BK-HDFC-T` and entered | `TRAP 06 · DECOY SMS / OTP` — Four SMS bubbles fight for one real OTP. Check sender, amount and purpose — fast. |
| 0:44.8–0:49.5 | Confirmed Pass; click **Head to the junction** | `ACT 1 CLEARED · CONFIRMED PASS` — Right OTP in time: your seat exists. Now find the train. |
| 0:49.5–0:51.7 | Act 2 card: "Your seat exists. Your train is somewhere else." | — |
| 0:51.7–0:57.3 | Junction opens: 12728 on PF 3, 12727 look-alike, 17228 unnamed | `ACT 2 · JUNCTION DEDUCTION` — 12728 starts on PF 3. A look-alike shares its name; another board hides its name. |
| 0:57.6–1:03.8 | PA update lands at ~1:02; 12728 slides from PF 3 to PF 1; boards update | `THE REAL PA UPDATE` — PA: '12728 rescheduled from PF 3 to PF 1.' Number, direction and coach order confirm it. |
| 1:03.8–1:08.8 | Walk PF 1 to coach S4 door; **Board** lights up and is pressed | `COACH DEDUCTION` — Walk PF 1 to coach S4. Right number, right direction, right coach — or a long night. |
| 1:09.2–1:16.7 | Result: **You made it home.** 1452 / 1566, Tatkal Legend | `CONFIRMED PASS · TATKAL LEGEND` — Right train, right coach, right direction: 650 + speed bonus = 1452 / 1566. |
| 1:17–1:24.5 | Outro card: play link, repo, stats, score ticket | — |

## Submission checklist (due 6:00 PM IST, 22 Dec 2026)

- [x] Playable game link (browser, desktop + 360 px mobile, no install)
- [x] Public GitHub repo created after 11:45 AM IST on 22 Dec 2026
- [x] Single self-contained `dist/index.html` build (also deployed via GitHub Pages)
- [x] Demo video recorded (84.5 s, real playthrough, captions, original synth bed)
- [ ] Demo video uploaded (YouTube / Devpost) and linked on Devpost
- [ ] Two-sentence blurb pasted into Devpost (copy from top of this file)

## Notes for judges

- Best experienced with sound on; the mute button is top-right and persists between runs.
- `?debug=1&scene=station` jumps to Act 2, `?debug=1&scene=result-win` shows the win screen.
- Final verification on the build: `npm run lint`, `npm run typecheck`, `npm test` (30/30),
  `npm run build`; Playwright check at 1440×900 and 360×780 confirms zero horizontal scroll,
  ≥48 px touch targets on mobile, and zero console errors.

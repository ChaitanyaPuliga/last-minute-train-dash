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

`demo/last-minute-train-dash-demo.mp4` — recorded from the deployed single-file build. Real
interaction only: no debug jumps, no simulated outcomes.

### 90-second shot list / script

| Time | On screen | What the caption / narrator says |
| --- | --- | --- |
| 0:00–0:06 | Title screen, departure board + hero ticket | "Tatkal at 11:59 PM is a hostage negotiation with a website. This is that feeling, playable in two acts." |
| 0:06–0:14 | Seat map, AVAILABLE counter ticking down | "Act 1: the seat counter leaks toward zero while trap berths hide behind green 'Available' labels. Read the berth, not the bargain." |
| 0:14–0:22 | Seat chosen, CAPTCHA appears (`0O1lI5S8B2Zgq` look-alikes) | "The CAPTCHA is built from look-alike glyphs; a wrong guess burns three more seats." |
| 0:22–0:32 | Checkout, insurance modal, forced extras re-tick themselves | "Insurance is pre-ticked and re-checks itself after you say no. Uncheck what you did not ask for." |
| 0:32–0:43 | Pay → progress freezes at 99% → four SMS bubbles | "The payment freezes at 99%. Four SMS bubbles fight for your attention; only one has the right sender, purpose and amount." |
| 0:43–0:50 | OTP typed, Confirmed Pass screen | "Right OTP in time — your seat exists. Getting the berth was only half the problem." |
| 0:50–1:04 | Junction canvas; PA swaps 12728 from PF 3 to PF 1; boards update | "Act 2: at the junction, the 12728 Godavari Exp starts on PF 3, a decoy shares its name, and the PA moves the real train to PF 1 at 00:09." |
| 1:04–1:18 | Walk along PF 1, pass the crowd, reach coach S4 door, BOARD | "You check the number, direction and coach order on the board and in the PA, then walk to coach S4 — not the look-alike, not the wrong direction, not the engine." |
| 1:18–1:30 | Result screen: Confirmed Pass, score breakdown, rank, replay | "Right train, right coach, right direction: 650 points plus a speed bonus. Every trap corresponds to a real choice — and the run takes three minutes." |

## Submission checklist (due 6:00 PM IST, 22 Dec 2026)

- [x] Playable game link (browser, desktop + 360 px mobile, no install)
- [x] Public GitHub repo created after 11:45 AM IST on 22 Dec 2026
- [ ] 90-second demo video uploaded / linked in Devpost
- [ ] Two-sentence blurb pasted into Devpost
- [x] Single self-contained `dist/index.html` build (also deployed via GitHub Pages)

## Notes for judges

- Best experienced with sound on; the mute button is top-right and persists between runs.
- `?debug=1&scene=station` jumps to Act 2, `?debug=1&scene=result-win` shows the win screen.
- Final verification on the build: `npm run lint`, `npm run typecheck`, `npm test` (30/30),
  `npm run build`; Playwright check at 1440×900 and 360×780 confirms zero horizontal scroll,
  ≥48 px touch targets on mobile, and zero console errors.

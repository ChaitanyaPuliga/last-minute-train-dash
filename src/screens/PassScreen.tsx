import { playSfx } from '../game/audio'
import { selectedSeat, type BookingState } from '../game/booking'

interface PassScreenProps {
  booking: BookingState
  onContinue: () => void
}

export function PassScreen({ booking, onContinue }: PassScreenProps) {
  const seat = selectedSeat(booking)
  const pnr = String(8401000000 + (booking.seed % 899999999)).slice(0, 10)
  const farePaid = booking.fees || 1455

  return (
    <main className="pass-screen">
      <div className="pass-orbit pass-orbit--one" aria-hidden="true" />
      <div className="pass-orbit pass-orbit--two" aria-hidden="true" />
      <section className="pass-intro">
        <p className="eyebrow eyebrow--light">TATKAL BOOKED · 23:42 IST</p>
        <h1>
          Your seat exists.
          <br />
          Your train is somewhere else.
        </h1>
        <p className="pass-intro__copy">
          The hard part is not over. Walk out into the junction, read the boards, ignore the
          look-alikes, and board before 12728 leaves without you.
        </p>
      </section>

      <div className="pass-layout">
        <article className="boarding-pass" aria-label="Confirmed Tatkal ticket">
          <div className="boarding-pass__stub">
            <span className="boarding-pass__rail">IR</span>
            <span>TATKAL</span>
            <span>{pnr}</span>
          </div>
          <div className="boarding-pass__body">
            <div className="boarding-pass__header">
              <div>
                <span className="boarding-pass__label">BOARDING PASS</span>
                <strong>12728 · GODAVARI EXP</strong>
              </div>
              <span className="boarding-pass__stamp">CONFIRMED</span>
            </div>
            <div className="boarding-pass__route">
              <div>
                <small>FROM</small>
                <strong>YOUR COLLEGE</strong>
                <span>After the last exam</span>
              </div>
              <div className="boarding-pass__route-line" aria-hidden="true">
                <span />
                <b>→</b>
              </div>
              <div>
                <small>TO</small>
                <strong>VISAKHAPATNAM</strong>
                <span>Home, eventually</span>
              </div>
            </div>
            <div className="boarding-pass__grid">
              <div>
                <small>COACH</small>
                <strong>{seat?.coach ?? 'S4'}</strong>
              </div>
              <div>
                <small>BERTH</small>
                <strong>{seat?.berth ?? 'LB'}</strong>
              </div>
              <div>
                <small>SEAT</small>
                <strong>{seat?.number ?? 32}</strong>
              </div>
              <div>
                <small>PAID</small>
                <strong>₹{farePaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
              </div>
            </div>
            <div className="boarding-pass__footer">
              <span>Gate closes in 50 seconds. Platforms may change.</span>
              <div className="barcode" aria-hidden="true" />
            </div>
          </div>
        </article>

        <aside className="pass-brief">
          <p className="eyebrow eyebrow--light">YOUR NEXT 50 SECONDS</p>
          <h2>How to survive the junction</h2>
          <ol className="pass-brief__steps">
            <li>
              <span>1</span>
              <p><strong>Cross-check the number.</strong> 12728 is not 12782, 17228, or the same train going the other way.</p>
            </li>
            <li>
              <span>2</span>
              <p><strong>Listen for real PA updates.</strong> A platform swap changes where the train actually is.</p>
            </li>
            <li>
              <span>3</span>
              <p><strong>Find coach S4, then board.</strong> Climb the stairs at the ends. Press BOARD at a coach door.</p>
            </li>
          </ol>
          <button
            type="button"
            className="button button--signal button--wide button--large"
            onClick={() => {
              playSfx('whoosh')
              onContinue()
            }}
          >
            Head to the junction
          </button>
          <p className="pass-brief__note">
            Keyboard: arrows / WASD to move, E to board. On mobile, use the buttons below the map.
          </p>
        </aside>
      </div>
    </main>
  )
}

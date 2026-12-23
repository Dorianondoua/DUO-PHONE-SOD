import { ACCESSORY_COLORS, COLORWAYS, LINKS } from "@/lib/data";
import { FALLBACK_STILLS, MEDIA, type MediaKey } from "@/lib/media";
import type { ReactNode } from "react";

/* Small building blocks for the copy panels. */

function Line({ children }: { children: ReactNode }) {
  return (
    <span className="line">
      <span data-reveal="">{children}</span>
    </span>
  );
}

type StatProps = { count: number; unit: string; sr: string; label: string; decimals?: number; pre?: string };

function Stat({ count, unit, sr, label, decimals, pre }: StatProps) {
  return (
    <li data-reveal="">
      <span className="stat__num">
        {pre && <span className="pre">{pre}</span>}
        <span className="count" data-count={count} data-decimals={decimals} aria-hidden="true">
          {decimals ? count.toFixed(decimals) : count}
        </span>
        <span aria-hidden="true">{unit}</span>
        <span className="sr-only">{sr}</span>
      </span>
      <span className="stat__label">{label}</span>
    </li>
  );
}

function Panel({ id, hero, children, after }: { id: string; hero?: boolean; children: ReactNode; after?: ReactNode }) {
  return (
    <article className={`panel${hero ? " panel--hero" : ""}`} data-chapter={id} aria-labelledby={`h-${id}`}>
      <div className="panel__inner">{children}</div>
      {after}
    </article>
  );
}

function Swatch({ name, color, checked }: { name: string; color: string; checked: boolean }) {
  return (
    <button
      type="button"
      className="swatch"
      role="radio"
      aria-checked={checked}
      aria-label={name}
      tabIndex={checked ? 0 : -1}
      style={{ "--c": color } as React.CSSProperties}
    >
      <i aria-hidden="true" />
    </button>
  );
}

const cards: { media: MediaKey; title: string; text: string; step: number }[] = [
  { media: "camera.smartTake", title: "Smart Take", text: "A smarter way to get the shot.", step: 0.28 },
  { media: "camera.duoPreviewStill", title: "Duo Preview", text: "Your subject sees the shot on the outer display.", step: 0.38 },
  { media: "camera.kidCue", title: "Kid Cue", text: "Made for capturing little ones.", step: 0.48 },
  { media: "camera.duoFaceTime", title: "Duo FaceTime", text: "FaceTime, made for two displays.", step: 0.58 },
];

const fallbackStills = [...new Set(Object.values(FALLBACK_STILLS).flat())];

export function Story() {
  return (
    <section className="story" id="story" aria-label="iPhone Duo story">
      <span id="top" />
      <div className="stage" id="stage">
        <canvas id="webgl" className="stage__canvas" aria-hidden="true" />
        <div className="fallback" id="fallback" aria-hidden="true">
          {fallbackStills.map((k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} src={MEDIA[k].src} alt="" decoding="async" data-still={k} />
          ))}
        </div>

        <button className="drag-hint" id="drag-hint" type="button" aria-label="Spin iPhone Duo 360 degrees">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12a8 8 0 0 1 14.3-4.9M20 12a8 8 0 0 1-14.3 4.9" />
            <path d="M18.5 3.5v4h-4M5.5 20.5v-4h4" />
          </svg>
          <span>Drag to rotate</span>
        </button>

        <div className="tags" aria-hidden="true">
          <span className="tag tag--left" data-anchor="glass" data-show="explode">Nano-textured polymer cover</span>
          <span className="tag tag--left" data-anchor="oled" data-show="explode">Folding OLED</span>
          <span className="tag tag--left" data-anchor="plate" data-show="explode">Titanium plate</span>
          <span className="tag tag--left" data-anchor="frame" data-show="explode">Grade 5 titanium frame</span>
          <span className="tag tag--left" data-anchor="back" data-show="explode">Ceramic Shield back</span>
          <span className="tag tag--left" data-anchor="hinge" data-show="explode">Hinge · 100+ parts</span>
          <span className="tag tag--glow" data-anchor="chip" data-show="heat">A20 Pro</span>
          <span className="tag tag--glow" data-anchor="vapor" data-show="heat">Vapor chamber</span>
          <span className="tag tag--glow" data-anchor="batteryL" data-show="battery">Battery 1</span>
          <span className="tag tag--glow" data-anchor="batteryR" data-show="battery">Battery 2</span>
        </div>

        {/* 00 Hero */}
        <Panel
          id="hero"
          hero
          after={
            <div className="scroll-hint" aria-hidden="true">
              <span>Scroll to unfold</span>
              <i />
            </div>
          }
        >
          <p className="eyebrow" data-reveal="">The first foldable iPhone</p>
          <h1 id="h-hero" className="display display--xl">
            <Line>iPhone Duo.</Line>
          </h1>
          <p className="lede" data-reveal="">Opens like a book. Closes like an iPhone.</p>
          <p className="chip" data-reveal="">
            <span>From $1,999</span>
            <span className="chip__dot" aria-hidden="true" />
            <span>Available October 23</span>
          </p>
          <div className="actions" data-reveal="">
            <a className="btn btn--primary" href={LINKS.buy}>Buy</a>
            <a className="btn btn--ghost" href={LINKS.learnMore} data-goto="unfold">Learn more</a>
          </div>
        </Panel>

        {/* 01 Unfold */}
        <Panel id="unfold">
          <p className="eyebrow" data-reveal="">01 · Unfold</p>
          <h2 id="h-unfold" className="display">
            <Line>The biggest iPhone</Line>
            <Line>screen. Ever.</Line>
          </h2>
          <ul className="stats" data-count-at="0.4">
            <Stat count={50} unit="%" sr="50 percent" label="larger than iPhone 18 Pro Max when open" />
            <Stat count={7.6} decimals={1} unit="″" sr="7.6 inch" label="inner display, about 4:3" />
            <Stat count={5.4} decimals={1} unit="″" sr="5.4 inch" label="outer display when closed" />
            <Stat count={90} unit="%" sr="90 percent" label="of iPhone 18 Pro’s screen area, on the outside" />
          </ul>
          <p className="small more" data-reveal="">And open, it’s the thinnest iPhone ever made.</p>
        </Panel>

        {/* 02 Display */}
        <Panel id="display">
          <p className="eyebrow" data-reveal="">02 · Display</p>
          <h2 id="h-display" className="display">
            <Line>A fold you have</Line>
            <Line>to look for.</Line>
          </h2>
          <p className="lede" data-reveal="">
            Custom adhesives let the display layers glide over each other like the pages of a book, so the centre stays flat and smooth.
          </p>
          <ul className="facts" data-reveal="">
            <li><strong>Nano-texture</strong> finish that tames glare</li>
            <li><strong>3000 nits</strong> peak outdoor brightness</li>
            <li><strong>ProMotion</strong> up to 120Hz, plus Always-On</li>
            <li className="more"><strong>Wide-angle OLEDs</strong> that look right from any side</li>
            <li><strong>Under-display FaceTime camera</strong>, hidden until you need it</li>
          </ul>
        </Panel>

        {/* 03 iOS 27 */}
        <Panel id="ios">
          <p className="eyebrow" data-reveal="">03 · iOS 27</p>
          <h2 id="h-ios" className="display">
            <Line>Two apps, side by side.</Line>
            <Line>On iPhone. Finally.</Line>
          </h2>
          <ul className="facts" data-reveal="">
            <li><strong>Split View</strong> runs two apps, or two windows of one app. Save the pairs you use most.</li>
            <li><strong>Today View</strong> widgets with room to breathe.</li>
            <li className="more"><strong>Dock and controls</strong> move to the side, next to a <strong>vertical Dynamic Island</strong>.</li>
            <li><strong>Flip it over</strong> and what you’re doing moves to the other display.</li>
          </ul>
          <p className="apps" data-reveal="">
            <span>Netflix</span>
            <span>Zoom</span>
            <span>Slack</span>
            <em>made for the bigger canvas</em>
          </p>
        </Panel>

        {/* 04 Built to last */}
        <Panel id="durability">
          <p className="eyebrow" data-reveal="">04 · Built to last</p>
          <h2 id="h-durability" className="display">
            <Line>Engineered like a</Line>
            <Line>precision instrument.</Line>
          </h2>
          <ul className="stats stats--compact" data-count-at="0.3">
            <Stat count={100} unit="+" sr="More than 100" label="components in the hinge, with a magnet array to close it securely" />
            <Stat count={3} unit="x" sr="3 times" label="better scratch resistance: Ceramic Shield 2 on the outer display" />
          </ul>
          <ul className="facts" data-reveal="">
            <li><strong>Grade 5 titanium</strong>, mirror-polished, with a 3D-printed micro-blasted hinge cover.</li>
            <li className="more">
              <strong>Ceramic Shield</strong> on the back. A scratch-resistant coating and custom-polymer nano-textured cover on the inner display.
            </li>
            <li><strong>IP68</strong> water and dust resistance.</li>
          </ul>
        </Panel>

        {/* 05 Posable */}
        <Panel id="posable">
          <p className="eyebrow" data-reveal="">05 · Posable</p>
          <h2 id="h-posable" className="display">
            <Line>Anything’s posable.</Line>
          </h2>
          <ol className="poses" data-reveal="">
            <li data-range="0-0.25"><strong>Tent</strong><span>Hands-free FaceTime on the outer display.</span></li>
            <li data-range="0.25-0.5"><strong>Laptop</strong><span>Type on one half, read on the other.</span></li>
            <li data-range="0.5-0.75"><strong>Standing</strong><span>StandBy on either display, even when it’s not charging.</span></li>
            <li data-range="0.75-1"><strong>Seated</strong><span>Settles at whatever angle suits the show.</span></li>
          </ol>
        </Panel>

        {/* 06 Cameras */}
        <Panel id="cameras">
          <p className="eyebrow" data-reveal="">06 · Cameras</p>
          <h2 id="h-cameras" className="display">
            <Line>Two 48MP cameras.</Line>
            <Line>Two displays to frame with.</Line>
          </h2>
          <ul className="facts" data-reveal="">
            <li><strong>48MP Fusion Main</strong>: 24MP by default, 2x optical-quality zoom, 4K 120 fps Dolby Vision.</li>
            <li className="more"><strong>48MP Fusion Ultra Wide</strong> with macro.</li>
          </ul>
          <ul className="cards">
            {cards.map((c) => (
              <li key={c.title} data-step={c.step}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="card__img" src={MEDIA[c.media].src} alt="" loading="lazy" decoding="async" />
                <span className="badge">New</span>
                <strong>{c.title}</strong>
                <span>{c.text}</span>
              </li>
            ))}
          </ul>
        </Panel>

        {/* 07 A20 Pro */}
        <Panel id="chip">
          <p className="eyebrow" data-reveal="">07 · A20 Pro</p>
          <h2 id="h-chip" className="display">
            <Line>2 nanometres.</Line>
            <Line>Cool under pressure.</Line>
          </h2>
          <ul className="stats stats--compact" data-count-at="0.3">
            <Stat pre="up to " count={20} unit="%" sr="20 percent" label="faster CPU than A19 Pro" />
            <Stat pre="up to " count={40} unit="%" sr="40 percent" label="faster GPU" />
            <Stat count={50} unit="%" sr="50 percent" label="more memory bandwidth" />
            <Stat pre="up to " count={35} unit="%" sr="35 percent" label="better sustained performance than iPhone 17 Pro" />
          </ul>
          <p className="small" data-reveal="">
            Dual 16-core Neural Engine. A custom vapor chamber spreads the heat across the whole half.
          </p>
        </Panel>

        {/* 08 Battery */}
        <Panel id="battery">
          <p className="eyebrow" data-reveal="">08 · Battery</p>
          <h2 id="h-battery" className="display">
            <Line>Two batteries.</Line>
            <Line>One for each half.</Line>
          </h2>
          <div className="charge" data-reveal="">
            <svg className="charge__ring" viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="52" className="charge__track" />
              <circle cx="60" cy="60" r="52" className="charge__fill" id="charge-fill" />
            </svg>
            <div className="charge__label">
              <span id="charge-pct" aria-hidden="true">50%</span>
              <small>in about 20 min, wired</small>
            </div>
          </div>
          <ul className="stats stats--compact" data-count-at="0.25">
            <Stat count={31} unit=" h" sr="31 hours" label="video playback, inner display" />
            <Stat count={44} unit=" h" sr="44 hours" label="video playback, outer display" />
            <Stat count={24} unit=" h" sr="24 hours" label="mixed use" />
          </ul>
          <p className="small" data-reveal="">Apple’s first dual-battery iPhone. About 50% in 30 minutes with MagSafe or Qi2.</p>
        </Panel>

        {/* 09 Siri AI */}
        <Panel id="siri">
          <p className="eyebrow" data-reveal="">09 · Apple Intelligence</p>
          <h2 id="h-siri" className="display">
            <Line>Siri, with room</Line>
            <Line>to think.</Line>
          </h2>
          <p className="lede" data-reveal="">
            Siri AI on one side, your app on the other. It knows your personal context and what’s on screen.
          </p>
          <ul className="pills" data-reveal="">
            <li>Onscreen awareness</li>
            <li>Siri mode in Camera</li>
            <li>Write with Siri</li>
            <li>Visual Intelligence</li>
            <li className="more">Spatial Reframing</li>
            <li className="more">Extend</li>
            <li className="more">Clean Up</li>
          </ul>
          <p className="small" data-reveal="">Siri AI is in beta, in English first, and not initially available in the EU.</p>
        </Panel>

        {/* 10 Colors */}
        <Panel id="colors">
          <p className="eyebrow" data-reveal="">10 · Colors</p>
          <h2 id="h-colors" className="display">
            <Line>Two refined colors.</Line>
          </h2>
          <div className="swatches" role="radiogroup" aria-label="Choose a color" data-reveal="" id="swatches">
            {COLORWAYS.map((c, i) => (
              <Swatch key={c.id} name={c.name} color={c.swatch} checked={i === 0} />
            ))}
          </div>
          <p className="small" data-reveal="" id="swatch-name" aria-live="polite">
            {COLORWAYS[0].name}
          </p>
        </Panel>

        {/* 11 Accessories */}
        <Panel id="accessories">
          <p className="eyebrow" data-reveal="">11 · Accessories</p>
          <h2 id="h-accessories" className="display">
            <Line>Made to fit.</Line>
            <Line>Made to stand.</Line>
          </h2>
          <div className="acc" data-reveal="">
            <div className="acc__item" data-range="0-0.5" data-acc="case">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="acc__img" src={MEDIA["accessories.case.sand"].src} alt="iPhone Duo Case" loading="lazy" decoding="async" />
              <div>
                <strong>iPhone Duo Case</strong>
                <span className="price">$79</span>
              </div>
              <p>A two-part design that wraps each half.</p>
              <div className="acc__colors" role="radiogroup" aria-label="Case color">
                {ACCESSORY_COLORS.case.map((c, i) => (
                  <Swatch key={c.id} name={c.name} color={c.hex} checked={i === 0} />
                ))}
              </div>
            </div>
            <div className="acc__item" data-range="0.5-1" data-acc="folio">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="acc__img" src={MEDIA["accessories.folio.navy"].src} alt="Folio with Kickstand" loading="lazy" decoding="async" />
              <div>
                <strong>Folio with Kickstand</strong>
                <span className="price">$129</span>
              </div>
              <p>Props iPhone Duo up, wherever you are.</p>
              <div className="acc__colors" role="radiogroup" aria-label="Folio color">
                {ACCESSORY_COLORS.folio.map((c, i) => (
                  <Swatch key={c.id} name={c.name} color={c.hex} checked={i === 0} />
                ))}
              </div>
            </div>
          </div>
          <p className="small" data-reveal="">Both work with MagSafe and Qi2 25W charging.</p>
        </Panel>

        {/* 12 Buy */}
        <Panel id="buy">
          <p className="eyebrow" data-reveal="">12 · iPhone Duo</p>
          <h2 id="h-buy" className="display">
            <Line>Unfold</Line>
            <Line>what’s next.</Line>
          </h2>
          <p className="lede" data-reveal="">From $1,999 or $83.29/mo. for 24 mo. Pre-order October 16. Available October 23.</p>
          <div className="actions" data-reveal="">
            <a className="btn btn--primary" href={LINKS.buy}>Buy</a>
            <a className="btn btn--ghost" href={LINKS.specs}>Tech specs</a>
          </div>
        </Panel>
      </div>
    </section>
  );
}

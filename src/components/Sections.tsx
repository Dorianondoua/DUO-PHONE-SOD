import { LINKS, PRICE_TBC, PRICING } from "@/lib/data";
import { SITE } from "@/lib/site";

const specs: [string, React.ReactNode][] = [
  [
    "Displays",
    "7.6″ foldable Super Retina XDR inside, nano-texture finish, wide-angle OLEDs. 5.4″ Super Retina XDR outside. Same aspect ratio. ProMotion up to 120Hz, Always-On, 3000 nits peak outdoor.",
  ],
  ["Chip", "A20 Pro (2nm). 6-core CPU, 7-core GPU with Neural Accelerators, Dual 16-core Neural Engine. Custom vapor chamber."],
  [
    "Cameras",
    "48MP Fusion Main with sensor-shift OIS and zero shutter lag. 48MP Fusion Ultra Wide with macro. 12MP Center Stage front camera. Under-display FaceTime camera. 4K 120 fps Dolby Vision.",
  ],
  [
    "Battery",
    "Dual-battery design, one in each half. Up to 31 h video (inner), 44 h (outer), 24 h mixed use. About 50% in 20 min wired with a 60W-capable adapter (sold separately); about 30 min with MagSafe or Qi2.",
  ],
  [
    "Build",
    "Grade 5 titanium, mirror-polished. 3D-printed micro-blasted hinge cover. Hinge with 100+ components. Ceramic Shield 2 (outer display), Ceramic Shield (back). IP68.",
  ],
  ["Connectivity", "Wi-Fi 7, Bluetooth 6 and Thread (N1 chip). C2 modem with mmWave in the U.S. eSIM only, worldwide. Satellite features."],
  ["Security & controls", "Touch ID in the side button. Camera Control with Siri mode in Camera."],
  ["Software", "iOS 27 (ships with iOS 27.1). Siri AI (beta) and Apple Intelligence."],
  ["Storage", "256GB, 512GB, 1TB, 2TB."],
  ["Colors", "Star White, Night Sky."],
  ["Size & weight", "Open: 164.6 × 117.8 × 5.2 mm. Closed: 84.1 × 117.8 × 11.3 mm. 254 g."],
  ["Apple Pencil", "Apple Pencil (USB-C) support arrives later this year. Hover is not supported."],
];

const faq = [
  [
    "Is iPhone Duo a foldable or a flip?",
    "It’s a book-style foldable. Closed, it’s a 5.4-inch iPhone. Open, it’s a 7.6-inch display, the largest ever on an iPhone.",
  ],
  [
    "Will I see a crease?",
    "The display is built to keep the fold flat and smooth. Custom adhesives let its layers glide like the pages of a book, and the hinge supports the centre of the display.",
  ],
  ["Does it work with Apple Pencil?", "Apple Pencil (USB-C) support arrives later this year. Hover isn’t supported."],
  ["Does it have a SIM tray?", "No. iPhone Duo is eSIM only, worldwide."],
  ["Face ID or Touch ID?", "Touch ID, built into the side button."],
  [
    "How durable is it?",
    "A Grade 5 titanium frame, a hinge of more than 100 components with a magnet array, Ceramic Shield 2 on the outer display, Ceramic Shield on the back, and IP68 water and dust resistance.",
  ],
];

export function Specs() {
  return (
    <section className="specs" id="specs" aria-labelledby="h-specs">
      <div className="wrap">
        <p className="eyebrow">Tech specs</p>
        <h2 id="h-specs" className="title">
          iPhone Duo at a glance.
        </h2>
        <dl className="specs__grid">
          {specs.map(([term, def]) => (
            <div key={term}>
              <dt>
                {term}
                {term === "Size & weight" && (
                  <sup>
                    <a href="#fn-dim" aria-label="Footnote">
                      ‡
                    </a>
                  </sup>
                )}
              </dt>
              <dd>{def}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section className="pricing" id="pricing" aria-labelledby="h-pricing">
      <div className="wrap">
        <p className="eyebrow">Pricing</p>
        <h2 id="h-pricing" className="title">
          Choose your capacity.
        </h2>
        <div className="pricing__grid" role="list">
          {PRICING.map((t) => (
            <article key={t.capacity} className={`tier${t.price ? "" : " tier--tbc"}`} role="listitem">
              <h3>{t.capacity}</h3>
              <p className="tier__price">{t.price ?? PRICE_TBC}</p>
              {t.monthly && <p className="tier__monthly">or {t.monthly}</p>}
              <a className="btn btn--ghost btn--sm" href={LINKS.buy}>
                Buy {t.capacity}
              </a>
            </article>
          ))}
        </div>
        <p className="small">U.S. pricing. Monthly price is for 24 months.</p>
      </div>
    </section>
  );
}

export function Availability() {
  return (
    <section className="availability" aria-labelledby="h-avail">
      <div className="wrap avail">
        <div>
          <p className="eyebrow">Availability</p>
          <h2 id="h-avail" className="title">
            Here October 23.
          </h2>
        </div>
        <ol className="timeline">
          <li>
            <time dateTime="2026-10-16">Oct 16</time>
            <span>Pre-orders open</span>
          </li>
          <li>
            <time dateTime="2026-10-23">Oct 23</time>
            <span>On sale in 70+ countries and regions</span>
          </li>
          <li>
            <time dateTime="2026-10-30">Oct 30</time>
            <span>28 more countries</span>
          </li>
        </ol>
      </div>
    </section>
  );
}

export function Environment() {
  return (
    <section className="env" aria-labelledby="h-env">
      <div className="wrap">
        <h2 id="h-env" className="sr-only">
          Environment
        </h2>
        <ul className="env__grid">
          <li>
            <strong>35%</strong>
            <span>recycled content</span>
          </li>
          <li>
            <strong>60%</strong>
            <span>renewable electricity in manufacturing</span>
          </li>
          <li>
            <strong>100%</strong>
            <span>fiber-based packaging</span>
          </li>
        </ul>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section className="faq" id="faq" aria-labelledby="h-faq">
      <div className="wrap wrap--narrow">
        <p className="eyebrow">Questions</p>
        <h2 id="h-faq" className="title">
          Good to know.
        </h2>
        <div className="faq__list">
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <div>
                <p>{a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Final() {
  return (
    <section className="final" aria-labelledby="h-final">
      <div className="wrap final__inner">
        <h2 id="h-final" className="display">
          iPhone Duo.
        </h2>
        <p className="lede">From $1,999. Available October 23.</p>
        <div className="actions">
          <a className="btn btn--primary" href={LINKS.buy}>
            Buy
          </a>
          <a className="btn btn--ghost" href={LINKS.learnMore} data-goto="unfold">
            Learn more
          </a>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="disclaimer" role="note">
          <p>
            <strong>This is not an official Apple website.</strong> It is an unofficial landing page concept, not affiliated with or
            endorsed by Apple Inc.
          </p>
          <p>
            Rebuilt in Next.js, Three.js, GSAP and Remotion by{" "}
            {SITE.authorUrl ? <a href={SITE.authorUrl}>{SITE.author}</a> : SITE.author}. Original concept and tutorial by Sergei
            Chyrkov · <a href={LINKS.tutorial}>Watch the tutorial on YouTube</a>
          </p>
        </div>
        <ol className="footnotes">
          <li>
            Battery and charging figures are “up to” values and vary with use and settings. Fast charge requires a 60W-capable USB-C
            adapter, sold separately.
          </li>
          <li id="fn-dim">‡ Dimensions and weight are from third-party listings and must be checked against Apple’s tech specs before publishing.</li>
          <li>Siri AI is in beta and launches in English first. It is not available in the EU initially.</li>
          <li>Prices are U.S. prices. Monthly price shown is for 24 months.</li>
          <li>iPhone, iPhone Duo and related names and imagery belong to Apple Inc. This page is a design concept.</li>
        </ol>
      </div>
    </footer>
  );
}

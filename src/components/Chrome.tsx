import { LINKS } from "@/lib/data";
import { CHAPTERS } from "@/lib/story/chapters";

export function Loader() {
  return (
    <div
      className="loader"
      id="loader"
      role="progressbar"
      aria-label="Loading iPhone Duo"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      <div className="loader__count" aria-hidden="true">
        <span id="loader-num">0</span>
      </div>
      <p className="loader__label">iPhone Duo</p>
    </div>
  );
}

const sections = [
  { label: "Overview", goto: "hero" },
  { label: "Display", goto: "display" },
  { label: "Design", goto: "durability" },
  { label: "Cameras", goto: "cameras" },
  { label: "Performance", goto: "chip" },
  { label: "Colors", goto: "colors" },
  { label: "Specs", href: "#specs" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

export function Nav() {
  return (
    <header className="nav" id="nav">
      <a className="nav__brand" href="#top" aria-label="iPhone Duo, back to top">
        iPhone Duo
      </a>
      <nav className="nav__links" aria-label="Sections">
        <ul>
          {sections.map((s) => (
            <li key={s.label}>
              {s.goto ? (
                <a href="#story" data-goto={s.goto} data-section={s.goto}>
                  {s.label}
                </a>
              ) : (
                <a href={s.href} data-section={s.href}>
                  {s.label}
                </a>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <div className="nav__right">
        <button className="nav__motion" id="motion-toggle" type="button" hidden>
          Enable motion
        </button>
        <a className="btn btn--primary btn--sm" href={LINKS.buy}>
          Buy
        </a>
      </div>
      <div className="nav__progress" aria-hidden="true">
        <span id="nav-progress" />
      </div>
    </header>
  );
}

/** Chapter dots pinned to the bottom of the screen. */
export function ChapterDots() {
  return (
    <nav className="chapters" id="chapters" aria-label="Chapters">
      <ol id="nav-dots">
        {CHAPTERS.map((c) => (
          <li key={c.id}>
            <button type="button" className="nav__dot" data-chapter={c.id} aria-label={`Go to ${c.label}`}>
              <span aria-hidden="true">{c.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

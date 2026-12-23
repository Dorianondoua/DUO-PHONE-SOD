import type { Story } from "@/lib/story/timeline";

/** Chapter dots at the bottom and the progress bar under the nav. */
export class ChapterNav {
  private dots: HTMLElement[];
  private bar: HTMLElement | null;
  private lastIndex = -1;
  private lastP = -1;

  constructor(
    private story: Story,
    goto: (id: string) => void,
    signal: AbortSignal,
  ) {
    this.bar = document.getElementById("nav-progress");
    this.dots = [...document.querySelectorAll<HTMLElement>("#nav-dots .nav__dot")];
    this.dots.forEach((dot) => dot.addEventListener("click", () => goto(dot.dataset.chapter!), { signal }));
    document.querySelectorAll<HTMLElement>("[data-goto]").forEach((el) =>
      el.addEventListener(
        "click",
        (e) => {
          e.preventDefault();
          goto(el.dataset.goto!);
        },
        { signal },
      ),
    );
  }

  update(time: number, pageProgress: number) {
    const { chapter } = this.story.chapterAt(time);
    if (chapter.index !== this.lastIndex) {
      this.dots.forEach((d, i) => (i === chapter.index ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current")));
      this.lastIndex = chapter.index;
    }
    const p = Math.round(pageProgress * 1e3) / 1e3;
    if (p !== this.lastP && this.bar) {
      this.bar.style.transform = `scaleX(${p})`;
      this.lastP = p;
    }
  }
}

/** Highlights the top nav link for the part of the page in view. */
export class SectionNav {
  private links: { el: HTMLAnchorElement; key: string; y: number }[];
  private active: HTMLElement | null = null;

  constructor(
    private story: Story,
    private storyEl: HTMLElement,
    scrollToEl: (el: Element) => void,
    signal: AbortSignal,
  ) {
    this.links = [...document.querySelectorAll<HTMLAnchorElement>(".nav__links a[data-section]")].map((el) => ({
      el,
      key: el.dataset.section!,
      y: 0,
    }));
    for (const l of this.links) {
      if (!l.key.startsWith("#")) continue;
      l.el.addEventListener(
        "click",
        (e) => {
          const target = document.querySelector(l.key);
          if (!target) return;
          e.preventDefault();
          scrollToEl(target);
          history.replaceState(null, "", l.key);
        },
        { signal },
      );
    }
    this.measure();
    window.addEventListener("resize", () => this.measure(), { signal });
  }

  measure() {
    const range = this.storyEl.offsetHeight - innerHeight;
    for (const l of this.links) {
      if (l.key.startsWith("#")) {
        const el = document.querySelector(l.key);
        l.y = el ? el.getBoundingClientRect().top + scrollY : Infinity;
      } else {
        const ch = this.story.chapters.find((c) => c.id === l.key);
        l.y = ch ? this.storyEl.offsetTop + (ch.start / this.story.total) * range : Infinity;
      }
    }
  }

  update() {
    const line = scrollY + innerHeight * 0.35;
    let current: HTMLElement | null = null;
    for (const l of this.links) if (l.y <= line) current = l.el;
    if (current !== this.active) {
      this.active?.removeAttribute("aria-current");
      current?.setAttribute("aria-current", "location");
      this.active = current;
    }
  }
}

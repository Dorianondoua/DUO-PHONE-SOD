import type { Story, Chapter } from "@/lib/story/timeline";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Smoothstep between a and b; a step when b <= a. */
const ramp = (a: number, b: number, t: number) => {
  if (b <= a) return +(t >= a);
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/** Counts stat numbers up from 0 as the chapter plays. */
class Counters {
  private items: { el: HTMLElement; to: number; dec: number; last: string }[];
  private start: number;

  constructor(panel: HTMLElement) {
    const host = panel.querySelector<HTMLElement>("[data-count-at]");
    this.start = host ? Number(host.dataset.countAt) : 0.2;
    this.items = [...panel.querySelectorAll<HTMLElement>("[data-count]")].map((el) => {
      el.setAttribute("aria-live", "off");
      return { el, to: Number(el.dataset.count), dec: Number(el.dataset.decimals ?? 0), last: "" };
    });
  }

  update(t: number) {
    this.items.forEach((it, i) => {
      const k = 1 - (1 - clamp01((t - this.start - i * 0.03) / 0.28)) ** 3;
      const text = (it.to * k).toFixed(it.dec);
      if (text !== it.last) {
        it.el.textContent = text;
        it.last = text;
      }
    });
  }
}

type PanelItem = {
  chapter: Chapter;
  el: HTMLElement;
  reveals: HTMLElement[];
  steps: { el: HTMLElement; at: number }[];
  ranges: { el: HTMLElement; a: number; b: number }[];
  counters: Counters;
  last: { o: number; vis: boolean };
  lastR: number[];
};

/** Shows the copy panel of the current chapter and staggers its lines in. */
export class PanelDirector {
  private items: PanelItem[] = [];

  constructor(
    private story: Story,
    private reduced: boolean,
  ) {
    for (const chapter of story.chapters) {
      const el = document.querySelector<HTMLElement>(`.panel[data-chapter="${chapter.id}"]`);
      if (!el) continue;
      el.dataset.side = chapter.side;
      this.items.push({
        chapter,
        el,
        reveals: [...el.querySelectorAll<HTMLElement>("[data-reveal]")],
        steps: [...el.querySelectorAll<HTMLElement>("[data-step]")].map((s) => ({ el: s, at: Number(s.dataset.step) })),
        ranges: [...el.querySelectorAll<HTMLElement>("[data-range]")].map((r) => {
          const [a, b] = r.dataset.range!.split("-").map(Number);
          return { el: r, a, b };
        }),
        counters: new Counters(el),
        last: { o: -1, vis: false },
        lastR: [],
      });
    }
  }

  /** `time` is story time; `intro` is the 0..1 load-in progress (used by the hero). */
  update(time: number, intro: number) {
    const { chapter, local } = this.story.chapterAt(time);
    for (const it of this.items) {
      const current = it.chapter === chapter;
      const tin = it.chapter.textIn ?? [0, 0.12];
      const tout = it.chapter.textOut ?? [0.86, 1];
      let o = 0;
      if (current) o = this.reduced ? 1 : ramp(tin[0], tin[1], local) * (1 - ramp(tout[0], tout[1], local));
      if (it.chapter.index === 0 && current) o *= clamp01(intro * 3);
      this.write(it, o);
      if (o <= 0) continue;

      const hero = it.chapter.index === 0;
      it.reveals.forEach((el, i) => {
        let r = 1;
        if (!this.reduced) {
          r = easeOutCubic(clamp01(hero ? (intro - 0.25 - i * 0.08) / 0.45 : (local - tin[0] - 0.02 - i * 0.028) / 0.14));
        }
        r = Math.round(r * 1e3) / 1e3;
        if (it.lastR[i] !== r) {
          el.style.setProperty("--r", String(r));
          it.lastR[i] = r;
        }
      });
      for (const s of it.steps) s.el.classList.toggle("is-on", this.reduced || local >= s.at);
      for (const r of it.ranges) r.el.classList.toggle("is-active", local >= r.a && (local < r.b || r.b >= 1));
      it.counters.update(this.reduced ? 1 : local);
    }
  }

  private write(it: PanelItem, opacity: number) {
    const o = Math.round(opacity * 1e3) / 1e3;
    if (o === it.last.o) return;
    it.last.o = o;
    it.el.style.opacity = this.reduced ? (o > 0 ? "1" : "0") : String(o);
    const visible = o > 0;
    if (visible !== it.last.vis) {
      it.el.classList.toggle("is-visible", visible);
      it.el.toggleAttribute("inert", !visible);
      it.last.vis = visible;
    }
    it.el.style.transform = this.reduced ? "" : `translate3d(0, ${((1 - o) * 10).toFixed(2)}px, 0)`;
  }
}

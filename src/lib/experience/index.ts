import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { Color } from "three";
import { ACCESSORY_COLORS, COLORWAYS } from "@/lib/data";
import { FALLBACK_STILLS } from "@/lib/media";
import { buildStory, type Story } from "@/lib/story/timeline";
import { Stage, detectTier, hasWebGL } from "@/lib/three/stage";
import { DragSpin } from "./drag";
import { Loader } from "./loader";
import { ChapterNav, SectionNav } from "./nav";
import { PanelDirector } from "./panels";

gsap.registerPlugin(ScrollTrigger);

/** Arrow-key radio group behaviour for a row of swatches. */
function radioGroup(buttons: HTMLElement[], onSelect: (i: number) => void, signal: AbortSignal) {
  const select = (i: number, focus = false) => {
    buttons.forEach((b, k) => {
      b.setAttribute("aria-checked", String(i === k));
      b.tabIndex = i === k ? 0 : -1;
    });
    if (focus) buttons[i].focus();
    onSelect(i);
  };
  buttons.forEach((b, i) => {
    b.tabIndex = i === 0 ? 0 : -1;
    b.addEventListener("click", () => select(i), { signal });
    b.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          select((i + 1) % buttons.length, true);
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          select((i - 1 + buttons.length) % buttons.length, true);
        }
      },
      { signal },
    );
  });
}

/** Animated open/close for the FAQ <details>. */
function animateFaq(signal: AbortSignal) {
  document.querySelectorAll<HTMLDetailsElement>(".faq details").forEach((d) => {
    const summary = d.querySelector("summary")!;
    const body = d.querySelector<HTMLElement>(":scope > div")!;
    let anim: Animation | null = null;
    summary.addEventListener(
      "click",
      (e) => {
        e.preventDefault();
        anim?.cancel();
        if (d.open) {
          const h = body.scrollHeight;
          anim = body.animate({ height: [`${h}px`, "0px"], opacity: [1, 0] }, { duration: 300, easing: "cubic-bezier(.65,0,.35,1)" });
          anim.onfinish = () => (d.open = false);
        } else {
          d.open = true;
          const h = body.scrollHeight;
          anim = body.animate({ height: ["0px", `${h}px`], opacity: [0, 1] }, { duration: 380, easing: "cubic-bezier(.22,.61,.21,1)" });
        }
      },
      { signal },
    );
  });
}

/** Stills shown in place of the 3D stage when WebGL is unavailable. */
class Fallback {
  private host = document.getElementById("fallback")!;
  private current: HTMLElement | null = null;

  constructor(private story: Story) {}

  update(time: number) {
    const { chapter, local } = this.story.chapterAt(time);
    const list = FALLBACK_STILLS[chapter.id] ?? ["hero.still"];
    const key = list[Math.min(list.length - 1, Math.floor(local * list.length))];
    const img = this.host.querySelector<HTMLElement>(`img[data-still="${key}"]`);
    this.host.classList.toggle("side-right", chapter.side === "right");
    if (img !== this.current) {
      this.current?.classList.remove("is-on");
      img?.classList.add("is-on");
      this.current = img;
    }
  }
}

/** Phone tilt drives the parallax once the visitor allows motion access. */
function deviceMotion(onTilt: (x: number, y: number) => void, signal: AbortSignal) {
  const btn = document.getElementById("motion-toggle");
  const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
  if (!btn || !DOE || !matchMedia("(pointer: coarse)").matches) return;
  btn.hidden = false;
  const listen = () => {
    window.addEventListener(
      "deviceorientation",
      (e) => {
        const x = Math.max(-1, Math.min(1, (e.gamma ?? 0) / 30));
        const y = -Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 30));
        onTilt(x, y);
      },
      { signal },
    );
    btn.hidden = true;
  };
  btn.addEventListener(
    "click",
    async () => {
      try {
        if (typeof DOE.requestPermission === "function" && (await DOE.requestPermission()) !== "granted") return;
        listen();
      } catch {
        btn.hidden = true;
      }
    },
    { signal },
  );
}

/**
 * Boots the scroll story: builds the timeline, the WebGL stage and every controller,
 * then drives them from one GSAP ticker. Returns a function that tears it all down.
 */
export function startExperience(): () => void {
  const ac = new AbortController();
  const { signal } = ac;
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || params.get("motion") === "reduced";
  html.classList.toggle("reduced", reduced);

  const story = buildStory();
  html.style.setProperty("--story-len", String(story.total));
  animateFaq(signal);

  const canvas = document.getElementById("webgl") as HTMLCanvasElement;
  const storyEl = document.getElementById("story")!;
  let stage: Stage | null = null;
  if (hasWebGL() && params.get("webgl") !== "off") {
    try {
      stage = new Stage(canvas, detectTier(), story.camStops, story.innerPlaylist, story.outerPlaylist, storyEl);
    } catch (err) {
      console.warn("WebGL init failed, using stills.", err);
    }
  }
  let fallback: Fallback | null = null;
  if (!stage) {
    html.classList.add("no-webgl");
    fallback = new Fallback(story);
  }

  const panels = new PanelDirector(story, reduced);
  const drag = stage ? new DragSpin(canvas, (x, y) => stage!.hitTest(x, y), reduced, signal) : null;
  const noDrag = { yaw: 0, pitch: 0 };
  const chaptersEl = document.getElementById("chapters");

  let lenis: Lenis | null = null;
  const easeOutQuart = (t: number) => 1 - (1 - t) ** 4;

  /** Scrolls to a point in story time. */
  const scrollToStory = (t: number, immediate = false) => {
    const range = storyEl.offsetHeight - innerHeight;
    const y = storyEl.offsetTop + (t / story.total) * range;
    if (lenis) lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: 1.8, easing: easeOutQuart });
    else window.scrollTo({ top: y, behavior: immediate || reduced ? "auto" : "smooth" });
  };
  const gotoChapter = (id: string) => {
    const ch = story.chapters.find((c) => c.id === id);
    if (ch) scrollToStory(ch.start + ch.length * (ch.hold ?? 0.5));
  };

  const chapterNav = new ChapterNav(story, gotoChapter, signal);
  const sectionNav = new SectionNav(
    story,
    storyEl,
    (el) => {
      const y = el.getBoundingClientRect().top + scrollY - 20;
      if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: easeOutQuart });
      else window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
    },
    signal,
  );

  // Colorway swatches.
  const colorway = { t: 0 };
  const swatches = [...document.querySelectorAll<HTMLElement>("#swatches .swatch")];
  const swatchName = document.getElementById("swatch-name");
  radioGroup(
    swatches,
    (i) => {
      if (swatchName) swatchName.textContent = COLORWAYS[i].name;
      gsap.to(colorway, { t: i, duration: reduced ? 0 : 1.2, ease: "power2.inOut" });
    },
    signal,
  );

  // Case and folio colours. The 3D case shows whichever accessory is in focus.
  const accColor = { case: ACCESSORY_COLORS.case[0].hex, folio: ACCESSORY_COLORS.folio[0].hex };
  let accFocus: "case" | "folio" = "case";
  const caseColor = new Color(accColor.case);
  const tweenCaseColor = () => {
    const c = new Color(accColor[accFocus]);
    gsap.to(caseColor, { r: c.r, g: c.g, b: c.b, duration: reduced ? 0 : 0.8, ease: "power2.inOut" });
  };
  (["case", "folio"] as const).forEach((kind) => {
    const buttons = [...document.querySelectorAll<HTMLElement>(`[data-acc="${kind}"] .acc__colors .swatch`)];
    radioGroup(
      buttons,
      (i) => {
        accColor[kind] = ACCESSORY_COLORS[kind][i].hex;
        if (kind === accFocus) tweenCaseColor();
      },
      signal,
    );
  });

  // Mouse (or tilt) parallax.
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduced) {
    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        parallax.tx = (e.clientX / innerWidth) * 2 - 1;
        parallax.ty = -((e.clientY / innerHeight) * 2 - 1);
      },
      { passive: true, signal },
    );
    deviceMotion((x, y) => {
      parallax.tx = x;
      parallax.ty = y;
    }, signal);
  }

  // Smooth scroll, kept in sync with ScrollTrigger and the GSAP ticker.
  const lenisRaf = (t: number) => lenis?.raf(t * 1000);
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(lenisRaf);
    gsap.ticker.lagSmoothing(0);
  }

  let storyTime = 0;
  let lastChapter = -1;
  let jumpTimer = 0;
  const trigger = ScrollTrigger.create({
    trigger: storyEl,
    start: "top top",
    end: "bottom bottom",
    animation: reduced ? undefined : story.tl,
    scrub: reduced ? false : 0.9,
    onUpdate: (self) => {
      storyTime = self.progress * story.total;
      if (!reduced) return;
      // Reduced motion: cut between chapters instead of scrubbing.
      const { chapter } = story.chapterAt(storyTime);
      if (chapter.index === lastChapter) return;
      lastChapter = chapter.index;
      canvas.style.opacity = "0";
      clearTimeout(jumpTimer);
      jumpTimer = window.setTimeout(() => {
        story.tl.time(chapter.start + chapter.length * (chapter.hold ?? 0.5));
        canvas.style.opacity = "1";
      }, 220);
    },
  });
  if (reduced) story.tl.time(story.chapters[0].start + story.chapters[0].length * (story.chapters[0].hold ?? 0));

  // Pause rendering when the story is off screen.
  let storyInView = true;
  const io = new IntersectionObserver(([entry]) => {
    storyInView = entry.isIntersecting;
    chaptersEl?.classList.toggle("is-hidden", !storyInView);
    if (!storyInView) {
      stage?.device.inner.pauseAll();
      stage?.device.outer.pauseAll();
    }
  });
  io.observe(storyEl);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) {
        stage?.device.inner.pauseAll();
        stage?.device.outer.pauseAll();
      }
    },
    { signal },
  );

  const onResize = () => stage?.resize(innerWidth, innerHeight);
  window.addEventListener("resize", onResize, { signal });
  onResize();

  const intro = { p: reduced ? 1 : 0 };
  const chargeFill = document.getElementById("charge-fill");
  const chargePct = document.getElementById("charge-pct");
  let lastCharge = -1;
  let lightTheme: boolean | null = null;
  const t0 = performance.now();
  let lastT = 0;

  const tick = () => {
    const now = (performance.now() - t0) / 1e3;
    const dt = Math.min(0.1, now - lastT);
    lastT = now;
    const tlTime = story.tl.time();
    const s = story.state;
    const t = reduced ? storyTime : tlTime;

    panels.update(t, intro.p);
    const scrollable = document.documentElement.scrollHeight - innerHeight;
    chapterNav.update(t, scrollable > 0 ? scrollY / scrollable : 0);
    sectionNav.update();

    const light = s.bgLight > 0.5;
    if (light !== lightTheme) {
      document.body.classList.toggle("is-light", light);
      lightTheme = light;
    }

    const pct = Math.round(s.charge * 100);
    if (pct !== lastCharge && chargeFill && chargePct) {
      chargeFill.style.strokeDashoffset = String(326.73 * (1 - s.charge));
      chargePct.textContent = `${pct}%`;
      lastCharge = pct;
    }

    const { chapter, local } = story.chapterAt(tlTime);
    const focus = chapter.id === "accessories" && local >= 0.5 ? "folio" : "case";
    if (focus !== accFocus) {
      accFocus = focus;
      tweenCaseColor();
    }

    fallback?.update(t);
    if (stage && storyInView && !document.hidden) {
      parallax.x += (parallax.tx - parallax.x) * 0.05;
      parallax.y += (parallax.ty - parallax.y) * 0.05;
      stage.device.m.caseMat.color.copy(caseColor);
      drag?.update(dt, chapter.index);
      stage.update({
        state: s,
        time: now,
        storyTime: tlTime,
        colorT: colorway.t,
        parallax,
        intro: intro.p,
        drag: drag ?? noDrag,
      });
      stage.render();
    }
  };
  gsap.ticker.add(tick);

  // Load: fonts count for 15%, screen textures for 85%.
  const loader = new Loader(reduced);
  let disposed = false;
  (async () => {
    let fontsReady = false;
    let textures = stage ? 0 : 1;
    const report = () => loader.setProgress(0.15 * +fontsReady + 0.85 * textures);
    await Promise.all([
      document.fonts.ready.then(() => {
        fontsReady = true;
        report();
      }),
      stage?.load((p) => {
        textures = p;
        report();
      }) ?? Promise.resolve(),
    ]).catch((err) => console.warn("Some media failed to load", err));
    if (disposed) return;
    loader.complete();
    await loader.finished;
    if (disposed) return;
    ScrollTrigger.refresh();
    sectionNav.measure();
    gsap.to(intro, { p: 1, duration: reduced ? 0 : 2.2, ease: "power2.out", delay: 0.15 });
  })();

  if (params.has("debug")) {
    Object.assign(window, {
      duo: {
        story,
        stage,
        goto: gotoChapter,
        lenis: () => lenis,
        at: (id: string, k: number) => {
          const ch = story.chapters.find((c) => c.id === id)!;
          scrollToStory(ch.start + ch.length * k, true);
        },
      },
    });
  }

  return () => {
    disposed = true;
    ac.abort();
    clearTimeout(jumpTimer);
    gsap.ticker.remove(tick);
    gsap.ticker.remove(lenisRaf);
    gsap.killTweensOf([intro, colorway, caseColor]);
    drag?.dispose();
    trigger.kill();
    story.tl.kill();
    io.disconnect();
    lenis?.destroy();
    loader.dispose();
    stage?.dispose();
    document.body.classList.remove("is-light");
    html.classList.remove("no-webgl", "reduced");
  };
}

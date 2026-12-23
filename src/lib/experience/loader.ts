/** The 0–100 counter shown while textures load. It counts smoothly and never jumps backwards. */
export class Loader {
  private el: HTMLElement;
  private num: HTMLElement;
  private target = 0;
  private shown = 0;
  private loaded = false;
  private last = -1;
  private raf = 0;
  private timer = 0;
  private resolveDone!: () => void;
  finished = new Promise<void>((r) => (this.resolveDone = r));

  constructor(private reduced: boolean) {
    this.el = document.getElementById("loader")!;
    this.num = document.getElementById("loader-num")!;
    document.documentElement.classList.add("is-loading");
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = () => {
    const goal = this.target * 100;
    if (this.reduced) this.shown = goal;
    else if (this.shown < goal) this.shown = Math.min(goal, this.shown + Math.min(1.15, Math.max(0.35, (goal - this.shown) * 0.08)));
    const n = Math.floor(this.shown + 1e-6);
    if (n !== this.last) {
      this.num.textContent = String(n);
      this.el.setAttribute("aria-valuenow", String(n));
      this.last = n;
    }
    if (this.loaded && this.shown >= 100) this.reveal();
    else this.raf = requestAnimationFrame(this.tick);
  };

  setProgress(p: number) {
    this.target = Math.max(this.target, Math.min(1, p));
  }

  complete() {
    this.target = 1;
    this.loaded = true;
  }

  private reveal() {
    this.el.classList.add("is-done");
    document.documentElement.classList.remove("is-loading");
    this.resolveDone();
    this.timer = window.setTimeout(() => (this.el.hidden = true), 1600);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    document.documentElement.classList.remove("is-loading");
  }
}

import gsap from "gsap";

const TAU = Math.PI * 2;
const MAX_PITCH = 0.45;

/** Drag the device to turn it; it coasts, and settles back when the chapter changes. */
export class DragSpin {
  yaw = 0;
  pitch = 0;
  private vYaw = 0;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private lastT = 0;
  private chapter = -1;
  private resetting: gsap.core.Tween | null = null;
  private lastHover = 0;
  private hint: HTMLElement | null;

  constructor(
    private el: HTMLElement,
    private hitTest: (x: number, y: number) => boolean,
    private reduced: boolean,
    signal: AbortSignal,
  ) {
    this.hint = document.getElementById("drag-hint");
    const opts = { signal };
    el.addEventListener("pointerdown", this.onDown, opts);
    el.addEventListener("pointermove", this.onMove, opts);
    el.addEventListener("pointerup", this.onUp, opts);
    el.addEventListener("pointercancel", this.onUp, opts);
    el.addEventListener("lostpointercapture", this.onUp, opts);
    el.addEventListener("dblclick", (e) => this.hitTest(e.clientX, e.clientY) && this.reset(0.8), opts);
    this.hint?.addEventListener("click", () => this.spin(), opts);
  }

  private onDown = (e: PointerEvent) => {
    if (e.button !== 0 || !this.hitTest(e.clientX, e.clientY)) return;
    this.resetting?.kill();
    this.dragging = true;
    this.vYaw = 0;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.lastT = performance.now();
    this.el.setPointerCapture(e.pointerId);
    this.el.classList.add("is-dragging");
    this.hint?.classList.add("is-used");
  };

  private onMove = (e: PointerEvent) => {
    if (!this.dragging) {
      if (e.pointerType === "mouse" && performance.now() - this.lastHover > 60) {
        this.lastHover = performance.now();
        this.el.classList.toggle("is-grabbable", this.hitTest(e.clientX, e.clientY));
      }
      return;
    }
    const now = performance.now();
    const dt = Math.max(1, now - this.lastT) / 1e3;
    const k = TAU / Math.max(600, innerWidth);
    const dYaw = (e.clientX - this.lastX) * k;
    this.yaw += dYaw;
    this.pitch = Math.max(-0.45, Math.min(MAX_PITCH, this.pitch + (e.clientY - this.lastY) * k * 0.6));
    this.vYaw = this.vYaw * 0.6 + (dYaw / dt) * 0.4;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.lastT = now;
  };

  private onUp = () => {
    if (!this.dragging) return;
    this.dragging = false;
    this.el.classList.remove("is-dragging");
    if (this.reduced || performance.now() - this.lastT > 80) this.vYaw = 0;
  };

  /** One full turn (the "Drag to rotate" button). */
  spin() {
    this.resetting?.kill();
    this.vYaw = 0;
    this.hint?.classList.add("is-used");
    const to = Math.round(this.yaw / TAU) * TAU + TAU;
    this.resetting = gsap.to(this, { yaw: to, pitch: 0, duration: this.reduced ? 0 : 2.2, ease: "power2.inOut" });
  }

  reset(duration = 1.2) {
    if (this.dragging) return;
    this.resetting?.kill();
    this.vYaw = 0;
    const to = Math.round(this.yaw / TAU) * TAU;
    this.resetting = gsap.to(this, {
      yaw: to,
      pitch: 0,
      duration: this.reduced ? 0 : duration,
      ease: "power3.inOut",
      onComplete: () => {
        this.yaw = 0;
      },
    });
  }

  update(dt: number, chapterIndex: number) {
    if (chapterIndex !== this.chapter) {
      if (this.chapter !== -1 && (this.yaw !== 0 || this.pitch !== 0)) this.reset();
      this.chapter = chapterIndex;
    }
    if (!this.dragging && Math.abs(this.vYaw) > 0.01) {
      this.yaw += this.vYaw * dt;
      this.vYaw *= Math.exp(-dt * 2.6);
    }
  }

  dispose() {
    this.resetting?.kill();
  }
}

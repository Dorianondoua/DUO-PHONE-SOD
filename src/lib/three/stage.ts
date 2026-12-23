import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  Euler,
  LoadingManager,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Raycaster,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Texture,
} from "three";
import type { CameraStop, StoryState } from "@/lib/story/chapters";
import { CameraPath } from "./cameraPath";
import { Device } from "./device";
import { createBackground, createEnvironment, createLights, radialTexture, type Tier } from "./environment";
import { createPostFx } from "./postfx";
import { resetXrayState } from "./materials";

const DEG = Math.PI / 180;
const FLOOR_Y = -0.66;

export type FrameInput = {
  state: StoryState;
  time: number;
  storyTime: number;
  colorT: number;
  parallax: { x: number; y: number };
  intro: number;
  drag: { yaw: number; pitch: number };
};

type Label = { el: HTMLElement; anchor: string; show: keyof StoryState };

const easeOutCubic = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export function detectTier(): Tier {
  const q = new URLSearchParams(location.search).get("quality");
  if (q === "low" || q === "mid" || q === "high") return q;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  let gpu = "";
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    if (gl && ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  } catch {
    /* no GPU info */
  }
  if (/Mali-[GT]?[4-7]\d|Adreno \(TM\) [3-5]\d\d|PowerVR|Intel\(R\) HD|SwiftShader|llvmpipe/i.test(gpu) || (coarse && cores <= 4))
    return "low";
  return coarse || cores < 8 ? "mid" : "high";
}

export function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Renderer, scene, device and camera for the pinned story stage. */
export class Stage {
  renderer: WebGLRenderer;
  scene = new Scene();
  camera = new PerspectiveCamera(30, 1, 0.05, 60);
  device: Device;
  private path: CameraPath;
  private lights: ReturnType<typeof createLights>;
  private bg: ReturnType<typeof createBackground>;
  private ground: ShadowMaterial;
  private blob: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private floorGlow: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private postfx?: ReturnType<typeof createPostFx>;
  private envMap: Texture;
  private labels: Label[] = [];
  private box = new Box3();
  private ray = new Raycaster();
  private ndc = new Vector2();
  private q = new Quaternion();
  private qIdle = new Quaternion();
  private e = new Euler();
  private v = new Vector3();
  private pos = new Vector3();
  private tgt = new Vector3();
  private w = 1;
  private h = 1;
  private mobile = false;

  constructor(
    canvas: HTMLCanvasElement,
    private tier: Tier,
    camStops: CameraStop[],
    innerPlaylist: string[],
    outerPlaylist: string[],
    labelRoot: ParentNode,
  ) {
    resetXrayState();
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.shadowMap.enabled = tier !== "low";
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.envMap = createEnvironment(this.renderer);
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 1;

    this.bg = createBackground();
    const bgQuad = new Mesh(new PlaneGeometry(2, 2), this.bg);
    bgQuad.frustumCulled = false;
    bgQuad.renderOrder = -10;
    this.scene.add(bgQuad);

    this.lights = createLights(this.scene, tier);

    this.ground = new ShadowMaterial({ color: "#000000", opacity: 0, transparent: true, depthWrite: false });
    const floor = new Mesh(new PlaneGeometry(12, 12), this.ground);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = FLOOR_Y;
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.blob = new Mesh(
      new PlaneGeometry(2.4, 1.7),
      new MeshBasicMaterial({ map: radialTexture(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    );
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.position.y = -0.659;
    this.scene.add(this.blob);

    this.floorGlow = new Mesh(
      new PlaneGeometry(6, 4),
      new MeshBasicMaterial({
        map: radialTexture("255,255,255"),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
    );
    this.floorGlow.rotation.x = -Math.PI / 2;
    this.floorGlow.position.y = -0.661;
    this.floorGlow.renderOrder = -1;
    this.scene.add(this.floorGlow);

    this.device = new Device({ hingeDetail: tier === "low" ? 0.35 : 1 });
    this.scene.add(this.device.root);
    this.device.inner.setPlaylist(innerPlaylist);
    this.device.outer.setPlaylist(outerPlaylist);
    this.path = new CameraPath(camStops);
    if (tier === "high") this.postfx = createPostFx(this.renderer, this.scene, this.camera);

    labelRoot.querySelectorAll<HTMLElement>("[data-anchor]").forEach((el) => {
      this.labels.push({ el, anchor: el.dataset.anchor!, show: (el.dataset.show ?? "explode") as keyof StoryState });
    });
  }

  async load(onProgress: (p: number) => void) {
    const manager = new LoadingManager();
    manager.onProgress = (_url, loaded, total) => onProgress(total ? loaded / total : 1);
    const cache: Record<string, HTMLImageElement> = {};
    const aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    await this.device.inner.load(manager, cache, aniso);
    await this.device.outer.load(manager, cache, aniso);
    onProgress(1);
    this.renderer.compile(this.scene, this.camera);
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.mobile = w < 768 || w / h < 0.9;
    const maxDpr = this.tier === "high" ? 2 : this.tier === "mid" ? 1.5 : 1.25;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? Math.min(1.5, maxDpr) : maxDpr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.postfx?.setSize(w, h);
    this.bg.uniforms.uRes.value.set(w, h);
  }

  update(f: FrameInput) {
    const s = f.state;
    const d = this.device;
    d.setColorway(f.colorT);
    d.setFold(s.fold);
    d.setExplode(s.explode);
    d.setXray(s.xray, s.explode);
    d.setInternals({ heat: s.heat, battery: s.battery, flow: s.flow, time: f.time });
    d.setFlare(s.flare);
    d.setCase(s.caseIn, s.kick);

    // Orientation from the timeline, plus a gentle idle sway on the hero.
    this.q.set(s.qx, s.qy, s.qz, s.qw).normalize();
    if (s.idle > 0.001) {
      this.e.set(Math.sin(f.time * 0.45) * 0.05 * s.idle, Math.sin(f.time * 0.3) * 0.3 * s.idle, 0);
      this.q.premultiply(this.qIdle.setFromEuler(this.e));
    }
    d.orient.quaternion.copy(this.q);
    d.spin.rotation.set(f.drag.pitch, s.spin * DEG + f.drag.yaw, 0);

    // Intro: the device rises and grows into place.
    const intro = easeOutCubic(f.intro);
    d.root.position.set(s.px, s.py - 0.18 * (1 - intro), s.pz);
    d.root.scale.setScalar(s.scale * (0.86 + 0.14 * intro));
    d.root.updateMatrixWorld(true);

    // Grounded poses: drop the device onto the floor.
    if (s.ground > 0.001) {
      this.box.makeEmpty();
      for (const m of d.hullMeshes()) this.box.expandByObject(m);
      d.root.position.y += (FLOOR_Y - this.box.min.y) * s.ground;
      d.root.updateMatrixWorld(true);
      this.box.getCenter(this.v);
      this.blob.position.x = this.floorGlow.position.x = this.v.x;
      this.blob.position.z = this.floorGlow.position.z = this.v.z;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.ground.opacity = 0.38 * s.ground * (1 - s.bgLight * 0.5);
    this.blob.material.opacity = (this.tier === "low" ? 0.75 : 0.45) * s.ground;
    this.blob.visible = s.ground > 0.001;
    this.floorGlow.material.opacity = 0.16 * s.ground * (1 - s.bgLight);
    this.floorGlow.visible = this.blob.visible;

    d.inner.update(s.inner, {
      uBright: s.innerOn,
      uSweep: s.sweep,
      uSweepAmt: s.sweepAmt,
      uGlow: s.glow,
      uTime: f.time,
      uUdc: s.udc,
    });
    d.outer.update(s.outer, { uBright: s.outerOn, uTime: f.time });

    this.bg.uniforms.uLight.value = s.bgLight;
    this.bg.uniforms.uTime.value = f.time;
    this.bg.uniforms.uHero.value = 1 - 0.7 * MathUtils.smoothstep(f.storyTime, 40, 180);
    this.bg.uniforms.uReveal.value = 1 - (1 - Math.min(1, f.intro * 1.15)) ** 3;
    this.lights.setRim(f.storyTime * 0.012 + s.spin * DEG + Math.sin(f.time * 0.25) * 0.25, s.bgLight);

    // Camera.
    this.path.resolve(d.anchors);
    this.path.evaluate(s.cam, this.pos, this.tgt);
    const pullBack = this.mobile ? Math.min(2.3, Math.max(1, 0.95 / this.camera.aspect)) : 1;
    if (this.mobile) {
      // On narrow screens, keep wide shots centred on the device itself.
      const k = MathUtils.smoothstep(this.pos.distanceTo(this.tgt), 1.6, 2.6) * 0.9;
      if (k > 0) {
        this.box.makeEmpty();
        for (const m of d.hullMeshes()) this.box.expandByObject(m);
        this.box.getCenter(this.v);
        const dx = (this.v.x - this.tgt.x) * k;
        const dz = (this.v.z - this.tgt.z) * k;
        this.pos.x += dx;
        this.tgt.x += dx;
        this.pos.z += dz;
        this.tgt.z += dz;
      }
    }
    if (pullBack !== 1) this.pos.sub(this.tgt).multiplyScalar(pullBack).add(this.tgt);
    const dist = this.pos.distanceTo(this.tgt);
    this.pos.x += f.parallax.x * 0.025 * dist;
    this.pos.y += f.parallax.y * 0.018 * dist;
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.tgt);

    // Shift the frame so the device sits beside the copy.
    const fx = this.mobile ? 0 : s.frameX;
    const fy = this.mobile ? 0.15 : s.frameY;
    this.camera.setViewOffset(this.w, this.h, -fx * this.w, fy * this.h, this.w, this.h);
    this.camera.updateMatrixWorld();
    this.updateLabels(s);
  }

  private updateLabels(s: StoryState) {
    for (const l of this.labels) {
      const anchor = this.device.anchors[l.anchor];
      const o = Math.min(1, Math.max(0, s[l.show] * 1.4 - 0.4));
      if (!anchor || o <= 0.01) {
        if (l.el.style.opacity !== "0") l.el.style.opacity = "0";
        continue;
      }
      anchor.getWorldPosition(this.v).project(this.camera);
      const x = (this.v.x * 0.5 + 0.5) * this.w;
      const y = (-this.v.y * 0.5 + 0.5) * this.h;
      l.el.style.opacity = String(o);
      l.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  }

  /** True when the pointer is over a visible part of the device. */
  hitTest(x: number, y: number) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    return this.ray.intersectObject(this.device.root, true).some((hit) => {
      for (let o: typeof hit.object | null = hit.object; o; o = o.parent) if (!o.visible) return false;
      return true;
    });
  }

  render() {
    if (this.postfx) this.postfx.render();
    else this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.device.dispose();
    this.postfx?.dispose();
    this.envMap.dispose();
    this.bg.dispose();
    this.ground.dispose();
    this.blob.material.map?.dispose();
    this.blob.material.dispose();
    this.floorGlow.material.map?.dispose();
    this.floorGlow.material.dispose();
    this.renderer.dispose();
  }
}

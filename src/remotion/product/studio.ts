import {
  ACESFilmicToneMapping,
  Box3,
  LoadingManager,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Texture,
} from "three";
import type { Pose, Vec3 } from "@/lib/story/chapters";
import { poseToQuaternion } from "@/lib/story/timeline";
import { Device } from "@/lib/three/device";
import { createEnvironment, createLights, radialTexture } from "@/lib/three/environment";

const DEG = Math.PI / 180;

/** Everything a shot sets on one frame. */
export type ShotState = {
  fold: number;
  /** Orientation; `from`/`to` are slerped by `poseT` so any two poses blend smoothly. */
  pose: { from: Pose; to?: Pose; t?: number };
  spin?: number;
  innerOn: number;
  outerOn: number;
  sweep?: number;
  sweepAmt?: number;
  flare?: number;
  explode?: number;
  colorway?: number;
  camera: { pos: Vec3; target: Vec3 };
};

/**
 * A white product studio around the procedural phone, rendered on demand.
 * Each frame is drawn from its own state only, so Remotion can render any frame in any order.
 */
export class ProductStudio {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera: PerspectiveCamera;
  private env: Texture;
  private shadow: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private box = new Box3();
  private size = new Vector3();
  private center = new Vector3();
  device: Device;
  private qa = new Quaternion();
  private qb = new Quaternion();

  constructor(canvas: HTMLCanvasElement, width: number, height: number, screens: { inner: string; outer: string }) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.setClearColor("#ffffff", 1);

    this.env = createEnvironment(this.renderer);
    this.scene.environment = this.env;
    createLights(this.scene, "high");

    // A soft contact shadow, sized to the device every frame, so it sits in the frame instead of floating.
    this.shadow = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({ map: radialTexture(), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadow);

    this.camera = new PerspectiveCamera(30, width / height, 0.05, 60);
    this.device = new Device({ hingeDetail: 1 });
    this.device.inner.setPlaylist([screens.inner]);
    this.device.outer.setPlaylist([screens.outer]);
    this.scene.add(this.device.root);
  }

  async load(resolve: (src: string) => string) {
    const manager = new LoadingManager();
    const cache: Record<string, HTMLImageElement> = {};
    const aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    await this.device.inner.load(manager, cache, aniso, resolve);
    await this.device.outer.load(manager, cache, aniso, resolve);
    this.renderer.compile(this.scene, this.camera);
  }

  /** World position of a point given in a device anchor's space (e.g. 0.6 in front of the lens). */
  anchorPoint(anchor: string, local: Vec3): Vec3 {
    this.device.root.updateMatrixWorld(true);
    const p = this.device.anchors[anchor].localToWorld(new Vector3(...local));
    return [p.x, p.y, p.z];
  }

  /** Applies the pose and fold only, so anchors can be measured before the camera is placed. */
  pose(s: ShotState) {
    const d = this.device;
    d.setFold(s.fold);
    this.qa.copy(poseToQuaternion(s.pose.from, s.fold));
    if (s.pose.to) {
      this.qb.copy(poseToQuaternion(s.pose.to, s.fold));
      this.qa.slerp(this.qb, s.pose.t ?? 0);
    }
    d.orient.quaternion.copy(this.qa);
    d.spin.rotation.set(0, (s.spin ?? 0) * DEG, 0);
    d.root.updateMatrixWorld(true);
  }

  draw(s: ShotState, time: number) {
    const d = this.device;
    this.pose(s);
    d.setColorway(s.colorway ?? 0);
    d.setExplode(s.explode ?? 0);
    d.setXray(0, s.explode ?? 0);
    d.setInternals({ heat: 0, battery: 0, flow: 0, time });
    d.setFlare(s.flare ?? 0);
    d.setCase(0, 0);
    d.inner.update(0, {
      uBright: s.innerOn,
      uSweep: s.sweep ?? -0.3,
      uSweepAmt: s.sweepAmt ?? 0,
      uGlow: 0,
      uTime: time,
      uUdc: 0,
    });
    d.outer.update(0, { uBright: s.outerOn, uTime: time });

    this.camera.position.set(...s.camera.pos);
    this.camera.lookAt(...s.camera.target);
    this.camera.updateMatrixWorld();
    this.placeShadow();
    this.renderer.render(this.scene, this.camera);
  }

  private placeShadow() {
    this.box.makeEmpty();
    for (const m of this.device.hullMeshes()) this.box.expandByObject(m);
    this.box.getSize(this.size);
    this.box.getCenter(this.center);
    this.shadow.position.set(this.center.x, this.box.min.y - 0.015, this.center.z);
    this.shadow.scale.set(this.size.x * 1.35 + 0.25, this.size.z * 1.35 + 0.35, 1);
  }

  dispose() {
    this.device.dispose();
    this.env.dispose();
    this.shadow.geometry.dispose();
    this.shadow.material.map?.dispose();
    this.shadow.material.dispose();
    this.renderer.dispose();
  }
}

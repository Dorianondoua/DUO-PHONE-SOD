import { CatmullRomCurve3, MathUtils, Vector3, type Object3D } from "three";
import type { CameraStop } from "@/lib/story/chapters";

/**
 * Camera stops joined by centripetal Catmull-Rom splines. The timeline tweens a
 * fractional stop index, so the camera glides through the stops instead of cutting.
 * A stop with `anchor` follows a point on the device (e.g. the main lens).
 */
export class CameraPath {
  private posPts: Vector3[];
  private tgtPts: Vector3[];
  private posCurve: CatmullRomCurve3;
  private tgtCurve: CatmullRomCurve3;
  private tmp = new Vector3();

  constructor(private stops: CameraStop[]) {
    let lastTarget: [number, number, number] = [0, 0, 0];
    this.posPts = stops.map((s) => new Vector3(...s.pos));
    this.tgtPts = stops.map((s) => {
      if (s.target) lastTarget = s.target;
      return new Vector3(...(s.target ?? (s.anchor ? [0, 0, 0] : lastTarget)));
    });
    if (stops.length === 1) {
      this.posPts.push(this.posPts[0].clone());
      this.tgtPts.push(this.tgtPts[0].clone());
    }
    this.posCurve = new CatmullRomCurve3(this.posPts, false, "centripetal");
    this.tgtCurve = new CatmullRomCurve3(this.tgtPts, false, "centripetal");
  }

  /** Moves anchored stops to where their anchors are this frame. */
  resolve(anchors: Record<string, Object3D>) {
    this.stops.forEach((s, i) => {
      if (!s.anchor) return;
      const a = anchors[s.anchor];
      if (!a) return;
      this.posPts[i].copy(a.localToWorld(this.tmp.set(...s.pos)));
      this.tgtPts[i].copy(a.localToWorld(this.tmp.set(...(s.target ?? [0, 0, 0]))));
    });
  }

  evaluate(index: number, pos: Vector3, target: Vector3) {
    const segs = Math.max(1, this.posPts.length - 1);
    const u = MathUtils.clamp(index / segs, 0, 1);
    this.posCurve.getPoint(u, pos);
    this.tgtCurve.getPoint(u, target);
  }
}

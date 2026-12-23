import { Easing, interpolate } from "remotion";
import type { Vec3 } from "@/lib/story/chapters";
import { DeviceStudio, type Shot } from "./DeviceStudio";
import type { ShotState } from "./studio";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const inOut = Easing.inOut(Easing.cubic);
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Closed → fully open, turning to face the camera; a light sweep crosses the display at the end. */
const unfold: Shot = ({ frame }) => {
  const t = interpolate(frame, [12, 92], [0, 1], { ...clamp, easing: inOut });
  return {
    fold: 180 * t,
    pose: { from: { euler: [6, -26, 0] }, to: { euler: [0, 0, 0] }, t },
    outerOn: interpolate(frame, [16, 40], [1, 0], clamp),
    innerOn: interpolate(frame, [40, 76], [0, 1], clamp),
    sweep: interpolate(frame, [86, 118], [-0.3, 1.3], clamp),
    sweepAmt: interpolate(frame, [84, 90, 112, 118], [0, 1, 1, 0], clamp),
    camera: { pos: [0, 0.04, 3.35], target: [0, 0, 0] },
  };
};

/** One full turn of the closed phone. First and last frames match, so it loops seamlessly. */
const turntable: Shot = ({ frame, duration }) => ({
  fold: 0,
  pose: { from: { euler: [4, 0, 0] } },
  spin: (frame / duration) * 360,
  outerOn: 1,
  innerOn: 0,
  camera: { pos: [0, 0.08, 3.3], target: [0, 0, 0] },
});

/** From the back of the phone into the main lens, ending on a lens flare. */
const cameras: Shot = ({ frame, anchor }) => {
  const k = interpolate(frame, [10, 66], [0, 1], { ...clamp, easing: inOut });
  const base: ShotState = {
    fold: 0,
    pose: { from: { euler: [-4, 200, 0] }, to: { euler: [0, 186, 0] }, t: k },
    outerOn: 1,
    innerOn: 0,
    flare: interpolate(frame, [62, 70, 82, 90], [0, 1, 1, 0], clamp),
    camera: { pos: [0, 0, 3.3], target: [0, 0, 0] },
  };
  // Measure the lens for this pose, then fly from the wide shot to just in front of it.
  const closePos = anchor("lens", [0.05, 0.03, -0.7], base);
  const closeTgt = anchor("lens", [0, 0, 0], base);
  return {
    ...base,
    camera: { pos: lerp3([0, 0.02, 3.3], closePos, k), target: lerp3([0, 0, 0], closeTgt, k) },
  };
};

export const ProductUnfold = () => <DeviceStudio shot={unfold} />;
export const ProductTurntable = () => <DeviceStudio shot={turntable} />;
export const ProductCameras = () => <DeviceStudio shot={cameras} />;

/** Original renders of the procedural model. Rendered to /public/assets/videos with `npm run render:films`. */
export const PRODUCT_FILMS = [
  { id: "duo-unfold", component: ProductUnfold, frames: 120, width: 1260, height: 612 },
  { id: "duo-turntable", component: ProductTurntable, frames: 150, width: 960, height: 720 },
  { id: "duo-cameras", component: ProductCameras, frames: 96, width: 960, height: 720 },
] as const;

import gsap from "gsap";
import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import {
  CHAPTERS,
  INITIAL_STATE,
  type CameraStop,
  type ChapterDef,
  type KeyValues,
  type Pose,
  type StoryState,
} from "./chapters";

export type Chapter = ChapterDef & { index: number; start: number; end: number };

export type Story = {
  tl: gsap.core.Timeline;
  state: StoryState;
  chapters: Chapter[];
  total: number;
  camStops: CameraStop[];
  innerPlaylist: string[];
  outerPlaylist: string[];
  chapterAt: (t: number) => { chapter: Chapter; local: number };
};

const DEG = Math.PI / 180;
const basis = new Matrix4();

/** Turns a pose into a quaternion. Hinge poses depend on the fold angle at that moment. */
export function poseToQuaternion(pose: Pose, fold: number): Quaternion {
  if ("euler" in pose) {
    return new Quaternion().setFromEuler(
      new Euler(pose.euler[0] * DEG, pose.euler[1] * DEG, pose.euler[2] * DEG, "XYZ"),
    );
  }
  // Direction of the inner display's normal in the device frame, for this fold angle.
  const open = (180 - fold) * DEG;
  let cx = 1 - Math.cos(open);
  let sy = Math.sin(open);
  const len = Math.hypot(cx, sy);
  if (len < 1e-5) {
    cx = 0;
    sy = 1;
  } else {
    cx /= len;
    sy /= len;
  }
  const hinge = new Vector3(...pose.hinge).normalize();
  const inner = new Vector3(...pose.inner);
  inner.addScaledVector(hinge, -inner.dot(hinge)).normalize();
  const side = new Vector3().crossVectors(hinge, inner);
  const x = inner.clone().multiplyScalar(cx).addScaledVector(side, sy);
  const z = new Vector3().crossVectors(x, hinge);
  basis.makeBasis(x, hinge, z);
  const q = new Quaternion().setFromRotationMatrix(basis);
  if (pose.yaw) q.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), pose.yaw * DEG));
  return q;
}

export function buildStory(): Story {
  const state: StoryState = { ...INITIAL_STATE };
  const camStops: CameraStop[] = [];
  const innerPlaylist: string[] = [];
  const outerPlaylist: string[] = [];
  const lastQ = new Quaternion();
  let fold = state.fold;
  let cursor = 0;

  const chapters: Chapter[] = CHAPTERS.map((c, index) => {
    const ch = { ...c, index, start: cursor, end: cursor + c.length };
    cursor += c.length;
    return ch;
  });
  const total = cursor;

  /** Resolves a key into plain numeric tween targets. */
  const resolve = (to: KeyValues, sideSign: number): Partial<StoryState> => {
    const out: Partial<StoryState> = {};
    for (const [k, v] of Object.entries(to)) {
      if (typeof v === "number" && k in INITIAL_STATE) out[k as keyof StoryState] = v;
    }
    if (to.frameX !== undefined) out.frameX = to.frameX * sideSign;
    if (to.fold !== undefined) fold = to.fold;
    if (to.pose) {
      const q = poseToQuaternion(to.pose, fold);
      // Keep quaternions in the same hemisphere so the tween takes the short way round.
      if (q.dot(lastQ) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      lastQ.copy(q);
      Object.assign(out, { qx: q.x, qy: q.y, qz: q.z, qw: q.w });
    }
    if (to.camera) {
      camStops.push(to.camera);
      out.cam = camStops.length - 1;
    }
    if (to.innerScreen) {
      innerPlaylist.push(to.innerScreen);
      out.inner = innerPlaylist.length - 1;
    }
    if (to.outerScreen) {
      outerPlaylist.push(to.outerScreen);
      out.outer = outerPlaylist.length - 1;
    }
    return out;
  };
  const sign = (c: ChapterDef) => (c.side === "left" ? 1 : -1);

  if (chapters[0].initial) Object.assign(state, resolve(chapters[0].initial, sign(chapters[0])));

  const tl = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut" } });
  for (const ch of chapters) {
    const keys = [...ch.keys].sort((a, b) => a.at - b.at);
    for (const key of keys) {
      const vars = resolve(key.to, sign(ch));
      tl.to(
        state,
        {
          ...vars,
          duration: Math.max(0.001, (key.dur ?? 0.25) * ch.length),
          ease: key.ease ?? "power2.inOut",
          immediateRender: false,
        },
        ch.start + key.at * ch.length,
      );
    }
  }
  // Pad the timeline so its duration equals the story length.
  tl.set({}, {}, total);

  return {
    tl,
    state,
    chapters,
    total,
    camStops,
    innerPlaylist,
    outerPlaylist,
    chapterAt: (t: number) => {
      const c = MathUtils.clamp(t, 0, total - 1e-6);
      const chapter = chapters.find((ch) => c >= ch.start && c < ch.end) ?? chapters[chapters.length - 1];
      return { chapter, local: (c - chapter.start) / chapter.length };
    },
  };
}

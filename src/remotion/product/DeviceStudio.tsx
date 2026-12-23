import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ProductStudio, type ShotState } from "./studio";

export type ShotContext = {
  frame: number;
  fps: number;
  duration: number;
  /** World position of a point in a device anchor's space, for the current pose. */
  anchor: (name: string, local: [number, number, number], pose: ShotState) => [number, number, number];
};

export type Shot = (ctx: ShotContext) => ShotState;

type Props = { shot: Shot; inner?: string; outer?: string };

/** Hosts the 3D product studio in a composition and draws one frame per Remotion frame. */
export function DeviceStudio({ shot, inner = "screen.inner.lock", outer = "screen.outer.lock" }: Props) {
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const studio = useRef<ProductStudio | null>(null);
  const latest = useRef({ frame, shot });
  const [handle] = useState(() => delayRender("Loading the 3D studio"));
  const [ready, setReady] = useState(false);

  const draw = (f: number, s: Shot) => {
    const st = studio.current;
    if (!st) return;
    const ctx: ShotContext = {
      frame: f,
      fps,
      duration: durationInFrames,
      anchor: (name, local, pose) => {
        st.pose(pose);
        return st.anchorPoint(name, local);
      },
    };
    st.draw(s(ctx), f / fps);
  };

  useEffect(() => {
    const st = new ProductStudio(canvas.current!, width, height, { inner, outer });
    studio.current = st;
    let alive = true;
    st.load((src) => staticFile(src.replace(/^\//, "")))
      .then(() => {
        if (!alive) return;
        draw(latest.current.frame, latest.current.shot);
        setReady(true);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
    return () => {
      alive = false;
      st.dispose();
      studio.current = null;
    };
    // The studio is built once per composition size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height, inner, outer]);

  useLayoutEffect(() => {
    latest.current = { frame, shot };
    if (ready) draw(frame, shot);
  });

  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <canvas ref={canvas} width={width} height={height} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
}

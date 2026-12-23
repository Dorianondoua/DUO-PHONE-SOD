import { AbsoluteFill, Html5Video, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export const FPS = 30;

/**
 * Films used on the page, rendered from the site's own 3D model by the compositions in ./product
 * (`npm run render:films`). Durations are the clips' own lengths, so a loop is seamless.
 */
export const FILMS = {
  unfold: { src: "assets/videos/duo-unfold.mp4", frames: 120, width: 1260, height: 612 },
  turntable: { src: "assets/videos/duo-turntable.mp4", frames: 150, width: 960, height: 720 },
  cameras: { src: "assets/videos/duo-cameras.mp4", frames: 96, width: 960, height: 720 },
} as const;

export const HERO_STILL = { src: "assets/images/design-hero.webp", frames: 240, width: 1260, height: 612 } as const;

export type FilmProps = { src: string };

/** A product film on white, letterboxed like the gallery tiles. */
export function FilmClip({ src }: FilmProps) {
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Html5Video src={staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: "contain" }} />
    </AbsoluteFill>
  );
}

/** The hero still, breathing slowly. Starts and ends at the same scale so it loops cleanly. */
export function HeroStill({ src }: FilmProps) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const k = Math.sin((frame / durationInFrames) * Math.PI);
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Img
        src={staticFile(src)}
        style={{ width: "100%", height: "100%", objectFit: "contain", transform: `scale(${1 + 0.025 * k})` }}
      />
    </AbsoluteFill>
  );
}

const FONT = `"Inter Tight", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif`;

function Caption({ eyebrow, title }: { eyebrow: string; title: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 6, fps, config: { damping: 200 } });
  return (
    <div
      style={{
        position: "absolute",
        left: 96,
        bottom: 84,
        fontFamily: FONT,
        color: "#1d1d1f",
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
      }}
    >
      <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: "0.14em", fontVariant: "all-small-caps", color: "#5f5f66" }}>
        {eyebrow}
      </div>
      <div style={{ fontSize: 84, fontWeight: 300, letterSpacing: "-0.035em", lineHeight: 1.02 }}>{title}</div>
    </div>
  );
}

function Shot({ children, eyebrow, title }: { children: React.ReactNode; eyebrow: string; title: string }) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const fade = interpolate(frame, [0, 10, durationInFrames - 10, durationInFrames], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ background: "#f5f5f3", opacity: fade }}>
      <AbsoluteFill style={{ padding: "80px 120px 220px" }}>{children}</AbsoluteFill>
      <Caption eyebrow={eyebrow} title={title} />
    </AbsoluteFill>
  );
}

const contain = { width: "100%", height: "100%", objectFit: "contain" } as const;

/** A 16-second promo cut of the films, for the portfolio (render with `npm run render:promo`). */
export function Promo() {
  const shots = [
    { frames: 120, eyebrow: "Closed", title: "iPhone Duo.", node: <Img src={staticFile(HERO_STILL.src)} style={contain} /> },
    {
      frames: FILMS.unfold.frames,
      eyebrow: "01 · Unfold",
      title: "Opens to 7.6 inches.",
      node: <Html5Video src={staticFile(FILMS.unfold.src)} muted style={contain} />,
    },
    {
      frames: FILMS.turntable.frames,
      eyebrow: "02 · Design",
      title: "Titanium, all the way round.",
      node: <Html5Video src={staticFile(FILMS.turntable.src)} muted style={contain} />,
    },
    {
      frames: FILMS.cameras.frames,
      eyebrow: "06 · Cameras",
      title: "Two 48MP cameras.",
      node: <Html5Video src={staticFile(FILMS.cameras.src)} muted style={contain} />,
    },
  ];
  let from = 0;
  return (
    <AbsoluteFill style={{ background: "#f5f5f3" }}>
      {shots.map((s) => {
        const seq = (
          <Sequence key={s.title} from={from} durationInFrames={s.frames}>
            <Shot eyebrow={s.eyebrow} title={s.title}>
              {s.node}
            </Shot>
          </Sequence>
        );
        from += s.frames;
        return seq;
      })}
    </AbsoluteFill>
  );
}

export const PROMO_FRAMES = 120 + FILMS.unfold.frames + FILMS.turntable.frames + FILMS.cameras.frames;

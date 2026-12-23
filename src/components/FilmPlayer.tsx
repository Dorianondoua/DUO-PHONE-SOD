"use client";

import { Player, type PlayerRef } from "@remotion/player";
import { useEffect, useRef, type ComponentType } from "react";
import { FPS, type FilmProps } from "@/remotion/compositions";

export type Clip = { src: string; frames: number; width: number; height: number };

/** A looping, muted Remotion Player that plays only while its tile is on screen. */
export default function FilmPlayer({ component, clip }: { component: ComponentType<FilmProps>; clip: Clip }) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<PlayerRef>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        const p = player.current;
        if (!p) return;
        if (entry.isIntersecting && !reduced) p.play();
        else p.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={host} style={{ width: "100%", height: "100%" }}>
      <Player
        ref={player}
        component={component}
        inputProps={{ src: clip.src }}
        durationInFrames={clip.frames}
        fps={FPS}
        compositionWidth={clip.width}
        compositionHeight={clip.height}
        style={{ width: "100%", height: "100%" }}
        loop
        initiallyMuted
        controls={false}
        clickToPlay={false}
        doubleClickToFullscreen={false}
        spaceKeyToPlayOrPause={false}
        acknowledgeRemotionLicense
      />
    </div>
  );
}

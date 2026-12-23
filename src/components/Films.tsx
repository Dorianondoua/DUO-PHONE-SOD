"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { FILMS, FilmClip, HERO_STILL, HeroStill, type FilmProps } from "@/remotion/compositions";
import type { Clip } from "./FilmPlayer";

/** Remotion's Player reads the clock, so it only renders in the browser. */
const FilmPlayer = dynamic(() => import("./FilmPlayer"), { ssr: false });

type Tile = { id: string; wide?: boolean; caption: string; label: string; component: ComponentType<FilmProps>; clip: Clip };

const TILES: Tile[] = [
  {
    id: "unfold",
    wide: true,
    caption: "Opens to 7.6 inches.",
    label: "iPhone Duo unfolding into its 7.6-inch display",
    component: FilmClip,
    clip: FILMS.unfold,
  },
  {
    id: "turntable",
    caption: "Titanium, all the way round.",
    label: "iPhone Duo turning a full circle, closed",
    component: FilmClip,
    clip: FILMS.turntable,
  },
  {
    id: "cameras",
    caption: "Two 48MP cameras.",
    label: "The camera moves in on the two rear lenses as a flare crosses them",
    component: FilmClip,
    clip: FILMS.cameras,
  },
  {
    id: "heroStill",
    wide: true,
    caption: "Closed, open and everything in between.",
    label: "iPhone Duo closed, open and half-folded, in Star White",
    component: HeroStill,
    clip: HERO_STILL,
  },
];

export function Films() {
  return (
    <section className="films" aria-labelledby="h-films">
      <div className="wrap">
        <p className="eyebrow">In motion</p>
        <h2 id="h-films" className="title">
          See it open.
        </h2>
        <div className="films__grid">
          {TILES.map((t) => (
            <figure key={t.id} className={`films__item${t.wide ? " films__item--wide" : ""}`} aria-label={t.label}>
              <FilmPlayer component={t.component} clip={t.clip} />
              <figcaption>{t.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

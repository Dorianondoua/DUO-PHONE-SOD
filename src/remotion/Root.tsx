import { loadFont } from "@remotion/google-fonts/InterTight";
import { Composition } from "remotion";
import { FILMS, FilmClip, FPS, HERO_STILL, HeroStill, Promo, PROMO_FRAMES } from "./compositions";
import { PRODUCT_FILMS } from "./product/shots";

// The site loads Inter Tight through next/font; Studio and CLI renders load it here.
loadFont("normal", { weights: ["300", "600"], subsets: ["latin"] });

/** Remotion Studio / CLI entry: every composition the site uses, plus the promo cut. */
export function RemotionRoot() {
  return (
    <>
      {Object.entries(FILMS).map(([id, f]) => (
        <Composition
          key={id}
          id={`film-${id}`}
          component={FilmClip}
          durationInFrames={f.frames}
          fps={FPS}
          width={f.width}
          height={f.height}
          defaultProps={{ src: f.src }}
        />
      ))}
      <Composition
        id="hero-still"
        component={HeroStill}
        durationInFrames={HERO_STILL.frames}
        fps={FPS}
        width={HERO_STILL.width}
        height={HERO_STILL.height}
        defaultProps={{ src: HERO_STILL.src }}
      />
      <Composition id="promo" component={Promo} durationInFrames={PROMO_FRAMES} fps={FPS} width={1920} height={1080} />
      {PRODUCT_FILMS.map((f) => (
        <Composition key={f.id} id={f.id} component={f.component} durationInFrames={f.frames} fps={FPS} width={f.width} height={f.height} />
      ))}
    </>
  );
}

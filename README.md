# iPhone Duo — 3D scroll story

A product landing page for a fictional foldable iPhone, with a 3D scroll story. The phone is built entirely in code with Three.js: it unfolds, explodes into its layers, shows its internals in X-ray and poses on a table as you scroll.

**Stack:** Next.js 16 (App Router) · TypeScript · Three.js (WebGL) · GSAP + ScrollTrigger · Lenis · Remotion

> Unofficial design concept, not affiliated with Apple. The original concept and tutorial are by Sergei Chyrkov; this is a rebuild in Next.js.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (static)
```

Useful URL flags: `?quality=low|mid|high` (force a GPU tier), `?motion=reduced`, `?webgl=off` (still-image fallback), `?debug` (exposes `window.duo`, e.g. `duo.goto("cameras")`).

## How it works

| Piece | Where |
| --- | --- |
| Story script: 13 chapters, keyframes for fold, pose, camera, effects | `src/lib/story/chapters.ts` |
| Script → one paused GSAP timeline, scrubbed by ScrollTrigger | `src/lib/story/timeline.ts` |
| Procedural foldable phone (hinge, layers, cameras, case, internals) | `src/lib/three/device.ts` |
| Display shader: crossfade, light sweep, under-display camera, Siri glow | `src/lib/three/screen.ts` |
| Renderer, floor and shadows, camera spline, labels, picking | `src/lib/three/stage.ts`, `cameraPath.ts` |
| Studio lighting, PMREM environment, animated background shader | `src/lib/three/environment.ts` |
| Bloom (high tier only) | `src/lib/three/postfx.ts` |
| Copy panels, counters, nav, drag-to-rotate, loader | `src/lib/experience/*` |
| Remotion compositions (film gallery + promo cut) | `src/remotion/*` |
| Product films rendered from the 3D model (unfold, turntable, cameras) | `src/remotion/product/*` |

The page markup is rendered by React (`src/components`). `startExperience()` boots the WebGL stage once on mount and returns a cleanup function, so it survives React Strict Mode and hot reload.

## Remotion

The "In motion" gallery plays Remotion compositions through `@remotion/player`. The same compositions can be opened in the Studio or rendered to video:

```bash
npm run remotion:studio
npm run render:films   # → public/assets/videos/duo-*.mp4, rendered from the 3D model
npm run render:promo   # → out/promo.mp4 (16 s, 1080p)
```

The gallery films are not stock footage: `src/remotion/product` drives the same `Device` class the page uses, frame by frame. Each shot is a pure function of the frame number (`shots.tsx`) that returns the fold, pose, screen and camera, and `ProductStudio` (`studio.ts`) draws it with Three.js while Remotion waits on `delayRender`. To make a new film, add a shot function and an entry in `PRODUCT_FILMS`, preview it in the Studio, then render it. Renders use `--gl=angle` so WebGL runs on the GPU; if Remotion can't download its browser, add `--browser-executable` with the path to your Chrome.

## Make it yours

Put your name and link in `src/lib/site.ts`, and set `SITE_URL` when you deploy, so the Open Graph images get absolute URLs.

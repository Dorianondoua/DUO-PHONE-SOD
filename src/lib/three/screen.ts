import {
  DataTexture,
  ImageLoader,
  type LoadingManager,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  Vector2,
  VideoTexture,
} from "three";
import { media } from "@/lib/media";

type ScreenOptions = { gloss: number; aspect: number; udc?: [number, number] };

/**
 * Display shader: crossfades two screen images and adds glass effects
 * (a light sweep, Fresnel, the under-display camera ring and the Siri edge glow).
 */
export function createScreenMaterial(o: ScreenOptions) {
  return new ShaderMaterial({
    uniforms: {
      mapA: { value: null },
      mapB: { value: null },
      uMix: { value: 0 },
      uBright: { value: 0 },
      uSweep: { value: -0.3 },
      uSweepAmt: { value: 0 },
      uGlow: { value: 0 },
      uTime: { value: 0 },
      uGloss: { value: o.gloss },
      uOpacity: { value: 1 },
      uUdc: { value: 0 },
      uUdcPos: { value: new Vector2(...(o.udc ?? [-1, -1])) },
      uAspect: { value: o.aspect },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vNw; varying vec3 vPw;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPw = wp.xyz;
        vNw = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D mapA; uniform sampler2D mapB;
      uniform float uMix, uBright, uSweep, uSweepAmt, uGlow, uTime, uGloss, uOpacity, uUdc, uAspect;
      uniform vec2 uUdcPos;
      varying vec2 vUv; varying vec3 vNw; varying vec3 vPw;
      void main() {
        vec3 a = texture2D(mapA, vUv).rgb;
        vec3 b = texture2D(mapB, vUv).rgb;
        vec3 col = mix(a, b, uMix) * uBright;

        vec3 V = normalize(cameraPosition - vPw);
        vec3 N = normalize(vNw);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fres = pow(1.0 - ndv, 4.0);

        // Light sweep: a tight glare on glossy glass, a soft wide bloom on nano-texture.
        float d = (vUv.x * uAspect + vUv.y) / (uAspect + 1.0) - uSweep;
        float band = exp(-d * d * mix(30.0, 900.0, uGloss));
        col += vec3(1.0, 0.98, 0.95) * band * uSweepAmt * mix(0.16, 0.9, uGloss);
        col += vec3(0.62, 0.68, 0.8) * fres * mix(0.04, 0.22, uGloss);

        // Under-display camera: a faint ring that appears on cue.
        vec2 du = (vUv - uUdcPos) * vec2(uAspect, 1.0);
        float r = length(du);
        float ring = smoothstep(0.016, 0.012, r) - smoothstep(0.012, 0.008, r) * 0.6;
        col = mix(col, vec3(0.0), clamp(ring, 0.0, 1.0) * uUdc * 0.85);

        // Siri edge glow.
        vec2 e = min(vUv, 1.0 - vUv) * vec2(uAspect, 1.0);
        float edge = min(e.x, e.y);
        float ang = atan(vUv.y - 0.5, (vUv.x - 0.5) * uAspect);
        vec3 siri = 0.55 + 0.45 * cos(uTime * 1.4 + ang * 2.0 + vec3(0.0, 2.1, 4.2));
        float glowMask = exp(-edge * 28.0) * (0.75 + 0.25 * sin(uTime * 2.0 + ang * 3.0));
        col = mix(col, siri * 1.25, clamp(glowMask * uGlow, 0.0, 1.0) * 0.9);

        gl_FragColor = vec4(col, uOpacity);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
}

export type ScreenMaterial = ReturnType<typeof createScreenMaterial>;

const BLACK = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
BLACK.needsUpdate = true;

type Entry = { tex: Texture; video?: HTMLVideoElement };

/**
 * The screens one display shows during the story, in order. The timeline tweens a
 * fractional index into this list; the integer part picks the image, the fraction crossfades.
 */
export class ScreenDeck {
  private entries = new Map<string, Entry>();
  private playlist: string[] = [];
  private lastA = -1;
  private lastB = -1;

  constructor(private materials: ScreenMaterial[]) {}

  setPlaylist(list: string[]) {
    this.playlist = list;
  }

  /** `resolve` maps a media path to a URL (Remotion serves /public through staticFile()). */
  async load(
    manager: LoadingManager,
    cache: Record<string, HTMLImageElement>,
    anisotropy: number,
    resolve: (src: string) => string = (s) => s,
  ) {
    const loader = new ImageLoader(manager);
    loader.setCrossOrigin("anonymous");
    const keys = [...new Set(this.playlist)];
    await Promise.all(
      keys.map(async (key) => {
        const m = media(key);
        let tex: Texture;
        let video: HTMLVideoElement | undefined;
        if (m?.kind === "image") {
          const img = cache[key] ?? (await loader.loadAsync(resolve(m.src)));
          cache[key] = img;
          tex = new Texture(img);
        } else if (m?.kind === "video") {
          video = document.createElement("video");
          Object.assign(video, { muted: true, loop: true, playsInline: true, preload: "auto", crossOrigin: "anonymous" });
          video.src = resolve(m.src);
          tex = new VideoTexture(video);
        } else {
          tex = BLACK;
        }
        tex.colorSpace = SRGBColorSpace;
        tex.anisotropy = anisotropy;
        tex.needsUpdate = true;
        this.entries.set(key, { tex, video });
      }),
    );
  }

  private at(i: number) {
    const key = this.playlist[Math.max(0, Math.min(this.playlist.length - 1, i))];
    return key ? this.entries.get(key) : undefined;
  }

  update(index: number, uniforms: Record<string, number>) {
    const i = Math.floor(index);
    const mix = index - i;
    const a = this.at(i);
    const b = this.at(i + 1);
    if (i !== this.lastA || i + 1 !== this.lastB) {
      for (const [, e] of this.entries) if (e.video && e !== a && e !== b) e.video.pause();
      this.lastA = i;
      this.lastB = i + 1;
    }
    const lit = (uniforms.uBright ?? 1) > 0.01;
    for (const e of [a, b]) if (e?.video && lit && e.video.paused) e.video.play().catch(() => {});
    for (const mat of this.materials) {
      mat.uniforms.mapA.value = a?.tex ?? BLACK;
      mat.uniforms.mapB.value = b?.tex ?? a?.tex ?? BLACK;
      mat.uniforms.uMix.value = mix;
      for (const k in uniforms) mat.uniforms[k].value = uniforms[k];
    }
  }

  pauseAll() {
    for (const [, e] of this.entries) e.video?.pause();
  }

  dispose() {
    for (const [, e] of this.entries) {
      e.video?.pause();
      if (e.tex !== BLACK) e.tex.dispose();
    }
    this.entries.clear();
  }
}

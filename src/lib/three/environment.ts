import {
  BackSide,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  type WebGLRenderer,
} from "three";

export type Tier = "low" | "mid" | "high";

/** Key, rim and fill. The rim orbits with the story. */
export function createLights(scene: Scene, tier: Tier) {
  const key = new DirectionalLight("#fff7ee", 2.1);
  key.position.set(2.2, 4.2, 3.4);
  if (tier !== "low") {
    key.castShadow = true;
    key.shadow.mapSize.setScalar(tier === "high" ? 2048 : 1024);
    const cam = key.shadow.camera;
    cam.left = -2;
    cam.right = 2;
    cam.top = 2;
    cam.bottom = -2;
    cam.near = 0.5;
    cam.far = 12;
    key.shadow.radius = 6;
    key.shadow.bias = -4e-4;
    key.shadow.normalBias = 0.01;
  }
  const rim = new DirectionalLight("#cfe0ff", 3.2);
  rim.position.set(-3, 2, -3);
  const fill = new HemisphereLight("#dfe8ff", "#1a1410", 0.35);
  scene.add(key, key.target, rim, rim.target, fill);
  return {
    key,
    rim,
    fill,
    setRim(angle: number, light: number) {
      rim.position.set(Math.sin(angle) * 4, 2.2, -Math.cos(angle) * 4);
      rim.intensity = 3.2 - light * 1.6;
      fill.intensity = 0.35 + light * 0.5;
    },
  };
}

/** A small softbox studio, prefiltered into an environment map for reflections. */
export function createEnvironment(renderer: WebGLRenderer) {
  const studio = new Scene();
  studio.add(new Mesh(new SphereGeometry(12, 32, 16), new MeshBasicMaterial({ color: "#0c0d11", side: BackSide })));
  const panel = (w: number, h: number, pos: [number, number, number], power: number, color = "#ffffff") => {
    const m = new Mesh(
      new PlaneGeometry(w, h),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  panel(9, 3.2, [0, 8, 2.5], 5);
  panel(1.4, 9, [-8, 1, 3], 3.6);
  panel(1.2, 9, [8, 1.5, -1.5], 2.6);
  panel(7, 2.2, [0, 0.5, 9], 1.1);
  panel(5, 6, [3, 2.5, -8], 2.4, "#cfe0ff");
  panel(9, 4, [-1, 4, -8], 2.2);
  panel(16, 16, [0, -8, 0], 0.35, "#d8d0c8");
  const pmrem = new PMREMGenerator(renderer);
  const tex = pmrem.fromScene(studio, 0.02).texture;
  pmrem.dispose();
  studio.traverse((o) => {
    const m = o as Mesh;
    m.geometry?.dispose();
    (m.material as MeshBasicMaterial | undefined)?.dispose();
  });
  return tex;
}

/** Soft radial blob, used for the contact shadow and the floor glow. */
export function radialTexture(rgb = "0,0,0") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, `rgba(${rgb},.55)`);
  grad.addColorStop(0.45, `rgba(${rgb},.22)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new CanvasTexture(c);
}

/** Full-screen background: midnight glows on dark chapters, warm paper on light ones. */
export function createBackground() {
  return new ShaderMaterial({
    uniforms: {
      uLight: { value: 0 },
      uTime: { value: 0 },
      uRes: { value: new Vector2(1, 1) },
      uHero: { value: 1 },
      uReveal: { value: 0 },
    },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uLight, uTime, uHero, uReveal; uniform vec2 uRes; varying vec2 vUv;
      vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
      void main(){
        float asp = uRes.x / uRes.y;
        vec2 p = vUv;
        vec2 c1 = vec2(0.7 + 0.05 * sin(uTime * 0.07), 0.66 + 0.03 * cos(uTime * 0.05));
        vec2 c2 = vec2(0.18 + 0.03 * cos(uTime * 0.06), 0.16);
        float d1 = length((p - c1) * vec2(asp, 1.0));
        float d2 = length((p - c2) * vec2(asp, 1.0));
        vec3 dark = vec3(0.016, 0.017, 0.024)
          + vec3(0.06, 0.09, 0.17) * exp(-d1 * d1 * 2.6) * (1.0 - 0.8 * uHero)
          + vec3(0.1, 0.06, 0.035) * exp(-d2 * d2 * 3.5);
        // Hero glow: a wide deep-blue bloom rising from the bottom centre that opens on load.
        vec2 hc = vec2(0.5 + 0.02 * sin(uTime * 0.1), 0.06);
        float dh = length((p - hc) * vec2(asp * 0.45, 1.0));
        float rad = mix(0.15, 0.6, uReveal);
        float bloom = smoothstep(rad, 0.0, dh);
        float band = smoothstep(0.6, 0.0, p.y) * uReveal;
        vec3 midnight = vec3(0.042, 0.072, 0.165) * bloom + vec3(0.012, 0.022, 0.055) * band;
        midnight *= smoothstep(0.75, 0.5, p.y);
        dark += midnight * uHero;
        float v = length((p - 0.5) * vec2(asp, 1.0));
        vec3 light = vec3(0.955, 0.952, 0.94) - vec3(0.05, 0.05, 0.045) * smoothstep(0.2, 1.3, v)
          + vec3(0.03) * exp(-d1 * d1 * 2.0);
        vec3 col = mix(dark, light, uLight);
        col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
        gl_FragColor = vec4(lin(col), 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}

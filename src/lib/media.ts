/** Every image and video the page uses, by slot. Files live in /public/assets. */

export type MediaEntry = {
  kind: "image" | "video";
  src: string;
  srcSmall?: string;
  poster?: string;
  alt: string;
};

const A = "/assets";

export const MEDIA = {
  "hero.still": {
    kind: "image",
    src: `${A}/images/design-hero.webp`,
    srcSmall: `${A}/images/design-hero-640.webp`,
    alt: "iPhone Duo closed, open and half-folded, in Star White",
  },
  "screen.outer.lock": { kind: "image", src: `${A}/images/screen-outer-lock.jpg`, alt: "Lock screen on the outer display" },
  "screen.outer.camera": { kind: "image", src: `${A}/images/screen-outer-camera.jpg`, alt: "Camera preview on the outer display" },
  "screen.outer.facetime": { kind: "image", src: `${A}/images/screen-outer-facetime.jpg`, alt: "Hands-free FaceTime on the outer display" },
  "screen.inner.lock": { kind: "image", src: `${A}/images/screen-inner-lock.jpg`, alt: "Lock screen on the inner display" },
  "screen.inner.home": { kind: "image", src: `${A}/images/screen-inner-home.jpg`, alt: "Home Screen, two pages" },
  "screen.inner.todayView": { kind: "image", src: `${A}/images/screen-inner-todayview.jpg`, alt: "Messages with a video in portrait" },
  "screen.inner.splitView": { kind: "image", src: `${A}/images/screen-inner-mail.jpg`, alt: "Split View with Mail and Apple Intelligence summaries" },
  "screen.inner.video": { kind: "image", src: `${A}/images/screen-inner-video.jpg`, alt: "Streaming video on the inner display" },
  "screen.inner.game": { kind: "image", src: `${A}/images/screen-inner-game.jpg`, alt: "A game on the inner display" },
  "screen.inner.reader": { kind: "image", src: `${A}/images/screen-inner-reader.jpg`, alt: "A reading app with Siri on the inner display" },
  "screen.inner.tv": { kind: "image", src: `${A}/images/screen-inner-tv.jpg`, alt: "Video on the top half, playback controls on the bottom half" },
  "screen.inner.standby": { kind: "image", src: `${A}/images/screen-inner-standby.jpg`, alt: "StandBy calendar on the inner display" },
  "screen.inner.facetime": { kind: "image", src: `${A}/images/screen-inner-facetime.jpg`, alt: "FaceTime on the inner display" },
  "screen.inner.siri": { kind: "image", src: `${A}/images/screen-inner-siri.jpg`, alt: "Siri AI app next to its answers" },
  "camera.duoPreview": {
    kind: "video",
    src: `${A}/videos/camera-duo.mp4`,
    alt: "Close-up of the two rear cameras, then the outer display showing the subject their shot",
  },
  "camera.duoPreviewStill": { kind: "image", src: `${A}/images/camera-duo-preview.webp`, alt: "Duo Preview: the subject sees the shot on the outer display" },
  "camera.smartTake": { kind: "image", src: `${A}/images/camera-smart-take.webp`, alt: "Smart Take: a group photo framed on the inner display" },
  "camera.kidCue": { kind: "image", src: `${A}/images/camera-kid-cue.webp`, alt: "Kid Cue: a child on a swing in the viewfinder" },
  "camera.duoFaceTime": { kind: "image", src: `${A}/images/camera-duo-facetime.webp`, alt: "Duo FaceTime with the family around iPhone Duo" },
  "film.unfoldLandscape": {
    kind: "video",
    src: `${A}/videos/unfold-landscape.mp4`,
    poster: `${A}/images/display-endframe.webp`,
    alt: "iPhone Duo unfolding into its 7.6-inch display",
  },
  "film.unfoldPortrait": {
    kind: "video",
    src: `${A}/videos/unfold-portrait.mp4`,
    poster: `${A}/images/unfold-1.webp`,
    alt: "iPhone Duo opening like a book",
  },
  "film.displayEnd": {
    kind: "image",
    src: `${A}/images/display-endframe.webp`,
    srcSmall: `${A}/images/display-endframe-640.webp`,
    alt: "iPhone Duo fully open in landscape",
  },
  "film.siri": {
    kind: "image",
    src: `${A}/images/siri-hero.webp`,
    srcSmall: `${A}/images/siri-hero-480.webp`,
    alt: "iPhone Duo open with Mail and Apple Intelligence",
  },
  "film.unfold1": { kind: "image", src: `${A}/images/unfold-1.webp`, alt: "iPhone Duo closed" },
  "film.unfold2": { kind: "image", src: `${A}/images/unfold-2.webp`, alt: "iPhone Duo starting to open" },
  "film.unfold3": { kind: "image", src: `${A}/images/unfold-3.webp`, alt: "iPhone Duo half open" },
  "film.unfold4": { kind: "image", src: `${A}/images/unfold-4.webp`, alt: "iPhone Duo nearly open" },
  "accessories.case.sand": { kind: "image", src: `${A}/images/accessories-case.webp`, alt: "iPhone Duo Case" },
  "accessories.folio.navy": { kind: "image", src: `${A}/images/accessories-folio.webp`, alt: "Folio with Kickstand" },
} satisfies Record<string, MediaEntry>;

export type MediaKey = keyof typeof MEDIA;

export function media(key: string): MediaEntry | undefined {
  return (MEDIA as Record<string, MediaEntry>)[key];
}

/** Stills shown per chapter when WebGL is unavailable. */
export const FALLBACK_STILLS: Record<string, MediaKey[]> = {
  hero: ["hero.still"],
  unfold: ["film.unfold1", "film.unfold2", "film.unfold3", "film.unfold4", "film.displayEnd"],
  display: ["film.displayEnd"],
  ios: ["film.siri"],
  durability: ["hero.still"],
  posable: ["hero.still"],
  cameras: ["hero.still"],
  chip: ["film.displayEnd"],
  battery: ["film.displayEnd"],
  siri: ["film.siri"],
  colors: ["hero.still"],
  accessories: ["hero.still"],
  buy: ["hero.still"],
};

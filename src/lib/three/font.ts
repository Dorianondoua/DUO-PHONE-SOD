/** The page font, as a CSS font-family list usable in a 2D canvas. */
export function canvasFont() {
  if (typeof document === "undefined") return `"Inter Tight", system-ui, sans-serif`;
  const family = getComputedStyle(document.body).fontFamily;
  return family || `"Inter Tight", system-ui, sans-serif`;
}

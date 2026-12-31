import { variants } from "./index";
import { darkenHex, ensureContrast, isLightPalette, keywordColor, mixHex } from "./color";
import type { ThemePalette } from "./types";

// Keeps text readable in every generated theme. Generators map palette roles first, then pass
// each text color through `readableText` with the backgrounds it is drawn on.

// WCAG AA minimum for normal-size text.
export const AA_TEXT_CONTRAST = 4.5;

// ANSI dim colors are their role at this brightness.
export const DIM_FACTOR = 0.7;

// Opacity of the `fg` tint (0c, 4.7%) behind the active line and hovered rows, rounded up so
// color rounding cannot push text below the minimum.
const HOVER_TINT_OPACITY = 0.05;

type Backgrounds = (palette: ThemePalette) => string[];

export function tinted(background: string, palette: ThemePalette): string {
  return mixHex(background, palette.fg, HOVER_TINT_OPACITY);
}

// Code sits on the plain editor and on the active line.
export const codeBackgrounds: Backgrounds = (palette) => [
  palette.editorBg,
  tinted(palette.editorBg, palette),
];

// Raise a color to WCAG AA on its backgrounds. A color that several dark variants share is
// checked against all of their backgrounds, so it stays identical across them.
export function readableText(hex: string, palette: ThemePalette, backgrounds: Backgrounds): string {
  const light = isLightPalette(palette);
  const sharing = variants
    .map((variant) => variant.palette)
    .filter((other) => isLightPalette(other) === light && paletteColors(other).includes(hex));

  return ensureContrast(hex, [palette, ...sharing].flatMap(backgrounds), AA_TEXT_CONTRAST);
}

function paletteColors(palette: ThemePalette): string[] {
  const roles = Object.values(palette);
  return [...roles, ...roles.map((hex) => darkenHex(hex, DIM_FACTOR)), keywordColor(palette)];
}

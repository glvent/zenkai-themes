import fs from "node:fs";
import path from "node:path";

import graphiteTheme from "../bases/vscode.json";
import { commentGray, isLightPalette, keywordColor, mixHex } from "../palettes/color";
import { codeBackgrounds, readableText, tinted } from "../palettes/contrast";
import { variants } from "../palettes";
import type { ThemePalette, ThemeVariantSource } from "../palettes/types";

const packageRoot = path.resolve(__dirname, "..", "..", "themes", "vscode");
const themeSchema = "vscode://schemas/color-theme";
type ThemeDocument = { colors: Record<string, string>; [key: string]: unknown };
type TokenColorRule = { settings?: Record<string, string> } & Record<string, unknown>;

const baseTheme = graphiteTheme as ThemeDocument & {
  name?: string;
  semanticHighlighting?: boolean;
  tokenColors?: TokenColorRule[];
  type?: string;
};

const graphiteRoleByHex: Record<string, keyof ThemePalette> = Object.freeze({
  "#1c1c1c": "chromeBg",
  "#202020": "overlayBg",
  "#232323": "commandCenterBg",
  "#252525": "raisedBg",
  "#282828": "editorBg",
  "#323232": "border",
  "#383838": "indentGuideInactive",
  "#39383a": "surfaceBg",
  "#3a3a3a": "chromeBorder",
  "#434344": "panelBorder",
  "#494949": "indentGuideActive",
  "#555356": "interactionBg",
  "#5ad4e6": "info",
  "#6c6a6f": "fgSubtle",
  "#6e6c71": "fgStatus",
  "#7bd88f": "success",
  "#8b888f": "fgMuted",
  "#8e8b93": "fgSidebar",
  "#948ae3": "purple",
  "#bab6c0": "fgSecondary",
  "#382000": "findMatchBg",
  "#f0a84a": "accent",
  "#f7f1ff": "fg",
  "#fc618d": "error",
  "#fd9353": "warning",
  "#ff0000": "pureRed",
  "#ffffff": "brightFg",
});

// Off-palette Graphite colors derived from a palette role.
const derivedByHex: Record<string, (palette: ThemePalette) => string> = Object.freeze({
  "#69676c": commentGray,
  "#d96d8c": keywordColor,
});

// Workbench text raised to WCAG AA, grouped by the backgrounds it is drawn on. Disabled,
// ignored, and inactive-window text stays dim on purpose. The extension's accent settings
// replace accent-colored labels with the exact color the user picks.
const readableTextGroups: ReadonlyArray<{
  backgrounds: (palette: ThemePalette) => string[];
  keys: readonly string[];
}> = [
  {
    backgrounds: codeBackgrounds,
    keys: [
      "editor.foreground",
      "editorLineNumber.foreground",
      "editorLineNumber.activeForeground",
      "editorLineNumber.dimmedForeground",
      "editorGhostText.foreground",
      "editorCodeLens.foreground",
      "editor.placeholder.foreground",
      "editor.foldPlaceholderForeground",
      "git.blame.editorDecorationForeground",
      "editorBracketHighlight.foreground1",
      "editorBracketHighlight.foreground2",
      "editorBracketHighlight.foreground3",
      "editorBracketHighlight.foreground4",
      "editorBracketHighlight.foreground5",
      "editorBracketHighlight.foreground6",
      "editorBracketHighlight.unexpectedBracket.foreground",
    ],
  },
  {
    // Side bar, title bar, and status bar, including hovered rows.
    backgrounds: (palette) => [palette.chromeBg, tinted(palette.chromeBg, palette)],
    keys: [
      "sideBar.foreground",
      "sideBarTitle.foreground",
      "sideBarSectionHeader.foreground",
      "list.deemphasizedForeground",
      "search.resultsInfoForeground",
      "statusBar.foreground",
      "statusBar.noFolderForeground",
      "titleBar.activeForeground",
    ],
  },
  {
    // Tabs, inputs, and floating widgets.
    backgrounds: (palette) => [palette.editorBg, palette.overlayBg, palette.commandCenterBg],
    keys: [
      "tab.inactiveForeground",
      "tab.unfocusedInactiveForeground",
      "breadcrumb.foreground",
      "commandCenter.foreground",
      "dropdown.foreground",
      "quickInput.foreground",
      "pickerGroup.foreground",
      "editorSuggestWidgetStatus.foreground",
      "peekViewTitleDescription.foreground",
      "input.placeholderForeground",
      "inlineChatInput.placeholderForeground",
      "agentsChatInput.placeholderForeground",
    ],
  },
  {
    // The panel and other raised surfaces. Descriptions appear on every background.
    backgrounds: (palette) => [palette.surfaceBg, palette.editorBg, palette.chromeBg],
    keys: [
      "descriptionForeground",
      "badge.foreground",
      "panelTitle.inactiveForeground",
      "notificationCenterHeader.foreground",
      "peekViewResult.fileForeground",
      "peekViewResult.lineForeground",
      "radio.inactiveForeground",
      "editorInlayHint.foreground",
      "terminal.foreground",
      "terminal.initialHintForeground",
      // `terminal.ansiBlack` stays near the background, as terminal programs expect.
      "terminal.ansiRed",
      "terminal.ansiGreen",
      "terminal.ansiYellow",
      "terminal.ansiBlue",
      "terminal.ansiMagenta",
      "terminal.ansiCyan",
      "terminal.ansiWhite",
      "terminal.ansiBrightBlack",
      "terminal.ansiBrightRed",
      "terminal.ansiBrightGreen",
      "terminal.ansiBrightYellow",
      "terminal.ansiBrightBlue",
      "terminal.ansiBrightMagenta",
      "terminal.ansiBrightCyan",
      "terminal.ansiBrightWhite",
    ],
  },
  {
    // Accent-colored labels, and the icons beside them, on selected rows of any surface.
    backgrounds: (palette) =>
      [palette.chromeBg, palette.editorBg, palette.overlayBg, palette.surfaceBg].map((bg) =>
        tinted(bg, palette),
      ),
    keys: [
      "chat.editedFileForeground",
      "debugTokenExpression.string",
      "list.activeSelectionForeground",
      "list.activeSelectionIconForeground",
      "list.focusHighlightForeground",
      "list.inactiveSelectionForeground",
      "list.inactiveSelectionIconForeground",
      "menu.selectionForeground",
      "panelTitle.activeForeground",
      "quickInputList.focusForeground",
      "quickInputList.focusIconForeground",
      "tab.activeForeground",
    ],
  },
  {
    // The selected suggestion has a stronger fill than other rows.
    backgrounds: (palette) => [palette.interactionBg],
    keys: ["editorSuggestWidget.focusHighlightForeground"],
  },
  {
    // Slash commands sit on a 15% accent tint.
    backgrounds: (palette) => [mixHex(palette.surfaceBg, palette.accent, 0.15)],
    keys: ["chat.slashCommandForeground"],
  },
];

// Inlay hints drawn as a half-transparent color on a faint tint of it. They become opaque,
// since no opacity-only change keeps them both muted and readable.
const translucentHints: Readonly<Record<string, string>> = Object.freeze({
  "editorInlayHint.parameterForeground": "editorInlayHint.parameterBackground",
  "editorInlayHint.typeForeground": "editorInlayHint.typeBackground",
});

export function generateVscodeThemes(): void {
  fs.mkdirSync(path.join(packageRoot, "themes"), { recursive: true });
  for (const variant of variants) {
    const document = buildThemeDocument(variant);
    const outputPath = path.join(packageRoot, "themes", `zenkai-${variant.id}.json`);

    fs.writeFileSync(outputPath, `${JSON.stringify(document, null, 2)}\n`, "utf8");
    console.log(`Generated ${path.relative(packageRoot, outputPath)}`);
  }
}

function buildThemeDocument(variant: ThemeVariantSource): ThemeDocument {
  return {
    $schema: themeSchema,
    type: isLightPalette(variant.palette) ? "light" : "dark",
    colors: buildWorkbenchColors(variant.palette),
    tokenColors: buildTokenColors(variant.palette),
    name: variant.name,
    semanticHighlighting: baseTheme.semanticHighlighting ?? true,
  };
}

function buildWorkbenchColors(palette: ThemePalette): Record<string, string> {
  const nextColors: Record<string, string> = {};

  for (const [colorKey, colorValue] of Object.entries(baseTheme.colors)) {
    nextColors[colorKey] = mapColor(colorValue, palette);
  }

  for (const { backgrounds, keys } of readableTextGroups) {
    for (const key of keys) {
      nextColors[key] = readableText(nextColors[key], palette, backgrounds);
    }
  }

  for (const [key, backgroundKey] of Object.entries(translucentHints)) {
    const hex = nextColors[key].slice(0, 7);
    const tint = nextColors[backgroundKey].slice(0, 7);
    nextColors[key] = readableText(mixHex(palette.editorBg, hex, 0.5), palette, (other) =>
      codeBackgrounds(other).map((background) => mixHex(background, tint, 0.05)),
    );
  }

  return nextColors;
}

function buildTokenColors(palette: ThemePalette): TokenColorRule[] {
  return (baseTheme.tokenColors ?? []).map((rule) => {
    if (!rule.settings) {
      return rule;
    }

    const settings: Record<string, string> = {};
    for (const [key, value] of Object.entries(rule.settings)) {
      const color = mapColor(value, palette);
      settings[key] = key === "foreground" ? readableText(color, palette, codeBackgrounds) : color;
    }
    return { ...rule, settings };
  });
}

function mapColor(colorValue: string, palette: ThemePalette): string {
  const normalized = colorValue.toLowerCase();

  if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(normalized)) {
    return colorValue;
  }

  const baseHex = normalized.slice(0, 7);
  const alphaSuffix = normalized.length === 9 ? normalized.slice(7) : "";
  const role = graphiteRoleByHex[baseHex];
  if (role) {
    return `${palette[role]}${alphaSuffix}`;
  }

  const derive = derivedByHex[baseHex];
  return derive ? `${derive(palette)}${alphaSuffix}` : colorValue;
}

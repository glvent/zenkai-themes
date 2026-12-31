import assert from "node:assert/strict";
import test from "node:test";

import { getSupportedThemeNames } from "../src/customization";
import { MANAGED_COLOR_KEYS } from "../src/customization/keys";
import classicTheme from "../themes/zenkai-classic.json";
import espressoTheme from "../themes/zenkai-espresso.json";
import clayTheme from "../themes/zenkai-clay.json";
import graphiteTheme from "../themes/zenkai-graphite.json";
import nautilusTheme from "../themes/zenkai-nautilus.json";
import paperTheme from "../themes/zenkai-paper.json";
import { commentGray, ensureContrast, keywordColor } from "../../../src/palettes/color";
import { codeBackgrounds, readableText, tinted } from "../../../src/palettes/contrast";
import type { ThemePalette } from "../../../src/palettes/types";
import classicVariant from "../../../src/palettes/variants/classic";
import espressoVariant from "../../../src/palettes/variants/espresso";
import clayVariant from "../../../src/palettes/variants/clay";
import graphiteVariant from "../../../src/palettes/variants/graphite";
import nautilusVariant from "../../../src/palettes/variants/nautilus";
import paperVariant from "../../../src/palettes/variants/paper";

const bundledThemes = [
  ["Zenkai Classic", classicTheme, classicVariant],
  ["Zenkai Espresso", espressoTheme, espressoVariant],
  ["Zenkai Nautilus", nautilusTheme, nautilusVariant],
  ["Zenkai Graphite", graphiteTheme, graphiteVariant],
  ["Zenkai Clay", clayTheme, clayVariant],
  ["Zenkai Paper", paperTheme, paperVariant],
] as const;

test("supported theme names stay aligned with the packaged variants", () => {
  assert.deepEqual(
    getSupportedThemeNames(),
    bundledThemes.map(([themeName]) => themeName)
  );
});

test("bundled theme metadata names match the packaged variants", () => {
  for (const [themeName, theme] of bundledThemes) {
    assert.equal(theme.name, themeName);
  }
});

test("tokenColors share scopes and remap colors through each variant palette", () => {
  const graphiteRules = graphiteTheme.tokenColors;

  for (const [themeName, theme, variant] of bundledThemes) {
    const { palette } = variant;
    const scopes = theme.tokenColors.map((rule) => rule.scope);
    const foregroundOf = (scope: string) =>
      theme.tokenColors.find((rule) => rule.scope === scope)?.settings.foreground;

    const readable = (hex: string) => readableText(hex, palette, codeBackgrounds);

    assert.deepEqual(scopes, graphiteRules.map((rule) => rule.scope), `${themeName} token scopes diverged`);
    assert.equal(foregroundOf("string"), readable(palette.accent), `${themeName} string color mismatch`);
    assert.equal(foregroundOf("keyword"), readable(keywordColor(palette)), `${themeName} keyword color mismatch`);
    assert.equal(foregroundOf("constant.numeric"), readable(palette.purple), `${themeName} number color mismatch`);
    assert.equal(
      theme.tokenColors[0]?.settings.foreground,
      readable(commentGray(palette)),
      `${themeName} comment color mismatch`
    );
  }
});

test("bundled themes keep the managed keys required by customization", () => {
  const requiredKeys = new Set<string>([...MANAGED_COLOR_KEYS, "foreground"]);

  for (const [themeName, theme] of bundledThemes) {
    const colors = theme.colors as Record<string, string>;

    for (const key of requiredKeys) {
      assert.notEqual(colors[key], undefined, `${themeName} is missing ${key}`);
    }
  }
});

// Selected rows on every surface that holds accent-colored labels.
const accentRows = (palette: ThemePalette) =>
  [palette.chromeBg, palette.editorBg, palette.overlayBg, palette.surfaceBg].map((bg) => tinted(bg, palette));

test("UI accents spread across palette roles by group", () => {
  const keysByRole = {
    accent: [
      "editor.findMatchBorder",
      "editorLightBulb.foreground",
    ],
    error: ["activityBarBadge.background", "panelTitleBadge.background"],
    info: ["textLink.foreground", "notificationLink.foreground"],
    success: ["checkbox.foreground", "radio.activeForeground", "settings.checkboxForeground", "testing.runAction"],
    purple: ["settings.headerForeground", "settings.modifiedItemIndicator"],
    warning: ["gitDecoration.modifiedResourceForeground", "gitDecoration.stageModifiedResourceForeground"],
  } as const;

  for (const [themeName, theme, variant] of bundledThemes) {
    const colors = theme.colors as Record<string, string>;
    const accentLabel = ensureContrast(variant.palette.accent, accentRows(variant.palette), 4.5);

    for (const key of ["tab.activeForeground", "panelTitle.activeForeground", "list.activeSelectionForeground"]) {
      assert.equal(colors[key], accentLabel, `${themeName} ${key} should use the readable accent`);
    }

    for (const [role, keys] of Object.entries(keysByRole)) {
      for (const key of keys) {
        assert.equal(colors[key], variant.palette[role as keyof typeof keysByRole], `${themeName} ${key} should use ${role}`);
      }
    }
  }
});

test("bundled themes hide active activity and panel title underlines", () => {
  for (const [themeName, theme] of bundledThemes) {
    assert.equal(theme.colors["activityBar.activeBorder"], "#00000000", `${themeName} activity underline is visible`);
    assert.equal(
      theme.colors["activityBar.activeFocusBorder"],
      "#00000000",
      `${themeName} focused activity underline is visible`
    );
    assert.equal(theme.colors["panelTitle.activeBorder"], "#00000000", `${themeName} panel title underline is visible`);
    assert.equal(theme.colors["tab.activeBorder"], "#00000000", `${themeName} tab underline is visible`);
    assert.equal(theme.colors["sideBarTitle.border"], "#00000000", `${themeName} sidebar title separator is visible`);
    assert.equal(
      theme.colors["sideBarActivityBarTop.border"],
      "#00000000",
      `${themeName} sidebar top activity separator is visible`
    );
  }
});

test("output view always uses the panel surface background", () => {
  for (const [themeName, theme] of bundledThemes) {
    const panelBackground = theme.colors["panel.background"];

    assert.equal(theme.colors["outputView.background"], panelBackground, `${themeName} output background mismatch`);
    assert.equal(
      theme.colors["outputViewStickyScroll.background"],
      panelBackground,
      `${themeName} output sticky scroll background mismatch`
    );
  }
});

test("theme type follows each variant's appearance", () => {
  const expected: Record<string, string> = {
    "Zenkai Classic": "dark",
    "Zenkai Espresso": "dark",
    "Zenkai Nautilus": "dark",
    "Zenkai Graphite": "dark",
    "Zenkai Clay": "dark",
    "Zenkai Paper": "light",
  };

  for (const [themeName, theme] of bundledThemes) {
    assert.equal(theme.type, expected[themeName], `${themeName} type mismatch`);
  }
});

// Codex draws its prompt box with menu.background and the strip above it with dropdown.background.
test("chat prompt surfaces stay distinct from the sidebar and each other", () => {
  for (const [themeName, theme] of bundledThemes) {
    const surfaces = ["sideBar.background", "dropdown.background", "menu.background"].map(
      (key) => (theme.colors as Record<string, string>)[key]
    );
    assert.equal(new Set(surfaces).size, 3, `${themeName} chat prompt surfaces blend together`);
    assert.notEqual(theme.colors["menu.separatorBackground"], theme.colors["menu.background"]);
  }
});

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { contrastRatio, mixHex } from "../../../src/palettes/color";
import { variants } from "../../../src/palettes";

type ZedStyle = Record<string, string> & { syntax: Record<string, { color: string }> };

// Tests run from themes/vscode/.test-build/themes/vscode/test.
const zedThemes = path.resolve(__dirname, "..", "..", "..", "..", "..", "zed", "themes");

function readStyle(id: string): ZedStyle {
  const file = path.join(zedThemes, `zenkai-${id}.json`);
  return JSON.parse(fs.readFileSync(file, "utf8")).themes[0].style;
}

test("contrastRatio matches WCAG reference values", () => {
  assert.equal(contrastRatio("#000000", "#ffffff"), 21);
  assert.equal(contrastRatio("#ffffff", "#777777").toFixed(2), "4.48");
});

for (const variant of variants) {
  test(`${variant.name} for Zed keeps editor text at WCAG AA`, () => {
    const style = readStyle(variant.id);
    const editor = style["editor.background"];
    const activeLine = style["editor.active_line.background"];
    const opacity = Number.parseInt(activeLine.slice(7), 16) / 255;
    const backgrounds = [editor, mixHex(editor, activeLine.slice(0, 7), opacity)];

    const text: [string, string][] = [
      ...Object.entries(style.syntax).map(([name, rule]): [string, string] => [name, rule.color]),
      ...[
        "editor.foreground",
        "editor.line_number",
        "editor.active_line_number",
        "predictive",
        "unreachable",
        "success",
      ].map((key): [string, string] => [key, style[key]]),
    ];

    for (const [name, color] of text) {
      for (const background of backgrounds) {
        const ratio = contrastRatio(color, background);
        assert.ok(ratio >= 4.5, `${name} ${color} is ${ratio.toFixed(2)}:1 on ${background}`);
      }
    }

    // Syntax under a search match. Zed selects the current match, at half opacity while the
    // search bar has focus.
    const match = style["search.match_background"];
    const matchOpacity = Number.parseInt(match.slice(7), 16) / 255;
    const { selection } = (style.players as unknown as { selection: string }[])[0];
    const selectionOpacity = Number.parseInt(selection.slice(7), 16) / 255 / 2;
    for (const background of backgrounds) {
      const plain = mixHex(background, match.slice(0, 7), matchOpacity);
      for (const under of [plain, mixHex(plain, selection.slice(0, 7), selectionOpacity)]) {
        for (const [name, { color }] of Object.entries(style.syntax)) {
          const ratio = contrastRatio(color, under);
          assert.ok(ratio >= 4.5, `${name} ${color} is ${ratio.toFixed(2)}:1 on match ${under}`);
        }
      }
    }

    // Zed draws inline diagnostics on a 5% tint of their own color.
    for (const key of ["error", "warning", "info", "hint"]) {
      for (const background of backgrounds) {
        const ratio = contrastRatio(style[key], mixHex(background, style[key], 0.05));
        assert.ok(ratio >= 4.5, `${key} ${style[key]} is ${ratio.toFixed(2)}:1 on its tint`);
      }
    }
  });
}

for (const variant of variants) {
  test(`${variant.name} for Zed keeps panel and terminal text at WCAG AA`, () => {
    const style = readStyle(variant.id);
    const check = (key: string, background: string) => {
      const ratio = contrastRatio(style[key], background.slice(0, 7));
      assert.ok(ratio >= 4.5, `${key} ${style[key]} is ${ratio.toFixed(2)}:1 on ${background}`);
    };

    for (const key of [
      "text",
      "text.muted",
      "text.placeholder",
      "text.accent",
      "hidden",
      "created",
      "modified",
      "deleted",
      "conflict",
      "renamed",
      "error",
      "warning",
      "info",
      "hint",
    ]) {
      check(key, style["panel.background"]);
      check(key, style["tab.inactive_background"]);
      check(key, style["elevated_surface.background"]);
      check(key, style["ghost_element.selected"]);
    }

    // Black, dim black, and the background itself are not text colors.
    const notText = /background$|\.(dim_)?black$/;
    for (const key of Object.keys(style)) {
      if (key.startsWith("terminal.") && !notText.test(key)) {
        check(key, style["terminal.background"]);
      }
    }
  });
}

test("shared Zed syntax colors match across dark variants", () => {
  const [first, ...rest] = ["graphite", "classic", "espresso", "nautilus", "clay"].map(readStyle);
  for (const name of ["keyword", "number", "function", "type", "variable.parameter"]) {
    for (const style of rest) {
      assert.equal(style.syntax[name].color, first.syntax[name].color, name);
    }
  }
  for (const name of ["red", "dim_red", "dim_magenta"]) {
    for (const style of rest) {
      assert.equal(style[`terminal.ansi.${name}`], first[`terminal.ansi.${name}`], name);
    }
  }
});

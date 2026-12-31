import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { contrastRatio, mixHex } from "../../../src/palettes/color";
import { variants } from "../../../src/palettes";

type VscodeTheme = {
  colors: Record<string, string>;
  tokenColors: { scope?: string | string[]; settings?: { foreground?: string } }[];
};

// Tests run from themes/vscode/.test-build/themes/vscode/test.
const themesRoot = path.resolve(__dirname, "..", "..", "..", "..", "themes");

// Text keys and the theme key of the background each one is drawn on.
const textOnBackground: Record<string, string[]> = {
  "editor.background": [
    "editor.foreground",
    "editorLineNumber.foreground",
    "editorLineNumber.activeForeground",
    "editorGhostText.foreground",
    "editorCodeLens.foreground",
    "editorInlayHint.parameterForeground",
    "editorInlayHint.typeForeground",
    "editorBracketHighlight.foreground1",
    "editorBracketHighlight.foreground2",
    "editorBracketHighlight.foreground3",
    "editorBracketHighlight.foreground4",
    "editorBracketHighlight.foreground5",
    "editorBracketHighlight.foreground6",
    "breadcrumb.foreground",
    "descriptionForeground",
  ],
  "editorInlayHint.background": ["editorInlayHint.foreground"],
  "sideBar.background": [
    "sideBar.foreground",
    "sideBarTitle.foreground",
    "sideBarSectionHeader.foreground",
    "list.deemphasizedForeground",
    "descriptionForeground",
    "gitDecoration.modifiedResourceForeground",
    "gitDecoration.deletedResourceForeground",
    "gitDecoration.untrackedResourceForeground",
  ],
  "statusBar.background": ["statusBar.foreground"],
  "titleBar.activeBackground": ["titleBar.activeForeground"],
  "commandCenter.background": ["commandCenter.foreground"],
  "tab.inactiveBackground": ["tab.inactiveForeground"],
  "input.background": ["input.placeholderForeground"],
  "dropdown.background": ["dropdown.foreground"],
  "quickInput.background": ["quickInput.foreground", "pickerGroup.foreground"],
  "badge.background": ["badge.foreground"],
  "panel.background": ["panelTitle.inactiveForeground", "descriptionForeground"],
  "radio.inactiveHoverBackground": ["radio.inactiveForeground"],
  "peekViewResult.background": ["peekViewResult.fileForeground", "peekViewResult.lineForeground"],
};

for (const variant of variants) {
  test(`${variant.name} for VS Code keeps text at WCAG AA`, () => {
    const file = path.join(themesRoot, `zenkai-${variant.id}.json`);
    const { colors, tokenColors } = JSON.parse(fs.readFileSync(file, "utf8")) as VscodeTheme;
    const check = (name: string, color: string, background: string) => {
      const ratio = contrastRatio(color, background);
      assert.ok(ratio >= 4.5, `${name} ${color} is ${ratio.toFixed(2)}:1 on ${background}`);
    };

    for (const [backgroundKey, keys] of Object.entries(textOnBackground)) {
      for (const key of keys) {
        check(key, colors[key], colors[backgroundKey]);
      }
    }

    const editor = colors["editor.background"];
    const activeLine = colors["editor.lineHighlightBackground"];
    const opacity = Number.parseInt(activeLine.slice(7), 16) / 255;
    for (const { scope, settings } of tokenColors) {
      if (settings?.foreground) {
        check(String(scope), settings.foreground, editor);
        check(String(scope), settings.foreground, mixHex(editor, activeLine.slice(0, 7), opacity));
      }
    }

    // Accent labels sit on selected rows, a faint tint over each surface.
    const row = colors["list.activeSelectionBackground"];
    const rowOpacity = Number.parseInt(row.slice(7), 16) / 255;
    for (const surface of ["sideBar", "editor", "quickInput", "menu", "panel"]) {
      const background = mixHex(colors[`${surface}.background`], row.slice(0, 7), rowOpacity);
      for (const key of [
        "list.activeSelectionForeground",
        "list.focusHighlightForeground",
        "list.inactiveSelectionForeground",
        "menu.selectionForeground",
        "panelTitle.activeForeground",
        "quickInputList.focusForeground",
        "tab.activeForeground",
      ]) {
        check(key, colors[key], background);
      }
    }
    check(
      "editorSuggestWidget.focusHighlightForeground",
      colors["editorSuggestWidget.focusHighlightForeground"],
      colors["editorSuggestWidget.selectedBackground"],
    );

    // Code under a find match, on any line, also when the current match is selected.
    const over = (key: string, background: string) =>
      mixHex(background, colors[key].slice(0, 7), Number.parseInt(colors[key].slice(7), 16) / 255);
    const lines = [editor, over("editor.lineHighlightBackground", editor)];
    for (const matchKey of ["editor.findMatchBackground", "editor.findMatchHighlightBackground"]) {
      for (const line of lines) {
        const match = over(matchKey, line);
        for (const background of [match, over("editor.inactiveSelectionBackground", match)]) {
          for (const { scope, settings } of tokenColors) {
            if (settings?.foreground) check(String(scope), settings.foreground, background);
          }
        }
      }
    }

    // Black is a background color in terminals, not text.
    for (const key of Object.keys(colors)) {
      if (/^terminal\.(ansi(?!Black)|foreground|initialHint)/.test(key)) {
        check(key, colors[key], colors["terminal.background"]);
        check(key, colors[key], over("terminal.findMatchBackground", colors["terminal.background"]));
      }
    }
  });
}

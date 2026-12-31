import type { ThemeVariantSource } from "../types";

// Classic keeps a faint warm-olive cast on an otherwise neutral gray stack,
// with a muted gold accent and calmer foreground neutrals.
export const classicVariant: ThemeVariantSource = {
  id: "classic",
  name: "Zenkai Classic",
  palette: {
    chromeBg: "#1c1c1a",
    overlayBg: "#201f1e",
    commandCenterBg: "#232220",
    raisedBg: "#252523",
    editorBg: "#282826",
    border: "#323230",
    indentGuideInactive: "#383836",
    surfaceBg: "#393834",
    chromeBorder: "#3a3a38",
    panelBorder: "#434341",
    interactionBg: "#555452",
    indentGuideActive: "#494947",
    info: "#5ad4e6",
    fgSubtle: "#6c6c68",
    fgStatus: "#6e6e6a",
    success: "#7bd88f",
    fgMuted: "#8b8b87",
    fgSidebar: "#8e8e8a",
    purple: "#948ae3",
    fgSecondary: "#babab4",
    accent: "#ddb860",
    findMatchBg: "#302200",
    fg: "#f0f0ea",
    error: "#fc618d",
    warning: "#fd9353",
    pureRed: "#ff0000",
    brightFg: "#ffffff",
  },
};

export default classicVariant;

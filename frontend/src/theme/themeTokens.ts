import type { ThemeConfig } from "@/features/home/services/homeApi";
import { hexToRgba, getAdaptiveTextColor } from "@/utils/color";

export type ThemeMode = "light" | "dark";

/**
 * Retourne la couleur dark si mode=dark et si la clé existe,
 * sinon fallback sur light.
 */
export function pickThemeValue(
  cfg: ThemeConfig,
  mode: ThemeMode,
  lightKey: string,
  darkKey: string
): string {
  const light = cfg[lightKey];
  const dark = cfg[darkKey];

  // on fallback sur light.
  return (mode === "dark" ? dark ?? light : light) ?? light;
}

export function getThemeTokens(cfg: ThemeConfig, mode: ThemeMode) {
  const primary = pickThemeValue(cfg, mode, "colour_light_primary", "colour_dark_primary");
  const textColor = pickThemeValue(cfg, mode, "colour_light_text", "colour_dark_text");
  const background = pickThemeValue(cfg, mode, "colour_light_background", "colour_dark_background");
  const borderColor = pickThemeValue(cfg, mode, "colour_light_secondary", "colour_dark_secondary");

  const navbarOverlayBg = pickThemeValue(cfg, mode, "navbar_overlay_light_bg", "navbar_overlay_dark_bg");
  const logoBackground = pickThemeValue(cfg, mode, "logoBackground_light", "logoBackground_dark");

  const countryColors = pickThemeValue(cfg, mode, "country_light", "country_dark");
  const lakesColores = pickThemeValue(cfg, mode, "lakes_light", "lakes_dark");
  const cantonColores = pickThemeValue(cfg, mode, "canton_light", "canton_dark");
  const districtColores = pickThemeValue(cfg, mode, "district_light", "district_dark");
  const communesColores = pickThemeValue(cfg, mode, "communes_light", "communes_dark");

  const selectionColor = pickThemeValue(cfg, mode, "selection_light", "selection_dark");

  return {
    primary,
    textColor,
    background,
    borderColor,
    navbarOverlayBg,
    logoBackground,
    countryColors,
    lakesColores,
    cantonColores,
    districtColores,
    communesColores,
    selectionColor,
  };
}

/**
 * Couleurs dérivées (hover/adaptatives) calculées à partir des tokens de base.
 * Source de vérité unique, consommée par useTheme() et par la diffusion CSS
 * globale (ThemeContext) ne pas dupliquer ce calcul ailleurs.
 */
export function getDerivedThemeValues(
  tokens: Pick<ReturnType<typeof getThemeTokens>, "textColor" | "primary" | "background">,
  mode: ThemeMode
) {
  return {
    hoverText05: hexToRgba(tokens.textColor, 0.5),
    hoverText07: hexToRgba(tokens.textColor, 0.7),
    hoverText30: hexToRgba(tokens.textColor, 0.30),
    adaptiveTextColorPrimary: getAdaptiveTextColor(tokens.primary),
    hoverPrimary04: hexToRgba(tokens.primary, 0.04),
    hoverPrimary06: hexToRgba(tokens.primary, 0.06),
    hoverPrimary10: hexToRgba(tokens.primary, 0.10),
    hoverPrimary15: hexToRgba(tokens.primary, 0.15),
    hoverPrimary30: hexToRgba(tokens.primary, 0.30),
    hoverPrimary90: hexToRgba(tokens.primary, 0.90),
    hoverBg08: hexToRgba(tokens.primary, 0.08),
    cardBg: hexToRgba(tokens.background, mode === "dark" ? 0.65 : 0.78),
  };
}

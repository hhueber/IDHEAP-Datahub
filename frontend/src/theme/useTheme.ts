import { useMemo } from "react";
import { loadThemeConfig } from "@/theme/themeStorage";
import { useThemeMode } from "@/theme/ThemeContext";
import { getThemeTokens, getDerivedThemeValues } from "@/theme/themeTokens";

export function useTheme() {
  const { mode } = useThemeMode();
  const cfg = loadThemeConfig();

  return useMemo(() => {
    const tokens = getThemeTokens(cfg, mode);

    return {
      mode,
      cfg,
      ...tokens,
      ...getDerivedThemeValues(tokens, mode),
    };
  }, [mode, cfg]);
}

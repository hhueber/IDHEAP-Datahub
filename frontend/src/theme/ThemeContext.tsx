import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { loadThemeConfig } from "@/theme/themeStorage";
import { getThemeTokens, getDerivedThemeValues } from "@/theme/themeTokens";
import type { ThemeConfig } from "@/features/home/services/homeApi";

export type ThemeMode = "light" | "dark";

/**
 * Correspondance entre les clés de useTheme() (tokens + dérivés) et le nom
 * de la variable CSS globale publiée sur document.documentElement. Volontairement
 * limité aux valeurs purement visuelles (fond/bordure/texte/primary + dérivés
 * hover/adaptatifs) : les tokens cartographiques (navbarOverlayBg, logoBackground,
 * countryColors, lakesColores, cantonColores, districtColores, communesColores,
 * selectionColor) restent hors périmètre et ne sont pas publiés, ils sont
 * consommés en JavaScript (Leaflet/deck.gl), pas en CSS.
 */
const THEME_CSS_VARIABLES: Record<string, string> = {
  background: "--theme-background",
  borderColor: "--theme-border-color",
  textColor: "--theme-text-color",
  primary: "--theme-primary",
  hoverText05: "--theme-hover-text-05",
  hoverText07: "--theme-hover-text-07",
  hoverText30: "--theme-hover-text-30",
  adaptiveTextColorPrimary: "--theme-adaptive-text-color-primary",
  hoverPrimary04: "--theme-hover-primary-04",
  hoverPrimary06: "--theme-hover-primary-06",
  hoverPrimary10: "--theme-hover-primary-10",
  hoverPrimary15: "--theme-hover-primary-15",
  hoverPrimary30: "--theme-hover-primary-30",
  hoverPrimary90: "--theme-hover-primary-90",
  hoverBg08: "--theme-hover-bg-08",
  cardBg: "--theme-card-bg",
};

type ThemeContextValue = {
  mode: ThemeMode;
  toggleMode: () => void;
  refreshTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const MODE_STORAGE_KEY = "theme_mode";

function getInitialMode(): ThemeMode {
  // Sécurité SSR / tests
  if (typeof window === "undefined") return "light";

  // Si l'utilisateur a déjà choisi un mode -> priorité
  const stored = window.localStorage.getItem(MODE_STORAGE_KEY);
  if (stored === "dark" || stored === "light") {
    return stored;
  }

  // Sinon, on prend la valeur par défaut du backend
  const cfg: ThemeConfig = loadThemeConfig();
  const fromConfig = (cfg.theme_default_mode as ThemeMode) ?? "light";
  return fromConfig === "dark" ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(() => getInitialMode());
  const [themeVersion, setThemeVersion] = useState(0);

  // Persistance du choix de utilisateur
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    }
  }, [mode]);

  // Diffusion des tokens du thème en variables CSS globales (:root), à partir
  // de la même logique de résolution que useTheme() (getThemeTokens +
  // getDerivedThemeValues), avant la peinture pour éviter tout flash.
  // Dépend aussi de themeVersion pour rester synchronisé après refreshTheme()
  // (enregistrement d'un thème depuis l'administration).
  useLayoutEffect(() => {
    const cfg = loadThemeConfig();
    const tokens = getThemeTokens(cfg, mode);
    const values: Record<string, string> = {
      ...tokens,
      ...getDerivedThemeValues(tokens, mode),
    };

    for (const [key, cssVariable] of Object.entries(THEME_CSS_VARIABLES)) {
      document.documentElement.style.setProperty(cssVariable, values[key]);
    }
  }, [mode, themeVersion]);

  const toggleMode = () => setMode((prev) => (prev === "dark" ? "light" : "dark"));
  
  const refreshTheme = () => setThemeVersion((v) => v + 1);

  return (
    <ThemeContext.Provider value={{ mode, toggleMode, refreshTheme }}>
      {/* on force un rerender global quand themeVersion change */}
      <div key={themeVersion}>{children}</div>
    </ThemeContext.Provider>
  );
}

export function useThemeMode() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useThemeMode must be used inside ThemeProvider");
  }
  return ctx;
}

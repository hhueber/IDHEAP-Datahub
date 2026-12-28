import React from "react";
import type { Entity, ShowInsights } from "@/features/pageShow/show_type";
import InsightsMiniMap from "@/features/maps/miniMap/InsightsMiniMap";
import { useTranslation } from "react-i18next";
import { Button } from "@/utils/UI";

type Props = {
  insights?: ShowInsights | null;
  onChildShow?: (entity: Entity, uid: number) => void;
};

type TabKey = "map" | "stats";

export default function InsightsPanel({ insights, onChildShow }: Props) {
  const { t } = useTranslation();

  const hasMap = !!insights?.map;
  const hasStats = !!insights?.stats?.items?.length;

  const tabs: { key: TabKey; label: string }[] = [];
  if (hasMap) tabs.push({ key: "map", label: t("dashboardSidebar.pageShow.insightsPanel.map") });
  if (hasStats) tabs.push({ key: "stats", label: t("dashboardSidebar.pageShow.insightsPanel.stats") });

  const [tab, setTab] = React.useState<TabKey | null>(tabs[0]?.key ?? null);

  React.useEffect(() => {
    setTab(tabs[0]?.key ?? null);
  }, [hasMap, hasStats]);

  if (!tabs.length) {
    return (
      <div className="text-sm text-[var(--theme-hover-text-07)]">
        {t("dashboardSidebar.pageShow.insightsPanel.noInsights")}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => {
          const active = tab === item.key;

          return (
            <Button
              key={item.key}
              variant="secondary"
              size="sm"
              onClick={() => setTab(item.key)}
              style={
                {
                  ...(active && { backgroundColor: "var(--theme-hover-primary-04)" }),
                  "--button-hover-bg": "var(--theme-hover-primary-04)",
                } as React.CSSProperties
              }
            >
              {item.label}
            </Button>
          );
        })}
      </div>

      {tab === "map" && hasMap && insights?.map && (
        <div
          className="rounded-xl border overflow-hidden border-[var(--theme-border-color)] bg-[var(--theme-background)]"
        >
          <div className="px-4 py-3 border-b border-[var(--theme-border-color)]">
            <div className="text-sm font-semibold">
              {t("dashboardSidebar.pageShow.insightsPanel.map")}
            </div>
            <div className="text-xs text-[var(--theme-hover-text-07)]">
              {t("dashboardSidebar.pageShow.insightsPanel.mapContext")}
            </div>
          </div>

          <div className="h-[320px]">
            <InsightsMiniMap
              mapData={insights.map}
              onChildClick={onChildShow}
            />
          </div>
        </div>
      )}

      {tab === "stats" && hasStats && (
        <div
          className="rounded-xl border p-4 border-[var(--theme-border-color)] bg-[var(--theme-hover-primary-04)]"
        >
          <div className="text-sm font-semibold mb-3">
            {t("dashboardSidebar.pageShow.insightsPanel.stats")}
          </div>

          <div className="flex flex-col gap-2">
            {insights?.stats?.items?.map((item, index) => (
              <div
                key={`${item.label_key}-${index}`}
                className="flex items-center justify-between gap-4 rounded-lg px-3 py-2 border bg-[var(--theme-background)] border-[var(--theme-border-color)]"
              >
                <span className="text-sm text-[var(--theme-hover-text-07)]">
                  {t(`dashboardSidebar.pageShow.insightsPanel.stat.${item.label_key}`)}
                </span>
                <span className="text-sm font-medium text-[var(--theme-text-color)]">
                  {typeof item.value === "boolean"
                    ? item.value
                      ? t("dashboardSidebar.pageShow.visibility.private")
                      : t("dashboardSidebar.pageShow.visibility.public")
                    : item.value === null || item.value === undefined || item.value === ""
                    ? "—"
                    : String(item.value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

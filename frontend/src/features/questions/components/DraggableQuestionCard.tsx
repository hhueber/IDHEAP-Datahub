import type React from "react";
import { useMemo, useState } from "react";
import type {
  DragQuestionPayload,
  QuestionOriginScope,
} from "@/features/questions/types/questionCollections";
import { useTranslation } from "react-i18next";

type Props = {
  uid: number;
  label: string;
  text: string;
  primary: string;
  selected: boolean;
  onClick: () => void;
  scope: QuestionOriginScope;
  surveyUid: number | null;
  isSaved?: boolean;
  compact?: boolean;
  removable?: boolean;
  onRemove?: () => void;
  onQuickSavedToggle?: () => void;
};

const DRAG_MIME_TYPE = "application/x-question-item";

export const QUESTION_DRAG_MIME_TYPE = DRAG_MIME_TYPE;

export default function DraggableQuestionCard({
  uid,
  label,
  text,
  primary,
  selected,
  onClick,
  scope,
  surveyUid,
  isSaved = false,
  compact = false,
  removable = false,
  onRemove,
  onQuickSavedToggle,
}: Props) {
  const { t } = useTranslation();
  const [dragging, setDragging] = useState<boolean>(false);

  const miniActionClass =
    "rounded-lg border px-2 py-1 text-[11px] transition-all duration-150 hover:scale-105 hover:shadow-sm active:scale-95 border-[var(--theme-border-color)] text-[var(--theme-text-color)] hover:bg-[var(--theme-hover-primary-04)]";

  const payload: DragQuestionPayload = useMemo(
    () => ({
      uid,
      label,
      text,
      primary,
      scope,
      surveyUid,
    }),
    [uid, label, text, primary, scope, surveyUid]
  );

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>): void => {
    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData(DRAG_MIME_TYPE, JSON.stringify(payload));
    e.dataTransfer.setData("text/plain", primary);
    setDragging(true);
  };

  const handleDragEnd = (): void => {
    setDragging(false);
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={`
        group w-full rounded-xl border shadow-sm
        transition-all duration-150
        hover:shadow-md hover:-translate-y-[1px] hover:bg-[var(--theme-hover-primary-06)]
        text-[var(--theme-text-color)]
        ${
          selected
            ? "bg-[var(--theme-hover-primary-06)] border-[var(--theme-hover-primary-06)]"
            : "bg-[var(--theme-background)] border-[var(--theme-border-color)]"
        }
        ${dragging ? "opacity-60 scale-[0.99]" : "opacity-100"}
        ${compact ? "p-2" : "p-3"}
      `}
      style={{
        boxShadow: selected ? "0 0 0 2px rgba(0,0,0,0.06)" : undefined,
      }}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={onClick}
          className="flex-1 text-left min-w-0"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className={`font-medium ${compact ? "text-xs" : "text-sm"}`}>
                {primary}
              </div>

              <div
                className={`mt-1 flex flex-wrap gap-1 text-[var(--theme-hover-text-07)] ${compact ? "text-[10px]" : "text-[11px]"}`}
              >
                {isSaved && (
                  <span
                    className="rounded-full px-2 py-0.5 border border-[var(--theme-border-color)] bg-[var(--theme-hover-primary-04)]"
                  >
                    {t("home.question_card.saved")}
                  </span>
                )}
              </div>
            </div>

            <div
              className="shrink-0 rounded-lg px-2 py-1 border text-[11px] opacity-0 group-hover:opacity-100 transition-opacity border-[var(--theme-border-color)] bg-[var(--theme-hover-primary-04)] text-[var(--theme-text-color)]"
              aria-hidden="true"
            >
              {t("home.question_card.drag")}
            </div>
          </div>
        </button>

        <div className="flex flex-col gap-1 shrink-0">
          {onQuickSavedToggle && (
            <button
              type="button"
              onClick={onQuickSavedToggle}
              className={`${miniActionClass} ${isSaved ? "bg-[var(--theme-hover-primary-04)]" : "bg-[var(--theme-background)]"}`}
              title={isSaved ? t("home.question_card.removeSaved") : t("home.question_card.addSaved")}
            >
              {"\u2605"} {/* Unicode star symbol */}
            </button>
          )}

          {removable && onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className={`${miniActionClass} bg-[var(--theme-background)]`}
              title={t("home.question_card.remove")}
            >
              {"\u2715"} {/* croix */}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

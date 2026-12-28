import type React from "react";
import { useState } from "react";
import DraggableQuestionCard, {
  QUESTION_DRAG_MIME_TYPE,
} from "@/features/questions/components/DraggableQuestionCard";
import type {
  DragQuestionPayload,
  QuestionCollectionKind,
  StoredQuestionItem,
} from "@/features/questions/types/questionCollections";
import { useTranslation } from "react-i18next";

type Props = {
  kind: QuestionCollectionKind;
  title: string;
  description: string;
  items: StoredQuestionItem[];
  onDropQuestion: (kind: QuestionCollectionKind, item: StoredQuestionItem) => void;
  onRemoveQuestion: (kind: QuestionCollectionKind, item: StoredQuestionItem) => void;
  onSelectQuestion?: (uid: number) => void;
  selectedQuestionUid?: number | null;
};

function parseDraggedQuestion(
  e: React.DragEvent<HTMLDivElement>
): DragQuestionPayload | null {
  const raw = e.dataTransfer.getData(QUESTION_DRAG_MIME_TYPE);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as DragQuestionPayload;

    if (
      typeof parsed.uid !== "number" ||
      typeof parsed.label !== "string" ||
      typeof parsed.text !== "string" ||
      typeof parsed.primary !== "string" ||
      (parsed.scope !== "global" && parsed.scope !== "per_survey") ||
      (typeof parsed.surveyUid !== "number" && parsed.surveyUid !== null)
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export default function QuestionDropZone({
  kind,
  title,
  description,
  items,
  onDropQuestion,
  onRemoveQuestion,
  onSelectQuestion,
  selectedQuestionUid,
}: Props) {
  const [isOver, setIsOver] = useState<boolean>(false);
  const { t } = useTranslation();

  const empty = items.length === 0;

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>): void => {
    const hasData = Array.from(e.dataTransfer.types).includes(QUESTION_DRAG_MIME_TYPE);
    if (!hasData) return;

    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setIsOver(true);
  };

  const handleDragLeave = (): void => {
    setIsOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    setIsOver(false);

    const parsed = parseDraggedQuestion(e);
    if (!parsed) return;

    onDropQuestion(kind, {
      uid: parsed.uid,
      label: parsed.label,
      text: parsed.text,
      primary: parsed.primary,
      scope: parsed.scope,
      surveyUid: parsed.surveyUid,
    });
  };

  return (
    <div
      id="saved-question-selector"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        rounded-2xl border transition-all duration-150
        h-[180px] flex flex-col
        text-[var(--theme-text-color)]
        ${isOver ? "shadow-lg scale-[1.02] bg-[var(--theme-hover-primary-04)] border-[var(--theme-hover-primary-04)]" : "shadow-sm bg-[var(--theme-background)] border-[var(--theme-border-color)]"}
      `}
    >
      <div className="p-4 flex flex-col h-full">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="text-xs mt-1 text-[var(--theme-hover-text-07)]">
              {description}
            </p>
          </div>

          <div
            className={`rounded-xl border px-2 py-1 text-[11px] border-[var(--theme-border-color)] text-[var(--theme-text-color)] ${
              isOver ? "bg-[var(--theme-background)]" : "bg-[var(--theme-hover-primary-04)]"
            }`}
          >
            {items.length}
          </div>
        </div>

        <div className="mt-3 max-h-40 overflow-y-auto space-y-2 pr-1">
          {empty ? (
            <div
              className={`rounded-xl border border-dashed px-3 py-4 text-sm text-center transition-all duration-150 border-[var(--theme-border-color)] text-[var(--theme-hover-text-07)] ${
                isOver ? "bg-[var(--theme-background)]" : "bg-transparent"
              }`}
            >
              {isOver ? t("home.question_drop_zone.release_to_add") : t("home.question_drop_zone.drag_question")}
            </div>
          ) : (
            items.map((item) => (
              <DraggableQuestionCard
                key={`${item.scope}:${item.surveyUid ?? "none"}:${item.uid}`}
                uid={item.uid}
                label={item.label}
                text={item.text}
                primary={item.primary}
                selected={selectedQuestionUid === item.uid}
                onClick={() => onSelectQuestion?.(item.uid)}
                scope={item.scope}
                surveyUid={item.surveyUid}
                compact
                removable
                onRemove={() => onRemoveQuestion(kind, item)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

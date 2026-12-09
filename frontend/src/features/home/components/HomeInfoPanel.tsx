import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import YearSelector from "@/features/home/components/YearSelector";
import type { HomeBootstrap } from "@/features/home/services/homeApi";
import { useSurveyQuestions } from "@/features/questions/hooks/useSurveyQuestions";
import MapExportButtons from "@/features/home/components/MapExportButtons";
import { useTheme } from "@/theme/useTheme";
import { useQuestionYears } from "@/features/questions/hooks/useQuestionYears";
import type { ChoroplethGranularity } from "@/features/geo/geoApi";
import GlobalQuestionTimeline from "@/features/home/components/GlobalQuestionTimeline";
import QuestionCollectionsPanel from "@/features/questions/components/QuestionCollectionsPanel";
import DraggableQuestionCard from "@/features/questions/components/DraggableQuestionCard";
import { useQuestionCollections } from "@/features/questions/hooks/useQuestionCollections";
import HomeProjectSelector from "@/features/home/components/HomeProjectSelector";
import type {
    QuestionCollectionKind,
    StoredQuestionItem,
    QuestionOriginScope,
} from "@/features/questions/types/questionCollections";

const GLOBAL_UID = -1;

type Props = {
    data: HomeBootstrap | null;
    loading: boolean;
    error: Error | null;
    errorKey?: string | null;
    selectedProjectUid: number | null;
    onProjectChange: (uid: number | null) => void;
    selectedSurveyUid: number;
    onSurveyChange: (uid: number) => void;
    selectedQuestionUid: number | null;
    onQuestionSelect: (uid: number) => void;
    globalYear: number | null;
    onGlobalYearChange: (y: number | null) => void;
    granularity: ChoroplethGranularity;
    onGranularityChange: (g: ChoroplethGranularity) => void;
};

/** Panneau de contrôle pour choix des question */
export default function HomeInfoPanel({
    data,
    loading,
    error,
    errorKey,
    selectedProjectUid,
    onProjectChange,
    selectedSurveyUid,
    onSurveyChange,
    selectedQuestionUid,
    onQuestionSelect,
    globalYear,
    onGlobalYearChange,
    granularity,
    onGranularityChange,
}: Props) {
    const { t } = useTranslation();

    const { textColor, background, borderColor, hoverPrimary04, hoverText07 } =
        useTheme();

    const { saved, addToCollection, removeFromCollection, isSaved } =
        useQuestionCollections();

    // Tant qu'aucun projet n'est choisi, on ne propose ni années ni questions
    const hasProject = selectedProjectUid != null;

    const projectSurveys = useMemo(
        () =>
            hasProject
                ? (data?.surveys ?? []).filter(
                      (s) => s.project_uid === selectedProjectUid,
                  )
                : [],
        [data?.surveys, selectedProjectUid, hasProject],
    );

    const surveysWithGlobal = useMemo(
        () => [{ uid: GLOBAL_UID, year: Number.NaN }, ...projectSurveys],
        [projectSurveys],
    );

    const showGlobals = selectedSurveyUid === GLOBAL_UID;

    const {
        data: bySurvey,
        loading: loadingS,
        errorKey: errorKeyS,
    } = useSurveyQuestions(showGlobals ? null : selectedSurveyUid);

    // années dispo pour la question globale sélectionnée
    const yearsQuestionUid = showGlobals ? selectedQuestionUid : null;
    const yearsScope: "global" | "per_survey" = showGlobals
        ? "global"
        : "per_survey";

    const { years, loading: loadingYears } = useQuestionYears(
        yearsQuestionUid,
        yearsScope,
    );

    const visibleQuestions = useMemo(() => {
        if (showGlobals) {
            return data?.globals?.items ?? [];
        }

        return bySurvey ?? [];
    }, [showGlobals, data?.globals?.items, bySurvey]);

    const questionScope: QuestionOriginScope = showGlobals
        ? "global"
        : "per_survey";

    // Sélectionne automatiquement l'année la plus récente uniquement
    // si aucune année n'a encore été choisie.
    useEffect(() => {
        if (
            !showGlobals ||
            selectedQuestionUid == null ||
            globalYear != null ||
            years.length === 0
        ) {
            return;
        }

        const latestYear = Math.max(...years);

        onGlobalYearChange(latestYear);
    }, [
        showGlobals,
        selectedQuestionUid,
        globalYear,
        years,
        onGlobalYearChange,
    ]);

    const granularityItems = [
        { key: "commune" as const, label: "Communal" },
        { key: "district" as const, label: "District" },
        { key: "canton" as const, label: "Cantonal" },
        { key: "federal" as const, label: "Federal" },
    ];

    const handleDropQuestion = (
        kind: QuestionCollectionKind,
        item: StoredQuestionItem,
    ): void => {
        addToCollection(kind, item);
    };

    const handleRemoveQuestion = (
        kind: QuestionCollectionKind,
        item: StoredQuestionItem,
    ): void => {
        removeFromCollection(kind, item);
    };

    const toggleQuestionInCollection = (
        kind: QuestionCollectionKind,
        item: StoredQuestionItem,
    ): void => {
        const exists = isSaved(item);

        if (exists) {
            removeFromCollection(kind, item);
            return;
        }

        addToCollection(kind, item);
    };

    const surveyYear = data?.surveys?.find(
        (s) => s.uid === selectedSurveyUid,
    )?.year;
    const showGlobalTimeline = hasProject && showGlobals;

    return (
        <div className="space-y-4 px-3 py-2">
            {/* État global */}
            {(loading || error) && (
                <section
                    className="rounded-2xl shadow-sm  p-3"
                    style={{
                        backgroundColor: background,
                        borderWidth: 1,
                        borderStyle: "solid",
                        borderColor: borderColor,
                    }}
                >
                    {loading && (
                        <p
                            className="text-sm"
                            style={{ color: hoverPrimary04 }}
                        >
                            {t("common.loading")}
                        </p>
                    )}
                    {error && (
                        <p className="text-red-600">
                            {t(errorKey ?? "home.bootstrapError")}
                        </p>
                    )}
                </section>
            )}
            {/* Carte sélection projet */}
            <section
                id="project-selector"
                className="rounded-2xl shadow-sm p-4"
                style={{
                    backgroundColor: background,
                    borderWidth: 1,
                    borderStyle: "solid",
                    borderColor: borderColor,
                }}
            >
                <h2
                    className="text-sm font-semibold mb-2"
                    style={{ color: textColor }}
                >
                    {t("home.sectionProject")}
                </h2>
                <div className="max-w-sm">
                    <HomeProjectSelector
                        projects={data?.projects ?? []}
                        valueUid={selectedProjectUid}
                        onChange={onProjectChange}
                    />
                </div>
            </section>

            {/* Carte sélection année */}
            <section
                id="year-selector"
                className="rounded-2xl shadow-sm p-4"
                style={{
                    backgroundColor: background,
                    borderWidth: 1,
                    borderStyle: "solid",
                    borderColor: borderColor,
                    // minHeight: 280,
                }}
            >
                <h2
                    className="text-sm font-semibold mb-2"
                    style={{ color: textColor }}
                >
                    {t("home.sectionDates")}
                </h2>

                {/* Dropdown choix année ou global */}
                <div className="max-w-sm">
                    {hasProject ? (
                        <YearSelector
                            surveys={surveysWithGlobal}
                            valueUid={selectedSurveyUid}
                            onChange={(s) => onSurveyChange(s.uid)}
                            placeholder={t("home.chooseYear")}
                            globalLabel={t("home.globalOption")}
                        />
                    ) : (
                        <p
                            className="text-xs opacity-60"
                            style={{ color: textColor }}
                        >
                            {t("home.selectProjectFirst")}
                        </p>
                    )}
                </div>

                {/* Timeline uniquement si une question globale est sélectionnée */}
                <div
                    className={`
            grid
            transition-all
            duration-300
            ease-in-out
            ${
                showGlobalTimeline
                    ? "grid-rows-[1fr] opacity-100 mt-4"
                    : "grid-rows-[0fr] opacity-0 mt-0 pointer-events-none"
            }
          `}
                    aria-hidden={!showGlobalTimeline}
                >
                    <div className="min-h-0 overflow-hidden">
                        <div
                            className={`
                transition-all
                duration-300
                ease-out
                ${
                    showGlobalTimeline
                        ? "translate-y-0 scale-100"
                        : "-translate-y-2 scale-[0.98]"
                }
              `}
                        >
                            <GlobalQuestionTimeline
                                visible={showGlobalTimeline}
                                isGlobal={showGlobals}
                                allYears={[...projectSurveys]
                                    .map((s) => s.year)
                                    .filter((y) => Number.isFinite(y))}
                                enabledYears={years}
                                selectedYear={globalYear}
                                onSelect={(year) => onGlobalYearChange(year)}
                                loading={loadingYears}
                                questionSelected={selectedQuestionUid != null}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Carte questions */}
            <section
                className="rounded-2xl shadow-sm p-4"
                style={{
                    backgroundColor: background,
                    borderWidth: 1,
                    borderStyle: "solid",
                    borderColor,
                }}
            >
                <h2
                    className="text-sm font-semibold mb-3"
                    style={{ color: textColor }}
                >
                    {t("home.sectionQuestions")}
                </h2>

                <div className="space-y-4">
                    <div
                        id="question-selector"
                        className="rounded-2xl border p-3"
                        style={{
                            backgroundColor: background,
                            borderColor,
                            borderWidth: 1,
                            borderStyle: "solid",
                        }}
                    >
                        <div className="mb-3 flex items-center justify-between gap-3">
                            <div>
                                <h3
                                    className="text-sm font-semibold"
                                    style={{ color: textColor }}
                                >
                                    {t("home.selectionQuestions")}
                                </h3>
                            </div>
                        </div>

                        <div className="max-h-72 overflow-y-auto grid grid-cols-1 gap-2">
                            {!hasProject ? (
                                <EmptyHint
                                    text={t("home.selectProjectFirst")}
                                />
                            ) : showGlobals ? (
                                !loading &&
                                !error &&
                                (visibleQuestions.length ? (
                                    visibleQuestions.map((q) => {
                                        const item: StoredQuestionItem = {
                                            uid: q.uid,
                                            label: q.label,
                                            text: q.text,
                                            primary: q.text || q.label,
                                            scope: questionScope,
                                            surveyUid: null,
                                        };

                                        return (
                                            <DraggableQuestionCard
                                                key={q.uid}
                                                uid={q.uid}
                                                label={q.label}
                                                text={q.text}
                                                primary={q.text || q.label}
                                                selected={
                                                    selectedQuestionUid ===
                                                    q.uid
                                                }
                                                onClick={() =>
                                                    onQuestionSelect(q.uid)
                                                }
                                                scope={questionScope}
                                                surveyUid={null}
                                                isSaved={isSaved(item)}
                                                onQuickSavedToggle={() =>
                                                    toggleQuestionInCollection(
                                                        "saved",
                                                        item,
                                                    )
                                                }
                                            />
                                        );
                                    })
                                ) : (
                                    <EmptyHint
                                        text={t("home.noGlobalQuestions")}
                                    />
                                ))
                            ) : (
                                <>
                                    {loadingS && (
                                        <p
                                            className="text-sm"
                                            style={{ color: hoverPrimary04 }}
                                        >
                                            {t("common.loading")}
                                        </p>
                                    )}
                                    {errorKeyS && (
                                        <p className="text-red-600">
                                            {t(errorKeyS)}
                                        </p>
                                    )}

                                    {!loadingS &&
                                        !errorKeyS &&
                                        (visibleQuestions.length ? (
                                            visibleQuestions.map((q) => {
                                                const item: StoredQuestionItem =
                                                    {
                                                        uid: q.uid,
                                                        label: q.label,
                                                        text: q.text,
                                                        primary:
                                                            q.text || q.label,
                                                        scope: questionScope,
                                                        surveyUid:
                                                            selectedSurveyUid,
                                                        year: surveyYear,
                                                    };

                                                return (
                                                    <DraggableQuestionCard
                                                        key={q.uid}
                                                        uid={q.uid}
                                                        label={q.label}
                                                        text={q.text}
                                                        primary={
                                                            q.text || q.label
                                                        }
                                                        selected={
                                                            selectedQuestionUid ===
                                                            q.uid
                                                        }
                                                        onClick={() =>
                                                            onQuestionSelect(
                                                                q.uid,
                                                            )
                                                        }
                                                        scope={questionScope}
                                                        surveyUid={
                                                            selectedSurveyUid
                                                        }
                                                        isSaved={isSaved(item)}
                                                        onQuickSavedToggle={() =>
                                                            toggleQuestionInCollection(
                                                                "saved",
                                                                item,
                                                            )
                                                        }
                                                    />
                                                );
                                            })
                                        ) : (
                                            <EmptyHint
                                                text={t(
                                                    "home.noQuestionsForSelection",
                                                )}
                                            />
                                        ))}
                                </>
                            )}
                        </div>
                    </div>

                    <QuestionCollectionsPanel
                        saved={saved}
                        onDropQuestion={handleDropQuestion}
                        onRemoveQuestion={handleRemoveQuestion}
                        onSelectQuestion={onQuestionSelect}
                        selectedQuestionUid={selectedQuestionUid}
                    />
                </div>
            </section>

            {/* Carte granularité */}
            <section
                id="granularity-selector"
                className="rounded-2xl shadow-sm p-4"
                style={{
                    backgroundColor: background,
                    borderWidth: 1,
                    borderStyle: "solid",
                    borderColor,
                }}
            >
                <h2
                    className="text-sm font-semibold mb-3"
                    style={{ color: textColor }}
                >
                    {t("home.granularity")}
                </h2>

                <div className="grid grid-cols-2 gap-2">
                    {granularityItems.map((it) => {
                        const active = granularity === it.key;

                        return (
                            <button
                                key={it.key}
                                type="button"
                                onClick={() => onGranularityChange(it.key)}
                                onMouseEnter={(e) => {
                                    if (!active)
                                        e.currentTarget.style.backgroundColor =
                                            hoverPrimary04;
                                }}
                                onMouseLeave={(e) => {
                                    if (!active)
                                        e.currentTarget.style.backgroundColor =
                                            background;
                                }}
                                className="
                  rounded-xl px-3 py-2 border text-sm font-medium
                  transition-colors duration-150
                  active:translate-y-[1px]
                "
                                style={{
                                    borderColor,
                                    backgroundColor: active
                                        ? hoverPrimary04
                                        : background,
                                    color: textColor,
                                }}
                            >
                                {it.label}
                            </button>
                        );
                    })}
                </div>
            </section>

            <MapExportButtons />
        </div>
    );
}

function EmptyHint({ text }: { text: string }) {
    const { background, borderColor, hoverText07 } = useTheme();
    return (
        <div
            className="rounded-xl text-sm px-3 py-2"
            style={{
                backgroundColor: background,
                borderWidth: 1,
                borderStyle: "solid",
                borderColor: borderColor,
                color: hoverText07,
            }}
        >
            {text}
        </div>
    );
}

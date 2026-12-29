import React from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/useTheme";
import type {
    DataImportMappingState,
    ImportColumnSummary,
    MappingIssue,
    ResponseColumnSettings,
    ResponseColumnStatus,
} from "@/features/dataImport/dataImportTypes";
import { DataImportStepFooter } from "@/features/dataImport/components/DataImportStepFooter";
import { DataImportColumnProfile } from "@/features/dataImport/components/responses/DataImportColumnProfile";

type DataImportResponsesStepProps = {
    columns: ImportColumnSummary[];
    mappingState: DataImportMappingState;
    ignoredColumns: number[];
    ignoredQuestionCodes: string[];
    columnsSettings: Record<number, ResponseColumnSettings>;
    validated: boolean;
    saving: boolean;
    errors: MappingIssue[];
    onIgnoredColumnsChange: (columns: number[]) => void;
    onIgnoredQuestionCodesChange: (codes: string[]) => void;
    onColumnSettingsChange: (
        settings: Record<number, ResponseColumnSettings>,
    ) => void;
    onValidate: () => void;
};

export function DataImportResponsesStep({
    columns,
    mappingState,
    ignoredColumns,
    ignoredQuestionCodes,
    columnsSettings,
    validated,
    saving,
    errors,
    onIgnoredColumnsChange,
    onIgnoredQuestionCodesChange,
    onColumnSettingsChange,
    onValidate,
}: DataImportResponsesStepProps) {
    const { t } = useTranslation();
    const { textColor, background, borderColor, hoverPrimary04, primary } =
        useTheme();

    const [search, setSearch] = React.useState("");
    const [selectedColumnIndex, setSelectedColumnIndex] = React.useState<
        number | null
    >(columns[0]?.index ?? null);

    const backendStatuses = React.useMemo(
        () =>
            new Map(
                mappingState.response_columns.map((column) => [
                    column.index,
                    column.status,
                ]),
            ),
        [mappingState],
    );
    //ignored viens du local et linked vient du back
    const getStatus = React.useCallback(
        (column: ImportColumnSummary): ResponseColumnStatus => {
            if (ignoredColumns.includes(column.index)) return "ignored";

            return backendStatuses.get(column.index) === "linked"
                ? "linked"
                : "unlinked";
        },
        [ignoredColumns, backendStatuses],
    );

    const linkedColumns = columns.filter(
        (column) => getStatus(column) === "linked",
    );
    const unlinkedColumns = columns.filter(
        (column) => getStatus(column) === "unlinked",
    );
    const ignoredCount =
        columns.length - linkedColumns.length - unlinkedColumns.length;

    const questionsWithoutResponses =
        mappingState.questions_without_responses.filter(
            (code) => !ignoredQuestionCodes.includes(code),
        );

    const groupedColumns = React.useMemo(() => {
        const query = search.trim().toLowerCase();
        const groups: Record<ResponseColumnStatus, ImportColumnSummary[]> = {
            linked: [],
            unlinked: [],
            ignored: [],
        };

        columns
            .filter((column) =>
                query
                    ? column.original_name.toLowerCase().includes(query)
                    : true,
            )
            .forEach((column) => {
                groups[getStatus(column)].push(column);
            });

        return groups;
    }, [columns, search, getStatus]);

    const selectedColumn =
        columns.find((column) => column.index === selectedColumnIndex) ?? null;
    const selectedStatus = selectedColumn ? getStatus(selectedColumn) : null;

    const toggleIgnored = (columnIndex: number) => {
        if (ignoredColumns.includes(columnIndex)) {
            onIgnoredColumnsChange(
                ignoredColumns.filter((index) => index !== columnIndex),
            );
            return;
        }

        onIgnoredColumnsChange([...ignoredColumns, columnIndex]);
    };

    const ignoreUnlinked = () => {
        onIgnoredColumnsChange([
            ...ignoredColumns,
            ...unlinkedColumns.map((column) => column.index),
        ]);
    };

    const getWarning = () => {
        if (unlinkedColumns.length > 0) {
            return t("dataImport.responses.unlinkedColumns", {
                count: unlinkedColumns.length,
            });
        }

        if (questionsWithoutResponses.length > 0) {
            return t("dataImport.responses.questionsWithoutResponses", {
                count: questionsWithoutResponses.length,
            });
        }

        if (linkedColumns.length === 0) {
            return t("dataImport.responses.noLinkedColumns");
        }

        return null;
    };

    const renderColumnButton = (column: ImportColumnSummary) => {
        const active = column.index === selectedColumnIndex;
        const status = getStatus(column);

        return (
            <button
                key={column.index}
                type="button"
                onClick={() => setSelectedColumnIndex(column.index)}
                className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition hover:opacity-80"
                style={{
                    borderColor: active ? primary : borderColor,
                    backgroundColor: active ? hoverPrimary04 : background,
                    color: active ? primary : textColor,
                    opacity: status === "ignored" ? 0.55 : 1,
                }}
            >
                <span
                    className={[
                        "min-w-0 truncate font-semibold",
                        status === "ignored" ? "line-through" : "",
                    ].join(" ")}
                >
                    {column.original_name}
                </span>

                {status === "linked" && column.needs_review && (
                    <span
                        className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700"
                        title={t("dataImport.responses.profile.needsReview")}
                    >
                        ?
                    </span>
                )}

                {status === "unlinked" && (
                    <span className="shrink-0 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                        !
                    </span>
                )}
            </button>
        );
    };

    return (
        <section className="flex flex-col gap-4">
            <div
                className="rounded-3xl border p-4 sm:p-5"
                style={{ backgroundColor: background, borderColor }}
            >
                <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                    <div>
                        <div
                            className="mb-2 inline-flex rounded-full border px-3 py-1 text-xs font-medium"
                            style={{
                                borderColor,
                                backgroundColor: hoverPrimary04,
                                color: primary,
                            }}
                        >
                            {t("dataImport.responses.badge")}
                        </div>

                        <h2 className="text-lg font-semibold">
                            {t("dataImport.responses.title")}
                        </h2>

                        <p className="mt-1 max-w-3xl text-sm leading-6 opacity-70">
                            {t("dataImport.responses.description")}
                        </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                        {unlinkedColumns.length > 0 && (
                            <button
                                type="button"
                                onClick={ignoreUnlinked}
                                className="w-fit rounded-xl border px-3 py-2 text-xs font-semibold transition hover:opacity-80"
                                style={{
                                    borderColor,
                                    backgroundColor: background,
                                }}
                            >
                                {t("dataImport.responses.ignoreUnlinked")}
                            </button>
                        )}
                    </div>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                    <ResponsesMetric
                        label={t(
                            "dataImport.responses.metrics.questionsWithoutResponses",
                        )}
                        value={questionsWithoutResponses.length}
                        warning={questionsWithoutResponses.length > 0}
                    />
                    <ResponsesMetric
                        label={t("dataImport.responses.metrics.linked")}
                        value={linkedColumns.length}
                    />
                    <ResponsesMetric
                        label={t("dataImport.responses.metrics.unlinked")}
                        value={unlinkedColumns.length}
                        warning={unlinkedColumns.length > 0}
                    />
                    <ResponsesMetric
                        label={t("dataImport.responses.metrics.ignored")}
                        value={ignoredCount}
                    />
                </div>
            </div>

            <QuestionsWithoutResponses
                codes={questionsWithoutResponses}
                ignoredCodes={ignoredQuestionCodes}
                onIgnoredCodesChange={onIgnoredQuestionCodesChange}
            />

            {columns.length === 0 ? (
                <div
                    className="rounded-3xl border p-10 text-center text-sm opacity-60"
                    style={{ backgroundColor: background, borderColor }}
                >
                    {t("dataImport.responses.noColumns")}
                </div>
            ) : (
                <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
                    <aside
                        className="flex flex-col gap-3 rounded-3xl border p-3"
                        style={{ backgroundColor: background, borderColor }}
                    >
                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder={t(
                                "dataImport.responses.searchPlaceholder",
                            )}
                            className="h-9 w-full rounded-xl border px-3 text-xs outline-none"
                            style={{
                                borderColor,
                                backgroundColor: background,
                                color: textColor,
                            }}
                        />

                        <div className="flex max-h-[30rem] flex-col gap-1.5 overflow-y-auto pr-1">
                            {(
                                [
                                    "unlinked",
                                    "linked",
                                    "ignored",
                                ] as ResponseColumnStatus[]
                            ).map(
                                (status) =>
                                    groupedColumns[status].length > 0 && (
                                        <React.Fragment key={status}>
                                            <div className="mt-2 px-1 text-[11px] font-semibold uppercase tracking-wide opacity-60 first:mt-0">
                                                {t(
                                                    `dataImport.responses.groups.${status}`,
                                                )}{" "}
                                                ({groupedColumns[status].length}
                                                )
                                            </div>

                                            {groupedColumns[status].map(
                                                renderColumnButton,
                                            )}
                                        </React.Fragment>
                                    ),
                            )}
                        </div>
                    </aside>

                    <div
                        className="overflow-hidden rounded-3xl border"
                        style={{ backgroundColor: background, borderColor }}
                    >
                        {selectedColumn ? (
                            <>
                                <div
                                    className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between"
                                    style={{ borderColor }}
                                >
                                    <div className="min-w-0">
                                        <h3 className="truncate font-semibold">
                                            {selectedColumn.original_name}
                                        </h3>

                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                                            {selectedStatus === "linked" && (
                                                <span className="rounded-full bg-green-100 px-2 py-0.5 font-semibold text-green-700">
                                                    {t(
                                                        "dataImport.responses.linkedTo",
                                                        {
                                                            code: selectedColumn.original_name.trim(),
                                                        },
                                                    )}
                                                </span>
                                            )}

                                            {selectedStatus === "unlinked" && (
                                                <span className="rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                                                    {t(
                                                        "dataImport.responses.groups.unlinked",
                                                    )}
                                                </span>
                                            )}

                                            {selectedStatus === "ignored" && (
                                                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                                                    {t(
                                                        "dataImport.responses.groups.ignored",
                                                    )}
                                                </span>
                                            )}

                                            {selectedColumn.needs_review && (
                                                <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-700">
                                                    {t(
                                                        "dataImport.responses.profile.needsReview",
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleIgnored(
                                                    selectedColumn.index,
                                                )
                                            }
                                            className="w-fit rounded-xl border px-3 py-2 text-xs font-semibold transition hover:opacity-80"
                                            style={{
                                                borderColor,
                                                backgroundColor: background,
                                            }}
                                        >
                                            {selectedStatus === "ignored"
                                                ? t(
                                                      "dataImport.responses.restoreColumn",
                                                  )
                                                : t(
                                                      "dataImport.responses.ignoreColumn",
                                                  )}
                                        </button>
                                    </div>
                                </div>

                                {selectedStatus === "unlinked" && (
                                    <div className="m-4 rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm text-amber-800">
                                        {t(
                                            "dataImport.responses.unlinkedHelp",
                                            {
                                                name: selectedColumn.original_name,
                                            },
                                        )}
                                    </div>
                                )}

                                {selectedStatus === "ignored" && (
                                    <p className="py-10 text-center text-sm opacity-60">
                                        {t("dataImport.responses.ignoredHelp")}
                                    </p>
                                )}

                                {selectedStatus !== "ignored" && (
                                    <DataImportColumnProfile
                                        column={selectedColumn}
                                        settings={
                                            columnsSettings[
                                                selectedColumn.index
                                            ]
                                        }
                                        onSettingsChange={(settings) =>
                                            onColumnSettingsChange({
                                                ...columnsSettings,
                                                [selectedColumn.index]:
                                                    settings,
                                            })
                                        }
                                    />
                                )}
                            </>
                        ) : (
                            <p className="py-10 text-center text-sm opacity-60">
                                {t("dataImport.responses.chooseColumn")}
                            </p>
                        )}
                    </div>
                </div>
            )}

            <DataImportStepFooter
                summary={t("dataImport.responses.summary", {
                    count: linkedColumns.length,
                })}
                warning={getWarning()}
                validated={validated}
                errors={errors}
                disabled={saving || getWarning() !== null}
                onValidate={onValidate}
            />
        </section>
    );
}

function ResponsesMetric({
    label,
    value,
    warning = false,
}: {
    label: string;
    value: number;
    warning?: boolean;
}) {
    const { borderColor, hoverPrimary04 } = useTheme();

    return (
        <div
            className="rounded-2xl border px-3 py-3"
            style={{
                borderColor: warning ? "#f59e0b" : borderColor,
                backgroundColor: warning ? "#fef3c7" : hoverPrimary04,
            }}
        >
            <div
                className={[
                    "text-[11px] uppercase tracking-wide",
                    warning ? "text-amber-700" : "opacity-60",
                ].join(" ")}
            >
                {label}
            </div>

            <div
                className={[
                    "mt-1 text-lg font-bold",
                    warning ? "text-amber-700" : "",
                ].join(" ")}
            >
                {value}
            </div>
        </div>
    );
}

function QuestionsWithoutResponses({
    codes,
    ignoredCodes,
    onIgnoredCodesChange,
}: {
    codes: string[];
    ignoredCodes: string[];
    onIgnoredCodesChange: (codes: string[]) => void;
}) {
    const { t } = useTranslation();
    const { background, borderColor } = useTheme();

    if (codes.length === 0 && ignoredCodes.length === 0) return null;

    const buttonClass =
        "shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition hover:opacity-80";

    return (
        <div
            className="rounded-3xl border p-4 sm:p-5"
            style={{ backgroundColor: background, borderColor }}
        >
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-sm font-semibold">
                        {t("dataImport.responses.withoutResponses.title")}
                    </h3>
                    <p className="mt-1 text-xs opacity-70">
                        {t("dataImport.responses.withoutResponses.description")}
                    </p>
                </div>

                {codes.length > 0 && (
                    <button
                        type="button"
                        onClick={() =>
                            onIgnoredCodesChange([...ignoredCodes, ...codes])
                        }
                        className={buttonClass}
                        style={{ borderColor }}
                    >
                        {t("dataImport.responses.withoutResponses.ignoreAll")}
                    </button>
                )}
            </div>

            <ul className="mt-3 flex max-h-60 flex-col gap-1.5 overflow-y-auto pr-1">
                {codes.map((code) => (
                    <li
                        key={code}
                        className="flex items-center justify-between gap-3 text-sm"
                    >
                        <span className="min-w-0 truncate font-mono text-xs">
                            {code}
                        </span>
                        <button
                            type="button"
                            onClick={() =>
                                onIgnoredCodesChange([...ignoredCodes, code])
                            }
                            className={buttonClass}
                            style={{ borderColor }}
                        >
                            {t("dataImport.responses.ignore")}
                        </button>
                    </li>
                ))}

                {ignoredCodes.map((code) => (
                    <li
                        key={code}
                        className="flex items-center justify-between gap-3 text-sm opacity-60"
                    >
                        <span className="min-w-0 truncate font-mono text-xs line-through">
                            {code}
                        </span>
                        <button
                            type="button"
                            onClick={() =>
                                onIgnoredCodesChange(
                                    ignoredCodes.filter(
                                        (item) => item !== code,
                                    ),
                                )
                            }
                            className={buttonClass}
                            style={{ borderColor }}
                        >
                            {t("dataImport.responses.restoreColumn")}
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}

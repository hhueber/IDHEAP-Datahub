import React from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/useTheme";
import LoadingDots from "@/utils/LoadingDots";
import { fetchDataImportPreview } from "@/features/dataImport/dataImportApi";
import type { ImportColumnSummary } from "@/features/dataImport/dataImportTypes";
import type {
    DataImportResponseLabel,
    DataImportResponseLabels,
} from "@/features/dataImport/dataImportWorkflowTypes";
import { DataImportStepFooter } from "@/features/dataImport/components/DataImportStepFooter";

type DataImportResponsesStepProps = {
    importId: string;
    columns: ImportColumnSummary[];
    codeColumns: ImportColumnSummary[];
    ignoredColumns: number[];
    responseLabels: DataImportResponseLabels;
    validated: boolean;
    onResponseLabelsChange: (labels: DataImportResponseLabels) => void;
    onIgnoredColumnsChange: (columns: number[]) => void;
    onValidate: () => void;
};

type ResponseCode = {
    value: string;
    count: number | null;
};

type ColumnStatus = "linked" | "unlinked" | "ignored";

const CODES_PER_PAGE = 200;
const MAX_CODE_PAGES = 25;

const EMPTY_LABEL: DataImportResponseLabel = { label: "", ignored: false };

const getResponseCodes = (column: ImportColumnSummary): ResponseCode[] => {
    if (column.most_common_values && column.most_common_values.length > 0) {
        return column.most_common_values.map((item) => ({
            value: item.value ?? "",
            count: item.count,
        }));
    }

    return Array.from(new Set(column.sample_values ?? [])).map((value) => ({
        value,
        count: null,
    }));
};

const isCodeDone = (label: DataImportResponseLabel | undefined) =>
    !!label && (label.ignored || label.label.trim() !== "");

async function loadQuestionCodes(
    importId: string,
    codeColumns: ImportColumnSummary[],
) {
    const codes = new Set<string>();

    for (const column of codeColumns) {
        let page = 1;
        let totalRows = 0;

        try {
            do {
                const json = await fetchDataImportPreview({
                    importId,
                    section: column.section,
                    page,
                    perPage: CODES_PER_PAGE,
                    issuesOnly: false,
                    columnIndex: column.index,
                });

                if (!json.success) {
                    throw new Error(json.detail);
                }

                json.data.rows.forEach((row) => {
                    const value =
                        row.cells[String(column.index)]?.value?.trim();

                    if (value) codes.add(value);
                });

                totalRows = json.data.total_rows;
                page += 1;
            } while (
                (page - 1) * CODES_PER_PAGE < totalRows &&
                page <= MAX_CODE_PAGES
            );
        } catch (err) {
            console.error(err);

            (column.sample_values ?? []).forEach((value) => {
                if (value.trim()) codes.add(value.trim());
            });
        }
    }

    return Array.from(codes);
}

export function DataImportResponsesStep({
    importId,
    columns,
    codeColumns,
    ignoredColumns,
    responseLabels,
    validated,
    onResponseLabelsChange,
    onIgnoredColumnsChange,
    onValidate,
}: DataImportResponsesStepProps) {
    const { t } = useTranslation();
    const { textColor, background, borderColor, hoverPrimary04, primary } =
        useTheme();

    const [search, setSearch] = React.useState("");
    const [selectedColumnIndex, setSelectedColumnIndex] = React.useState<
        number | null
    >(columns[0]?.index ?? null);
    const [questionCodes, setQuestionCodes] = React.useState<string[]>([]);
    const [loadingCodes, setLoadingCodes] = React.useState(false);

    React.useEffect(() => {
        let cancelled = false;

        async function load() {
            setLoadingCodes(true);

            const codes = await loadQuestionCodes(importId, codeColumns);

            if (!cancelled) {
                setQuestionCodes(codes);
                setLoadingCodes(false);
            }
        }

        void load();

        return () => {
            cancelled = true;
        };
    }, [importId, codeColumns]);

    const codeSet = React.useMemo(
        () => new Set(questionCodes),
        [questionCodes],
    );

    const getStatus = React.useCallback(
        (column: ImportColumnSummary): ColumnStatus => {
            if (ignoredColumns.includes(column.index)) return "ignored";

            return codeSet.has(column.original_name.trim())
                ? "linked"
                : "unlinked";
        },
        [ignoredColumns, codeSet],
    );

    const codesByColumn = React.useMemo(() => {
        const result: Record<number, ResponseCode[]> = {};

        columns.forEach((column) => {
            result[column.index] = getResponseCodes(column);
        });

        return result;
    }, [columns]);

    const getProgress = (columnIndex: number) => {
        const codes = codesByColumn[columnIndex] ?? [];
        const done = codes.filter((code) =>
            isCodeDone(responseLabels[columnIndex]?.[code.value]),
        ).length;

        return { done, total: codes.length };
    };

    const linkedColumns = columns.filter(
        (column) => getStatus(column) === "linked",
    );
    const unlinkedColumns = columns.filter(
        (column) => getStatus(column) === "unlinked",
    );
    const ignoredCount =
        columns.length - linkedColumns.length - unlinkedColumns.length;

    const linkedNames = new Set(
        linkedColumns.map((column) => column.original_name.trim()),
    );
    const questionsWithoutResponses = questionCodes.filter(
        (code) => !linkedNames.has(code),
    ).length;

    const missingCount = linkedColumns.reduce((total, column) => {
        const progress = getProgress(column.index);
        return total + progress.total - progress.done;
    }, 0);

    const groupedColumns = React.useMemo(() => {
        const query = search.trim().toLowerCase();
        const groups: Record<ColumnStatus, ImportColumnSummary[]> = {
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
    const selectedCodes = selectedColumn
        ? (codesByColumn[selectedColumn.index] ?? [])
        : [];

    const updateLabel = (
        columnIndex: number,
        value: string,
        changes: Partial<DataImportResponseLabel>,
    ) => {
        const columnLabels = responseLabels[columnIndex] ?? {};

        onResponseLabelsChange({
            ...responseLabels,
            [columnIndex]: {
                ...columnLabels,
                [value]: {
                    ...(columnLabels[value] ?? EMPTY_LABEL),
                    ...changes,
                },
            },
        });
    };

    const fillWithValues = (columnIndexes: number[]) => {
        const nextLabels = { ...responseLabels };

        columnIndexes.forEach((columnIndex) => {
            const columnLabels = { ...(nextLabels[columnIndex] ?? {}) };

            (codesByColumn[columnIndex] ?? []).forEach((code) => {
                const current = columnLabels[code.value] ?? EMPTY_LABEL;

                if (isCodeDone(current)) return;

                columnLabels[code.value] = code.value
                    ? { ...current, label: code.value }
                    : { ...current, ignored: true };
            });

            nextLabels[columnIndex] = columnLabels;
        });

        onResponseLabelsChange(nextLabels);
    };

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
        if (codeColumns.length === 0) {
            return t("dataImport.responses.noCodeColumn");
        }

        if (unlinkedColumns.length > 0) {
            return t("dataImport.responses.unlinkedColumns", {
                count: unlinkedColumns.length,
            });
        }

        if (linkedColumns.length === 0) {
            return t("dataImport.responses.noLinkedColumns");
        }

        if (missingCount > 0) {
            return t("dataImport.responses.missingLabels", {
                count: missingCount,
            });
        }

        return null;
    };

    const renderColumnButton = (column: ImportColumnSummary) => {
        const active = column.index === selectedColumnIndex;
        const status = getStatus(column);
        const progress = getProgress(column.index);
        const done = progress.total > 0 && progress.done === progress.total;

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

                {status === "linked" && (
                    <span
                        className={[
                            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            done
                                ? "bg-green-100 text-green-700"
                                : "bg-amber-100 text-amber-700",
                        ].join(" ")}
                    >
                        {progress.done}/{progress.total}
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

                        <button
                            type="button"
                            disabled={linkedColumns.length === 0}
                            onClick={() =>
                                fillWithValues(
                                    linkedColumns.map((column) => column.index),
                                )
                            }
                            className="w-fit rounded-xl border px-3 py-2 text-xs font-semibold transition hover:opacity-80 disabled:opacity-40"
                            style={{ borderColor, backgroundColor: background }}
                        >
                            {t("dataImport.responses.fillAll")}
                        </button>
                    </div>
                </div>

                {loadingCodes ? (
                    <div className="mt-4 flex items-center gap-3 text-sm">
                        <LoadingDots />
                        <span>{t("dataImport.responses.loadingCodes")}</span>
                    </div>
                ) : (
                    <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                        <ResponsesMetric
                            label={t("dataImport.responses.metrics.questions")}
                            value={questionCodes.length}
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
                )}

                {!loadingCodes && questionsWithoutResponses > 0 && (
                    <p className="mt-3 text-xs opacity-70">
                        {t("dataImport.responses.questionsWithoutResponses", {
                            count: questionsWithoutResponses,
                        })}
                    </p>
                )}
            </div>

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
                                ] as ColumnStatus[]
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

                                            <span className="opacity-60">
                                                {t(
                                                    `dataImport.types.${selectedColumn.detected_type}`,
                                                )}{" "}
                                                ·{" "}
                                                {t(
                                                    "dataImport.responses.codes",
                                                    {
                                                        count: selectedCodes.length,
                                                    },
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 flex-wrap gap-2">
                                        {selectedStatus === "linked" && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    fillWithValues([
                                                        selectedColumn.index,
                                                    ])
                                                }
                                                className="w-fit rounded-xl border px-3 py-2 text-xs font-semibold transition hover:opacity-80"
                                                style={{
                                                    borderColor,
                                                    backgroundColor: background,
                                                }}
                                            >
                                                {t(
                                                    "dataImport.responses.fillColumn",
                                                )}
                                            </button>
                                        )}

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

                                {selectedStatus === "linked" &&
                                    (selectedCodes.length === 0 ? (
                                        <p className="py-10 text-center text-sm opacity-60">
                                            {t("dataImport.responses.noCodes")}
                                        </p>
                                    ) : (
                                        <div className="max-h-[30rem] overflow-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead
                                                    className="sticky top-0 z-10 text-xs uppercase tracking-wide"
                                                    style={{
                                                        backgroundColor:
                                                            background,
                                                    }}
                                                >
                                                    <tr
                                                        className="border-b"
                                                        style={{ borderColor }}
                                                    >
                                                        <th className="px-4 py-3 font-medium opacity-60">
                                                            {t(
                                                                "dataImport.responses.code",
                                                            )}
                                                        </th>
                                                        <th className="px-4 py-3 font-medium opacity-60">
                                                            {t(
                                                                "dataImport.responses.count",
                                                            )}
                                                        </th>
                                                        <th className="px-4 py-3 font-medium opacity-60">
                                                            {t(
                                                                "dataImport.responses.label",
                                                            )}
                                                        </th>
                                                        <th className="px-4 py-3 font-medium opacity-60">
                                                            {t(
                                                                "dataImport.responses.ignore",
                                                            )}
                                                        </th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {selectedCodes.map(
                                                        (code) => {
                                                            const label =
                                                                responseLabels[
                                                                    selectedColumn
                                                                        .index
                                                                ]?.[
                                                                    code.value
                                                                ] ??
                                                                EMPTY_LABEL;

                                                            return (
                                                                <tr
                                                                    key={
                                                                        code.value
                                                                    }
                                                                    className="border-b last:border-b-0"
                                                                    style={{
                                                                        borderColor,
                                                                        opacity:
                                                                            label.ignored
                                                                                ? 0.5
                                                                                : 1,
                                                                    }}
                                                                >
                                                                    <td className="px-4 py-2">
                                                                        <span
                                                                            className="rounded-lg px-2 py-0.5 font-mono text-xs"
                                                                            style={{
                                                                                backgroundColor:
                                                                                    hoverPrimary04,
                                                                            }}
                                                                        >
                                                                            {code.value ||
                                                                                t(
                                                                                    "dataImport.types.empty",
                                                                                )}
                                                                        </span>
                                                                    </td>

                                                                    <td className="px-4 py-2 text-xs opacity-70">
                                                                        {code.count ??
                                                                            "—"}
                                                                    </td>

                                                                    <td className="px-4 py-2">
                                                                        <input
                                                                            type="text"
                                                                            disabled={
                                                                                label.ignored
                                                                            }
                                                                            value={
                                                                                label.label
                                                                            }
                                                                            onChange={(
                                                                                event,
                                                                            ) =>
                                                                                updateLabel(
                                                                                    selectedColumn.index,
                                                                                    code.value,
                                                                                    {
                                                                                        label: event
                                                                                            .target
                                                                                            .value,
                                                                                    },
                                                                                )
                                                                            }
                                                                            placeholder={t(
                                                                                "dataImport.responses.labelPlaceholder",
                                                                            )}
                                                                            className="h-9 w-full rounded-lg border px-2.5 text-xs outline-none"
                                                                            style={{
                                                                                borderColor:
                                                                                    isCodeDone(
                                                                                        label,
                                                                                    )
                                                                                        ? borderColor
                                                                                        : "#f59e0b",
                                                                                backgroundColor:
                                                                                    background,
                                                                                color: textColor,
                                                                            }}
                                                                        />
                                                                    </td>

                                                                    <td className="px-4 py-2">
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={
                                                                                label.ignored
                                                                            }
                                                                            onChange={() =>
                                                                                updateLabel(
                                                                                    selectedColumn.index,
                                                                                    code.value,
                                                                                    {
                                                                                        ignored:
                                                                                            !label.ignored,
                                                                                    },
                                                                                )
                                                                            }
                                                                        />
                                                                    </td>
                                                                </tr>
                                                            );
                                                        },
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    ))}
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
                disabled={loadingCodes || getWarning() !== null}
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

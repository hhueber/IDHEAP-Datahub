import React from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/useTheme";
import type { ImportColumnSummary } from "@/features/dataImport/dataImportTypes";
import { DataImportStepFooter } from "@/features/dataImport/components/DataImportStepFooter";

type MunicipalityKeyType = "ofs" | "name";

type DataImportMunicipalitiesStepProps = {
    columns: ImportColumnSummary[];
    selectedColumns: number[];
    validated: boolean;
    onSelectedColumnsChange: (columns: number[]) => void;
    onValidate: () => void;
};

export function DataImportMunicipalitiesStep({
    columns,
    selectedColumns,
    validated,
    onSelectedColumnsChange,
    onValidate,
}: DataImportMunicipalitiesStepProps) {
    const { t } = useTranslation();
    const { textColor, background, borderColor, hoverPrimary04, primary } =
        useTheme();

    const [search, setSearch] = React.useState("");
    const [keyType, setKeyType] = React.useState<MunicipalityKeyType>("ofs");

    const filteredColumns = React.useMemo(() => {
        const query = search.trim().toLowerCase();

        return columns
            .filter((column) =>
                query
                    ? column.original_name.toLowerCase().includes(query)
                    : true,
            )
            .sort((a, b) => {
                const aSuggested = a.section === "municipalities" ? 0 : 1;
                const bSuggested = b.section === "municipalities" ? 0 : 1;

                return aSuggested - bSuggested || a.index - b.index;
            });
    }, [columns, search]);

    const toggleColumn = (columnIndex: number) => {
        if (selectedColumns.includes(columnIndex)) {
            onSelectedColumnsChange(
                selectedColumns.filter((index) => index !== columnIndex),
            );
            return;
        }

        onSelectedColumnsChange([...selectedColumns, columnIndex]);
    };

    return (
        <section className="flex flex-col gap-4">
            <div
                className="rounded-3xl border p-4 sm:p-5"
                style={{ backgroundColor: background, borderColor }}
            >
                <div
                    className="mb-2 inline-flex rounded-full border px-3 py-1 text-xs font-medium"
                    style={{
                        borderColor,
                        backgroundColor: hoverPrimary04,
                        color: primary,
                    }}
                >
                    {t("dataImport.municipalities.badge")}
                </div>

                <h2 className="text-lg font-semibold">
                    {t("dataImport.municipalities.title")}
                </h2>

                <p className="mt-1 max-w-3xl text-sm leading-6 opacity-70">
                    {t("dataImport.municipalities.description")}
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_16rem]">
                    <input
                        type="text"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder={t(
                            "dataImport.municipalities.searchPlaceholder",
                        )}
                        className="h-10 w-full rounded-xl border px-3 text-sm outline-none"
                        style={{
                            borderColor,
                            backgroundColor: background,
                            color: textColor,
                        }}
                    />

                    <select
                        value={keyType}
                        onChange={(event) =>
                            setKeyType(
                                event.target.value as MunicipalityKeyType,
                            )
                        }
                        className="h-10 w-full rounded-xl border px-3 text-sm outline-none"
                        style={{
                            borderColor,
                            backgroundColor: background,
                            color: textColor,
                        }}
                    >
                        <option value="ofs">
                            {t("dataImport.municipalities.keyTypes.ofs")}
                        </option>
                        <option value="name">
                            {t("dataImport.municipalities.keyTypes.name")}
                        </option>
                    </select>
                </div>
            </div>

            <div
                className="rounded-3xl border p-4 sm:p-5"
                style={{ backgroundColor: background, borderColor }}
            >
                {filteredColumns.length === 0 ? (
                    <p className="py-6 text-center text-sm opacity-60">
                        {t("dataImport.municipalities.noColumns")}
                    </p>
                ) : (
                    <div className="grid max-h-[32rem] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3">
                        {filteredColumns.map((column) => {
                            const selected = selectedColumns.includes(
                                column.index,
                            );
                            const samples = (column.sample_values ?? []).slice(
                                0,
                                4,
                            );

                            return (
                                <button
                                    key={column.index}
                                    type="button"
                                    onClick={() => toggleColumn(column.index)}
                                    className="flex flex-col gap-2 rounded-2xl border p-3 text-left transition hover:-translate-y-[1px] hover:shadow-sm"
                                    style={{
                                        borderColor: selected
                                            ? primary
                                            : borderColor,
                                        backgroundColor: selected
                                            ? hoverPrimary04
                                            : background,
                                    }}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <span className="min-w-0 truncate text-sm font-semibold">
                                            {column.original_name}
                                        </span>

                                        <span
                                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold"
                                            style={{
                                                borderColor: selected
                                                    ? primary
                                                    : borderColor,
                                                backgroundColor: selected
                                                    ? primary
                                                    : background,
                                                color: "#ffffff",
                                            }}
                                        >
                                            {selected ? "✓" : ""}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                                        <span
                                            className="rounded-full border px-2 py-0.5"
                                            style={{ borderColor }}
                                        >
                                            {t(
                                                `dataImport.types.${column.detected_type}`,
                                            )}
                                        </span>

                                        {column.section ===
                                            "municipalities" && (
                                            <span className="rounded-full bg-green-100 px-2 py-0.5 text-green-700">
                                                {t(
                                                    "dataImport.municipalities.suggested",
                                                )}
                                            </span>
                                        )}
                                    </div>

                                    {samples.length > 0 ? (
                                        <div className="flex flex-wrap gap-1">
                                            {samples.map((sample, index) => (
                                                <span
                                                    key={index}
                                                    className="max-w-full truncate rounded-lg px-2 py-0.5 font-mono text-[11px]"
                                                    style={{
                                                        backgroundColor:
                                                            hoverPrimary04,
                                                    }}
                                                >
                                                    {sample}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="text-[11px] italic opacity-50">
                                            {t(
                                                "dataImport.columnProfile.noSampleValues",
                                            )}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            <DataImportStepFooter
                summary={t("dataImport.municipalities.selected", {
                    count: selectedColumns.length,
                })}
                warning={
                    selectedColumns.length === 0
                        ? t("dataImport.municipalities.noneSelected")
                        : null
                }
                validated={validated}
                disabled={selectedColumns.length === 0}
                onValidate={onValidate}
            />
        </section>
    );
}

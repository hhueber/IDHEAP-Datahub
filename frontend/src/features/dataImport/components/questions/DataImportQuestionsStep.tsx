import React from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/useTheme";
import type {
    ImportColumnSummary,
    MappingIssue,
    RoleType,
} from "@/features/dataImport/dataImportTypes";
import { DataImportStepFooter } from "@/features/dataImport/components/DataImportStepFooter";

type DataImportQuestionsStepProps = {
    columns: ImportColumnSummary[];
    questionRoles: Record<number, RoleType>;
    validated: boolean;
    saving: boolean;
    errors: MappingIssue[];
    warnings: MappingIssue[];
    onQuestionRolesChange: (roles: Record<number, RoleType>) => void;
    onValidate: () => void;
};

const ROLE_OPTIONS: RoleType[] = [
    "unchosed",
    "code",
    "label",
    "text_de",
    "text_en",
    "text_fr",
    "text_it",
    "text_rm",
];

export function DataImportQuestionsStep({
    columns,
    questionRoles,
    validated,
    saving,
    errors,
    warnings,
    onQuestionRolesChange,
    onValidate,
}: DataImportQuestionsStepProps) {
    const { t } = useTranslation();
    const { textColor, background, borderColor, hoverPrimary04, primary } =
        useTheme();

    const [search, setSearch] = React.useState("");
    const [selectedOnly, setSelectedOnly] = React.useState(false);

    const selectedCount = Object.keys(questionRoles).length;
    const missingRoles = Object.values(questionRoles).filter(
        (role) => role === "unchosed",
    ).length;
    const hasCodeColumn = Object.values(questionRoles).includes("code");

    const filteredColumns = React.useMemo(() => {
        const query = search.trim().toLowerCase();

        return columns.filter((column) => {
            if (selectedOnly && !(column.index in questionRoles)) {
                return false;
            }

            return query
                ? column.original_name.toLowerCase().includes(query)
                : true;
        });
    }, [columns, search, selectedOnly, questionRoles]);

    const toggleColumn = (columnIndex: number) => {
        if (columnIndex in questionRoles) {
            const nextRoles = { ...questionRoles };
            delete nextRoles[columnIndex];
            onQuestionRolesChange(nextRoles);
            return;
        }

        onQuestionRolesChange({ ...questionRoles, [columnIndex]: "unchosed" });
    };

    const changeRole = (columnIndex: number, role: RoleType) => {
        onQuestionRolesChange({ ...questionRoles, [columnIndex]: role });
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
                    {t("dataImport.questions.badge")}
                </div>

                <h2 className="text-lg font-semibold">
                    {t("dataImport.questions.title")}
                </h2>

                <p className="mt-1 max-w-3xl text-sm leading-6 opacity-70">
                    {t("dataImport.questions.description")}
                </p>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <input
                        type="text"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder={t(
                            "dataImport.questions.searchPlaceholder",
                        )}
                        className="h-10 w-full rounded-xl border px-3 text-sm outline-none"
                        style={{
                            borderColor,
                            backgroundColor: background,
                            color: textColor,
                        }}
                    />

                    <label className="flex shrink-0 items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={selectedOnly}
                            onChange={() => setSelectedOnly((value) => !value)}
                        />
                        {t("dataImport.questions.selectedOnly")}
                    </label>
                </div>
            </div>

            <div
                className="overflow-hidden rounded-3xl border"
                style={{ backgroundColor: background, borderColor }}
            >
                {filteredColumns.length === 0 ? (
                    <p className="py-10 text-center text-sm opacity-60">
                        {t("dataImport.questions.noColumns")}
                    </p>
                ) : (
                    <div className="max-h-[32rem] overflow-auto">
                        <table className="w-full text-left text-sm">
                            <thead
                                className="sticky top-0 z-10 text-xs uppercase tracking-wide"
                                style={{ backgroundColor: background }}
                            >
                                <tr
                                    className="border-b"
                                    style={{ borderColor }}
                                >
                                    <th className="w-10 px-4 py-3" />
                                    <th className="px-4 py-3 font-medium opacity-60">
                                        {t("dataImport.previewToolbar.column")}
                                    </th>
                                    <th className="px-4 py-3 font-medium opacity-60">
                                        {t("dataImport.previewToolbar.type")}
                                    </th>
                                    <th className="px-4 py-3 font-medium opacity-60">
                                        {t(
                                            "dataImport.columnProfile.sampleValues",
                                        )}
                                    </th>
                                    <th className="w-48 px-4 py-3 font-medium opacity-60">
                                        {t("dataImport.questions.role")}
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredColumns.map((column) => {
                                    const selected =
                                        column.index in questionRoles;
                                    const role = questionRoles[column.index];

                                    return (
                                        <tr
                                            key={column.index}
                                            className="border-b last:border-b-0"
                                            style={{
                                                borderColor,
                                                backgroundColor: selected
                                                    ? hoverPrimary04
                                                    : undefined,
                                            }}
                                        >
                                            <td className="px-4 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={selected}
                                                    onChange={() =>
                                                        toggleColumn(
                                                            column.index,
                                                        )
                                                    }
                                                />
                                            </td>

                                            <td className="max-w-[16rem] px-4 py-3">
                                                <div className="truncate font-semibold">
                                                    {column.original_name}
                                                </div>

                                                {column.section ===
                                                    "questions" && (
                                                    <span className="mt-1 inline-flex rounded-full bg-green-100 px-2 py-0.5 text-[11px] text-green-700">
                                                        {t(
                                                            "dataImport.municipalities.suggested",
                                                        )}
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-4 py-3 text-xs opacity-70">
                                                {t(
                                                    `dataImport.types.${column.detected_type}`,
                                                )}
                                            </td>

                                            <td className="max-w-[20rem] px-4 py-3">
                                                <div className="flex flex-wrap gap-1">
                                                    {(
                                                        column.sample_values ??
                                                        []
                                                    )
                                                        .slice(0, 3)
                                                        .map(
                                                            (sample, index) => (
                                                                <span
                                                                    key={index}
                                                                    className="max-w-[12rem] truncate rounded-lg px-2 py-0.5 font-mono text-[11px]"
                                                                    style={{
                                                                        backgroundColor:
                                                                            hoverPrimary04,
                                                                    }}
                                                                >
                                                                    {sample}
                                                                </span>
                                                            ),
                                                        )}
                                                </div>
                                            </td>

                                            <td className="px-4 py-3">
                                                <select
                                                    disabled={!selected}
                                                    value={role ?? "unchosed"}
                                                    onChange={(event) =>
                                                        changeRole(
                                                            column.index,
                                                            event.target
                                                                .value as RoleType,
                                                        )
                                                    }
                                                    className="w-full rounded-xl border px-2 py-2 text-xs outline-none disabled:opacity-40"
                                                    style={{
                                                        backgroundColor:
                                                            background,
                                                        color: textColor,
                                                        borderColor:
                                                            selected &&
                                                            role === "unchosed"
                                                                ? "#f59e0b"
                                                                : borderColor,
                                                    }}
                                                >
                                                    {ROLE_OPTIONS.map(
                                                        (option) => (
                                                            <option
                                                                key={option}
                                                                value={option}
                                                            >
                                                                {option ===
                                                                "unchosed"
                                                                    ? t(
                                                                          "dataImport.sections.unchosed",
                                                                      )
                                                                    : option}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <DataImportStepFooter
                summary={t("dataImport.questions.selected", {
                    count: selectedCount,
                })}
                warning={
                    selectedCount === 0
                        ? t("dataImport.questions.noneSelected")
                        : missingRoles > 0
                          ? t("dataImport.questions.missingRoles", {
                                count: missingRoles,
                            })
                          : !hasCodeColumn
                            ? t("dataImport.questions.missingCode")
                            : null
                }
                errors={errors}
                warnings={warnings}
                validated={validated}
                disabled={
                    saving ||
                    selectedCount === 0 ||
                    missingRoles > 0 ||
                    !hasCodeColumn
                }
                onValidate={onValidate}
            />
        </section>
    );
}

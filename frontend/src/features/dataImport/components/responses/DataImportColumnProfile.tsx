import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/useTheme";
import type {
    DetectedType,
    ImportColumnSummary,
    ImportMostCommonValue,
    ResponseColumnSettings,
    ValueKind,
} from "@/features/dataImport/dataImportTypes";

const TYPE_OPTIONS: DetectedType[] = [
    "integer",
    "float",
    "boolean",
    "date",
    "datetime",
    "text",
    "mixed",
    "empty",
];

const KIND_OPTIONS: ValueKind[] = ["discrete", "continuous"];

type DataImportColumnProfileProps = {
    column: ImportColumnSummary;
    settings: ResponseColumnSettings | undefined;
    onSettingsChange: (settings: ResponseColumnSettings) => void;
};

export function DataImportColumnProfile({
    column,
    settings,
    onSettingsChange,
}: DataImportColumnProfileProps) {
    const { t } = useTranslation();
    const { textColor, background, borderColor, hoverPrimary04 } = useTheme();

    // Les valeurs entrées par le user sont prioritaire face a la detecttion
    const valueType = settings?.value_type ?? column.detected_type;
    const valueKind =
        settings?.value_kind ?? column.suggested_value_kind ?? "discrete";

    const change = (changes: Partial<ResponseColumnSettings>) => {
        onSettingsChange({
            value_type: settings?.value_type ?? null,
            value_kind: settings?.value_kind ?? null,
            ...changes,
        });
    };

    const selectStyle = {
        borderColor,
        background: background,
        color: textColor,
    };

    const atypicalValues = column.atypical_values ?? [];
    const metrics: [string, number | null | undefined][] = [
        ["min", column.numeric_min],
        ["max", column.numeric_max],
        ["answers", column.non_empty_count],
    ];

    return (
        <div className="flex flex-col gap-4 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs">
                    <span className="opacity-60">
                        {t("dataImport.responses.profile.type")}
                    </span>
                    <select
                        value={valueType}
                        onChange={(event) =>
                            change({
                                value_type: event.target.value as DetectedType,
                            })
                        }
                        className="h-9 rounded-xl border px-2 outline-none"
                        style={selectStyle}
                    >
                        {TYPE_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                                {t(`dataImport.types.${option}`)}
                            </option>
                        ))}
                    </select>
                </label>

                <label className="flex flex-col gap-1 text-xs">
                    <span className="opacity-60">
                        {t("dataImport.responses.profile.kind")}
                    </span>
                    <select
                        value={valueKind}
                        onChange={(event) =>
                            change({
                                value_kind: event.target.value as ValueKind,
                            })
                        }
                        className="h-9 rounded-xl border px-2 outline-none"
                        style={selectStyle}
                    >
                        {KIND_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                                {t(
                                    `dataImport.responses.profile.kinds.${option}`,
                                )}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {valueKind === "continuous" ? (
                <div className="grid gap-2 sm:grid-cols-3">
                    {metrics.map(([key, value]) => (
                        <div
                            key={key}
                            className="rounded-2xl border px-3 py-2"
                            style={{
                                borderColor,
                                backgroundColor: hoverPrimary04,
                            }}
                        >
                            <div className="text-[11px] uppercase tracking-wide opacity-60">
                                {t(`dataImport.responses.profile.${key}`)}
                            </div>
                            <div className="mt-1 font-bold">{value ?? "—"}</div>
                        </div>
                    ))}
                </div>
            ) : (
                <ValuesTable
                    title={t("dataImport.columnProfile.mostCommonValues")}
                    values={column.most_common_values ?? []}
                />
            )}

            {atypicalValues.length > 0 && (
                <ValuesTable
                    title={t("dataImport.responses.profile.atypicalValues")}
                    values={atypicalValues}
                />
            )}
        </div>
    );
}

function ValuesTable({
    title,
    values,
}: {
    title: string;
    values: ImportMostCommonValue[];
}) {
    const { t } = useTranslation();
    const { borderColor, hoverPrimary04 } = useTheme();

    return (
        <div>
            <h4 className="mb-2 text-xs font-semibold">{title}</h4>

            {values.length === 0 ? (
                <p className="text-sm opacity-60">
                    {t("dataImport.responses.noCodes")}
                </p>
            ) : (
                <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide">
                        <tr className="border-b" style={{ borderColor }}>
                            <th className="py-2 font-medium opacity-60">
                                {t("dataImport.responses.code")}
                            </th>
                            <th className="py-2 font-medium opacity-60">
                                {t("dataImport.responses.count")}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {values.map((item) => (
                            <tr
                                key={item.value}
                                className="border-b last:border-b-0"
                                style={{ borderColor }}
                            >
                                <td className="py-2">
                                    <span
                                        className="rounded-lg px-2 py-0.5 font-mono text-xs"
                                        style={{
                                            backgroundColor: hoverPrimary04,
                                        }}
                                    >
                                        {item.value}
                                    </span>
                                </td>
                                <td className="py-2 text-xs opacity-70">
                                    {item.count}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/useTheme";
import type { MappingIssue } from "@/features/dataImport/dataImportTypes";

const MAX_ISSUE_VALUES = 10;

type DataImportStepFooterProps = {
    summary: string;
    validated: boolean;
    disabled?: boolean;
    warning?: string | null;
    errors?: MappingIssue[];
    warnings?: MappingIssue[];
    onValidate: () => void;
};

export function DataImportStepFooter({
    summary,
    validated,
    disabled = false,
    warning = null,
    errors = [],
    warnings = [],
    onValidate,
}: DataImportStepFooterProps) {
    const { t } = useTranslation();
    const { borderColor, hoverPrimary04, primary } = useTheme();

    const formatIssue = (issue: MappingIssue) => {
        const values = issue.values.slice(0, MAX_ISSUE_VALUES).join(", ");

        return t(issue.message_key, {
            total: issue.values.length,
            values:
                issue.values.length > MAX_ISSUE_VALUES
                    ? `${values}, …`
                    : values,
        });
    };

    return (
        <div
            className="flex flex-col gap-3 rounded-3xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            style={{ backgroundColor: hoverPrimary04, borderColor }}
        >
            <div className="min-w-0">
                <div className="text-sm font-semibold">{summary}</div>

                {errors.map((issue) => (
                    <p
                        key={issue.issue_code}
                        className="mt-1 break-words text-xs text-red-700"
                    >
                        {formatIssue(issue)}
                    </p>
                ))}

                {warning && (
                    <p className="mt-1 text-xs text-amber-700">{warning}</p>
                )}

                {warnings.map((issue) => (
                    <p
                        key={issue.issue_code}
                        className="mt-1 break-words text-xs text-amber-700"
                    >
                        {formatIssue(issue)}
                    </p>
                ))}

                {validated && !warning && (
                    <p className="mt-1 text-xs text-green-700">
                        {"✓"} {t("dataImport.stepFooter.validated")}
                    </p>
                )}
            </div>

            <button
                type="button"
                disabled={disabled}
                onClick={onValidate}
                className="w-full shrink-0 rounded-xl px-4 py-3 text-sm font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-fit"
                style={{
                    backgroundColor: primary,
                    color: "#ffffff",
                }}
            >
                {validated
                    ? t("dataImport.stepFooter.continue")
                    : t("dataImport.stepFooter.validate")}
            </button>
        </div>
    );
}

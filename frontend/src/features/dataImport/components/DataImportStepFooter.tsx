import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/useTheme";

type DataImportStepFooterProps = {
    summary: string;
    validated: boolean;
    disabled?: boolean;
    warning?: string | null;
    onValidate: () => void;
};

export function DataImportStepFooter({
    summary,
    validated,
    disabled = false,
    warning = null,
    onValidate,
}: DataImportStepFooterProps) {
    const { t } = useTranslation();
    const { borderColor, hoverPrimary04, primary } = useTheme();

    return (
        <div
            className="flex flex-col gap-3 rounded-3xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            style={{ backgroundColor: hoverPrimary04, borderColor }}
        >
            <div className="min-w-0">
                <div className="text-sm font-semibold">{summary}</div>

                {warning && (
                    <p className="mt-1 text-xs text-amber-700">{warning}</p>
                )}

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

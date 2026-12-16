import React from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/useTheme";

type DataImportYearInputProps = {
    year: number | null;
    disabled?: boolean;
    error?: string | null;
    onChange: (year: number | null) => void;
};

const YEAR_PATTERN = /^[1-9]\d{3}$/; // 1000–9999, comme le backend (ge=1000, le=9999)

export function DataImportYearInput({
    year,
    disabled = false,
    error = null,
    onChange,
}: DataImportYearInputProps) {
    const { t } = useTranslation();
    const { textColor, background, borderColor } = useTheme();
    const [draft, setDraft] = React.useState(year === null ? "" : String(year));

    React.useEffect(() => {
        if (year !== null && String(year) !== draft) {
            setDraft(String(year));
        } else if (year === null && YEAR_PATTERN.test(draft)) {
            setDraft("");
        }
    }, [year, draft]);

    const handleChange = (value: string) => {
        const next = value.replace(/\D/g, "").slice(0, 4);
        setDraft(next);
        onChange(YEAR_PATTERN.test(next) ? Number(next) : null);
    };

    return (
        <div>
            <div
                className="flex h-11 min-w-0 items-center rounded-xl border px-3"
                style={{
                    borderColor: error ? "#ef4444" : borderColor,
                    backgroundColor: background,
                }}
            >
                <span className="mr-2 text-sm opacity-45" aria-hidden>
                    {"\uD83D\uDCC5"}
                </span>

                <input
                    type="text"
                    inputMode="numeric"
                    value={draft}
                    maxLength={4}
                    disabled={disabled}
                    placeholder={t("dataImport.year.placeholder")}
                    onChange={(event) => handleChange(event.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none disabled:opacity-40"
                    style={{ color: textColor }}
                />
            </div>

            <p className="mt-1 text-xs opacity-60">
                {t("dataImport.year.help")}
            </p>

            {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        </div>
    );
}

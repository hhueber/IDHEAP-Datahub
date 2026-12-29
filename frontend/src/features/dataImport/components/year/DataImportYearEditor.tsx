import React from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/useTheme";
import { patchDataImportYear } from "@/features/dataImport/dataImportApi";
import { DataImportYearInput } from "@/features/dataImport/components/year/DataImportYearInput";

type DataImportYearEditorProps = {
    importId: string;
    year: number;
    disabled?: boolean;
    onSaved: (year: number) => void;
};

export function DataImportYearEditor({
    importId,
    year,
    disabled = false,
    onSaved,
}: DataImportYearEditorProps) {
    const { t } = useTranslation();
    const { textColor, background, borderColor, hoverPrimary04, primary } =
        useTheme();
    const [editing, setEditing] = React.useState(false);
    // null pendant l'édition si le champ est vide ou incomplet
    const [draftYear, setDraftYear] = React.useState<number | null>(year);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    React.useEffect(() => {
        setDraftYear(year);
    }, [year]);

    const cancel = () => {
        setDraftYear(year);
        setError(null);
        setEditing(false);
    };

    const save = async () => {
        if (draftYear === null) {
            setError(t("dataImport.year.required"));
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const json = await patchDataImportYear({
                importId,
                year: draftYear,
            });

            if (!json.success) {
                throw new Error(json.detail || t("common.error"));
            }

            onSaved(json.data.year);
            setEditing(false);
        } catch (err: any) {
            console.error(err);
            setError(err?.message || t("common.error"));
        } finally {
            setSaving(false);
        }
    };

    if (!editing) {
        return (
            <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium opacity-60">
                    {t("dataImport.year.label")}
                </span>

                <span
                    className="rounded-full border px-2.5 py-1 text-xs font-semibold"
                    style={{
                        borderColor,
                        backgroundColor: hoverPrimary04,
                    }}
                >
                    {year}
                </span>

                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setEditing(true)}
                    className="rounded-full border px-2.5 py-1 text-xs font-medium transition hover:opacity-80 disabled:opacity-40"
                    style={{
                        borderColor,
                        backgroundColor: background,
                        color: textColor,
                    }}
                >
                    {t("dataImport.year.edit")}
                </button>
            </div>
        );
    }

    return (
        <div
            className="mt-3 rounded-2xl border p-4"
            style={{
                borderColor,
                backgroundColor: hoverPrimary04,
            }}
        >
            <div className="mb-3 text-sm font-semibold">
                {t("dataImport.year.editTitle")}
            </div>

            <DataImportYearInput
                year={draftYear}
                disabled={disabled || saving}
                error={error}
                onChange={(nextYear) => {
                    setDraftYear(nextYear);

                    if (nextYear !== null) {
                        setError(null);
                    }
                }}
            />

            <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                    type="button"
                    disabled={disabled || saving}
                    onClick={cancel}
                    className="rounded-xl border px-3 py-2 text-sm font-medium transition hover:opacity-80 disabled:opacity-40"
                    style={{
                        borderColor,
                        backgroundColor: background,
                    }}
                >
                    {t("common.cancel")}
                </button>

                <button
                    type="button"
                    disabled={
                        disabled ||
                        saving ||
                        draftYear === null ||
                        draftYear === year
                    }
                    onClick={() => void save()}
                    className="rounded-xl border px-4 py-2 text-sm font-semibold transition hover:opacity-85 disabled:opacity-40"
                    style={{
                        borderColor: primary,
                        backgroundColor: primary,
                        color: "#ffffff",
                    }}
                >
                    {saving ? t("common.saving") : t("common.save")}
                </button>
            </div>
        </div>
    );
}

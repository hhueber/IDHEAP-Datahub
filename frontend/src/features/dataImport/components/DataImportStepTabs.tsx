import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/useTheme";
import type { DataImportWorkflowStep } from "@/features/dataImport/dataImportWorkflowTypes";

type DataImportStepTabsProps = {
    activeStep: DataImportWorkflowStep;
    validatedSteps: DataImportWorkflowStep[];
    disabled?: boolean;
    onChange: (step: DataImportWorkflowStep) => void;
};

const STEPS: {
    key: DataImportWorkflowStep;
    labelKey: string;
    descriptionKey: string;
}[] = [
    {
        key: "metadata",
        labelKey: "dataImport.workflow.metadata.title",
        descriptionKey: "dataImport.workflow.metadata.description",
    },
    {
        key: "municipalities",
        labelKey: "dataImport.workflow.municipalities.title",
        descriptionKey: "dataImport.workflow.municipalities.description",
    },
    {
        key: "questions",
        labelKey: "dataImport.workflow.questions.title",
        descriptionKey: "dataImport.workflow.questions.description",
    },
    {
        key: "responses",
        labelKey: "dataImport.workflow.responses.title",
        descriptionKey: "dataImport.workflow.responses.description",
    },
];

export function DataImportStepTabs({
    activeStep,
    validatedSteps,
    disabled = false,
    onChange,
}: DataImportStepTabsProps) {
    const { t } = useTranslation();
    const { textColor, background, borderColor, hoverPrimary04, primary } =
        useTheme();

    return (
        <section
            className="rounded-3xl border p-3 sm:p-4"
            style={{
                backgroundColor: background,
                borderColor,
                color: textColor,
            }}
        >
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {STEPS.map((step, index) => {
                    const active = activeStep === step.key;
                    const validated = validatedSteps.includes(step.key);
                    const locked =
                        index > 0 &&
                        !validatedSteps.includes(STEPS[index - 1].key);

                    return (
                        <button
                            key={step.key}
                            type="button"
                            disabled={disabled || locked}
                            onClick={() => onChange(step.key)}
                            title={
                                locked
                                    ? t("dataImport.workflow.locked")
                                    : undefined
                            }
                            className="rounded-2xl border p-4 text-left transition hover:-translate-y-[1px] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
                            style={{
                                borderColor: active ? primary : borderColor,
                                backgroundColor: active
                                    ? hoverPrimary04
                                    : background,
                                color: active ? primary : textColor,
                            }}
                        >
                            <div className="flex items-start gap-3">
                                <span
                                    className={[
                                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold",
                                        validated
                                            ? "border-green-500 bg-green-100 text-green-700"
                                            : "",
                                    ].join(" ")}
                                    style={
                                        validated
                                            ? undefined
                                            : {
                                                  borderColor: active
                                                      ? primary
                                                      : borderColor,
                                                  backgroundColor: active
                                                      ? background
                                                      : hoverPrimary04,
                                              }
                                    }
                                >
                                    {validated ? "✓" : index + 1}
                                </span>

                                <div>
                                    <div className="font-semibold">
                                        {t(step.labelKey)}
                                    </div>

                                    <p className="mt-1 text-xs leading-5 opacity-70">
                                        {locked
                                            ? t("dataImport.workflow.locked")
                                            : t(step.descriptionKey)}
                                    </p>
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

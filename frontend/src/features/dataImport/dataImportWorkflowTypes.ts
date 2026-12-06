export type DataImportWorkflowStep =
    "metadata" | "municipalities" | "questions" | "responses";

export const DATA_IMPORT_WORKFLOW_STEPS: DataImportWorkflowStep[] = [
    "metadata",
    "municipalities",
    "questions",
    "responses",
];

export type DataImportResponseLabel = {
    label: string;
    ignored: boolean;
};

export type DataImportResponseLabels = Record<
    number,
    Record<string, DataImportResponseLabel>
>;

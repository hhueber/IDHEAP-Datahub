export type DataImportWorkflowStep =
    "metadata" | "municipalities" | "questions" | "responses";

export const DATA_IMPORT_WORKFLOW_STEPS: DataImportWorkflowStep[] = [
    "metadata",
    "municipalities",
    "questions",
    "responses",
];

export type DataImportResponseLabel = {
    ignored: boolean;
};

export type DataImportResponseLabels = Record<
    number,
    Record<string, DataImportResponseLabel>
>;

import type { DataImportStep } from "@/features/dataImport/dataImportTypes";

export const DATA_IMPORT_WORKFLOW_STEPS: DataImportStep[] = [
    "metadata",
    "municipalities",
    "questions",
    "responses",
];

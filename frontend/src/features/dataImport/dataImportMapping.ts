import type {
    DataImportMapping,
    DataImportMappingState,
    DataImportStep,
    ImportColumnSummary,
    MappingStep,
    MappingStepPayload,
    ResponseColumnSettings,
    RoleType,
} from "@/features/dataImport/dataImportTypes";

import { DATA_IMPORT_WORKFLOW_STEPS } from "@/features/dataImport/dataImportWorkflowTypes";
import { map } from "leaflet";

export type MappingDraft = {
    municipalityColumn: number | null;
    questionRoles: Record<number, RoleType>;
    ignoredColumns: number[];
    ignoredQuestionCodes: string[];
    columnsSettings: Record<number, ResponseColumnSettings>;
};

export const EMPTY_DRAFT: MappingDraft = {
    municipalityColumn: null,
    questionRoles: {},
    ignoredColumns: [],
    ignoredQuestionCodes: [],
    columnsSettings: {},
};

function buildMunicipalityColumn(
    mapping: DataImportMapping,
    columns: ImportColumnSummary[],
): number | null {
    if (mapping.municipalities) {
        return mapping.municipalities.column?.index ?? null;
    }

    const suggested = columns.find(
        (column) => column.section === "municipalities",
    );
    return suggested?.index ?? null;
}

function buildQuestionRoles(
    mapping: DataImportMapping,
    columns: ImportColumnSummary[],
): Record<number, RoleType> {
    const questionRoles: Record<number, RoleType> = {};

    if (mapping.questions) {
        for (const item of mapping.questions.roles) {
            questionRoles[item.index] = item.role ?? "unchosed";
        }
        return questionRoles;
    }

    for (const column of columns) {
        if (column.section === "questions") {
            questionRoles[column.index] = "unchosed";
        }
    }
    return questionRoles;
}

function buildIgnoredColumns(
    mapping: DataImportMapping,
    columns: ImportColumnSummary[],
): number[] {
    if (mapping.responses) {
        return mapping.responses.ignored_columns.map((column) => column.index);
    }

    return columns
        .filter(
            (column) =>
                column.section === "ignored" || column.section === "metadata",
        )
        .map((column) => column.index);
}

function buildColumnSettings(
    mapping: DataImportMapping,
): Record<number, ResponseColumnSettings> {
    const columnSettings: Record<number, ResponseColumnSettings> = {};

    for (const column of mapping.responses?.columns ?? []) {
        columnSettings[column.index] = {
            value_type: column.value_type,
            value_kind: column.value_kind,
        };
    }
    return columnSettings;
}

export function buildDraft(
    mapping: DataImportMapping,
    columns: ImportColumnSummary[],
): MappingDraft {
    const municipalityColumn = buildMunicipalityColumn(mapping, columns);
    const questionRoles = buildQuestionRoles(mapping, columns);

    if (municipalityColumn !== null) {
        delete questionRoles[municipalityColumn];
    }

    return {
        municipalityColumn,
        questionRoles,
        ignoredColumns: buildIgnoredColumns(mapping, columns),
        ignoredQuestionCodes: mapping.responses?.ignored_question_codes ?? [],
        columnsSettings: buildColumnSettings(mapping),
    };
}

export function getResponseColumns(
    draft: MappingDraft,
    columns: ImportColumnSummary[],
) {
    return columns.filter(
        (column) =>
            column.index !== draft.municipalityColumn &&
            !(column.index in draft.questionRoles),
    );
}

function toRef(column: ImportColumnSummary) {
    return {
        index: column.index,
        name: column.original_name,
    };
}

function buildMunicipalitesPayload(
    draft: MappingDraft,
    columns: ImportColumnSummary[],
) {
    const column = columns.find(
        (item) => item.index === draft.municipalityColumn,
    );

    return { column: column ? toRef(column) : null };
}

function buildQuestionsPayload(
    draft: MappingDraft,
    columns: ImportColumnSummary[],
) {
    return {
        roles: columns
            .filter((column) => column.index in draft.questionRoles)
            .map((column) => {
                const role = draft.questionRoles[column.index];

                return {
                    ...toRef(column),
                    role: role === "unchosed" ? null : role,
                };
            }),
    };
}

function buildResponsesPayload(
    draft: MappingDraft,
    columns: ImportColumnSummary[],
) {
    const responsesColumn = getResponseColumns(draft, columns);

    return {
        ignored_columns: responsesColumn
            .filter((column) => draft.ignoredColumns.includes(column.index))
            .map(toRef),
        ignored_question_codes: draft.ignoredQuestionCodes,
        columns: responsesColumn
            .filter((column) => column.index in draft.columnsSettings)
            .map((column) => ({
                ...toRef(column),
                ...draft.columnsSettings[column.index],
            })),
    };
}

export function buildStepPayload(
    step: MappingStep,
    draft: MappingDraft,
    columns: ImportColumnSummary[],
): MappingStepPayload {
    if (step === "municipalities") {
        return buildMunicipalitesPayload(draft, columns);
    }

    if (step === "questions") {
        return buildQuestionsPayload(draft, columns);
    }

    return buildResponsesPayload(draft, columns);
}

export function invalidateFrom(
    state: DataImportMappingState,
    step: DataImportStep,
): DataImportMappingState {
    const limit = DATA_IMPORT_WORKFLOW_STEPS.indexOf(step);

    return {
        ...state,
        mapping: {
            ...state.mapping,
            validated_steps: state.mapping.validated_steps.filter(
                (item) => DATA_IMPORT_WORKFLOW_STEPS.indexOf(item) < limit,
            ),
        },
    };
}

import { DataImportMetadataStep } from "./components/metadata/DataImportMetadataStep";

export type ImportOrientation = "normal" | "transposed" | "unknown";

export enum GranularityEnum {
    COMMUNE = "COMMUNE",
    DISTRICT = "DISTRICT",
    CANTON = "CANTON",
}

export type ImportSection =
    | "dataset"
    | "questions"
    | "responses"
    | "choices"
    | "municipalities"
    | "metadata"
    | "unclassified"
    | "ignored";

export type DetectedType =
    | "integer"
    | "float"
    | "boolean"
    | "date"
    | "datetime"
    | "text"
    | "empty"
    | "mixed";

export type RoleType =
    | "code"
    | "label"
    | "text_fr"
    | "text_en"
    | "text_it"
    | "text_de"
    | "text_rm"
    | "unchosed";

export type DataImportStep =
    "metadata" | "municipalities" | "questions" | "responses";

export type MappingStep = Exclude<DataImportStep, "metadata">;

export type ValueKind = "discrete" | "continuous";

export type MappingColumnRef = {
    index: number;
    name: string;
};

export type ResponseColumnSettings = {
    value_type: DetectedType | null;
    value_kind: ValueKind | null;
};

export type MappingQuestionRole = MappingColumnRef & {
    role: Exclude<RoleType, "unchosed"> | null;
};

export type MappingResponseColumn = MappingColumnRef & ResponseColumnSettings;

export type MunicipalitiesMapping = {
    column: MappingColumnRef | null;
};

export type QuestionsMapping = {
    roles: MappingQuestionRole[];
};

export type ResponsesMapping = {
    ignored_columns: MappingColumnRef[];
    ignored_question_codes: string[];
    columns: MappingResponseColumn[];
};

export type MappingStepPayload =
    MunicipalitiesMapping | QuestionsMapping | ResponsesMapping;

export type SaveMappingStepParams = {
    importId: string;
    step: MappingStep;
    payload: MappingStepPayload;
    validate: boolean;
};

export type DataImportMapping = {
    version: number;
    validated_steps: DataImportStep[];
    municipalities: MunicipalitiesMapping | null;
    questions: QuestionsMapping | null;
    responses: ResponsesMapping | null;
};

export type MappingIssue = {
    step: DataImportStep;
    issue_code: string;
    message_key: string;
    values: string[];
};

export type ResponseColumnStatus = "linked" | "unlinked" | "ignored";

export type MappingResponseColumnState = MappingColumnRef & {
    status: ResponseColumnStatus;
};

export type DataImportMappingState = {
    mapping: DataImportMapping;
    errors: MappingIssue[];
    warnings: MappingIssue[];
    response_columns: MappingResponseColumnState[];
    questions_without_responses: string[];
};

export type DataImportMappingResponse = {
    success: boolean;
    detail: string;
    data: DataImportMappingState;
};

export type DataImportUploadResponse = {
    success: boolean;
    detail: string;
    data: {
        import_id: string;
        filename: string;
        display_name: string | null;
        size: number;
        year: number;
    };
};

export type ImportSectionSummary = {
    key: ImportSection;
    label_key: string;
    rows: number;
    columns: number;
    issues: number;
};

export type ImportMostCommonValue = {
    value: string | null;
    count: number;
};

export type ImportColumnSummary = {
    index: number;
    original_name: string;
    normalized_name: string;
    section: ImportSection;
    detected_type: DetectedType;
    confidence: number;
    issue_count: number;

    empty_count?: number | null;
    non_empty_count?: number | null;
    unique_count?: number | null;
    sample_values?: string[] | null;
    most_common_values?: ImportMostCommonValue[] | null;

    suggested_value_kind?: ValueKind | null;
    numeric_min?: number | null;
    numeric_max?: number | null;
    atypical_values?: ImportMostCommonValue[] | null;
    needs_review?: boolean;
};

export type DataImportAnalyzeResponse = {
    success: boolean;
    detail: string;
    data: {
        import_id: string;
        rows: number;
        columns: number;
        cells: number;
        orientation: ImportOrientation;
        year: number;
        files_count?: number;
        resources_count?: number;
        detected_survey: {
            name: string | null;
            year: number | null;
            confidence: number;
            existing_survey_uid: number | null;
            needs_user_confirmation: boolean;
        };
        sections: ImportSectionSummary[];
        columns_summary: ImportColumnSummary[];
        total_issues: number;
    };
};

export type ImportCellIssue = {
    row_index: number;
    column_index: number;
    code: string;
    severity: "warning" | "error";
    message_key: string;
    expected_type?: DetectedType | null;
    actual_value?: string | null;
};

export type ImportPreviewColumn = {
    index: number;
    name: string;
    section: ImportSection;
    role: RoleType | null;
    detected_type: DetectedType;
    issue_count: number;

    empty_count?: number | null;
    non_empty_count?: number | null;
    unique_count?: number | null;
    sample_values?: string[] | null;
    most_common_values?: ImportMostCommonValue[] | null;
};

export type ImportPreviewRow = {
    row_index: number;
    cells: Record<
        string,
        {
            value: string | null;
            issue: ImportCellIssue | null;
        }
    >;
};

export type DataImportPreviewResponse = {
    success: boolean;
    detail: string;
    data: {
        import_id: string;
        resource_id?: string | null;
        section: ImportSection;
        page: number;
        per_page: number;
        total_rows: number;
        columns: ImportPreviewColumn[];
        rows: ImportPreviewRow[];
        issues_count: number;
    };
};

export type ColumnTransformAction =
    | "trim"
    | "replace"
    | "comma_to_dot"
    | "dot_to_comma"
    | "empty_to_null"
    | "normalize_datetime"
    | "datetime_to_date";

export type DataImportPatchWithAnalysisResponse = {
    success: boolean;
    detail: string;
    data: DataImportAnalyzeResponse["data"];
};

export type DataImportJobSummary = {
    import_id: string;
    filename: string;
    display_name: string | null;
    size: number;
    created_at: string | null;
    analyzed: boolean;
    rows: number | null;
    columns: number | null;
    total_issues: number | null;
    detected_survey_name: string | null;
    detected_survey_year: number | null;
    files_count: number;
    resources_count: number;
    year: number;
};

export type Link = {
    name: string;
    url: string;
};

export type Author = {
    first_name: string;
    last_name: string;
    email: string;
};

export type NewProjectData = {
    name: string;
    description: string;
    licence: string;
    links: Link[];
    authors: Author[];
    granularity: GranularityEnum;
};

export type NewProjectResponseData = {
    uid: number;
    name: string;
};

export type NewProjectResponse = {
    success: boolean;
    detail: string;
    data: NewProjectResponseData;
};

export type DataImportListResponse = {
    success: boolean;
    detail: string;
    data: DataImportJobSummary[];
};

export type DataImportDeleteResponse = {
    success: boolean;
    detail: string;
};

export type DataImportNamePatchResponse = {
    success: boolean;
    detail: string;
    data: {
        import_id: string;
        filename: string;
        display_name: string | null;
    };
};

export type DataImportPreviewDetectedTypeFilter = DetectedType | "all";

export type DataImportPreviewSortDirection = "asc" | "desc";

export type DataImportPreviewFilters = {
    search: string;
    detectedType: DataImportPreviewDetectedTypeFilter;
    columnIndex: number | null;
    sortColumnIndex: number | null;
    sortDirection: DataImportPreviewSortDirection;
};

export type ImportIssueGroupSample = {
    value: string | null;
    count: number;
};

export type ImportIssueGroup = {
    id: string;
    code: string;
    severity: "warning" | "error";
    message_key: string;
    section: ImportSection;
    column_index: number;
    column_name: string;
    detected_type: DetectedType;
    expected_type: DetectedType | null;
    count: number;
    affected_rows: number;
    sample_values: ImportIssueGroupSample[];
};

export type DataImportIssuesResponse = {
    success: boolean;
    detail: string;
    data: {
        import_id: string;
        resource_id?: string | null;
        total_groups: number;
        total_issues: number;
        blocking_issues: number;
        warning_issues: number;
        groups: ImportIssueGroup[];
    };
};

export type DataImportResourceSummary = {
    resource_id: string;
    source_id: string;
    filename: string;
    sheet_name: string | null;
    display_name: string;
    raw_path: string;
    created_at: string | null;
    analyzed?: boolean;
    rows?: number | null;
    columns?: number | null;
    readable?: boolean | null;
};

export type DataImportWorkspaceUploadData = {
    import_id: string;
    display_name: string | null;
    size: number;
    files_count: number;
    resources_count: number;
    year: number;
    resources: DataImportResourceSummary[];
    added_resources: DataImportResourceSummary[];
};

export type AllProjectResponse = {
    success: boolean;
    detail: string;
    data: Project[];
};

export type DataImportWorkspaceUploadResponse = {
    success: boolean;
    detail: string;
    data: DataImportWorkspaceUploadData;
};

export type DataImportResourcesData = {
    import_id: string;
    resources: DataImportResourceSummary[];
};

export type DataImportResourcesResponse = {
    success: boolean;
    detail: string;
    data: DataImportResourcesData;
};

export type DataImportActiveResourceResponse = {
    success: boolean;
    detail: string;
    data: {
        import_id: string;
        active_resource_id: string;
        resource: DataImportResourceSummary;
    };
};

export type DataImportYearResponse = {
    success: boolean;
    detail: string;
    data: {
        import_id: string;
        year: number;
    };
};

export type DataImportCommitResponse = {
    success: boolean;
    detail: string;
    data: {
        import_id: string;
        status: "not_implemented";
    };
};

export type Project = {
    uid: number;
    name: string;
    description?: string;
};

export type DataImportProjectMetadataData = {
    name: string;
    description: string;
    licence: string;
    links: Link[];
    authors: Author[];
    granularity: GranularityEnum;
};

export type DataImportProjectMetadataResponse = {
    success: boolean;
    detail: string;
    data: DataImportProjectMetadataData;
};

export type MetadataDataset = {
    name: string;
    description: string;
    licence: string;
    links: Link[];
    authors: Author[];
    granularity: GranularityEnum;
};

export type DataImportDatasetMetadataPatchResponse = {
    success: boolean;
    detail: string;
};

export type DataImportDatasetMetadataGetResponse = {
    success: boolean;
    detail: string;
    data: MetadataDataset;
};

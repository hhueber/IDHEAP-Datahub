import { apiFetch } from "@/shared/apiFetch";
import type {
    DataImportAnalyzeResponse,
    ColumnTransformAction,
    DataImportPreviewResponse,
    DataImportUploadResponse,
    DetectedType,
    ImportSection,
    DataImportPatchWithAnalysisResponse,
    DataImportDeleteResponse,
    DataImportListResponse,
    DataImportNamePatchResponse,
    DataImportIssuesResponse,
    DataImportActiveResourceResponse,
    DataImportResourcesResponse,
    DataImportWorkspaceUploadResponse,
    DataImportYearResponse,
    DataImportCommitResponse,
    NewProjectData,
    NewProjectResponse,
    AllProjectResponse,
    DataImportProjectMetadataResponse,
    MetadataDataset,
    DataImportDatasetMetadataPatchResponse,
    RoleType,
    DataImportDatasetMetadataGetResponse,
    DataImportMappingResponse,
    SaveMappingStepParams,
} from "@/features/dataImport/dataImportTypes";

export async function getAllProject() {
    const fetched = await apiFetch<AllProjectResponse>(
        "/data-import/projects",
        {
            method: "GET",
            auth: true,
        },
    );
    return fetched.data;
}

export async function saveDatasetMetadata(
    importId: string,
    payload: MetadataDataset,
) {
    const result = await apiFetch<DataImportDatasetMetadataPatchResponse>(
        `/data-import/${importId}/dataset_metadata`,
        {
            method: "PATCH",
            auth: true,
            body: payload,
        },
    );

    return result;
}

export async function getDatasetMetada(importId: string) {
    const result = await apiFetch<DataImportDatasetMetadataGetResponse>(
        `/data-import/${importId}/dataset_metadata`,
        {
            method: "GET",
            auth: true,
        },
    );
    console.log(result);
    return result.data;
}

export async function getProjectMetadata(importId: string) {
    const result = await apiFetch<DataImportProjectMetadataResponse>(
        `/data-import/${importId}/project_metadata`,
        {
            method: "GET",
            auth: true,
        },
    );

    return result.data;
}

export async function uploadDataImportFile(file: File) {
    const formData = new FormData();
    formData.append("file", file);

    const fetched = apiFetch<DataImportUploadResponse>("/data-import/upload", {
        method: "POST",
        auth: true,
        body: formData,
    });
}

export async function newProjectCreate(payload: NewProjectData) {
    return apiFetch<NewProjectResponse>(`/data-import/project`, {
        method: "POST",
        auth: true,
        body: payload,
    });
}

export async function analyzeDataImportFile(importId: string) {
    return apiFetch<DataImportAnalyzeResponse>(
        `/data-import/${importId}/analyze`,
        {
            method: "POST",
            auth: true,
        },
    );
}

export async function fetchDataImportPreview(params: {
    importId: string;
    section: ImportSection;
    page: number;
    perPage: number;
    issuesOnly: boolean;
    search?: string;
    detectedType?: DetectedType | "all";
    columnIndex?: number | null;
    sortColumnIndex?: number | null;
    sortDirection?: "asc" | "desc";
}) {
    return apiFetch<DataImportPreviewResponse>(
        `/data-import/${params.importId}/preview`,
        {
            method: "GET",
            auth: true,
            query: {
                section: params.section,
                page: params.page,
                per_page: params.perPage,
                issues_only: params.issuesOnly,
                search: params.search?.trim() || undefined,
                detected_type:
                    params.detectedType && params.detectedType !== "all"
                        ? params.detectedType
                        : undefined,
                column_index: params.columnIndex ?? undefined,
                sort_column_index: params.sortColumnIndex ?? undefined,
                sort_direction: params.sortDirection ?? "asc",
            },
        },
    );
}

export async function patchDataImportCell(params: {
    importId: string;
    rowIndex: number;
    columnIndex: number;
    value: string | null;
}) {
    return apiFetch<DataImportPatchWithAnalysisResponse>(
        `/data-import/${params.importId}/cell`,
        {
            method: "PATCH",
            auth: true,
            body: {
                row_index: params.rowIndex,
                column_index: params.columnIndex,
                value: params.value,
            },
        },
    );
}

export async function patchDataImportColumn(params: {
    importId: string;
    columnIndex: number;
    section?: ImportSection;
    detectedType?: DetectedType;
    role?: RoleType;
    ignored?: boolean;
}) {
    return apiFetch<DataImportPatchWithAnalysisResponse>(
        `/data-import/${params.importId}/column`,
        {
            method: "PATCH",
            auth: true,
            body: {
                column_index: params.columnIndex,
                section: params.section,
                detected_type: params.detectedType,
                role: params.role,
                ignored: params.ignored,
            },
        },
    );
}

export async function patchDataImportColumnTransform(params: {
    importId: string;
    columnIndex: number;
    action: ColumnTransformAction;
    search?: string;
    replacement?: string;
}) {
    return apiFetch<DataImportPatchWithAnalysisResponse>(
        `/data-import/${params.importId}/column-transform`,
        {
            method: "PATCH",
            auth: true,
            body: {
                column_index: params.columnIndex,
                action: params.action,
                search: params.search,
                replacement: params.replacement,
            },
        },
    );
}

export async function fetchDataImportJobs() {
    return apiFetch<DataImportListResponse>("/data-import", {
        method: "GET",
        auth: true,
    });
}

export async function fetchDataImportSummary(importId: string) {
    return apiFetch<DataImportAnalyzeResponse>(
        `/data-import/${importId}/summary`,
        {
            method: "GET",
            auth: true,
        },
    );
}

export async function deleteDataImportJob(importId: string) {
    return apiFetch<DataImportDeleteResponse>(`/data-import/${importId}`, {
        method: "DELETE",
        auth: true,
    });
}

export async function patchDataImportDisplayName(params: {
    importId: string;
    displayName: string | null;
}) {
    return apiFetch<DataImportNamePatchResponse>(
        `/data-import/${params.importId}/name`,
        {
            method: "PATCH",
            auth: true,
            body: {
                display_name: params.displayName,
            },
        },
    );
}

export async function fetchDataImportIssues(importId: string) {
    return apiFetch<DataImportIssuesResponse>(
        `/data-import/${importId}/issues`,
        {
            method: "GET",
            auth: true,
        },
    );
}

export async function confirmDataImportColumns(params: {
    importId: string;
    columnIndexes: number[];
}) {
    return apiFetch<DataImportPatchWithAnalysisResponse>(
        `/data-import/${params.importId}/columns/confirm`,
        {
            method: "PATCH",
            auth: true,
            body: {
                column_indexes: params.columnIndexes,
            },
        },
    );
}

export async function uploadDataImportFiles(params: {
    files: File[];
    displayName: string | null;
    project_id: number;
    year: number;
}) {
    const formData = new FormData();

    for (const file of params.files) {
        formData.append("files", file);
    }

    if (params.displayName?.trim()) {
        formData.append("display_name", params.displayName.trim());
    }

    formData.append("year", String(params.year));

    if (params.project_id) {
        formData.append("project_id", String(params.project_id));
    }

    return apiFetch<DataImportWorkspaceUploadResponse>(
        "/data-import/upload/batch",
        {
            method: "POST",
            auth: true,
            body: formData,
        },
    );
}

export async function addDataImportFiles(params: {
    importId: string;
    files: File[];
}) {
    const formData = new FormData();

    for (const file of params.files) {
        formData.append("files", file);
    }

    return apiFetch<DataImportWorkspaceUploadResponse>(
        `/data-import/${params.importId}/files`,
        {
            method: "POST",
            auth: true,
            body: formData,
        },
    );
}

export async function fetchDataImportResources(importId: string) {
    return apiFetch<DataImportResourcesResponse>(
        `/data-import/${importId}/files`,
        {
            method: "GET",
            auth: true,
        },
    );
}

export async function selectDataImportResource(params: {
    importId: string;
    resourceId: string;
}) {
    return apiFetch<DataImportActiveResourceResponse>(
        `/data-import/${params.importId}/active-resource`,
        {
            method: "PATCH",
            auth: true,
            body: {
                resource_id: params.resourceId,
            },
        },
    );
}

export async function patchDataImportYear(params: {
    importId: string;
    year: number;
}) {
    return apiFetch<DataImportYearResponse>(
        `/data-import/${params.importId}/year`,
        {
            method: "PATCH",
            auth: true,
            body: {
                year: params.year,
            },
        },
    );
}

export async function commitDataImport(importId: string) {
    return apiFetch<DataImportCommitResponse>(
        `/data-import/${importId}/commit`,
        {
            method: "POST",
            auth: true,
        },
    );
}

export async function fetchDataImportMapping(importId: string) {
    return apiFetch<DataImportMappingResponse>(
        `/data-import/${importId}/mapping`,
        {
            method: "GET",
            auth: true,
        },
    );
}

export async function saveDataImportMappingStep(params: SaveMappingStepParams) {
    return apiFetch<DataImportMappingResponse>(
        `/data-import/${params.importId}/mapping/${params.step}`,
        {
            method: "PUT",
            auth: true,
            body: { ...params.payload, validate: params.validate },
        },
    );
}

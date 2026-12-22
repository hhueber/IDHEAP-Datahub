from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.permissions import require_permission
from app.config.roles import PermissionLevel, PermissionScope
from app.db import get_db
from app.models.user import User
from app.schemas.data_import import (
    DataImportAnalyzeResponse,
    DataImportCellPatch,
    DataImportColumnPatch,
    DataImportColumnsConfirmPatch,
    DataImportColumnTransformPatch,
    DataImportCommitResponse,
    DataImportDatasetMetadataGetResponse,
    DataImportDatasetMetadataPatchResponse,
    DataImportDeleteResponse,
    DataImportIssuesResponse,
    DataImportListResponse,
    DataImportMappingResponse,
    DataImportNamePatch,
    DataImportNameResponse,
    DataImportNewProject,
    DataImportNewProjectResponse,
    DataImportPatchWithAnalysisResponse,
    DataImportPreviewResponse,
    DataImportProjectMetadataData,
    DataImportProjectMetadataResponse,
    DataImportStepEnum,
    DataImportUploadResponse,
    DataImportWorkspaceUploadResponse,
    DataImportYearPatch,
    DataImportYearResponse,
    DataProjectResponse,
    ImportSectionEnum,
    MunicipalitiesStepPayload,
    QuestionStepPayload,
    ResponsesStepPayload,
)
from app.services.add_database.import_survey_service import import_new_survey_pipeline
from app.services.add_database.survey_project_service import (
    create_project,
    get_projects,
)
from app.services.data_import.data_import_mapping_service import (
    get_mapping_state,
    save_mapping_step,
    validate_metadata_step,
)
from app.services.data_import.data_import_metadata_service import (
    get_dataset_metadata,
    get_project_metadata,
    update_dataset_metadata,
)
from app.services.data_import.data_import_patch_service import (
    confirm_import_columns,
    patch_import_cell,
    patch_import_column,
    patch_import_column_transform,
)
from app.services.data_import.data_import_service import (
    analyze_import_file,
    create_import_workspace,
    delete_import_job,
    get_import_issue_groups,
    get_import_summary,
    list_import_jobs,
    list_import_resources,
    preview_import_section,
    save_import_upload,
    update_import_display_name,
    update_import_year,
)

router = APIRouter()


def _mapping_response(state: dict, validated: bool, requested: bool) -> dict:
    if requested and not validated:
        return {"success": False, "detail": "Step has error", "data": state}
    return {"success": True, "detail": "Mapping Saved", "data": state}


@router.get("/{import_id}/mapping", response_model=DataImportMappingResponse)
async def get_data_import_mapping(
    import_id: str,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    state = await get_mapping_state(import_id)
    return {"success": True, "detail": "Mapping loaded", "data": state}


@router.put(
    "/{import_id}/mapping/municipalities", response_model=DataImportMappingResponse
)
async def put_mapping_municipalities(
    import_id: str,
    payload: MunicipalitiesStepPayload,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    state, validated = await save_mapping_step(
        import_id, DataImportStepEnum.municipalities, payload
    )
    return _mapping_response(state, validated, payload.validate_step)


@router.put("/{import_id}/mapping/questions", response_model=DataImportMappingResponse)
async def put_mapping_questions(
    import_id: str,
    payload: QuestionStepPayload,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    state, validated = await save_mapping_step(
        import_id, DataImportStepEnum.questions, payload
    )
    return _mapping_response(state, validated, payload.validate_step)


@router.put("/{import_id}/mapping/responses", response_model=DataImportMappingResponse)
async def put_mapping_responses(
    import_id: str,
    payload: ResponsesStepPayload,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    state, validated = await save_mapping_step(
        import_id, DataImportStepEnum.responses, payload
    )
    return _mapping_response(state, validated, payload.validate_step)


@router.post("/upload", response_model=DataImportUploadResponse)
async def upload_data_file(
    file: UploadFile = File(...),
    year: int = Form(...),
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    data = await save_import_upload(file=file, year=year)

    return {
        "success": True,
        "detail": "File uploaded",
        "data": data,
    }


@router.get("/projects", response_model=DataProjectResponse)
async def fwetch_all_project(
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(
        require_permission(PermissionScope.PROJECT, PermissionLevel.MANAGE)
    ),
):
    projects = await get_projects(db, _current_user)
    project_payload = []
    for project in projects:
        project_payload.append({"uid": project.uid, "name": project.metadatas.name})

    return {
        "success": True,
        "detail": "Sucessfully fetched all project",
        "data": project_payload,
    }


@router.get(
    "/{import_id}/project_metadata", response_model=DataImportProjectMetadataResponse
)
async def get_import_project_metadata(
    import_id: str,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(
        require_permission(PermissionScope.PROJECT, PermissionLevel.MANAGE)
    ),
):
    metadata = await get_project_metadata(db, import_id)

    success = metadata is not None

    return {
        "success": success,
        "detail": "Project metadata fetched successfully",
        "data": metadata,
    }


@router.patch(
    "/{import_id}/dataset_metadata",
    response_model=DataImportDatasetMetadataPatchResponse,
)
async def patch_dataset_metadata(
    import_id: str,
    payload: DataImportProjectMetadataData,
    _current_user: User = Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    await update_dataset_metadata(import_id, payload)
    validate_metadata_step(import_id)
    return {"success": True, "detail": "Dataset Metadata patched successfully"}


@router.get(
    "/{import_id}/dataset_metadata", response_model=DataImportDatasetMetadataGetResponse
)
async def get_dataset_metadata_route(
    import_id: str,
    _current_user: User = Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    dataset_metadata = await get_dataset_metadata(import_id)

    return {
        "success": True,
        "detail": "Dataset Metadata fetched successfully",
        "data": dataset_metadata,
    }


@router.post("/project", response_model=DataImportNewProjectResponse)
async def create_new_project(
    payload: DataImportNewProject,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(
        require_permission(PermissionScope.PROJECT, PermissionLevel.MANAGE)
    ),
):
    project = await create_project(db, _current_user, payload)
    return {
        "success": True,
        "detail": "Project created successfully",
        "data": {"uid": project.uid, "name": project.metadatas.name},
    }


@router.patch("/{import_id}/name", response_model=DataImportNameResponse)
async def update_data_import_name(
    import_id: str,
    payload: DataImportNamePatch,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    data = await update_import_display_name(
        import_id=import_id,
        display_name=payload.display_name,
    )

    return {
        "success": True,
        "detail": "Import name updated",
        "data": data,
    }


@router.post("/{import_id}/analyze", response_model=DataImportAnalyzeResponse)
async def analyze_data_file(
    import_id: str,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    data = await analyze_import_file(db, import_id=import_id)

    return {
        "success": True,
        "detail": "File analyzed",
        "data": data,
    }


@router.get("/{import_id}/preview", response_model=DataImportPreviewResponse)
async def preview_data_file(
    import_id: str,
    section: ImportSectionEnum = Query(ImportSectionEnum.responses),
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=10, le=200),
    issues_only: bool = Query(False),
    search: str | None = Query(None, max_length=120),
    detected_type: str | None = Query(None),
    column_index: int | None = Query(None, ge=0),
    sort_column_index: int | None = Query(None, ge=0),
    sort_direction: str = Query("asc", pattern="^(asc|desc)$"),
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    data = await preview_import_section(
        import_id=import_id,
        section=section,
        page=page,
        per_page=per_page,
        issues_only=issues_only,
        search=search,
        detected_type=detected_type,
        column_index=column_index,
        sort_column_index=sort_column_index,
        sort_direction=sort_direction,
    )

    return {
        "success": True,
        "detail": "Preview loaded",
        "data": data,
    }


@router.patch("/{import_id}/cell", response_model=DataImportPatchWithAnalysisResponse)
async def update_import_cell(
    import_id: str,
    payload: DataImportCellPatch,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    analysis = await patch_import_cell(import_id=import_id, payload=payload)

    return {
        "success": True,
        "detail": "Cell updated",
        "data": analysis,
    }


@router.patch("/{import_id}/column", response_model=DataImportPatchWithAnalysisResponse)
async def update_import_column(
    import_id: str,
    payload: DataImportColumnPatch,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    analysis = await patch_import_column(import_id=import_id, payload=payload)

    return {
        "success": True,
        "detail": "Column updated",
        "data": analysis,
    }


@router.patch(
    "/{import_id}/column-transform", response_model=DataImportPatchWithAnalysisResponse
)
async def update_import_column_transform(
    import_id: str,
    payload: DataImportColumnTransformPatch,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    analysis = await patch_import_column_transform(import_id=import_id, payload=payload)

    return {
        "success": True,
        "detail": "Column transformed",
        "data": analysis,
    }


@router.get("", response_model=DataImportListResponse)
async def list_data_imports(
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    data = await list_import_jobs()

    return {
        "success": True,
        "detail": "Imports loaded",
        "data": data,
    }


@router.get("/{import_id}/issues", response_model=DataImportIssuesResponse)
async def get_data_import_issues(
    import_id: str,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    data = await get_import_issue_groups(import_id)

    return {
        "success": True,
        "detail": "Import issues loaded",
        "data": data,
    }


@router.get("/{import_id}/summary", response_model=DataImportAnalyzeResponse)
async def get_data_import_summary(
    import_id: str,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    data = await get_import_summary(import_id)

    return {
        "success": True,
        "detail": "Import summary loaded",
        "data": data,
    }


@router.patch("/{import_id}/year", response_model=DataImportYearResponse)
async def update_data_import_year(
    import_id: str,
    payload: DataImportYearPatch,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    data = await update_import_year(
        import_id=import_id,
        year=payload.year,
    )

    return {
        "success": True,
        "detail": "Import year updated",
        "data": data,
    }


@router.delete("/{import_id}", response_model=DataImportDeleteResponse)
async def delete_data_import(
    import_id: str,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    await delete_import_job(import_id)

    return {
        "success": True,
        "detail": "Import deleted",
    }


@router.patch(
    "/{import_id}/columns/confirm", response_model=DataImportPatchWithAnalysisResponse
)
async def confirm_data_import_columns(
    import_id: str,
    payload: DataImportColumnsConfirmPatch,
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):
    analysis = await confirm_import_columns(
        import_id=import_id,
        column_indexes=payload.column_indexes,
    )

    return {
        "success": True,
        "detail": "Columns confirmed",
        "data": analysis,
    }


@router.post("/upload/batch", response_model=DataImportWorkspaceUploadResponse)
async def upload_data_files(
    files: list[UploadFile] = File(...),
    display_name: str | None = Form(None),
    year: int = Form(...),
    project_id: int = Form(...),
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(
        require_permission(
            PermissionScope.DATASET,
            PermissionLevel.MANAGE,
        )
    ),
):
    data = await create_import_workspace(
        files=files,
        display_name=display_name,
        project_id=project_id,
        year=year,
        db=db,
    )

    return {
        "success": True,
        "detail": "Files uploaded",
        "data": data,
    }


@router.post("/{import_id}/files", response_model=DataImportWorkspaceUploadResponse)
async def get_data_import_files(
    import_id: str,
    files: list[UploadFile] = File(...),
    _current_user=Depends(
        require_permission(
            PermissionScope.DATASET,
            PermissionLevel.MANAGE,
        )
    ),
):
    data = await list_import_resources(import_id=import_id, files=files)

    return {
        "success": True,
        "detail": "Import resources loaded",
        "data": data,
    }


@router.post("/{import_id}/commit", response_model=DataImportCommitResponse)
async def commit_change(
    import_id: str,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.MANAGE)
    ),
):

    await import_new_survey_pipeline(db, import_id)
    return {"success": True, "detail": "Helloooo", "data": "Helloooo"}

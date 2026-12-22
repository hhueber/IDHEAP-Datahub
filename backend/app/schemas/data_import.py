from enum import Enum
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.granularity import GranularityEnum


class DataImportStepEnum(str, Enum):
    metadata = "metadata"
    municipalities = "municipalities"
    questions = "questions"
    responses = "responses"


STEP_ORDER: list[DataImportStepEnum] = list(DataImportStepEnum)


class ValueKindEnum(str, Enum):
    discrete = "discrete"
    continuous = "continuous"


class DetectedTypeEnum(str, Enum):
    integer = "integer"
    float = "float"
    boolean = "boolean"
    date = "date"
    datetime = "datetime"
    text = "text"
    empty = "empty"
    mixed = "mixed"


class ImportSectionEnum(str, Enum):
    dataset = "dataset"
    questions = "questions"
    responses = "responses"
    choices = "choices"
    municipalities = "municipalities"
    metadata = "metadata"
    unclassified = "unclassified"
    ignored = "ignored"


class ImportRoleEnum(str, Enum):
    code = "code"
    label = "label"
    text_fr = "text_fr"
    text_en = "text_en"
    text_it = "text_it"
    text_de = "text_de"
    text_rm = "text_rm"


class MappingColumnRef(BaseModel):
    index: int = Field(ge=0)
    name: str


class MappingQuestionRole(MappingColumnRef):
    role: ImportRoleEnum | None = None  # None = unchosed


class MappingResponseColumn(MappingColumnRef):
    value_type: DetectedTypeEnum | None = None
    value_kind: ValueKindEnum | None = None


class MunicipialitesMapping(BaseModel):
    column: MappingColumnRef | None = None


class QuestionsMapping(BaseModel):
    roles: list[MappingQuestionRole] = Field(default_factory=list)


class ResponseMapping(BaseModel):
    ignored_columns: list[MappingColumnRef] = Field(default_factory=list)
    ignored_question_codes: list[str] = Field(default_factory=list)
    columns: list[MappingResponseColumn] = Field(default_factory=list)


class DataImportMapping(BaseModel):
    version: int = (
        1  # We add version for handling the case if we modify while existing import
    )
    validated_steps: list[DataImportStepEnum] = Field(default_factory=list)
    municipalities: MunicipialitesMapping | None = None
    questions: QuestionsMapping | None = None
    responses: ResponseMapping | None = None


# We need to do this because the json has a validate fiels
# and pydantic has a validate method so to avoid conflict
# we need to do this
class _StepPayloadBase(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    validate_step: bool = Field(default=False, alias="validate")


class MunicipalitiesStepPayload(_StepPayloadBase, MunicipialitesMapping):
    pass


class QuestionStepPayload(_StepPayloadBase, QuestionsMapping):
    pass


class ResponsesStepPayload(_StepPayloadBase, ResponseMapping):
    pass


class ResponseColumnStatusEnum(str, Enum):
    linked = "linked"
    unlinked = "unlinked"
    ignored = "ignored"


class MappingResponseColumnState(BaseModel):
    index: int
    name: str
    status: ResponseColumnStatusEnum


class MappingIssue(BaseModel):
    step: DataImportStepEnum
    issue_code: str
    message_key: str
    values: list[str] = Field(default_factory=list)


class DataImportMappingState(BaseModel):
    mapping: DataImportMapping
    errors: list[MappingIssue] = Field(default_factory=list)
    warnings: list[MappingIssue] = Field(default_factory=list)
    response_columns: list[MappingResponseColumnState] = Field(default_factory=list)
    questions_without_responses: list[str] = Field(default_factory=list)


class DataImportMappingResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportMappingState


class ImportOrientationEnum(str, Enum):
    normal = "normal"
    transposed = "transposed"
    unknown = "unknown"


class DataImportUploadData(BaseModel):
    import_id: str
    filename: str
    display_name: str | None = None
    size: int
    year: int


class DataImportUploadResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportUploadData


class DetectedSurvey(BaseModel):
    name: str | None = None
    year: int | None = None
    confidence: float = 0.0
    existing_survey_uid: int | None = None
    needs_user_confirmation: bool = True


class ImportSectionSummary(BaseModel):
    key: ImportSectionEnum
    label_key: str
    rows: int
    columns: int
    issues: int


class ImportMostCommonValue(BaseModel):
    value: str | None = None
    count: int


class ImportColumnSummary(BaseModel):
    index: int
    original_name: str
    normalized_name: str
    section: ImportSectionEnum
    detected_type: DetectedTypeEnum
    confidence: float
    issue_count: int
    empty_count: int = 0
    non_empty_count: int = 0
    unique_count: int = 0
    sample_values: list[str] = Field(default_factory=list)
    most_common_values: list[ImportMostCommonValue] = Field(default_factory=list)
    suggested_value_kind: ValueKindEnum | None = None
    numeric_min: float | None = None
    numeric_max: float | None = None
    atypical_values: list[ImportMostCommonValue] = Field(default_factory=list)
    needs_review: bool = False


class DataImportAnalyzeData(BaseModel):
    import_id: str
    rows: int
    columns: int
    cells: int
    orientation: ImportOrientationEnum
    year: int
    detected_survey: DetectedSurvey
    sections: list[ImportSectionSummary] = Field(default_factory=list)
    columns_summary: list[ImportColumnSummary] = Field(default_factory=list)
    total_issues: int
    files_count: int = 0
    resources_count: int = 0


class DataImportAnalyzeResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportAnalyzeData


class ImportCellIssue(BaseModel):
    row_index: int
    column_index: int
    code: str
    severity: Literal["warning", "error"]
    message_key: str
    expected_type: DetectedTypeEnum | None = None
    actual_value: str | None = None


class ImportPreviewColumn(BaseModel):
    index: int
    name: str
    section: ImportSectionEnum
    role: ImportRoleEnum | None = None
    detected_type: DetectedTypeEnum
    issue_count: int

    empty_count: int = 0
    non_empty_count: int = 0
    unique_count: int = 0
    sample_values: list[str] = Field(default_factory=list)
    most_common_values: list[ImportMostCommonValue] = Field(default_factory=list)


class ImportPreviewRow(BaseModel):
    row_index: int
    cells: dict[str, dict[str, Any]]


class DataImportPreviewData(BaseModel):
    import_id: str
    section: ImportSectionEnum
    page: int
    per_page: int
    total_rows: int
    columns: list[ImportPreviewColumn] = Field(default_factory=list)
    rows: list[ImportPreviewRow] = Field(default_factory=list)
    issues_count: int


class DataImportPreviewResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportPreviewData


class DataImportCellPatch(BaseModel):
    row_index: int
    column_index: int
    value: str | None


class DataImportColumnPatch(BaseModel):
    column_index: int
    section: ImportSectionEnum | None = None
    role: ImportRoleEnum | None = None
    detected_type: DetectedTypeEnum | None = None
    ignored: bool | None = None


class DataImportPatchResponse(BaseModel):
    success: bool
    detail: str


class ColumnTransformActionEnum(str, Enum):
    trim = "trim"
    replace = "replace"
    comma_to_dot = "comma_to_dot"
    dot_to_comma = "dot_to_comma"
    empty_to_null = "empty_to_null"
    normalize_datetime = "normalize_datetime"
    datetime_to_date = "datetime_to_date"


class DataImportColumnTransformPatch(BaseModel):
    column_index: int
    action: ColumnTransformActionEnum
    search: str | None = None
    replacement: str | None = None


class DataImportPatchWithAnalysisResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportAnalyzeData


class DataImportColumnsConfirmPatch(BaseModel):
    column_indexes: list[int] = Field(default_factory=list)


class DataImportJobSummary(BaseModel):
    import_id: str
    filename: str
    display_name: str | None = None
    size: int
    created_at: str | None = None
    analyzed: bool
    rows: int | None = None
    columns: int | None = None
    total_issues: int | None = None
    detected_survey_name: str | None = None
    detected_survey_year: int | None = None
    files_count: int = 0
    resources_count: int = 0
    year: int


class DataImportListResponse(BaseModel):
    success: bool
    detail: str
    data: list[DataImportJobSummary] = Field(default_factory=list)


class DataImportDeleteResponse(BaseModel):
    success: bool
    detail: str


class DataImportNamePatch(BaseModel):
    display_name: str | None = Field(
        default=None,
        max_length=120,
    )


class DataImportNameResponseData(BaseModel):
    import_id: str
    display_name: str | None = None
    filename: str | None = None


class DataImportNameResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportNameResponseData


class ImportIssueGroupSample(BaseModel):
    value: str | None = None
    count: int


class ImportIssueGroup(BaseModel):
    id: str
    code: str
    severity: Literal["warning", "error"]
    message_key: str
    section: ImportSectionEnum
    column_index: int
    column_name: str
    detected_type: DetectedTypeEnum
    expected_type: DetectedTypeEnum | None = None
    count: int
    affected_rows: int
    sample_values: list[ImportIssueGroupSample] = Field(default_factory=list)


class DataImportIssuesData(BaseModel):
    import_id: str
    total_groups: int
    total_issues: int
    blocking_issues: int
    warning_issues: int
    groups: list[ImportIssueGroup] = Field(default_factory=list)


class DataImportIssuesResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportIssuesData


class DataImportResourceSummary(BaseModel):
    resource_id: str
    source_id: str
    filename: str
    sheet_name: str | None = None
    display_name: str
    raw_path: str
    created_at: str | None = None
    rows: int | None = None
    columns: int | None = None
    readable: bool | None = None
    analyzed: bool = False


class DataImportWorkspaceUploadData(BaseModel):
    import_id: str
    display_name: str | None = None

    size: int
    files_count: int
    resources_count: int
    year: int

    resources: list[DataImportResourceSummary] = Field(default_factory=list)

    added_resources: list[DataImportResourceSummary] = Field(default_factory=list)


class DataImportWorkspaceUploadResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportWorkspaceUploadData


class DataImportResourcesData(BaseModel):
    import_id: str
    resources: list[DataImportResourceSummary] = Field(default_factory=list)


class DataImportResourcesResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportResourcesData


class DataImportYearPatch(BaseModel):
    year: int = Field(ge=1000, le=9999)


class DataImportYearResponseData(BaseModel):
    import_id: str
    year: int


class DataImportYearResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportYearResponseData


class DataImportCommitData(BaseModel):
    import_id: str
    status: Literal["not_implemented"]


class DataImportCommitResponse(BaseModel):
    success: bool
    detail: str
    data: str  # TODO Change


class Link(BaseModel):
    name: str
    url: str


class Author(BaseModel):
    first_name: str
    last_name: str
    email: str


class DataImportNewProject(BaseModel):
    name: str
    description: str
    licence: str
    links: list[Link]
    authors: list[Author]
    granularity: GranularityEnum


class DataImportNewProjectData(BaseModel):
    uid: int


class ProjectData(BaseModel):
    uid: int
    name: str


class DataImportNewProjectResponse(BaseModel):
    success: bool
    detail: str
    data: ProjectData


class DataProjectPayload(BaseModel):
    uid: int
    name: str


class DataProjectResponse(BaseModel):
    success: bool
    detail: str
    data: list[DataProjectPayload]


class DataImportProjectMetadataData(BaseModel):
    name: str
    description: str
    licence: str
    links: list[Link]
    authors: list[Author]
    granularity: GranularityEnum


class DataImportProjectMetadataResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportProjectMetadataData


class DataImportDatasetMetadataPatchResponse(BaseModel):
    success: bool
    detail: str


class DataImportDatasetMetadataGetResponse(BaseModel):
    success: bool
    detail: str
    data: DataImportProjectMetadataData

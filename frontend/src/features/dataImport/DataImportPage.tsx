import React from "react";
import { useTranslation } from "react-i18next";
import LoadingDots from "@/utils/LoadingDots";
import { useTheme } from "@/theme/useTheme";
import {
    addDataImportFiles,
    analyzeDataImportFile,
    commitDataImport,
    confirmDataImportColumns,
    deleteDataImportJob,
    fetchDataImportJobs,
    fetchDataImportPreview,
    fetchDataImportSummary,
    patchDataImportColumn,
    uploadDataImportFiles,
} from "@/features/dataImport/dataImportApi";
import type {
    DataImportAnalyzeResponse,
    DataImportJobSummary,
    DataImportPreviewFilters,
    DataImportPreviewResponse,
    ImportIssueGroup,
    ImportSection,
    RoleType,
} from "@/features/dataImport/dataImportTypes";
import {
    DATA_IMPORT_WORKFLOW_STEPS,
    type DataImportResponseLabels,
    type DataImportWorkflowStep,
} from "@/features/dataImport/dataImportWorkflowTypes";
import { DataImportJobsPanel } from "@/features/dataImport/components/DataImportJobsPanel";
import { DataImportWorkflowHeader } from "@/features/dataImport/components/DataImportWorkflowHeader";
import { DataImportStepTabs } from "@/features/dataImport/components/DataImportStepTabs";
import { ConfirmModal } from "@/utils/ConfirmModal";
import { DataImportUploadPanel } from "@/features/dataImport/components/upload/DataImportUploadPanel";
import { DataImportMetadataStep } from "@/features/dataImport/components/metadata/DataImportMetadataStep";
import { DataImportMunicipalitiesStep } from "@/features/dataImport/components/municipalities/DataImportMunicipalitiesStep";
import { DataImportQuestionsStep } from "@/features/dataImport/components/questions/DataImportQuestionsStep";
import { DataImportResponsesStep } from "@/features/dataImport/components/responses/DataImportResponsesStep";

type LoadingStep = "idle" | "upload" | "analyze" | "preview" | "validate";

const DEFAULT_PREVIEW_FILTERS: DataImportPreviewFilters = {
    search: "",
    detectedType: "all",
    columnIndex: null,
    sortColumnIndex: null,
    sortDirection: "asc",
};

export default function DataImportPage() {
    const { t } = useTranslation();
    const { textColor, background, borderColor } = useTheme();

    const [jobToDelete, setJobToDelete] =
        React.useState<DataImportJobSummary | null>(null);

    const [jobs, setJobs] = React.useState<DataImportJobSummary[]>([]);
    const [showJobs, setShowJobs] = React.useState(true);
    const [showDropzone, setShowDropzone] = React.useState(true);

    const [importId, setImportId] = React.useState<string | null>(null);
    const [analysis, setAnalysis] = React.useState<
        DataImportAnalyzeResponse["data"] | null
    >(null);
    const [preview, setPreview] = React.useState<
        DataImportPreviewResponse["data"] | null
    >(null);

    const [activeStep, setActiveStep] =
        React.useState<DataImportWorkflowStep>("metadata");
    const [validatedSteps, setValidatedSteps] = React.useState<
        DataImportWorkflowStep[]
    >([]);
    const [municipalityColumns, setMunicipalityColumns] = React.useState<
        number[]
    >([]);
    const [questionRoles, setQuestionRoles] = React.useState<
        Record<number, RoleType>
    >({});
    const [responseLabels, setResponseLabels] =
        React.useState<DataImportResponseLabels>({});
    const [ignoredColumns, setIgnoredColumns] = React.useState<number[]>([]);

    const [selectedSection, setSelectedSection] =
        React.useState<ImportSection>("responses");
    const [page, setPage] = React.useState(1);
    const [issuesOnly, setIssuesOnly] = React.useState(false);

    const [loadingStep, setLoadingStep] = React.useState<LoadingStep>("idle");
    const [error, setError] = React.useState<string | null>(null);

    const [showAddFilesModal, setShowAddFilesModal] = React.useState(false);

    const [validationSubmitted, setValidationSubmitted] = React.useState(false);

    const [previewFilters, setPreviewFilters] =
        React.useState<DataImportPreviewFilters>(DEFAULT_PREVIEW_FILTERS);

    const perPage = 50;
    const loading = loadingStep !== "idle";

    const questionColumns = React.useMemo(() => {
        if (!analysis) return [];

        return analysis.columns_summary.filter(
            (column) =>
                !ignoredColumns.includes(column.index) &&
                !municipalityColumns.includes(column.index),
        );
    }, [analysis, municipalityColumns, ignoredColumns]);

    const responseColumns = React.useMemo(() => {
        if (!analysis) return [];

        return analysis.columns_summary.filter(
            (column) =>
                !municipalityColumns.includes(column.index) &&
                !(column.index in questionRoles),
        );
    }, [analysis, municipalityColumns, questionRoles]);

    const codeColumns = React.useMemo(() => {
        if (!analysis) return [];

        return analysis.columns_summary.filter(
            (column) => questionRoles[column.index] === "code",
        );
    }, [analysis, questionRoles]);

    const currentJob = React.useMemo(() => {
        if (!importId) return null;
        return jobs.find((job) => job.import_id === importId) ?? null;
    }, [jobs, importId]);

    const loadJobs = React.useCallback(async () => {
        try {
            const json = await fetchDataImportJobs();

            if (json.success) {
                setJobs(json.data);
            }
        } catch (err) {
            console.error(err);
        }
    }, []);

    const loadPreview = React.useCallback(
        async (
            nextImportId: string,
            section: ImportSection,
            nextPage: number,
            onlyIssues: boolean,
            filters: DataImportPreviewFilters,
        ) => {
            setLoadingStep("preview");
            setError(null);

            try {
                const json = await fetchDataImportPreview({
                    importId: nextImportId,
                    section,
                    page: nextPage,
                    perPage,
                    issuesOnly: onlyIssues,
                    search: filters.search,
                    detectedType: filters.detectedType,
                    columnIndex: filters.columnIndex,
                    sortColumnIndex: filters.sortColumnIndex,
                    sortDirection: filters.sortDirection,
                });

                if (!json.success) {
                    throw new Error(json.detail || t("common.error"));
                }

                setPreview(json.data);
            } catch (err: any) {
                console.error(err);
                setError(err?.message || t("common.error"));
            } finally {
                setLoadingStep("idle");
            }
        },
        [perPage, t],
    );

    React.useEffect(() => {
        void loadJobs();
    }, [loadJobs]);

    const getDefaultSection = (
        nextAnalysis: DataImportAnalyzeResponse["data"],
    ): ImportSection => {
        return (
            nextAnalysis.sections.find((section) => section.key === "responses")
                ?.key ??
            nextAnalysis.sections.find((section) => section.columns > 0)?.key ??
            nextAnalysis.sections[0]?.key ??
            "unclassified"
        );
    };

    const resetPipeline = (
        nextAnalysis: DataImportAnalyzeResponse["data"] | null,
    ) => {
        setValidatedSteps([]);
        setResponseLabels({});

        if (!nextAnalysis) {
            setMunicipalityColumns([]);
            setQuestionRoles({});
            setIgnoredColumns([]);
            return;
        }

        setIgnoredColumns(
            nextAnalysis.columns_summary
                .filter(
                    (column) =>
                        column.section === "ignored" ||
                        column.section === "metadata",
                )
                .map((column) => column.index),
        );

        setMunicipalityColumns(
            nextAnalysis.columns_summary
                .filter((column) => column.section === "municipalities")
                .map((column) => column.index),
        );
        setQuestionRoles(
            Object.fromEntries(
                nextAnalysis.columns_summary
                    .filter((column) => column.section === "questions")
                    .map((column) => [column.index, "unchosed" as RoleType]),
            ),
        );
    };

    const invalidateFrom = (step: DataImportWorkflowStep) => {
        const stepIndex = DATA_IMPORT_WORKFLOW_STEPS.indexOf(step);

        setValidatedSteps((steps) =>
            steps.filter(
                (validatedStep) =>
                    DATA_IMPORT_WORKFLOW_STEPS.indexOf(validatedStep) <
                    stepIndex,
            ),
        );
    };

    const handleStepValidated = (step: DataImportWorkflowStep) => {
        setValidatedSteps((steps) =>
            steps.includes(step) ? steps : [...steps, step],
        );

        const nextStep =
            DATA_IMPORT_WORKFLOW_STEPS[
                DATA_IMPORT_WORKFLOW_STEPS.indexOf(step) + 1
            ];

        if (nextStep) {
            setActiveStep(nextStep);
        }
    };

    const handleMunicipalityColumnsChange = (columns: number[]) => {
        setMunicipalityColumns(columns);
        setQuestionRoles((roles) =>
            Object.fromEntries(
                Object.entries(roles).filter(
                    ([columnIndex]) => !columns.includes(Number(columnIndex)),
                ),
            ),
        );
        invalidateFrom("municipalities");
    };

    const handleQuestionRolesChange = (roles: Record<number, RoleType>) => {
        setQuestionRoles(roles);
        invalidateFrom("questions");
    };

    const handleResponseLabelsChange = (labels: DataImportResponseLabels) => {
        setResponseLabels(labels);
        invalidateFrom("responses");
    };

    const handleIgnoredColumnsChange = (columns: number[]) => {
        setIgnoredColumns(columns);
        invalidateFrom("responses");
    };

    const openImport = async (
        nextImportId: string,
        alreadyAnalyzed: boolean,
    ) => {
        setLoadingStep("analyze");
        setError(null);
        setImportId(nextImportId);
        setAnalysis(null);
        setPreview(null);
        setValidationSubmitted(false);

        try {
            let json: DataImportAnalyzeResponse;

            if (alreadyAnalyzed) {
                try {
                    json = await fetchDataImportSummary(nextImportId);
                } catch {
                    json = await analyzeDataImportFile(nextImportId);
                }
            } else {
                json = await analyzeDataImportFile(nextImportId);
            }

            if (!json.success) {
                throw new Error(json.detail || t("common.error"));
            }

            const nextAnalysis = json.data;
            const firstSection = getDefaultSection(nextAnalysis);

            setAnalysis(nextAnalysis);
            resetPipeline(nextAnalysis);
            setSelectedSection(firstSection);
            setPage(1);
            setIssuesOnly(false);
            setPreviewFilters(DEFAULT_PREVIEW_FILTERS);
            setActiveStep("metadata");
            setShowDropzone(false);
            setShowJobs(false);

            await loadPreview(
                nextImportId,
                firstSection,
                1,
                false,
                DEFAULT_PREVIEW_FILTERS,
            );

            await loadJobs();
        } catch (err: any) {
            console.error(err);
            setError(err?.message || t("common.error"));
        } finally {
            setLoadingStep("idle");
        }
    };

    const handleResumeJob = async (job: DataImportJobSummary) => {
        await openImport(job.import_id, job.analyzed);
    };

    const handleDeleteJob = async (job: DataImportJobSummary) => {
        setJobToDelete(job);
    };

    const handleConfirmColumnIssue = async (group: ImportIssueGroup) => {
        if (!importId || loading) return;

        try {
            const json = await patchDataImportColumn({
                importId,
                columnIndex: group.column_index,
                section: group.section,
            });

            if (!json.success) {
                throw new Error(json.detail || t("common.error"));
            }

            setAnalysis(json.data);

            await loadPreview(
                importId,
                selectedSection,
                page,
                issuesOnly,
                previewFilters,
            );

            await loadJobs();
        } catch (err: any) {
            console.error(err);
            setError(err?.message || t("common.error"));
        }
    };

    const handleConfirmColumnIssues = async (groups: ImportIssueGroup[]) => {
        if (!importId || loading || groups.length === 0) return;

        try {
            const columnIndexes = Array.from(
                new Set(
                    groups
                        .filter(
                            (group) =>
                                group.code === "SECTION_NEEDS_CONFIRMATION",
                        )
                        .map((group) => group.column_index),
                ),
            );

            if (columnIndexes.length === 0) return;

            const json = await confirmDataImportColumns({
                importId,
                columnIndexes,
            });

            if (!json.success) {
                throw new Error(json.detail || t("common.error"));
            }

            setAnalysis(json.data);

            await loadPreview(
                importId,
                selectedSection,
                page,
                issuesOnly,
                previewFilters,
            );

            await loadJobs();
        } catch (err: any) {
            console.error(err);
            setError(err?.message || t("common.error"));
        }
    };

    const confirmDeleteJob = async () => {
        if (!jobToDelete) return;

        try {
            const json = await deleteDataImportJob(jobToDelete.import_id);

            if (!json.success) {
                throw new Error(json.detail || t("common.error"));
            }

            if (importId === jobToDelete.import_id) {
                resetCurrentImportView();
            }

            setJobToDelete(null);
            await loadJobs();
        } catch (err: any) {
            console.error(err);
            setError(err?.message || t("common.error"));
        }
    };

    const cancelDeleteJob = () => {
        setJobToDelete(null);
    };

    const handleCreateImport = async (params: {
        files: File[];
        displayName: string | null;
        project_id: number;
        years: number[];
    }) => {
        setLoadingStep("upload");
        setError(null);
        setAnalysis(null);
        setPreview(null);
        setValidationSubmitted(false);
        setActiveStep("metadata");

        try {
            const uploadJson = await uploadDataImportFiles(params);

            if (!uploadJson.success) {
                throw new Error(uploadJson.detail || t("common.error"));
            }

            const nextImportId = uploadJson.data.import_id;

            setImportId(nextImportId);

            const analysisJson = await analyzeDataImportFile(nextImportId);

            if (!analysisJson.success) {
                throw new Error(analysisJson.detail || t("common.error"));
            }

            const nextAnalysis = analysisJson.data;
            const firstSection = getDefaultSection(nextAnalysis);

            setAnalysis(nextAnalysis);
            resetPipeline(nextAnalysis);
            setSelectedSection(firstSection);
            setPage(1);
            setIssuesOnly(false);
            setPreviewFilters(DEFAULT_PREVIEW_FILTERS);
            setShowDropzone(false);
            setShowJobs(false);

            await loadPreview(
                nextImportId,
                firstSection,
                1,
                false,
                DEFAULT_PREVIEW_FILTERS,
            );

            await loadJobs();
        } catch (err: any) {
            console.error(err);
            setError(err?.message || t("common.error"));
        } finally {
            setLoadingStep("idle");
        }
    };

    const handleAddFiles = async (files: File[]) => {
        if (!importId || files.length === 0 || loading) return;

        setLoadingStep("upload");
        setError(null);

        try {
            const uploadJson = await addDataImportFiles({
                importId,
                files,
            });

            if (!uploadJson.success) {
                throw new Error(uploadJson.detail || t("common.error"));
            }

            const analysisJson = await analyzeDataImportFile(importId);

            if (!analysisJson.success) {
                throw new Error(analysisJson.detail || t("common.error"));
            }

            const nextAnalysis = analysisJson.data;
            const firstSection = getDefaultSection(nextAnalysis);

            setAnalysis(nextAnalysis);
            resetPipeline(nextAnalysis);
            setSelectedSection(firstSection);
            setPage(1);
            setIssuesOnly(false);
            setPreviewFilters(DEFAULT_PREVIEW_FILTERS);
            setShowAddFilesModal(false);
            setValidationSubmitted(false);

            await loadPreview(
                importId,
                firstSection,
                1,
                false,
                DEFAULT_PREVIEW_FILTERS,
            );
            await loadJobs();
        } catch (err: any) {
            console.error(err);
            setError(err?.message || t("common.error"));
        } finally {
            setLoadingStep("idle");
        }
    };

    const handleSectionChange = async (section: ImportSection) => {
        if (!importId || loading) {
            return;
        }

        setSelectedSection(section);
        setPage(1);

        const nextFilters: DataImportPreviewFilters = {
            ...previewFilters,
            columnIndex: null,
            sortColumnIndex: null,
        };

        setPreviewFilters(nextFilters);
        await loadPreview(importId, section, 1, issuesOnly, nextFilters);
    };

    const handlePageChange = async (nextPage: number) => {
        if (!importId || nextPage < 1 || loading) return;

        setPage(nextPage);
        await loadPreview(
            importId,
            selectedSection,
            nextPage,
            issuesOnly,
            previewFilters,
        );
    };

    const handleIssuesOnlyChange = async () => {
        if (!importId || loading) return;

        const nextValue = !issuesOnly;
        setIssuesOnly(nextValue);
        setPage(1);
        await loadPreview(
            importId,
            selectedSection,
            1,
            nextValue,
            previewFilters,
        );
    };

    const handlePreviewFiltersChange = async (
        filters: DataImportPreviewFilters,
    ) => {
        if (!importId || loading) return;

        setPreviewFilters(filters);
        setPage(1);
        await loadPreview(importId, selectedSection, 1, issuesOnly, filters);
    };

    const handlePreviewFiltersReset = async () => {
        if (!importId || loading) return;

        setPreviewFilters(DEFAULT_PREVIEW_FILTERS);
        setIssuesOnly(false);
        setPage(1);

        await loadPreview(
            importId,
            selectedSection,
            1,
            false,
            DEFAULT_PREVIEW_FILTERS,
        );
    };

    const handleValidateImport = async () => {
        if (!importId || loading) {
            return;
        }

        setLoadingStep("validate");
        setError(null);

        try {
            const json = await commitDataImport(importId);

            if (!json.success) {
                throw new Error(json.detail || t("common.error"));
            }

            setValidationSubmitted(true);
        } catch (err: any) {
            console.error(err);

            setError(err?.message || t("common.error"));
        } finally {
            setLoadingStep("idle");
        }
    };

    const handleColumnRemoveSection = async (columnIndex: number) => {
        // issues-only or search: rows depend on this column, so refetch
        if (issuesOnly || previewFilters.search.trim()) {
            await reloadCurrentPreview();
            return;
        }

        setPreview((prev) =>
            prev
                ? {
                      ...prev,
                      columns: prev.columns.filter(
                          (column) => column.index !== columnIndex,
                      ),
                  }
                : prev,
        );
    };

    const reloadCurrentPreview = React.useCallback(async () => {
        if (!importId) {
            return;
        }

        await loadPreview(
            importId,
            selectedSection,
            page,
            issuesOnly,
            previewFilters,
        );
    }, [
        importId,
        loadPreview,
        selectedSection,
        page,
        issuesOnly,
        previewFilters,
    ]);

    const resetCurrentImportView = () => {
        setImportId(null);
        setAnalysis(null);
        setPreview(null);
        resetPipeline(null);
        setActiveStep("metadata");
        setSelectedSection("responses");
        setPage(1);
        setIssuesOnly(false);
        setPreviewFilters(DEFAULT_PREVIEW_FILTERS);
        setValidationSubmitted(false);
        setShowDropzone(true);
        setShowJobs(true);
        setShowAddFilesModal(false);
    };

    return (
        <main
            className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6"
            style={{ color: textColor }}
        >
            <DataImportWorkflowHeader
                currentJob={currentJob}
                analysis={analysis}
                showJobs={showJobs}
                loading={loading}
                onToggleJobs={() => setShowJobs((value) => !value)}
                onChangeFile={resetCurrentImportView}
                onDisplayNameSaved={(displayName) => {
                    if (!importId) return;

                    setJobs((previousJobs) =>
                        previousJobs.map((job) =>
                            job.import_id === importId
                                ? {
                                      ...job,
                                      display_name: displayName,
                                  }
                                : job,
                        ),
                    );
                }}
                onYearsSaved={(years) => {
                    setAnalysis((currentAnalysis) => {
                        if (!currentAnalysis) {
                            return currentAnalysis;
                        }

                        return {
                            ...currentAnalysis,
                            years,
                        };
                    });

                    setJobs((previousJobs) =>
                        previousJobs.map((job) =>
                            job.import_id === importId
                                ? {
                                      ...job,
                                      years,
                                  }
                                : job,
                        ),
                    );
                }}
            />

            {loading && (
                <div
                    className="rounded-2xl border p-4"
                    style={{ backgroundColor: background, borderColor }}
                >
                    <div className="flex items-center gap-3 text-sm">
                        <LoadingDots />
                        <span>{t(`dataImport.loading.${loadingStep}`)}</span>
                    </div>
                </div>
            )}

            {error && (
                <div className="rounded-2xl border border-red-500 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {showDropzone && (
                <section
                    className="rounded-3xl border p-4 sm:p-6"
                    style={{ backgroundColor: background, borderColor }}
                >
                    <DataImportUploadPanel
                        loading={loading}
                        onSubmit={handleCreateImport}
                    />
                </section>
            )}

            {showJobs && (
                <DataImportJobsPanel
                    jobs={jobs}
                    currentImportId={importId}
                    loading={loading}
                    onRefresh={loadJobs}
                    onResume={handleResumeJob}
                    onDelete={handleDeleteJob}
                />
            )}

            {analysis && importId && (
                <>
                    <DataImportStepTabs
                        activeStep={activeStep}
                        validatedSteps={validatedSteps}
                        disabled={loading}
                        onChange={setActiveStep}
                    />

                    {validatedSteps.length ===
                        DATA_IMPORT_WORKFLOW_STEPS.length && (
                        <div className="rounded-2xl border border-green-500 bg-green-50 p-4 text-sm text-green-700">
                            <div className="font-semibold">
                                {t("dataImport.workflow.done.title")}
                            </div>
                            <p className="mt-1 text-xs">
                                {t("dataImport.workflow.done.description", {
                                    municipalities: municipalityColumns.length,
                                    questions:
                                        Object.keys(questionRoles).length,
                                    responses: responseColumns.filter(
                                        (column) =>
                                            !ignoredColumns.includes(
                                                column.index,
                                            ),
                                    ).length,
                                    ignored: ignoredColumns.length,
                                })}
                            </p>
                        </div>
                    )}

                    {activeStep === "metadata" && (
                        <DataImportMetadataStep
                            importId={importId}
                            onValidated={() => handleStepValidated("metadata")}
                        />
                    )}

                    {activeStep === "municipalities" && (
                        <DataImportMunicipalitiesStep
                            columns={analysis.columns_summary}
                            selectedColumns={municipalityColumns}
                            validated={validatedSteps.includes(
                                "municipalities",
                            )}
                            onSelectedColumnsChange={
                                handleMunicipalityColumnsChange
                            }
                            onValidate={() =>
                                handleStepValidated("municipalities")
                            }
                        />
                    )}

                    {activeStep === "questions" && (
                        <DataImportQuestionsStep
                            columns={questionColumns}
                            questionRoles={questionRoles}
                            validated={validatedSteps.includes("questions")}
                            onQuestionRolesChange={handleQuestionRolesChange}
                            onValidate={() => handleStepValidated("questions")}
                        />
                    )}

                    {activeStep === "responses" && (
                        <DataImportResponsesStep
                            importId={importId}
                            columns={responseColumns}
                            codeColumns={codeColumns}
                            ignoredColumns={ignoredColumns}
                            responseLabels={responseLabels}
                            validated={validatedSteps.includes("responses")}
                            onResponseLabelsChange={handleResponseLabelsChange}
                            onIgnoredColumnsChange={handleIgnoredColumnsChange}
                            onValidate={() => handleStepValidated("responses")}
                        />
                    )}
                </>
            )}

            <ConfirmModal
                open={!!jobToDelete}
                title={t("dataImport.jobs.deleteTitle")}
                message={
                    jobToDelete
                        ? t("dataImport.jobs.confirmDelete", {
                              filename:
                                  jobToDelete.display_name ||
                                  jobToDelete.filename,
                          })
                        : ""
                }
                confirmLabel={t("dataImport.jobs.delete")}
                cancelLabel={t("common.cancel")}
                onConfirm={() => void confirmDeleteJob()}
                onCancel={cancelDeleteJob}
            />
        </main>
    );
}

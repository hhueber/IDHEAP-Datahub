import { useState, useRef, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
    fetchDataImportMapping,
    saveDataImportMappingStep,
} from "@/features/dataImport/dataImportApi";
import {
    buildDraft,
    buildStepPayload,
    EMPTY_DRAFT,
    invalidateFrom,
    type MappingDraft,
} from "@/features/dataImport/dataImportMapping";
import type {
    DataImportMappingState,
    ImportColumnSummary,
    MappingIssue,
    MappingStep,
    MappingStepPayload,
} from "@/features/dataImport/dataImportTypes";

const DRAFT_DELAY_MS: Record<MappingStep, number> = {
    municipalities: 1500,
    questions: 1500,
    responses: 300,
};

type CurrentImport = {
    importId: string;
    columns: ImportColumnSummary[];
};

type PendingDraft = {
    importId: string;
    step: MappingStep;
    payload: MappingStepPayload;
    timer: number;
};

export function useDataImportMapping(
    onError: (message: string | null) => void,
) {
    const { t } = useTranslation();

    const [draft, setDraft] = useState<MappingDraft>(EMPTY_DRAFT);
    const [state, setState] = useState<DataImportMappingState | null>(null);
    const [failedStep, setFailedStep] = useState<MappingStep | null>(null);
    const [saving, setSaving] = useState<boolean>(false);

    const current = useRef<CurrentImport | null>(null);
    const pending = useRef<PendingDraft | null>(null);
    const queue = useRef<Promise<unknown>>(Promise.resolve());

    // Pour que les envois se fassent l'un aprés l'autre eviter que 2 envoie se grillent la priorité
    const enqueue = useCallback(<T>(request: () => Promise<T>): Promise<T> => {
        const result = queue.current.then(request);
        queue.current = result.catch(() => undefined);
        return result;
    }, []);

    const cancelPendingSave = useCallback(() => {
        window.clearTimeout(pending.current?.timer);
        pending.current = null;
    }, []);

    const flushDraft = useCallback(() => {
        const next = pending.current;
        if (!next) return;

        cancelPendingSave();

        enqueue(() =>
            saveDataImportMappingStep({
                importId: next.importId,
                step: next.step,
                payload: next.payload,
                validate: false,
            }),
        )
            .then((json) => {
                if (
                    current.current?.importId === next.importId &&
                    !pending.current
                ) {
                    setState(json.data);
                }
            })
            .catch((err: any) => {
                console.log(err);
                if (current.current?.importId === next.importId) {
                    onError(err.message || null);
                }
            });
    }, [cancelPendingSave, enqueue, onError]);

    // Quand on demonte le composant faut sauvegarder
    useEffect(() => () => flushDraft(), [flushDraft]);

    const reset = () => {
        flushDraft();
        current.current = null;
        setDraft(EMPTY_DRAFT);
        setState(null);
        setFailedStep(null);
    };

    const load = async (importId: string, columns: ImportColumnSummary[]) => {
        flushDraft();
        const json = await enqueue(() => fetchDataImportMapping(importId));

        if (!json.success) {
            throw new Error(json.detail || t("common.error"));
        }

        current.current = { importId: importId, columns: columns };

        setDraft(buildDraft(json.data.mapping, columns));
        setState(json.data);
        setFailedStep(null);

        return json.data.mapping.validated_steps;
    };

    const refresh = async () => {
        const target = current.current;
        if (!target) {
            return;
        }

        flushDraft();
        const json = await enqueue(() =>
            fetchDataImportMapping(target.importId),
        );

        if (current.current === target) setState(json.data);
    };

    const updateStep = (step: MappingStep, changes: Partial<MappingDraft>) => {
        const target = current.current;
        if (!target) return;

        const nextDraft = { ...draft, ...changes };

        setDraft(nextDraft);
        setFailedStep(null);
        setState((value) => value && invalidateFrom(value, step));

        if (pending.current && pending.current.step !== step) flushDraft();

        cancelPendingSave();

        pending.current = {
            importId: target.importId,
            step: step,
            payload: buildStepPayload(step, nextDraft, target.columns),
            timer: window.setTimeout(flushDraft, DRAFT_DELAY_MS[step]),
        };
    };

    const validateStep = async (step: MappingStep): Promise<boolean> => {
        const target = current.current;
        if (!target || saving) return false;

        if (state?.mapping.validated_steps.includes(step)) return true;

        if (pending.current?.step === step) cancelPendingSave();
        else flushDraft();

        setSaving(true);
        onError(null);

        try {
            const json = await enqueue(() =>
                saveDataImportMappingStep({
                    importId: target.importId,
                    step: step,
                    payload: buildStepPayload(step, draft, target.columns),
                    validate: true,
                }),
            );
            // Import changé, ou étape modifiée pendant la requête
            if (current.current !== target || pending.current) return false;

            setState(json.data);
            setFailedStep(json.success ? null : step);

            return json.success;
        } catch (err: any) {
            console.error(err);
            onError(err?.message || t("common.error"));
            return false;
        } finally {
            setSaving(false);
        }
    };

    const getErrors = (step: MappingStep): MappingIssue[] =>
        failedStep === step
            ? (state?.errors ?? []).filter((issue) => issue.step === step)
            : [];

    const getWarnings = (step: MappingStep): MappingIssue[] =>
        (state?.warnings ?? []).filter((issue) => issue.step === step);

    return {
        draft,
        state,
        saving,
        validatedSteps: state?.mapping.validated_steps ?? [],
        load,
        refresh,
        reset,
        cancelPendingSave,
        updateStep,
        validateStep,
        getErrors,
        getWarnings,
    };
}

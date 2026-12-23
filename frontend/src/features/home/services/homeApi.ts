import { apiFetch } from "@/shared/apiFetch";

export type SurveyBrief = { uid: number; year: number; project_uid: number };

export type ProjectBrief = { uid: number; name: string };

export type QuestionItem = {
    uid: number;
    label: string; // libellé canonique
    text: string; // texte localisé (ou label si le texte est absent côté serveur)
};

export type QuestionList = {
    items: QuestionItem[];
    count?: number;
};

export type ThemeConfig = Record<string, string>;

export type HomeBootstrap = {
    message: string;
    surveys: SurveyBrief[];
    projects: ProjectBrief[];
    stats?: { surveys: number };
    globals: QuestionList;
    themeConfig?: ThemeConfig;
};

export const homeApi = {
    getBootstrap: (signal?: AbortSignal, lang?: string) =>
        apiFetch<HomeBootstrap>("home/bootstrap", {
            method: "GET",
            signal,
            headers: {
                "Accept-Language": lang ?? "en",
            },
        }),
};

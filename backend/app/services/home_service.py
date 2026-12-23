from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.question_repo import list_global_questions, normalize_lang
from app.repositories.survey_repo import list_projects_brief, list_surveys_uid_year
from app.schemas.questions import (
    HomeBootstrap,
    ProjectBrief,
    QuestionItem,
    QuestionList,
    SurveyBrief,
)
from app.services.config_service import load_effective_config


async def get_home_bootstrap(
    db: AsyncSession, accept_language: str | None
) -> HomeBootstrap:
    lang = normalize_lang(accept_language)
    # surveys
    rows = await list_surveys_uid_year(db)
    surveys = [
        SurveyBrief(uid=uid, year=year, project_uid=project)
        for (uid, year, project) in rows
    ]

    projects = [
        ProjectBrief(uid=uid, name=name)
        for (uid, name) in await list_projects_brief(db)
    ]

    # global questions: (uid, label, text)
    g_rows = await list_global_questions(db, lang)
    globals_list = [
        QuestionItem(uid=uid, label=label, text=text) for (uid, label, text) in g_rows
    ]

    config = await load_effective_config(db)

    return HomeBootstrap(
        message="Home bootstrap OK",
        surveys=surveys,
        projects=projects,
        globals=QuestionList(items=globals_list),
        themeConfig=config,
    )

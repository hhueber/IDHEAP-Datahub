"""Pydantic schemas exposed by the API.

Conventions:
- Precise types (Optional, List, Dict, etc.)
"""

from pydantic import BaseModel

from app.schemas.theme_config import ThemeConfig


class QuestionItem(BaseModel):
    uid: int
    label: str
    text: str


class QuestionList(BaseModel):
    items: list[QuestionItem]


class ProjectBrief(BaseModel):
    uid: int
    name: str


class SurveyBrief(BaseModel):
    uid: int
    year: int
    project_uid: int


class HomeBootstrap(BaseModel):
    """Initial payload returned by the API for the home page."""

    message: str
    surveys: list[SurveyBrief]
    projects: list[ProjectBrief]
    globals: QuestionList
    themeConfig: ThemeConfig

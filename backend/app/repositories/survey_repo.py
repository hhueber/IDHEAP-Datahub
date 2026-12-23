from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.metadata import Metadata
from app.models.project import Project
from app.models.survey import Survey


async def list_surveys_uid_year(db: AsyncSession) -> Sequence[tuple[int, int, int]]:
    """Returns [(uid, year), ...] sorted by year."""
    stmt = select(Survey.uid, Survey.year, Survey.project_uid).order_by(
        Survey.year.asc()
    )
    res = await db.execute(stmt)
    return res.all()


async def list_projects_brief(db: AsyncSession) -> Sequence[tuple[int, str]]:
    stmt = (
        select(Project.uid, Metadata.name)
        .join(Metadata, Metadata.project_uid == Project.uid)
        .order_by(Metadata.name.asc())
    )

    res = await db.execute(stmt)
    return res.all()


async def count_surveys(db: AsyncSession) -> int:
    stmt = select(func.count(Survey.uid))
    res = await db.execute(stmt)
    return int(res.scalar_one())

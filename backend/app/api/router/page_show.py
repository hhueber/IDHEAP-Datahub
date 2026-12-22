from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.permissions import require_permission
from app.config.roles import PermissionLevel, PermissionScope
from app.db import get_db
from app.models.metadata import Metadata
from app.repositories.page_show_children_repo import (
    enrich_children_display_names,
    get_children_paginated,
)
from app.repositories.page_show_repo import get_by_uid
from app.schemas.page_all import EntityEnum, PageAllLangEnum
from app.schemas.page_show import (
    ShowChildrenResponse,
    ShowInsightsResponse,
    ShowResponse,
)
from app.services.page_show_insight_service import build_insights
from app.services.page_show_meta import get_meta_for_entity
from app.services.page_show_relation_display_service import (
    enrich_show_relation_display_names,
)
from app.services.page_show_service import serialize_columns

router = APIRouter()


@router.get("/{entity}/{uid}", response_model=ShowResponse)
async def show_entity(
    entity: EntityEnum,
    uid: int,
    lang: PageAllLangEnum = Query(PageAllLangEnum.fr),
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.READ)
    ),
):
    meta = get_meta_for_entity(entity.value)
    obj = await get_by_uid(db, entity=entity, uid=uid)

    if obj is None:
        return {"success": True, "detail": "None", "meta": meta, "data": None}

    exclude = set(meta.hide_keys) if meta else {"uid"}
    data = serialize_columns(obj, exclude=exclude)

    if entity == EntityEnum.project:
        data["name"] = await _metadata_name(db, project_uid=uid)

    data = await enrich_show_relation_display_names(
        db=db,
        data=data,
        lang=lang,
    )

    return {"success": True, "detail": "OK", "meta": meta, "data": data}


@router.get("/{entity}/{uid}/children/{child_key}", response_model=ShowChildrenResponse)
async def show_children(
    entity: EntityEnum,
    uid: int,
    child_key: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=100),
    lang: PageAllLangEnum = Query(PageAllLangEnum.fr),
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.READ)
    ),
):
    meta = get_meta_for_entity(entity.value)
    if not meta or not meta.children:
        return {
            "success": True,
            "detail": "No children",
            "data": {
                "items": [],
                "total": 0,
                "page": page,
                "per_page": per_page,
                "pages": 0,
            },
        }

    child = next((c for c in meta.children if c.key == child_key), None)
    if not child:
        return {
            "success": False,
            "detail": f"Unknown child_key: {child_key}",
            "data": None,
        }

    child_entity = EntityEnum(child.entity)  # ex: "district"
    items, total = await get_children_paginated(
        db=db,
        child_entity=child_entity,
        child_meta=child,
        parent_uid=uid,
        page=page,
        per_page=per_page,
    )
    pages = (total + per_page - 1) // per_page if total else 0

    # on sérialise les colonnes
    serialized = [serialize_columns(x, exclude=set()) for x in items]
    serialized = await enrich_children_display_names(
        db=db,
        rows=serialized,
        lang=lang,
    )
    if child_entity == EntityEnum.survey:
        for row in serialized:
            row["name"] = await _metadata_name(db, survey_uid=row["uid"])

    return {
        "success": True,
        "detail": "OK",
        "data": {
            "items": serialized,
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": pages,
        },
    }


@router.get("/{entity}/{uid}/insights", response_model=ShowInsightsResponse)
async def show_entity_insights(
    entity: EntityEnum,
    uid: int,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(
        require_permission(PermissionScope.DATASET, PermissionLevel.READ)
    ),
):
    obj = await get_by_uid(db, entity=entity, uid=uid)

    if obj is None:
        return {
            "success": True,
            "detail": "None",
            "data": None,
        }

    insights = await build_insights(entity, obj, db)

    return {
        "success": True,
        "detail": "OK",
        "data": insights,
    }


async def _metadata_name(
    db: AsyncSession, *, project_uid: int | None = None, survey_uid: int | None = None
):
    col = Metadata.project_uid if project_uid is not None else Metadata.survey_uid
    uid = project_uid if project_uid is not None else survey_uid
    return (
        await db.execute(select(Metadata.name).where(col == uid))
    ).scalar_one_or_none()

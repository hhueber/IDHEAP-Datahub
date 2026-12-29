import json
from collections import Counter
from typing import Any

import pandas as pd
from fastapi import HTTPException

from app.schemas.data_import import STEP_ORDER, DataImportStepEnum
from app.services.data_import.data_import_storage_service import (
    get_import_dir,
    read_analysis,
    read_frame,
    read_mapping,
    write_mapping,
)

TEXT_ROLES = ("text_de", "text_fr", "text_it", "text_en", "text_rm")


def clean_value(value: Any) -> str:
    if value is None or pd.isna(value):
        return ""
    return str(value).strip()


def parse_ofs(value: Any) -> str | None:
    text = clean_value(value)
    if not text:
        return None
    try:
        number = float(text)
    except ValueError:
        return None
    if not number.is_integer():
        return None
    return str(int(number))


def column_values(df: pd.DataFrame, index: int) -> pd.Series:
    return df.iloc[:, index].map(clean_value)


def invalidate_from(mapping: dict[str, Any], step: DataImportStepEnum) -> None:
    limit = STEP_ORDER.index(step)
    mapping["validated_steps"] = [
        s
        for s in mapping.get("validated_steps", [])
        if STEP_ORDER.index(DataImportStepEnum(s)) < limit
    ]


def previous_steps_validated(mapping: dict[str, Any], step: DataImportStepEnum) -> bool:
    validated = set(mapping.get("validated_steps", []))
    return all(s.value in validated for s in STEP_ORDER[: STEP_ORDER.index(step)])


def mark_step_validated(mapping: dict[str, any], step: DataImportStepEnum) -> None:
    if step.value not in mapping["validated_steps"]:
        mapping["validated_steps"].append(step.value)


def _reconcile_ref(ref: dict[str, Any], names: dict[str, int]) -> dict[str, Any] | None:
    index = names.get(ref["name"])
    if index is None:
        return None
    return {**ref, "index": index}


def _reconcile_refs(
    refs: list[dict[str, Any]], names: dict[str, int]
) -> tuple[list[dict[str, Any]], bool]:
    kept: list[dict[str, Any]] = []
    for ref in refs:
        reconcilied = _reconcile_ref(ref, names)
        if reconcilied is not None:
            kept.append(reconcilied)
    return kept, len(kept) < len(refs)


def reconcile_mapping(
    mapping: dict[str, Any], analysis: dict[str, Any]
) -> dict[str, Any]:
    names = {
        str(c["original_name"]): int(c["index"])
        for c in analysis.get("columns_summary") or []
    }
    broken: list[DataImportStepEnum] = []

    muni = mapping.get("municipalities")
    if muni and muni.get("column") is not None:
        muni["column"] = _reconcile_ref(muni["column"], names)
        if muni["column"] is None:
            broken.append(DataImportStepEnum.municipalities)

    questions = mapping.get("questions")
    if questions:
        questions["roles"], lost = _reconcile_refs(questions.get("roles", []), names)
        if lost:
            broken.append(DataImportStepEnum.questions)

    responses = mapping.get("responses")
    if responses:
        for key in ("ignored_columns", "columns"):
            responses[key], lost = _reconcile_refs(responses[key], names)
            if lost:
                broken.append(DataImportStepEnum.responses)

    if broken:
        invalidate_from(mapping, min(broken, key=STEP_ORDER.index))

    return mapping


def get_role_index(mapping: dict[str, Any]) -> dict[str, int]:
    roles = (mapping.get("questions") or {}).get("roles", [])
    return {r["role"]: int(r["index"]) for r in roles if r.get("role")}


def build_codebook(
    df: pd.DataFrame, role_index: dict[str, int]
) -> tuple[dict[str, Any], list[str]]:
    if "code" not in role_index:
        return {}, []

    codes = column_values(df, role_index["code"])
    codebook: dict[str, dict[str, Any]] = {}
    duplicates: set[str] = set()

    for position in codes.index[codes != ""]:
        row = df.index.get_loc(position)
        code = codes.at[position]

        if code in codebook:
            duplicates.add(code)
            continue

        entry: dict[str, Any] = {"code": code}
        for role in ("label", *TEXT_ROLES):
            index = role_index.get(role)
            entry[role] = clean_value(df.iat[row, index]) if index is not None else ""

        fallback = next((entry[r] for r in TEXT_ROLES if entry[r]), "")
        entry["resolved_label"] = entry["label"] or fallback or code
        entry["label_source"] = (
            "label" if entry["label"] else "translation" if fallback else "code"
        )
        codebook[code] = entry

    return codebook, sorted(duplicates)


def _issue(
    step: DataImportStepEnum, issue_code: str, values: list[str] | None = None
) -> dict[str, Any]:
    return {
        "step": step.value,
        "issue_code": issue_code,
        "message_key": f"dataImport.mapping.{step.value}.{issue_code}",
        "values": values or [],
    }


def compute_state(
    mapping: dict[str, Any], analysis: dict[str, Any], df: pd.DataFrame
) -> dict[str, Any]:
    errors: list[dict[str, Any]] = []
    warnings: list[dict[str, Any]] = []
    columns = analysis.get("columns_summary") or []
    S = DataImportStepEnum

    # Municipalities
    muni_ref = (mapping.get("municipalities") or {}).get("column")
    if muni_ref is None:
        errors.append(_issue(S.municipalities, "missing_column"))
    elif not column_values(df, muni_ref["index"]).map(parse_ofs).notna().any():
        errors.append(_issue(S.municipalities, "no_valid_ofs"))

    # Question
    roles = (mapping.get("questions") or {}).get("roles", [])
    role_counts = Counter(r.get("role") for r in roles if r.get("role"))
    if muni_ref and any(
        int(r["index"]) == int(muni_ref["index"]) for r in roles if r.get("role")
    ):
        errors.append(_issue(S.questions, "municipality_column_has_role"))
    unchosen = [r["name"] for r in roles if not r.get("role")]
    if unchosen:
        errors.append(_issue(S.questions, "unchosen_role", unchosen))
    duplicated_roles = [role for role, n in role_counts.items() if n > 1]
    if duplicated_roles:
        errors.append(_issue(S.questions, "duplicate_role", duplicated_roles))
    missing_roles = [role for role in ("code", "label") if role not in role_counts]
    if missing_roles:
        errors.append(_issue(S.questions, "missing_role", missing_roles))

    codebook, duplicate_code = build_codebook(df, get_role_index(mapping))
    if duplicate_code:
        errors.append(_issue(S.questions, "duplicate_codes", duplicate_code))
    without_text = [c for c, e in codebook.items() if e["label_source"] == "code"]
    if without_text:
        warnings.append(_issue(S.questions, "question_without_text", without_text))

    # Response
    excluded = {int(r["index"]) for r in roles}
    if muni_ref:
        excluded.add(int(muni_ref["index"]))

    responses = mapping.get("responses") or {}
    ignored_index = {int(c["index"]) for c in responses.get("ignored_columns", [])}
    ignored_codes = set(responses.get("ignored_question_codes", []))

    response_column: list[dict[str, Any]] = []
    candidate_names: set[str] = set()

    for column in columns:
        index = int(column["index"])
        if index in excluded:
            continue
        name = str(column["original_name"]).strip()
        candidate_names.add(name)

        if index in ignored_index:
            status = "ignored"
        elif name in codebook:
            status = "linked"
        else:
            status = "unlinked"

        response_column.append(
            {"index": index, "name": column["original_name"], "status": status}
        )

    unlinked = [c["name"] for c in response_column if c["status"] == "unlinked"]
    if unlinked:
        errors.append(_issue(S.responses, "unlinked_columns", unlinked))

    question_without_responses = [
        code
        for code in codebook
        if code not in candidate_names and code not in ignored_codes
    ]
    if question_without_responses:
        errors.append(
            _issue(
                S.responses, "questions_without_responses", question_without_responses
            )
        )

    if codebook and not any(c["status"] == "linked" for c in response_column):
        errors.append(_issue(S.responses, "no_linked_columns"))

    return {
        "errors": errors,
        "warnings": warnings,
        "response_columns": response_column,
        "questions_without_responses": question_without_responses,
    }


def _load(import_id: str):
    import_dir = get_import_dir(import_id)
    analysis = read_analysis(import_dir)
    df = read_frame(import_dir)
    before = read_mapping(import_dir)
    mapping = reconcile_mapping(json.loads(json.dumps(before)), analysis)
    if mapping != before:
        write_mapping(import_dir, mapping)

    return import_dir, analysis, df, mapping


async def get_mapping_state(import_id: str) -> dict[str, Any]:
    _, analysis, df, mapping = _load(import_id)
    return {"mapping": mapping, **compute_state(mapping, analysis, df)}


def _check_refs(data: dict[str, Any], analysis: dict[str, Any]) -> None:
    by_index = {
        int(c["index"]): str(c["original_name"])
        for c in analysis.get("columns_summary") or []
    }

    refs = [
        *data.get("roles", []),
        *data.get("columns", []),
        *data.get("ignored_columns", []),
    ]
    if data.get("column"):
        refs.append(data["column"])

    for ref in refs:
        if by_index.get(ref["index"]) != ref["name"]:
            raise HTTPException(400, f"Unknown column {ref['index']}:{ref['name']}")


async def save_mapping_step(
    import_id: str, step: DataImportStepEnum, payload: Any
) -> tuple[dict[str, Any], bool]:
    import_dir, analysis, df, mapping = _load(import_id)

    data = payload.model_dump(mode="json", exclude={"validate_step"})
    _check_refs(data, analysis)

    mapping[step.value] = data
    invalidate_from(mapping, step)

    state = compute_state(mapping, analysis, df)
    validated = False

    if payload.validate_step:
        step_erors = [e for e in state["errors"] if e["step"] == step.value]
        if not previous_steps_validated(mapping, step):
            state["errors"].append(_issue(step, "previous_step_not_validated"))
        elif not step_erors:
            mark_step_validated(mapping, step)
            validated = True

    write_mapping(import_dir, mapping)
    return {"mapping": mapping, **state}, validated


def validate_metadata_step(import_id: str) -> None:
    import_dir = get_import_dir(import_id)
    mapping = read_mapping(import_dir)
    mark_step_validated(mapping, DataImportStepEnum.metadata)
    write_mapping(import_dir, mapping)

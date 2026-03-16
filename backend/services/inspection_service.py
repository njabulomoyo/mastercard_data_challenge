from __future__ import annotations

from pathlib import Path
from typing import Literal, TypedDict

from fastapi import HTTPException, status

from config import UPLOADS_DIR

FileKind = Literal["csv", "excel"]


class InspectionResult(TypedDict, total=False):
    filename: str
    kind: FileKind
    needs_sheet_selection: bool
    sheet_names: list[str]


def _resolve_uploaded_file(filename: str) -> Path:
    if not filename or filename.strip() == "":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="filename is required",
        )

    # Prevent path traversal (only allow basename lookups inside UPLOADS_DIR)
    safe_name = Path(filename).name
    path = (UPLOADS_DIR / safe_name).resolve()
    uploads_root = UPLOADS_DIR.resolve()
    if uploads_root not in path.parents and path != uploads_root:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid filename",
        )

    if not path.exists() or not path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Uploaded file not found",
        )

    return path


def _detect_kind(path: Path) -> FileKind:
    suffix = path.suffix.lower()
    if suffix == ".csv":
        return "csv"
    if suffix in {".xls", ".xlsx"}:
        return "excel"
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Unsupported file type for inspection. Only CSV and Excel are supported.",
    )


def _excel_sheet_names(path: Path) -> list[str]:
    suffix = path.suffix.lower()
    try:
        if suffix == ".xlsx":
            from openpyxl import load_workbook

            wb = load_workbook(filename=str(path), read_only=True, data_only=True)
            return list(wb.sheetnames)

        # .xls
        import xlrd

        book = xlrd.open_workbook(str(path), on_demand=True)
        return list(book.sheet_names())
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to read Excel file. File may be corrupted or password-protected.",
        )


def inspect_uploaded_file(filename: str) -> InspectionResult:
    path = _resolve_uploaded_file(filename)
    kind = _detect_kind(path)

    if kind == "csv":
        return InspectionResult(
            filename=path.name,
            kind="csv",
            needs_sheet_selection=False,
        )

    sheet_names = _excel_sheet_names(path)
    return InspectionResult(
        filename=path.name,
        kind="excel",
        sheet_names=sheet_names,
        needs_sheet_selection=len(sheet_names) > 1,
    )


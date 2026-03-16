from pathlib import Path
from typing import Literal, TypedDict

from fastapi import HTTPException, UploadFile, status

from config import (
  ALLOWED_UPLOAD_CONTENT_TYPES,
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_UPLOAD_SIZE_BYTES,
  UPLOADS_DIR,
)

UploadKind = Literal["csv", "excel"]


class UploadMetadata(TypedDict):
  filename: str
  size_bytes: int
  content_type: str
  kind: UploadKind
  saved_path: str


DEFAULT_CONTENT_TYPE_TO_KIND: dict[str, UploadKind] = {
  "text/csv": "csv",
  "application/vnd.ms-excel": "excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "excel",
}

DEFAULT_EXTENSION_TO_KIND: dict[str, UploadKind] = {
  ".csv": "csv",
  ".xls": "excel",
  ".xlsx": "excel",
}


def _get_uploads_dir() -> Path:
  uploads_dir = UPLOADS_DIR
  uploads_dir.mkdir(parents=True, exist_ok=True)
  return uploads_dir


def _infer_kind(filename: str, content_type: str | None) -> UploadKind:
  if content_type and content_type in ALLOWED_UPLOAD_CONTENT_TYPES:
    return DEFAULT_CONTENT_TYPE_TO_KIND.get(content_type, "excel")

  suffix = Path(filename).suffix.lower()
  if suffix in ALLOWED_UPLOAD_EXTENSIONS:
    return DEFAULT_EXTENSION_TO_KIND.get(suffix, "excel")

  raise HTTPException(
    status_code=status.HTTP_400_BAD_REQUEST,
    detail="Unsupported file type. Only CSV and Excel files are allowed.",
  )


async def handle_upload(file: UploadFile) -> UploadMetadata:
  if not file.filename:
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail="Filename is required.",
    )

  kind = _infer_kind(file.filename, file.content_type)

  uploads_dir = _get_uploads_dir()
  target_path = uploads_dir / file.filename

  size = 0
  chunk_size = 1024 * 1024

  try:
    with target_path.open("wb") as buffer:
      while True:
        chunk = await file.read(chunk_size)
        if not chunk:
          break
        size += len(chunk)
        if size > MAX_UPLOAD_SIZE_BYTES:
          target_path.unlink(missing_ok=True)
          raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File is too large. Max allowed size is {MAX_UPLOAD_SIZE_BYTES} bytes.",
          )
        buffer.write(chunk)
  except HTTPException:
    raise
  except Exception:
    target_path.unlink(missing_ok=True)
    raise HTTPException(
      status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
      detail="Failed to save uploaded file.",
    )
  finally:
    await file.close()

  return UploadMetadata(
    filename=file.filename,
    size_bytes=size,
    content_type=file.content_type or "",
    kind=kind,
    saved_path=str(target_path),
  )


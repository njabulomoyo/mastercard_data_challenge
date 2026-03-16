import os
from pathlib import Path


def _parse_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        return int(raw)
    except ValueError:
        return default


def _parse_csv_set(name: str, default: set[str]) -> set[str]:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return {item.strip() for item in raw.split(",") if item.strip()}


BASE_DIR = Path(__file__).resolve().parent

# Where to store uploaded files (absolute path recommended).
UPLOADS_DIR = Path(os.getenv("UPLOADS_DIR", str(BASE_DIR / "uploads"))).resolve()

# Maximum upload size in bytes (default 10MB).
MAX_UPLOAD_SIZE_BYTES = _parse_int("MAX_UPLOAD_SIZE_BYTES", 10 * 1024 * 1024)

# Allowed extensions and content-types can be overridden via env.
ALLOWED_UPLOAD_EXTENSIONS = _parse_csv_set(
    "ALLOWED_UPLOAD_EXTENSIONS", {".csv", ".xls", ".xlsx"}
)
ALLOWED_UPLOAD_CONTENT_TYPES = _parse_csv_set(
    "ALLOWED_UPLOAD_CONTENT_TYPES",
    {
        "text/csv",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
)


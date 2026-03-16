from fastapi import FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from services.inspection_service import InspectionResult, inspect_uploaded_file
from services.upload_service import UploadMetadata, handle_upload

app = FastAPI(title="Fullstack Scaffold API")

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "message": "Backend is healthy"}


@app.get("/")
async def root():
    return {"message": "API is running"}


@app.post("/upload", response_model=UploadMetadata, status_code=status.HTTP_201_CREATED)
async def upload_file(file: UploadFile = File(...)):
    if file.content_type is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing Content-Type for uploaded file.",
        )

    metadata = await handle_upload(file)
    return JSONResponse(status_code=status.HTTP_201_CREATED, content=metadata)


@app.get("/inspect", response_model=InspectionResult)
async def inspect_file(filename: str):
    return inspect_uploaded_file(filename)


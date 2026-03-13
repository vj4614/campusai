from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from supabase import Client
from database import get_supabase
from auth_middleware import get_current_user
from models.schemas import FileResponse, FileUploadResponse, SearchResponse, SearchResult
from services.claude_service import classify_file
from services.storage_service import upload_file_to_storage, delete_file_from_storage
import uuid
from typing import Optional

router = APIRouter()

ALLOWED_MIME_TYPES = {
    "application/pdf",
    "image/jpeg", "image/jpg", "image/png", "image/webp", "image/heic",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


@router.post("/upload", response_model=FileUploadResponse)
async def upload_file(
    file: UploadFile = File(...),
    subject_override: Optional[str] = Form(None),  # optional: user overrides subject
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Upload a file → extract text → classify with Claude → store → return result.
    The mobile app shows the classification result for user confirmation before saving deadlines.
    """
    if file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=400, detail=f"File type not supported: {file.content_type}")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File exceeds 10MB limit")

    # Fetch user's subjects for context
    subjects_resp = supabase.table("subjects").select("code,name,short_name").eq("user_id", current_user["id"]).execute()
    subject_list = subjects_resp.data or []

    # Run Claude classification
    classification = await classify_file(
        file_bytes=file_bytes,
        filename=file.filename or "unknown",
        mime_type=file.content_type,
        subject_list=subject_list,
    )

    # Override subject if provided by user
    if subject_override:
        classification.subject_code = subject_override
        # Look up subject name
        for s in subject_list:
            if s["code"] == subject_override:
                classification.subject_name = s["name"]
                break

    # Find subject_id from code
    subject_id = None
    if classification.subject_code != "UNKNOWN":
        sub_resp = supabase.table("subjects").select("id").eq("user_id", current_user["id"]).eq("code", classification.subject_code).single().execute()
        if sub_resp.data:
            subject_id = sub_resp.data["id"]

    # Build storage path: {user_id}/{subject_code}/{file_type}/{uuid}_{filename}
    file_id = str(uuid.uuid4())
    safe_filename = file.filename.replace(" ", "_") if file.filename else "file"
    storage_path = f"{current_user['id']}/{classification.subject_code}/{classification.file_type}/{file_id}_{safe_filename}"

    # Upload to Supabase Storage
    storage_url = await upload_file_to_storage(
        supabase=supabase,
        file_bytes=file_bytes,
        storage_path=storage_path,
        mime_type=file.content_type,
    )

    # Save file record to DB
    file_record = {
        "id": file_id,
        "user_id": current_user["id"],
        "subject_id": subject_id,
        "subject_code": classification.subject_code if classification.subject_code != "UNKNOWN" else None,
        "original_name": file.filename or "unknown",
        "display_name": classification.suggested_filename,
        "file_type": classification.file_type,
        "mime_type": file.content_type,
        "storage_path": storage_path,
        "file_size_bytes": len(file_bytes),
        "summary": classification.summary,
        "confidence": classification.confidence,
        "needs_review": classification.confidence < 0.6,
    }

    db_result = supabase.table("files").insert(file_record).execute()
    if not db_result.data:
        raise HTTPException(status_code=500, detail="Failed to save file record")

    saved_file = db_result.data[0]

    # Save deadlines if any detected
    deadlines_created = 0
    for dl in classification.deadlines:
        if dl.get("date"):
            supabase.table("deadlines").insert({
                "user_id": current_user["id"],
                "file_id": file_id,
                "subject_id": subject_id,
                "subject_code": classification.subject_code if classification.subject_code != "UNKNOWN" else None,
                "label": dl.get("label", f"{classification.subject_code} deadline"),
                "due_date": dl["date"],
                "due_time": dl.get("time", "23:59:00"),
            }).execute()
            deadlines_created += 1

    return FileUploadResponse(
        file=FileResponse(**saved_file),
        classification=classification,
        deadlines_created=deadlines_created,
    )


@router.get("/", response_model=list[FileResponse])
async def list_files(
    subject_id: Optional[str] = None,
    subject_code: Optional[str] = None,
    file_type: Optional[str] = None,
    needs_review: Optional[bool] = None,
    limit: int = 50,
    offset: int = 0,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    query = (
        supabase.table("files")
        .select("*")
        .eq("user_id", current_user["id"])
        .order("created_at", desc=True)
        .limit(limit)
        .offset(offset)
    )
    if subject_id:
        query = query.eq("subject_id", subject_id)
    if subject_code:
        query = query.eq("subject_code", subject_code)
    if file_type:
        query = query.eq("file_type", file_type)
    if needs_review is not None:
        query = query.eq("needs_review", needs_review)

    result = query.execute()
    return result.data or []


@router.get("/recent")
async def recent_files(
    limit: int = 10,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    result = (
        supabase.table("files")
        .select("id,display_name,subject_code,file_type,summary,created_at")
        .eq("user_id", current_user["id"])
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
    )
    return result.data or []


@router.get("/search", response_model=SearchResponse)
async def search_files(
    q: str,
    subject_code: Optional[str] = None,
    file_type: Optional[str] = None,
    limit: int = 20,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Full-text search across file names, summaries, and extracted text."""
    # Use Postgres full-text search via RPC
    rpc_params = {
        "search_query": q,
        "p_user_id": current_user["id"],
        "p_subject_code": subject_code,
        "p_file_type": file_type,
        "p_limit": limit,
    }
    try:
        result = supabase.rpc("search_files", rpc_params).execute()
        files = result.data or []
    except Exception:
        # Fallback: simple ilike search if RPC not set up
        query = (
            supabase.table("files")
            .select("id,display_name,subject_code,file_type,summary,created_at")
            .eq("user_id", current_user["id"])
            .or_(f"display_name.ilike.%{q}%,summary.ilike.%{q}%")
            .limit(limit)
        )
        if subject_code:
            query = query.eq("subject_code", subject_code)
        if file_type:
            query = query.eq("file_type", file_type)
        result = query.execute()
        files = result.data or []

    return SearchResponse(
        results=[SearchResult(**f, snippet=f.get("summary", "")) for f in files],
        total=len(files),
    )


@router.get("/{file_id}/download-url")
async def get_download_url(
    file_id: str,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Get a signed download URL for a file (valid 1 hour)."""
    file_resp = supabase.table("files").select("storage_path").eq("id", file_id).eq("user_id", current_user["id"]).single().execute()
    if not file_resp.data:
        raise HTTPException(status_code=404, detail="File not found")

    storage_path = file_resp.data["storage_path"]
    signed = supabase.storage.from_("campusai-files").create_signed_url(storage_path, 3600)
    return {"url": signed["signedURL"], "expires_in": 3600}


@router.patch("/{file_id}/assign")
async def assign_file_to_subject(
    file_id: str,
    subject_code: str,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Manually assign a file to a subject (used from review queue)."""
    sub = supabase.table("subjects").select("id").eq("user_id", current_user["id"]).eq("code", subject_code).single().execute()
    subject_id = sub.data["id"] if sub.data else None

    supabase.table("files").update({
        "subject_code": subject_code,
        "subject_id": subject_id,
        "needs_review": False,
    }).eq("id", file_id).eq("user_id", current_user["id"]).execute()

    return {"message": "File assigned"}


@router.delete("/{file_id}")
async def delete_file(
    file_id: str,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    file_resp = supabase.table("files").select("storage_path").eq("id", file_id).eq("user_id", current_user["id"]).single().execute()
    if not file_resp.data:
        raise HTTPException(status_code=404, detail="File not found")

    # Delete from storage
    await delete_file_from_storage(supabase, file_resp.data["storage_path"])

    # Delete DB record
    supabase.table("files").delete().eq("id", file_id).execute()
    return {"message": "File deleted"}

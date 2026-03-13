from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from supabase import Client
from database import get_supabase
from auth_middleware import get_current_user
from models.schemas import (
    SubjectCreate, SubjectUpdate, Subject,
    SubjectListResponse, TimetableParseResponse
)
from services.claude_service import parse_timetable
import io

router = APIRouter()


@router.get("/", response_model=SubjectListResponse)
async def list_subjects(
    semester: int = None,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    query = supabase.table("subjects").select("*").eq("user_id", current_user["id"]).order("name")
    if semester:
        query = query.eq("semester", semester)
    result = query.execute()
    return SubjectListResponse(subjects=result.data or [])


@router.post("/", response_model=Subject)
async def create_subject(
    body: SubjectCreate,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    data = {**body.model_dump(), "user_id": current_user["id"]}
    result = supabase.table("subjects").insert(data).execute()
    if not result.data:
        raise HTTPException(status_code=400, detail="Failed to create subject")
    return result.data[0]


@router.put("/{subject_id}", response_model=Subject)
async def update_subject(
    subject_id: str,
    body: SubjectUpdate,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    update_data = {k: v for k, v in body.model_dump().items() if v is not None}
    result = (
        supabase.table("subjects")
        .update(update_data)
        .eq("id", subject_id)
        .eq("user_id", current_user["id"])
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Subject not found")
    return result.data[0]


@router.delete("/{subject_id}")
async def delete_subject(
    subject_id: str,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    supabase.table("subjects").delete().eq("id", subject_id).eq("user_id", current_user["id"]).execute()
    return {"message": "Subject deleted"}


@router.post("/parse-timetable", response_model=TimetableParseResponse)
async def parse_timetable_upload(
    file: UploadFile = File(...),
    semester: int = 1,
    current_user: dict = Depends(get_current_user),
):
    """
    Upload a timetable PDF/image and extract subjects using Claude.
    """
    if not file.content_type:
        raise HTTPException(status_code=400, detail="Invalid file")

    supported = ["application/pdf", "image/jpeg", "image/png", "image/jpg", "text/plain"]
    if file.content_type not in supported:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {file.content_type}")

    file_bytes = await file.read()
    result = await parse_timetable(file_bytes, file.content_type, semester)
    return result


@router.post("/bulk-create")
async def bulk_create_subjects(
    subjects: list[SubjectCreate],
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Save subjects extracted from timetable after user confirms them."""
    data = [{**s.model_dump(), "user_id": current_user["id"]} for s in subjects]
    result = supabase.table("subjects").insert(data).execute()

    # Mark onboarding complete
    supabase.table("profiles").update({"onboarding_complete": True}).eq("id", current_user["id"]).execute()

    return {"created": len(result.data or []), "subjects": result.data}

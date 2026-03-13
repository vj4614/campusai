from fastapi import APIRouter, HTTPException, Depends
from supabase import Client
from database import get_supabase
from auth_middleware import get_current_user
from models.schemas import ProfileUpdate

router = APIRouter()


@router.get("/me")
async def get_profile(
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    result = supabase.table("profiles").select("*").eq("id", current_user["id"]).single().execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Profile not found")
    return result.data


@router.patch("/me")
async def update_profile(
    body: ProfileUpdate,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    update_data = {k: v for k, v in body.model_dump().items() if v is not None}
    result = (
        supabase.table("profiles")
        .update(update_data)
        .eq("id", current_user["id"])
        .execute()
    )
    return result.data[0] if result.data else {}


@router.get("/stats")
async def get_dashboard_stats(
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Returns aggregate stats for the dashboard home screen."""
    from datetime import date

    uid = current_user["id"]
    today = date.today().isoformat()

    subjects = supabase.table("subjects").select("id,name,short_name,color,file_count").eq("user_id", uid).execute()
    upcoming = supabase.table("deadlines").select("*").eq("user_id", uid).gte("due_date", today).eq("is_completed", False).order("due_date").limit(5).execute()
    recent_files = supabase.table("files").select("id,display_name,subject_code,file_type,created_at").eq("user_id", uid).order("created_at", desc=True).limit(6).execute()
    total_files = supabase.table("files").select("id", count="exact").eq("user_id", uid).execute()
    review_count = supabase.table("files").select("id", count="exact").eq("user_id", uid).eq("needs_review", True).execute()

    return {
        "subjects": subjects.data or [],
        "upcoming_deadlines": upcoming.data or [],
        "recent_files": recent_files.data or [],
        "total_files": total_files.count or 0,
        "review_needed": review_count.count or 0,
    }

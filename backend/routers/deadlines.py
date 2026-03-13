from fastapi import APIRouter, HTTPException, Depends
from supabase import Client
from database import get_supabase
from auth_middleware import get_current_user
from models.schemas import (
    DeadlineCreate, DeadlineUpdate, Deadline, DeadlineListResponse
)
from typing import Optional
from datetime import date

router = APIRouter()


@router.get("/", response_model=DeadlineListResponse)
async def list_deadlines(
    upcoming_only: bool = False,
    subject_code: Optional[str] = None,
    month: Optional[int] = None,
    year: Optional[int] = None,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    query = (
        supabase.table("deadlines")
        .select("*")
        .eq("user_id", current_user["id"])
        .order("due_date")
    )
    if upcoming_only:
        today = date.today().isoformat()
        query = query.gte("due_date", today).eq("is_completed", False)
    if subject_code:
        query = query.eq("subject_code", subject_code)
    if month and year:
        start = f"{year}-{month:02d}-01"
        end = f"{year}-{month:02d}-31"
        query = query.gte("due_date", start).lte("due_date", end)

    result = query.execute()
    return DeadlineListResponse(deadlines=result.data or [])


@router.post("/", response_model=Deadline)
async def create_deadline(
    body: DeadlineCreate,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    data = {
        **body.model_dump(),
        "user_id": current_user["id"],
        "is_manual": True,
        "due_date": body.due_date.isoformat(),
    }
    result = supabase.table("deadlines").insert(data).execute()
    if not result.data:
        raise HTTPException(status_code=400, detail="Failed to create deadline")
    return result.data[0]


@router.patch("/{deadline_id}", response_model=Deadline)
async def update_deadline(
    deadline_id: str,
    body: DeadlineUpdate,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    update_data = {k: v for k, v in body.model_dump().items() if v is not None}
    if "due_date" in update_data:
        update_data["due_date"] = update_data["due_date"].isoformat()
    result = (
        supabase.table("deadlines")
        .update(update_data)
        .eq("id", deadline_id)
        .eq("user_id", current_user["id"])
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Deadline not found")
    return result.data[0]


@router.delete("/{deadline_id}")
async def delete_deadline(
    deadline_id: str,
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    supabase.table("deadlines").delete().eq("id", deadline_id).eq("user_id", current_user["id"]).execute()
    return {"message": "Deadline deleted"}

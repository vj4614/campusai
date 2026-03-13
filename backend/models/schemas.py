from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, date, time
from enum import Enum


class FileTypeEnum(str, Enum):
    notes = "notes"
    assignment = "assignment"
    lab = "lab"
    question_paper = "question_paper"
    notice = "notice"
    other = "other"


# ─── Auth ────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    college: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    user_id: str
    email: str
    full_name: Optional[str]
    onboarding_complete: bool


# ─── Subjects ────────────────────────────────────────────────
class SubjectCreate(BaseModel):
    code: str
    name: str
    short_name: str
    color: str = "#7c5cfc"
    credits: Optional[int] = None
    slot_info: Optional[str] = None
    semester: int = 1


class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    short_name: Optional[str] = None
    color: Optional[str] = None


class Subject(BaseModel):
    id: str
    user_id: str
    semester: int
    code: str
    name: str
    short_name: str
    color: str
    credits: Optional[int]
    slot_info: Optional[str]
    file_count: int
    created_at: datetime


class SubjectListResponse(BaseModel):
    subjects: List[Subject]


# ─── Files ───────────────────────────────────────────────────
class FileResponse(BaseModel):
    id: str
    user_id: str
    subject_id: Optional[str]
    subject_code: Optional[str]
    original_name: str
    display_name: str
    file_type: FileTypeEnum
    mime_type: Optional[str]
    storage_path: str
    file_size_bytes: Optional[int]
    summary: Optional[str]
    confidence: float
    needs_review: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ClassificationResult(BaseModel):
    subject_code: str
    subject_name: Optional[str]
    file_type: FileTypeEnum
    confidence: float
    deadlines: List[dict]
    summary: str
    suggested_filename: str


class FileUploadResponse(BaseModel):
    file: FileResponse
    classification: ClassificationResult
    deadlines_created: int


# ─── Deadlines ───────────────────────────────────────────────
class DeadlineCreate(BaseModel):
    subject_id: Optional[str] = None
    subject_code: Optional[str] = None
    label: str
    due_date: date
    due_time: Optional[str] = "23:59:00"


class DeadlineUpdate(BaseModel):
    label: Optional[str] = None
    due_date: Optional[date] = None
    is_completed: Optional[bool] = None


class Deadline(BaseModel):
    id: str
    user_id: str
    file_id: Optional[str]
    subject_id: Optional[str]
    subject_code: Optional[str]
    label: str
    due_date: date
    due_time: Optional[str]
    is_completed: bool
    is_manual: bool
    created_at: datetime


class DeadlineListResponse(BaseModel):
    deadlines: List[Deadline]


# ─── Timetable ───────────────────────────────────────────────
class TimetableParseResponse(BaseModel):
    subjects: List[SubjectCreate]
    raw_text_preview: str


# ─── Search ──────────────────────────────────────────────────
class SearchResult(BaseModel):
    id: str
    display_name: str
    subject_code: Optional[str]
    file_type: FileTypeEnum
    summary: Optional[str]
    created_at: datetime
    snippet: Optional[str]


class SearchResponse(BaseModel):
    results: List[SearchResult]
    total: int


# ─── Profile ─────────────────────────────────────────────────
class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    college: Optional[str] = None
    current_semester: Optional[int] = None
    expo_push_token: Optional[str] = None

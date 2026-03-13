from supabase import Client
from fastapi import HTTPException


async def upload_file_to_storage(
    supabase: Client,
    file_bytes: bytes,
    storage_path: str,
    mime_type: str,
) -> str:
    """Upload bytes to Supabase Storage. Returns storage path."""
    try:
        supabase.storage.from_("campusai-files").upload(
            path=storage_path,
            file=file_bytes,
            file_options={"content-type": mime_type, "upsert": "true"},
        )
        return storage_path
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Storage upload failed: {str(e)}")


async def delete_file_from_storage(supabase: Client, storage_path: str) -> None:
    """Delete a file from Supabase Storage."""
    try:
        supabase.storage.from_("campusai-files").remove([storage_path])
    except Exception:
        pass  # Non-critical — DB record already deleted

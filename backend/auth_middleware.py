from fastapi import HTTPException, Security, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from database import get_supabase
from supabase import Client

security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Security(security),
    supabase: Client = Depends(get_supabase),
) -> dict:
    """
    Verify the Supabase JWT token and return user data.
    This verifies directly with Supabase, so no local JWT secret needed.
    """
    token = credentials.credentials
    try:
        user = supabase.auth.get_user(token)
        if not user or not user.user:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        return {
            "id": user.user.id,
            "email": user.user.email,
            "token": token,
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

from fastapi import APIRouter, HTTPException, Depends
from supabase import Client
from database import get_supabase
from models.schemas import RegisterRequest, LoginRequest, AuthResponse, ProfileUpdate
from auth_middleware import get_current_user

router = APIRouter()


@router.post("/register", response_model=AuthResponse)
async def register(body: RegisterRequest, supabase: Client = Depends(get_supabase)):
    try:
        result = supabase.auth.sign_up({
            "email": body.email,
            "password": body.password,
            "options": {
                "data": {"full_name": body.full_name}
            }
        })
        if not result.user:
            raise HTTPException(status_code=400, detail="Registration failed")

        # Fetch profile (auto-created by trigger)
        profile = supabase.table("profiles").select("*").eq("id", result.user.id).single().execute()

        return AuthResponse(
            access_token=result.session.access_token,
            refresh_token=result.session.refresh_token,
            user_id=result.user.id,
            email=result.user.email,
            full_name=body.full_name,
            onboarding_complete=False,
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/login", response_model=AuthResponse)
async def login(body: LoginRequest, supabase: Client = Depends(get_supabase)):
    try:
        result = supabase.auth.sign_in_with_password({
            "email": body.email,
            "password": body.password,
        })
        if not result.user:
            raise HTTPException(status_code=401, detail="Invalid credentials")

        # Fetch profile
        profile_resp = supabase.table("profiles").select("*").eq("id", result.user.id).single().execute()
        profile = profile_resp.data or {}

        return AuthResponse(
            access_token=result.session.access_token,
            refresh_token=result.session.refresh_token,
            user_id=result.user.id,
            email=result.user.email,
            full_name=profile.get("full_name"),
            onboarding_complete=profile.get("onboarding_complete", False),
        )
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid credentials")


@router.post("/refresh")
async def refresh_token(refresh_token: str, supabase: Client = Depends(get_supabase)):
    try:
        result = supabase.auth.refresh_session(refresh_token)
        return {
            "access_token": result.session.access_token,
            "refresh_token": result.session.refresh_token,
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail="Token refresh failed")


@router.post("/logout")
async def logout(
    current_user: dict = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    supabase.auth.sign_out()
    return {"message": "Logged out"}

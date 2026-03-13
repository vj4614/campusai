"""
Admin/cron endpoints.
Protect these with a secret header in production.
Call POST /api/admin/send-reminders daily via Railway cron or a cron-job.org free tier.
"""
from fastapi import APIRouter, Header, HTTPException
from services.notification_service import send_deadline_reminders
from config import get_settings
import logging

router = APIRouter()
logger = logging.getLogger(__name__)


def _check_cron_secret(x_cron_secret: str = Header(None)):
    """Simple secret header check for cron endpoints."""
    settings = get_settings()
    expected = settings.secret_key
    if x_cron_secret != expected:
        raise HTTPException(status_code=403, detail="Invalid cron secret")


@router.post("/send-reminders")
async def trigger_reminders(x_cron_secret: str = Header(None)):
    """
    Send deadline push notifications.
    Call daily — set X-Cron-Secret header matching your SECRET_KEY.
    Free cron service: https://cron-job.org (set to run at 8:00 AM daily)
    """
    _check_cron_secret(x_cron_secret)
    result = await send_deadline_reminders()
    return {"status": "ok", **result}


@router.get("/health")
async def admin_health():
    return {"status": "ok"}

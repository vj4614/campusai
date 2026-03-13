"""
Push Notification Service
Sends deadline reminders via Expo Push Notifications API (free, no Firebase setup needed).
Run this as a cron job or scheduled task daily — e.g. via Railway cron or a simple endpoint.
"""
import httpx
from datetime import date, timedelta
from database import get_supabase
import logging

logger = logging.getLogger(__name__)

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"


async def send_expo_push(tokens: list[str], title: str, body: str, data: dict = {}) -> None:
    """Send push notifications to a list of Expo push tokens."""
    if not tokens:
        return
    messages = [
        {
            "to": token,
            "title": title,
            "body": body,
            "data": data,
            "sound": "default",
            "priority": "high",
        }
        for token in tokens
        if token and token.startswith("ExponentPushToken")
    ]
    if not messages:
        return
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.post(
                EXPO_PUSH_URL,
                json=messages,
                headers={"Content-Type": "application/json", "Accept": "application/json"},
                timeout=15,
            )
            resp.raise_for_status()
        except Exception as e:
            logger.error(f"Push notification failed: {e}")


async def send_deadline_reminders() -> dict:
    """
    Check deadlines and send reminders:
    - 24h before: urgent reminder
    - 7 days before: heads-up reminder
    Call this daily from a cron endpoint.
    """
    supabase = get_supabase()
    today = date.today()
    tomorrow = today + timedelta(days=1)
    in_7_days = today + timedelta(days=7)

    sent_24h = 0
    sent_7d = 0

    # ── 24-hour reminders ──────────────────────────────────────
    due_tomorrow = (
        supabase.table("deadlines")
        .select("*, profiles(expo_push_token)")
        .eq("due_date", tomorrow.isoformat())
        .eq("is_completed", False)
        .eq("notified_24h", False)
        .execute()
    )

    for dl in (due_tomorrow.data or []):
        token = dl.get("profiles", {}).get("expo_push_token")
        if token:
            await send_expo_push(
                [token],
                title="⏰ Due tomorrow!",
                body=f"{dl['label']}" + (f" ({dl['subject_code']})" if dl.get("subject_code") else ""),
                data={"deadline_id": dl["id"], "type": "deadline_24h"},
            )
            supabase.table("deadlines").update({"notified_24h": True}).eq("id", dl["id"]).execute()
            sent_24h += 1

    # ── 7-day reminders ───────────────────────────────────────
    due_7days = (
        supabase.table("deadlines")
        .select("*, profiles(expo_push_token)")
        .eq("due_date", in_7_days.isoformat())
        .eq("is_completed", False)
        .eq("notified_2h", False)   # reuse notified_2h field as "notified_7d"
        .execute()
    )

    for dl in (due_7days.data or []):
        token = dl.get("profiles", {}).get("expo_push_token")
        if token:
            await send_expo_push(
                [token],
                title="📅 Deadline in 7 days",
                body=f"{dl['label']}" + (f" ({dl['subject_code']})" if dl.get("subject_code") else ""),
                data={"deadline_id": dl["id"], "type": "deadline_7d"},
            )
            supabase.table("deadlines").update({"notified_2h": True}).eq("id", dl["id"]).execute()
            sent_7d += 1

    logger.info(f"Push reminders sent: {sent_24h} (24h), {sent_7d} (7d)")
    return {"sent_24h": sent_24h, "sent_7d": sent_7d}

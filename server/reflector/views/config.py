from fastapi import APIRouter
from pydantic import BaseModel

from reflector.email import is_email_configured
from reflector.schemas.platform import Platform
from reflector.settings import settings
from reflector.video_platforms.factory import (
    get_selectable_platforms,
    pick_default_platform,
)

router = APIRouter()


class ConfigResponse(BaseModel):
    zulip_enabled: bool
    email_enabled: bool
    # Platforms to offer when creating or editing a room, and the one to
    # preselect for a new room (None when no platform is configured).
    video_platforms: list[Platform]
    default_video_platform: Platform | None
    # "none" means the server runs without authentication: every request is
    # anonymous and there is nothing to log in to.
    auth_backend: str


@router.get("/config", response_model=ConfigResponse)
async def get_config():
    video_platforms = get_selectable_platforms()
    return ConfigResponse(
        zulip_enabled=bool(settings.ZULIP_REALM),
        email_enabled=is_email_configured(),
        video_platforms=video_platforms,
        default_video_platform=pick_default_platform(video_platforms),
        auth_backend=settings.AUTH_BACKEND,
    )

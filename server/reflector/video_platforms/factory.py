from reflector.settings import settings
from reflector.storage import get_dailyco_storage, get_whereby_storage

from ..schemas.platform import (
    DAILY_PLATFORM,
    LIVEKIT_PLATFORM,
    WHEREBY_PLATFORM,
    Platform,
)
from .base import VideoPlatformClient, VideoPlatformConfig
from .registry import get_platform_client

# Platforms a room can be created on or switched to. Whereby keeps working for
# rooms that already use it, but is no longer offered for selection.
SELECTABLE_PLATFORMS: tuple[Platform, ...] = (DAILY_PLATFORM, LIVEKIT_PLATFORM)


def get_platform_config(platform: Platform) -> VideoPlatformConfig:
    if platform == WHEREBY_PLATFORM:
        if not settings.WHEREBY_API_KEY:
            raise ValueError(
                "WHEREBY_API_KEY is required when platform='whereby'. "
                "Set WHEREBY_API_KEY environment variable."
            )
        whereby_storage = get_whereby_storage()
        key_id, secret = whereby_storage.key_credentials
        return VideoPlatformConfig(
            api_key=settings.WHEREBY_API_KEY,
            webhook_secret=settings.WHEREBY_WEBHOOK_SECRET or "",
            api_url=settings.WHEREBY_API_URL,
            s3_bucket=whereby_storage.bucket_name,
            s3_region=whereby_storage.region,
            aws_access_key_id=key_id,
            aws_access_key_secret=secret,
        )
    elif platform == "daily":
        if not settings.DAILY_API_KEY:
            raise ValueError(
                "DAILY_API_KEY is required when platform='daily'. "
                "Set DAILY_API_KEY environment variable."
            )
        if not settings.DAILY_SUBDOMAIN:
            raise ValueError(
                "DAILY_SUBDOMAIN is required when platform='daily'. "
                "Set DAILY_SUBDOMAIN environment variable."
            )
        daily_storage = get_dailyco_storage()
        return VideoPlatformConfig(
            api_key=settings.DAILY_API_KEY,
            webhook_secret=settings.DAILY_WEBHOOK_SECRET or "",
            subdomain=settings.DAILY_SUBDOMAIN,
            s3_bucket=daily_storage.bucket_name,
            s3_region=daily_storage.region,
            aws_role_arn=daily_storage.role_credential,
        )
    elif platform == LIVEKIT_PLATFORM:
        if not settings.LIVEKIT_URL:
            raise ValueError(
                "LIVEKIT_URL is required when platform='livekit'. "
                "Set LIVEKIT_URL environment variable."
            )
        if not settings.LIVEKIT_API_KEY or not settings.LIVEKIT_API_SECRET:
            raise ValueError(
                "LIVEKIT_API_KEY and LIVEKIT_API_SECRET are required when platform='livekit'. "
                "Set LIVEKIT_API_KEY and LIVEKIT_API_SECRET environment variables."
            )
        return VideoPlatformConfig(
            api_key=settings.LIVEKIT_API_KEY,
            webhook_secret=settings.LIVEKIT_WEBHOOK_SECRET
            or settings.LIVEKIT_API_SECRET,
            api_url=settings.LIVEKIT_URL,
            s3_bucket=settings.LIVEKIT_STORAGE_AWS_BUCKET_NAME,
            s3_region=settings.LIVEKIT_STORAGE_AWS_REGION,
            aws_access_key_id=settings.LIVEKIT_STORAGE_AWS_ACCESS_KEY_ID,
            aws_access_key_secret=settings.LIVEKIT_STORAGE_AWS_SECRET_ACCESS_KEY,
        )
    else:
        raise ValueError(f"Unknown platform: {platform}")


def create_platform_client(platform: Platform) -> VideoPlatformClient:
    config = get_platform_config(platform)
    return get_platform_client(platform, config)


def is_platform_configured(platform: Platform) -> bool:
    """Whether create_platform_client() would succeed for this platform."""
    try:
        get_platform_config(platform)
    except ValueError:
        return False
    return True


def get_selectable_platforms() -> list[Platform]:
    """Platforms to offer in room forms: selectable and configured on this server."""
    return [p for p in SELECTABLE_PLATFORMS if is_platform_configured(p)]


def pick_default_platform(selectable: list[Platform]) -> Platform | None:
    """Platform to preselect for a new room, from the selectable ones.

    DEFAULT_VIDEO_PLATFORM wins when it is selectable; otherwise the first
    selectable platform, or None when no platform is configured.
    """
    if settings.DEFAULT_VIDEO_PLATFORM in selectable:
        return settings.DEFAULT_VIDEO_PLATFORM
    return selectable[0] if selectable else None

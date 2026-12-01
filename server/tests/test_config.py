import pytest

from reflector.settings import settings

PLATFORM_SETTINGS = (
    "DAILY_API_KEY",
    "DAILY_SUBDOMAIN",
    "DAILYCO_STORAGE_AWS_BUCKET_NAME",
    "DAILYCO_STORAGE_AWS_REGION",
    "DAILYCO_STORAGE_AWS_ROLE_ARN",
    "LIVEKIT_URL",
    "LIVEKIT_API_KEY",
    "LIVEKIT_API_SECRET",
    "WHEREBY_API_KEY",
    "WHEREBY_STORAGE_AWS_BUCKET_NAME",
    "WHEREBY_STORAGE_AWS_REGION",
    "WHEREBY_STORAGE_AWS_ACCESS_KEY_ID",
    "WHEREBY_STORAGE_AWS_SECRET_ACCESS_KEY",
)


@pytest.fixture
def no_platforms(monkeypatch):
    for name in PLATFORM_SETTINGS:
        monkeypatch.setattr(settings, name, None)
    monkeypatch.setattr(settings, "DEFAULT_VIDEO_PLATFORM", "daily")


@pytest.fixture
def daily(monkeypatch, no_platforms):
    monkeypatch.setattr(settings, "DAILY_API_KEY", "daily-key")
    monkeypatch.setattr(settings, "DAILY_SUBDOMAIN", "example")
    monkeypatch.setattr(settings, "DAILYCO_STORAGE_AWS_BUCKET_NAME", "daily-bucket")
    monkeypatch.setattr(settings, "DAILYCO_STORAGE_AWS_REGION", "us-east-1")
    monkeypatch.setattr(
        settings, "DAILYCO_STORAGE_AWS_ROLE_ARN", "arn:aws:iam::123:role/daily"
    )


@pytest.fixture
def livekit(monkeypatch, no_platforms):
    monkeypatch.setattr(settings, "LIVEKIT_URL", "ws://livekit:7880")
    monkeypatch.setattr(settings, "LIVEKIT_API_KEY", "lk-key")
    monkeypatch.setattr(settings, "LIVEKIT_API_SECRET", "lk-secret")


@pytest.fixture
def whereby(monkeypatch, no_platforms):
    monkeypatch.setattr(settings, "WHEREBY_API_KEY", "whereby-key")
    monkeypatch.setattr(settings, "WHEREBY_STORAGE_AWS_BUCKET_NAME", "whereby-bucket")
    monkeypatch.setattr(settings, "WHEREBY_STORAGE_AWS_REGION", "us-east-1")
    monkeypatch.setattr(settings, "WHEREBY_STORAGE_AWS_ACCESS_KEY_ID", "id")
    monkeypatch.setattr(settings, "WHEREBY_STORAGE_AWS_SECRET_ACCESS_KEY", "secret")


async def get_platforms(client):
    response = await client.get("/config")
    assert response.status_code == 200
    body = response.json()
    return body["video_platforms"], body["default_video_platform"]


@pytest.mark.asyncio
async def test_config_no_platform_configured(client, no_platforms):
    assert await get_platforms(client) == ([], None)


@pytest.mark.asyncio
async def test_config_lists_both_platforms_when_configured(client, daily, livekit):
    assert await get_platforms(client) == (["daily", "livekit"], "daily")


@pytest.mark.asyncio
async def test_config_default_follows_setting(client, daily, livekit, monkeypatch):
    monkeypatch.setattr(settings, "DEFAULT_VIDEO_PLATFORM", "livekit")
    assert await get_platforms(client) == (["daily", "livekit"], "livekit")


@pytest.mark.asyncio
async def test_config_default_falls_back_when_setting_not_configured(client, livekit):
    # DEFAULT_VIDEO_PLATFORM is "daily", but only LiveKit is configured.
    assert await get_platforms(client) == (["livekit"], "livekit")


@pytest.mark.asyncio
async def test_config_partially_configured_daily_is_not_offered(
    client, daily, monkeypatch
):
    monkeypatch.setattr(settings, "DAILY_SUBDOMAIN", None)
    assert await get_platforms(client) == ([], None)


@pytest.mark.asyncio
async def test_config_never_offers_whereby(client, whereby, livekit, monkeypatch):
    monkeypatch.setattr(settings, "DEFAULT_VIDEO_PLATFORM", "whereby")
    assert await get_platforms(client) == (["livekit"], "livekit")


@pytest.mark.asyncio
@pytest.mark.parametrize("backend", ["none", "jwt", "password"])
async def test_config_reports_auth_backend(client, monkeypatch, backend):
    monkeypatch.setattr(settings, "AUTH_BACKEND", backend)
    response = await client.get("/config")
    assert response.status_code == 200
    assert response.json()["auth_backend"] == backend

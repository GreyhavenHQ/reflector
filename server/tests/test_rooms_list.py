from datetime import datetime, timedelta, timezone

import pytest

from reflector.db.meetings import meetings_controller
from reflector.db.rooms import rooms_controller
from reflector.db.users import user_controller
from reflector.settings import settings


async def _add_shared_room(name: str, user_id: str):
    return await rooms_controller.add(
        name=name,
        user_id=user_id,
        zulip_auto_post=False,
        zulip_stream="",
        zulip_topic="",
        is_locked=False,
        room_mode="normal",
        recording_type="cloud",
        recording_trigger="automatic-2nd-participant",
        is_shared=True,
    )


@pytest.mark.asyncio
async def test_rooms_list_names_the_owner(authenticated_client, client):
    await user_controller.create_or_update(
        id="owner-id", authentik_uid="owner-uid", email="owner@example.com"
    )
    await _add_shared_room("owned-room", "owner-id")
    # A room whose owner has no user record.
    await _add_shared_room("orphan-room", "missing-user-id")

    response = await client.get("/rooms")
    assert response.status_code == 200
    owners = {item["name"]: item["owner_email"] for item in response.json()["items"]}
    assert owners == {"owned-room": "owner@example.com", "orphan-room": None}


@pytest.mark.asyncio
async def test_rooms_list_hides_the_owner_from_anonymous_visitors(client, monkeypatch):
    monkeypatch.setattr(settings, "PUBLIC_MODE", True)
    await user_controller.create_or_update(
        id="owner-id", authentik_uid="owner-uid", email="owner@example.com"
    )
    await _add_shared_room("owned-room", "owner-id")

    response = await client.get("/rooms")
    assert response.status_code == 200
    items = response.json()["items"]
    assert [item["name"] for item in items] == ["owned-room"]
    assert items[0]["owner_email"] is None


async def _add_meeting(room, meeting_id: str, start: datetime):
    await meetings_controller.create(
        id=meeting_id,
        room_name=room.name,
        room_url="",
        host_room_url="",
        start_date=start,
        end_date=start + timedelta(hours=1),
        room=room,
    )


@pytest.mark.asyncio
async def test_rooms_list_tells_when_each_room_was_last_used(
    authenticated_client, client
):
    now = datetime.now(timezone.utc)
    used = await _add_shared_room("used-room", "owner-id")
    await _add_shared_room("unused-room", "owner-id")
    planned = await _add_shared_room("planned-room", "owner-id")

    latest = now - timedelta(days=2)
    await _add_meeting(used, "older", now - timedelta(days=9))
    await _add_meeting(used, "latest", latest)
    # A meeting that has not started yet does not count as a use.
    await _add_meeting(planned, "future", now + timedelta(days=1))

    response = await client.get("/rooms")
    assert response.status_code == 200
    last_used = {
        item["name"]: item["last_used_at"] for item in response.json()["items"]
    }
    assert last_used["unused-room"] is None
    assert last_used["planned-room"] is None
    assert datetime.fromisoformat(last_used["used-room"]) == latest

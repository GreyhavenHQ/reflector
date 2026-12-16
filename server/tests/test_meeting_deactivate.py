from datetime import datetime, timedelta, timezone

import pytest

from reflector.db.meetings import meetings_controller
from reflector.db.rooms import rooms_controller


async def _add_active_meeting(room_name: str, owner_id: str, meeting_id: str):
    room = await rooms_controller.add(
        name=room_name,
        user_id=owner_id,
        zulip_auto_post=False,
        zulip_stream="",
        zulip_topic="",
        is_locked=False,
        room_mode="normal",
        recording_type="cloud",
        recording_trigger="automatic-2nd-participant",
        is_shared=True,
    )
    now = datetime.now(timezone.utc)
    return await meetings_controller.create(
        id=meeting_id,
        room_name=room.name,
        room_url="",
        host_room_url="",
        start_date=now,
        end_date=now + timedelta(hours=1),
        room=room,
    )


@pytest.mark.asyncio
async def test_room_owner_ends_a_meeting(authenticated_client, client):
    # `authenticated_client` signs in as "randomuserid".
    meeting = await _add_active_meeting("own-room", "randomuserid", "own-meeting")

    response = await client.patch(f"/meetings/{meeting.id}/deactivate")
    assert response.status_code == 200

    stored = await meetings_controller.get_by_id(meeting.id)
    assert stored.is_active is False


@pytest.mark.asyncio
async def test_other_users_cannot_end_a_meeting(authenticated_client, client):
    meeting = await _add_active_meeting("their-room", "someone-else", "their-meeting")

    response = await client.patch(f"/meetings/{meeting.id}/deactivate")
    assert response.status_code == 403

    stored = await meetings_controller.get_by_id(meeting.id)
    assert stored.is_active is True

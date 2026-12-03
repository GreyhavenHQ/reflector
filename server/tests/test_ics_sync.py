from datetime import date, datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from icalendar import Calendar, Event

from reflector.db.calendar_events import calendar_events_controller
from reflector.db.rooms import rooms_controller
from reflector.services.ics_sync import (
    ICSFetchService,
    ICSSyncService,
    extra_room_urls,
    ics_sync_service,
)
from reflector.settings import settings


@pytest.mark.asyncio
async def test_ics_fetch_service_event_matching():
    service = ICSFetchService()
    room_name = "test-room"
    room_url = "https://example.com/test-room"

    # Create test event
    event = Event()
    event.add("uid", "test-123")
    event.add("summary", "Test Meeting")

    # Test matching with full URL in location
    event.add("location", "https://example.com/test-room")
    assert service._event_matches_room(event, room_name, room_url) is True

    # The scheme is optional: people type the link by hand
    event["location"] = "example.com/test-room"
    assert service._event_matches_room(event, room_name, room_url) is True

    # Test matching in description
    event["location"] = "Conference Room A"
    event.add("description", f"Join at {room_url}")
    assert service._event_matches_room(event, room_name, room_url) is True

    # Test non-matching
    event["location"] = "Different Room"
    event["description"] = "No room URL here"
    assert service._event_matches_room(event, room_name, room_url) is False

    # Test partial paths should NOT match anymore
    event["location"] = "/test-room"
    assert service._event_matches_room(event, room_name, room_url) is False

    event["location"] = f"Room: {room_name}"
    assert service._event_matches_room(event, room_name, room_url) is False


TEAM_ROOM_URL = "https://reflector.example.com/team"


def _event_with(field: str, text: str) -> Event:
    event = Event()
    event.add("uid", "link-spelling")
    event.add(field, text)
    return event


@pytest.mark.parametrize("field", ["location", "description"])
@pytest.mark.parametrize(
    "text",
    [
        # Typed by hand, without the scheme.
        "reflector.example.com/team",
        "www.reflector.example.com/team",
        "Join us at reflector.example.com/team.",
        # Another scheme or a `www.` in front of the same domain.
        "http://reflector.example.com/team",
        "https://www.reflector.example.com/team",
        # Slashes.
        "https://reflector.example.com//team",
        "reflector.example.com/team/",
        # Wrapped by the calendar's rich text editor.
        '<a href="http://reflector.example.com/team">Join the call</a>',
        # Spellings that already matched.
        "https://reflector.example.com/team",
        "HTTPS://Reflector.Example.com/Team",
        "https://reflector.example.com/team?foo=1",
        "https://reflector.example.com/team#chat",
        "Join: https://reflector.example.com/team.",
    ],
)
def test_event_matching_ignores_how_the_link_is_written(field, text):
    service = ICSFetchService()
    event = _event_with(field, text)

    assert service._event_matches_room(event, "team", TEAM_ROOM_URL) is True


@pytest.mark.parametrize("field", ["location", "description"])
@pytest.mark.parametrize(
    "text",
    [
        # Other rooms whose name starts with this room's name.
        "https://reflector.example.com/teammates",
        "https://reflector.example.com/team-archive",
        "https://reflector.example.com/team_2",
        "https://reflector.example.com/team.v2",
        "reflector.example.com/teammates",
        # This room's name deeper in the path is another page.
        "https://reflector.example.com/rooms/team",
        # Other domains.
        "https://other.reflector.example.com/team",
        "https://notreflector.example.com/team",
        "https://reflector.example.com.evil.test/team",
        "https://example.com/team",
        # No domain at all.
        "/team",
        "team",
        "Room: team",
    ],
)
def test_event_matching_needs_the_exact_room_on_a_known_domain(field, text):
    service = ICSFetchService()
    event = _event_with(field, text)

    assert service._event_matches_room(event, "team", TEAM_ROOM_URL) is False


@pytest.mark.parametrize(
    "room_url",
    [
        # UI_BASE_URL written with a trailing slash, with `www.`, or as http.
        "https://reflector.example.com//team",
        "https://www.reflector.example.com/team",
        "http://reflector.example.com/team",
        "HTTPS://Reflector.Example.com/team",
    ],
)
def test_event_matching_ignores_how_the_base_url_is_written(room_url):
    service = ICSFetchService()

    for text in ("https://reflector.example.com/team", "reflector.example.com/team"):
        event = _event_with("location", text)
        assert service._event_matches_room(event, "team", room_url) is True

    event = _event_with("location", "https://reflector.example.com/teammates")
    assert service._event_matches_room(event, "team", room_url) is False


def test_event_matching_keeps_the_base_path_of_an_address():
    """A frontend served under a path (UI_BASE_PATH=/v2/) has its rooms there."""
    service = ICSFetchService()
    room_url = "https://old.example.com/team"
    extra = ["https://app.example.com/v2/team"]

    event = _event_with("location", "app.example.com/v2/team")
    assert service._event_matches_room(event, "team", room_url, extra) is True

    # Without the path it is a page of whatever is served at the root.
    event = _event_with("location", "https://app.example.com/team")
    assert service._event_matches_room(event, "team", room_url, extra) is False


@pytest.mark.asyncio
async def test_sync_picks_up_event_with_a_link_typed_without_scheme(monkeypatch):
    monkeypatch.setattr(settings, "UI_BASE_URL", "https://reflector.example.com/")
    monkeypatch.setattr(settings, "UI_EXTRA_BASE_URLS", None)

    room = await rooms_controller.add(
        name="typed-link",
        user_id="test-user",
        zulip_auto_post=False,
        zulip_stream="",
        zulip_topic="",
        is_locked=False,
        room_mode="normal",
        recording_type="cloud",
        recording_trigger="automatic-2nd-participant",
        is_shared=False,
        ics_url="https://calendar.example.com/typed.ics",
        ics_enabled=True,
    )

    now = datetime.now(timezone.utc)
    cal = Calendar()
    for uid, location in (
        ("typed-by-hand", f"reflector.example.com/{room.name}"),
        ("longer-room-name", f"https://reflector.example.com/{room.name}-archive"),
    ):
        event = Event()
        event.add("uid", uid)
        event.add("summary", uid)
        event.add("location", location)
        event.add("dtstart", now + timedelta(hours=1))
        event.add("dtend", now + timedelta(hours=2))
        cal.add_component(event)

    sync_service = ICSSyncService()
    with patch.object(
        sync_service.fetch_service, "fetch_ics", new_callable=AsyncMock
    ) as mock_fetch:
        mock_fetch.return_value = cal.to_ical().decode("utf-8")
        result = await sync_service.sync_room_calendar(room)

    assert result["status"] == "success"
    assert result["total_events"] == 2
    assert result["events_found"] == 1

    events = await calendar_events_controller.get_by_room(room.id)
    assert [e.ics_uid for e in events] == ["typed-by-hand"]


def test_extra_room_urls_from_setting(monkeypatch):
    monkeypatch.setattr(settings, "UI_EXTRA_BASE_URLS", None)
    assert extra_room_urls("team") == []

    monkeypatch.setattr(settings, "UI_EXTRA_BASE_URLS", " , ")
    assert extra_room_urls("team") == []

    monkeypatch.setattr(
        settings,
        "UI_EXTRA_BASE_URLS",
        "https://new.example.com/, https://old.example.com/v2",
    )
    assert extra_room_urls("team") == [
        "https://new.example.com/team",
        "https://old.example.com/v2/team",
    ]


def test_event_matching_accepts_links_under_extra_addresses():
    service = ICSFetchService()
    room_url = "https://old.example.com/team"
    extra = ["https://new.example.com/team"]

    event = Event()
    event.add("uid", "extra-1")
    event.add("location", "https://new.example.com/team")

    # Unknown address unless it is listed.
    assert service._event_matches_room(event, "team", room_url) is False
    assert service._event_matches_room(event, "team", room_url, extra) is True

    # The main address keeps matching when extras are given.
    event["location"] = room_url
    assert service._event_matches_room(event, "team", room_url, extra) is True

    # Another room on the extra address is still not this room.
    event["location"] = "https://new.example.com/other"
    assert service._event_matches_room(event, "team", room_url, extra) is False


@pytest.mark.asyncio
async def test_sync_picks_up_event_with_a_link_from_an_extra_address(monkeypatch):
    room = await rooms_controller.add(
        name="extra-domain-room",
        user_id="test-user",
        zulip_auto_post=False,
        zulip_stream="",
        zulip_topic="",
        is_locked=False,
        room_mode="normal",
        recording_type="cloud",
        recording_trigger="automatic-2nd-participant",
        is_shared=False,
        ics_url="https://calendar.example.com/extra.ics",
        ics_enabled=True,
    )

    cal = Calendar()
    event = Event()
    event.add("uid", "extra-domain-event")
    event.add("summary", "Booked from the new UI")
    event.add("location", f"https://new-ui.example.com/{room.name}")
    now = datetime.now(timezone.utc)
    event.add("dtstart", now + timedelta(hours=1))
    event.add("dtend", now + timedelta(hours=2))
    cal.add_component(event)
    ics_content = cal.to_ical().decode("utf-8")

    sync_service = ICSSyncService()
    with patch.object(
        sync_service.fetch_service, "fetch_ics", new_callable=AsyncMock
    ) as mock_fetch:
        mock_fetch.return_value = ics_content

        # Not listed: the link belongs to an address the backend does not know.
        monkeypatch.setattr(settings, "UI_EXTRA_BASE_URLS", None)
        result = await sync_service.sync_room_calendar(room)
        assert result["status"] == "success"
        assert result["events_found"] == 0

        monkeypatch.setattr(
            settings, "UI_EXTRA_BASE_URLS", "https://new-ui.example.com"
        )
        room = await rooms_controller.get_by_id(room.id)
        await rooms_controller.update(
            room, {"ics_last_sync": datetime.now(timezone.utc) - timedelta(minutes=10)}
        )
        result = await sync_service.sync_room_calendar(room)
        assert result["status"] == "success"
        assert result["events_found"] == 1
        assert result["events_created"] == 1

    events = await calendar_events_controller.get_by_room(room.id)
    assert [e.ics_uid for e in events] == ["extra-domain-event"]


@pytest.mark.asyncio
async def test_ics_fetch_service_parse_event():
    service = ICSFetchService()

    # Create test event
    event = Event()
    event.add("uid", "test-456")
    event.add("summary", "Team Standup")
    event.add("description", "Daily team sync")
    event.add("location", "https://example.com/standup")

    now = datetime.now(timezone.utc)
    event.add("dtstart", now)
    event.add("dtend", now + timedelta(hours=1))

    # Add attendees
    event.add("attendee", "mailto:alice@example.com", parameters={"CN": "Alice"})
    event.add("attendee", "mailto:bob@example.com", parameters={"CN": "Bob"})
    event.add("organizer", "mailto:carol@example.com", parameters={"CN": "Carol"})

    # Parse event
    result = service._parse_event(event)

    assert result is not None
    assert result["ics_uid"] == "test-456"
    assert result["title"] == "Team Standup"
    assert result["description"] == "Daily team sync"
    assert result["location"] == "https://example.com/standup"
    assert len(result["attendees"]) == 3  # 2 attendees + 1 organizer


@pytest.mark.asyncio
async def test_ics_fetch_service_extract_room_events():
    service = ICSFetchService()
    room_name = "meeting"
    room_url = "https://example.com/meeting"

    # Create calendar with multiple events
    cal = Calendar()

    # Event 1: Matches room
    event1 = Event()
    event1.add("uid", "match-1")
    event1.add("summary", "Planning Meeting")
    event1.add("location", room_url)
    now = datetime.now(timezone.utc)
    event1.add("dtstart", now + timedelta(hours=2))
    event1.add("dtend", now + timedelta(hours=3))
    cal.add_component(event1)

    # Event 2: Doesn't match room
    event2 = Event()
    event2.add("uid", "no-match")
    event2.add("summary", "Other Meeting")
    event2.add("location", "https://example.com/other")
    event2.add("dtstart", now + timedelta(hours=4))
    event2.add("dtend", now + timedelta(hours=5))
    cal.add_component(event2)

    # Event 3: Matches room in description
    event3 = Event()
    event3.add("uid", "match-2")
    event3.add("summary", "Review Session")
    event3.add("description", f"Meeting link: {room_url}")
    event3.add("dtstart", now + timedelta(hours=6))
    event3.add("dtend", now + timedelta(hours=7))
    cal.add_component(event3)

    # Event 4: Cancelled event (should be skipped)
    event4 = Event()
    event4.add("uid", "cancelled")
    event4.add("summary", "Cancelled Meeting")
    event4.add("location", room_url)
    event4.add("status", "CANCELLED")
    event4.add("dtstart", now + timedelta(hours=8))
    event4.add("dtend", now + timedelta(hours=9))
    cal.add_component(event4)

    # Extract events
    events, total_events = service.extract_room_events(cal, room_name, room_url)

    assert len(events) == 2
    assert total_events == 3  # 3 events in time window (excluding cancelled)
    assert events[0]["ics_uid"] == "match-1"
    assert events[1]["ics_uid"] == "match-2"


@pytest.mark.asyncio
async def test_ics_sync_service_sync_room_calendar():
    # Create room
    room = await rooms_controller.add(
        name="sync-test",
        user_id="test-user",
        zulip_auto_post=False,
        zulip_stream="",
        zulip_topic="",
        is_locked=False,
        room_mode="normal",
        recording_type="cloud",
        recording_trigger="automatic-2nd-participant",
        is_shared=False,
        ics_url="https://calendar.example.com/test.ics",
        ics_enabled=True,
    )

    # Mock ICS content
    cal = Calendar()
    event = Event()
    event.add("uid", "sync-event-1")
    event.add("summary", "Sync Test Meeting")
    # Use the actual UI_BASE_URL from settings
    from reflector.settings import settings

    event.add("location", f"{settings.UI_BASE_URL}/{room.name}")
    now = datetime.now(timezone.utc)
    event.add("dtstart", now + timedelta(hours=1))
    event.add("dtend", now + timedelta(hours=2))
    cal.add_component(event)
    ics_content = cal.to_ical().decode("utf-8")

    # Create sync service and mock fetch
    sync_service = ICSSyncService()

    with patch.object(
        sync_service.fetch_service, "fetch_ics", new_callable=AsyncMock
    ) as mock_fetch:
        mock_fetch.return_value = ics_content

        # First sync
        result = await sync_service.sync_room_calendar(room)

        assert result["status"] == "success"
        assert result["events_found"] == 1
        assert result["events_created"] == 1
        assert result["events_updated"] == 0
        assert result["events_deleted"] == 0

        # Verify event was created
        events = await calendar_events_controller.get_by_room(room.id)
        assert len(events) == 1
        assert events[0].ics_uid == "sync-event-1"
        assert events[0].title == "Sync Test Meeting"

        # Second sync with same content (calendar unchanged, but sync always runs)
        # Refresh room to get updated etag and force sync by setting old sync time
        room = await rooms_controller.get_by_id(room.id)
        await rooms_controller.update(
            room, {"ics_last_sync": datetime.now(timezone.utc) - timedelta(minutes=10)}
        )
        result = await sync_service.sync_room_calendar(room)
        assert result["status"] == "success"
        assert result["events_created"] == 0
        assert result["events_updated"] == 0
        assert result["events_deleted"] == 0

        # Third sync with updated event
        event["summary"] = "Updated Meeting Title"
        cal = Calendar()
        cal.add_component(event)
        ics_content = cal.to_ical().decode("utf-8")
        mock_fetch.return_value = ics_content

        # Force sync by clearing etag
        await rooms_controller.update(room, {"ics_last_etag": None})

        result = await sync_service.sync_room_calendar(room)
        assert result["status"] == "success"
        assert result["events_created"] == 0
        assert result["events_updated"] == 1

        # Verify event was updated
        events = await calendar_events_controller.get_by_room(room.id)
        assert len(events) == 1
        assert events[0].title == "Updated Meeting Title"


@pytest.mark.asyncio
async def test_ics_sync_service_should_sync():
    service = ICSSyncService()

    # Room never synced
    room = MagicMock()
    room.ics_last_sync = None
    room.ics_fetch_interval = 300
    assert service._should_sync(room) is True

    # Room synced recently
    room.ics_last_sync = datetime.now(timezone.utc) - timedelta(seconds=100)
    assert service._should_sync(room) is False

    # Room sync due
    room.ics_last_sync = datetime.now(timezone.utc) - timedelta(seconds=400)
    assert service._should_sync(room) is True


@pytest.mark.asyncio
async def test_ics_sync_service_skip_disabled():
    service = ICSSyncService()

    # Room with ICS disabled
    room = MagicMock()
    room.ics_enabled = False
    room.ics_url = "https://calendar.example.com/test.ics"

    result = await service.sync_room_calendar(room)
    assert result["status"] == "skipped"
    assert result["reason"] == "ICS not configured"

    # Room without URL
    room.ics_enabled = True
    room.ics_url = None

    result = await service.sync_room_calendar(room)
    assert result["status"] == "skipped"
    assert result["reason"] == "ICS not configured"


@pytest.mark.asyncio
async def test_ics_sync_service_error_handling():
    # Create room
    room = await rooms_controller.add(
        name="error-test",
        user_id="test-user",
        zulip_auto_post=False,
        zulip_stream="",
        zulip_topic="",
        is_locked=False,
        room_mode="normal",
        recording_type="cloud",
        recording_trigger="automatic-2nd-participant",
        is_shared=False,
        ics_url="https://calendar.example.com/error.ics",
        ics_enabled=True,
    )

    sync_service = ICSSyncService()

    with patch.object(
        sync_service.fetch_service, "fetch_ics", new_callable=AsyncMock
    ) as mock_fetch:
        mock_fetch.side_effect = Exception("Network error")

        result = await sync_service.sync_room_calendar(room)
        assert result["status"] == "error"
        assert "Network error" in result["error"]


@pytest.mark.asyncio
async def test_event_data_changed_exhaustiveness():
    """Test that _event_data_changed compares all EventData fields (except ics_uid).

    This test ensures programmers don't forget to update the comparison logic
    when adding new fields to EventData/CalendarEvent.
    """
    from reflector.services.ics_sync import EventData

    sync_service = ICSSyncService()

    from reflector.db.calendar_events import CalendarEvent

    now = datetime.now(timezone.utc)
    event_data: EventData = {
        "ics_uid": "test-123",
        "title": "Test",
        "description": "Desc",
        "location": "Loc",
        "start_time": now,
        "end_time": now + timedelta(hours=1),
        "attendees": [],
        "ics_raw_data": "raw",
    }

    existing = CalendarEvent(
        room_id="room1",
        **event_data,
    )

    # Will raise RuntimeError if fields are missing from comparison
    result = sync_service._event_data_changed(existing, event_data)
    assert result is False

    modified_data = event_data.copy()
    modified_data["title"] = "Changed Title"
    result = sync_service._event_data_changed(existing, modified_data)
    assert result is True


@pytest.mark.asyncio
async def test_all_day_events_are_ignored():
    """An all-day event is a DATE, not a meeting slot; it must not be stored
    or get a meeting at midnight UTC."""
    event = Event()
    event.add("uid", "all-day")
    event.add("summary", "Offsite")
    event.add("dtstart", date(2026, 10, 28))
    event.add("dtend", date(2026, 10, 29))

    assert ICSFetchService()._parse_event(event) is None


@pytest.mark.asyncio
async def test_soft_deleted_event_is_revived_when_it_returns_unchanged():
    """Regression: an event that left the feed and came back with identical
    data stayed soft-deleted forever."""
    room = await rooms_controller.add(
        name="revive-room",
        user_id="test-user",
        zulip_auto_post=False,
        zulip_stream="",
        zulip_topic="",
        is_locked=False,
        room_mode="normal",
        recording_type="cloud",
        recording_trigger="automatic-2nd-participant",
        is_shared=False,
        ics_url="https://calendar.example.com/revive.ics",
        ics_enabled=True,
    )
    start = datetime.now(timezone.utc) + timedelta(hours=2)
    event_data = {
        "ics_uid": "revive-uid",
        "title": "Comes back",
        "description": "",
        "location": f"{settings.UI_BASE_URL}/{room.name}",
        "start_time": start,
        "end_time": start + timedelta(hours=1),
        "attendees": [],
        "ics_raw_data": "BEGIN:VEVENT\nUID:revive-uid\nEND:VEVENT",
    }

    first = await ics_sync_service._sync_events_to_database(room, [event_data])
    assert first["events_created"] == 1

    # the event disappears from the feed: soft-deleted
    gone = await ics_sync_service._sync_events_to_database(room, [])
    assert gone["events_deleted"] == 1
    stored = await calendar_events_controller.get_by_ics_uid(room.id, "revive-uid")
    assert stored.is_deleted

    # it comes back, byte for byte the same
    back = await ics_sync_service._sync_events_to_database(room, [event_data])
    assert back["events_updated"] == 1
    stored = await calendar_events_controller.get_by_ics_uid(room.id, "revive-uid")
    assert stored.is_deleted is False

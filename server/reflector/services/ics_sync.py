"""
ICS Calendar Synchronization Service

This module provides services for fetching, parsing, and synchronizing ICS (iCalendar)
calendar feeds with room booking data in the database.

Key Components:
- ICSFetchService: Handles HTTP fetching and parsing of ICS calendar data
- ICSSyncService: Manages the synchronization process between ICS feeds and database

Example Usage:
    # Sync a room's calendar
    room = Room(id="room1", name="conference-room", ics_url="https://cal.example.com/room.ics")
    result = await ics_sync_service.sync_room_calendar(room)

    # Result structure:
    {
        "status": "success",  # success|unchanged|error|skipped
        "hash": "abc123...",  # MD5 hash of ICS content
        "events_found": 5,    # Events matching this room
        "total_events": 12,   # Total events in calendar within time window
        "events_created": 2,  # New events added to database
        "events_updated": 3,  # Existing events modified
        "events_deleted": 1   # Events soft-deleted (no longer in calendar)
    }

Event Matching:
    Events are matched to rooms by looking for a link to the room in the event's
    LOCATION or DESCRIPTION fields. The link has to be on the frontend's domain
    (UI_BASE_URL or one of UI_EXTRA_BASE_URLS) and name exactly this room; the
    scheme, a leading "www." and letter case do not matter, so a link typed by
    hand as "meet.company.com/conference-room" matches too. Only events within
    a 25-hour window (1 hour ago to 24 hours from now) are processed.

Input: ICS calendar URL (e.g., "https://calendar.google.com/calendar/ical/...")
Output: EventData objects with structured calendar information:
    {
        "ics_uid": "event123@google.com",
        "title": "Team Meeting",
        "description": "Weekly sync meeting",
        "location": "https://meet.company.com/conference-room",
        "start_time": datetime(2024, 1, 15, 14, 0, tzinfo=UTC),
        "end_time": datetime(2024, 1, 15, 15, 0, tzinfo=UTC),
        "attendees": [
            {"email": "user@company.com", "name": "John Doe", "role": "ORGANIZER"},
            {"email": "attendee@company.com", "name": "Jane Smith", "status": "ACCEPTED"}
        ],
        "ics_raw_data": "BEGIN:VEVENT\nUID:event123@google.com\n..."
    }
"""

import hashlib
import re
from datetime import date, datetime, timedelta, timezone
from enum import Enum
from functools import lru_cache
from typing import Sequence, TypedDict

import httpx
import pytz
import structlog
from icalendar import Calendar, Event

from reflector.db.calendar_events import CalendarEvent, calendar_events_controller
from reflector.db.rooms import Room, rooms_controller
from reflector.redis_cache import RedisAsyncLock
from reflector.services.calendar_meetings import (
    PRECREATE_LOOKAHEAD,
    sync_meeting_for_event,
)
from reflector.settings import settings

logger = structlog.get_logger()

EVENT_WINDOW_DELTA_START = timedelta(hours=-1)
EVENT_WINDOW_DELTA_END = timedelta(hours=24)


def extra_room_urls(room_name: str) -> list[str]:
    """Links to a room under the other addresses the frontend is served at.

    `UI_BASE_URL` is the address the backend writes in its own links. When a
    second frontend runs on another domain, people paste that one's room links
    into calendar events; `UI_EXTRA_BASE_URLS` lists those addresses.
    """
    bases = (settings.UI_EXTRA_BASE_URLS or "").split(",")
    return [
        f"{base.strip().rstrip('/')}/{room_name}"
        for base in bases
        if base.strip().rstrip("/")
    ]


_URL_SCHEME = re.compile(r"^[a-z][a-z0-9+.-]*://", re.IGNORECASE)
_WWW_PREFIX = re.compile(r"^www\.", re.IGNORECASE)


@lru_cache(maxsize=256)
def room_link_pattern(room_url: str) -> re.Pattern[str] | None:
    """Regex that finds a link to the room at `room_url` in free text.

    People type room links by hand, so only the domain (with its base path, if
    any) and the room name have to agree. Ignored on both sides: the scheme, a
    leading `www.`, letter case and repeated or trailing slashes.

    The room name must be a whole path segment right after the address:
    `example.com/team` is not `example.com/teammates`, nor `sub.example.com/team`.

    Returns None when `room_url` has no domain to anchor on.
    """
    bare = _WWW_PREFIX.sub("", _URL_SCHEME.sub("", room_url.strip()))
    parts = [part for part in bare.split("/") if part]
    if len(parts) < 2:
        return None

    return re.compile(
        # Not in the middle of a longer host name.
        r"(?<![\w.-])"
        r"(?:https?://)?(?:www\.)?"
        + "/+".join(re.escape(part) for part in parts)
        # Not the start of a longer room name; a full stop may end a sentence.
        + r"(?![\w%~-]|\.\w)",
        re.IGNORECASE,
    )


class SyncStatus(str, Enum):
    SUCCESS = "success"
    UNCHANGED = "unchanged"
    ERROR = "error"
    SKIPPED = "skipped"


class AttendeeData(TypedDict, total=False):
    email: str | None
    name: str | None
    status: str | None
    role: str | None


class EventData(TypedDict):
    ics_uid: str
    title: str | None
    description: str | None
    location: str | None
    start_time: datetime
    end_time: datetime
    attendees: list[AttendeeData]
    ics_raw_data: str


class SyncStats(TypedDict):
    events_created: int
    events_updated: int
    events_deleted: int


class SyncResultBase(TypedDict):
    status: SyncStatus


class SyncResult(SyncResultBase, total=False):
    hash: str | None
    events_found: int
    total_events: int
    events_created: int
    events_updated: int
    events_deleted: int
    error: str | None
    reason: str | None


class ICSFetchService:
    def __init__(self):
        self.client = httpx.AsyncClient(
            timeout=30.0, headers={"User-Agent": "Reflector/1.0"}
        )

    async def fetch_ics(self, url: str) -> str:
        response = await self.client.get(url)
        response.raise_for_status()

        return response.text

    def parse_ics(self, ics_content: str) -> Calendar:
        return Calendar.from_ical(ics_content)

    def extract_room_events(
        self,
        calendar: Calendar,
        room_name: str,
        room_url: str,
        extra_room_urls: Sequence[str] = (),
    ) -> tuple[list[EventData], int]:
        events = []
        total_events = 0
        now = datetime.now(timezone.utc)
        window_start = now + EVENT_WINDOW_DELTA_START
        window_end = now + EVENT_WINDOW_DELTA_END

        for component in calendar.walk():
            if component.name != "VEVENT":
                continue

            status = component.get("STATUS", "").upper()
            if status == "CANCELLED":
                continue

            # Count total non-cancelled events in the time window
            event_data = self._parse_event(component)
            if event_data and window_start <= event_data["start_time"] <= window_end:
                total_events += 1

                # Check if event matches this room
                if self._event_matches_room(
                    component, room_name, room_url, extra_room_urls
                ):
                    events.append(event_data)

        return events, total_events

    def _event_matches_room(
        self,
        event: Event,
        room_name: str,
        room_url: str,
        extra_room_urls: Sequence[str] = (),
    ) -> bool:
        location = str(event.get("LOCATION", ""))
        description = str(event.get("DESCRIPTION", ""))
        text_to_check = f"{location} {description}"

        # XXX kept as a list of addresses, to later be extended with tinyurl or such too
        for url in (room_url, *extra_room_urls):
            pattern = room_link_pattern(url)
            if pattern and pattern.search(text_to_check):
                return True

        return False

    def _parse_event(self, event: Event) -> EventData | None:
        uid = str(event.get("UID", ""))
        summary = str(event.get("SUMMARY", ""))
        description = str(event.get("DESCRIPTION", ""))
        location = str(event.get("LOCATION", ""))
        dtstart = event.get("DTSTART")
        dtend = event.get("DTEND")

        if not dtstart:
            return None

        # All-day events carry a DATE, not a DATETIME. They are not meetings:
        # pre-creating a room for them at midnight UTC helps nobody.
        if not isinstance(getattr(dtstart, "dt", dtstart), datetime):
            return None

        # Convert fields
        start_time = self._normalize_datetime(
            dtstart.dt if hasattr(dtstart, "dt") else dtstart
        )
        end_time = (
            self._normalize_datetime(dtend.dt if hasattr(dtend, "dt") else dtend)
            if dtend
            else start_time + timedelta(hours=1)
        )
        attendees = self._parse_attendees(event)

        # Get raw event data for storage
        raw_data = event.to_ical().decode("utf-8")

        return {
            "ics_uid": uid,
            "title": summary,
            "description": description,
            "location": location,
            "start_time": start_time,
            "end_time": end_time,
            "attendees": attendees,
            "ics_raw_data": raw_data,
        }

    def _normalize_datetime(self, dt) -> datetime:
        # Ensure datetime is with timezone, if not, assume UTC
        if isinstance(dt, date) and not isinstance(dt, datetime):
            dt = datetime.combine(dt, datetime.min.time())
            dt = pytz.UTC.localize(dt)
        elif isinstance(dt, datetime):
            if dt.tzinfo is None:
                dt = pytz.UTC.localize(dt)
            else:
                dt = dt.astimezone(pytz.UTC)

        return dt

    def _parse_attendees(self, event: Event) -> list[AttendeeData]:
        # Extracts attendee information from both ATTENDEE and ORGANIZER properties.
        # Handles malformed comma-separated email addresses in single ATTENDEE fields
        # by splitting them into separate attendee entries. Returns a list of attendee
        # data including email, name, status, and role information.
        final_attendees = []

        attendees = event.get("ATTENDEE", [])
        if not isinstance(attendees, list):
            attendees = [attendees]
        for att in attendees:
            email_str = str(att).replace("mailto:", "") if att else None

            # Handle malformed comma-separated email addresses in a single ATTENDEE field
            if email_str and "," in email_str:
                # Split comma-separated emails and create separate attendee entries
                email_parts = [email.strip() for email in email_str.split(",")]
                for email in email_parts:
                    if email and "@" in email:
                        clean_email = email.replace("MAILTO:", "").replace(
                            "mailto:", ""
                        )
                        att_data: AttendeeData = {
                            "email": clean_email,
                            "name": att.params.get("CN")
                            if hasattr(att, "params") and email == email_parts[0]
                            else None,
                            "status": att.params.get("PARTSTAT")
                            if hasattr(att, "params") and email == email_parts[0]
                            else None,
                            "role": att.params.get("ROLE")
                            if hasattr(att, "params") and email == email_parts[0]
                            else None,
                        }
                        final_attendees.append(att_data)
            else:
                # Normal single attendee
                att_data: AttendeeData = {
                    "email": email_str,
                    "name": att.params.get("CN") if hasattr(att, "params") else None,
                    "status": att.params.get("PARTSTAT")
                    if hasattr(att, "params")
                    else None,
                    "role": att.params.get("ROLE") if hasattr(att, "params") else None,
                }
                final_attendees.append(att_data)

        # Add organizer
        organizer = event.get("ORGANIZER")
        if organizer:
            org_email = (
                str(organizer).replace("mailto:", "").replace("MAILTO:", "")
                if organizer
                else None
            )
            org_data: AttendeeData = {
                "email": org_email,
                "name": organizer.params.get("CN")
                if hasattr(organizer, "params")
                else None,
                "role": "ORGANIZER",
            }
            final_attendees.append(org_data)

        return final_attendees


class ICSSyncService:
    def __init__(self):
        self.fetch_service = ICSFetchService()

    async def sync_room_calendar(self, room: Room) -> SyncResult:
        async with RedisAsyncLock(
            f"ics_sync_room:{room.id}", skip_if_locked=True
        ) as lock:
            if not lock.acquired:
                logger.warning("ICS sync already in progress for room", room_id=room.id)
                return {
                    "status": SyncStatus.SKIPPED,
                    "reason": "Sync already in progress",
                }

            return await self._sync_room_calendar(room)

    async def _sync_room_calendar(self, room: Room) -> SyncResult:
        if not room.ics_enabled or not room.ics_url:
            return {"status": SyncStatus.SKIPPED, "reason": "ICS not configured"}

        try:
            if not self._should_sync(room):
                return {"status": SyncStatus.SKIPPED, "reason": "Not time to sync yet"}

            ics_content = await self.fetch_service.fetch_ics(room.ics_url)
            calendar = self.fetch_service.parse_ics(ics_content)

            content_hash = hashlib.md5(ics_content.encode()).hexdigest()

            # Extract matching events
            room_url = f"{settings.UI_BASE_URL}/{room.name}"
            events, total_events = self.fetch_service.extract_room_events(
                calendar, room.name, room_url, extra_room_urls(room.name)
            )
            sync_result = await self._sync_events_to_database(room, events)

            # Update room sync metadata
            await rooms_controller.update(
                room,
                {
                    "ics_last_sync": datetime.now(timezone.utc),
                    "ics_last_etag": content_hash,
                },
                mutate=False,
            )

            return {
                "status": SyncStatus.SUCCESS,
                "hash": content_hash,
                "events_found": len(events),
                "total_events": total_events,
                **sync_result,
            }

        except Exception as e:
            logger.error("Failed to sync ICS for room", room_id=room.id, error=str(e))
            return {"status": SyncStatus.ERROR, "error": str(e)}

    def _should_sync(self, room: Room) -> bool:
        if not room.ics_last_sync:
            return True

        time_since_sync = datetime.now(timezone.utc) - room.ics_last_sync
        return time_since_sync.total_seconds() >= room.ics_fetch_interval

    def _event_data_changed(self, existing: CalendarEvent, new_data: EventData) -> bool:
        """Check if event data has changed by comparing relevant fields.

        IMPORTANT: When adding fields to CalendarEvent/EventData, update this method
        and the _COMPARED_FIELDS set below for runtime validation.
        """
        # Fields that come from ICS and should trigger updates when changed
        _COMPARED_FIELDS = {
            "title",
            "description",
            "start_time",
            "end_time",
            "location",
            "attendees",
            "ics_raw_data",
        }

        # Runtime exhaustiveness check: ensure we're comparing all EventData fields
        event_data_fields = set(EventData.__annotations__.keys()) - {"ics_uid"}
        if event_data_fields != _COMPARED_FIELDS:
            missing = event_data_fields - _COMPARED_FIELDS
            extra = _COMPARED_FIELDS - event_data_fields
            raise RuntimeError(
                f"_event_data_changed() field mismatch: "
                f"missing={missing}, extra={extra}. "
                f"Update the comparison logic when adding/removing fields."
            )

        return (
            existing.title != new_data["title"]
            or existing.description != new_data["description"]
            or existing.start_time != new_data["start_time"]
            or existing.end_time != new_data["end_time"]
            or existing.location != new_data["location"]
            or existing.attendees != new_data["attendees"]
            or existing.ics_raw_data != new_data["ics_raw_data"]
        )

    async def _sync_events_to_database(
        self, room: Room, events: list[EventData]
    ) -> SyncStats:
        created = 0
        updated = 0
        now = datetime.now(timezone.utc)

        current_ics_uids = []
        stored_events: list[CalendarEvent] = []

        for event_data in events:
            calendar_event = CalendarEvent(room_id=room.id, **event_data)
            existing = await calendar_events_controller.get_by_ics_uid(
                room.id, event_data["ics_uid"]
            )

            if existing:
                # An event that left the feed and came back is soft-deleted in
                # the DB; store it again even when nothing else changed.
                if existing.is_deleted or self._event_data_changed(
                    existing, event_data
                ):
                    updated += 1
                    stored = await calendar_events_controller.upsert(calendar_event)
                else:
                    stored = existing
            else:
                created += 1
                stored = await calendar_events_controller.upsert(calendar_event)

            stored_events.append(stored)
            current_ics_uids.append(event_data["ics_uid"])

        # Soft delete events that are no longer in calendar
        deleted = await calendar_events_controller.soft_delete_missing(
            room.id, current_ics_uids
        )

        # Give events that are about to start, or already running, their
        # meeting now rather than on the next beat tick. Errors are logged
        # inside and never fail the sync.
        for event in stored_events:
            if event.start_time <= now + PRECREATE_LOOKAHEAD and event.end_time > now:
                await sync_meeting_for_event(event, room, now)

        return {
            "events_created": created,
            "events_updated": updated,
            "events_deleted": deleted,
        }


ics_sync_service = ICSSyncService()

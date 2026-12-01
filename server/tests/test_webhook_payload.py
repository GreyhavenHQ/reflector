"""The room webhook payload for a completed transcript."""

import pytest

from reflector.db.rooms import rooms_controller
from reflector.db.transcripts import SourceKind, transcripts_controller
from reflector.utils.webhook import WebhookPayload, fetch_transcript_webhook_payload


async def _room(name: str):
    return await rooms_controller.add(
        name=name,
        user_id="webhook-user",
        zulip_auto_post=False,
        zulip_stream="",
        zulip_topic="",
        is_locked=False,
        room_mode="normal",
        recording_type="cloud",
        recording_trigger="automatic-2nd-participant",
        is_shared=False,
        webhook_url="https://example.com/hook",
        webhook_secret="secret",
    )


@pytest.mark.asyncio
async def test_payload_carries_the_transcript_language():
    room = await _room("webhook-lang-room")
    transcript = await transcripts_controller.add(
        "with language",
        source_kind=SourceKind.FILE,
        source_language="fr",
        target_language="en",
        user_id="webhook-user",
        room_id=room.id,
    )

    payload = await fetch_transcript_webhook_payload(transcript.id, room.id)

    assert isinstance(payload, WebhookPayload)
    assert payload.transcript.source_language == "fr"
    assert payload.transcript.target_language == "en"


@pytest.mark.asyncio
async def test_payload_is_built_for_a_transcript_without_a_language():
    """A transcript created with auto-detect has no source language.

    The payload used to require one, so the webhook was never sent for it.
    """
    room = await _room("webhook-auto-room")
    transcript = await transcripts_controller.add(
        "auto-detected",
        source_kind=SourceKind.FILE,
        source_language=None,
        target_language="en",
        user_id="webhook-user",
        room_id=room.id,
    )

    payload = await fetch_transcript_webhook_payload(transcript.id, room.id)

    assert isinstance(payload, WebhookPayload)
    assert payload.transcript.source_language is None
    assert payload.transcript.target_language == "en"
    # It also has to survive being written out as JSON for the request body.
    assert '"source_language":null' in payload.model_dump_json()

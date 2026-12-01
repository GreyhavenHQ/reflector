from datetime import datetime, timedelta, timezone
from typing import Annotated, Literal, Optional, assert_never

import jwt
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi_pagination import Page
from fastapi_pagination.ext.databases import apaginate
from pydantic import (
    AwareDatetime,
    BaseModel,
    Discriminator,
    Field,
    constr,
    field_serializer,
)

import reflector.auth as auth
from reflector.db import get_database
from reflector.db.meetings import meetings_controller
from reflector.db.recordings import recordings_controller
from reflector.db.rooms import rooms_controller
from reflector.db.search import (
    DEFAULT_SEARCH_LIMIT,
    SearchLimit,
    SearchLimitBase,
    SearchOffset,
    SearchOffsetBase,
    SearchParameters,
    SearchQuery,
    SearchResult,
    SearchTotal,
    search_controller,
    search_query_adapter,
)
from reflector.db.transcripts import (
    SortOrder,
    SourceKind,
    TranscriptParticipant,
    TranscriptScope,
    TranscriptSortField,
    TranscriptStatus,
    TranscriptTopic,
    transcripts_controller,
)
from reflector.db.users import user_controller
from reflector.email import is_email_configured, send_transcript_email
from reflector.processors.types import Transcript as ProcessorTranscript
from reflector.processors.types import Word
from reflector.schemas.transcript_formats import TranscriptFormat, TranscriptSegment
from reflector.settings import settings
from reflector.utils.transcript_formats import (
    topics_to_webvtt_named,
    transcript_to_json_segments,
    transcript_to_text,
    transcript_to_text_timestamped,
)
from reflector.ws_manager import get_ws_manager
from reflector.zulip import (
    InvalidMessageError,
    get_zulip_message,
    send_message_to_zulip,
    update_zulip_message,
)

router = APIRouter()

ALGORITHM = "HS256"
DOWNLOAD_EXPIRE_MINUTES = 60


async def _get_is_multitrack(transcript) -> bool:
    """Detect if transcript is from multitrack recording."""
    if not transcript.recording_id:
        return False
    recording = await recordings_controller.get_by_id(transcript.recording_id)
    return recording is not None and recording.is_multitrack


def create_access_token(data: dict, expires_delta: timedelta):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + expires_delta
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


# ==============================================================
# Transcripts list
# ==============================================================


class GetTranscriptMinimal(BaseModel):
    id: str
    user_id: str | None
    name: str
    status: TranscriptStatus
    locked: bool
    duration: float
    title: str | None
    short_summary: str | None
    long_summary: str | None
    created_at: datetime
    share_mode: str = Field("private")
    source_language: str | None
    target_language: str | None
    reviewed: bool
    meeting_id: str | None

    @field_serializer("created_at", when_used="json")
    def serialize_datetime(self, dt: datetime) -> str:
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.isoformat()

    source_kind: SourceKind
    room_id: str | None = None
    room_name: str | None = None
    audio_deleted: bool | None = None
    change_seq: int | None = None
    has_cloud_video: bool = False
    cloud_video_duration: int | None = None
    speaker_count: int = 0


class TranscriptParticipantWithEmail(TranscriptParticipant):
    email: str | None = None


class GetTranscriptWithParticipants(GetTranscriptMinimal):
    participants: list[TranscriptParticipantWithEmail] | None


class GetTranscriptWithText(GetTranscriptWithParticipants):
    """
    Transcript response with plain text format.

    Format: Speaker names followed by their dialogue, one line per segment.
    Example:
        John Smith: Hello everyone
        Jane Doe: Hi there
    """

    transcript_format: Literal["text"] = "text"
    transcript: str


class GetTranscriptWithTextTimestamped(GetTranscriptWithParticipants):
    """
    Transcript response with timestamped text format.

    Format: [MM:SS] timestamp prefix before each speaker and dialogue.
    Example:
        [00:00] John Smith: Hello everyone
        [00:05] Jane Doe: Hi there
    """

    transcript_format: Literal["text-timestamped"] = "text-timestamped"
    transcript: str


class GetTranscriptWithWebVTTNamed(GetTranscriptWithParticipants):
    """
    Transcript response in WebVTT subtitle format with participant names.

    Format: Standard WebVTT with voice tags using participant names.
    Example:
        WEBVTT

        00:00:00.000 --> 00:00:05.000
        <v John Smith>Hello everyone
    """

    transcript_format: Literal["webvtt-named"] = "webvtt-named"
    transcript: str


class GetTranscriptWithJSON(GetTranscriptWithParticipants):
    """
    Transcript response as structured JSON segments.

    Format: Array of segment objects with speaker info, text, and timing.
    Example:
        [
            {
                "speaker": 0,
                "speaker_name": "John Smith",
                "text": "Hello everyone",
                "start": 0.0,
                "end": 5.0
            }
        ]
    """

    transcript_format: Literal["json"] = "json"
    transcript: list[TranscriptSegment]


GetTranscript = Annotated[
    GetTranscriptWithText
    | GetTranscriptWithTextTimestamped
    | GetTranscriptWithWebVTTNamed
    | GetTranscriptWithJSON,
    Discriminator("transcript_format"),
]


class CreateTranscript(BaseModel):
    name: str
    # Left out, it is English, as it always was. An explicit null asks for
    # auto-detect: the pipeline then omits the `language` param so the
    # transcription backend (Whisper / Parakeet) detects the source.
    source_language: str | None = Field("en")
    target_language: str = Field("en")
    source_kind: SourceKind | None = None
    # Optional room to file the transcript under. Must be one the caller can
    # see in the rooms list: their own, or a shared one.
    room_id: str | None = None


class UpdateTranscript(BaseModel):
    name: Optional[str] = Field(None)
    locked: Optional[bool] = Field(None)
    title: Optional[str] = Field(None)
    short_summary: Optional[str] = Field(None)
    long_summary: Optional[str] = Field(None)
    share_mode: Optional[Literal["public", "semi-private", "private"]] = Field(None)
    participants: Optional[list[TranscriptParticipant]] = Field(None)
    reviewed: Optional[bool] = Field(None)
    audio_deleted: Optional[bool] = Field(None)


class DeletionStatus(BaseModel):
    status: str


SearchQueryParamBase = constr(min_length=0, strip_whitespace=True)
SearchQueryParam = Annotated[
    SearchQueryParamBase, Query(description="Search query text")
]


# http and api standards accept "q="; we would like to handle it as the absence of query, not as "empty string query"
def parse_search_query_param(q: SearchQueryParam) -> SearchQuery | None:
    if q == "":
        return None
    return search_query_adapter.validate_python(q)


SearchLimitParam = Annotated[SearchLimitBase, Query(description="Results per page")]
SearchOffsetParam = Annotated[
    SearchOffsetBase, Query(description="Number of results to skip")
]

SearchFromDatetimeParam = Annotated[
    AwareDatetime | None,
    Query(
        alias="from",
        description="Filter transcripts created on or after this datetime (ISO 8601 with timezone)",
    ),
]
SearchToDatetimeParam = Annotated[
    AwareDatetime | None,
    Query(
        alias="to",
        description="Filter transcripts created on or before this datetime (ISO 8601 with timezone)",
    ),
]


class SearchResponse(BaseModel):
    results: list[SearchResult]
    total: SearchTotal
    query: SearchQuery | None = None
    limit: SearchLimit
    offset: SearchOffset


def _check_scope(scope: TranscriptScope, user_id: str | None) -> None:
    if scope == "attended" and not user_id:
        raise HTTPException(
            status_code=401,
            detail="Authentication required to view attended meetings",
        )


@router.get("/transcripts", response_model=Page[GetTranscriptMinimal])
async def transcripts_list(
    user: Annotated[
        Optional[auth.UserInfo], Depends(auth.current_user_optional_if_public_mode)
    ],
    source_kind: SourceKind | None = None,
    room_id: str | None = None,
    search_term: str | None = None,
    change_seq_from: int | None = None,
    sort_by: TranscriptSortField | None = None,
    scope: TranscriptScope = "all",
    from_datetime: SearchFromDatetimeParam = None,
    to_datetime: SearchToDatetimeParam = None,
    sort_order: SortOrder | None = None,
):
    user_id = user["sub"] if user else None
    _check_scope(scope, user_id)

    if from_datetime and to_datetime and from_datetime > to_datetime:
        raise HTTPException(
            status_code=400, detail="'from' must be less than or equal to 'to'"
        )

    # Without sort_order each field keeps the direction it always had:
    # created_at (also the default field) newest first, change_seq ascending
    # for checkpoint-based polling. duration defaults to longest first.
    sort_field = sort_by or "created_at"
    if sort_order is None:
        descending = sort_field != "change_seq"
    else:
        descending = sort_order == "desc"
    order_by = f"-{sort_field}" if descending else sort_field

    return await apaginate(
        get_database(),
        await transcripts_controller.get_all(
            user_id=user_id,
            scope=scope,
            source_kind=SourceKind(source_kind) if source_kind else None,
            room_id=room_id,
            search_term=search_term,
            order_by=order_by,
            change_seq_from=change_seq_from,
            from_datetime=from_datetime,
            to_datetime=to_datetime,
            return_query=True,
        ),
    )


@router.get("/transcripts/search", response_model=SearchResponse)
async def transcripts_search(
    q: SearchQueryParam,
    limit: SearchLimitParam = DEFAULT_SEARCH_LIMIT,
    offset: SearchOffsetParam = 0,
    room_id: Optional[str] = None,
    source_kind: Optional[SourceKind] = None,
    from_datetime: SearchFromDatetimeParam = None,
    to_datetime: SearchToDatetimeParam = None,
    include_deleted: bool = False,
    scope: TranscriptScope = "all",
    sort_by: Literal["created_at", "duration"] | None = None,
    sort_order: SortOrder | None = None,
    user: Annotated[
        Optional[auth.UserInfo], Depends(auth.current_user_optional_if_public_mode)
    ] = None,
):
    """Full-text search across transcript titles and content.

    Results are ordered by relevance (or by deletion date in the trash) unless
    `sort_by` or `sort_order` is given.
    """
    user_id = user["sub"] if user else None

    _check_scope(scope, user_id)

    if scope == "attended" and include_deleted:
        raise HTTPException(
            status_code=400,
            detail="scope 'attended' cannot be combined with 'include_deleted'",
        )

    if include_deleted and not user_id:
        raise HTTPException(
            status_code=401,
            detail="Authentication required to view deleted transcripts",
        )

    if from_datetime and to_datetime and from_datetime > to_datetime:
        raise HTTPException(
            status_code=400, detail="'from' must be less than or equal to 'to'"
        )

    search_params = SearchParameters(
        query_text=parse_search_query_param(q),
        limit=limit,
        offset=offset,
        user_id=user_id,
        room_id=room_id,
        source_kind=source_kind,
        from_datetime=from_datetime,
        to_datetime=to_datetime,
        include_deleted=include_deleted,
        scope=scope,
        sort_by=sort_by,
        sort_order=sort_order,
    )

    results, total = await search_controller.search_transcripts(search_params)

    return SearchResponse(
        results=results,
        total=total,
        query=search_params.query_text,
        limit=search_params.limit,
        offset=search_params.offset,
    )


@router.post("/transcripts", response_model=GetTranscriptWithParticipants)
async def transcripts_create(
    info: CreateTranscript,
    user: Annotated[
        Optional[auth.UserInfo], Depends(auth.current_user_optional_if_public_mode)
    ],
):
    user_id = user["sub"] if user else None

    room_id = info.room_id or None
    if room_id:
        # Same visibility rule as GET /rooms. A room the caller cannot see is
        # reported as missing, so its existence is not revealed.
        room = await rooms_controller.get_by_id(room_id)
        if not room or not (
            room.is_shared or (user_id is not None and room.user_id == user_id)
        ):
            raise HTTPException(status_code=404, detail="Room not found")

    transcript = await transcripts_controller.add(
        info.name,
        source_kind=info.source_kind or SourceKind.LIVE,
        source_language=info.source_language,
        target_language=info.target_language,
        user_id=user_id,
        room_id=room_id,
    )

    if user_id:
        await get_ws_manager().send_json(
            room_id=f"user:{user_id}",
            message={"event": "TRANSCRIPT_CREATED", "data": {"id": transcript.id}},
        )

    return transcript


# ==============================================================
# Single transcript
# ==============================================================


class GetTranscriptSegmentTopic(BaseModel):
    text: str
    start: float
    speaker: int
    translation: str | None = None


def _norm_segment_text(text: str) -> str:
    """Whitespace-collapsed lowercase key used to match an as_segments() text
    back to a TRANSCRIPT event's text, since the segment is reconstructed
    from words and may differ from the event text in whitespace only."""
    return " ".join(text.lower().split())


def _build_translation_map(events: list) -> dict[str, str]:
    """Build a {normalized_text -> translation} lookup from a transcript's
    TRANSCRIPT events. Used by the topics endpoint to surface translations
    that were captured live but never threaded into the topic/word model."""
    out: dict[str, str] = {}
    for ev in events or []:
        if getattr(ev, "event", None) != "TRANSCRIPT":
            continue
        data = getattr(ev, "data", None) or {}
        text = (data.get("text") or "").strip()
        translation = data.get("translation")
        if text and translation:
            out[_norm_segment_text(text)] = translation
    return out


class GetTranscriptTopic(BaseModel):
    id: str
    title: str
    summary: str
    timestamp: float
    duration: float | None
    transcript: str
    segments: list[GetTranscriptSegmentTopic] = []

    @classmethod
    def from_transcript_topic(
        cls,
        topic: TranscriptTopic,
        is_multitrack: bool = False,
        translations: dict[str, str] | None = None,
    ):
        tmap = translations or {}
        if not topic.words:
            # In previous version, words were missing
            # Just output a segment with speaker 0
            text = topic.transcript
            duration = None
            segments = [
                GetTranscriptSegmentTopic(
                    text=topic.transcript,
                    start=topic.timestamp,
                    speaker=0,
                    translation=tmap.get(_norm_segment_text(topic.transcript)),
                )
            ]
        else:
            # New versions include words
            transcript = ProcessorTranscript(words=topic.words)
            text = transcript.text
            duration = transcript.duration
            segments = [
                GetTranscriptSegmentTopic(
                    text=segment.text,
                    start=segment.start,
                    speaker=segment.speaker,
                    translation=tmap.get(_norm_segment_text(segment.text)),
                )
                for segment in transcript.as_segments(is_multitrack)
            ]
        return cls(
            id=topic.id,
            title=topic.title,
            summary=topic.summary,
            timestamp=topic.timestamp,
            transcript=text,
            segments=segments,
            duration=duration,
        )


class GetTranscriptTopicWithWords(GetTranscriptTopic):
    words: list[Word] = []

    @classmethod
    def from_transcript_topic(
        cls,
        topic: TranscriptTopic,
        is_multitrack: bool = False,
        translations: dict[str, str] | None = None,
    ):
        instance = super().from_transcript_topic(
            topic, is_multitrack, translations=translations
        )
        if topic.words:
            instance.words = topic.words
        return instance


class SpeakerWords(BaseModel):
    speaker: int
    words: list[Word]


class GetTranscriptTopicWithWordsPerSpeaker(GetTranscriptTopic):
    words_per_speaker: list[SpeakerWords] = []

    @classmethod
    def from_transcript_topic(
        cls,
        topic: TranscriptTopic,
        is_multitrack: bool = False,
        translations: dict[str, str] | None = None,
    ):
        instance = super().from_transcript_topic(
            topic, is_multitrack, translations=translations
        )
        if topic.words:
            words_per_speakers = []
            # group words by speaker
            words = []
            for word in topic.words:
                if words and words[-1].speaker != word.speaker:
                    words_per_speakers.append(
                        SpeakerWords(
                            speaker=words[-1].speaker,
                            words=words,
                        )
                    )
                    words = []
                words.append(word)
            if words:
                words_per_speakers.append(
                    SpeakerWords(
                        speaker=words[-1].speaker,
                        words=words,
                    )
                )

            instance.words_per_speaker = words_per_speakers

        return instance


@router.get("/transcripts/{transcript_id}", response_model=GetTranscript)
async def transcript_get(
    transcript_id: str,
    user: Annotated[Optional[auth.UserInfo], Depends(auth.current_user_optional)],
    transcript_format: TranscriptFormat = "text",
):
    user_id = user["sub"] if user else None
    transcript = await transcripts_controller.get_by_id_for_http(
        transcript_id, user_id=user_id
    )

    is_multitrack = await _get_is_multitrack(transcript)

    room_name = None
    if transcript.room_id:
        room = await rooms_controller.get_by_id(transcript.room_id)
        room_name = room.name if room else None

    participants = []
    if transcript.participants:
        user_ids = [p.user_id for p in transcript.participants if p.user_id is not None]
        users_dict = await user_controller.get_by_ids(user_ids) if user_ids else {}
        for p in transcript.participants:
            user = users_dict.get(p.user_id) if p.user_id else None
            participants.append(
                TranscriptParticipantWithEmail(
                    **p.model_dump(), email=user.email if user else None
                )
            )

    has_cloud_video = False
    cloud_video_duration = None
    if transcript.meeting_id:
        meeting = await meetings_controller.get_by_id(transcript.meeting_id)
        if meeting and meeting.daily_composed_video_s3_key:
            has_cloud_video = True
            cloud_video_duration = meeting.daily_composed_video_duration

    base_data = {
        "id": transcript.id,
        "user_id": transcript.user_id,
        "name": transcript.name,
        "status": transcript.status,
        "locked": transcript.locked,
        "duration": transcript.duration,
        "title": transcript.title,
        "short_summary": transcript.short_summary,
        "long_summary": transcript.long_summary,
        "action_items": transcript.action_items,
        "created_at": transcript.created_at,
        "share_mode": transcript.share_mode,
        "source_language": transcript.source_language,
        "target_language": transcript.target_language,
        "reviewed": transcript.reviewed,
        "meeting_id": transcript.meeting_id,
        "source_kind": transcript.source_kind,
        "room_id": transcript.room_id,
        "room_name": room_name,
        "audio_deleted": transcript.audio_deleted,
        "change_seq": transcript.change_seq,
        "participants": participants,
        "has_cloud_video": has_cloud_video,
        "cloud_video_duration": cloud_video_duration,
    }

    if transcript_format == "text":
        return GetTranscriptWithText(
            **base_data,
            transcript_format="text",
            transcript=transcript_to_text(
                transcript.topics, transcript.participants, is_multitrack
            ),
        )
    elif transcript_format == "text-timestamped":
        return GetTranscriptWithTextTimestamped(
            **base_data,
            transcript_format="text-timestamped",
            transcript=transcript_to_text_timestamped(
                transcript.topics, transcript.participants, is_multitrack
            ),
        )
    elif transcript_format == "webvtt-named":
        return GetTranscriptWithWebVTTNamed(
            **base_data,
            transcript_format="webvtt-named",
            transcript=topics_to_webvtt_named(
                transcript.topics, transcript.participants, is_multitrack
            ),
        )
    elif transcript_format == "json":
        return GetTranscriptWithJSON(
            **base_data,
            transcript_format="json",
            transcript=transcript_to_json_segments(
                transcript.topics, transcript.participants, is_multitrack
            ),
        )
    else:
        assert_never(transcript_format)


@router.patch(
    "/transcripts/{transcript_id}", response_model=GetTranscriptWithParticipants
)
async def transcript_update(
    transcript_id: str,
    info: UpdateTranscript,
    user: Annotated[auth.UserInfo, Depends(auth.current_user)],
):
    user_id = user["sub"]
    transcript = await transcripts_controller.get_by_id_for_http(
        transcript_id, user_id=user_id
    )
    if not transcripts_controller.user_can_mutate(transcript, user_id):
        raise HTTPException(status_code=403, detail="Not authorized")
    values = info.dict(exclude_unset=True)
    updated_transcript = await transcripts_controller.update(transcript, values)
    return updated_transcript


@router.delete("/transcripts/{transcript_id}", response_model=DeletionStatus)
async def transcript_delete(
    transcript_id: str,
    user: Annotated[auth.UserInfo, Depends(auth.current_user)],
):
    user_id = user["sub"]
    transcript = await transcripts_controller.get_by_id(transcript_id)
    if not transcript:
        raise HTTPException(status_code=404, detail="Transcript not found")
    if not transcripts_controller.user_can_mutate(transcript, user_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    await transcripts_controller.remove_by_id(transcript.id, user_id=user_id)
    await get_ws_manager().send_json(
        room_id=f"user:{user_id}",
        message={"event": "TRANSCRIPT_DELETED", "data": {"id": transcript.id}},
    )
    return DeletionStatus(status="ok")


@router.post("/transcripts/{transcript_id}/restore", response_model=DeletionStatus)
async def transcript_restore(
    transcript_id: str,
    user: Annotated[auth.UserInfo, Depends(auth.current_user)],
):
    """Restore a soft-deleted transcript."""
    user_id = user["sub"]
    transcript = await transcripts_controller.get_by_id(transcript_id)
    if not transcript:
        raise HTTPException(status_code=404, detail="Transcript not found")
    if transcript.deleted_at is None:
        raise HTTPException(status_code=400, detail="Transcript is not deleted")
    if not transcripts_controller.user_can_mutate(transcript, user_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    await transcripts_controller.restore_by_id(transcript.id, user_id=user_id)
    await get_ws_manager().send_json(
        room_id=f"user:{user_id}",
        message={"event": "TRANSCRIPT_RESTORED", "data": {"id": transcript.id}},
    )
    return DeletionStatus(status="ok")


@router.delete("/transcripts/{transcript_id}/destroy", response_model=DeletionStatus)
async def transcript_destroy(
    transcript_id: str,
    user: Annotated[auth.UserInfo, Depends(auth.current_user)],
):
    """Permanently delete a transcript and all associated files."""
    user_id = user["sub"]
    transcript = await transcripts_controller.get_by_id(transcript_id)
    if not transcript:
        raise HTTPException(status_code=404, detail="Transcript not found")
    if transcript.deleted_at is None:
        raise HTTPException(
            status_code=400, detail="Transcript must be soft-deleted first"
        )
    if not transcripts_controller.user_can_mutate(transcript, user_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    await transcripts_controller.hard_delete(transcript.id)
    await get_ws_manager().send_json(
        room_id=f"user:{user_id}",
        message={"event": "TRANSCRIPT_DELETED", "data": {"id": transcript.id}},
    )
    return DeletionStatus(status="ok")


@router.get(
    "/transcripts/{transcript_id}/topics",
    response_model=list[GetTranscriptTopic],
)
async def transcript_get_topics(
    transcript_id: str,
    user: Annotated[Optional[auth.UserInfo], Depends(auth.current_user_optional)],
):
    user_id = user["sub"] if user else None
    transcript = await transcripts_controller.get_by_id_for_http(
        transcript_id, user_id=user_id
    )

    is_multitrack = await _get_is_multitrack(transcript)
    translations = _build_translation_map(transcript.events)

    # convert to GetTranscriptTopic
    return [
        GetTranscriptTopic.from_transcript_topic(
            topic, is_multitrack, translations=translations
        )
        for topic in transcript.topics
    ]


@router.get(
    "/transcripts/{transcript_id}/topics/with-words",
    response_model=list[GetTranscriptTopicWithWords],
)
async def transcript_get_topics_with_words(
    transcript_id: str,
    user: Annotated[Optional[auth.UserInfo], Depends(auth.current_user_optional)],
):
    user_id = user["sub"] if user else None
    transcript = await transcripts_controller.get_by_id_for_http(
        transcript_id, user_id=user_id
    )

    is_multitrack = await _get_is_multitrack(transcript)
    translations = _build_translation_map(transcript.events)

    # convert to GetTranscriptTopicWithWords
    return [
        GetTranscriptTopicWithWords.from_transcript_topic(
            topic, is_multitrack, translations=translations
        )
        for topic in transcript.topics
    ]


@router.get(
    "/transcripts/{transcript_id}/topics/{topic_id}/words-per-speaker",
    response_model=GetTranscriptTopicWithWordsPerSpeaker,
)
async def transcript_get_topics_with_words_per_speaker(
    transcript_id: str,
    topic_id: str,
    user: Annotated[Optional[auth.UserInfo], Depends(auth.current_user_optional)],
):
    user_id = user["sub"] if user else None
    transcript = await transcripts_controller.get_by_id_for_http(
        transcript_id, user_id=user_id
    )

    is_multitrack = await _get_is_multitrack(transcript)

    # get the topic from the transcript
    topic = next((t for t in transcript.topics if t.id == topic_id), None)
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    # convert to GetTranscriptTopicWithWordsPerSpeaker
    return GetTranscriptTopicWithWordsPerSpeaker.from_transcript_topic(
        topic, is_multitrack
    )


@router.post("/transcripts/{transcript_id}/zulip")
async def transcript_post_to_zulip(
    transcript_id: str,
    stream: str,
    topic: str,
    include_topics: bool,
    user: Annotated[auth.UserInfo, Depends(auth.current_user)],
):
    user_id = user["sub"]
    transcript = await transcripts_controller.get_by_id_for_http(
        transcript_id, user_id=user_id
    )
    if not transcript:
        raise HTTPException(status_code=404, detail="Transcript not found")
    content = get_zulip_message(transcript, include_topics)

    message_updated = False
    if transcript.zulip_message_id:
        try:
            await update_zulip_message(
                transcript.zulip_message_id, stream, topic, content
            )
            message_updated = True
        except InvalidMessageError:
            pass

    if not message_updated:
        response = await send_message_to_zulip(stream, topic, content)
        await transcripts_controller.update(
            transcript, {"zulip_message_id": response["id"]}
        )


class SendEmailRequest(BaseModel):
    email: str


class SendEmailResponse(BaseModel):
    sent: int


@router.post("/transcripts/{transcript_id}/email", response_model=SendEmailResponse)
async def transcript_send_email(
    transcript_id: str,
    request: SendEmailRequest,
    user: Annotated[Optional[auth.UserInfo], Depends(auth.current_user_optional)],
):
    if not is_email_configured():
        raise HTTPException(status_code=400, detail="Email not configured")
    user_id = user["sub"] if user else None
    transcript = await transcripts_controller.get_by_id_for_http(
        transcript_id, user_id=user_id
    )
    if not transcript:
        raise HTTPException(status_code=404, detail="Transcript not found")
    sent = await send_transcript_email(
        [request.email], transcript, include_link=(transcript.share_mode == "public")
    )
    return SendEmailResponse(sent=sent)

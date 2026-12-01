from typing import Annotated, Optional, assert_never

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

import reflector.auth as auth
from reflector.db.transcripts import transcripts_controller
from reflector.hatchet.broadcast import set_status_and_broadcast
from reflector.logger import logger
from reflector.services.transcript_process import (
    ProcessError,
    ValidationAlreadyScheduled,
    ValidationError,
    ValidationLocked,
    ValidationOk,
    dispatch_transcript_processing,
    prepare_transcript_processing,
    validate_transcript_for_processing,
)

router = APIRouter()


class ProcessStatus(BaseModel):
    status: str


@router.post("/transcripts/{transcript_id}/process")
async def transcript_process(
    transcript_id: str,
    user: Annotated[
        Optional[auth.UserInfo], Depends(auth.current_user_optional_if_public_mode)
    ],
) -> ProcessStatus:
    user_id = user["sub"] if user else None
    transcript = await transcripts_controller.get_by_id_for_http(
        transcript_id, user_id=user_id
    )

    validation = await validate_transcript_for_processing(transcript)
    if isinstance(validation, ValidationLocked):
        raise HTTPException(status_code=400, detail=validation.detail)
    elif isinstance(validation, ValidationError):
        raise HTTPException(status_code=400, detail=validation.detail)
    elif isinstance(validation, ValidationAlreadyScheduled):
        return ProcessStatus(status=validation.detail)
    elif isinstance(validation, ValidationOk):
        pass
    else:
        assert_never(validation)

    config = await prepare_transcript_processing(validation)

    if isinstance(config, ProcessError):
        raise HTTPException(status_code=500, detail=config.detail)
    else:
        await dispatch_transcript_processing(config, force=True)
        # Report "processing" as soon as the run is queued. The pipeline sets the
        # same status in its first task, but that only runs once a worker picks
        # the job up, which left the UI on the old status for several seconds.
        await set_status_and_broadcast(transcript_id, "processing", logger=logger)
        return ProcessStatus(status="ok")

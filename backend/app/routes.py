from typing import Literal

from fastapi import APIRouter, Body, HTTPException, Path, Query, Response

from . import storage
from .schemas import SortField, Status, TelemetryCreate, TelemetryRead

router = APIRouter(prefix="/telemetry", tags=["telemetry"])

# only for the /docs page
NOT_FOUND = {404: {"description": "Telemetry entry not found"}}


@router.get("", status_code=200, response_model=list[TelemetryRead])
def list_telemetry(
    response: Response,
    satellite_id: str | None = Query(None, alias="satelliteId"),
    status: Status | None = Query(None),
    sort_by: SortField = Query("timestamp", alias="sortBy"),
    order: Literal["asc", "desc"] = Query("desc"),
    limit: int | None = Query(None, ge=1),
    offset: int = Query(0, ge=0),
):
    # no limit -> everything, per the spec
    items, total = storage.list_telemetry(
        satellite_id=satellite_id,
        status=status,
        sort_by=sort_by,
        order=order,
        limit=limit,
        offset=offset,
    )

    # body stays a plain list, so the total goes in a header
    response.headers["X-Total-Count"] = str(total)

    return items


@router.post("", status_code=201, response_model=TelemetryRead)
def create_telemetry(entry: TelemetryCreate = Body()):
    # snake_case keys for storage
    return storage.add_telemetry(entry.model_dump(by_alias=False))


@router.get(
    "/{telemetry_id}",
    status_code=200,
    response_model=TelemetryRead,
    responses=NOT_FOUND,
)
def get_telemetry(telemetry_id: int = Path()):
    entry = storage.get_telemetry(telemetry_id)

    if entry is None:
        raise HTTPException(status_code=404, detail="Telemetry entry not found")

    return entry


@router.delete(
    "/{telemetry_id}",
    status_code=204,
    response_model=None,
    responses=NOT_FOUND,
)
def delete_telemetry(telemetry_id: int = Path()) -> None:
    deleted = storage.delete_telemetry(telemetry_id)

    if not deleted:
        raise HTTPException(status_code=404, detail="Telemetry entry not found")

from fastapi import APIRouter, HTTPException

from . import storage
from .schemas import TelemetryCreate, TelemetryRead

router = APIRouter(prefix="/telemetry", tags=["telemetry"])


@router.get("", response_model=list[TelemetryRead])
def list_telemetry():
    # TODO filtering/sorting/paging
    return storage.all_telemetry()


@router.post("", status_code=201, response_model=TelemetryRead)
def create_telemetry(entry: TelemetryCreate):
    # print(entry)
    return storage.add_telemetry(entry.model_dump())


@router.get("/{telemetry_id}", response_model=TelemetryRead)
def get_telemetry(telemetry_id: int):
    entry = storage.get_telemetry(telemetry_id)

    if entry is None:
        raise HTTPException(status_code=404, detail="Telemetry entry not found")

    return entry


@router.delete("/{telemetry_id}", status_code=204)
def delete_telemetry(telemetry_id: int) -> None:
    deleted = storage.delete_telemetry(telemetry_id)

    if not deleted:
        raise HTTPException(status_code=404, detail="Telemetry entry not found")

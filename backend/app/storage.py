"""In-memory only, everything is lost on restart."""

from itertools import count

# TODO: swap for sqlite at some point
telemetry: dict[int, dict] = {}
ids = count(1)


def all_telemetry() -> list[dict]:
    return list(telemetry.values())


def get_telemetry(telemetry_id: int) -> dict | None:
    return telemetry.get(telemetry_id)


def add_telemetry(entry: dict) -> dict:
    row = {"id": next(ids), **entry}
    telemetry[row["id"]] = row
    return row


def delete_telemetry(telemetry_id: int) -> bool:
    return telemetry.pop(telemetry_id, None) is not None

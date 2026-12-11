"""In-memory only, everything is lost on restart."""

import threading

telemetry: list[dict] = []
next_id = 1

# sync endpoints run on a threadpool, two POSTs at once could get the same id
lock = threading.Lock()

# sortBy value from the API -> dict key
SORT_FIELDS = {
    "satelliteId": "satellite_id",
    "timestamp": "timestamp",
    "altitude": "altitude",
    "velocity": "velocity",
    "status": "status",
}


def list_telemetry(
    satellite_id: str | None,
    status: str | None,
    sort_by: str,
    order: str,
    limit: int | None,
    offset: int,
) -> tuple[list[dict], int]:
    """Returns (rows for this page, total number of matches)."""
    rows = telemetry

    # substring match, ignoring case
    if satellite_id:
        search = satellite_id.lower()
        rows = [row for row in rows if search in row["satellite_id"].lower()]

    if status:
        rows = [row for row in rows if row["status"] == status]

    # id as a tiebreak so equal values don't shuffle between pages
    field = SORT_FIELDS[sort_by]
    rows = sorted(
        rows,
        key=lambda row: (row[field], row["id"]),
        reverse=(order == "desc"),
    )

    if limit is None:
        page = rows[offset:]
    else:
        page = rows[offset : offset + limit]

    return page, len(rows)


def get_telemetry(telemetry_id: int) -> dict | None:
    for row in telemetry:
        if row["id"] == telemetry_id:
            return row

    return None


def add_telemetry(entry: dict) -> dict:
    global next_id

    with lock:
        row = {"id": next_id, **entry}
        telemetry.append(row)
        next_id += 1

    return row


def delete_telemetry(telemetry_id: int) -> bool:
    with lock:
        for index, row in enumerate(telemetry):
            if row["id"] == telemetry_id:
                del telemetry[index]
                return True

    return False

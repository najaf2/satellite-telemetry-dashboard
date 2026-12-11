import pytest
from fastapi.testclient import TestClient

from app import storage
from app.main import app
from app.seed import add_demo_data

client = TestClient(app)

VALID_ENTRY = {
    "satelliteId": "SAT-001",
    "timestamp": "2025-01-01T12:00:00.000+00:00",
    "altitude": 550.5,
    "velocity": 7.59,
    "status": "healthy",
}


@pytest.fixture(autouse=True)
def empty_storage():
    # start each test without the seeded demo rows
    storage.telemetry.clear()


def add(**changes):
    """POST a valid entry (with any overrides) and return the JSON."""
    response = client.post("/telemetry", json={**VALID_ENTRY, **changes})
    assert response.status_code == 201, response.json()
    return response.json()


# --- POST /telemetry and GET /telemetry/{id} ---


def test_create_returns_the_new_entry_with_an_id():
    created = add()
    assert created == {**VALID_ENTRY, "id": created["id"]}


def test_get_by_id():
    created = add()

    response = client.get(f"/telemetry/{created['id']}")

    assert response.status_code == 200
    assert response.json() == created


def test_get_missing_id_returns_404():
    assert client.get("/telemetry/999").status_code == 404


@pytest.mark.parametrize(
    ("sent", "stored"),
    [
        ("2025-01-01T14:00:00+02:00", "2025-01-01T12:00:00.000+00:00"),
        ("2025-01-01T12:00:00Z", "2025-01-01T12:00:00.000+00:00"),
        ("2025-01-01T12:00:00", "2025-01-01T12:00:00.000+00:00"),  # no timezone means UTC
    ],
)
def test_timestamps_are_stored_in_utc(sent, stored):
    assert add(timestamp=sent)["timestamp"] == stored


def test_satellite_id_is_trimmed():
    assert add(satelliteId="  SAT-009 ")["satelliteId"] == "SAT-009"


@pytest.mark.parametrize(
    "changes",
    [
        {"timestamp": "not a date"},
        {"timestamp": 1735732800},  # unix time
        {"timestamp": "1735732800"},
        {"altitude": 0},
        {"altitude": -100},
        {"velocity": -7.5},
        {"velocity": "7.5"},  # text, not a number
        {"velocity": True},
        {"status": "exploded"},
        {"satelliteId": "   "},
    ],
)
def test_invalid_entries_are_rejected(changes):
    response = client.post("/telemetry", json={**VALID_ENTRY, **changes})
    assert response.status_code == 422


def test_missing_fields_are_rejected():
    response = client.post("/telemetry", json={"satelliteId": "SAT-001"})
    assert response.status_code == 422


# --- GET /telemetry ---


def total_count(params=None):
    response = client.get("/telemetry", params=params)
    return int(response.headers["X-Total-Count"])


def test_list_returns_everything_without_a_limit():
    for _ in range(15):
        add()

    response = client.get("/telemetry")

    assert response.status_code == 200
    assert len(response.json()) == 15
    assert response.headers["X-Total-Count"] == "15"


def test_list_is_newest_first_by_default():
    add(timestamp="2025-01-01T00:00:00Z")
    add(timestamp="2025-01-02T00:00:00Z")

    entries = client.get("/telemetry").json()
    days = [entry["timestamp"][:10] for entry in entries]

    assert days == ["2025-01-02", "2025-01-01"]


def test_filter_by_satellite_id_and_status():
    add(satelliteId="SAT-001", status="healthy")
    add(satelliteId="SAT-001", status="critical")
    add(satelliteId="SAT-002", status="critical")

    assert total_count({"satelliteId": "SAT-001"}) == 2
    assert total_count({"status": "critical"}) == 2

    params = {"satelliteId": "SAT-001", "status": "critical"}
    both = client.get("/telemetry", params=params).json()
    assert len(both) == 1
    assert both[0]["status"] == "critical"


@pytest.mark.parametrize(
    ("search", "expected_total"),
    [
        ("SAT-001", 1),
        ("sat-00", 2),  # case-insensitive
        ("002", 1),  # middle of the id
        ("ORBIT", 0),
    ],
)
def test_satellite_id_filter_finds_ids_containing_the_text(search, expected_total):
    add(satelliteId="SAT-001")
    add(satelliteId="SAT-002")
    add(satelliteId="OTHER-9")

    assert total_count({"satelliteId": search}) == expected_total


def test_sort():
    for altitude in [300, 100, 200]:
        add(altitude=altitude)

    entries = client.get("/telemetry", params={"sortBy": "altitude", "order": "asc"}).json()
    altitudes = [entry["altitude"] for entry in entries]

    assert altitudes == [100, 200, 300]


def test_pagination():
    for altitude in [1, 2, 3, 4, 5]:
        add(altitude=altitude)

    params = {"sortBy": "altitude", "order": "asc", "limit": 2, "offset": 2}
    response = client.get("/telemetry", params=params)
    altitudes = [entry["altitude"] for entry in response.json()]

    assert altitudes == [3, 4]
    assert response.headers["X-Total-Count"] == "5"  # every match, not just this page


@pytest.mark.parametrize(
    "params",
    [
        {"limit": 0},
        {"offset": -1},
        {"sortBy": "password"},
        {"order": "sideways"},
        {"status": "exploded"},
    ],
)
def test_invalid_query_parameters_are_rejected(params):
    assert client.get("/telemetry", params=params).status_code == 422


# --- DELETE /telemetry/{id} ---


def test_delete():
    created = add()

    assert client.delete(f"/telemetry/{created['id']}").status_code == 204
    assert client.get(f"/telemetry/{created['id']}").status_code == 404


def test_delete_missing_id_returns_404():
    assert client.delete("/telemetry/999").status_code == 404


# --- Other ---


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_demo_data_adds_ten_readings_per_satellite():
    add_demo_data()
    assert len(storage.telemetry) == 50

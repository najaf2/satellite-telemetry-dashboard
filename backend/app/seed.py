import random
from datetime import UTC, datetime, timedelta

from . import storage
from .schemas import TelemetryCreate

# id: (altitude km, velocity km/s), roughly realistic orbits
SATELLITES = {
    "SAT-001": (550, 7.59),  # LEO
    "SAT-002": (780, 7.46),
    "SAT-003": (1200, 7.26),
    "SAT-004": (20200, 3.87),  # MEO, GPS-ish
    "SAT-005": (35786, 3.07),  # GEO
}

STATUSES = ["healthy", "warning", "critical"]


def add_demo_data() -> None:
    """10 hourly readings per satellite."""
    rng = random.Random(80)  # same data every run
    now = datetime.now(UTC).replace(microsecond=0)

    for satellite_id, (altitude, velocity) in SATELLITES.items():
        for hours_ago in range(10):
            timestamp = now - timedelta(hours=hours_ago)
            status = rng.choices(STATUSES, weights=[8, 1, 1])[0]  # mostly healthy

            # validated + normalised the same way as a POST
            entry = TelemetryCreate(
                satellite_id=satellite_id,
                timestamp=timestamp.isoformat(),
                altitude=round(altitude + rng.uniform(-5, 5), 1),
                velocity=round(velocity + rng.uniform(-0.01, 0.01), 3),
                status=status,
            )

            storage.add_telemetry(entry.model_dump(by_alias=False))

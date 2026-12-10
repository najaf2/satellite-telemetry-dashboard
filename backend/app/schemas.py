from datetime import UTC, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel

Status = Literal["healthy", "warning", "critical"]
SortField = Literal["satelliteId", "timestamp", "altitude", "velocity", "status"]


class CamelModel(BaseModel):
    # camelCase JSON, snake_case python. Accepts either on input
    model_config = ConfigDict(
        alias_generator=to_camel,
        validate_by_alias=True,
        validate_by_name=True,
        serialize_by_alias=True,
        str_strip_whitespace=True,
    )


class TelemetryCreate(CamelModel):
    satellite_id: str = Field(min_length=1, max_length=50)
    timestamp: str

    # strict: otherwise "400" and true get coerced to floats
    altitude: float = Field(gt=0, strict=True, allow_inf_nan=False)  # km
    velocity: float = Field(gt=0, strict=True, allow_inf_nan=False)  # km/s

    status: Status

    @field_validator("timestamp")
    @classmethod
    def check_timestamp(cls, value: str) -> str:
        # ISO 8601 only. UTC + fixed ms precision keeps them sortable as strings
        try:
            parsed = datetime.fromisoformat(value)
        except ValueError:
            raise ValueError("must be an ISO 8601 datetime, e.g. 2025-01-01T12:00:00Z")

        # no tz -> UTC
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=UTC)

        return parsed.astimezone(UTC).isoformat(timespec="milliseconds")


class TelemetryRead(TelemetryCreate):
    id: int


# one page + total across all pages
class TelemetryPage(CamelModel):
    items: list[TelemetryRead]
    total: int

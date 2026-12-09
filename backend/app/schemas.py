from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel

Status = Literal["healthy", "warning", "critical"]


class CamelModel(BaseModel):
    # camelCase JSON, snake_case python. Accepts either on input
    model_config = ConfigDict(
        alias_generator=to_camel,
        validate_by_name=True,
        str_strip_whitespace=True,
    )


class TelemetryCreate(CamelModel):
    satellite_id: str = Field(min_length=1, max_length=50)
    timestamp: str

    # TODO: pydantic coerces "400" -> 400.0, reject that?
    altitude: float = Field(gt=0)  # km
    velocity: float = Field(gt=0)  # km/s

    status: Status

    @field_validator("timestamp")
    @classmethod
    def check_timestamp(cls, value: str) -> str:
        # ISO 8601 only, no unix timestamps
        try:
            datetime.fromisoformat(value)
        except ValueError:
            raise ValueError("must be an ISO 8601 datetime, e.g. 2025-01-01T12:00:00Z")

        return value


class TelemetryRead(TelemetryCreate):
    id: int


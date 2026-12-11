import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routes import router as telemetry_router
from .seed import add_demo_data

app = FastAPI(title="Satellite Telemetry API")

# comma separated
allowed_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Total-Count"],  # or the frontend can't read it
)

app.include_router(telemetry_router)

add_demo_data()


@app.get("/health", status_code=200, response_model=dict[str, str])
def health():
    return {"status": "ok"}

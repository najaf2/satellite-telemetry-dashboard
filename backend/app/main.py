from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routes import router as telemetry_router
from .seed import add_demo_data

app = FastAPI(title="Satellite Telemetry API")

# TODO: get origins from an env var
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(telemetry_router)

add_demo_data()


@app.get("/health")
def health():
    return {"status": "ok"}

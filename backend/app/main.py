"""FastAPI entrypoint for the Travelpayouts proxy.

Run from this folder:

    uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import deals
from app.schemas import HealthResponse

settings = get_settings()

app = FastAPI(
    title="AI1 Travel Planner API",
    version="0.1.0",
    description=(
        "Travelpayouts GDS proxy for the planner frontend. Only the flight-price "
        "feed is implemented; auth, itineraries and budget storage are not part "
        "of this service yet."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(deals.router)


@app.get("/health", response_model=HealthResponse, tags=["health"])
async def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        travelpayouts="configured" if settings.has_token else "missing_token",
    )

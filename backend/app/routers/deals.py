"""`GET /api/budget/deals` — Travelpayouts offers for one Malaysian destination."""

from datetime import date, timedelta

from fastapi import APIRouter, HTTPException, Query

from app.config import get_settings
from app.destinations import lookup
from app.schemas import DealNotice, DealsResponse
from app.travelpayouts import TravelpayoutsError, fetch_flight_deals

router = APIRouter(prefix="/api/budget", tags=["deals"])

_DATE_PATTERN = r"^\d{4}-\d{2}(-\d{2})?$"

# Travelpayouts closed the Hotellook hotel API on 20 October 2025 and offers no
# replacement hotel inventory, so stays cannot be sourced from it.
STAYS_NOTICE = DealNotice(
    deal_type="Accommodation",
    message=(
        "Travelpayouts closed its hotel API (Hotellook) on 20 October 2025 and has no "
        "replacement inventory, so stays are not available from this source. "
        "Flight prices from Aviasales are shown instead."
    ),
)


def _next_month() -> str:
    """Next month as `YYYY-MM` — a departure window with cached live prices."""
    return (date.today().replace(day=1) + timedelta(days=32)).strftime("%Y-%m")


@router.get("/deals", response_model=DealsResponse)
async def list_deals(
    destination: str = Query(..., description="Frontend destination id, e.g. penang"),
    budget_cap: float | None = Query(None, ge=0, description="Drop offers above this MYR amount"),
    depart_at: str | None = Query(None, pattern=_DATE_PATTERN, description="YYYY-MM or YYYY-MM-DD"),
    return_at: str | None = Query(None, pattern=_DATE_PATTERN, description="YYYY-MM or YYYY-MM-DD"),
) -> DealsResponse:
    settings = get_settings()

    airport = lookup(destination)
    if airport is None:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown destination '{destination}'. Add it to backend/app/destinations.py.",
        )

    origin = settings.travelpayouts_origin.upper()
    if origin == airport:
        origin = settings.travelpayouts_fallback_origin.upper()

    try:
        items = await fetch_flight_deals(
            settings=settings,
            origin=origin,
            destination=airport,
            departure_at=depart_at or _next_month(),
            return_at=return_at,
        )
    except TravelpayoutsError as error:
        raise HTTPException(status_code=error.status_code, detail=error.message) from error

    notices = [STAYS_NOTICE]
    if budget_cap:
        within_cap = [deal for deal in items if deal.price <= budget_cap]
        if not within_cap and items:
            notices.append(
                DealNotice(
                    deal_type="Transport",
                    message=(
                        f"No flights under RM {budget_cap:,.0f} on this route. "
                        "Raise the plan's cap to see the offers that were found."
                    ),
                )
            )
        items = within_cap

    return DealsResponse(
        items=items,
        currency=settings.travelpayouts_currency.upper(),
        notices=notices,
    )

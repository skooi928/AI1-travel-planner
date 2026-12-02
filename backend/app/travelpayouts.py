"""Travelpayouts Aviasales Data API client.

Only the flight-price feed is used: Travelpayouts shut its hotel API
(Hotellook) down on 20 October 2025, so there is no stay inventory to fetch.
The partner token stays on this side; the browser only ever sees the offers and
the Aviasales search links Travelpayouts hands back.
"""

from __future__ import annotations

from datetime import datetime
from urllib.parse import quote

import httpx

from app.config import Settings
from app.schemas import Deal

AVIASALES_BASE = "https://www.aviasales.com"
PRICES_FOR_DATES_PATH = "/aviasales/v3/prices_for_dates"


class TravelpayoutsError(RuntimeError):
    """Upstream failure, carrying the HTTP status the API layer should return."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _date_label(raw: object) -> str | None:
    """`2027-03-14T07:00:00+08:00` → `14 Mar 2027`."""
    if not isinstance(raw, str) or not raw:
        return None
    try:
        parsed = datetime.fromisoformat(raw)
    except ValueError:
        return None
    return f"{parsed.day} {parsed.strftime('%b %Y')}"


def booking_url(link: object, marker: str) -> str | None:
    """Turn the API's relative Aviasales link into a tracked deep link."""
    if not isinstance(link, str) or not link:
        return None
    path = link if link.startswith("/") else f"/{link}"
    url = f"{AVIASALES_BASE}{path}"
    if marker:
        url += ("&" if "?" in url else "?") + f"marker={quote(marker)}"
    return url


def _deal_from_offer(offer: dict, *, marker: str) -> Deal | None:
    price = offer.get("price")
    if not isinstance(price, (int, float)) or isinstance(price, bool) or price <= 0:
        return None

    origin = str(offer.get("origin") or "").upper()
    destination = str(offer.get("destination") or "").upper()
    if not origin or not destination:
        return None

    airline = str(offer.get("airline") or "").upper()
    flight_number = str(offer.get("flight_number") or "")
    flight = " ".join(part for part in (airline, flight_number) if part)
    departure = _date_label(offer.get("departure_at"))
    returning = _date_label(offer.get("return_at"))
    stops = offer.get("transfers")
    duration = offer.get("duration_to")

    details: list[str] = []
    if flight:
        details.append(flight)
    if isinstance(stops, int):
        details.append("Non-stop" if stops == 0 else f"{stops} stop{'s' if stops > 1 else ''}")
    if isinstance(duration, (int, float)) and duration > 0:
        details.append(f"{int(duration)} min")
    if returning:
        details.append(f"Returns {returning}")

    title = f"{origin} → {destination}"
    if departure:
        title += f" · {departure}"

    departed = str(offer.get("departure_at") or "")[:10] or "unknown"
    code = f"{airline}{flight_number}".strip() or "flight"

    return Deal(
        deal_id=f"tp-{origin}-{destination}-{departed}-{code}",
        deal_type="Transport",
        provider=f"Aviasales · {airline}" if airline else "Aviasales",
        title=title,
        description=" · ".join(details) or None,
        price=round(float(price), 2),
        booking_url=booking_url(offer.get("link"), marker),
    )


async def fetch_flight_deals(
    *,
    settings: Settings,
    origin: str,
    destination: str,
    departure_at: str,
    return_at: str | None = None,
    client: httpx.AsyncClient | None = None,
) -> list[Deal]:
    """Return priced offers for one route, cheapest first.

    `client` is injectable so the mapping can be exercised without the network.
    """
    if not settings.has_token:
        raise TravelpayoutsError(
            "TRAVELPAYOUTS_TOKEN is not set. Add your Travelpayouts API token to "
            "backend/.env and restart the API.",
            status_code=503,
        )

    currency = settings.travelpayouts_currency.upper()
    params: dict[str, str | int] = {
        "origin": origin,
        "destination": destination,
        "departure_at": departure_at,
        "unique": "false",
        "sorting": "price",
        "direct": "false",
        "one_way": "true",
        "cy": currency.lower(),
        "limit": settings.travelpayouts_limit,
        "page": 1,
    }
    if return_at:
        params["return_at"] = return_at

    headers = {"X-Access-Token": settings.travelpayouts_token.strip(), "Accept": "application/json"}

    owns_client = client is None
    http = client or httpx.AsyncClient(
        base_url=settings.travelpayouts_base_url,
        timeout=settings.travelpayouts_timeout,
    )
    try:
        response = await http.get(PRICES_FOR_DATES_PATH, params=params, headers=headers)
    except httpx.TimeoutException as error:
        raise TravelpayoutsError(
            "Travelpayouts did not answer in time. Try again shortly.", status_code=504
        ) from error
    except httpx.HTTPError as error:
        raise TravelpayoutsError(
            f"Could not reach Travelpayouts ({error.__class__.__name__}).", status_code=502
        ) from error
    finally:
        if owns_client:
            await http.aclose()

    if response.status_code in (401, 403):
        raise TravelpayoutsError(
            "Travelpayouts rejected the API token. Check TRAVELPAYOUTS_TOKEN in backend/.env.",
            status_code=502,
        )
    if response.status_code == 429:
        raise TravelpayoutsError(
            "Travelpayouts rate limit reached. Try again in a minute.", status_code=503
        )
    if response.status_code >= 400:
        raise TravelpayoutsError(
            f"Travelpayouts returned HTTP {response.status_code}.", status_code=502
        )

    try:
        payload = response.json()
    except ValueError as error:
        raise TravelpayoutsError("Travelpayouts returned a non-JSON body.", status_code=502) from error

    if not isinstance(payload, dict) or payload.get("success") is False:
        detail = payload.get("error") if isinstance(payload, dict) else None
        raise TravelpayoutsError(
            f"Travelpayouts rejected the request: {detail or 'unknown error'}.", status_code=502
        )

    returned_currency = str(payload.get("currency") or currency).upper()
    if returned_currency != currency:
        raise TravelpayoutsError(
            f"Travelpayouts returned prices in {returned_currency}, not {currency}. "
            "Set TRAVELPAYOUTS_CURRENCY to a currency the API supports.",
            status_code=502,
        )

    offers = payload.get("data")
    if not isinstance(offers, list):
        return []

    deals: list[Deal] = []
    for offer in offers:
        if not isinstance(offer, dict):
            continue
        deal = _deal_from_offer(offer, marker=settings.travelpayouts_marker)
        if deal is not None:
            deals.append(deal)
    deals.sort(key=lambda deal: deal.price)
    return deals

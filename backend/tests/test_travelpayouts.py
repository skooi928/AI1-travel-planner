"""Travelpayouts offer mapping and error guards, exercised without the network."""

import asyncio
from typing import Callable

import httpx
import pytest

from app.config import Settings
from app.travelpayouts import TravelpayoutsError, booking_url, fetch_flight_deals

OFFER = {
    "origin": "KUL",
    "destination": "PEN",
    "price": 189.0,
    "airline": "AK",
    "flight_number": "6014",
    "departure_at": "2027-03-14T07:00:00+08:00",
    "return_at": "2027-03-17T18:00:00+08:00",
    "transfers": 0,
    "duration_to": 55,
    "link": "/search/KUL1403PEN1?t=abc",
}


def _settings(**overrides: object) -> Settings:
    values = {"travelpayouts_token": "test-token", "travelpayouts_marker": "mark123"}
    values.update(overrides)
    return Settings(**values)


def _fetch(handler: Callable[[httpx.Request], httpx.Response], **overrides: object):
    """Run one call against a mocked transport, closing the client afterwards."""
    settings = _settings(**overrides)

    async def run():
        async with httpx.AsyncClient(
            transport=httpx.MockTransport(handler),
            base_url=settings.travelpayouts_base_url,
        ) as client:
            return await fetch_flight_deals(
                settings=settings,
                origin="KUL",
                destination="PEN",
                departure_at="2027-03",
                client=client,
            )

    return asyncio.run(run())


def _json(body: object, status: int = 200) -> Callable[[httpx.Request], httpx.Response]:
    return lambda request: httpx.Response(status, json=body)


def _payload(**overrides: object) -> dict:
    body = {"success": True, "currency": "MYR", "data": [dict(OFFER)]}
    body.update(overrides)
    return body


def test_offer_maps_to_the_deal_contract() -> None:
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, json=_payload())

    [deal] = _fetch(handler)

    assert deal.deal_id == "tp-KUL-PEN-2027-03-14-AK6014"
    assert deal.deal_type == "Transport"
    assert deal.provider == "Aviasales · AK"
    assert deal.title == "KUL → PEN · 14 Mar 2027"
    assert deal.description == "AK 6014 · Non-stop · 55 min · Returns 17 Mar 2027"
    assert deal.price == 189.0
    assert deal.booking_url == "https://www.aviasales.com/search/KUL1403PEN1?t=abc&marker=mark123"

    # The token stays in the header; prices are asked for in MYR.
    assert seen[0].headers["X-Access-Token"] == "test-token"
    assert seen[0].url.params["cy"] == "myr"
    assert seen[0].url.path == "/aviasales/v3/prices_for_dates"


def test_deals_are_sorted_cheapest_first_and_bad_offers_dropped() -> None:
    offers = [
        dict(OFFER, price=310.0, flight_number="6016"),
        dict(OFFER, price=0, flight_number="6002"),
        {k: v for k, v in OFFER.items() if k != "origin"},
        dict(OFFER, price=142.5, flight_number="6010"),
        "not an offer",
    ]

    deals = _fetch(_json(_payload(data=offers)))

    assert [deal.price for deal in deals] == [142.5, 310.0]
    assert [deal.deal_id for deal in deals] == [
        "tp-KUL-PEN-2027-03-14-AK6010",
        "tp-KUL-PEN-2027-03-14-AK6016",
    ]


def test_sparse_offer_still_maps() -> None:
    [deal] = _fetch(_json(_payload(data=[{"origin": "kul", "destination": "pen", "price": 99}])))

    assert deal.deal_id == "tp-KUL-PEN-unknown-flight"
    assert deal.provider == "Aviasales"
    assert deal.title == "KUL → PEN"
    assert deal.description is None
    assert deal.booking_url is None


def test_missing_data_key_returns_no_deals() -> None:
    assert _fetch(_json(_payload(data=None))) == []


def test_missing_token_is_rejected_before_any_request() -> None:
    def handler(request: httpx.Request) -> httpx.Response:  # pragma: no cover
        raise AssertionError("no request should be made without a token")

    with pytest.raises(TravelpayoutsError) as caught:
        _fetch(handler, travelpayouts_token="  ")

    assert caught.value.status_code == 503
    assert "TRAVELPAYOUTS_TOKEN" in caught.value.message


def test_foreign_currency_is_rejected_instead_of_relabelled() -> None:
    with pytest.raises(TravelpayoutsError) as caught:
        _fetch(_json(_payload(currency="USD")))

    assert caught.value.status_code == 502
    assert "USD" in caught.value.message


def test_failed_envelope_reports_the_upstream_error() -> None:
    with pytest.raises(TravelpayoutsError) as caught:
        _fetch(_json({"success": False, "error": "invalid date"}))

    assert caught.value.status_code == 502
    assert "invalid date" in caught.value.message


def test_non_json_body_is_a_gateway_error() -> None:
    with pytest.raises(TravelpayoutsError) as caught:
        _fetch(lambda request: httpx.Response(200, text="<html>maintenance</html>"))

    assert caught.value.status_code == 502
    assert "non-JSON" in caught.value.message


@pytest.mark.parametrize(
    ("status", "expected", "fragment"),
    [
        (401, 502, "token"),
        (403, 502, "token"),
        (429, 503, "rate limit"),
        (500, 502, "HTTP 500"),
    ],
)
def test_http_failures_map_to_api_statuses(status: int, expected: int, fragment: str) -> None:
    with pytest.raises(TravelpayoutsError) as caught:
        _fetch(lambda request: httpx.Response(status))

    assert caught.value.status_code == expected
    assert fragment in caught.value.message


def test_booking_url_needs_a_link() -> None:
    assert booking_url(None, "mark123") is None
    assert booking_url("", "mark123") is None
    assert booking_url("/search/abc", "") == "https://www.aviasales.com/search/abc"


def test_booking_url_adds_the_marker_to_a_relative_link() -> None:
    assert (
        booking_url("search/abc", "mark123")
        == "https://www.aviasales.com/search/abc?marker=mark123"
    )

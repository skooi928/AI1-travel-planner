# Backend — FastAPI + Travelpayouts

Minimal FastAPI service that lets the frontend fetch Travelpayouts GDS prices.
Only the flight-price feed is implemented; there is no authentication,
itinerary, budget or database code here.

## Setup

```bash
cd backend
python -m venv .venv
.venv/Scripts/activate        # Windows (Git Bash: source .venv/Scripts/activate)
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # then fill in TRAVELPAYOUTS_TOKEN
```

Get the token from Travelpayouts → Profile → **API token**, and the affiliate
marker from your program profile. Both stay server-side.

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Health: `GET http://localhost:8000/health` → `{"status":"ok","travelpayouts":"configured"|"missing_token"}`
- Interactive docs: `http://localhost:8000/docs`

## Endpoint

`GET /api/budget/deals?destination=<id>&budget_cap=&depart_at=&return_at=`

| Param | Notes |
| --- | --- |
| `destination` | Frontend id (`penang`, `kuala-lumpur`, …). Mapped to an airport in `app/destinations.py`. |
| `budget_cap` | Optional MYR ceiling; offers above it are dropped. |
| `depart_at` | `YYYY-MM` or `YYYY-MM-DD`; defaults to next month. |
| `return_at` | Same formats; omit for one-way. |

Response:

```json
{
  "items": [
    {
      "deal_id": "tp-KUL-PEN-2027-03-14-AK6014",
      "deal_type": "Transport",
      "provider": "Aviasales · AK",
      "title": "KUL → PEN · 14 Mar 2027",
      "description": "AK 6014 · Non-stop · 55 min",
      "price": 189.0,
      "booking_url": "https://www.aviasales.com/search/...&marker=..."
    }
  ],
  "source": "travelpayouts/aviasales",
  "currency": "MYR",
  "notices": [
    { "deal_type": "Accommodation", "message": "Travelpayouts closed its hotel API …" }
  ]
}
```

Offers come from `GET /aviasales/v3/prices_for_dates` (the endpoint Travelpayouts
recommends over `/v2/prices/latest`). Prices are requested with `cy=myr`; if the
API answers in another currency the request fails with a clear message instead of
relabelling the numbers as MYR. `TRAVELPAYOUTS_MARKER` is appended to each
Aviasales link when set.

## Tests

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest
```

`tests/test_travelpayouts.py` covers the offer → `Deal` mapping and the error
guards (missing token, non-MYR currency, failed envelope, HTTP/JSON failures)
with a mocked transport, so no token or network is needed.

## Known limits

- **No stays.** Travelpayouts shut down the Hotellook hotel API on 20 October 2025
  and offers no replacement hotel inventory, so accommodation offers cannot come
  from this source. Every response carries an `Accommodation` notice saying so.
- **Cached prices.** The Data API returns prices collected in the last 48 hours,
  not a live search; rates and availability can differ on Aviasales.
- **Origin is fixed.** Malaysia-only browsing prices from `TRAVELPAYOUTS_ORIGIN`
  (default `KUL`), or the fallback when that is the destination.

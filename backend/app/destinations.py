"""Product destination ids mapped to the airport Travelpayouts prices against.

The ids match `frontend/src/lib/destinations.ts` (one per Malaysian state and
federal territory). A state without a commercial airport is priced from the
airport that actually serves it, noted next to that id.
"""

DESTINATION_AIRPORTS: dict[str, str] = {
    "perlis": "AOR",  # Alor Setar, Kedah
    "kedah": "AOR",
    "penang": "PEN",
    "perak": "IPH",
    "kelantan": "KBR",
    "terengganu": "TGG",
    "pahang": "KUA",
    "selangor": "SZB",  # Subang
    "kuala-lumpur": "KUL",
    "putrajaya": "KUL",
    "negeri-sembilan": "KUL",
    "melaka": "MKZ",
    "johor": "JHB",
    "sabah": "BKI",
    "sarawak": "KCH",
    "labuan": "LBU",
}


def lookup(destination_id: str) -> str | None:
    """Airport code for a frontend destination id, or None when unknown."""
    return DESTINATION_AIRPORTS.get(destination_id.strip().lower())

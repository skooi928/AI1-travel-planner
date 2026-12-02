"""Response models shared with the frontend (`src/types/travel.ts`)."""

from typing import Literal

from pydantic import BaseModel, Field

DealType = Literal["Transport", "Accommodation"]


class Deal(BaseModel):
    """One bookable offer, shaped exactly like the frontend `Deal` contract."""

    deal_id: str
    deal_type: DealType
    provider: str
    title: str
    description: str | None = None
    price: float
    baseline_price: float | None = None
    savings: float | None = None
    booking_url: str | None = None


class DealNotice(BaseModel):
    """Why a source or offer type is missing from this response."""

    deal_type: DealType
    message: str


class DealsResponse(BaseModel):
    items: list[Deal] = Field(default_factory=list)
    source: str = "travelpayouts/aviasales"
    currency: str = "MYR"
    notices: list[DealNotice] = Field(default_factory=list)


class HealthResponse(BaseModel):
    status: Literal["ok"]
    travelpayouts: Literal["configured", "missing_token"]

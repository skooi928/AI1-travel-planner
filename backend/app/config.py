"""Runtime settings, read from the environment or backend/.env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Values are documented in backend/.env.example."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Travelpayouts partner credentials (Profile → API token, affiliate marker).
    travelpayouts_token: str = ""
    travelpayouts_marker: str = ""

    # Prices are requested in this currency. The frontend renders MYR, so a
    # response in any other currency is treated as an error instead of being
    # relabelled.
    travelpayouts_currency: str = "MYR"

    # Where the traveller flies from. Malaysia-only routes default to KL, with
    # Penang standing in when KL itself is the destination.
    travelpayouts_origin: str = "KUL"
    travelpayouts_fallback_origin: str = "PEN"

    travelpayouts_base_url: str = "https://api.travelpayouts.com"
    travelpayouts_timeout: float = 10.0
    travelpayouts_limit: int = 12

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def has_token(self) -> bool:
        return bool(self.travelpayouts_token.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()

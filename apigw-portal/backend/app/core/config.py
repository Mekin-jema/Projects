"""Environment-backed application settings."""

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuration shared by API routes and services."""

    model_config = SettingsConfigDict(env_file=".env", env_ignore_empty=True, extra="ignore")

    database_url: str = "postgresql+asyncpg://apigw_portal:change-me@localhost:5432/apigw_portal"
    apigw_product_base_url: str | None = None
    apigw_access_token: SecretStr | None = None
    apigw_token_url: str | None = None
    apigw_client_id: SecretStr | None = None
    apigw_client_secret: SecretStr | None = None
    apigw_x_authorization: SecretStr | None = None
    apigw_timeout_seconds: float = 20


settings = Settings()

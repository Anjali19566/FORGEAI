from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./forgeai.db"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:3b"
    cors_origins: str = "http://localhost:5173,https://dark-recovery-fell-generations.trycloudflare.com"
    weather_api_key: str = ""


settings = Settings()

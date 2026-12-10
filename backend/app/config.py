# Description: ไฟล์ตั้งค่าพื้นฐานของ FastAPI Backend
# ใช้กำหนดค่าเช่น ชื่อแอป, พอร์ต, และ CORS origins

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Description: Settings หลักของโปรเจค
    อ่านค่าจาก environment variables หรือ .env ได้ในอนาคต
    """

    app_name: str = "Streamy Tool API"
    host: str = "127.0.0.1"
    port: int = 8100

    # Description: อนุญาตให้ Frontend เหล่านี้เรียก API ได้
    # ใน Step 1 ใช้เฉพาะ localhost:3000 ก่อน
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    @property
    def cors_origins_list(self) -> list[str]:
        """
        Description: แปลง string รายชื่อ origins ให้กลายเป็น list
        ตัวอย่าง:
        "http://localhost:3000,http://127.0.0.1:3000"
        ->
        ["http://localhost:3000", "http://127.0.0.1:3000"]
        """
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="CHAT_TTS_",
        extra="ignore"
    )


@lru_cache
def get_settings() -> Settings:
    """
    Description: คืนค่า Settings แบบ cache
    เพื่อไม่ให้สร้าง Settings ใหม่ซ้ำหลายรอบ
    """
    return Settings()
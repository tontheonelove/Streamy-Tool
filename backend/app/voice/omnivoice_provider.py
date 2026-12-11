"""
OmniVoice Provider
Description: เชื่อม OmniVoice microservice (local GPU, port 8101)
- ถ้า service ล่ม/timeout -> fallback ไป edge-tts อัตโนมัติ (hybrid ไม่ให้ไลฟ์เงียบ)
"""
import asyncio
import json
import os
import urllib.request

from .base import VoiceProvider, VoiceInfo
from .edge_provider import EdgeTTSProvider

OMNIVOICE_URL = os.environ.get("OMNIVOICE_URL", "http://127.0.0.1:8101")
TIMEOUT = float(os.environ.get("OMNIVOICE_TIMEOUT", "60"))

# Description: เสียง edge-tts สำรองเมื่อ OmniVoice ใช้การไม่ได้ (แยกตามเพศ/ภาษา)
FALLBACK_MAP = {
    "omni:th-male": "th-TH-NiwatNeural",
    "omni:th-female": "th-TH-PremwadeeNeural",
    "omni:en-male": "en-US-ChristopherNeural",
    "omni:en-female": "en-US-AriaNeural",
    "omni:auto": "th-TH-NiwatNeural",
}


class OmniVoiceProvider(VoiceProvider):
    name = "omnivoice"
    description = "OmniVoice (Local GPU, zero-shot voice design)"

    def __init__(self):
        self._edge = EdgeTTSProvider()

    def _get(self, path: str, timeout: float):
        with urllib.request.urlopen(OMNIVOICE_URL + path, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8"))

    def _post_tts(self, text: str, voice: str, speed: float) -> bytes:
        body = json.dumps({"text": text, "voice": voice, "speed": speed}).encode("utf-8")
        req = urllib.request.Request(
            OMNIVOICE_URL + "/api/tts", data=body,
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            return r.read()

    async def is_available(self) -> bool:
        try:
            await asyncio.to_thread(self._get, "/health", 3)
            return True
        except Exception:
            return False

    async def list_voices(self):
        try:
            rows = await asyncio.to_thread(self._get, "/api/voices", 5)
        except Exception:
            return []  # Description: service ล่ม -> ไม่โชว์เสียง omni ใน dropdown (กันเลือกแล้ว error)
        return [
            VoiceInfo(
                id=v["id"], name=v["name"], language=v["language"],
                gender=v["gender"], provider=self.name,
                description=v.get("description", ""),
            )
            for v in rows
        ]

    async def generate(self, text: str, voice_id: str, rate: float = 1.0, pitch: float = 1.0) -> bytes:
        try:
            return await asyncio.to_thread(self._post_tts, text, voice_id, rate)
        except Exception as e:
            edge_voice = FALLBACK_MAP.get(voice_id, "th-TH-NiwatNeural")
            print(f"[OmniVoice fallback] {type(e).__name__}: {e} -> edge-tts {edge_voice}")
            return await self._edge.generate(text, edge_voice, rate, pitch)
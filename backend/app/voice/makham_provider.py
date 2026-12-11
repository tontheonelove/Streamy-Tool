"""
MakHamTTS Provider
Description: Thai TTS โดย PyThaiNLP (แพ็กเกจ pythaitts, Apache-2.0, CPU ONNX)
- ถ้าไม่ได้ติดตั้ง pythaitts -> ไม่โชว์เสียงใน dropdown (กันเครื่อง FC ที่ไม่มี)
- ถ้า generate พัง -> fallback ไป edge-tts อัตโนมัติรายข้อความ (ไลฟ์ไม่เงียบ)
"""
import asyncio
import io
import threading
import importlib.util

import soundfile as sf

from .base import VoiceProvider, VoiceInfo
from .edge_provider import EdgeTTSProvider

SAMPLE_RATE = 24000  # Description: MakHamTTS output 24kHz mono float32

VOICE_MAP = {
    "makham:female": ("makham", "newvoice_female"),
    "makham:male": ("makham", "newvoice_male"),
    "makham:paradee": ("paradee", None),
}

# Description: เสียง edge-tts สำรองเมื่อ MakHam ล่ม (แยกตามเพศ)
FALLBACK_MAP = {
    "makham:female": "th-TH-PremwadeeNeural",
    "makham:male": "th-TH-NiwatNeural",
    "makham:paradee": "th-TH-PremwadeeNeural",
}


class MakHamProvider(VoiceProvider):
    name = "makham"
    description = "MakHamTTS by PyThaiNLP (CPU ONNX, Apache-2.0)"

    def __init__(self):
        self._lock = threading.Lock()
        self._engines = {}
        self._edge = EdgeTTSProvider()

    def _get_engine(self, kind: str, speed: float):
        """Description: cache engine ต่อ (ชนิดเสียง, speed) — โหลด/ดาวน์โหลดครั้งเดียว"""
        key = (kind, round(speed, 2))
        with self._lock:
            if key not in self._engines:
                if kind == "paradee":
                    from pythaitts import MakHamTTSParadee
                    self._engines[key] = MakHamTTSParadee(speed=speed)
                else:
                    from pythaitts import MakHamTTS
                    self._engines[key] = MakHamTTS(speed=speed)
            return self._engines[key]

    def _generate_sync(self, text: str, voice_id: str, rate: float) -> bytes:
        kind, speaker = VOICE_MAP.get(voice_id, ("makham", "newvoice_female"))
        engine = self._get_engine(kind, rate)
        if kind == "paradee":
            audio = engine.generate(text)
        else:
            audio = engine.generate(text, speaker_idx=speaker)
        buf = io.BytesIO()
        sf.write(buf, audio, SAMPLE_RATE, format="WAV", subtype="PCM_16")
        return buf.getvalue()

    async def is_available(self) -> bool:
        return importlib.util.find_spec("pythaitts") is not None

    async def list_voices(self):
        # Description: เครื่องที่ไม่มี pythaitts -> ไม่โชว์เสียง makham (กันเลือกแล้วพัง)
        if not await self.is_available():
            return []
        return [
            VoiceInfo(id="makham:female", name="MakHam Female", language="th",
                      gender="Female", provider=self.name,
                      description="Kokoro-82M Thai (newvoice_female)"),
            VoiceInfo(id="makham:male", name="MakHam Male", language="th",
                      gender="Male", provider=self.name,
                      description="Kokoro-82M Thai (newvoice_male)"),
            VoiceInfo(id="makham:paradee", name="MakHam Paradee (8MB offline)", language="th",
                      gender="Female", provider=self.name,
                      description="Paradee 1.1 INT8 ONNX — ไม่ต้องดาวน์โหลดโมเดล"),
        ]

    async def generate(self, text: str, voice_id: str, rate: float = 1.0, pitch: float = 1.0) -> bytes:
        try:
            return await asyncio.to_thread(self._generate_sync, text, voice_id, rate)
        except Exception as e:
            edge_voice = FALLBACK_MAP.get(voice_id, "th-TH-PremwadeeNeural")
            print(f"[MakHam fallback] {type(e).__name__}: {e} -> edge-tts {edge_voice}")
            return await self._edge.generate(text, edge_voice, rate, pitch)
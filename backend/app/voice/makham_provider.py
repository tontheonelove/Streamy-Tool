"""
MakHamTTS Provider
Description: Thai TTS โดย PyThaiNLP (แพ็กเกจ pythaitts, Apache-2.0, CPU ONNX)
- ถ้าไม่ได้ติดตั้ง pythaitts -> ไม่โชว์เสียงใน dropdown (กันเครื่อง FC ที่ไม่มี)
- ถ้า generate พัง -> fallback ไป edge-tts อัตโนมัติรายข้อความ (ไลฟ์ไม่เงียบ)
- Glossary แปลงศัพท์เทคนิคอังกฤษ → เสียงอ่านไทยก่อนส่ง TTS
"""
import asyncio
import io
import re
import threading
import importlib.util

import numpy as np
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

# Description: Glossary แปลงศัพท์เทคนิค/เกม/สตรีม อังกฤษ → เสียงอ่านภาษาไทยก่อนส่ง TTS
# แก้ "gpu" → "จีพียู" แทน "เจ-พี-ยู" (โมเดลอ่านทีละตัว)
GLOSSARY = {
    # Hardware / GPU / CPU
    "gpu": "จีพียู",
    "cpu": "ซีพียู",
    "ram": "แรม",
    "rom": "รอม",
    "ssd": "เอสเอสดี",
    "hdd": "เอชดีดี",
    "nvme": "เอ็นวีเอ็มอี",
    "pcie": "พีซีไออี",
    "rtx": "อาร์ทีเอกซ์",
    "gtx": "จีทีเอกซ์",
    "radeon": "เรดิออน",
    "ryzen": "ไรเซน",
    "core": "คอร์",
    "intel": "อินเทล",
    "amd": "เอเอ็มดี",
    "nvidia": "เอ็นวิเดีย",
    "geforce": "จีฟอร์ซ",
    "fps": "เอฟพีเอส",
    "hz": "เฮิร์ตซ์",
    "ghz": "กิกะเฮิร์ตซ์",
    "mhz": "เมกะเฮิร์ตซ์",
    "gb": "กิกะไบต์",
    "mb": "เมกะไบต์",
    "tb": "เทระไบต์",
    
    # Network / Internet
    "wifi": "ไวไฟ",
    "bluetooth": "บลูทูธ",
    "ethernet": "อีเทอร์เน็ต",
    "lan": "แลน",
    "wan": "แวน",
    "ip": "ไอพี",
    "dns": "ดีเอ็นเอส",
    "dhcp": "ดีเอชซีพี",
    "http": "เอชทีทีพี",
    "https": "เอชทีทีพีเอส",
    "url": "ยูอาร์แอล",
    "api": "เอพีไอ",
    "json": "เจสัน",
    "xml": "เอกซ์เอ็มแอล",
    "html": "เอชทีเอ็มแอล",
    "css": "ซีเอสเอส",
    "js": "เจเอส",
    "jsx": "เจเอสเอกซ์",
    "tsx": "ทีเอสเอกซ์",
    
    # Social / Platform
    "youtube": "ยูทูป",
    "facebook": "เฟสบุ๊ค",
    "twitter": "ทวิตเตอร์",
    "instagram": "อินสตาแกรม",
    "tiktok": "ติ๊กต็อก",
    "discord": "ดิสคอร์ด",
    "twitch": "ทวิตช์",
    "reddit": "เรดดิท",
    "linkedin": "ลิงก์อิน",
    "github": "กิตฮับ",
    "gitlab": "กิตแล็บ",
    "git": "กิต",
    "npm": "เอ็นพีเอ็ม",
    "yarn": "ยาร์น",
    
    # Software / Dev
    "docker": "ด็อกเกอร์",
    "kubernetes": "คูเบอร์เนติส",
    "linux": "ลินุกซ์",
    "windows": "วินโดวส์",
    "mac": "แมค",
    "ios": "ไอโอเอส",
    "android": "แอนดรอยด์",
    "python": "ไพธอน",
    "javascript": "จาวาสคริปต์",
    "typescript": "ไทป์สคริปต์",
    "java": "จาวา",
    "csharp": "ซีชาร์ป",
    "cpp": "ซีพลัสพลัส",
    "rust": "รัสท์",
    "go": "โก",
    "swift": "สวิฟต์",
    "kotlin": "คอตลิน",
    "node": "โหนด",
    "react": "รีแอกต์",
    "vue": "วิว",
    "angular": "แองกูลาร์",
    "nextjs": "เน็กซ์เจเอส",
    "nuxt": "นัคซ์",
    "flask": "แฟลส์ก",
    "django": "จังโก้",
    "fastapi": "ฟาสต์เอพีไอ",
    
    # Gaming / Streaming
    "obs": "โอบีเอส",
    "streamlabs": "สตรีมแล็บส์",
    "tts": "ทีทีเอส",
    "stt": "เอสทีที",
    "asr": "เอเอสอาร์",
    "ai": "เอไอ",
    "ml": "เอ็มแอล",
    "dl": "ดีแอล",
    "nn": "เอ็นเอ็น",
    "cnn": "ซีเอ็นเอ็น",
    "rnn": "อาร์เอ็นเอ็น",
    "lstm": "แอลเอสทีเอ็ม",
    "transformer": "ทรานส์ฟอร์เมอร์",
    "bert": "เบิร์ต",
    "gpt": "จีพีที",
    "llm": "แอลแอลเอ็ม",
    "sd": "เอสดี",
    "gan": "แกน",
    "vae": "วีเออี",
    
    # Misc
    "app": "แอป",
    "ui": "ยูไอ",
    "ux": "ยูเอ็กซ์",
    "saas": "แซส",
    "paas": "แพส",
    "iaas": "ไอแอส",
    "devops": "เดฟออปส์",
    "ci": "ซีไอ",
    "cd": "ซีดี",
    "qa": "คิวเอ",
    "pr": "พีอาร์",
    "mr": "เอ็มอาร์",
    "issue": "อิสชู",
    "bug": "บั๊ก",
    "feature": "ฟีเจอร์",
    "release": "รีลีส",
    "version": "เวอร์ชัน",
    "update": "อัปเดต",
    "upgrade": "อัปเกรด",
    "install": "อินสตอลล์",
    "uninstall": "อันอินสตอลล์",
}


def preprocess_text(text: str) -> str:
    """Description: แปลงคำอังกฤษใน glossary เป็นเสียงอ่านภาษาไทยก่อนส่ง TTS"""
    for en, th in GLOSSARY.items():
        # Description: ใช้ \b (word boundary) กันแปลงคำว่า "gpu" ใน "gpugaming" → ต้องเว้นวรรค/สัญลักษณ์
        text = re.sub(rf"\b{en}\b", th, text, flags=re.IGNORECASE)
    return text


class MakHamProvider(VoiceProvider):
    name = "makham"
    description = "MakHamTTS by PyThaiNLP (CPU ONNX, Apache-2.0)"

    def __init__(self):
        self._lock = threading.Lock()
        self._engines = {}
        self._edge = EdgeTTSProvider()
        self._available = None
        self._checked = 0.0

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

    async def is_available(self):
        import time
        now = time.time()
        if self._available is None or now - self._checked > 15:
            self._available = importlib.util.find_spec("pythaitts") is not None
            self._checked = now
        return self._available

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
        # Description: preprocess คำอังกฤษ → เสียงอ่านไทย ก่อนส่ง TTS
        text = preprocess_text(text)
        try:
            return await asyncio.to_thread(self._generate_sync, text, voice_id, rate)
        except Exception as e:
            edge_voice = FALLBACK_MAP.get(voice_id, "th-TH-PremwadeeNeural")
            print(f"[MakHam fallback] {type(e).__name__}: {e} -> edge-tts {edge_voice}")
            return await self._edge.generate(text, edge_voice, rate, pitch)
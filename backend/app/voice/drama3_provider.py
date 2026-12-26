"""
Drama-3 Thai Provider
Description: เรียก microservice ที่ F:\drama3-thai ผ่าน HTTP 127.0.0.1:8102
             fallback edge-tts รายข้อความ + cache availability 15 วิ
License: weights = Fish Audio Community License v1.0 (commercial ≤ $500k/ปี)
"""
import asyncio
import json
import time
import urllib.request

from .base import VoiceProvider, VoiceInfo
from .edge_provider import EdgeTTSProvider

URL = "http://127.0.0.1:8102"

FALLBACK_MAP = {
    "drama3:male": "th-TH-NiwatNeural",
    "drama3:female": "th-TH-PremwadeeNeural",
}

# Description: Glossary แปลงศัพท์เทคนิค/เกม/สตรีม อังกฤษ → เสียงอ่านภาษาไทยก่อนส่ง Drama-3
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
    import re
    for en, th in GLOSSARY.items():
        text = re.sub(rf"\b{en}\b", th, text, flags=re.IGNORECASE)
    return text

class Drama3Provider(VoiceProvider):
    name = "drama3"
    description = "Drama-3 Thai by SanookAi (Fish Audio FACL v1.0) via local GPU microservice"

    def __init__(self):
        self._edge = EdgeTTSProvider()
        self._available = None
        self._checked = 0.0

    def _get_json(self, path):
        with urllib.request.urlopen(f"{URL}{path}", timeout=2) as r:
            return json.load(r)

    def _tts_sync(self, text, voice_id):
        body = json.dumps({"text": text, "voice_id": voice_id}).encode()
        req = urllib.request.Request(f"{URL}/api/tts", data=body, headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.read()

    async def is_available(self):
        now = time.time()
        if self._available is None or now - self._checked > 15:
            try:
                data = await asyncio.to_thread(self._get_json, "/health")
                self._available = any(data.get("voices", {}).values())
            except Exception:
                self._available = False
            self._checked = now
        return self._available

    async def list_voices(self):
        if not await self.is_available():
            return []
        try:
            raw = await asyncio.to_thread(self._get_json, "/api/voices")
        except Exception:
            return []
        return [
            VoiceInfo(id=v["id"], name=v["name"], language=v.get("language", "th"),
                      gender=v.get("gender", "male"), provider=self.name,
                      description="Drama-3 Thai (GPU microservice, FACL v1.0)")
            for v in raw
        ]

    async def generate(self, text, voice_id, rate=1.0, pitch=1.0):
        text = preprocess_text(text)  # Description: แปลงศัพท์เทคนิคก่อนส่ง
        try:
            return await asyncio.to_thread(self._tts_sync, text, voice_id)
        except Exception as e:
            edge_voice = FALLBACK_MAP.get(voice_id, "th-TH-NiwatNeural")
            print(f"[Drama3 fallback] {type(e).__name__}: {e} -> edge-tts {edge_voice}")
            return await self._edge.generate(text, edge_voice, rate, pitch)
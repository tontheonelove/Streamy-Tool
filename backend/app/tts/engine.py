"""
TTS Engine แบบ In-Memory
Description: สร้างเสียงผ่าน Voice Manager + retry + cache ใน RAM
รองรับ Auto Language / Voice per Role / Gender Detection
กฎ: เสียงที่ระบุ provider ตรงๆ (makham:/piper:) = ผู้ใช้ตั้งใจเลือก ห้ามถูก override
"""
import asyncio
import uuid
import time
from app.voice.manager import voice_manager

AUDIO_CACHE = {}
CACHE_TTL = 120


async def generate_audio(
    text: str,
    voice: str = "th-TH-NiwatNeural",
    provider: str = None,
    rate: float = 1.0,
    pitch: float = 1.0,
    auto_lang_config: dict = None,
    role: str = "normal",
    voice_per_role_config: dict = None,
    gender_config: dict = None
) -> str:
    # Description: ตรวจว่าผู้ใช้เลือกเสียงแบบระบุ provider เองหรือไม่
    explicit_provider = voice.startswith(("makham:", "piper:"))

    # Description: Voice per Role (ข้ามถ้าเลือกเสียงตรงๆ)
    if not explicit_provider and voice_per_role_config and voice_per_role_config.get("enabled"):
        voice = voice_per_role_config.get(role, voice)

    # Description: Auto Language (ข้ามถ้าเลือกเสียงตรงๆ)
    if not explicit_provider and auto_lang_config and auto_lang_config.get("enabled"):
        from app.utils.language import detect_language, get_voice_for_language
        detected = detect_language(text)
        voice = get_voice_for_language(detected, auto_lang_config, voice)

    # Description: Gender Detection (ข้ามถ้าเลือกเสียงตรงๆ)
    if not explicit_provider and gender_config and gender_config.get("enabled"):
        from app.utils.language import detect_gender
        gender = detect_gender(text)
        if gender == "male":
            voice = gender_config.get("male_voice") or "th-TH-NiwatNeural"
        elif gender == "female":
            voice = gender_config.get("female_voice") or "th-TH-PremwadeeNeural"

    # Description: routing ตาม prefix ของเสียง
    if not provider:
        if voice.startswith("piper:"):
            provider = "piper"
        elif voice.startswith("makham:"):
            provider = "makham"
        elif voice.startswith("drama3:"):
            provider = "drama3"
        else:
            provider = "edge-tts"

    audio_id = uuid.uuid4().hex

    # Description: retry 3 ครั้ง กัน connection หลุดชั่วคราว (1006)
    last_error = None
    audio_bytes = None
    for attempt in range(3):
        try:
            audio_bytes = await voice_manager.generate(text, voice, provider, rate, pitch)
            last_error = None
            break
        except Exception as e:
            last_error = e
            if attempt < 2:
                await asyncio.sleep(0.8 * (attempt + 1))
    if audio_bytes is None:
        raise last_error

    AUDIO_CACHE[audio_id] = {
        "bytes": audio_bytes,
        "created": time.time(),
    }
    return audio_id


def get_audio(audio_id: str):
    """Description: ดึง bytes เสียงจากแคช"""
    entry = AUDIO_CACHE.get(audio_id)
    return entry["bytes"] if entry else None


def delete_audio(audio_id: str):
    """Description: ลบเสียงออกจากแคช"""
    AUDIO_CACHE.pop(audio_id, None)


def cleanup_cache():
    """Description: ลบเสียงที่เก่ากว่า CACHE_TTL"""
    now = time.time()
    for key in list(AUDIO_CACHE.keys()):
        if now - AUDIO_CACHE[key]["created"] > CACHE_TTL:
            AUDIO_CACHE.pop(key, None)
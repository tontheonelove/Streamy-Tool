"""
TTS Engine แบบ In-Memory
ใช้ Voice Manager สำหรับสร้างเสียง
รองรับ Auto Language Detection และ Voice per Role
"""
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
    """
    สร้างเสียงจากข้อความ
    Args:
        text: ข้อความที่ต้องการอ่าน
        voice: ID ของเสียง
        provider: ชื่อ provider (edge-tts, piper, etc.)
        rate: ความเร็ว (0.5-2.0)
        pitch: ระดับเสียง (0.5-2.0)
        auto_lang_config: config สำหรับ auto language detection
        role: role ของผู้ส่ง (superchat/member/mod/normal)
        voice_per_role_config: config สำหรับ voice per role
    Returns:
        audio_id สำหรับใช้ใน URL
    """
    # Description: ถ้าเปิด voice_per_role ให้เลือกเสียงตาม role
    if voice_per_role_config and voice_per_role_config.get("enabled"):
        voice = voice_per_role_config.get(role, voice)
    
    # Description: ถ้าเปิด auto_language ให้ตรวจจับภาษาและเลือกเสียงอัตโนมัติ
    if auto_lang_config and auto_lang_config.get("enabled"):
        from app.utils.language import detect_language, get_voice_for_language
        detected = detect_language(text)
        voice = get_voice_for_language(detected, auto_lang_config, voice)
    
    # Description: ถ้าเปิด gender detection ให้เลือกเสียงชาย/หญิงตามคำลงท้าย (ชนะทุกกฎ)
    if gender_config and gender_config.get("enabled"):
        from app.utils.language import detect_gender
        gender = detect_gender(text)
        if gender == "male":
            voice = gender_config.get("male_voice") or "th-TH-NiwatNeural"
        elif gender == "female":
            voice = gender_config.get("female_voice") or "th-TH-PremwadeeNeural"
    
    # Description: Auto-detect provider จาก voice ID
    if not provider:
        if voice.startswith("piper:"):
            provider = "piper"
        elif voice.startswith("omni:"):
            provider = "omnivoice"
        else:
            provider = "edge-tts"
    
    audio_id = uuid.uuid4().hex
    audio_bytes = await voice_manager.generate(text, voice, provider, rate, pitch)
    
    AUDIO_CACHE[audio_id] = {
        "bytes": audio_bytes,
        "created": time.time(),
    }
    return audio_id


def get_audio(audio_id: str):
    """ดึง bytes เสียงจากแคช"""
    entry = AUDIO_CACHE.get(audio_id)
    return entry["bytes"] if entry else None


def delete_audio(audio_id: str):
    """ลบเสียงออกจากแคช"""
    AUDIO_CACHE.pop(audio_id, None)


def cleanup_cache():
    """ลบเสียงที่เก่ากว่า CACHE_TTL"""
    now = time.time()
    for key in list(AUDIO_CACHE.keys()):
        if now - AUDIO_CACHE[key]["created"] > CACHE_TTL:
            AUDIO_CACHE.pop(key, None)
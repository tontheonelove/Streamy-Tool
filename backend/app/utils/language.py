"""
Language Detection Utility
ตรวจจับภาษาของข้อความ (ไทย/อังกฤษ/ผสม)
"""
import re
from typing import Literal

try:
    from langdetect import detect, DetectorFactory
    # Description: ทำให้ผลลัพธ์ deterministic
    DetectorFactory.seed = 0
    HAS_LANGDETECT = True
except ImportError:
    HAS_LANGDETECT = False


def count_thai_chars(text: str) -> int:
    """Description: นับจำนวนตัวอักษรไทยในข้อความ"""
    return len(re.findall(r'[\u0E00-\u0E7F]', text))


def count_english_chars(text: str) -> int:
    """Description: นับจำนวนตัวอักษรอังกฤษในข้อความ"""
    return len(re.findall(r'[a-zA-Z]', text))


def detect_language_heuristic(text: str) -> Literal["th", "en", "mixed"]:
    """
    Description: ตรวจจับภาษาด้วย heuristic (Unicode range)
    เร็วกว่า langdetect แต่แม่นยำน้อยกว่า
    """
    thai_count = count_thai_chars(text)
    english_count = count_english_chars(text)
    total = thai_count + english_count
    
    if total == 0:
        return "th"  # Default
    
    thai_ratio = thai_count / total
    
    if thai_ratio > 0.3:
        return "th" if thai_ratio > 0.7 else "mixed"
    else:
        return "en"


def detect_language(text: str) -> Literal["th", "en", "mixed"]:
    """
    Description: ตรวจจับภาษาของข้อความ
    ใช้ langdetect เป็นหลัก, fallback ไปที่ heuristic
    """
    text = text.strip()
    if not text:
        return "th"
    
    # Description: ลองใช้ langdetect ก่อน
    if HAS_LANGDETECT:
        try:
            lang = detect(text)
            if lang == "th":
                return "th"
            elif lang == "en":
                return "en"
        except:
            pass
    
    # Description: Fallback ไปที่ heuristic
    return detect_language_heuristic(text)


def get_voice_for_language(
    detected_lang: str,
    voice_per_role: dict,
    default_voice: str
) -> str:
    """
    Description: เลือกเสียงตามภาษาที่ตรวจจับได้
    Args:
        detected_lang: "th", "en", "mixed"
        voice_per_role: dict ที่มี voice_th, voice_en
        default_voice: เสียง default
    Returns:
        voice_id ที่เหมาะสม
    """
    if detected_lang == "th":
        return voice_per_role.get("voice_th", default_voice)
    elif detected_lang == "en":
        return voice_per_role.get("voice_en", default_voice)
    else:  # mixed
        # Description: ถ้าผสม ใช้เสียงไทยเป็นหลัก (เพราะข้อความส่วนใหญ่เป็นไทย)
        return voice_per_role.get("voice_th", default_voice)
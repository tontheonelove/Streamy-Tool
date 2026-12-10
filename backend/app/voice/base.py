"""
Voice Provider Base Class
Abstract base สำหรับ TTS providers ทั้งหมด
"""
from abc import ABC, abstractmethod
from typing import List, Dict, Optional
from dataclasses import dataclass


@dataclass
class VoiceInfo:
    """ข้อมูลเสียง"""
    id: str
    name: str
    language: str
    gender: str
    provider: str
    description: str = ""


class VoiceProvider(ABC):
    """Base class สำหรับ TTS providers"""
    
    def __init__(self, name: str):
        self.name = name
    
    @abstractmethod
    async def list_voices(self) -> List[VoiceInfo]:
        """ดึงรายชื่อเสียงทั้งหมด"""
        pass
    
    @abstractmethod
    async def generate(self, text: str, voice_id: str, rate: float = 1.0, pitch: float = 1.0) -> bytes:
        """สร้างเสียงจากข้อความ คืนค่าเป็น bytes (MP3)"""
        pass
    
    @abstractmethod
    async def is_available(self) -> bool:
        """เช็คว่า provider พร้อมใช้งาน"""
        pass
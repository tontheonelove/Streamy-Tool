"""
Voice Manager
จัดการ providers และเลือก provider อัตโนมัติ
"""
from typing import Dict, List, Optional
from .base import VoiceProvider, VoiceInfo
from .edge_provider import EdgeTTSProvider
from .makham_provider import MakHamProvider
from .drama3_provider import Drama3Provider
# from .piper_provider import PiperProvider  # Description: ปิดชั่วคราว รอติดตั้ง tltk/dependencies ครบ


class VoiceManager:
    def __init__(self):
        self.providers: Dict[str, VoiceProvider] = {
            "edge-tts": EdgeTTSProvider(),
            "makham": MakHamProvider(),
            "drama3": Drama3Provider(),
            # "piper": PiperProvider(),  # Description: ปิดชั่วคราว รอ dependencies พร้อม
        }
        self.default_provider = "edge-tts"
        self.voice_cache: Dict[str, List[VoiceInfo]] = {}
    
    async def list_providers(self) -> List[str]:
        """ดึงรายชื่อ providers ที่พร้อมใช้งาน"""
        available = []
        for name, provider in self.providers.items():
            if await provider.is_available():
                available.append(name)
        return available
    
    async def list_voices(self, provider: Optional[str] = None) -> List[VoiceInfo]:
        """ดึงรายชื่อเสียงทั้งหมด หรือเฉพาะ provider"""
        if provider:
            if provider not in self.providers:
                return []
            if provider not in self.voice_cache:
                self.voice_cache[provider] = await self.providers[provider].list_voices()
            return self.voice_cache[provider]
        
        # Description: ดึงจากทุก provider
        all_voices = []
        for name in await self.list_providers():
            if name not in self.voice_cache:
                self.voice_cache[name] = await self.providers[name].list_voices()
            all_voices.extend(self.voice_cache[name])
        return all_voices
    
    async def generate(
        self,
        text: str,
        voice_id: str,
        provider: Optional[str] = None,
        rate: float = 1.0,
        pitch: float = 1.0
    ) -> bytes:
        """สร้างเสียงด้วย provider ที่ระบุ หรือ default"""
        if not provider:
            provider = self.default_provider
        
        if provider not in self.providers:
            raise ValueError(f"Provider '{provider}' not found")
        
        return await self.providers[provider].generate(text, voice_id, rate, pitch)
    
    async def get_voice_info(self, voice_id: str) -> Optional[VoiceInfo]:
        """ดึงข้อมูลเสียงจาก ID"""
        all_voices = await self.list_voices()
        for voice in all_voices:
            if voice.id == voice_id:
                return voice
        return None


# Description: Singleton instance
voice_manager = VoiceManager()
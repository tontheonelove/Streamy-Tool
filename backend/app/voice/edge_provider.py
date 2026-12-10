"""
Edge TTS Provider
ใช้ Microsoft Edge TTS (ฟรี, คุณภาพดี)
"""
import edge_tts
from typing import List
from .base import VoiceProvider, VoiceInfo


class EdgeTTSProvider(VoiceProvider):
    def __init__(self):
        super().__init__("edge-tts")
    
    async def list_voices(self) -> List[VoiceInfo]:
        """ดึงรายชื่อเสียงจาก edge-tts"""
        voices = await edge_tts.list_voices()
        return [
            VoiceInfo(
                id=v["ShortName"],
                name=v["FriendlyName"],
                language=v["Locale"],
                gender=v["Gender"],
                provider="edge-tts",
                description=f"{v['Locale']} - {v['Gender']}"
            )
            for v in voices
        ]
    
    async def generate(self, text: str, voice_id: str, rate: float = 1.0, pitch: float = 1.0) -> bytes:
        """สร้างเสียงด้วย edge-tts"""
        # Description: ปรับ rate และ pitch เป็น SSML format
        rate_str = f"+{int((rate - 1) * 100)}%" if rate >= 1 else f"{int((rate - 1) * 100)}%"
        pitch_str = f"+{int((pitch - 1) * 100)}Hz" if pitch >= 1 else f"{int((pitch - 1) * 100)}Hz"
        
        communicate = edge_tts.Communicate(
            text=text,
            voice=voice_id,
            rate=rate_str,
            pitch=pitch_str
        )
        
        # Description: รวบรวม audio chunks เป็น bytes
        buffer = bytearray()
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                buffer.extend(chunk["data"])
        
        return bytes(buffer)
    
    async def is_available(self) -> bool:
        """Edge TTS พร้อมใช้งานเสมอ (ต้องต่อเน็ต)"""
        return True
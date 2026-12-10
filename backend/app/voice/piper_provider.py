"""
Piper TTS Provider
Local TTS ที่เร็วมาก, offline ได้, ใช้ CPU
"""
import os
import subprocess
import tempfile
from typing import List
from .base import VoiceProvider, VoiceInfo


class PiperProvider(VoiceProvider):
    def __init__(self):
        super().__init__("piper")
        self.models_dir = os.path.join(os.path.dirname(__file__), "../../piper_models")
        self.available_voices = self._scan_voices()
    
    def _scan_voices(self) -> List[str]:
        """Description: สแกนหาโมเดลที่มีในโฟลเดอร์"""
        if not os.path.exists(self.models_dir):
            return []
        
        voices = []
        for filename in os.listdir(self.models_dir):
            if filename.endswith(".onnx"):
                voice_name = filename.replace(".onnx", "")
                voices.append(voice_name)
        return voices
    
    async def list_voices(self) -> List[VoiceInfo]:
        """Description: ดึงรายชื่อเสียงจากโมเดลที่ดาวน์โหลดไว้"""
        voices = []
        for voice_name in self.available_voices:
            voices.append(
                VoiceInfo(
                    id=f"piper:{voice_name}",
                    name=voice_name.replace("-", " ").title(),
                    language="th-TH",
                    gender="Female",
                    provider="piper",
                    description="Local Thai TTS (Fast, Offline)"
                )
            )
        return voices
    
    async def generate(self, text: str, voice_id: str, rate: float = 1.0, pitch: float = 1.0) -> bytes:
        """Description: สร้างเสียงด้วย Piper TTS"""
        voice_name = voice_id.replace("piper:", "")
        model_path = os.path.join(self.models_dir, f"{voice_name}.onnx")
        
        if not os.path.exists(model_path):
            raise ValueError(f"Piper model not found: {model_path}")
        
        with tempfile.NamedTemporaryFile(mode='w+', suffix='.txt', delete=False) as text_file:
            text_file.write(text)
            text_path = text_file.name
        
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as wav_file:
            wav_path = wav_file.name
        
        try:
            length_scale = 1.0 / rate if rate > 0 else 1.0
            
            cmd = [
                "piper",
                "--model", model_path,
                "--output_file", wav_path,
                "--length_scale", str(length_scale),
                "<", text_path
            ]
            
            with open(text_path, 'r') as f:
                process = subprocess.run(
                    ["piper", "--model", model_path, "--output_file", wav_path, "--length_scale", str(length_scale)],
                    input=text,
                    text=True,
                    capture_output=True,
                    timeout=30
                )
            
            if process.returncode != 0:
                raise RuntimeError(f"Piper error: {process.stderr}")
            
            with open(wav_path, 'rb') as f:
                wav_data = f.read()
            
            mp3_data = self._wav_to_mp3(wav_data)
            return mp3_data
            
        finally:
            if os.path.exists(text_path):
                os.remove(text_path)
            if os.path.exists(wav_path):
                os.remove(wav_path)
    
    def _wav_to_mp3(self, wav_data: bytes) -> bytes:
        """Description: แปลง WAV เป็น MP3 โดยใช้ ffmpeg"""
        import tempfile
        import subprocess
        
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as wav_file:
            wav_file.write(wav_data)
            wav_path = wav_file.name
        
        with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as mp3_file:
            mp3_path = mp3_file.name
        
        try:
            subprocess.run(
                ["ffmpeg", "-y", "-i", wav_path, "-acodec", "libmp3lame", "-q:a", "2", mp3_path],
                capture_output=True,
                timeout=30,
                check=True
            )
            
            with open(mp3_path, 'rb') as f:
                return f.read()
        finally:
            if os.path.exists(wav_path):
                os.remove(wav_path)
            if os.path.exists(mp3_path):
                os.remove(mp3_path)
    
    async def is_available(self) -> bool:
        """Description: เช็คว่า Piper พร้อมใช้งาน (มีโมเดลอย่างน้อย 1 ตัว)"""
        return len(self.available_voices) > 0
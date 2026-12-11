"""
Soundboard Manager
จัดการ sound effects, hotkeys, และ playback
"""
import json
import os
import uuid
from pathlib import Path
from typing import Dict, List, Optional
from pydantic import BaseModel


class SFX(BaseModel):
    id: str
    name: str
    filename: str
    hotkey: Optional[str] = None
    volume: float = 1.0
    category: str = "default"


class SoundboardManager:
    def __init__(self):
        self.data_dir = Path("data/soundboard")
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.config_file = self.data_dir / "soundboard.json"
        self.sfx_list: Dict[str, SFX] = {}
        self._load_config()
    
    def _load_config(self):
        """โหลดค่า soundboard จากไฟล์ JSON"""
        if self.config_file.exists():
            with open(self.config_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
                self.sfx_list = {sfx['id']: SFX(**sfx) for sfx in data.get('sfx', [])}
        else:
            self._create_default_config()
    
    def _save_config(self):
        """บันทึกค่า soundboard ลงไฟล์ JSON"""
        data = {
            'sfx': [sfx.dict() for sfx in self.sfx_list.values()]
        }
        with open(self.config_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
    
    def _create_default_config(self):
        """สร้างค่า default soundboard"""
        default_sfx = [
            SFX(id="airhorn", name="Airhorn", filename="airhorn.mp3", hotkey="ctrl+alt+1", volume=0.8, category="fun"),
            SFX(id="laugh", name="Laugh", filename="laugh.mp3", hotkey="ctrl+alt+2", volume=0.7, category="fun"),
            SFX(id="rimshot", name="Rimshot", filename="rimshot.mp3", hotkey="ctrl+alt+3", volume=0.8, category="fun"),
            SFX(id="applause", name="Applause", filename="applause.mp3", hotkey="ctrl+alt+4", volume=0.7, category="fun"),
            SFX(id="crickets", name="Crickets", filename="crickets.mp3", hotkey="ctrl+alt+5", volume=0.6, category="fun"),
            SFX(id="sad_trombone", name="Sad Trombone", filename="sad-trombone.mp3", hotkey="ctrl+alt+6", volume=0.7, category="fun"),
        ]
        self.sfx_list = {sfx.id: sfx for sfx in default_sfx}
        self._save_config()
    
    def get_all(self) -> List[SFX]:
        """ดึงรายการ SFX ทั้งหมด"""
        return list(self.sfx_list.values())
    
    def get(self, sfx_id: str) -> Optional[SFX]:
        """ดึง SFX ตาม ID"""
        return self.sfx_list.get(sfx_id)
    
    def add(self, name: str, filename: str, hotkey: Optional[str] = None, volume: float = 1.0, category: str = "custom") -> SFX:
        """เพิ่ม SFX ใหม่"""
        sfx_id = str(uuid.uuid4())[:8]
        sfx = SFX(id=sfx_id, name=name, filename=filename, hotkey=hotkey, volume=volume, category=category)
        self.sfx_list[sfx_id] = sfx
        self._save_config()
        return sfx
    
    def update(self, sfx_id: str, **kwargs) -> Optional[SFX]:
        """อัพเดท SFX"""
        if sfx_id not in self.sfx_list:
            return None
        sfx = self.sfx_list[sfx_id]
        for key, value in kwargs.items():
            if hasattr(sfx, key):
                setattr(sfx, key, value)
        self._save_config()
        return sfx
    
    def delete(self, sfx_id: str) -> bool:
        """ลบ SFX"""
        if sfx_id in self.sfx_list:
            sfx = self.sfx_list[sfx_id]
            file_path = self.data_dir / sfx.filename
            if file_path.exists():
                file_path.unlink()
            del self.sfx_list[sfx_id]
            self._save_config()
            return True
        return False
    
    def get_audio_path(self, sfx_id: str) -> Optional[Path]:
        """ดึง path ของไฟล์เสียง SFX"""
        sfx = self.get(sfx_id)
        if not sfx:
            return None
        file_path = self.data_dir / sfx.filename
        return file_path if file_path.exists() else None


soundboard_manager = SoundboardManager()
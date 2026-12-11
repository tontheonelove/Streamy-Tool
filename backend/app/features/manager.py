# backend/app/features/manager.py
"""
Feature Flags Manager
จัดการการเปิด/ปิดฟีเจอร์และค่าตั้งค่าแบบ dynamic
รองรับ nested config, presets, และ hot reload
"""
import json
import os
import asyncio
from typing import Dict, Any, Optional
from datetime import datetime


class FeatureFlags:
    def __init__(self, config_path: str = "data/features.json"):
        self.config_path = config_path
        self.lock = asyncio.Lock()
        self.config: Dict[str, Any] = {}
        self.presets: Dict[str, Dict[str, Any]] = {}
        self._load_config()
    
    # Description: แมปเสียง legacy ที่เลิกใช้แล้ว กลับเป็น edge-tts กัน config/preset เก่าพัง
    LEGACY_VOICE_MAP = {
        "omni:th-male": "th-TH-NiwatNeural",
        "omni:th-female": "th-TH-PremwadeeNeural",
        "omni:en-male": "en-US-ChristopherNeural",
        "omni:en-female": "en-US-AriaNeural",
        "omni:auto": "th-TH-NiwatNeural",
    }

    def _migrate_legacy_voices(self, node):
        """Description: เดิน recursive แปลง voice id เก่าทุกจุดใน config/preset"""
        if isinstance(node, dict):
            for k, v in node.items():
                if isinstance(v, str) and v in self.LEGACY_VOICE_MAP:
                    node[k] = self.LEGACY_VOICE_MAP[v]
                else:
                    self._migrate_legacy_voices(v)
        elif isinstance(node, list):
            for item in node:
                self._migrate_legacy_voices(item)

    def _load_config(self):
        """โหลด config จากไฟล์ JSON"""
        if not os.path.exists(self.config_path):
            os.makedirs(os.path.dirname(self.config_path), exist_ok=True)
            self._save_default_config()
        
        with open(self.config_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            self.config = data.get('features', {})
            self.presets = data.get('presets', {})
            self._migrate_legacy_voices(self.config)
            for p in self.presets.values():
                self._migrate_legacy_voices(p.get('features', {}))
    
    def _save_config(self):
        """บันทึก config ลงไฟล์ JSON"""
        data = {
            'features': self.config,
            'presets': self.presets,
            'updated_at': datetime.now().isoformat()
        }
        with open(self.config_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
    
    def _save_default_config(self):
        """สร้าง config default"""
        default = {
            "features": {
                "tts": {
                    "enabled": True,
                    "default_voice": "th-TH-NiwatNeural",
                    "default_provider": "edge-tts",
                    "rate": 1.0,
                    "pitch": 1.0,
                    "volume": 1.0,
                    "voice_per_role": {
                        "enabled": False,
                        "superchat": "th-TH-PremwadeeNeural",
                        "member": "th-TH-NiwatNeural",
                        "mod": "th-TH-NiwatNeural",
                        "normal": "th-TH-NiwatNeural"
                    },
                    "auto_language": {
                        "enabled": False,
                        "voice_th": "th-TH-NiwatNeural",
                        "voice_en": "en-US-ChristopherNeural"
                    },
                    "gender_detection": {
                        "enabled": False,
                        "male_voice": "th-TH-NiwatNeural",
                        "female_voice": "th-TH-PremwadeeNeural"
                    }
                },
                "queue": {
                    "enabled": True,
                    "max_size": 10,
                    "auto_play": True,
                    "cooldown_sec": 8.0,
                    "dedupe_window_sec": 30.0,
                    "burst_max": 4
                },
                "youtube": {
                    "enabled": True,
                    "auto_reconnect": True
                },
                "overlay": {
                    "enabled": True,
                    "show_text": False,
                    "animation": "fade"
                },
                "filters": {
                    "skip_links": True,
                    "strip_emoji": True,
                    "max_length": 120,
                    "bad_words": []
                }
            },
            "presets": {
                "default": {
                    "name": "Default",
                    "description": "ค่าเริ่มต้น",
                    "features": {}
                }
            }
        }
        with open(self.config_path, 'w', encoding='utf-8') as f:
            json.dump(default, f, indent=2, ensure_ascii=False)
    
    async def get_all(self) -> Dict[str, Any]:
        """ดึงค่า features ทั้งหมด"""
        async with self.lock:
            return self.config.copy()
    
    async def get(self, feature: str, key: Optional[str] = None) -> Any:
        """ดึงค่า feature เฉพาะตัว"""
        async with self.lock:
            if key:
                return self.config.get(feature, {}).get(key)
            return self.config.get(feature, {})
    
    async def update(self, feature: str, updates: Dict[str, Any]) -> Dict[str, Any]:
        """อัพเดทค่า feature"""
        async with self.lock:
            if feature not in self.config:
                self.config[feature] = {}
            self.config[feature].update(updates)
            self._save_config()
            return self.config[feature]
    
    async def toggle(self, feature: str, enabled: bool) -> bool:
        """เปิด/ปิด feature"""
        async with self.lock:
            if feature not in self.config:
                self.config[feature] = {}
            self.config[feature]['enabled'] = enabled
            self._save_config()
            return enabled
    
    async def get_presets(self) -> Dict[str, Dict[str, Any]]:
        """ดึง presets ทั้งหมด"""
        async with self.lock:
            return self.presets.copy()
    
    async def save_preset(self, preset_id: str, name: str, description: str = "") -> Dict[str, Any]:
        """บันทึก preset จากค่าปัจจุบัน"""
        async with self.lock:
            self.presets[preset_id] = {
                'name': name,
                'description': description,
                'features': self.config.copy(),
                'created_at': datetime.now().isoformat()
            }
            self._save_config()
            return self.presets[preset_id]
    
    async def load_preset(self, preset_id: str) -> bool:
        """โหลด preset"""
        async with self.lock:
            if preset_id not in self.presets:
                return False
            preset = self.presets[preset_id]
            self.config = preset['features'].copy()
            self._migrate_legacy_voices(self.config)
            self._save_config()
            return True
    
    async def delete_preset(self, preset_id: str) -> bool:
        """ลบ preset"""
        async with self.lock:
            if preset_id not in self.presets:
                return False
            del self.presets[preset_id]
            self._save_config()
            return True


# Singleton instance
feature_flags = FeatureFlags()
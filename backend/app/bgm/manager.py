"""
BGM Manager
Description: จัดการคลังเพลงพื้นหลัง (loop) + สถานะเล่นปัจจุบัน สำหรับ Overlay/OBS
"""
import json
import uuid
from pathlib import Path
from typing import Dict, List, Optional
from pydantic import BaseModel


class BGMTrack(BaseModel):
    id: str
    name: str
    filename: str
    volume: float = 0.5
    loop: bool = True


class BGMManager:
    def __init__(self):
        self.data_dir = Path("data/bgm")
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.config_file = self.data_dir / "bgm.json"
        self.tracks: Dict[str, BGMTrack] = {}
        self.current_id: Optional[str] = None
        self.playing: bool = False
        self._load()

    def _load(self):
        if self.config_file.exists():
            with open(self.config_file, "r", encoding="utf-8") as f:
                data = json.load(f)
            self.tracks = {t["id"]: BGMTrack(**t) for t in data.get("tracks", [])}
        else:
            self._save()

    def _save(self):
        with open(self.config_file, "w", encoding="utf-8") as f:
            json.dump({"tracks": [t.dict() for t in self.tracks.values()]}, f, indent=2, ensure_ascii=False)

    def get_all(self) -> List[BGMTrack]:
        return list(self.tracks.values())

    def get(self, tid: str) -> Optional[BGMTrack]:
        return self.tracks.get(tid)

    def add(self, name: str, filename: str, volume: float = 0.5, loop: bool = True) -> BGMTrack:
        tid = uuid.uuid4().hex[:8]
        t = BGMTrack(id=tid, name=name, filename=filename, volume=volume, loop=loop)
        self.tracks[tid] = t
        self._save()
        return t

    def update(self, tid: str, **kw) -> Optional[BGMTrack]:
        t = self.tracks.get(tid)
        if not t:
            return None
        for k, v in kw.items():
            if hasattr(t, k):
                setattr(t, k, v)
        self._save()
        return t

    def delete(self, tid: str) -> bool:
        t = self.tracks.get(tid)
        if not t:
            return False
        p = self.data_dir / t.filename
        if p.exists():
            p.unlink()
        del self.tracks[tid]
        if self.current_id == tid:
            self.current_id = None
            self.playing = False
        self._save()
        return True

    def play(self, tid: str) -> Optional[dict]:
        if tid not in self.tracks:
            return None
        self.current_id = tid
        self.playing = True
        return self.state()

    def stop(self) -> dict:
        self.playing = False
        self.current_id = None
        return self.state()

    def set_volume(self, v: float) -> dict:
        v = max(0.0, min(1.0, v))
        if self.current_id:
            self.update(self.current_id, volume=v)
        return self.state()

    def state(self) -> dict:
        t = self.tracks.get(self.current_id) if self.current_id else None
        return {
            "playing": bool(self.playing and t),
            "current_id": t.id if t else None,
            "name": t.name if t else None,
            "filename": t.filename if t else None,
            "volume": t.volume if t else 0.5,
            "loop": t.loop if t else True,
        }


bgm_manager = BGMManager()
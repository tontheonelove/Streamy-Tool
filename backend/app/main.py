# Description: FastAPI entry point ของระบบ YouTube Chat TTS
# เวอร์ชัน In-Memory + Voice per Role

import asyncio
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, Response, UploadFile, File
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path
import os
import uuid

from app.config import get_settings
from app.tts.engine import generate_audio, get_audio, cleanup_cache
from app.queue.manager import queue_manager
from app.chat.youtube import listener
from app.ws.manager import manager
from app.features.manager import feature_flags
from app.soundboard.manager import soundboard_manager
from app.utils.language import detect_language

settings = get_settings()


async def cleanup_memory_cache():
    """Description: background task ลบเสียงเก่าใน RAM ทุก 30 วินาที"""
    while True:
        await asyncio.sleep(30)
        cleanup_cache()


async def warmup_makham():
    """Description: โหลด MakHam engine ล่วงหน้าใน background กันดีเลย์ข้อความแรก"""
    try:
        from app.voice.manager import voice_manager
        prov = voice_manager.providers.get("makham")
        if prov and await prov.is_available():
            await prov.generate("เทส", "makham:female")
            await prov.generate("เทส", "makham:male")
            print("[warmup] MakHam engines ready")
    except Exception as e:
        print(f"[warmup] skip makham: {type(e).__name__}: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Description: เปิด/ปิด background task ตอน startup/shutdown"""
    task = asyncio.create_task(cleanup_memory_cache())
    warmup = asyncio.create_task(warmup_makham())
    yield
    task.cancel()
    warmup.cancel()


app = FastAPI(
    title=settings.app_name,
    description="Streamy Tool - Complete streaming tools for streamers (TTS, Soundboard, OBS Integration)",
    version="1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    """Description: Endpoint ตรวจสอบว่า Backend ทำงานอยู่"""
    return {
        "status": "ok",
        "service": "youtube-chat-tts-api",
        "app": settings.app_name,
    }


class TTSRequest(BaseModel):
    """Description: โมเดลรับข้อความและชื่อเสียงสำหรับทดสอบเสียง"""
    text: str
    voice: str = "th-TH-NiwatNeural"
    role: str = "normal"


@app.post("/api/tts/test")
async def test_tts(req: TTSRequest):
    """Description: ทดสอบสร้างเสียง คืน URL สำหรับเล่นจาก RAM"""
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text is empty")
    
    features = await feature_flags.get_all()
    tts_config = features.get("tts", {})
    auto_lang_config = tts_config.get("auto_language")
    voice_per_role_config = tts_config.get("voice_per_role")
    gender_config = tts_config.get("gender_detection")
    
    # Description: ส่งเสียงที่เลือกตรงๆ ให้ engine จัดการ override ที่เดียว
    voice_to_use = req.voice
    
    audio_id = await generate_audio(
        req.text,
        voice_to_use,
        auto_lang_config=auto_lang_config,
        role=req.role,
        voice_per_role_config=voice_per_role_config,
        gender_config=gender_config
    )
    return {"filename": audio_id, "audio_url": f"/api/audio/{audio_id}"}


@app.get("/api/audio/{audio_id}")
async def get_audio_file(audio_id: str):
    """Description: ส่ง bytes เสียงจาก RAM ให้ Overlay/Player เล่น"""
    data = get_audio(audio_id)
    if data is None:
        raise HTTPException(status_code=404, detail="Audio not found or expired")
    media = "audio/wav" if data[:4] == b"RIFF" else "audio/mpeg"
    return Response(
        content=data,
        media_type=media,
        headers={"Cache-Control": "no-store"},
    )


@app.websocket("/ws/overlay")
async def websocket_endpoint(websocket: WebSocket):
    """Description: จุดเชื่อมต่อ WebSocket ของหน้า OBS Overlay"""
    await manager.connect(websocket)
    # Description: ส่งสถานะ BGM ปัจจุบันให้ overlay ที่เพิ่งเชื่อมต่อ (refresh OBS แล้วเพลงกลับเอง)
    try:
        from app.bgm.manager import bgm_manager
        st = bgm_manager.state()
        if st.get("playing"):
            await websocket.send_json({"type": "bgm_state", **st})
    except Exception:
        pass
    try:
        while True:
            data = await websocket.receive_json()
            if data.get("type") == "audio_ended":
                next_item = await queue_manager.get_next()
                if next_item:
                    await manager.broadcast({"type": "play", **next_item})
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        print(f"WebSocket Error: {e}")
        manager.disconnect(websocket)


@app.post("/api/overlay/send")
async def send_to_overlay(req: TTSRequest):
    """Description: รับข้อความเข้าคิว และสั่งเล่นถ้าคิวว่าง"""
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text is empty")
    
    features = await feature_flags.get_all()
    tts_config = features.get("tts", {})
    auto_lang_config = tts_config.get("auto_language")
    voice_per_role_config = tts_config.get("voice_per_role")
    
    # Description: ส่งเสียงที่เลือกตรงๆ ให้ engine จัดการ override ที่เดียว
    voice_to_use = req.voice
    
    audio_id = await generate_audio(
        req.text,
        voice_to_use,
        auto_lang_config=auto_lang_config,
        role=req.role,
        voice_per_role_config=voice_per_role_config,
        gender_config=gender_config
    )
    audio_url = f"/api/audio/{audio_id}"

    added = await queue_manager.add(req.text, audio_url)
    if not added:
        return {"status": "queue_full", "message": "คิวเต็ม ระบบข้ามข้อความนี้"}

    status = await queue_manager.get_status()
    if not status["is_playing"]:
        next_item = await queue_manager.get_next()
        if next_item:
            await manager.broadcast({"type": "play", **next_item})
    return {"status": "queued"}


@app.get("/api/queue/status")
async def get_queue_status():
    """Description: คืนสถานะคิวให้ Dashboard"""
    return await queue_manager.get_status()


@app.post("/api/queue/skip")
async def skip_queue():
    """Description: ข้ามเสียงปัจจุบัน แล้วเล่นตัวถัดไป"""
    await queue_manager.skip()
    next_item = await queue_manager.get_next()
    if next_item:
        await manager.broadcast({"type": "play", **next_item})
    else:
        await manager.broadcast({"type": "stop"})
    return {"status": "skipped"}


@app.post("/api/queue/clear")
async def clear_queue():
    """Description: ล้างคิวทั้งหมดและหยุดเสียง"""
    await queue_manager.clear()
    await manager.broadcast({"type": "stop"})
    return {"status": "cleared"}


class YouTubeStartRequest(BaseModel):
    """Description: โมเดลรับ URL หรือ Video ID ของ YouTube"""
    video_id: str


@app.post("/api/youtube/start")
async def start_youtube(req: YouTubeStartRequest):
    """Description: เริ่มดึงแชทจาก YouTube"""
    await listener.start(req.video_id)
    return {"status": "started", "video_id": listener.video_id}


@app.post("/api/youtube/stop")
async def stop_youtube():
    """Description: หยุดดึงแชท"""
    listener.stop()
    return {"status": "stopped"}


@app.get("/api/youtube/status")
async def youtube_status():
    """Description: คืนสถานะการดึงแชท"""
    return {
        "is_running": listener.is_running,
        "video_id": listener.video_id,
    }


@app.get("/api/features")
async def get_features():
    """Description: ดึงค่า features ทั้งหมด"""
    return await feature_flags.get_all()


@app.post("/api/features/{feature}")
async def update_feature(feature: str, updates: dict):
    """Description: อัพเดทค่า feature"""
    result = await feature_flags.update(feature, updates)
    return {"status": "ok", "feature": feature, "data": result}


@app.post("/api/features/{feature}/toggle")
async def toggle_feature(feature: str, enabled: bool):
    """Description: เปิด/ปิด feature"""
    result = await feature_flags.toggle(feature, enabled)
    return {"status": "ok", "feature": feature, "enabled": result}


@app.get("/api/presets")
async def get_presets():
    """Description: ดึง presets ทั้งหมด"""
    return await feature_flags.get_presets()


@app.post("/api/presets/{preset_id}")
async def save_preset(preset_id: str, name: str, description: str = ""):
    """Description: บันทึก preset"""
    result = await feature_flags.save_preset(preset_id, name, description)
    return {"status": "ok", "preset": preset_id, "data": result}


@app.put("/api/presets/{preset_id}/load")
async def load_preset(preset_id: str):
    """Description: โหลด preset"""
    success = await feature_flags.load_preset(preset_id)
    if not success:
        raise HTTPException(status_code=404, detail="Preset not found")
    return {"status": "ok", "preset": preset_id}


@app.delete("/api/presets/{preset_id}")
async def delete_preset(preset_id: str):
    """Description: ลบ preset"""
    success = await feature_flags.delete_preset(preset_id)
    if not success:
        raise HTTPException(status_code=404, detail="Preset not found")
    return {"status": "ok", "preset": preset_id}


@app.get("/api/voice/providers")
async def get_voice_providers():
    """Description: ดึงรายชื่อ providers ที่พร้อมใช้งาน"""
    from app.voice.manager import voice_manager
    return await voice_manager.list_providers()


@app.get("/api/voice/list")
async def get_voice_list(provider: str = None):
    """Description: ดึงรายชื่อเสียงทั้งหมด หรือเฉพาะ provider"""
    from app.voice.manager import voice_manager
    voices = await voice_manager.list_voices(provider)
    return [
        {
            "id": v.id,
            "name": v.name,
            "language": v.language,
            "gender": v.gender,
            "provider": v.provider,
            "description": v.description
        }
        for v in voices
    ]



# ========== Soundboard API ==========

@app.get("/api/soundboard/list")
async def get_soundboard():
    """Description: ดึงรายการ SFX ทั้งหมด"""
    return [s.dict() for s in soundboard_manager.get_all()]


@app.post("/api/soundboard/play/{sfx_id}")
async def play_sfx(sfx_id: str):
    """Description: เล่น SFX และ broadcast ไปยัง Overlay"""
    sfx = soundboard_manager.get(sfx_id)
    if not sfx:
        raise HTTPException(status_code=404, detail="SFX not found")
    await manager.broadcast({
        "type": "sfx_play",
        "sfx_id": sfx.id,
        "filename": sfx.filename,
        "volume": sfx.volume
    })
    return {"status": "playing", "sfx_id": sfx_id}


@app.post("/api/soundboard/upload")
async def upload_sfx(
    name: str,
    volume: float = 1.0,
    hotkey: Optional[str] = None,
    file: UploadFile = File(...)
):
    """Description: อัปโหลด custom SFX (name/volume/hotkey ส่งผ่าน query string)"""
    import shutil
    ext = os.path.splitext(file.filename or "")[1].lower() or ".mp3"
    filename = f"custom_{uuid.uuid4().hex[:8]}{ext}"
    file_path = soundboard_manager.data_dir / filename
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    sfx = soundboard_manager.add(
        name=name,
        filename=filename,
        hotkey=hotkey,
        volume=volume,
        category="custom"
    )
    return {"status": "uploaded", "sfx": sfx.dict()}


@app.put("/api/soundboard/{sfx_id}")
async def update_sfx(
    sfx_id: str,
    name: Optional[str] = None,
    hotkey: Optional[str] = None,
    volume: Optional[float] = None
):
    """Description: แก้ไขชื่อ/ปุ่มลัด/ความดัง ของ SFX"""
    updates = {}
    if name is not None:
        updates["name"] = name
    if hotkey is not None:
        updates["hotkey"] = hotkey if hotkey else None
    if volume is not None:
        updates["volume"] = volume
    sfx = soundboard_manager.update(sfx_id, **updates)
    if not sfx:
        raise HTTPException(status_code=404, detail="SFX not found")
    return {"status": "updated", "sfx": sfx.dict()}


@app.delete("/api/soundboard/{sfx_id}")
async def delete_sfx(sfx_id: str):
    """Description: ลบ SFX และไฟล์เสียง"""
    if not soundboard_manager.delete(sfx_id):
        raise HTTPException(status_code=404, detail="SFX not found")
    return {"status": "deleted", "sfx_id": sfx_id}


@app.get("/api/soundboard/audio/{filename}")
async def get_sfx_audio(filename: str):
    """Description: ส่งไฟล์เสียง SFX ให้ Overlay/Dashboard เล่น"""
    safe_name = Path(filename).name
    file_path = soundboard_manager.data_dir / safe_name
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found")
    media = {
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
        ".ogg": "audio/ogg",
        ".m4a": "audio/mp4",
    }.get(file_path.suffix.lower(), "audio/mpeg")
    return FileResponse(path=file_path, media_type=media, filename=safe_name)


# ========== Language Detection API ==========

@app.post("/api/detect-language")
async def detect_lang(text: str):
    """Description: ตรวจจับภาษาและเพศจากคำลงท้าย"""
    from app.utils.language import detect_gender
    lang = detect_language(text)
    gender = detect_gender(text)
    return {"text": text, "detected_language": lang, "detected_gender": gender}



# ========== BGM API ==========

@app.get("/api/bgm/list")
async def bgm_list():
    """Description: คลังเพลง + สถานะเล่นปัจจุบัน"""
    from app.bgm.manager import bgm_manager
    return {"tracks": [t.dict() for t in bgm_manager.get_all()], "state": bgm_manager.state()}


@app.post("/api/bgm/upload")
async def bgm_upload(name: str, volume: float = 0.5, loop: bool = True, file: UploadFile = File(...)):
    """Description: อัปโหลดเพลงพื้นหลัง"""
    import shutil
    from app.bgm.manager import bgm_manager
    ext = os.path.splitext(file.filename or "")[1].lower() or ".mp3"
    filename = f"bgm_{uuid.uuid4().hex[:8]}{ext}"
    with open(bgm_manager.data_dir / filename, "wb") as buf:
        shutil.copyfileobj(file.file, buf)
    t = bgm_manager.add(name=name, filename=filename, volume=volume, loop=loop)
    return {"status": "uploaded", "track": t.dict()}


@app.put("/api/bgm/{track_id}")
async def bgm_update(track_id: str, name: Optional[str] = None, volume: Optional[float] = None, loop: Optional[bool] = None):
    """Description: แก้ชื่อ/เสียง/loop ของเพลง"""
    from app.bgm.manager import bgm_manager
    kw = {}
    if name is not None: kw["name"] = name
    if volume is not None: kw["volume"] = volume
    if loop is not None: kw["loop"] = loop
    t = bgm_manager.update(track_id, **kw)
    if not t:
        raise HTTPException(status_code=404, detail="Track not found")
    return {"status": "updated", "track": t.dict()}


@app.delete("/api/bgm/{track_id}")
async def bgm_delete(track_id: str):
    """Description: ลบเพลง (หยุดถ้าเล่นอยู่)"""
    from app.bgm.manager import bgm_manager
    was_current = bgm_manager.current_id == track_id
    if not bgm_manager.delete(track_id):
        raise HTTPException(status_code=404, detail="Track not found")
    if was_current:
        await manager.broadcast({"type": "bgm_stop"})
    return {"status": "deleted"}


@app.post("/api/bgm/play/{track_id}")
async def bgm_play(track_id: str):
    """Description: เล่นเพลงพื้นหลังแบบ loop ออก Overlay"""
    from app.bgm.manager import bgm_manager
    st = bgm_manager.play(track_id)
    if st is None or not st["filename"]:
        raise HTTPException(status_code=404, detail="Track not found")
    await manager.broadcast({"type": "bgm_play", **st})
    return {"status": "playing", "state": st}


@app.post("/api/bgm/stop")
async def bgm_stop():
    """Description: หยุดเพลงพื้นหลัง"""
    from app.bgm.manager import bgm_manager
    st = bgm_manager.stop()
    await manager.broadcast({"type": "bgm_stop"})
    return {"status": "stopped", "state": st}


@app.post("/api/bgm/volume")
async def bgm_volume(volume: float):
    """Description: ปรับเสียงเพลงที่เล่นอยู่แบบเรียลไทม์"""
    from app.bgm.manager import bgm_manager
    st = bgm_manager.set_volume(volume)
    await manager.broadcast({"type": "bgm_volume", "volume": st["volume"]})
    return {"status": "ok", "state": st}


@app.get("/api/bgm/audio/{filename}")
async def bgm_audio(filename: str):
    """Description: ส่งไฟล์เพลงให้ Overlay เล่น"""
    from app.bgm.manager import bgm_manager
    safe = Path(filename).name
    p = bgm_manager.data_dir / safe
    if not p.exists():
        raise HTTPException(status_code=404, detail="Audio not found")
    media = {".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg", ".m4a": "audio/mp4"}.get(p.suffix.lower(), "audio/mpeg")
    return FileResponse(path=p, media_type=media, filename=safe)
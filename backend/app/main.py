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
import uuid

from app.config import get_settings
from app.tts.engine import generate_audio, get_audio, cleanup_cache
from app.queue.manager import queue_manager
from app.chat.youtube import listener
from app.ws.manager import manager
from app.features.manager import feature_flags

settings = get_settings()


async def cleanup_memory_cache():
    """Description: background task ลบเสียงเก่าใน RAM ทุก 30 วินาที"""
    while True:
        await asyncio.sleep(30)
        cleanup_cache()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Description: เปิด/ปิด background task ตอน startup/shutdown"""
    task = asyncio.create_task(cleanup_memory_cache())
    yield
    task.cancel()


app = FastAPI(
    title=settings.app_name,
    description="Streamy Tool - Complete streaming tools for streamers (TTS, Soundboard, OBS Integration)",
    version="1.3.0",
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
    
    voice_to_use = req.voice
    if auto_lang_config and auto_lang_config.get("enabled"):
        from app.utils.language import detect_language
        detected = detect_language(req.text)
        if detected == "th":
            voice_to_use = auto_lang_config.get("voice_th", req.voice)
        elif detected == "en":
            voice_to_use = auto_lang_config.get("voice_en", req.voice)
    
    audio_id = await generate_audio(
        req.text,
        voice_to_use,
        auto_lang_config=auto_lang_config,
        role=req.role,
        voice_per_role_config=voice_per_role_config
    )
    return {"filename": audio_id, "audio_url": f"/api/audio/{audio_id}"}


@app.get("/api/audio/{audio_id}")
async def get_audio_file(audio_id: str):
    """Description: ส่ง bytes เสียงจาก RAM ให้ Overlay/Player เล่น"""
    data = get_audio(audio_id)
    if data is None:
        raise HTTPException(status_code=404, detail="Audio not found or expired")
    return Response(
        content=data,
        media_type="audio/mpeg",
        headers={"Cache-Control": "no-store"},
    )


@app.websocket("/ws/overlay")
async def websocket_endpoint(websocket: WebSocket):
    """Description: จุดเชื่อมต่อ WebSocket ของหน้า OBS Overlay"""
    await manager.connect(websocket)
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
    
    voice_to_use = req.voice
    if auto_lang_config and auto_lang_config.get("enabled"):
        from app.utils.language import detect_language
        detected = detect_language(req.text)
        if detected == "th":
            voice_to_use = auto_lang_config.get("voice_th", req.voice)
        elif detected == "en":
            voice_to_use = auto_lang_config.get("voice_en", req.voice)
    
    audio_id = await generate_audio(
        req.text,
        voice_to_use,
        auto_lang_config=auto_lang_config,
        role=req.role,
        voice_per_role_config=voice_per_role_config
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
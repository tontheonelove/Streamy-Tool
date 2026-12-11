"""
OmniVoice Microservice for Streamy Tool
Description: บริการ TTS local แยก process (port 8101) พร้อม watchdog กัน VRAM leak
- USE_HUB_KERNELS=0 บังคับในโค้ด (กัน crash triton บน Windows)
- watchdog: ครบ N ครั้ง หรือ VRAM เกินเกณฑ์ -> exit code 42 ให้ bat รีสตาร์ทเอง
"""
import os
os.environ.setdefault("USE_HUB_KERNELS", "0")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import asyncio
import io
import time

import soundfile as sf
import torch
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
from omnivoice import OmniVoice

# ---------- Config (ปรับผ่าน environment variable ได้) ----------
DEVICE = "cuda:0" if torch.cuda.is_available() else "cpu"
_default_dtype = "float16" if DEVICE.startswith("cuda") else "float32"
DTYPE = {
    "float16": torch.float16,
    "float32": torch.float32,
    "bfloat16": torch.bfloat16,
}[os.environ.get("OMNIVOICE_DTYPE", _default_dtype)]
NUM_STEP = int(os.environ.get("OMNIVOICE_NUM_STEP", "16"))      # 16 = เร็วขึ้น (ค่าเต็ม 32)
MAX_GEN = int(os.environ.get("OMNIVOICE_MAX_GENERATIONS", "200"))  # รีสตาร์ททุก 200 ครั้ง
VRAM_LIMIT_GB = float(os.environ.get("OMNIVOICE_VRAM_LIMIT_GB", "5.0"))

# Description:预设เสียงแบบ Voice Design (แก้ instruct ได้ตามชอบ)
VOICES = {
    "omni:th-male":   {"instruct": "male",   "name": "OmniVoice Thai Male",   "language": "th", "gender": "Male"},
    "omni:th-female": {"instruct": "female, young adult, moderate pitch", "name": "OmniVoice Thai Female", "language": "th", "gender": "Female"},
    "omni:en-male":   {"instruct": "male, young adult, moderate pitch",   "name": "OmniVoice English Male",   "language": "en", "gender": "Male"},
    "omni:en-female": {"instruct": "female, young adult, moderate pitch", "name": "OmniVoice English Female", "language": "en", "gender": "Female"},
    "omni:auto":      {"instruct": None,                                  "name": "OmniVoice Auto",      "language": "th", "gender": "Unknown"},
}

app = FastAPI(title="OmniVoice Service", version="1.0")
_lock = asyncio.Lock()
_state = {"generations": 0, "restarting": False, "loaded_at": time.time()}

print(f"[OmniVoice] loading model device={DEVICE} dtype={DTYPE} num_step={NUM_STEP} ...")
model = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map=DEVICE, dtype=DTYPE)
print("[OmniVoice] model ready.")


class TTSRequest(BaseModel):
    text: str
    voice: str = "omni:th-female"
    speed: float = 1.0
    instruct: str | None = None   # Description: override instruct เพื่อจูนเสียงรายครั้ง
    num_step: int | None = None   # Description: override diffusion steps รายครั้ง


def _generate_sync(text: str, instruct, speed: float, num_step: int | None = None) -> bytes:
    """Description: สร้างเสียงแบบ blocking แล้วแปลงเป็น WAV bytes (24kHz PCM16)"""
    kwargs = {"text": text, "num_step": num_step or NUM_STEP, "speed": speed}
    if instruct:
        kwargs["instruct"] = instruct
    audio = model.generate(**kwargs)
    buf = io.BytesIO()
    sf.write(buf, audio[0], 24000, format="WAV", subtype="PCM_16")
    return buf.getvalue()


def _vram_gb():
    if not torch.cuda.is_available():
        return 0.0, 0.0
    return (
        round(torch.cuda.memory_allocated() / 1e9, 2),
        round(torch.cuda.memory_reserved() / 1e9, 2),
    )


async def _delayed_exit():
    await asyncio.sleep(0.5)
    os._exit(42)  # Description: code 42 = ให้ run_omnivoice.bat รีสตาร์ทเคลียร์ VRAM


@app.get("/health")
async def health():
    alloc, reserved = _vram_gb()
    return {
        "status": "restarting" if _state["restarting"] else "ok",
        "device": DEVICE,
        "dtype": str(DTYPE),
        "num_step": NUM_STEP,
        "generations": _state["generations"],
        "max_generations": MAX_GEN,
        "vram_allocated_gb": alloc,
        "vram_reserved_gb": reserved,
        "vram_limit_gb": VRAM_LIMIT_GB,
    }


@app.get("/api/voices")
async def list_voices():
    return [
        {"id": vid, "name": v["name"], "language": v["language"],
         "gender": v["gender"], "provider": "omnivoice", "description": v["instruct"] or "auto voice"}
        for vid, v in VOICES.items()
    ]


@app.post("/api/tts")
async def tts(req: TTSRequest):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text is empty")
    if req.voice not in VOICES:
        raise HTTPException(status_code=400, detail=f"Unknown voice: {req.voice}")
    if _state["restarting"]:
        raise HTTPException(status_code=503, detail="Service restarting to clear VRAM")

    async with _lock:  # Description: คิว GPU ทีละงาน กันชนกัน
        try:
            instruct = req.instruct if req.instruct is not None else VOICES[req.voice]["instruct"]
            wav = await asyncio.to_thread(_generate_sync, req.text, instruct, req.speed, req.num_step)
        except Exception as e:
            import traceback
            traceback.print_exc()
            raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}")

    _state["generations"] += 1
    alloc, reserved = _vram_gb()
    if _state["generations"] >= MAX_GEN or reserved >= VRAM_LIMIT_GB:
        _state["restarting"] = True
        asyncio.create_task(_delayed_exit())

    return Response(content=wav, media_type="audio/wav")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8101)
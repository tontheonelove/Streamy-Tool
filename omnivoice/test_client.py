"""Description: ยิงทดสอบ OmniVoice service — ถ้าพังให้พิมพ์ response body ของ error ออกมา"""
import json
import time
import urllib.request
import urllib.error

BASE = "http://127.0.0.1:8101"

for voice, text in [
    ("omni:th-female", "สวัสดีค่ะ ยินดีต้อนรับสู่ไลฟ์นะคะ"),
    ("omni:th-male", "สวัสดีครับ ขอบคุณที่ติดตามนะครับ"),
]:
    body = json.dumps({"text": text, "voice": voice}).encode("utf-8")
    req = urllib.request.Request(BASE + "/api/tts", data=body, headers={"Content-Type": "application/json"})
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            wav = r.read()
        name = voice.replace(":", "_") + ".wav"
        with open(name, "wb") as f:
            f.write(wav)
        print(f"{voice}: {time.time() - t0:.2f}s -> {name} ({len(wav)} bytes)")
    except urllib.error.HTTPError as e:
        print(f"{voice}: HTTP {e.code}")
        print("ERROR BODY:", e.read().decode("utf-8", "replace"))
    except Exception as e:
        print(f"{voice}: {type(e).__name__}: {e}")

try:
    with urllib.request.urlopen(BASE + "/health", timeout=10) as r:
        print(json.dumps(json.load(r), indent=2))
except Exception as e:
    print("health:", e)
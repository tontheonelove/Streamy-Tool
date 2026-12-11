"""Description: ทดสอบเสียงชายหลายแบบ + วัดความดังจริง (peak/RMS) เพื่อแยก 'เสียงเงียบ' ออกจาก 'player พัง'"""
import io
import json
import time
import urllib.request
import urllib.error

import numpy as np
import soundfile as sf

BASE = "http://127.0.0.1:8101"
TH = "สวัสดีครับ ขอบคุณที่ติดตามนะครับ"

CASES = [
    ("male_th_default", {"text": TH, "voice": "omni:th-male"}),
    ("male_th_only",    {"text": TH, "voice": "omni:th-male", "instruct": "male"}),
    ("male_th_low",     {"text": TH, "voice": "omni:th-male", "instruct": "male, young adult, low pitch"}),
    ("male_th_step32",  {"text": TH, "voice": "omni:th-male", "num_step": 32}),
    ("male_en",         {"text": "Hello, thanks for following my channel.", "voice": "omni:en-male"}),
    ("auto_th",         {"text": TH, "voice": "omni:auto"}),
]

for name, body in CASES:
    req = urllib.request.Request(BASE + "/api/tts", data=json.dumps(body).encode("utf-8"),
                                 headers={"Content-Type": "application/json"})
    t0 = time.time()
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            wav = r.read()
    except urllib.error.HTTPError as e:
        print(f"{name}: HTTP {e.code} {e.read().decode('utf-8', 'replace')[:200]}")
        continue
    with open(f"probe_{name}.wav", "wb") as f:
        f.write(wav)
    data, sr = sf.read(io.BytesIO(wav))
    peak = float(np.max(np.abs(data))) if data.size else 0.0
    rms = float(np.sqrt(np.mean(data ** 2))) if data.size else 0.0
    print(f"{name}: {time.time() - t0:.2f}s  peak={peak:.4f}  rms={rms:.4f}  dur={len(data) / sr:.2f}s")
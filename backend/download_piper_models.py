"""
ดาวน์โหลดโมเดล Piper TTS สำหรับภาษาไทย
"""
import urllib.request
import os

MODELS_DIR = "piper_models"
os.makedirs(MODELS_DIR, exist_ok=True)

MODELS = [
    {
        "name": "th_TH-kanyaw-medium",
        "url": "https://huggingface.co/rhasspy/piper-voices/resolve/main/th/th_TH/kanyaw/medium/th_TH-kanyaw-medium.onnx",
        "json_url": "https://huggingface.co/rhasspy/piper-voices/resolve/main/th/th_TH/kanyaw/medium/th_TH-kanyaw-medium.onnx.json",
    }
]

print("Downloading Piper models...")
for model in MODELS:
    model_path = os.path.join(MODELS_DIR, f"{model['name']}.onnx")
    json_path = os.path.join(MODELS_DIR, f"{model['name']}.onnx.json")
    
    if not os.path.exists(model_path):
        print(f"Downloading {model['name']}...")
        urllib.request.urlretrieve(model['url'], model_path)
        urllib.request.urlretrieve(model['json_url'], json_path)
        print(f"✓ {model['name']} downloaded")
    else:
        print(f"✓ {model['name']} already exists")

print("\nDone!")
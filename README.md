# 🛠️ Streamy Tool

<div align="center">

**เครื่องมือครบ จบในที่เดียว สำหรับ Streamer**

[![Python](https://img.shields.io/badge/Python-3.11-blue?logo=python&logoColor=white)](https://python.org)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-Latest-green?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![OmniVoice](https://img.shields.io/badge/Local_TTS-OmniVoice-purple)](https://github.com/k2-fsa/OmniVoice)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Made with ❤️ by [TonLikeIT](https://youtube.com/@TonLikeIT)**

<img src="ex.png" alt="Streamy Tool Dashboard" width="800"/>

</div>

---

## 📖 สารบัญ

- [✨ Features](#-features)
- [🛠️ Tech Stack](#️-tech-stack)
- [📦 Installation](#-installation)
- [🚀 Usage](#-usage)
- [🧠 Local TTS Mode (OmniVoice)](#-local-tts-mode-omnivoice)
- [🎮 Batch Scripts](#-batch-scripts)
- [📁 Project Structure](#-project-structure)
- [🎯 API Endpoints](#-api-endpoints)
- [⚙️ Configuration](#️-configuration)
- [🧯 Troubleshooting](#-troubleshooting)
- [🎯 Roadmap](#-roadmap)
- [👨‍💻 Developer](#-developer)
- [🙏 Acknowledgments & Credits](#-acknowledgments--credits)

---

## ✨ Features

### 🎯 Core Features
- ✅ **Auto Chat Reading** - อ่านแชท YouTube อัตโนมัติ
- ✅ **Smart Priority Queue** - จัดลำดับ SuperChat > Member > Mod > Normal
- ✅ **Voice per Role** - เสียงต่างกันตามประเภทผู้ส่ง
- ✅ **Auto Language Detection** - ตรวจจับภาษาไทย/อังกฤษอัตโนมัติ
- ✅ **Gender Detection** - แยกเสียงชาย/หญิงจากคำลงท้าย (ครับ/คับ/คัฟ → ชาย, ค่ะ/คะ/จ้า → หญิง) พร้อมกันคำปลอมเช่น "คะแนน"
- ✅ **Soundboard** - ปุ่ม SFX เล่นใน Overlay, อัปโหลดเองได้, ลากจัดลำดับ, ปุ่มลัด, ลบแบบ Undo ได้
- ✅ **Feature Flags** - เปิด/ปิดฟีเจอร์แบบ real-time
- ✅ **Presets** - บันทึก/โหลดชุดค่าที่ตั้งไว้

### 🧠 Local AI TTS (Optional)
- ✅ **OmniVoice Integration** - TTS ประมวลผลบน GPU ของคุณเอง ไม่พึ่ง cloud ไม่โดน rate limit เหมาะกับไลฟ์ยาว 2-4 ชม.
- ✅ **Hybrid Fallback** - ถ้า OmniVoice ล่ม/รีสตาร์ท ระบบสลับไป edge-tts อัตโนมัติรายข้อความ ไลฟ์ไม่เงียบ
- ✅ **VRAM Watchdog** - รีสตาร์ท service เองเมื่อครบ N ครั้งหรือ VRAM เกินเกณฑ์ กัน memory leak ระหว่างไลฟ์ยาว
- ✅ **Two Modes** - คนไม่มี GPU ใช้โหมด cloud (edge-tts) ได้เต็มรูปแบบโดยไม่ต้องติดตั้งอะไรเพิ่ม

### 🎨 UI/UX
- 🎨 **Professional Dashboard** - Sidebar + Topbar + Live Monitor Rail
- 📦 **Collapsible Panels & Saved Views** - เปิด/ปิด section, บันทึกมุมมองกรองเสียง
- ⚡ **Real-time Updates** - WebSocket + polling สำหรับ status/queue
- 🎛️ **Voice Studio** - คลังเสียง 300+ ค้นหา/กรอง/ฟังตัวอย่างรายเสียง
- ⌨️ **Global Hotkeys** - กดปุ่มลัดเล่น SFX ได้ทุกหน้า (กันคีย์ที่ browser จองไว้อัตโนมัติ)

### 🔊 Audio
- 🗣️ **Edge TTS** - Microsoft Edge TTS (300+ เสียง, โหมด cloud)
- 🧠 **OmniVoice** - Local zero-shot TTS 600+ ภาษา (โหมด GPU, optional)
- 💾 **In-Memory Cache** - ไม่เก็บไฟล์เสียง TTS ลง disk
- 🧹 **Auto Cleanup** - ลบเสียงเก่าอัตโนมัติ
- 🎚️ **Volume & Speed Control** - ปรับระดับเสียง/ความเร็วอ่าน

---

## 🛠️ Tech Stack

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Python | 3.11 | Runtime |
| FastAPI | Latest | Web framework |
| Uvicorn | Latest | ASGI server |
| pytchat | Latest | YouTube chat scraping |
| edge-tts | Latest | Cloud text-to-speech |
| langdetect | Latest | Language detection |
| **OmniVoice** *(optional)* | 0.2.x | Local GPU text-to-speech |
| **PyTorch** *(optional)* | 2.8 + cu126 | GPU inference (cu126 รองรับ GTX 10xx) |

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| Next.js | 16 (App Router, Turbopack) | React framework |
| TypeScript | Latest | Type safety |
| Tailwind CSS | Latest | Styling |
| WebSocket | Native | Real-time updates |

---

## 📦 Installation

### Prerequisites
- ✅ **Python 3.11**
- ✅ **Node.js 18+**
- ✅ **npm**
- 🧠 *(Optional)* **NVIDIA GPU VRAM ≥ 3GB** สำหรับโหมด OmniVoice (ทดสอบแล้วบน GTX 1060 6GB)

### 🚀 Quick Install (Windows)

ดับเบิลคลิก `install.bat`:

```batch
install.bat
```

Script จะติดตั้งอัตโนมัติ:
1. สร้าง Python virtual environment (backend)
2. ติดตั้ง backend dependencies
3. ติดตั้ง frontend dependencies
4. สร้าง `.env.local` ถ้ายังไม่มี
5. **ถาม:** `Install OmniVoice local GPU TTS? (Y/N)`
   - **Y** = สร้าง venv แยกใน `omnivoice/` + ติดตั้ง PyTorch cu126 + OmniVoice
   - **N** = ข้าม (ใช้โหมด cloud ได้เต็มรูปแบบ)

### 📝 Manual Installation

#### 1. Clone Repository

```bash
git clone https://github.com/tontheonelove/streamy-tool.git
cd streamy-tool
```

#### 2. Backend Setup

```bash
cd backend
py -3.11 -m venv venv
venv\Scripts\activate
pip install --upgrade pip
pip install -r requirements.txt
mkdir data\soundboard
```

#### 3. Frontend Setup

```bash
cd frontend
npm install
echo NEXT_PUBLIC_API_URL=http://127.0.0.1:8100 > .env.local
```

#### 4. OmniVoice Setup (Optional — เฉพาะคนมี GPU)

```bash
cd omnivoice
py -3.11 -m venv venv
venv\Scripts\activate

# GTX 10xx (Pascal) ต้องใช้ cu126 — cu128 ตัดการรองรับ Pascal แล้ว
pip install torch==2.8.0+cu126 torchaudio==2.8.0+cu126 --extra-index-url https://download.pytorch.org/whl/cu126
pip install -r requirements-omnivoice.txt
```

โมเดล (~3.3 GB) จะดาวน์โหลดอัตโนมัติจาก Hugging Face ครั้งแรกที่รัน
หรือโหลดล่วงหน้า: `hf download k2-fsa/OmniVoice`

---

## 🚀 Usage

### 🎮 Quick Start (Windows)

| ต้องการ | ทำ |
|---|---|
| เริ่มใช้งาน | ดับเบิลคลิก `start.bat` |
| อัปเดตเวอร์ชัน | ดับเบิลคลิก `update.bat` |
| ปิดทั้งหมด | ดับเบิลคลิก `stop.bat` |

`start.bat` จะ:
1. เปิด OmniVoice (ถ้าติดตั้งไว้) — โหลดโมเดลขนานกับ build
2. Build frontend แบบ production
3. เปิด Backend (8100) + Frontend (3000) + OmniVoice (8101) แยกหน้าต่าง
4. รอทุก service พร้อมแล้วเปิด browser ให้เอง

### 📝 Manual Start

**Terminal 1 - Backend:**
```bash
cd backend
venv\Scripts\activate
uvicorn app.main:app --host 127.0.0.1 --port 8100
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run build && npm start
```

**Terminal 3 - OmniVoice (optional):**
```bash
cd omnivoice
run_omnivoice.bat
```

### 🌐 Access the Application

| Service | URL |
|---------|-----|
| Dashboard | http://localhost:3000 |
| Overlay (for OBS) | http://localhost:3000/overlay |
| Overlay Studio | http://localhost:3000/studio |
| Backend API Docs | http://127.0.0.1:8100/docs |
| OmniVoice Health | http://127.0.0.1:8101/health |

### 📺 OBS Integration

1. เพิ่ม **Browser Source** ใน OBS
2. URL: `http://localhost:3000/overlay`
3. ตั้ง Audio Monitoring เป็น **"Monitor and Output"**
4. ⚠️ อย่าเปิดดูไลฟ์ตัวเองบนเครื่องสตรีม (เสียงจะวนลูปกลับเข้า OBS)

### ⌨️ Hotkeys

- ตั้งปุ่มลัด SFX ได้ในหน้าซาวด์บอร์ด (แนะนำ `Ctrl+Alt+1..6` หรือ `F7-F9`)
- `Ctrl+ตัวเลข` เดี่ยวๆ ใช้ไม่ได้เพราะ browser จองไว้สลับแท็บ — ระบบจะเตือนตอนตั้ง

---

## 🧠 Local TTS Mode (OmniVoice)

Streamy Tool มี **2 โหมดเสียง** เลือกได้อิสระต่อเสียง/ต่อบทบาท:

| | ☁️ Cloud Mode (edge-tts) | 🧠 Local Mode (OmniVoice) |
|---|---|---|
| ต้องมี GPU | ❌ | ✅ (VRAM ≥ 3GB) |
| ต้องมีอินเทอร์เน็ต | ✅ | ❌ (หลังโหลดโมเดลแล้ว) |
| Rate limit | มี (เสี่ยงตอนแชทพีค) | ไม่มี |
| ความเร็ว | ~1-2 วิ/ประโยค | ~2-3 วิ/ประโยค (GTX 1060, num_step=16) |
| จำนวนเสียง | 300+ | 5 preset design + cloning |
| การติดตั้ง | มาในตัว | install.bat ตอบ Y |

**วิธีใช้:** หน้าสตูดิโอเสียง → dropdown จะแสดงเสียง `OmniVoice Thai Male/Female (omnivoice)` เมื่อ service ทำงานอยู่ → เลือก用在ช่องเสียงตามบทบาท/เพศ ได้เลย

**ความปลอดภัยระหว่างไลฟ์:**
- OmniVoice ล่ม/รีสตาร์ท → ข้อความนั้น fallback ไป edge-tts อัตโนมัติ (log: `[OmniVoice fallback]`)
- Watchdog รีสตาร์ท service เองทุก 200 ครั้ง หรือเมื่อ VRAM ≥ 5GB (ปรับผ่าน env ได้)
- ปิด service ถาวร = กลับไปโหมด cloud ทั้งระบบโดยไม่ต้องแก้อะไร

> 📌 หมายเหตุ: Voice Design ของ OmniVoice เทรนด้วยข้อมูลจีน/อังกฤษ เป็นหลัก ภาษาอื่นอาจไม่เสถียรบางเคส — ค่า preset ในตัวผ่านการทดสอบภาษาไทยแล้ว (ชายไทยใช้ instruct `"male"` ซึ่งเสถียรที่สุด)

---

## 🎮 Batch Scripts

| Script | คำอธิบาย |
|--------|----------|
| `install.bat` | ติดตั้งทั้งหมด + ถามเลือกติดตั้ง OmniVoice (Y/N) |
| `start.bat` | Build production + เปิด Backend/Frontend/(OmniVoice) + เปิด browser |
| `stop.bat` | หยุดทุก service รวม process ลูก (กัน port ค้าง) |
| `update.bat` | git pull + อัปเดต deps ทุกตัวรวม OmniVoice + สำรอง/กู้ข้อมูลอัตโนมัติ |

---

## 📁 Project Structure

```
streamy-tool/
├── install.bat / start.bat / stop.bat / update.bat
├── backend/
│   ├── app/
│   │   ├── chat/          # YouTube chat listener
│   │   ├── features/      # Feature flags + presets
│   │   ├── queue/         # Priority queue
│   │   ├── soundboard/    # SFX manager
│   │   ├── tts/           # TTS engine + retry
│   │   ├── utils/         # Language + gender detection
│   │   ├── voice/         # Providers: edge-tts / omnivoice (+fallback)
│   │   ├── ws/            # WebSocket manager
│   │   └── main.py        # FastAPI entry (8100)
│   └── data/              # features.json, soundboard/
├── frontend/
│   └── src/app/           # Dashboard / overlay / studio
└── omnivoice/             # Optional local TTS microservice (8101)
    ├── server.py          # FastAPI + watchdog
    ├── run_omnivoice.bat  # auto-restart loop
    ├── requirements-omnivoice.txt
    └── venv/              # แยกจาก backend (torch cu126)
```

---

## 🎯 API Endpoints

### 🔍 Health & Status
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Backend status |
| GET | `/api/queue/status` | Queue status |
| GET | `/api/youtube/status` | Chat listener status |

### 🗣️ TTS & Voices
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/tts/test` | Test voice generation |
| GET | `/api/audio/{id}` | Get audio (mp3/wav auto-detect) |
| GET | `/api/voice/providers` | List providers + availability |
| GET | `/api/voice/list` | List all voices (edge + omni) |
| POST | `/api/detect-language` | Detect language + gender from text |

### 📋 Queue
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/queue/skip` | Skip current |
| POST | `/api/queue/clear` | Clear all |

### ⚙️ Features & Presets
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/features[...]` | Read/update/toggle features |
| GET/POST/PUT/DELETE | `/api/presets[...]` | Preset CRUD + load |

### 🎵 Soundboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/soundboard/list` | List SFX |
| POST | `/api/soundboard/play/{id}` | Play to overlay |
| POST | `/api/soundboard/upload` | Upload SFX |
| PUT/DELETE | `/api/soundboard/{id}` | Update/delete |
| GET | `/api/soundboard/audio/{filename}` | SFX audio file |

### 📺 YouTube
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/youtube/start` | Start listener |
| POST | `/api/youtube/stop` | Stop listener |

### 🧠 OmniVoice Service (port 8101)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Status, VRAM, generation count |
| GET | `/api/voices` | Voice design presets |
| POST | `/api/tts` | Generate WAV (text, voice, speed, instruct, num_step) |

---

## ⚙️ Configuration

### Feature Flags (`backend/data/features.json` หรือผ่าน Dashboard)

```json
{
  "tts": {
    "enabled": true,
    "rate": 1.0,
    "volume": 1.0,
    "auto_language": {
      "enabled": true,
      "voice_th": "th-TH-NiwatNeural",
      "voice_en": "en-US-ChristopherNeural"
    },
    "voice_per_role": {
      "enabled": true,
      "superchat": "th-TH-PremwadeeNeural",
      "member": "th-TH-NiwatNeural",
      "mod": "th-TH-NiwatNeural",
      "normal": "th-TH-NiwatNeural"
    },
    "gender_detection": {
      "enabled": true,
      "male_voice": "omni:th-male",
      "female_voice": "omni:th-female"
    }
  },
  "queue": { "enabled": true, "max_size": 10, "cooldown_sec": 8.0 }
}
```

### Environment Variables

**Backend (`backend/.env`):**
```env
APP_NAME=Streamy Tool
CORS_ORIGINS=http://localhost:3000
OMNIVOICE_URL=http://127.0.0.1:8101
OMNIVOICE_TIMEOUT=60
```

**OmniVoice (ตั้งก่อนรัน service หรือใน run_omnivoice.bat):**
```env
USE_HUB_KERNELS=0            # บังคับปิด hub kernels (กัน crash triton บน Windows) - bat ตั้งให้แล้ว
OMNIVOICE_DTYPE=float16      # float32 ถ้าเจอปัญหาบน GPU เก่า
OMNIVOICE_NUM_STEP=16        # 16=เร็ว, 32=คุณภาพเต็ม
OMNIVOICE_MAX_GENERATIONS=200
OMNIVOICE_VRAM_LIMIT_GB=5.0
```

**Frontend (`frontend/.env.local`):**
```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8100
```

---

## 🧯 Troubleshooting

| อาการ | สาเหตุ | วิธีแก้ |
|---|---|---|
| `ModuleNotFoundError: No module named 'triton'` | transformers พยายามโหลด hub kernels ซึ่งต้องใช้ Triton (ไม่มีบน Windows) | ตั้ง `USE_HUB_KERNELS=0` (run_omnivoice.bat ตั้งให้แล้ว) |
| `torch.cuda.is_available() = False` บน GTX 10xx | ติดตั้ง torch cu128 ซึ่งตัด Pascal | ติดตั้ง cu126 แทน + อัปเดตไดรเวอร์ GPU |
| เสียงชายไทยออกเป็น "เสียงลม" | Voice Design ไม่เสถียรบาง attribute combo ในภาษาไทย | ใช้ instruct `"male"` เปล่าๆ (preset ในตัวตั้งไว้แล้ว) |
| เสียง omni หายจาก dropdown | service ไม่ได้รัน | เปิด `run_omnivoice.bat` หรือเช็ค `:8101/health` |
| log ขึ้น `[OmniVoice fallback]` | service ล่ม/กำลัง watchdog restart | ปกติ — ระบบใช้ edge-tts แทนชั่วคราว เปิด service กลับก็หายเอง |
| VRAM โตเรื่อยๆ | memory leak ฝั่ง OmniVoice (issue #199) | watchdog รีสตาร์ทอัตโนมัติตามเกณฑ์ที่ตั้งไว้ |
| port 8101 ชน | เปิด service ซ้ำ 2 instance | ใช้ `stop.bat` แล้วเปิดใหม่ทางเดียว |
| กด hotkey ไม่ติด | ใช้คีย์ที่ browser จอง (Ctrl+1..9 ฯลฯ) | ตั้งเป็น Ctrl+Alt+ตัวเลข หรือ F7-F9 |

---

## 🎯 Roadmap

- [x] Auto Chat Reading + Priority Queue
- [x] Voice per Role / Auto Language / Gender Detection
- [x] Soundboard (upload, drag order, hotkeys, undo)
- [x] Feature Flags + Presets
- [x] Professional Dashboard v2
- [x] Production launcher (build + start) + updater
- [x] **Custom TTS Provider: OmniVoice local GPU + hybrid fallback**
- [ ] Voice cloning presets (อัดเสียงอ้างอิงเอง)
- [ ] OBS deep integration (auto duck / scene switch)
- [ ] Analytics + chat history
- [ ] Multi-platform (Twitch / TikTok)

---

## 👨‍💻 Developer

<div align="center">

**TonLikeIT**

Full Stack Developer & AI Enthusiast

[![YouTube](https://img.shields.io/badge/YouTube-@TonLikeIT-red?logo=youtube)](https://youtube.com/@TonLikeIT)
[![GitHub](https://img.shields.io/badge/GitHub-tontheonelove-black?logo=github)](https://github.com/tontheonelove)

</div>

---

## 🙏 Acknowledgments & Credits

### 🧠 OmniVoice — Local TTS Engine
โปรเจกต์นี้ใช้ **OmniVoice** โดยทีม **k2-fsa** เป็นเครื่องยนต์ TTS แบบ local (optional):

- 📦 Repository: [github.com/k2-fsa/OmniVoice](https://github.com/k2-fsa/OmniVoice)
- 🤗 Model: [huggingface.co/k2-fsa/OmniVoice](https://huggingface.co/k2-fsa/OmniVoice)
- 📄 Paper: *OmniVoice: Towards Omnilingual Zero-Shot Text-to-Speech with Diffusion Language Models* (Zhu et al., 2026) — [arXiv:2604.00688](https://arxiv.org/abs/2604.00688)
- ⚖️ **License:** โค้ด = Apache-2.0 / **น้ำหนักโมเดล = CC-BY-NC (non-commercial)**
  → การใช้งานเชิงพาณิชย์ (รวมไลฟ์ที่มีรายได้) ต้องตรวจสอบเงื่อนไข license ของโมเดลก่อนใช้โหมด OmniVoice; โหมด edge-tts ไม่มีข้อจำกัดนี้
- 🔒 ข้อปฏิบัติ: ใช้ voice cloning เฉพาะเสียงที่คุณมีสิทธิ์อนุญาตเท่านั้น ห้ามปลอมเสียงผู้อื่น

### 🧰 Libraries & Frameworks
- [edge-tts](https://github.com/rany2/edge-tts) — Microsoft Edge TTS (cloud mode)
- [pytchat](https://github.com/taizan-hokuto/pytchat) — YouTube chat library
- [PyTorch](https://pytorch.org) & [Transformers](https://github.com/huggingface/transformers) — GPU inference stack
- [FastAPI](https://fastapi.tiangolo.com) — Web framework
- [Next.js](https://nextjs.org) — React framework
- [Tailwind CSS](https://tailwindcss.com) — Utility-first CSS

---

## 📝 License

โค้ดของ Streamy Tool: **MIT License** — ดู [LICENSE](LICENSE)
ส่วนประกอบ third-party (รวม OmniVoice model weights) อยู่ภายใต้ license ของตัวเองดังระบุใน Credits

---

<div align="center">

⭐ **Star this repo if you find it useful!**

**Made with ❤️ for Streamers**

</div>
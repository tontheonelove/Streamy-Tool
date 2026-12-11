# 🛠️ Streamy Tool

<div align="center">

**เครื่องมือครบ จบในที่เดียว สำหรับ Streamer**

[![Python](https://img.shields.io/badge/Python-3.11-blue?logo=python&logoColor=white)](https://python.org)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-Latest-green?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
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
- [🔊 TTS Providers](#-tts-providers)
- [🎮 Batch Scripts](#-batch-scripts)
- [📁 Project Structure](#-project-structure)
- [🎯 API Endpoints](#-api-endpoints)
- [⚙️ Configuration](#️-configuration)
- [🧯 Troubleshooting](#-troubleshooting)
- [🎯 Roadmap](#-roadmap)
- [👨‍💻 Developer](#-developer)
- [🙏 Acknowledgments](#-acknowledgments)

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

### 🎨 UI/UX
- 🎨 **Professional Dashboard** - Sidebar + Topbar + Live Monitor Rail
- 📦 **Collapsible Panels & Saved Views** - เปิด/ปิด section, บันทึกมุมมองกรองเสียง
- ⚡ **Real-time Updates** - WebSocket + polling สำหรับ status/queue
- 🎛️ **Voice Studio** - คลังเสียง 300+ ค้นหา/กรอง/ฟังตัวอย่างรายเสียง
- ⌨️ **Global Hotkeys** - กดปุ่มลัดเล่น SFX ได้ทุกหน้า (กันคีย์ที่ browser จองไว้อัตโนมัติ)

### 🔊 Audio
- 🗣️ **Edge TTS** - Microsoft Edge TTS (300+ เสียง, โหมด cloud)
- 🧠 **MakHamTTS** - TTS ภาษาไทย local รันบน CPU ไม่ต้องพึ่งเน็ต (PyThaiNLP, Apache-2.0)
- 🔀 **Hybrid + Auto-fallback** - ไทยใช้ local, อังกฤษใช้ cloud; ถ้า MakHam พังสลับไป edge-tts อัตโนมัติรายข้อความ
- 🔁 **Auto Retry** - กัน connection หลุดชั่วคราวฝั่งบริการ (close code 1006)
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
| pythaitts | Latest | MakHamTTS (local Thai TTS, CPU ONNX) |
| langdetect | Latest | Language detection |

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
- 🧠 *(Optional)* MakHamTTS ทำงานบน CPU ไม่ต้องใช้ GPU

### 🚀 Quick Install (Windows)

ดับเบิลคลิก `install.bat`:

```batch
install.bat
```

Script จะติดตั้งอัตโนมัติ:
1. สร้าง Python virtual environment
2. ติดตั้ง backend dependencies (รวม `pythaitts` + `soundfile`)
3. ติดตั้ง frontend dependencies
4. สร้าง `.env.local` ถ้ายังไม่มี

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

---

## 🚀 Usage

### 🎮 Quick Start (Windows)

| ต้องการ | ทำ |
|---|---|
| เริ่มใช้งาน | ดับเบิลคลิก `start.bat` |
| อัปเดตเวอร์ชัน | ดับเบิลคลิก `update.bat` |
| ปิดทั้งหมด | ดับเบิลคลิก `stop.bat` |

`start.bat` จะ build frontend แบบ production แล้วเปิด Backend (8100) + Frontend (3000) แยกหน้าต่าง รอพร้อมแล้วเปิด browser ให้เอง

### 📝 Manual Start

**Terminal 1 - Backend:**
```bash
cd backend
venv\Scripts\activate
python -m uvicorn app.main:app --host 127.0.0.1 --port 8100
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run build && npm start
```

### 🌐 Access the Application

| Service | URL |
|---------|-----|
| Dashboard | http://localhost:3000 |
| Overlay (for OBS) | http://localhost:3000/overlay |
| Overlay Studio | http://localhost:3000/studio |
| Backend API Docs | http://127.0.0.1:8100/docs |

### 📺 OBS Integration

1. เพิ่ม **Browser Source** ใน OBS
2. URL: `http://localhost:3000/overlay`
3. ตั้ง Audio Monitoring เป็น **"Monitor and Output"**
4. ⚠️ อย่าเปิดดูไลฟ์ตัวเองบนเครื่องสตรีม (เสียงจะวนลูปกลับเข้า OBS)

### ⌨️ Hotkeys

- ตั้งปุ่มลัด SFX ได้ในหน้าซาวด์บอร์ด (แนะนำ `Ctrl+Alt+1..6` หรือ `F7-F9`)
- `Ctrl+ตัวเลข` เดี่ยวๆ ใช้ไม่ได้เพราะ browser จองไว้สลับแท็บ — ระบบจะเตือนตอนตั้ง

---

## 🔊 TTS Providers

Streamy Tool มี **2 ผู้ให้บริการเสียง** เลือกใช้ได้อิสระต่อเสียง/ต่อบทบาท/ต่อเพศ:

| | ☁️ Edge TTS (cloud) | 🧠 MakHamTTS (local) |
|---|---|---|
| ต้องมีอินเทอร์เน็ต | ✅ | ❌ (หลังโหลดโมเดลครั้งแรก) |
| ต้องมี GPU | ❌ | ❌ (รันบน CPU) |
| Rate limit | มี (เสี่ยงตอนแชทพีค) | ไม่มี |
| ภาษา | ไทย + อังกฤษ + อื่นๆ | ไทย (มีเสียงชาย/หญิง) |
| จำนวนเสียง | 300+ | 3 (female / male / paradee) |
| License โมเดล | บริการ Microsoft | **Apache-2.0 (ใช้เชิงพาณิชย์ได้)** |
| เหมาะกับ | เสียงอังกฤษ / ไลฟ์สั้น | ไทยในไลฟ์ยาว 2-4 ชม. |

**เสียง MakHamTTS ที่ใช้เลือกได้:**
- `makham:female` — เสียงหญิง (Kokoro-82M Thai, newvoice_female)
- `makham:male` — เสียงชาย (Kokoro-82M Thai, newvoice_male)
- `makham:paradee` — เสียงหญิง Paradee 1.1 (INT8 ONNX ~8MB, ไม่ต้องดาวน์โหลดโมเดล)

**วิธีใช้:** หน้า **สตูดิโอเสียง** → dropdown ทุกช่อง (เสียงตามบทบาท / เสียงตามคำลงท้าย / สลับภาษา) จะแสดงเสียง `MakHam ...` เมื่อ backend พร้อม → เลือกใช้ได้เลย

**ตาข่ายนิรภัย (Hybrid):**
- ถ้า MakHam ล่ม/พัง → ข้อความนั้น fallback ไป edge-tts อัตโนมัติ (log: `[MakHam fallback]`)
- ระบบ warmup โมเดล MakHam ตอนเปิด server → ประโยคแรกไม่ค้าง
- เครื่องที่ไม่ได้ติดตั้ง `pythaitts` → เสียง MakHam ไม่โผล่ใน dropdown ใช้ edge-tts ได้ปกติ

> 📌 หมายเหตุ: MakHamTTS ออกแบบมาเพื่อภาษาไทยโดยเฉพาะ (รองรับ 5-tone) — เสียงอังกฤษแนะนำให้ใช้ edge-tts แทน

---

## 🎮 Batch Scripts

| Script | คำอธิบาย |
|--------|----------|
| `install.bat` | ติดตั้ง dependencies ทั้งหมด (รวม MakHam ผ่าน requirements.txt) |
| `start.bat` | Build production + เปิด Backend/Frontend + เปิด browser |
| `stop.bat` | หยุดทุก service รวม process ลูก (กัน port ค้าง) |
| `update.bat` | git pull + อัปเดต deps + สำรอง/กู้ข้อมูลอัตโนมัติ |

> 💡 MakHamTTS ติดตั้งผ่าน `requirements.txt` ใน venv เดียวกับ backend จึง**ไม่ต้องมี venv แยกหรือ script พิเศษ** — batch scripts ชุดเดิมใช้ได้ครบ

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
│   │   ├── tts/           # TTS engine + retry + provider routing
│   │   ├── utils/         # Language + gender detection
│   │   ├── voice/         # Providers: edge-tts + makham (fallback)
│   │   ├── ws/            # WebSocket manager
│   │   └── main.py        # FastAPI entry (8100) + MakHam warmup
│   └── data/              # features.json, soundboard/
└── frontend/
    └── src/app/           # Dashboard / overlay / studio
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
| GET | `/api/audio/{id}` | Get audio file (mp3/wav auto-detect) |
| GET | `/api/voice/providers` | List providers + availability |
| GET | `/api/voice/list` | List all voices (edge + makham) |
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
      "voice_th": "makham:female",
      "voice_en": "en-US-ChristopherNeural"
    },
    "voice_per_role": {
      "enabled": true,
      "superchat": "makham:female",
      "member": "makham:female",
      "mod": "makham:male",
      "normal": "makham:female"
    },
    "gender_detection": {
      "enabled": true,
      "male_voice": "makham:male",
      "female_voice": "makham:female"
    }
  },
  "queue": { "enabled": true, "max_size": 10, "cooldown_sec": 8.0 }
}
```

> 💡 ค่าเสียงเป็นได้ทั้ง id ของ edge-tts (เช่น `th-TH-NiwatNeural`) หรือ MakHam (เช่น `makham:male`) — ระบบ routing อัตโนมัติตาม prefix

### Environment Variables

**Backend (`backend/.env`):**
```env
APP_NAME=Streamy Tool
CORS_ORIGINS=http://localhost:3000
```

**Frontend (`frontend/.env.local`):**
```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8100
```

---

## 🧯 Troubleshooting

| อาการ | สาเหตุ | วิธีแก้ |
|---|---|---|
| เสียงหายบางข้อความช่วงแชทพีค | บริการ TTS ปิด connection ชั่วคราว (1006) | ระบบ retry 3 ครั้งอัตโนมัติแล้ว; ถ้ายังพังจะข้ามเฉพาะข้อความนั้น |
| ประโยคแรกหลังเปิดโปรแกรมช้า | MakHam โหลดโมเดลครั้งแรก | ระบบ warmup ให้แล้ว; ครั้งถัดไปเร็ว |
| log ขึ้น `[MakHam fallback]` | MakHam พังชั่วคราว | ปกติ — ระบบใช้ edge-tts แทนเฉพาะข้อความนั้น |
| เสียง MakHam ไม่โผล่ใน dropdown | ยังไม่ได้ติดตั้ง `pythaitts` | `pip install pythaitts soundfile` ใน venv แล้วรีสตาร์ท |
| กด hotkey ไม่ติด | ใช้คีย์ที่ browser จอง (Ctrl+1..9 ฯลฯ) | ตั้งเป็น Ctrl+Alt+ตัวเลข หรือ F7-F9 |
| เสียงวนลูป/echo ใน OBS | เปิดดูไลฟ์ตัวเองบนเครื่องสตรีม | ฟังจากอุปกรณ์อื่น หรือ mute เครื่องสตรีม; ตั้ง Browser source = Monitor Only |
| Dropdown เสียงว่างทั้งหมด | Backend ไม่ทำงาน | เช็ค `start.bat` / `http://127.0.0.1:8100/api/health` |
| อัปเดตแล้วค่าตั้งหาย | — | `update.bat` สำรอง/กู้ `backend/data` ให้อัตโนมัติ |

---

## 🎯 Roadmap

- [x] Auto Chat Reading + Priority Queue
- [x] Voice per Role / Auto Language / Gender Detection
- [x] Soundboard (upload, drag order, hotkeys, undo)
- [x] Feature Flags + Presets
- [x] Professional Dashboard v2
- [x] Production launcher (build + start) + updater
- [x] **MakHamTTS (local Thai TTS, Apache-2.0) + hybrid fallback**
- [ ] Commercial-clean cloud TTS (Azure Speech official)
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

## 🙏 Acknowledgments

- [pythaitts / MakHamTTS](https://github.com/PyThaiNLP/PyThaiTTS) — Thai TTS โดย PyThaiNLP (Apache-2.0) — โมเดลสร้างบน Kokoro-82M + Paradee 1.1 distillation
- [edge-tts](https://github.com/rany2/edge-tts) — Microsoft Edge TTS
- [pytchat](https://github.com/taizan-hokuto/pytchat) — YouTube chat library
- [FastAPI](https://fastapi.tiangolo.com) — Web framework
- [Next.js](https://nextjs.org) — React framework
- [Tailwind CSS](https://tailwindcss.com) — Utility-first CSS

---

## 📝 License

โค้ดของ Streamy Tool: **MIT License** — ดู [LICENSE](LICENSE)

**Third-party components** อยู่ภายใต้ license ของตัวเอง:
- **MakHamTTS (pythaitts + โมเดล)**: Apache-2.0 → ใช้งานเชิงพาณิชย์ได้
- **edge-tts**: library สำหรับเรียกบริการ Microsoft TTS

---

<div align="center">

⭐ **Star this repo if you find it useful!**

**Made with ❤️ for Streamers**

</div>
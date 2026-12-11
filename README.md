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
- 🗣️ **Edge TTS** - Microsoft Edge TTS (300+ เสียง)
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
| edge-tts | Latest | Text-to-speech |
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

### 🚀 Quick Install (Windows)

ดับเบิลคลิก `install.bat`:

```batch
install.bat
```

Script จะติดตั้งอัตโนมัติ:
1. สร้าง Python virtual environment
2. ติดตั้ง backend dependencies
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
uvicorn app.main:app --host 127.0.0.1 --port 8100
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

## 🎮 Batch Scripts

| Script | คำอธิบาย |
|--------|----------|
| `install.bat` | ติดตั้ง dependencies ทั้งหมด (รันครั้งแรก) |
| `start.bat` | Build production + เปิด Backend/Frontend + เปิด browser |
| `stop.bat` | หยุดทุก service รวม process ลูก (กัน port ค้าง) |
| `update.bat` | git pull + อัปเดต deps + สำรอง/กู้ข้อมูลอัตโนมัติ |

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
│   │   ├── voice/         # Voice providers (edge-tts)
│   │   ├── ws/            # WebSocket manager
│   │   └── main.py        # FastAPI entry (8100)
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
| GET | `/api/audio/{id}` | Get audio file |
| GET | `/api/voice/providers` | List providers |
| GET | `/api/voice/list` | List all voices |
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
      "male_voice": "th-TH-NiwatNeural",
      "female_voice": "th-TH-PremwadeeNeural"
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
| กด hotkey ไม่ติด | ใช้คีย์ที่ browser จอง (Ctrl+1..9 ฯลฯ) | ตั้งเป็น Ctrl+Alt+ตัวเลข หรือ F7-F9 |
| เสียงวนลูป/echo ใน OBS | เปิดดูไลฟ์ตัวเองบนเครื่องสตรีม | ฟังจากอุปกรณ์อื่น หรือ mute เครื่องสตรีม; ตั้ง Browser source = Monitor Only |
| Dropdown เสียงว่าง | Backend ไม่ทำงาน | เช็ค `start.bat` / `http://127.0.0.1:8100/api/health` |
| อัปเดตแล้วค่าตั้งหาย | — | `update.bat` สำรอง/กู้ `backend/data` ให้อัตโนมัติ |

---

## 🎯 Roadmap

- [x] Auto Chat Reading + Priority Queue
- [x] Voice per Role / Auto Language / Gender Detection
- [x] Soundboard (upload, drag order, hotkeys, undo)
- [x] Feature Flags + Presets
- [x] Professional Dashboard v2
- [x] Production launcher (build + start) + updater
- [ ] Commercial-clean TTS provider (Azure Speech official)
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

- [edge-tts](https://github.com/rany2/edge-tts) — Microsoft Edge TTS
- [pytchat](https://github.com/taizan-hokuto/pytchat) — YouTube chat library
- [FastAPI](https://fastapi.tiangolo.com) — Web framework
- [Next.js](https://nextjs.org) — React framework
- [Tailwind CSS](https://tailwindcss.com) — Utility-first CSS

---

## 📝 License

MIT License - ดูรายละเอียดที่ [LICENSE](LICENSE)

---

<div align="center">

⭐ **Star this repo if you find it useful!**

**Made with ❤️ for Streamers**

</div>
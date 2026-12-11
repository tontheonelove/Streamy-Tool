# 🛠️ Streamy Tool

<div align="center">

**เครื่องมือครบ จบในที่เดียว สำหรับ Streamer**

[![Python](https://img.shields.io/badge/Python-3.11-blue?logo=python&logoColor=white)](https://python.org)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Made with ❤️ by [TonLikeIT](https://youtube.com/@TonLikeIT)**

<img src=ex.png/>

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
- [🎯 Roadmap](#-roadmap)
- [👨‍💻 Developer](#-developer)

---

## ✨ Features

### 🎯 Core Features
- ✅ **Auto Chat Reading** - อ่านแชท YouTube อัตโนมัติ
- ✅ **Smart Priority Queue** - จัดลำดับ SuperChat > Member > Mod > Normal
- ✅ **Voice per Role** - เสียงต่างกันตามประเภทผู้ส่ง
- ✅ **Auto Language Detection** - ตรวจจับภาษาไทย/อังกฤษอัตโนมัติ
- ✅ **Soundboard** - ปุ่ม SFX เล่นใน Overlay
- ✅ **Feature Flags** - เปิด/ปิดฟีเจอร์แบบ real-time
- ✅ **Presets** - บันทึก/โหลดชุดค่าที่ตั้งไว้

### 🎨 UI/UX
- 🎨 **Modern Dashboard** - Gradient + Glow effects
- 📦 **Collapsible Panels** - เปิด/ปิด section ต่างๆ
- ⚡ **Real-time Updates** - WebSocket สำหรับ status updates
- 🎭 **Multiple Themes** - รองรับหลายธีม

### 🔊 Audio
- 🗣️ **Edge TTS** - Microsoft Edge TTS (300+ เสียง)
- 💾 **In-Memory Cache** - ไม่เก็บไฟล์เสียงลง disk
- 🧹 **Auto Cleanup** - ลบเสียงเก่าอัตโนมัติ
- 🎚️ **Volume Control** - ปรับระดับเสียงแต่ละ role

---

## 🛠️ Tech Stack

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Python | 3.11+ | Runtime |
| FastAPI | Latest | Web framework |
| Uvicorn | Latest | ASGI server |
| pytchat | Latest | YouTube chat scraping |
| edge-tts | Latest | Text-to-speech |
| langdetect | Latest | Language detection |

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| Next.js | 14 (App Router) | React framework |
| TypeScript | Latest | Type safety |
| Tailwind CSS | Latest | Styling |
| WebSocket | Native | Real-time updates |

---

## 📦 Installation

### Prerequisites
- ✅ **Python 3.11** (สำคัญ! ไม่รองรับ 3.12+)
- ✅ **Node.js 18+**
- ✅ **npm** หรือ **yarn**

### 🚀 Quick Install (Windows)

แค่ดับเบิลคลิก `install.bat`:

```batch
install.bat
```

Script จะติดตั้งทุกอย่างอัตโนมัติ:
- สร้าง Python virtual environment
- ติดตั้ง backend dependencies
- ติดตั้ง frontend dependencies
- สร้างโฟลเดอร์ข้อมูลที่จำเป็น

### 📝 Manual Installation

#### 1. Clone Repository

```bash
git clone https://github.com/tontheonelove/youtube-chat-tts.git
cd youtube-chat-tts
```

#### 2. Backend Setup

```bash
cd backend

# สร้าง virtual environment ด้วย Python 3.11
py -3.11 -m venv venv

# Activate virtual environment
venv\Scripts\activate

# ติดตั้ง dependencies
pip install --upgrade pip
pip install -r requirements.txt

# สร้าง data directories
mkdir data\soundboard
```

#### 3. Frontend Setup

```bash
cd frontend

# ติดตั้ง dependencies
npm install

# สร้าง .env.local
echo NEXT_PUBLIC_API_URL=http://127.0.0.1:8100 > .env.local
```

---

## 🚀 Usage

### 🎮 Quick Start (Windows)

แค่ดับเบิลคลิก `start.bat`  หรืออัพเดตโปรแกรม แค่ดับเบิลคลิก `update.bat`

Script จะเปิด backend และ frontend อัตโนมัติในหน้าต่างแยก

### 📝 Manual Start

**Terminal 1 - Backend:**

```bash
cd backend
venv\Scripts\activate
uvicorn app.main:app --host 127.0.0.1 --port 8100 --reload
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run dev
```

### 🌐 Access the Application

| Service | URL |
|---------|-----|
| Dashboard | http://localhost:3000 |
| Overlay (for OBS) | http://localhost:3000/overlay |
| Overlay Studio | http://localhost:3000/studio |
| Backend API | http://127.0.0.1:8100/docs |

### 📺 OBS Integration

1. เพิ่ม Browser Source ใน OBS
2. URL: `http://localhost:3000/overlay`
3. ตั้ง Audio Monitoring เป็น "Monitor and Output"

---

## 🎮 Batch Scripts

| Script | คำอธิบาย |
|--------|----------|
| `install.bat` | ติดตั้ง dependencies ทั้งหมด (รันครั้งแรก) |
| `start.bat` | เริ่ม backend + frontend servers |
| `stop.bat` | หยุด servers ทั้งหมด |
| `update.bat` | อัปเดตเวอร์ชันล่าสุดจาก GitHub (สำรองข้อมูลให้อัตโนมัติ) |

### 💡 Tips

- **รันครั้งแรก:** ใช้ `install.bat`
- **เริ่มใช้งาน:** ใช้ `start.bat`
- **ปิดโปรแกรม:** ใช้ `stop.bat` หรือกด `Ctrl+C` ในแต่ละ terminal

---

## 📁 Project Structure

```
youtube-chat-tts/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── routers/
│   │   └── services/
│   ├── data/
│   │   ├── features.json
│   │   ├── presets/
│   │   └── soundboard/
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── app/
│   │   ├── page.tsx
│   │   ├── overlay/
│   │   └── studio/
│   ├── components/
│   ├── package.json
│   └── .env.local
├── install.bat
├── start.bat
├── stop.bat
└── README.md
```

---

## 🎯 API Endpoints

### 🔍 Health & Status

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Check backend status |
| GET | `/api/queue/status` | Get queue status |
| GET | `/api/youtube/status` | Get YouTube listener status |

### 🗣️ TTS

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/tts/test` | Test voice generation |
| GET | `/api/audio/{id}` | Get audio file |
| GET | `/api/voice/providers` | List TTS providers |
| GET | `/api/voice/list` | List available voices |

### 📋 Queue Management

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/queue/skip` | Skip current message |
| POST | `/api/queue/clear` | Clear queue |

### ⚙️ Features & Presets

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/features` | Get all features |
| POST | `/api/features/{feature}` | Update feature |
| POST | `/api/features/{feature}/toggle` | Toggle feature |
| GET | `/api/presets` | List presets |
| POST | `/api/presets/{id}` | Save preset |
| PUT | `/api/presets/{id}/load` | Load preset |
| DELETE | `/api/presets/{id}` | Delete preset |

### 🎵 Soundboard

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/soundboard/list` | List all SFX |
| POST | `/api/soundboard/play/{id}` | Play SFX |
| POST | `/api/soundboard/upload` | Upload new SFX |
| PUT | `/api/soundboard/{id}` | Update SFX |
| DELETE | `/api/soundboard/{id}` | Delete SFX |
| GET | `/api/soundboard/audio/{filename}` | Get SFX audio file |

### 📺 YouTube

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/youtube/start` | Start chat listener |
| POST | `/api/youtube/stop` | Stop chat listener |

---

## ⚙️ Configuration

### Feature Flags

แก้ไขผ่าน Dashboard หรือ `backend/data/features.json`

```json
{
  "tts": {
    "enabled": true,
    "default_voice": "th-TH-NiwatNeural",
    "default_provider": "edge-tts",
    "rate": 1.0,
    "pitch": 1.0,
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
    }
  },
  "queue": {
    "enabled": true,
    "max_size": 10,
    "cooldown_sec": 8.0
  }
}
```

### Environment Variables

**Backend (`backend/.env`):**

```env
APP_NAME=YouTube Chat TTS
CORS_ORIGINS=http://localhost:3000
```

**Frontend (`frontend/.env.local`):**

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8100
```

---

## 🎯 Roadmap

- [x] Auto Chat Reading
- [x] Priority Queue System
- [x] Voice per Role
- [x] Auto Language Detection
- [x] Soundboard
- [x] Feature Flags
- [x] Presets
- [ ] Multi-language UI
- [ ] Custom TTS Providers
- [ ] Cloud Sync

---

## 👨‍💻 Developer

<div align="center">

**TonLikeIT**

Full Stack Developer & AI Enthusiast

[![YouTube](https://img.shields.io/badge/YouTube-@TonLikeIT-red?logo=youtube)](https://youtube.com/@TonLikeIT)

</div>

---

## 🙏 Acknowledgments

- [edge-tts](https://github.com/rany2/edge-tts) - Microsoft Edge TTS
- [pytchat](https://github.com/taizan-hokuto/pytchat) - YouTube chat library
- [FastAPI](https://fastapi.tiangolo.com) - Modern web framework
- [Next.js](https://nextjs.org) - React framework
- [Tailwind CSS](https://tailwindcss.com) - Utility-first CSS

---

## 📝 License

MIT License - ดูรายละเอียดที่ [LICENSE](LICENSE)

---

<div align="center">

⭐ **Star this repo if you find it useful!**

**Made with ❤️ for Streamers**

</div>
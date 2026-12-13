"use client";

// ============================================================
// Streamy Tool — Dashboard (Redesign v2.2)
// Description: App Shell แบบ Sidebar + Topbar + Live Monitor Rail
// v2.2: เพิ่ม Gender Detection (ครับ/ค่ะ → เสียงชาย/หญิง)
// ============================================================

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type DragEvent,
} from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8100";
const VERSION = "1.0";

// ---------------- Types ----------------
type Features = {
  tts: {
    enabled: boolean;
    default_voice: string;
    rate: number;
    volume: number;
    auto_language?: { enabled: boolean; voice_th: string; voice_en: string };
    voice_per_role?: { enabled: boolean; superchat: string; member: string; mod: string; normal: string };
    gender_detection?: { enabled: boolean; male_voice: string; female_voice: string };
  };
  queue: {
    enabled: boolean;
    max_size: number;
    auto_play: boolean;
    cooldown_sec: number;
    dedupe_window_sec: number;
    burst_max: number;
  };
  youtube: { enabled: boolean; auto_reconnect: boolean };
  overlay: { enabled: boolean; show_text: boolean; animation: string };
  filters: { skip_links: boolean; strip_emoji: boolean; max_length: number; bad_words: string[] };
};

type Preset = { name: string; description?: string; features: Features; created_at?: string };
type QueueStatus = {
  is_playing: boolean;
  current_text: string | null;
  queue_count: number;
  next_up: string | null;
  max_size: number;
  progress: number;
};
type VoiceInfo = { id: string; name: string; language: string; gender: string; provider: string; description: string };
type SFX = { id: string; name: string; filename: string; hotkey?: string; volume: number; category: string };
type Toast = { id: number; kind: "success" | "error" | "info" | "warning"; msg: string; actionLabel?: string; onAction?: () => void };
type Activity = { id: number; icon: string; msg: string; time: string; tone: string };
type SavedView = { id: string; name: string; q: string; cat: string; sort: string };
type ConfirmState = { title: string; message: string; confirmLabel: string; onConfirm: () => void } | null;
type ViewKey = "overview" | "soundboard" | "voice" | "settings";

// ---------------- Storage helpers ----------------
function loadLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function saveLS(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

// ---------------- Palette ----------------
const HUES = ["#22d3ee", "#818cf8", "#e879f9", "#a3e635", "#fbbf24", "#38bdf8", "#34d399", "#fb7185"];
function hueFor(cat: string) {
  const map: Record<string, string> = { fun: "#e879f9", custom: "#22d3ee", meme: "#a3e635", alert: "#fbbf24", default: "#818cf8" };
  if (map[cat]) return map[cat];
  let h = 0;
  for (let i = 0; i < cat.length; i++) h = (h * 31 + cat.charCodeAt(i)) >>> 0;
  return HUES[h % HUES.length];
}

// Description: คีย์ลัดที่ browser จองไว้ (เว็บดักไม่ได้) ใช้กันตอนตั้ง hotkey
const RESERVED_HOTKEYS = new Set([
  "ctrl+1", "ctrl+2", "ctrl+3", "ctrl+4", "ctrl+5", "ctrl+6", "ctrl+7", "ctrl+8", "ctrl+9",
  "ctrl+tab", "ctrl+shift+tab", "ctrl+t", "ctrl+w", "ctrl+n", "ctrl+l", "ctrl+k", "ctrl+d",
  "ctrl+f", "ctrl+h", "ctrl+j", "ctrl+p", "ctrl+r", "ctrl+u", "ctrl+s",
  "ctrl+shift+t", "ctrl+shift+n", "ctrl+shift+w", "ctrl+shift+r",
  "f1", "f6", "f11", "f12", "alt+f4",
]);

// ---------------- Icons ----------------
const ICONS: Record<string, ReactNode> = {
  grid: (<><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>),
  pads: (<><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><path d="M17 13v8M13 17h8"/></>),
  wave: (<path d="M2 12h2l2-6 3 12 3-16 3 14 2-6h5"/>),
  gear: (<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.01a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55h.01a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.01a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1z"/></>),
  play: (<path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none"/>),
  stop: (<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>),
  skip: (<><path d="M5 4l10 8-10 8z" fill="currentColor" stroke="none"/><rect x="17" y="4" width="3" height="16" rx="1" fill="currentColor" stroke="none"/></>),
  trash: (<><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></>),
  pencil: (<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>),
  plus: (<path d="M12 5v14M5 12h14"/>),
  upload: (<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/></>),
  search: (<><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></>),
  x: (<path d="M18 6L6 18M6 6l12 12"/>),
  check: (<path d="M20 6L9 17l-5-5"/>),
  grip: (<><circle cx="9" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.4" fill="currentColor" stroke="none"/></>),
  chevron: (<path d="M6 9l6 6 6-6"/>),
  external: (<><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14L21 3"/></>),
  save: (<><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/></>),
  youtube: (<><rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor" stroke="none"/></>),
  mic: (<><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/></>),
  headphones: (<><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></>),
  activity: (<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>),
  clock: (<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>),
  alert: (<><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></>),
  crown: (<path d="M2 8l4.5 4L12 4l5.5 8L22 8l-2 12H4z"/>),
  shield: (<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>),
  star: (<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>),
  user: (<><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 14 0v1"/></>),
  chat: (<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>),
  bolt: (<path d="M13 2L3 14h8l-1 8 11-13h-8z"/>),
  filter: (<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>),
  sliders: (<><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><path d="M1 14h6M9 8h6M17 16h6"/></>),
  refresh: (<><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/></>),
  menu: (<path d="M3 6h18M3 12h18M3 18h18"/>),
  keyboard: (<><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></>),
  folder: (<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>),
  eye: (<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>),
};

function Icon({ n, size = 18, className = "" }: { n: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {ICONS[n]}
    </svg>
  );
}

// Description: โลโก้มาสคอตย่อส่วน (ตัวตนเดียวกับ Overlay)
function Mascot({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="stLogo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22d3ee" /><stop offset="55%" stopColor="#818cf8" /><stop offset="100%" stopColor="#e879f9" />
        </linearGradient>
      </defs>
      <line x1="100" y1="34" x2="100" y2="52" stroke="#818cf8" strokeWidth="7" strokeLinecap="round" />
      <circle cx="100" cy="28" r="9" fill="#a3e635" />
      <path d="M40 96 a60 60 0 0 1 120 0" fill="none" stroke="#e879f9" strokeWidth="10" strokeLinecap="round" />
      <circle cx="100" cy="112" r="62" fill="url(#stLogo)" />
      <circle cx="100" cy="112" r="50" fill="#0b1220" />
      <ellipse cx="80" cy="104" rx="9" ry="12" fill="#22d3ee" />
      <ellipse cx="120" cy="104" rx="9" ry="12" fill="#22d3ee" />
      <path d="M86 130 q14 12 28 0" fill="none" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

// ---------------- Styles ----------------
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Anuphan:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');

:root{
  --bg:#070d1a; --surface:#0b1424; --surface2:#101c31; --line:rgba(148,163,184,.14);
  --cyan:#22d3ee; --indigo:#818cf8; --magenta:#e879f9; --lime:#a3e635;
  --amber:#fbbf24; --red:#fb7185; --emerald:#34d399; --sky:#38bdf8;
  --text:#e2e8f0; --muted:#8fa3bf;
}
.st-root{font-family:'Anuphan','Segoe UI',system-ui,sans-serif;background:var(--bg);color:var(--text);}
.font-disp{font-family:'Space Grotesk','Anuphan',sans-serif;}

.st-root *::-webkit-scrollbar{width:10px;height:10px}
.st-root *::-webkit-scrollbar-track{background:rgba(15,27,48,.6);border-radius:8px}
.st-root *::-webkit-scrollbar-thumb{background:linear-gradient(180deg,var(--cyan),var(--indigo));border-radius:8px;border:2px solid #0b1424}
.st-root *::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,var(--indigo),var(--magenta))}
.st-root *{scrollbar-width:thin;scrollbar-color:#4f6df5 rgba(15,27,48,.6)}

.st-mesh{background:
  radial-gradient(at 12% -5%, rgba(34,211,238,.16) 0, transparent 46%),
  radial-gradient(at 88% 8%, rgba(232,121,249,.14) 0, transparent 46%),
  radial-gradient(at 50% 110%, rgba(163,230,53,.07) 0, transparent 50%),
  radial-gradient(at 70% 60%, rgba(129,140,248,.08) 0, transparent 45%);}
.st-grain{background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E");}
@keyframes st-drift1{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(60px,40px) scale(1.15)}}
@keyframes st-drift2{0%,100%{transform:translate(0,0) scale(1.1)}50%{transform:translate(-70px,-30px) scale(.95)}}
.st-aurora1{position:fixed;top:-160px;left:-120px;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,rgba(34,211,238,.16),transparent 65%);filter:blur(70px);animation:st-drift1 26s ease-in-out infinite;pointer-events:none}
.st-aurora2{position:fixed;bottom:-180px;right:-140px;width:560px;height:560px;border-radius:50%;background:radial-gradient(circle,rgba(232,121,249,.13),transparent 65%);filter:blur(80px);animation:st-drift2 32s ease-in-out infinite;pointer-events:none}

.st-card{background:linear-gradient(165deg,rgba(16,28,49,.88),rgba(11,20,36,.92));border:1px solid var(--line);border-radius:18px;backdrop-filter:blur(12px);box-shadow:0 4px 24px rgba(2,6,17,.45)}
.st-card-hover{transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease}
.st-card-hover:hover{transform:translateY(-2px);border-color:rgba(34,211,238,.35);box-shadow:0 10px 34px rgba(34,211,238,.12)}
.st-grad-text{background:linear-gradient(90deg,var(--cyan),var(--indigo),var(--magenta));background-size:200% auto;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:st-shift 4s ease infinite}
@keyframes st-shift{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}

.st-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:600;border-radius:12px;transition:all .2s ease;cursor:pointer;border:1px solid transparent}
.st-btn:disabled{opacity:.45;cursor:not-allowed;transform:none!important;box-shadow:none!important}
.st-btn-primary{background:linear-gradient(135deg,var(--cyan),var(--indigo));color:#04101f;position:relative;overflow:hidden}
.st-btn-primary::before{content:'';position:absolute;inset:0;background:linear-gradient(135deg,var(--indigo),var(--magenta));opacity:0;transition:opacity .25s}
.st-btn-primary:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 8px 22px rgba(129,140,248,.35)}
.st-btn-primary:hover:not(:disabled)::before{opacity:1}
.st-btn-primary>*{position:relative;z-index:1}
.st-btn-ghost{background:rgba(148,163,184,.08);border-color:var(--line);color:var(--text)}
.st-btn-ghost:hover:not(:disabled){background:rgba(148,163,184,.16);border-color:rgba(148,163,184,.3)}
.st-btn-danger{background:rgba(251,113,133,.12);border-color:rgba(251,113,133,.35);color:#fda4af}
.st-btn-danger:hover:not(:disabled){background:rgba(251,113,133,.22)}
.st-btn-warn{background:rgba(251,191,36,.12);border-color:rgba(251,191,36,.35);color:#fcd34d}
.st-btn-warn:hover:not(:disabled){background:rgba(251,191,36,.22)}
.st-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9px;color:var(--muted);transition:all .18s;cursor:pointer;border:1px solid transparent;background:transparent}
.st-icon-btn:hover{color:var(--text);background:rgba(148,163,184,.12);border-color:var(--line)}
.st-icon-btn.danger:hover{color:#fda4af;background:rgba(251,113,133,.14);border-color:rgba(251,113,133,.3)}

.st-input{width:100%;background:rgba(7,13,26,.75);border:1px solid rgba(148,163,184,.2);border-radius:12px;padding:10px 14px;color:var(--text);font-size:14px;transition:all .2s;outline:none}
.st-input:focus{border-color:var(--cyan);box-shadow:0 0 0 3px rgba(34,211,238,.18)}
.st-input::placeholder{color:#5b7089}
.st-input:disabled{opacity:.5}
.st-select-wrap{position:relative}
.st-select{appearance:none;-webkit-appearance:none;width:100%;background:rgba(7,13,26,.75);border:1px solid rgba(148,163,184,.2);border-radius:11px;padding:9px 34px 9px 12px;color:var(--text);font-size:13px;outline:none;transition:all .2s;cursor:pointer}
.st-select:focus{border-color:var(--cyan);box-shadow:0 0 0 3px rgba(34,211,238,.18)}
.st-select option{background:#0b1424;color:var(--text)}
.st-select-wrap>svg{position:absolute;right:10px;top:50%;transform:translateY(-50%);pointer-events:none;color:var(--muted)}

.st-range{-webkit-appearance:none;appearance:none;height:6px;border-radius:99px;outline:none;cursor:pointer;transition:box-shadow .2s}
.st-range::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid var(--cyan);box-shadow:0 0 10px rgba(34,211,238,.6);cursor:grab;transition:transform .15s}
.st-range::-webkit-slider-thumb:hover{transform:scale(1.2)}
.st-range::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid var(--cyan);box-shadow:0 0 10px rgba(34,211,238,.6);cursor:grab}
.st-range:disabled{opacity:.4;cursor:not-allowed}

.st-switch{position:relative;width:44px;height:24px;border-radius:99px;background:#26344d;border:1px solid rgba(148,163,184,.25);transition:all .25s;cursor:pointer;flex-shrink:0}
.st-switch .knob{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#8fa3bf;transition:all .25s cubic-bezier(.34,1.56,.64,1)}
.st-switch.on{background:linear-gradient(90deg,var(--cyan),var(--indigo));border-color:transparent;box-shadow:0 0 14px rgba(34,211,238,.4)}
.st-switch.on .knob{left:22px;background:#fff}
.st-switch:disabled{opacity:.4;cursor:not-allowed}

.st-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:99px;font-size:11.5px;font-weight:600;border:1px solid var(--line);background:rgba(148,163,184,.07);color:var(--muted);transition:all .18s;cursor:pointer;white-space:nowrap}
.st-chip:hover{border-color:rgba(148,163,184,.35);color:var(--text)}
.st-chip.active{background:rgba(34,211,238,.14);border-color:rgba(34,211,238,.5);color:#67e8f9}
.st-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:99px;font-size:11.5px;font-weight:700}
@keyframes st-pulse{0%,100%{opacity:.55}50%{opacity:1}}
.st-dot{width:7px;height:7px;border-radius:50%;animation:st-pulse 1.8s ease-in-out infinite}

.st-progress{background:linear-gradient(90deg,var(--cyan),var(--indigo),var(--magenta));background-size:200% 100%;animation:st-shift 2.2s linear infinite;box-shadow:0 0 12px rgba(34,211,238,.55);transition:width .5s ease}
@keyframes st-eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
.st-eq{transform-origin:bottom;animation:st-eq .8s ease-in-out infinite;border-radius:3px}

@keyframes st-fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
.st-in{animation:st-fadeUp .45s ease both}
@keyframes st-toastIn{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}
.st-toast{animation:st-toastIn .28s cubic-bezier(.34,1.4,.64,1) both}
@keyframes st-drawerIn{from{transform:translateX(40px);opacity:0}to{transform:translateX(0);opacity:1}}
.st-drawer{animation:st-drawerIn .28s ease both}
@keyframes st-modalIn{from{transform:scale(.94) translateY(8px);opacity:0}to{transform:scale(1) translateY(0);opacity:1}}
.st-modal{animation:st-modalIn .22s cubic-bezier(.34,1.3,.64,1) both}
@keyframes st-padPing{0%{box-shadow:0 0 0 0 rgba(34,211,238,.5)}100%{box-shadow:0 0 0 18px rgba(34,211,238,0)}}
.st-pad-ping{animation:st-padPing .6s ease-out}
@keyframes st-spin{to{transform:rotate(360deg)}}
.st-spin{animation:st-spin .8s linear infinite}

.st-nav{display:flex;align-items:center;gap:12px;width:100%;padding:11px 14px;border-radius:12px;font-size:14px;font-weight:600;color:var(--muted);transition:all .18s;cursor:pointer;border:1px solid transparent;text-align:left}
.st-nav:hover{color:var(--text);background:rgba(148,163,184,.08)}
.st-nav.active{color:#fff;background:linear-gradient(90deg,rgba(34,211,238,.16),rgba(129,140,248,.12));border-color:rgba(34,211,238,.35);box-shadow:inset 3px 0 0 var(--cyan)}

.st-pad{position:relative;border-radius:16px;border:1px solid;transition:all .2s ease;overflow:hidden}
.st-pad:hover{transform:translateY(-2px)}
.st-pad.drag-over{outline:2px dashed var(--cyan);outline-offset:3px}
.st-pad.selected{outline:2px solid var(--cyan);outline-offset:2px}

.st-root :focus-visible{outline:2px solid var(--cyan);outline-offset:2px;border-radius:6px}
.st-clamp2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}

@media (prefers-reduced-motion: reduce){
  .st-root *,.st-root *::before,.st-root *::after{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.001s!important}
}
`;

// ---------------- Small UI pieces ----------------
function Switch({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={`st-switch ${on ? "on" : ""}`}>
      <span className="knob" />
    </button>
  );
}

function Slider({ label, value, min, max, step, onChange, format, accent = "#22d3ee", disabled }: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; format?: (v: number) => string; accent?: string; disabled?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-slate-300">{label}</span>
        <span className="font-disp text-xs font-bold" style={{ color: accent }}>{format ? format(value) : value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="st-range w-full"
        style={{ background: `linear-gradient(90deg, ${accent} ${pct}%, #16233c ${pct}%)` }} />
    </div>
  );
}

function Select({ value, onChange, children, disabled, ariaLabel }: {
  value: string; onChange: (v: string) => void; children: ReactNode; disabled?: boolean; ariaLabel?: string;
}) {
  return (
    <div className="st-select-wrap">
      <select className="st-select" value={value} disabled={disabled} aria-label={ariaLabel} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
      <Icon n="chevron" size={15} />
    </div>
  );
}

function SectionCard({ icon, title, accent, actions, children, className = "" }: {
  icon: string; title: string; accent: string; actions?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={`st-card p-5 ${className}`}>
      <header className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <h2 className="flex items-center gap-2.5 text-base font-bold text-slate-100">
          <span className="flex items-center justify-center w-8 h-8 rounded-lg" style={{ background: `${accent}1f`, color: accent }}>
            <Icon n={icon} size={17} />
          </span>
          {title}
        </h2>
        {actions}
      </header>
      {children}
    </section>
  );
}

function EqBars({ color = "#22d3ee" }: { color?: string }) {
  return (
    <span className="inline-flex items-end gap-[3px] h-4" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="st-eq w-[4px] h-4" style={{ background: i % 2 ? "#e879f9" : color, animationDelay: `${i * 0.1}s` }} />
      ))}
    </span>
  );
}

// ============================================================
// Main Component
// ============================================================
export default function HomePage() {
  // ---------- Core state ----------
  const [view, setView] = useState<ViewKey>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

  const [health, setHealth] = useState<{ ok: boolean; ms: number | null }>({ ok: false, ms: null });
  const [features, setFeatures] = useState<Features | null>(null);
  const [presets, setPresets] = useState<Record<string, Preset>>({});
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [voices, setVoices] = useState<VoiceInfo[]>([]);
  const [voicesLoading, setVoicesLoading] = useState(true);
  const [queue, setQueue] = useState<QueueStatus | null>(null);
  const [ytRunning, setYtRunning] = useState(false);
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);
  const [ytUrl, setYtUrl] = useState("");
  const [ytBusy, setYtBusy] = useState(false);

  const [text, setText] = useState("สวัสดีครับ ยินดีต้อนรับสู่ไลฟ์!");
  const [role, setRole] = useState("normal");
  const [busyTest, setBusyTest] = useState(false);
  const [busySend, setBusySend] = useState(false);
  const [lastAudio, setLastAudio] = useState<{ url: string; label: string } | null>(null);
  const [detected, setDetected] = useState<string | null>(null);
  const [detectedGender, setDetectedGender] = useState<string | null>(null);
  const [sessionRead, setSessionRead] = useState(0);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);

  // ---------- Soundboard state ----------
  const [sfxList, setSfxList] = useState<SFX[]>([]);
  const [sfxQ, setSfxQ] = useState("");
  const [sfxCat, setSfxCat] = useState("all");
  const [sfxSort, setSfxSort] = useState("custom");
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [order, setOrder] = useState<string[]>([]);
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const [viewName, setViewName] = useState("");
  const [viewFormOpen, setViewFormOpen] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [pingPad, setPingPad] = useState<string | null>(null);

  const [drawerSfx, setDrawerSfx] = useState<SFX | null>(null);
  const [draft, setDraft] = useState({ name: "", hotkey: "", volume: 1 });
  const [uploadOpen, setUploadOpen] = useState(false);
  const [upName, setUpName] = useState("");
  const [upHotkey, setUpHotkey] = useState("");
  const [upVolume, setUpVolume] = useState(0.8);
  const [upFile, setUpFile] = useState<File | null>(null);
  const [upBusy, setUpBusy] = useState(false);
  const [dragFileOver, setDragFileOver] = useState(false);
  const [capturing, setCapturing] = useState<"drawer" | "upload" | null>(null);

  // ---------- Voice library state ----------
  const [vQ, setVQ] = useState("");
  const [vLang, setVLang] = useState("all");
  const [vLimit, setVLimit] = useState(24);
  const [preview, setPreview] = useState<{ id: string; phase: "loading" | "playing" } | null>(null);

  // ---------- Settings state ----------
  const [pName, setPName] = useState("");
  const [pDesc, setPDesc] = useState("");
  const [badWord, setBadWord] = useState("");

  // ---------- Refs ----------
  const idRef = useRef(1);
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const prevPlayingRef = useRef(false);
  const prevHealthRef = useRef(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const sfxAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ---------- Toast + Activity ----------
  const pushToast = useCallback((kind: Toast["kind"], msg: string, actionLabel?: string, onAction?: () => void) => {
    const id = idRef.current++;
    setToasts((t) => [...t.slice(-3), { id, kind, msg, actionLabel, onAction }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), onAction ? 8000 : 4500);
  }, []);

  const logActivity = useCallback((icon: string, msg: string, tone = "#8fa3bf") => {
    const id = idRef.current++;
    const time = new Date().toLocaleTimeString("th-TH", { hour12: false });
    setActivity((a) => [{ id, icon, msg, time, tone }, ...a].slice(0, 40));
  }, []);

  // ---------- API helper ----------
  const req = useCallback(async (path: string, init?: RequestInit) => {
    const res = await fetch(`${API_URL}${path}`, init);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }, []);

  // ---------- Fetchers ----------
  const fetchFeatures = useCallback(async () => {
    try { setFeatures(await req("/api/features")); } catch {}
  }, [req]);

  const fetchPresets = useCallback(async () => {
    try { setPresets(await req("/api/presets")); } catch {}
  }, [req]);

  const fetchSFX = useCallback(async () => {
    try {
      const list: SFX[] = await req("/api/soundboard/list");
      setSfxList(list);
      setOrder((prev) => {
        const ids = list.map((s) => s.id);
        const kept = prev.filter((id) => ids.includes(id));
        const added = ids.filter((id) => !kept.includes(id));
        const next = [...kept, ...added];
        saveLS("streamy:sfx-order", next);
        return next;
      });
    } catch {}
  }, [req]);

  const fetchVoices = useCallback(async () => {
    try {
      setVoices(await req("/api/voice/list"));
    } catch {} finally { setVoicesLoading(false); }
  }, [req]);

  const fetchQueue = useCallback(async () => {
    try { setQueue(await req("/api/queue/status")); } catch {}
  }, [req]);

  const fetchYoutube = useCallback(async () => {
    try {
      const d = await req("/api/youtube/status");
      setYtRunning(!!d.is_running);
      setYtVideoId(d.video_id ?? null);
    } catch {}
  }, [req]);

  const checkHealth = useCallback(async () => {
    const t0 = performance.now();
    try {
      await req("/api/health");
      const ms = Math.round(performance.now() - t0);
      setHealth({ ok: true, ms });
      if (!prevHealthRef.current) {
        logActivity("bolt", "เชื่อมต่อ Backend สำเร็จ", "#34d399");
        fetchFeatures(); fetchPresets(); fetchSFX(); fetchVoices();
      }
      prevHealthRef.current = true;
    } catch {
      setHealth({ ok: false, ms: null });
      if (prevHealthRef.current) logActivity("alert", "การเชื่อมต่อ Backend หลุด", "#fb7185");
      prevHealthRef.current = false;
    }
  }, [req, fetchFeatures, fetchPresets, fetchSFX, fetchVoices, logActivity]);

  useEffect(() => {
    setOrder(loadLS<string[]>("streamy:sfx-order", []));
    setSavedViews(loadLS<SavedView[]>("streamy:sfx-views", []));
  }, []);

  // ---------- Mount + intervals ----------
  useEffect(() => {
    setNow(new Date());
    checkHealth(); fetchQueue(); fetchYoutube();
    const h = setInterval(checkHealth, 15000);
    const q = setInterval(fetchQueue, 1000);
    const y = setInterval(fetchYoutube, 2500);
    const c = setInterval(() => setNow(new Date()), 1000);
    logActivity("bolt", "เปิด Streamy Tool Dashboard", "#22d3ee");
    return () => { clearInterval(h); clearInterval(q); clearInterval(y); clearInterval(c); };
  }, [checkHealth, fetchQueue, fetchYoutube, logActivity]);

  useEffect(() => {
    const playing = !!queue?.is_playing;
    if (playing && !prevPlayingRef.current) setSessionRead((c) => c + 1);
    prevPlayingRef.current = playing;
  }, [queue?.is_playing]);

  // Description: ตรวจจับภาษา + เพศจากคำลงท้าย ของข้อความในกล่องพิมพ์ (debounce)
  useEffect(() => {
    if (!text.trim() || !health.ok) { setDetected(null); setDetectedGender(null); return; }
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const d = await req(`/api/detect-language?text=${encodeURIComponent(text)}`, { method: "POST" });
        if (alive) { setDetected(d.detected_language); setDetectedGender(d.detected_gender ?? null); }
      } catch { if (alive) { setDetected(null); setDetectedGender(null); } }
    }, 450);
    return () => { alive = false; clearTimeout(t); };
  }, [text, health.ok, req]);

  // ---------- Feature updates (optimistic + debounce) ----------
  const patchFeature = useCallback((feature: string, key: string, value: unknown) => {
    setFeatures((f) => f ? ({ ...f, [feature]: { ...(f as any)[feature], [key]: value } } as Features) : f);
    const tk = `${feature}.${key}`;
    if (timersRef.current[tk]) clearTimeout(timersRef.current[tk]);
    timersRef.current[tk] = setTimeout(async () => {
      try {
        await req(`/api/features/${feature}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [key]: value }),
        });
      } catch {
        pushToast("error", "บันทึกค่าไม่สำเร็จ — กำลังโหลดค่าล่าสุด");
        fetchFeatures();
      }
    }, 300);
  }, [req, pushToast, fetchFeatures]);

  const toggleFeature = useCallback(async (feature: string, enabled: boolean) => {
    setFeatures((f) => f ? ({ ...f, [feature]: { ...(f as any)[feature], enabled } } as Features) : f);
    try {
      await req(`/api/features/${feature}/toggle?enabled=${enabled}`, { method: "POST" });
      logActivity("sliders", `${enabled ? "เปิด" : "ปิด"} ${feature.toUpperCase()}`, enabled ? "#34d399" : "#fbbf24");
    } catch {
      pushToast("error", "เปลี่ยนสถานะไม่สำเร็จ");
      fetchFeatures();
    }
  }, [req, pushToast, fetchFeatures, logActivity]);

  // ---------- YouTube ----------
  const startYoutube = useCallback(async () => {
    if (!ytUrl.trim()) return;
    setYtBusy(true);
    try {
      const d = await req("/api/youtube/start", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ video_id: ytUrl }),
      });
      setYtRunning(true); setYtVideoId(d.video_id);
      pushToast("success", "เริ่มดึงแชท YouTube แล้ว");
      logActivity("youtube", `เริ่มดึงแชท: ${d.video_id}`, "#fb7185");
    } catch { pushToast("error", "เริ่มดึงแชทไม่สำเร็จ — ตรวจสอบ URL/ID"); }
    finally { setYtBusy(false); }
  }, [ytUrl, req, pushToast, logActivity]);

  const stopYoutube = useCallback(async () => {
    setYtBusy(true);
    try {
      await req("/api/youtube/stop", { method: "POST" });
      setYtRunning(false);
      pushToast("info", "หยุดดึงแชทแล้ว");
      logActivity("youtube", "หยุดดึงแชท", "#fbbf24");
    } catch { pushToast("error", "หยุดไม่สำเร็จ"); }
    finally { setYtBusy(false); }
  }, [req, pushToast, logActivity]);

  // ---------- TTS composer ----------
  const stopPreview = useCallback(() => {
    previewAudioRef.current?.pause();
    previewAudioRef.current = null;
    setPreview(null);
  }, []);

  const testVoice = useCallback(async () => {
    if (!text.trim()) { pushToast("warning", "กรุณาพิมพ์ข้อความก่อน"); return; }
    stopPreview();
    setBusyTest(true);
    try {
      const d = await req("/api/tts/test", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, role }),
      });
      setLastAudio({ url: `${API_URL}${d.audio_url}`, label: `ทดสอบ • ${roleLabel(role)}` });
      logActivity("mic", `ทดสอบเสียง (${roleLabel(role)})`, "#22d3ee");
    } catch { pushToast("error", "สร้างเสียงทดสอบไม่สำเร็จ"); }
    finally { setBusyTest(false); }
  }, [text, role, req, pushToast, logActivity, stopPreview]);

  const sendOverlay = useCallback(async () => {
    if (!text.trim()) { pushToast("warning", "กรุณาพิมพ์ข้อความก่อน"); return; }
    setBusySend(true);
    try {
      const d = await req("/api/overlay/send", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, role }),
      });
      if (d.status === "queue_full") pushToast("warning", "คิวเต็ม — ระบบข้ามข้อความนี้");
      else { pushToast("success", "ส่งเข้าคิว Overlay แล้ว"); logActivity("chat", `ส่งเข้าคิว: ${text.slice(0, 40)}`, "#818cf8"); setText(""); }
    } catch { pushToast("error", "ส่งไม่สำเร็จ"); }
    finally { setBusySend(false); }
  }, [text, role, req, pushToast, logActivity]);

  // ---------- Queue ----------
  const skipQueue = useCallback(async () => {
    try { await req("/api/queue/skip", { method: "POST" }); logActivity("skip", "ข้ามข้อความปัจจุบัน", "#fbbf24"); }
    catch { pushToast("error", "ข้ามไม่สำเร็จ"); }
  }, [req, pushToast, logActivity]);

  const clearQueue = useCallback(() => {
    if (!queue || (queue.queue_count === 0 && !queue.is_playing)) { pushToast("info", "คิวว่างอยู่แล้ว"); return; }
    setConfirmState({
      title: "ล้างคิวทั้งหมด?",
      message: `มี ${queue.queue_count} ข้อความรออ่าน และเสียงที่กำลังเล่นจะหยุดทันที การกระทำนี้ย้อนกลับไม่ได้`,
      confirmLabel: "ล้างคิว",
      onConfirm: async () => {
        setConfirmState(null);
        try { await req("/api/queue/clear", { method: "POST" }); pushToast("success", "ล้างคิวแล้ว"); logActivity("trash", "ล้างคิวทั้งหมด", "#fb7185"); }
        catch { pushToast("error", "ล้างคิวไม่สำเร็จ"); }
      },
    });
  }, [queue, req, pushToast, logActivity]);

  // ---------- Presets ----------
  const savePreset = useCallback(async () => {
    const name = pName.trim();
    if (!name) { pushToast("warning", "ตั้งชื่อพรีเซ็ตก่อน"); return; }
    const id = name.toLowerCase().replace(/\s+/g, "_");
    try {
      await req(`/api/presets/${encodeURIComponent(id)}?name=${encodeURIComponent(name)}&description=${encodeURIComponent(pDesc.trim())}`, { method: "POST" });
      setPName(""); setPDesc(""); setActivePreset(id);
      fetchPresets();
      pushToast("success", `บันทึกพรีเซ็ต "${name}" แล้ว`);
      logActivity("save", `บันทึกพรีเซ็ต: ${name}`, "#34d399");
    } catch { pushToast("error", "บันทึกพรีเซ็ตไม่สำเร็จ"); }
  }, [pName, pDesc, req, pushToast, fetchPresets, logActivity]);

  const loadPreset = useCallback(async (id: string, name: string) => {
    try {
      await req(`/api/presets/${encodeURIComponent(id)}/load`, { method: "PUT" });
      setActivePreset(id); fetchFeatures();
      pushToast("success", `โหลดพรีเซ็ต "${name}" แล้ว`);
      logActivity("folder", `โหลดพรีเซ็ต: ${name}`, "#22d3ee");
    } catch { pushToast("error", "โหลดพรีเซ็ตไม่สำเร็จ"); }
  }, [req, pushToast, fetchFeatures, logActivity]);

  const deletePreset = useCallback((id: string, name: string) => {
    setConfirmState({
      title: `ลบพรีเซ็ต "${name}"?`,
      message: "ค่าที่ตั้งไว้ในพรีเซ็ตนี้จะถูกลบถาวร (ค่าที่ใช้งานอยู่ปัจจุบันไม่เปลี่ยน)",
      confirmLabel: "ลบพรีเซ็ต",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await req(`/api/presets/${encodeURIComponent(id)}`, { method: "DELETE" });
          if (activePreset === id) setActivePreset(null);
          fetchPresets(); pushToast("success", "ลบพรีเซ็ตแล้ว");
          logActivity("trash", `ลบพรีเซ็ต: ${name}`, "#fb7185");
        } catch { pushToast("error", "ลบไม่สำเร็จ"); }
      },
    });
  }, [req, pushToast, fetchPresets, logActivity, activePreset]);

  // ---------- Soundboard ----------
  const playSfx = useCallback(async (sfx: SFX) => {
    setPingPad(sfx.id);
    setTimeout(() => setPingPad((p) => (p === sfx.id ? null : p)), 650);
    try {
      await req(`/api/soundboard/play/${sfx.id}`, { method: "POST" });
      logActivity("pads", `เล่น SFX: ${sfx.name}`, hueFor(sfx.category));
    } catch { pushToast("error", `เล่น "${sfx.name}" ไม่สำเร็จ`); }
  }, [req, pushToast, logActivity]);

  const localPreviewSfx = useCallback((sfx: SFX) => {
    sfxAudioRef.current?.pause();
    const a = new Audio(`${API_URL}/api/soundboard/audio/${sfx.filename}`);
    a.volume = Math.max(0, Math.min(1, sfx.volume));
    sfxAudioRef.current = a;
    a.play().catch(() => pushToast("warning", `ไม่พบไฟล์ "${sfx.filename}" — อัปโหลดไฟล์เสียงผ่านปุ่มอัปโหลดได้เลย`));
  }, [pushToast]);

  const deleteSfxFlow = useCallback(async (items: SFX[]) => {
    if (items.length === 0) return;
    const ids = new Set(items.map((s) => s.id));
    setSfxList((l) => l.filter((s) => !ids.has(s.id)));
    setSelected(new Set());

    const snapshots: { sfx: SFX; blob: Blob | null }[] = [];
    for (const s of items) {
      let blob: Blob | null = null;
      try {
        const r = await fetch(`${API_URL}/api/soundboard/audio/${s.filename}`);
        if (r.ok) blob = await r.blob();
      } catch {}
      snapshots.push({ sfx: s, blob });
      try { await req(`/api/soundboard/${s.id}`, { method: "DELETE" }); } catch {}
    }
    fetchSFX();
    const restorable = snapshots.filter((s) => s.blob);
    logActivity("trash", `ลบ SFX ${items.length} รายการ`, "#fb7185");

    pushToast(
      "success",
      items.length === 1 ? `ลบ "${items[0].name}" แล้ว` : `ลบ ${items.length} รายการแล้ว`,
      restorable.length > 0 ? "เลิกทำ" : undefined,
      restorable.length > 0 ? async () => {
        for (const { sfx, blob } of restorable) {
          if (!blob) continue;
          const fd = new FormData();
          fd.append("file", new File([blob], sfx.filename, { type: blob.type || "audio/mpeg" }));
          const qs = new URLSearchParams({ name: sfx.name, volume: String(sfx.volume) });
          if (sfx.hotkey) qs.set("hotkey", sfx.hotkey);
          try { await fetch(`${API_URL}/api/soundboard/upload?${qs.toString()}`, { method: "POST", body: fd }); } catch {}
        }
        fetchSFX();
        pushToast("success", `กู้คืน ${restorable.length} รายการแล้ว`);
        logActivity("refresh", `กู้คืน SFX ${restorable.length} รายการ`, "#34d399");
      } : undefined
    );
  }, [req, fetchSFX, pushToast, logActivity]);

  const openUpload = useCallback(() => {
    setUpName(""); setUpHotkey(""); setUpVolume(0.8); setUpFile(null);
    setUploadOpen(true);
  }, []);

  const submitUpload = useCallback(async () => {
    if (!upName.trim()) { pushToast("warning", "ตั้งชื่อ SFX ก่อน"); return; }
    if (!upFile) { pushToast("warning", "เลือกไฟล์เสียงก่อน (.mp3 / .wav)"); return; }
    setUpBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", upFile);
      const qs = new URLSearchParams({ name: upName.trim(), volume: String(upVolume) });
      if (upHotkey.trim()) qs.set("hotkey", upHotkey.trim().toLowerCase());
      const res = await fetch(`${API_URL}/api/soundboard/upload?${qs.toString()}`, { method: "POST", body: fd });
      if (!res.ok) throw new Error();
      setUploadOpen(false);
      fetchSFX();
      pushToast("success", `อัปโหลด "${upName.trim()}" แล้ว`);
      logActivity("upload", `อัปโหลด SFX: ${upName.trim()}`, "#34d399");
    } catch { pushToast("error", "อัปโหลดไม่สำเร็จ"); }
    finally { setUpBusy(false); }
  }, [upName, upFile, upVolume, upHotkey, fetchSFX, pushToast, logActivity]);

  const openDrawer = useCallback((s: SFX) => {
    setDrawerSfx(s);
    setDraft({ name: s.name, hotkey: s.hotkey ?? "", volume: s.volume });
  }, []);

  const saveDrawer = useCallback(async () => {
    if (!drawerSfx) return;
    if (!draft.name.trim()) { pushToast("warning", "ชื่อห้ามว่าง"); return; }
    const qs = new URLSearchParams({ name: draft.name.trim(), hotkey: draft.hotkey.trim().toLowerCase(), volume: String(draft.volume) });
    setSfxList((l) => l.map((s) => s.id === drawerSfx.id ? { ...s, name: draft.name.trim(), hotkey: draft.hotkey.trim().toLowerCase() || undefined, volume: draft.volume } : s));
    setDrawerSfx(null);
    try {
      await req(`/api/soundboard/${drawerSfx.id}?${qs.toString()}`, { method: "PUT" });
      pushToast("success", "บันทึกการแก้ไขแล้ว");
      logActivity("pencil", `แก้ไข SFX: ${draft.name.trim()}`, "#38bdf8");
      fetchSFX();
    } catch { pushToast("error", "บันทึกไม่สำเร็จ"); fetchSFX(); }
  }, [drawerSfx, draft, req, pushToast, logActivity, fetchSFX]);

  const canReorder = sfxSort === "custom" && !sfxQ && sfxCat === "all" && !selectMode;

  const categories = useMemo(() => Array.from(new Set(sfxList.map((s) => s.category))), [sfxList]);

  const visibleSfx = useMemo(() => {
    let list = [...sfxList];
    if (sfxCat !== "all") list = list.filter((s) => s.category === sfxCat);
    if (sfxQ.trim()) {
      const q = sfxQ.trim().toLowerCase();
      list = list.filter((s) => s.name.toLowerCase().includes(q) || (s.hotkey ?? "").toLowerCase().includes(q));
    }
    if (sfxSort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "th"));
    else if (sfxSort === "volume") list.sort((a, b) => b.volume - a.volume);
    else {
      const idx = new Map(order.map((id, i) => [id, i]));
      list.sort((a, b) => (idx.get(a.id) ?? 999) - (idx.get(b.id) ?? 999));
    }
    return list;
  }, [sfxList, sfxCat, sfxQ, sfxSort, order]);

  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const onDropPad = useCallback((e: DragEvent, targetId: string) => {
    e.preventDefault();
    if (!dragId || dragId === targetId) { setDragId(null); setOverId(null); return; }
    setOrder((prev) => {
      const next = prev.filter((id) => id !== dragId);
      const at = next.indexOf(targetId);
      next.splice(at < 0 ? next.length : at, 0, dragId);
      saveLS("streamy:sfx-order", next);
      return next;
    });
    setDragId(null); setOverId(null);
  }, [dragId]);

  const applyView = useCallback((v: SavedView) => {
    setSfxQ(v.q); setSfxCat(v.cat); setSfxSort(v.sort);
    pushToast("info", `ใช้มุมมอง "${v.name}"`);
  }, [pushToast]);

  const saveView = useCallback(() => {
    const name = viewName.trim();
    if (!name) return;
    const v: SavedView = { id: `v${Date.now()}`, name, q: sfxQ, cat: sfxCat, sort: sfxSort };
    const next = [...savedViews, v];
    setSavedViews(next); saveLS("streamy:sfx-views", next);
    setViewName(""); setViewFormOpen(false);
    pushToast("success", `บันทึกมุมมอง "${name}" แล้ว`);
  }, [viewName, sfxQ, sfxCat, sfxSort, savedViews, pushToast]);

  const deleteView = useCallback((id: string) => {
    const next = savedViews.filter((v) => v.id !== id);
    setSavedViews(next); saveLS("streamy:sfx-views", next);
  }, [savedViews]);

  // ---------- Voice preview ----------
  const previewVoice = useCallback(async (v: VoiceInfo) => {
    if (preview?.id === v.id) { stopPreview(); return; }
    stopPreview();
    setPreview({ id: v.id, phase: "loading" });
    try {
      const sample = v.language.startsWith("th")
        ? "สวัสดีครับ นี่คือเสียงทดสอบจาก Streamy Tool"
        : "Hello! This is a voice preview from Streamy Tool.";
      const d = await req("/api/tts/test", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sample, voice: v.id, role: "normal" }),
      });
      const a = new Audio(`${API_URL}${d.audio_url}`);
      previewAudioRef.current = a;
      a.onended = () => setPreview(null);
      a.onerror = () => { setPreview(null); pushToast("error", "เล่นเสียงตัวอย่างไม่สำเร็จ"); };
      await a.play();
      setPreview({ id: v.id, phase: "playing" });
    } catch {
      setPreview(null);
      pushToast("error", "สร้างเสียงตัวอย่างไม่สำเร็จ");
    }
  }, [preview, stopPreview, req, pushToast]);

  const filteredVoices = useMemo(() => {
    let list = voices;
    if (vLang === "th") list = list.filter((v) => v.language.startsWith("th"));
    else if (vLang === "en") list = list.filter((v) => v.language.startsWith("en"));
    else if (vLang === "other") list = list.filter((v) => !v.language.startsWith("th") && !v.language.startsWith("en"));
    if (vQ.trim()) {
      const q = vQ.trim().toLowerCase();
      list = list.filter((v) => v.name.toLowerCase().includes(q) || v.id.toLowerCase().includes(q) || v.language.toLowerCase().includes(q));
    }
    return list;
  }, [voices, vLang, vQ]);

  // ---------- Bad words ----------
  const addBadWord = useCallback(() => {
    const w = badWord.trim();
    if (!w || !features) return;
    const cur = features.filters?.bad_words ?? [];
    if (cur.includes(w)) { setBadWord(""); return; }
    patchFeature("filters", "bad_words", [...cur, w]);
    setBadWord("");
  }, [badWord, features, patchFeature]);

  const removeBadWord = useCallback((w: string) => {
    if (!features) return;
    patchFeature("filters", "bad_words", (features.filters?.bad_words ?? []).filter((x) => x !== w));
  }, [features, patchFeature]);

  // ---------- Hotkeys ----------
  const buildCombo = (e: KeyboardEvent) => {
    const parts: string[] = [];
    if (e.ctrlKey) parts.push("ctrl");
    if (e.altKey) parts.push("alt");
    if (e.shiftKey) parts.push("shift");
    const k = e.key.toLowerCase();
    if (["control", "alt", "shift", "meta"].includes(k)) return null;
    parts.push(k);
    return parts.join("+");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (capturing) {
        e.preventDefault();
        const combo = buildCombo(e);
        if (!combo) return;
        if (RESERVED_HOTKEYS.has(combo)) {
          setCapturing(null);
          pushToast("warning", `"${combo}" เป็นคีย์ที่ browser จองไว้ (เช่น สลับแท็บ) ระบบดักไม่ได้ — แนะนำ Ctrl+Alt+ตัวเลข หรือ F7-F9`);
          return;
        }
        if (capturing === "drawer") setDraft((d) => ({ ...d, hotkey: combo }));
        else setUpHotkey(combo);
        setCapturing(null);
        return;
      }
      if (e.key === "Escape") {
        if (confirmState) setConfirmState(null);
        else if (uploadOpen) setUploadOpen(false);
        else if (drawerSfx) setDrawerSfx(null);
        else if (sidebarOpen) setSidebarOpen(false);
        return;
      }
      if (uploadOpen || drawerSfx || confirmState) return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable=true]")) return;
      const combo = buildCombo(e);
      if (!combo || !e.ctrlKey && !e.altKey && !e.shiftKey) return;
      const hit = sfxList.find((s) => (s.hotkey ?? "").toLowerCase() === combo);
      if (hit) { e.preventDefault(); playSfx(hit); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [capturing, confirmState, uploadOpen, drawerSfx, sidebarOpen, sfxList, playSfx, pushToast]);

  // ---------- Derived ----------
  const thaiVoices = useMemo(() => voices.filter((v) => v.language.startsWith("th")), [voices]);
  const englishVoices = useMemo(() => voices.filter((v) => v.language.startsWith("en")), [voices]);
  const f = features;
  const disabled = !health.ok || !f;
  const queueCount = queue?.queue_count ?? 0;
  const queueMax = queue?.max_size ?? f?.queue?.max_size ?? 10;
  const playing = !!queue?.is_playing;

  const NAV: { key: ViewKey; icon: string; label: string; badge?: string }[] = [
    { key: "overview", icon: "grid", label: "ภาพรวม", badge: playing ? "LIVE" : undefined },
    { key: "soundboard", icon: "pads", label: "ซาวด์บอร์ด", badge: sfxList.length ? String(sfxList.length) : undefined },
    { key: "voice", icon: "wave", label: "สตูดิโอเสียง" },
    { key: "settings", icon: "gear", label: "ตั้งค่า & พรีเซ็ต" },
  ];
  const VIEW_TITLE: Record<ViewKey, { t: string; s: string }> = {
    overview: { t: "ภาพรวม", s: "ควบคุมไลฟ์ แชท และคิวเสียงแบบเรียลไทม์" },
    soundboard: { t: "ซาวด์บอร์ด", s: "แผงเสียงเอฟเฟกต์ • ลากจัดลำดับ • ตั้งปุ่มลัดได้" },
    voice: { t: "สตูดิโอเสียง", s: "ปรับเสียงอ่าน แชทอัตโนมัติ และคลังเสียงทั้งหมด" },
    settings: { t: "ตั้งค่า & พรีเซ็ต", s: "คิว ตัวกรอง และชุดค่าที่บันทึกไว้" },
  };

  // ============================================================
  // Render
  // ============================================================
  return (
    <div className="st-root min-h-screen relative">
      <style>{STYLES}</style>
      <div className="fixed inset-0 st-mesh pointer-events-none" />
      <div className="fixed inset-0 st-grain pointer-events-none" />
      <div className="st-aurora1" /><div className="st-aurora2" />

      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-60 z-40 flex-col border-r border-[rgba(148,163,184,.12)] bg-[rgba(7,13,26,.82)] backdrop-blur-xl">
        <SidebarContent view={view} setView={setView} nav={NAV} health={health} />
      </aside>

      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 flex flex-col border-r border-[rgba(148,163,184,.15)] bg-[#0a1322] st-drawer">
            <SidebarContent view={view} setView={(v) => { setView(v); setSidebarOpen(false); }} nav={NAV} health={health} />
          </aside>
        </div>
      )}

      <div className="relative lg:pl-60">
        <header className="sticky top-0 z-30 h-16 flex items-center gap-3 px-4 sm:px-6 border-b border-[rgba(148,163,184,.12)] bg-[rgba(7,13,26,.78)] backdrop-blur-xl">
          <button className="st-icon-btn lg:hidden" aria-label="เปิดเมนู" onClick={() => setSidebarOpen(true)}><Icon n="menu" /></button>
          <div className="min-w-0">
            <h1 className="font-disp text-lg font-bold leading-tight truncate">{VIEW_TITLE[view].t}</h1>
            <p className="text-[11px] text-slate-400 truncate hidden sm:block">{VIEW_TITLE[view].s}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden md:inline-flex st-badge bg-[rgba(148,163,184,.08)] border border-[rgba(148,163,184,.15)] text-slate-300 font-disp">
              <Icon n="clock" size={13} />{now ? now.toLocaleTimeString("th-TH", { hour12: false }) : "--:--:--"}
            </span>
            <span className={`st-badge border ${health.ok ? "bg-emerald-400/10 border-emerald-400/40 text-emerald-300" : "bg-rose-400/10 border-rose-400/40 text-rose-300"}`}>
              <span className="st-dot" style={{ background: health.ok ? "#34d399" : "#fb7185" }} />
              {health.ok ? `API${health.ms !== null ? ` ${health.ms}ms` : ""}` : "OFFLINE"}
            </span>
            <span className={`st-badge border ${ytRunning ? "bg-rose-400/10 border-rose-400/40 text-rose-300" : "bg-slate-400/10 border-slate-400/20 text-slate-400"}`}>
              <span className="st-dot" style={{ background: ytRunning ? "#fb7185" : "#64748b" }} />
              {ytRunning ? "LIVE" : "IDLE"}
            </span>
            <a href="/studio" className="st-btn st-btn-primary px-3.5 py-2 text-xs hidden sm:inline-flex"><span className="flex items-center gap-1.5"><Icon n="eye" size={14} />Overlay Studio</span></a>
            <a href="/overlay" target="_blank" rel="noopener noreferrer" className="st-icon-btn" aria-label="เปิด Overlay ในแท็บใหม่" title="เปิด Overlay (OBS)"><Icon n="external" size={16} /></a>
          </div>
        </header>

        <main className="p-4 sm:p-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px] items-start max-w-[1500px] mx-auto">
          <div className="min-w-0 space-y-6">
            {!health.ok && (
              <div className="st-card st-in p-4 flex items-center gap-3" style={{ borderColor: "rgba(251,113,133,.4)" }}>
                <span className="text-rose-300"><Icon n="alert" size={20} /></span>
                <div className="text-sm">
                  <p className="font-bold text-rose-200">เชื่อมต่อ Backend ไม่ได้ในขณะนี้</p>
                  <p className="text-slate-400 text-xs mt-0.5">ระบบจะพยายามเชื่อมต่อใหม่อัตโนมัติทุก 15 วินาที • ตรวจสอบว่ารัน <code className="text-cyan-300">start.bat</code> อยู่</p>
                </div>
                <button className="st-btn st-btn-ghost px-3 py-2 text-xs ml-auto" onClick={checkHealth}><Icon n="refresh" size={14} />ลองใหม่</button>
              </div>
            )}

            {/* ================= VIEW: OVERVIEW ================= */}
            {view === "overview" && (
              <div className="space-y-6 st-in" key="overview">
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                  <StatCard icon="bolt" label="Backend" tone="#34d399" value={health.ok ? "Online" : "Offline"} sub={health.ok ? `พอร์ต 8100 • ${health.ms ?? "–"}ms` : "กำลังเชื่อมต่อใหม่..."} />
                  <StatCard icon="youtube" label="YouTube Chat" tone="#fb7185" value={ytRunning ? "LIVE" : "OFF"} sub={ytRunning && ytVideoId ? `ID: ${ytVideoId}` : "ยังไม่ได้ดึงแชท"} />
                  <StatCard icon="chat" label="คิวรออ่าน" tone="#22d3ee" value={`${queueCount}/${queueMax}`} sub={playing ? "กำลังอ่านอยู่" : "ว่าง"}>
                    <div className="mt-2 h-1.5 rounded-full bg-[#16233c] overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (queueCount / Math.max(1, queueMax)) * 100)}%`, background: "linear-gradient(90deg,#22d3ee,#818cf8)" }} />
                    </div>
                  </StatCard>
                  <StatCard icon="mic" label="อ่านแล้ว (เซสชัน)" tone="#e879f9" value={String(sessionRead)} sub="นับตั้งแต่เปิดหน้านี้" />
                </div>

                <div className="grid lg:grid-cols-2 gap-6">
                  <SectionCard icon="youtube" title="เชื่อมต่อ YouTube Live" accent="#fb7185"
                    actions={<span className={`st-badge border ${ytRunning ? "bg-rose-400/10 border-rose-400/40 text-rose-300" : "bg-slate-400/10 border-slate-400/20 text-slate-400"}`}>{ytRunning ? "กำลังดึงแชท" : "พร้อมเชื่อมต่อ"}</span>}>
                    <div className="space-y-3">
                      <label htmlFor="yt-url" className="text-xs font-semibold text-slate-300 block">URL หรือ Video ID</label>
                      <input id="yt-url" className="st-input" placeholder="วาง URL ไลฟ์ หรือ Video ID เช่น dQw4w9WgXcQ"
                        value={ytUrl} onChange={(e) => setYtUrl(e.target.value)} disabled={ytRunning || !health.ok}
                        onKeyDown={(e) => { if (e.key === "Enter" && !ytRunning && ytUrl.trim()) startYoutube(); }} />
                      <div className="grid grid-cols-2 gap-3">
                        <button className="st-btn st-btn-primary py-2.5 text-sm" disabled={ytRunning || !ytUrl.trim() || ytBusy || !health.ok} onClick={startYoutube}>
                          <span className="flex items-center gap-2">{ytBusy && !ytRunning ? <span className="st-spin inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full" /> : <Icon n="play" size={15} />}เริ่มดึงแชท</span>
                        </button>
                        <button className="st-btn st-btn-danger py-2.5 text-sm" disabled={!ytRunning || ytBusy} onClick={stopYoutube}>
                          <Icon n="stop" size={15} />หยุดดึงแชท
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500 flex items-start gap-1.5"><Icon n="bolt" size={13} className="mt-0.5 shrink-0 text-amber-300" />ทิป: ใช้คลิป VOD ที่มี Chat Replay ทดสอบระบบได้โดยไม่ต้องไลฟ์จริง</p>
                    </div>
                  </SectionCard>

                  <SectionCard icon="chat" title="ส่งข้อความเข้า Overlay" accent="#22d3ee"
                    actions={(detected || detectedGender) && (
                      <span className="flex items-center gap-2 flex-wrap justify-end">
                        {detected && (
                          <span className="st-badge bg-cyan-400/10 border border-cyan-400/40 text-cyan-300">
                            ภาษา: {detected === "th" ? "ไทย 🇹🇭" : detected === "en" ? "อังกฤษ 🇬🇧" : "ผสม 🌐"}
                          </span>
                        )}
                        {detectedGender && f?.tts?.gender_detection?.enabled && (
                          <span className="st-badge bg-fuchsia-400/10 border border-fuchsia-400/40 text-fuchsia-300">
                            เสียง: {detectedGender === "male" ? "ชาย 👨" : "หญิง 👩"}
                          </span>
                        )}
                      </span>
                    )}>
                    <div className="space-y-3">
                      <textarea className="st-input resize-none h-24" placeholder="พิมพ์ข้อความที่ต้องการให้อ่าน..." value={text} onChange={(e) => setText(e.target.value)} aria-label="ข้อความทดสอบ" />
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-slate-300 shrink-0">จำลองบทบาท</span>
                        <div className="flex-1">
                          <Select value={role} onChange={setRole} ariaLabel="เลือกบทบาท">
                            <option value="normal">👤 Normal — ผู้ชมทั่วไป</option>
                            <option value="member">⭐ Member — สมาชิก</option>
                            <option value="mod">🛡️ Mod — ผู้ดูแล</option>
                            <option value="superchat">👑 Super Chat — โดเนท</option>
                          </Select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <button className="st-btn st-btn-ghost py-2.5 text-sm" disabled={busyTest || !health.ok} onClick={testVoice}>
                          {busyTest ? <span className="st-spin inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full" /> : <Icon n="headphones" size={15} />}ทดสอบเสียง
                        </button>
                        <button className="st-btn st-btn-primary py-2.5 text-sm" disabled={busySend || !health.ok} onClick={sendOverlay}>
                          <span className="flex items-center gap-2">{busySend ? <span className="st-spin inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full" /> : <Icon n="bolt" size={15} />}ส่งเข้าคิว</span>
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500">เสียงทดสอบจะเล่นในแถบด้านขวา • เสียงที่ส่งเข้าคิวจะออกที่ Overlay/OBS</p>
                    </div>
                  </SectionCard>
                </div>

                <SectionCard icon="pads" title="ซาวด์บอร์ดด่วน" accent="#e879f9"
                  actions={<button className="st-btn st-btn-ghost px-3 py-1.5 text-xs" onClick={() => setView("soundboard")}>จัดการทั้งหมด<Icon n="chevron" size={13} className="-rotate-90" /></button>}>
                  {sfxList.length === 0 ? (
                    <EmptyState icon="pads" text="ยังไม่มี SFX — ไปที่หน้าซาวด์บอร์ดเพื่ออัปโหลดเสียงแรก" />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {visibleSfx.slice(0, 8).map((s) => {
                        const hue = hueFor(s.category);
                        return (
                          <button key={s.id} onClick={() => playSfx(s)}
                            className={`st-btn px-4 py-2.5 text-sm ${pingPad === s.id ? "st-pad-ping" : ""}`}
                            style={{ background: `${hue}1a`, color: hue, border: `1px solid ${hue}55` }}>
                            <Icon n="play" size={14} />{s.name}
                            {s.hotkey && <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 font-disp">{s.hotkey}</kbd>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </SectionCard>
              </div>
            )}

            {/* ================= VIEW: SOUNDBOARD ================= */}
            {view === "soundboard" && (
              <div className="space-y-5 st-in" key="soundboard">
                <SectionCard icon="pads" title={`คลังเสียงเอฟเฟกต์ (${sfxList.length})`} accent="#e879f9"
                  actions={
                    <div className="flex items-center gap-2">
                      <button className={`st-btn px-3 py-2 text-xs ${selectMode ? "st-btn-warn" : "st-btn-ghost"}`} onClick={() => { setSelectMode((v) => !v); setSelected(new Set()); }}>
                        <Icon n="check" size={14} />{selectMode ? "ออกจากโหมดเลือก" : "โหมดเลือก"}
                      </button>
                      <button className="st-btn st-btn-primary px-3.5 py-2 text-xs" onClick={openUpload} disabled={!health.ok}>
                        <span className="flex items-center gap-1.5"><Icon n="upload" size={14} />อัปโหลด SFX</span>
                      </button>
                    </div>
                  }>
                  <div className="space-y-3 mb-4">
                    <div className="flex flex-wrap gap-3">
                      <div className="relative flex-1 min-w-[200px]">
                        <Icon n="search" size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input className="st-input pl-9" placeholder="ค้นหาชื่อ หรือปุ่มลัด..." value={sfxQ} onChange={(e) => setSfxQ(e.target.value)} aria-label="ค้นหา SFX" />
                        {sfxQ && <button className="st-icon-btn absolute right-1.5 top-1/2 -translate-y-1/2 !w-7 !h-7" onClick={() => setSfxQ("")} aria-label="ล้างคำค้นหา"><Icon n="x" size={13} /></button>}
                      </div>
                      <div className="w-44">
                        <Select value={sfxSort} onChange={setSfxSort} ariaLabel="จัดเรียง">
                          <option value="custom">↕ ลำดับของฉัน (ลากได้)</option>
                          <option value="name">ก-ฮ ตามชื่อ</option>
                          <option value="volume">ความดังมาก → น้อย</option>
                        </Select>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button className={`st-chip ${sfxCat === "all" ? "active" : ""}`} onClick={() => setSfxCat("all")}>ทั้งหมด</button>
                      {categories.map((c) => (
                        <button key={c} className={`st-chip ${sfxCat === c ? "active" : ""}`} onClick={() => setSfxCat(c)}>
                          <span className="w-2 h-2 rounded-full" style={{ background: hueFor(c) }} />{c}
                        </button>
                      ))}
                      <span className="mx-1 text-slate-600">•</span>
                      {savedViews.map((v) => (
                        <span key={v.id} className="st-chip group">
                          <button onClick={() => applyView(v)} className="flex items-center gap-1"><Icon n="eye" size={12} />{v.name}</button>
                          <button onClick={() => deleteView(v.id)} className="text-slate-500 hover:text-rose-300" aria-label={`ลบมุมมอง ${v.name}`}><Icon n="x" size={11} /></button>
                        </span>
                      ))}
                      {viewFormOpen ? (
                        <span className="flex items-center gap-1.5">
                          <input className="st-input !py-1 !px-2 !w-32 text-xs" placeholder="ชื่อมุมมอง" value={viewName} onChange={(e) => setViewName(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") saveView(); if (e.key === "Escape") setViewFormOpen(false); }} autoFocus />
                          <button className="st-icon-btn !w-7 !h-7 text-emerald-300" onClick={saveView} aria-label="บันทึกมุมมอง"><Icon n="check" size={14} /></button>
                        </span>
                      ) : (
                        <button className="st-chip" onClick={() => setViewFormOpen(true)}><Icon n="plus" size={12} />บันทึกมุมมอง</button>
                      )}
                    </div>
                    {canReorder && <p className="text-[11px] text-slate-500 flex items-center gap-1.5"><Icon n="grip" size={13} />ลากการ์ดเพื่อจัดลำดับ • ปุ่มลัดกดใช้ได้ทุกหน้า (ยกเว้นตอนพิมพ์)</p>}
                  </div>

                  {selectMode && (
                    <div className="flex flex-wrap items-center gap-2 mb-4 p-3 rounded-xl bg-amber-400/10 border border-amber-400/30 st-in">
                      <span className="text-sm font-bold text-amber-200">เลือกแล้ว {selected.size} รายการ</span>
                      <div className="ml-auto flex gap-2">
                        <button className="st-btn st-btn-ghost px-3 py-1.5 text-xs" onClick={() => setSelected(new Set(visibleSfx.map((s) => s.id)))}>เลือกทั้งหมดที่แสดง</button>
                        <button className="st-btn st-btn-ghost px-3 py-1.5 text-xs" onClick={() => setSelected(new Set())}>ล้างการเลือก</button>
                        <button className="st-btn st-btn-danger px-3 py-1.5 text-xs" disabled={selected.size === 0}
                          onClick={() => deleteSfxFlow(sfxList.filter((s) => selected.has(s.id)))}>
                          <Icon n="trash" size={13} />ลบที่เลือก
                        </button>
                      </div>
                    </div>
                  )}

                  {visibleSfx.length === 0 ? (
                    <EmptyState icon="pads" text={sfxList.length === 0 ? "ยังไม่มีเสียงเอฟเฟกต์ — กดอัปโหลดเพื่อเพิ่มเสียงแรก (.mp3 / .wav)" : "ไม่พบรายการที่ตรงกับตัวกรอง"} />
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-3">
                      {visibleSfx.map((s, i) => {
                        const hue = hueFor(s.category);
                        const isSel = selected.has(s.id);
                        return (
                          <div key={s.id}
                            draggable={canReorder}
                            onDragStart={(e) => { if (!canReorder) return; setDragId(s.id); e.dataTransfer.effectAllowed = "move"; }}
                            onDragOver={(e) => { if (!canReorder || !dragId) return; e.preventDefault(); setOverId(s.id); }}
                            onDrop={(e) => canReorder && onDropPad(e, s.id)}
                            onDragEnd={() => { setDragId(null); setOverId(null); }}
                            className={`st-pad st-in ${overId === s.id && dragId !== s.id ? "drag-over" : ""} ${isSel ? "selected" : ""} ${pingPad === s.id ? "st-pad-ping" : ""}`}
                            style={{ background: `linear-gradient(160deg, ${hue}14, rgba(11,20,36,.9))`, borderColor: `${hue}45`, animationDelay: `${Math.min(i, 12) * 35}ms` }}>
                            <div className="p-3.5">
                              <div className="flex items-start justify-between gap-2 mb-2.5">
                                <span className="st-badge text-[10px]" style={{ background: `${hue}1c`, color: hue }}>{s.category}</span>
                                <div className="flex items-center gap-1">
                                  {s.hotkey && <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-black/35 text-slate-300 font-disp border border-white/10">{s.hotkey}</kbd>}
                                  {canReorder && <span className="text-slate-600 cursor-grab" title="ลากจัดลำดับ"><Icon n="grip" size={15} /></span>}
                                </div>
                              </div>

                              {selectMode ? (
                                <button onClick={() => toggleSelect(s.id)} aria-label={`เลือก ${s.name}`}
                                  className="w-full h-16 rounded-xl flex items-center justify-center gap-2 font-bold text-sm transition-all"
                                  style={{ background: isSel ? `${hue}30` : "rgba(148,163,184,.06)", color: isSel ? hue : "#8fa3bf", border: `1.5px dashed ${isSel ? hue : "rgba(148,163,184,.3)"}` }}>
                                  <span className={`w-5 h-5 rounded-md flex items-center justify-center border ${isSel ? "" : "border-slate-500"}`} style={isSel ? { background: hue, borderColor: hue, color: "#04101f" } : {}}>
                                    {isSel && <Icon n="check" size={13} />}
                                  </span>
                                  {isSel ? "เลือกแล้ว" : "เลือก"}
                                </button>
                              ) : (
                                <button onClick={() => playSfx(s)} disabled={!health.ok}
                                  className="w-full h-16 rounded-xl flex items-center justify-center gap-2 font-bold text-sm transition-all hover:brightness-125 disabled:opacity-40"
                                  style={{ background: `${hue}22`, color: hue, border: `1px solid ${hue}40` }}>
                                  <Icon n="play" size={18} /><span className="truncate">{s.name}</span>
                                </button>
                              )}

                              <div className="mt-2.5 flex items-center gap-2">
                                <div className="flex-1 h-1 rounded-full bg-[#16233c] overflow-hidden" title={`ความดัง ${Math.round(s.volume * 100)}%`}>
                                  <div className="h-full rounded-full" style={{ width: `${s.volume * 100}%`, background: hue }} />
                                </div>
                                <span className="text-[10px] font-disp text-slate-400">{Math.round(s.volume * 100)}%</span>
                                {!selectMode && (
                                  <>
                                    <button className="st-icon-btn !w-7 !h-7" title="ฟังบนหน้านี้" aria-label={`ฟัง ${s.name}`} onClick={() => localPreviewSfx(s)}><Icon n="headphones" size={13} /></button>
                                    <button className="st-icon-btn !w-7 !h-7" title="แก้ไข" aria-label={`แก้ไข ${s.name}`} onClick={() => openDrawer(s)}><Icon n="pencil" size={13} /></button>
                                    <button className="st-icon-btn danger !w-7 !h-7" title="ลบ (เลิกทำได้)" aria-label={`ลบ ${s.name}`} onClick={() => deleteSfxFlow([s])}><Icon n="trash" size={13} /></button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-500 mt-4 flex items-center gap-1.5"><Icon n="headphones" size={13} />ปุ่มเล่น = ส่งเสียงไป Overlay/OBS • ไอคอนหูฟัง = ฟังบนหน้านี้เพื่อตรวจสอบไฟล์</p>
                </SectionCard>
              </div>
            )}

            {/* ================= VIEW: VOICE ================= */}
            {view === "voice" && (
              <div className="space-y-6 st-in" key="voice">
                <div className="grid lg:grid-cols-2 gap-6">
                  <SectionCard icon="mic" title="เครื่องยนต์อ่านเสียง" accent="#22d3ee"
                    actions={<div className="flex items-center gap-2"><span className="text-xs text-slate-400">{f?.tts?.enabled ? "เปิด" : "ปิด"}</span><Switch on={!!f?.tts?.enabled} disabled={disabled} onChange={(v) => toggleFeature("tts", v)} label="เปิดปิด TTS" /></div>}>
                    <div className={`space-y-5 ${!f?.tts?.enabled ? "opacity-50 pointer-events-none" : ""}`}>
                      <Slider label="ความเร็วอ่าน" value={f?.tts?.rate ?? 1} min={0.5} max={2} step={0.05} disabled={disabled}
                        format={(v) => `${v.toFixed(2)}x`} onChange={(v) => patchFeature("tts", "rate", v)} />
                      <Slider label="ระดับเสียง" value={f?.tts?.volume ?? 1} min={0} max={1} step={0.05} disabled={disabled} accent="#e879f9"
                        format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => patchFeature("tts", "volume", v)} />
                      <p className="text-[11px] text-slate-500">ค่ามีผลทันทีกับข้อความถัดไป • Provider ปัจจุบัน: <span className="text-cyan-300 font-disp">edge-tts</span> (300+ เสียง)</p>
                    </div>
                  </SectionCard>

                  <SectionCard icon="bolt" title="สลับภาษาอัตโนมัติ" accent="#a3e635"
                    actions={<Switch on={!!f?.tts?.auto_language?.enabled} disabled={disabled} onChange={(v) => patchFeature("tts", "auto_language", { ...f?.tts?.auto_language, enabled: v })} label="สลับภาษาอัตโนมัติ" />}>
                    {f?.tts?.auto_language?.enabled ? (
                      <div className="space-y-4">
                        <div>
                          <label className="text-xs font-semibold text-lime-300 block mb-1.5">🇹🇭 เสียงภาษาไทย</label>
                          <Select value={f.tts.auto_language.voice_th || "th-TH-NiwatNeural"} disabled={disabled} ariaLabel="เสียงภาษาไทย"
                            onChange={(v) => patchFeature("tts", "auto_language", { ...f.tts?.auto_language, enabled: true, voice_th: v })}>
                            {thaiVoices.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                          </Select>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-sky-300 block mb-1.5">🇬🇧 เสียงภาษาอังกฤษ</label>
                          <Select value={f.tts.auto_language.voice_en || "en-US-ChristopherNeural"} disabled={disabled} ariaLabel="เสียงภาษาอังกฤษ"
                            onChange={(v) => patchFeature("tts", "auto_language", { ...f.tts?.auto_language, enabled: true, voice_en: v })}>
                            {englishVoices.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                          </Select>
                        </div>
                        <p className="text-[11px] text-slate-500">ระบบตรวจภาษาแต่ละข้อความ แล้วเลือกเสียงให้อัตโนมัติ (ข้อความผสมใช้เสียงไทย)</p>
                      </div>
                    ) : <EmptyState icon="bolt" text="ปิดอยู่ — เปิดเพื่อสลับเสียงไทย/อังกฤษตามภาษาของแชท" /> }
                  </SectionCard>
                </div>

                {/* Gender by ending words */}
                <SectionCard icon="user" title="เสียงตามคำลงท้าย ชาย / หญิง" accent="#e879f9"
                  actions={<Switch on={!!f?.tts?.gender_detection?.enabled} disabled={disabled} onChange={(v) => patchFeature("tts", "gender_detection", {
                  enabled: v,
                  male_voice: f?.tts?.gender_detection?.male_voice || "th-TH-NiwatNeural",
                  female_voice: f?.tts?.gender_detection?.female_voice || "th-TH-PremwadeeNeural",
                })} label="เสียงตามคำลงท้าย" />}>
                  {f?.tts?.gender_detection?.enabled ? (
                    <div className="space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-semibold text-sky-300 block mb-1.5">👨 เสียงชาย (ครับ / คับ / คัฟ)</label>
                          <Select value={f.tts.gender_detection?.male_voice || "th-TH-NiwatNeural"} disabled={disabled} ariaLabel="เสียงชาย"
                            onChange={(v) => patchFeature("tts", "gender_detection", { ...f.tts?.gender_detection, enabled: true, male_voice: v })}>
                            {thaiVoices.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                          </Select>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-fuchsia-300 block mb-1.5">👩 เสียงหญิง (ค่ะ / คะ / จ้า)</label>
                          <Select value={f.tts.gender_detection?.female_voice || "th-TH-PremwadeeNeural"} disabled={disabled} ariaLabel="เสียงหญิง"
                            onChange={(v) => patchFeature("tts", "gender_detection", { ...f.tts?.gender_detection, enabled: true, female_voice: v })}>
                            {thaiVoices.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                          </Select>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        ตรวจจับจากคำเช่น ครับ คับ คัฟ คร๊าบ / ค่ะ คะ ค๊ะ ค่า จ้า จ้ะ โดยไม่จำเป็นต้องอยู่ท้ายประโยค •
                        ถ้ามีทั้งสองเพศในข้อความเดียว ใช้คำที่อยู่ท้ายสุดตัดสิน •
                        ไม่พบคำเหล่านี้จะใช้เสียงตามการตั้งค่าอื่น • กันคำปลอมเช่น "คะแนน" "บังคับ" อัตโนมัติ
                      </p>
                    </div>
                  ) : <EmptyState icon="user" text="ปิดอยู่ — เปิดเพื่อให้ข้อความที่มี ครับ/ค่ะ ใช้เสียงชาย/หญิงอัตโนมัติ" />}
                </SectionCard>

                <SectionCard icon="crown" title="เสียงแยกตามบทบาท" accent="#fbbf24"
                  actions={<Switch on={!!f?.tts?.voice_per_role?.enabled} disabled={disabled} onChange={(v) => patchFeature("tts", "voice_per_role", { ...f?.tts?.voice_per_role, enabled: v })} label="เสียงแยกตามบทบาท" />}>
                  {f?.tts?.voice_per_role?.enabled ? (
                    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                      {([
                        { key: "superchat", label: "Super Chat", icon: "crown", hue: "#fbbf24" },
                        { key: "member", label: "Member", icon: "star", hue: "#34d399" },
                        { key: "mod", label: "Mod", icon: "shield", hue: "#38bdf8" },
                        { key: "normal", label: "Normal", icon: "user", hue: "#818cf8" },
                      ] as const).map((r) => (
                        <div key={r.key} className="p-3.5 rounded-xl border" style={{ background: `${r.hue}0d`, borderColor: `${r.hue}35` }}>
                          <label className="flex items-center gap-1.5 text-xs font-bold mb-2" style={{ color: r.hue }}><Icon n={r.icon} size={13} />{r.label}</label>
                          <Select value={(f.tts?.voice_per_role as any)?.[r.key] || "th-TH-NiwatNeural"} disabled={disabled} ariaLabel={`เสียง ${r.label}`}
                            onChange={(v) => patchFeature("tts", "voice_per_role", { ...f.tts?.voice_per_role, enabled: true, [r.key]: v })}>
                            {thaiVoices.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                          </Select>
                        </div>
                      ))}
                    </div>
                  ) : <EmptyState icon="crown" text="ปิดอยู่ — เปิดเพื่อให้ Super Chat / Member / Mod ใช้เสียงคนละตัวกับแชททั่วไป" />}
                </SectionCard>

                <SectionCard icon="wave" title={`คลังเสียงทั้งหมด (${voices.length})`} accent="#818cf8">
                  <div className="flex flex-wrap gap-3 mb-4">
                    <div className="relative flex-1 min-w-[200px]">
                      <Icon n="search" size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input className="st-input pl-9" placeholder="ค้นหาชื่อเสียง / รหัส / ภาษา..." value={vQ} onChange={(e) => { setVQ(e.target.value); setVLimit(24); }} aria-label="ค้นหาเสียง" />
                    </div>
                    <div className="flex gap-2">
                      {[["all", "ทั้งหมด"], ["th", "🇹🇭 ไทย"], ["en", "🇬🇧 อังกฤษ"], ["other", "🌐 อื่นๆ"]].map(([k, l]) => (
                        <button key={k} className={`st-chip ${vLang === k ? "active" : ""}`} onClick={() => { setVLang(k); setVLimit(24); }}>{l}</button>
                      ))}
                    </div>
                  </div>
                  {voicesLoading ? (
                    <div className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-12 rounded-xl bg-slate-400/10 animate-pulse" />)}</div>
                  ) : filteredVoices.length === 0 ? (
                    <EmptyState icon="wave" text="ไม่พบเสียงที่ตรงกับคำค้นหา" />
                  ) : (
                    <>
                      <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                        {filteredVoices.slice(0, vLimit).map((v) => {
                          const isPv = preview?.id === v.id;
                          return (
                            <div key={v.id} className="flex items-center gap-3 p-2.5 rounded-xl border border-transparent hover:border-[rgba(148,163,184,.2)] hover:bg-slate-400/5 transition-all">
                              <button onClick={() => previewVoice(v)} disabled={!health.ok} aria-label={`ฟังตัวอย่าง ${v.name}`}
                                className="st-icon-btn !w-9 !h-9 shrink-0"
                                style={isPv ? { background: "rgba(34,211,238,.15)", color: "#22d3ee", borderColor: "rgba(34,211,238,.4)" } : {}}>
                                {isPv && preview.phase === "loading"
                                  ? <span className="st-spin inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                                  : isPv ? <Icon n="stop" size={15} /> : <Icon n="play" size={15} />}
                              </button>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold truncate">{v.name}</p>
                                <p className="text-[10.5px] text-slate-500 font-disp truncate">{v.id}</p>
                              </div>
                              {isPv && preview.phase === "playing" && <EqBars />}
                              <span className="st-badge bg-slate-400/10 border border-slate-400/20 text-slate-400 text-[10px] shrink-0">{v.language}</span>
                              <span className="st-badge bg-slate-400/10 border border-slate-400/20 text-slate-400 text-[10px] shrink-0 hidden sm:inline-flex">{v.gender}</span>
                            </div>
                          );
                        })}
                      </div>
                      {filteredVoices.length > vLimit && (
                        <button className="st-btn st-btn-ghost w-full mt-3 py-2 text-xs" onClick={() => setVLimit((n) => n + 24)}>
                          แสดงเพิ่ม ({filteredVoices.length - vLimit} เสียงที่เหลือ)
                        </button>
                      )}
                      <p className="text-[11px] text-slate-500 mt-3">หมายเหตุ: ถ้าเปิด “สลับภาษาอัตโนมัติ” “เสียงตามคำลงท้าย” หรือ “เสียงตามบทบาท” ไว้ ผลทดสอบจะใช้เสียงตามการตั้งค่านั้น</p>
                    </>
                  )}
                </SectionCard>
              </div>
            )}

            {/* ================= VIEW: SETTINGS ================= */}
            {view === "settings" && (
              <div className="space-y-6 st-in" key="settings">
                <div className="grid lg:grid-cols-2 gap-6">
                  <SectionCard icon="chat" title="ระบบคิว" accent="#e879f9"
                    actions={<Switch on={!!f?.queue?.enabled} disabled={disabled} onChange={(v) => toggleFeature("queue", v)} label="เปิดปิดคิว" />}>
                    <div className={`space-y-5 ${!f?.queue?.enabled ? "opacity-50 pointer-events-none" : ""}`}>
                      <Slider label="ขนาดคิวสูงสุด" value={f?.queue?.max_size ?? 10} min={5} max={50} step={1} disabled={disabled}
                        format={(v) => `${v} ข้อความ`} onChange={(v) => patchFeature("queue", "max_size", v)} />
                      <Slider label="Cooldown ต่อคน" value={f?.queue?.cooldown_sec ?? 8} min={0} max={30} step={0.5} disabled={disabled} accent="#fbbf24"
                        format={(v) => `${v} วิ`} onChange={(v) => patchFeature("queue", "cooldown_sec", v)} />
                      <Slider label="หน้าต่างกันข้อความซ้ำ" value={f?.queue?.dedupe_window_sec ?? 30} min={0} max={120} step={5} disabled={disabled} accent="#38bdf8"
                        format={(v) => `${v} วิ`} onChange={(v) => patchFeature("queue", "dedupe_window_sec", v)} />
                      <Slider label="Burst สูงสุดติดกัน" value={f?.queue?.burst_max ?? 4} min={1} max={10} step={1} disabled={disabled} accent="#a3e635"
                        format={(v) => `${v} ข้อความ`} onChange={(v) => patchFeature("queue", "burst_max", v)} />
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-semibold text-slate-300">เล่นอัตโนมัติเมื่อมีข้อความเข้าคิว</span>
                        <Switch on={!!f?.queue?.auto_play} disabled={disabled} onChange={(v) => patchFeature("queue", "auto_play", v)} label="เล่นอัตโนมัติ" />
                      </div>
                    </div>
                  </SectionCard>

                  <SectionCard icon="filter" title="ตัวกรองข้อความ" accent="#34d399">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-300">ข้ามข้อความที่มีลิงก์</span>
                        <Switch on={!!f?.filters?.skip_links} disabled={disabled} onChange={(v) => patchFeature("filters", "skip_links", v)} label="ข้ามลิงก์" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-300">ลบ Emoji ก่อนอ่าน</span>
                        <Switch on={!!f?.filters?.strip_emoji} disabled={disabled} onChange={(v) => patchFeature("filters", "strip_emoji", v)} label="ลบอีโมจิ" />
                      </div>
                      <Slider label="ความยาวสูงสุดที่อ่าน" value={f?.filters?.max_length ?? 120} min={40} max={300} step={10} disabled={disabled} accent="#34d399"
                        format={(v) => `${v} ตัวอักษร`} onChange={(v) => patchFeature("filters", "max_length", v)} />
                      <div>
                        <label className="text-xs font-semibold text-slate-300 block mb-2">คำต้องห้าม (ข้ามทั้งข้อความ)</label>
                        <div className="flex gap-2">
                          <input className="st-input" placeholder="พิมพ์คำแล้วกด Enter" value={badWord} disabled={disabled}
                            onChange={(e) => setBadWord(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addBadWord(); } }} />
                          <button className="st-btn st-btn-ghost px-3" onClick={addBadWord} disabled={disabled || !badWord.trim()} aria-label="เพิ่มคำ"><Icon n="plus" size={16} /></button>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2.5">
                          {(f?.filters?.bad_words ?? []).length === 0 && <span className="text-[11px] text-slate-500">ยังไม่มีคำต้องห้าม</span>}
                          {(f?.filters?.bad_words ?? []).map((w) => (
                            <span key={w} className="st-chip !cursor-default" style={{ borderColor: "rgba(251,113,133,.35)", color: "#fda4af" }}>
                              {w}
                              <button onClick={() => removeBadWord(w)} className="hover:text-rose-200" aria-label={`ลบคำ ${w}`}><Icon n="x" size={11} /></button>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </SectionCard>
                </div>

                <SectionCard icon="save" title={`พรีเซ็ต (${Object.keys(presets).length})`} accent="#22d3ee">
                  <div className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 mb-5">
                    <input className="st-input" placeholder="ชื่อพรีเซ็ต เช่น โหมดไลฟ์เกม" value={pName} onChange={(e) => setPName(e.target.value)} disabled={!health.ok}
                      onKeyDown={(e) => { if (e.key === "Enter") savePreset(); }} />
                    <input className="st-input" placeholder="คำอธิบาย (ไม่บังคับ)" value={pDesc} onChange={(e) => setPDesc(e.target.value)} disabled={!health.ok} />
                    <button className="st-btn st-btn-primary px-4 py-2.5 text-sm" onClick={savePreset} disabled={!health.ok || !pName.trim()}>
                      <span className="flex items-center gap-2"><Icon n="save" size={15} />บันทึกค่าปัจจุบัน</span>
                    </button>
                  </div>
                  {Object.keys(presets).length === 0 ? (
                    <EmptyState icon="save" text="ยังไม่มีพรีเซ็ต — ตั้งค่าทุกอย่างให้พอดีกับไลฟ์ แล้วกดบันทึกไว้ใช้ครั้งต่อไป" />
                  ) : (
                    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                      {Object.entries(presets).map(([id, p]) => (
                        <div key={id} className={`p-4 rounded-xl border transition-all ${activePreset === id ? "border-cyan-400/60 bg-cyan-400/10" : "border-[rgba(148,163,184,.15)] bg-slate-400/5 hover:border-cyan-400/40"}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-sm truncate flex items-center gap-1.5">
                                {activePreset === id && <span className="st-dot" style={{ background: "#22d3ee" }} />}{p.name}
                              </p>
                              {p.description && <p className="text-[11px] text-slate-400 truncate mt-0.5">{p.description}</p>}
                              {p.created_at && <p className="text-[10px] text-slate-500 font-disp mt-1">{new Date(p.created_at).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" })}</p>}
                            </div>
                            <button className="st-icon-btn danger !w-7 !h-7 shrink-0" onClick={() => deletePreset(id, p.name)} aria-label={`ลบพรีเซ็ต ${p.name}`}><Icon n="trash" size={13} /></button>
                          </div>
                          <button className="st-btn st-btn-ghost w-full mt-3 py-2 text-xs" onClick={() => loadPreset(id, p.name)} disabled={!health.ok}>
                            <Icon n="folder" size={13} />โหลดพรีเซ็ตนี้
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionCard>

                <SectionCard icon="eye" title="Overlay สำหรับ OBS" accent="#818cf8">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <a href="/studio" className="st-card st-card-hover p-4 flex items-center gap-3 no-underline">
                      <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-fuchsia-400/15 text-fuchsia-300"><Icon n="sliders" size={18} /></span>
                      <div><p className="font-bold text-sm">Overlay Studio</p><p className="text-[11px] text-slate-400">ปรับมาสคอต ตำแหน่ง แอนิเมชัน</p></div>
                      <Icon n="chevron" size={15} className="ml-auto -rotate-90 text-slate-500" />
                    </a>
                    <a href="/overlay" target="_blank" rel="noopener noreferrer" className="st-card st-card-hover p-4 flex items-center gap-3 no-underline">
                      <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-cyan-400/15 text-cyan-300"><Icon n="external" size={18} /></span>
                      <div><p className="font-bold text-sm">เปิดหน้า Overlay</p><p className="text-[11px] text-slate-400">ใช้ URL นี้เป็น Browser Source ใน OBS</p></div>
                      <Icon n="chevron" size={15} className="ml-auto -rotate-90 text-slate-500" />
                    </a>
                  </div>
                </SectionCard>
              </div>
            )}

            <footer className="text-center text-[11px] text-slate-500 pt-2 pb-4">
              <span className="font-disp font-bold st-grad-text">Streamy Tool</span> v{VERSION} — สร้างโดย{" "}
              <a className="text-slate-400 hover:text-cyan-300" href="https://youtube.com/@TonLikeIT" target="_blank" rel="noopener noreferrer">TonLikeIT</a>{" • "}
              <a className="text-slate-400 hover:text-cyan-300" href="https://github.com/tontheonelove" target="_blank" rel="noopener noreferrer">GitHub</a>
            </footer>
          </div>

          {/* ================= RIGHT RAIL ================= */}
          <div className="space-y-5 xl:sticky xl:top-[84px]">
            <SectionCard icon="activity" title="มอนิเตอร์สด" accent="#22d3ee"
              actions={playing ? <EqBars /> : <span className="st-badge bg-slate-400/10 border border-slate-400/20 text-slate-400">IDLE</span>}>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-300">ความคืบหน้าเสียง</span>
                    <span className="font-disp text-cyan-300">{queue?.progress ?? 0}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#16233c] overflow-hidden">
                    <div className="st-progress h-full rounded-full" style={{ width: `${queue?.progress ?? 0}%` }} />
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[rgba(7,13,26,.6)] border border-[rgba(148,163,184,.12)]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-1">กำลังอ่าน</p>
                  <p className="text-sm text-slate-200 st-clamp2 min-h-[20px]" title={queue?.current_text ?? ""}>{queue?.current_text || "—"}</p>
                </div>
                <div className="p-3 rounded-xl bg-[rgba(7,13,26,.6)] border border-[rgba(148,163,184,.12)]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-300 mb-1">คิวถัดไป • รอ {queueCount}/{queueMax}</p>
                  <p className="text-sm text-slate-200 truncate min-h-[20px]" title={queue?.next_up ?? ""}>{queue?.next_up || "ว่าง"}</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button className="st-btn st-btn-warn py-2.5 text-xs" disabled={!playing} onClick={skipQueue}><Icon n="skip" size={14} />ข้าม</button>
                  <button className="st-btn st-btn-danger py-2.5 text-xs" disabled={queueCount === 0 && !playing} onClick={clearQueue}><Icon n="trash" size={14} />ล้างคิว</button>
                </div>
              </div>
            </SectionCard>

            {lastAudio && (
              <SectionCard icon="headphones" title="เสียงทดสอบล่าสุด" accent="#34d399" className="st-in">
                <p className="text-[11px] text-slate-400 mb-2">{lastAudio.label}</p>
                <audio controls src={lastAudio.url} autoPlay className="w-full h-10" />
              </SectionCard>
            )}

            <SectionCard icon="clock" title="บันทึกกิจกรรม" accent="#818cf8"
              actions={activity.length > 0 && <button className="st-icon-btn !w-7 !h-7" onClick={() => setActivity([])} aria-label="ล้างกิจกรรม" title="ล้าง"><Icon n="x" size={13} /></button>}>
              {activity.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-3">ยังไม่มีกิจกรรมในเซสชันนี้</p>
              ) : (
                <div className="space-y-1 max-h-[300px] overflow-y-auto pr-1">
                  {activity.map((a) => (
                    <div key={a.id} className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-400/5 transition-colors">
                      <span className="mt-0.5 shrink-0" style={{ color: a.tone }}><Icon n={a.icon} size={14} /></span>
                      <p className="text-xs text-slate-300 flex-1 leading-snug">{a.msg}</p>
                      <span className="text-[10px] font-disp text-slate-500 shrink-0">{a.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
        </main>
      </div>

      {/* ================= DRAWER: Edit SFX ================= */}
      {drawerSfx && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="แก้ไข SFX">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDrawerSfx(null)} />
          <div className="st-drawer absolute right-0 inset-y-0 w-full max-w-sm bg-[#0a1322] border-l border-[rgba(148,163,184,.15)] p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-disp text-lg font-bold flex items-center gap-2"><Icon n="pencil" size={18} className="text-cyan-300" />แก้ไข SFX</h3>
              <button className="st-icon-btn" onClick={() => setDrawerSfx(null)} aria-label="ปิด"><Icon n="x" size={16} /></button>
            </div>
            <div className="space-y-5">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5" htmlFor="d-name">ชื่อ</label>
                <input id="d-name" className="st-input" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} autoFocus />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">ปุ่มลัด</label>
                <div className="flex gap-2">
                  <div className="st-input flex items-center justify-between !py-2 flex-1">
                    {draft.hotkey
                      ? <kbd className="font-disp text-cyan-300 text-sm">{draft.hotkey}</kbd>
                      : <span className="text-slate-500 text-sm">ยังไม่ได้ตั้ง</span>}
                    {draft.hotkey && <button className="st-icon-btn !w-6 !h-6" onClick={() => setDraft((d) => ({ ...d, hotkey: "" }))} aria-label="ล้างปุ่มลัด"><Icon n="x" size={12} /></button>}
                  </div>
                  <button className={`st-btn px-3 text-xs ${capturing === "drawer" ? "st-btn-warn" : "st-btn-ghost"}`} onClick={() => setCapturing(capturing === "drawer" ? null : "drawer")}>
                    <Icon n="keyboard" size={14} />{capturing === "drawer" ? "กดคีย์เลย..." : "ตั้งคีย์"}
                  </button>
                </div>
                <p className="text-[10.5px] text-slate-500 mt-1.5">แนะนำ: Ctrl+Alt+ตัวเลข หรือ F7-F9 • เลี่ยง Ctrl+ตัวเลขเดี่ยว เพราะ browser จองไว้สลับแท็บ</p>
              </div>
              <Slider label="ความดัง" value={draft.volume} min={0} max={1} step={0.05} accent={hueFor(drawerSfx.category)}
                format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => setDraft((d) => ({ ...d, volume: v }))} />
              <div className="p-3 rounded-xl bg-slate-400/5 border border-[rgba(148,163,184,.12)] text-[11px] text-slate-400 space-y-1">
                <p>หมวด: <span style={{ color: hueFor(drawerSfx.category) }} className="font-bold">{drawerSfx.category}</span></p>
                <p className="font-disp truncate">ไฟล์: {drawerSfx.filename}</p>
              </div>
              <button className="st-btn st-btn-ghost w-full py-2.5 text-sm" onClick={() => localPreviewSfx({ ...drawerSfx, volume: draft.volume })}>
                <Icon n="headphones" size={15} />ฟังตัวอย่างบนหน้านี้
              </button>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button className="st-btn st-btn-danger py-2.5 text-sm" onClick={() => { const s = drawerSfx; setDrawerSfx(null); deleteSfxFlow([s]); }}><Icon n="trash" size={14} />ลบ</button>
                <button className="st-btn st-btn-primary py-2.5 text-sm" onClick={saveDrawer}><span className="flex items-center gap-1.5"><Icon n="check" size={15} />บันทึก</span></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: Upload SFX ================= */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="อัปโหลด SFX">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !upBusy && setUploadOpen(false)} />
          <div className="st-modal relative st-card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-disp text-lg font-bold flex items-center gap-2"><Icon n="upload" size={18} className="text-fuchsia-300" />อัปโหลด SFX ใหม่</h3>
              <button className="st-icon-btn" onClick={() => setUploadOpen(false)} aria-label="ปิด" disabled={upBusy}><Icon n="x" size={16} /></button>
            </div>
            <div className="space-y-4">
              <div
                className={`rounded-xl border-2 border-dashed p-5 text-center cursor-pointer transition-all ${dragFileOver ? "border-cyan-400 bg-cyan-400/10" : upFile ? "border-emerald-400/50 bg-emerald-400/5" : "border-slate-500/40 hover:border-cyan-400/50"}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragFileOver(true); }}
                onDragLeave={() => setDragFileOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragFileOver(false); const file = e.dataTransfer.files?.[0]; if (file) setUpFile(file); if (file && !upName) setUpName(file.name.replace(/\.[^.]+$/, "")); }}>
                <input ref={fileInputRef} type="file" accept=".mp3,.wav,.ogg,.m4a,audio/*" className="hidden"
                  onChange={(e) => { const file = e.target.files?.[0] ?? null; setUpFile(file); if (file && !upName) setUpName(file.name.replace(/\.[^.]+$/, "")); }} />
                {upFile ? (
                  <div className="text-sm"><p className="font-bold text-emerald-300 flex items-center justify-center gap-2"><Icon n="check" size={16} />{upFile.name}</p><p className="text-[11px] text-slate-400 mt-1 font-disp">{(upFile.size / 1024 / 1024).toFixed(2)} MB • คลิกเพื่อเปลี่ยนไฟล์</p></div>
                ) : (
                  <div className="text-sm text-slate-400"><Icon n="upload" size={26} className="mx-auto mb-2 text-slate-500" /><p>ลากไฟล์มาวาง หรือคลิกเพื่อเลือก</p><p className="text-[11px] text-slate-500 mt-1">.mp3 / .wav / .ogg</p></div>
                )}
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5" htmlFor="u-name">ชื่อปุ่ม</label>
                <input id="u-name" className="st-input" placeholder="เช่น Airhorn, ปรบมือ, ตลก" value={upName} onChange={(e) => setUpName(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">ปุ่มลัด (ไม่บังคับ)</label>
                <div className="flex gap-2">
                  <div className="st-input flex items-center justify-between !py-2 flex-1">
                    {upHotkey ? <kbd className="font-disp text-cyan-300 text-sm">{upHotkey}</kbd> : <span className="text-slate-500 text-sm">ยังไม่ได้ตั้ง</span>}
                    {upHotkey && <button className="st-icon-btn !w-6 !h-6" onClick={() => setUpHotkey("")} aria-label="ล้างปุ่มลัด"><Icon n="x" size={12} /></button>}
                  </div>
                  <button className={`st-btn px-3 text-xs ${capturing === "upload" ? "st-btn-warn" : "st-btn-ghost"}`} onClick={() => setCapturing(capturing === "upload" ? null : "upload")}>
                    <Icon n="keyboard" size={14} />{capturing === "upload" ? "กดคีย์เลย..." : "ตั้งคีย์"}
                  </button>
                </div>
              </div>
              <Slider label="ความดังเริ่มต้น" value={upVolume} min={0} max={1} step={0.05} accent="#e879f9" format={(v) => `${Math.round(v * 100)}%`} onChange={setUpVolume} />
              <button className="st-btn st-btn-primary w-full py-3 text-sm" onClick={submitUpload} disabled={upBusy || !upFile || !upName.trim()}>
                <span className="flex items-center gap-2">{upBusy ? <span className="st-spin inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full" /> : <Icon n="upload" size={16} />}{upBusy ? "กำลังอัปโหลด..." : "อัปโหลดเลย"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: Confirm ================= */}
      {confirmState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmState(null)} />
          <div className="st-modal relative st-card w-full max-w-sm p-6">
            <div className="w-11 h-11 rounded-xl bg-rose-400/15 text-rose-300 flex items-center justify-center mb-4"><Icon n="alert" size={22} /></div>
            <h3 className="font-disp text-lg font-bold mb-2">{confirmState.title}</h3>
            <p className="text-sm text-slate-400 leading-relaxed">{confirmState.message}</p>
            <div className="grid grid-cols-2 gap-3 mt-5">
              <button className="st-btn st-btn-ghost py-2.5 text-sm" onClick={() => setConfirmState(null)}>ยกเลิก</button>
              <button className="st-btn st-btn-danger py-2.5 text-sm" onClick={confirmState.onConfirm}>{confirmState.confirmLabel}</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= TOASTS ================= */}
      <div className="fixed bottom-5 right-5 z-[60] space-y-2.5 w-[min(92vw,360px)]" aria-live="polite">
        {toasts.map((t) => {
          const tone = t.kind === "success" ? "#34d399" : t.kind === "error" ? "#fb7185" : t.kind === "warning" ? "#fbbf24" : "#38bdf8";
          const icon = t.kind === "success" ? "check" : t.kind === "error" ? "alert" : t.kind === "warning" ? "alert" : "bolt";
          return (
            <div key={t.id} className="st-toast st-card p-3.5 flex items-center gap-3" style={{ borderColor: `${tone}50` }}>
              <span className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${tone}1c`, color: tone }}><Icon n={icon} size={16} /></span>
              <p className="text-sm text-slate-200 flex-1 leading-snug">{t.msg}</p>
              {t.actionLabel && t.onAction && (
                <button className="st-btn px-3 py-1.5 text-xs shrink-0" style={{ background: `${tone}1c`, color: tone, border: `1px solid ${tone}50` }}
                  onClick={() => { t.onAction?.(); setToasts((x) => x.filter((y) => y.id !== t.id)); }}>
                  {t.actionLabel}
                </button>
              )}
              <button className="st-icon-btn !w-7 !h-7 shrink-0" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} aria-label="ปิดการแจ้งเตือน"><Icon n="x" size={13} /></button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- Sub components ----------------
function roleLabel(role: string) {
  return role === "superchat" ? "Super Chat" : role === "member" ? "Member" : role === "mod" ? "Mod" : "Normal";
}

function StatCard({ icon, label, value, sub, tone, children }: { icon: string; label: string; value: string; sub: string; tone: string; children?: ReactNode }) {
  return (
    <div className="st-card st-card-hover p-4 st-in">
      <div className="flex items-center gap-2 mb-2">
        <span className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${tone}1c`, color: tone }}><Icon n={icon} size={14} /></span>
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">{label}</span>
      </div>
      <p className="font-disp text-2xl font-bold leading-none" style={{ color: tone }}>{value}</p>
      <p className="text-[11px] text-slate-500 mt-1.5 truncate">{sub}</p>
      {children}
    </div>
  );
}

function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="text-center py-8 px-4">
      <span className="inline-flex w-12 h-12 rounded-2xl items-center justify-center bg-slate-400/10 text-slate-500 mb-3"><Icon n={icon} size={22} /></span>
      <p className="text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">{text}</p>
    </div>
  );
}

function SidebarContent({ view, setView, nav, health }: {
  view: ViewKey; setView: (v: ViewKey) => void;
  nav: { key: ViewKey; icon: string; label: string; badge?: string }[];
  health: { ok: boolean; ms: number | null };
}) {
  return (
    <>
      <div className="p-5 pb-4 flex items-center gap-3 border-b border-[rgba(148,163,184,.1)]">
        <Mascot size={40} />
        <div className="min-w-0">
          <p className="font-disp font-bold text-lg leading-tight st-grad-text">Streamy Tool</p>
          <p className="text-[10px] text-slate-500 font-disp">v{VERSION} • Control Room</p>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        {nav.map((n) => (
          <button key={n.key} className={`st-nav ${view === n.key ? "active" : ""}`} onClick={() => setView(n.key)}>
            <Icon n={n.icon} size={18} />
            <span className="flex-1">{n.label}</span>
            {n.badge && (
              <span className={`text-[10px] font-disp font-bold px-1.5 py-0.5 rounded-md ${n.badge === "LIVE" ? "bg-rose-400/20 text-rose-300" : "bg-slate-400/15 text-slate-400"}`}>{n.badge}</span>
            )}
          </button>
        ))}
        <div className="pt-3 mt-3 border-t border-[rgba(148,163,184,.1)] space-y-1.5">
          <a href="/bgm" className="st-nav no-underline"><Icon n="wave" size={18} /><span className="flex-1">เพลงพื้นหลัง (BGM)</span></a>
          <a href="/studio" className="st-nav no-underline"><Icon n="eye" size={18} /><span className="flex-1">Overlay Studio</span><Icon n="external" size={13} /></a>
          <a href="/overlay" target="_blank" rel="noopener noreferrer" className="st-nav no-underline"><Icon n="external" size={18} /><span className="flex-1">เปิด Overlay (OBS)</span></a>
        </div>
      </nav>
      <div className="p-4 border-t border-[rgba(148,163,184,.1)]">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="st-dot" style={{ background: health.ok ? "#34d399" : "#fb7185" }} />
          <span className="text-slate-400">{health.ok ? `API :8100 • ${health.ms ?? "–"}ms` : "API ออฟไลน์"}</span>
        </div>
        <p className="text-[10px] text-slate-600 mt-2">Made with ❤️ by TonLikeIT</p>
      </div>
    </>
  );
}
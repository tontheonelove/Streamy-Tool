// frontend/src/app/overlay/page.tsx
"use client";

// Description: OBS Overlay — มาสคอตเด้งพร้อมเสียง TTS, SFX และ BGM (loop) ในหน้าเดียว
// โหมด live = เล่นเสียง+คุมคิว, โหมด preview = แสดงภาพอย่างเดียว (เงียบ) สำหรับหน้า Studio
// BGM/TTS/SFX ใช้ Audio element แยกกัน + เก็บ ref กัน GC + retry autoplay

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_CONFIG, parseConfig, type OverlayConfig } from "@/lib/overlayConfig";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8100";
const WS_URL = API_URL.replace("http", "ws");
const ENTER_MS = 460;
const EXIT_MS = 300;
const PREVIEW_MS = 2600;

type Phase = "hidden" | "enter" | "visible" | "exit";

const CSS = `
@keyframes ov-enter-pop{0%{opacity:0;transform:scale(.3) translateY(46px)}60%{opacity:1;transform:scale(1.08) translateY(-8px)}100%{opacity:1;transform:scale(1) translateY(0)}}
@keyframes ov-enter-slide{0%{opacity:0;transform:translateX(-70px)}100%{opacity:1;transform:translateX(0)}}
@keyframes ov-enter-flip{0%{opacity:0;transform:perspective(700px) rotateY(92deg)}100%{opacity:1;transform:perspective(700px) rotateY(0)}}
@keyframes ov-enter-drop{0%{opacity:0;transform:translateY(-90px) scale(.8)}60%{opacity:1;transform:translateY(10px) scale(1.05)}100%{opacity:1;transform:translateY(0)}}
@keyframes ov-exit{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.35) translateY(34px)}}
@keyframes ov-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes ov-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}
@keyframes ov-wave{0%{opacity:0;transform:scale(.6)}35%{opacity:.9}100%{opacity:0;transform:scale(1.25)}}
@keyframes ov-eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
@keyframes ov-note{0%{opacity:0;transform:translateY(6px) scale(.7)}25%{opacity:1}100%{opacity:0;transform:translateY(-64px) scale(1.15)}}
@keyframes ov-tip{0%,100%{opacity:.55}50%{opacity:1}}
.ov-bob{animation:ov-bob 1.7s ease-in-out infinite}
.ov-eye{transform-origin:center;animation:ov-blink 4.2s infinite}
.ov-wave{transform-origin:center;animation:ov-wave 1.1s ease-out infinite}
.ov-eq-bar{transform-origin:bottom;animation:ov-eq .85s ease-in-out infinite}
.ov-note{animation:ov-note 1.9s ease-out infinite}
.ov-tip{animation:ov-tip 1.4s ease-in-out infinite}
`;

// Description: มาสคอต SVG ในตัว — หุ่นลำโพงใส่หูฟัง กระพริบตา/ปล่อยคลื่นเสียงตอนพูด
function Mascot({ speaking }: { speaking: boolean }) {
  return (
    <svg viewBox="0 0 200 200" width="100%" style={{ display: "block" }}>
      <defs>
        <linearGradient id="ovBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="55%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#e879f9" />
        </linearGradient>
        <linearGradient id="ovFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0b1220" />
          <stop offset="100%" stopColor="#101a30" />
        </linearGradient>
      </defs>
      <g opacity={speaking ? 1 : 0} style={{ transition: "opacity .2s" }}>
        <path className="ov-wave" d="M178 92 q14 18 0 36" fill="none" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" />
        <path className="ov-wave" style={{ animationDelay: ".25s" }} d="M190 84 q20 26 0 52" fill="none" stroke="#e879f9" strokeWidth="5" strokeLinecap="round" />
        <path className="ov-wave" style={{ animationDelay: ".1s" }} d="M22 92 q-14 18 0 36" fill="none" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" />
        <path className="ov-wave" style={{ animationDelay: ".35s" }} d="M10 84 q-20 26 0 52" fill="none" stroke="#e879f9" strokeWidth="5" strokeLinecap="round" />
      </g>
      <line x1="100" y1="34" x2="100" y2="52" stroke="#818cf8" strokeWidth="6" strokeLinecap="round" />
      <circle className="ov-tip" cx="100" cy="28" r="9" fill="#a3e635" />
      <path d="M40 96 a60 60 0 0 1 120 0" fill="none" stroke="#e879f9" strokeWidth="10" strokeLinecap="round" />
      <rect x="30" y="92" width="18" height="34" rx="9" fill="#e879f9" />
      <rect x="152" y="92" width="18" height="34" rx="9" fill="#e879f9" />
      <circle cx="100" cy="112" r="62" fill="url(#ovBody)" />
      <circle cx="100" cy="112" r="50" fill="url(#ovFace)" />
      <g className="ov-eye">
        <ellipse cx="80" cy="104" rx="9" ry="12" fill="#22d3ee" />
        <ellipse cx="120" cy="104" rx="9" ry="12" fill="#22d3ee" />
      </g>
      {speaking ? (
        <ellipse cx="100" cy="132" rx="12" ry="9" fill="#e879f9" />
      ) : (
        <path d="M86 130 q14 12 28 0" fill="none" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" />
      )}
      <circle cx="66" cy="124" r="6" fill="#e879f9" opacity=".5" />
      <circle cx="134" cy="124" r="6" fill="#e879f9" opacity=".5" />
    </svg>
  );
}

function EqBars() {
  return (
    <div style={{ display: "flex", gap: 5, justifyContent: "center", alignItems: "flex-end", height: 26, marginTop: 6 }}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <span key={i} className="ov-eq-bar" style={{ width: 6, height: 26, borderRadius: 3, background: i % 2 ? "#e879f9" : "#22d3ee", animationDelay: `${i * 0.09}s` }} />
      ))}
    </div>
  );
}

function Notes() {
  const items = [
    { ch: "♪", left: "8%", delay: "0s", color: "#22d3ee" },
    { ch: "♫", left: "78%", delay: ".5s", color: "#e879f9" },
    { ch: "♬", left: "44%", delay: "1s", color: "#a3e635" },
  ];
  return (
    <>
      {items.map((n, i) => (
        <span key={i} className="ov-note" style={{ position: "absolute", left: n.left, top: -6, color: n.color, fontSize: 26, animationDelay: n.delay, textShadow: `0 0 12px ${n.color}` }}>
          {n.ch}
        </span>
      ))}
    </>
  );
}

function posStyle(pos: OverlayConfig["pos"]): React.CSSProperties {
  const m = 28;
  switch (pos) {
    case "bottom-left": return { left: m, bottom: m };
    case "bottom-center": return { left: "50%", bottom: m, transform: "translateX(-50%)" };
    case "bottom-right": return { right: m, bottom: m };
    case "top-left": return { left: m, top: m };
    case "top-center": return { left: "50%", top: m, transform: "translateX(-50%)" };
    case "top-right": return { right: m, top: m };
    case "middle-left": return { left: m, top: "50%", transform: "translateY(-50%)" };
    case "middle-right": return { right: m, top: "50%", transform: "translateY(-50%)" };
    case "center": return { left: "50%", top: "50%", transform: "translate(-50%,-50%)" };
  }
}

const clampVol = (v: unknown) => Math.max(0, Math.min(1, typeof v === "number" ? v : 0.5));

export default function OverlayPage() {
  const [cfg, setCfg] = useState<OverlayConfig>(DEFAULT_CONFIG);
  const [phase, setPhase] = useState<Phase>("hidden");
  const [playing, setPlaying] = useState(false);
  const [gifOk, setGifOk] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const liveAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  const startEnter = useCallback(() => {
    clearTimers();
    setPhase("enter");
    later(() => setPhase("visible"), ENTER_MS);
  }, []);

  const startExit = useCallback(() => {
    clearTimers();
    liveAudioRef.current?.pause();
    liveAudioRef.current = null;
    setPlaying(false);
    setPhase("exit");
    later(() => setPhase("hidden"), EXIT_MS);
  }, []);

  // Description: หยุด BGM และคืน reference (กัน GC / กันเสียงค้าง)
  const stopBgm = useCallback(() => {
    bgmRef.current?.pause();
    bgmRef.current = null;
  }, []);

  // Description: เล่น BGM แบบ loop — element แยกจาก TTS, เก็บ ref กัน GC, retry autoplay 1 ครั้ง
  const playBgm = useCallback((d: { filename?: string; volume?: number; loop?: boolean; playing?: boolean }) => {
    if (cfgRef.current.mode !== "live") return; // preview ต้องเงียบ
    if (!d.filename || d.playing === false) { stopBgm(); return; }
    bgmRef.current?.pause();
    const b = new Audio(`${API_URL}/api/bgm/audio/${d.filename}`);
    b.loop = d.loop !== false;
    b.volume = clampVol(d.volume);
    b.preload = "auto";
    bgmRef.current = b;
    b.play().catch(() => {
      later(() => { b.play().catch(console.error); }, 400);
    });
  }, [stopBgm]);

  const handleEnded = useCallback(() => {
    if (cfgRef.current.mode === "live" && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "audio_ended" }));
    }
    startExit();
  }, [startExit]);

  const onPlay = useCallback((data: { audio_url?: string }) => {
    startEnter();
    setPlaying(true);
    if (cfgRef.current.mode === "live") {
      if (data.audio_url) {
        liveAudioRef.current?.pause();
        const a = new Audio(`${API_URL}${data.audio_url}`);
        liveAudioRef.current = a;
        a.onended = () => handleEnded();
        a.onerror = () => handleEnded();
        a.play().catch(() => handleEnded());
      } else {
        handleEnded();
      }
    } else {
      later(() => { setPlaying(false); startExit(); }, PREVIEW_MS);
    }
  }, [startEnter, startExit, handleEnded]);

  useEffect(() => {
    setCfg(parseConfig(window.location.search));
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "chattts-config") setCfg((c) => ({ ...c, ...e.data.config }));
      if (e.data?.type === "chattts-test" && cfgRef.current.mode === "preview") onPlay({});
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [onPlay]);

  useEffect(() => {
    if (!cfg.gif || cfg.gif === "builtin") { setGifOk(false); return; }
    let alive = true;
    const img = new Image();
    img.onload = () => alive && setGifOk(true);
    img.onerror = () => alive && setGifOk(false);
    img.src = cfg.gif;
    return () => { alive = false; };
  }, [cfg.gif]);

  // Description: WebSocket + รับคำสั่ง TTS / SFX / BGM / sync สถานะ
  useEffect(() => {
    let closed = false;
    let retry: ReturnType<typeof setTimeout>;
    const connect = () => {
      const ws = new WebSocket(`${WS_URL}/ws/overlay`);
      wsRef.current = ws;
      ws.onmessage = (ev) => {
        try {
          const d = JSON.parse(ev.data);
          if (d.type === "play") onPlay(d);
          if (d.type === "stop") startExit();
          if (d.type === "sfx_play") {
            const audio = new Audio(`${API_URL}/api/soundboard/audio/${d.filename}`);
            audio.volume = clampVol(d.volume ?? 1.0);
            audio.play().catch(console.error);
          }
          if (d.type === "bgm_play" || d.type === "bgm_state") playBgm(d);
          if (d.type === "bgm_stop") stopBgm();
          if (d.type === "bgm_volume") { if (bgmRef.current) bgmRef.current.volume = clampVol(d.volume); }
        } catch { /* ignore malformed */ }
      };
      ws.onclose = () => { if (!closed) retry = setTimeout(connect, 1500); };
    };
    connect();
    return () => { closed = true; clearTimeout(retry); wsRef.current?.close(); clearTimers(); stopBgm(); };
  }, [onPlay, startExit, stopBgm, playBgm]);

  const enterAnim = `ov-enter-${cfg.anim} ${ENTER_MS}ms cubic-bezier(.34,1.56,.64,1) both`;
  const exitAnim = `ov-exit ${EXIT_MS}ms ease-in both`;

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", pointerEvents: "none", background: "transparent" }}>
      <style>{CSS}</style>
      {phase !== "hidden" && (
        <div style={{ position: "absolute", ...posStyle(cfg.pos) }}>
          <div style={{ animation: phase === "enter" ? enterAnim : phase === "exit" ? exitAnim : undefined }}>
            <div
              className={phase === "visible" && playing ? "ov-bob" : undefined}
              style={{
                position: "relative",
                width: cfg.size,
                filter: cfg.glow ? "drop-shadow(0 0 16px rgba(34,211,238,.55)) drop-shadow(0 0 34px rgba(232,121,249,.35))" : undefined,
              }}
            >
              {cfg.notes && playing && <Notes />}
              {gifOk ? (
                <img src={cfg.gif} alt="" style={{ width: "100%", display: "block" }} />
              ) : (
                <Mascot speaking={playing} />
              )}
              {cfg.eq && playing && <EqBars />}
            </div>
            {cfg.shadow && (
              <div style={{ width: cfg.size * 0.66, height: 14, margin: "6px auto 0", borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(0,0,0,.5), transparent 70%)", filter: "blur(3px)" }} />
            )}
          </div>
        </div>
      )}
      <audio ref={audioRef} onEnded={handleEnded} onError={handleEnded} />
    </div>
  );
}
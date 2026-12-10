// frontend/src/app/studio/page.tsx
"use client";

// Description: Overlay Studio — ห้องปรับแต่งมาสคอต Overlay แบบเห็นผลสด
// ควบคุมตำแหน่ง/ขนาด/ท่าเด้ง/GIF/เอฟเฟกต์ แล้ว预览ผ่าน iframe โหมด preview (ไม่เล่นเสียง ไม่คุมคิว)
// ปุ่ม Copy URL สร้างลิงก์สำหรับวางใน OBS Browser Source

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_CONFIG, buildUrl, type OverlayConfig, type OverlayPos, type OverlayEntrance } from "@/lib/overlayConfig";

const POS_OPTIONS: { v: OverlayPos; label: string }[] = [
  { v: "bottom-left", label: "ล่างซ้าย" }, { v: "bottom-center", label: "ล่างกลาง" }, { v: "bottom-right", label: "ล่างขวา" },
  { v: "top-left", label: "บนซ้าย" }, { v: "top-center", label: "บนกลาง" }, { v: "top-right", label: "บนขวา" },
  { v: "middle-left", label: "กลางซ้าย" }, { v: "middle-right", label: "กลางขวา" }, { v: "center", label: "กลางจอ" },
];
const ANIM_OPTIONS: { v: OverlayEntrance; label: string }[] = [
  { v: "pop", label: "Pop เด้งสปริง" }, { v: "slide", label: "Slide สไลด์เข้า" },
  { v: "flip", label: "Flip พลิกตัว" }, { v: "drop", label: "Drop ตกลงมา" },
];

const STUDIO_CSS = `
.studio-scroll::-webkit-scrollbar{width:10px}
.studio-scroll::-webkit-scrollbar-track{background:#0b1220;border-radius:8px}
.studio-scroll::-webkit-scrollbar-thumb{background:linear-gradient(#22d3ee,#e879f9);border-radius:8px;border:2px solid #0b1220}
.studio-scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(#67e8f9,#f0abfc)}
.studio-range{accent-color:#22d3ee}
`;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "block", marginBottom: 14 }}>
      <span style={{ display: "block", fontSize: 11, letterSpacing: ".08em", textTransform: "uppercase", color: "#7dd3fc", marginBottom: 6, fontWeight: 700 }}>{label}</span>
      {children}
    </label>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", padding: "9px 12px", marginBottom: 8, borderRadius: 12, border: `1px solid ${on ? "rgba(34,211,238,.5)" : "rgba(148,163,184,.2)"}`, background: on ? "rgba(34,211,238,.1)" : "rgba(15,23,42,.6)", color: "#e2e8f0", cursor: "pointer", fontSize: 13, fontWeight: 600 }}
    >
      <span>{label}</span>
      <span style={{ width: 40, height: 22, borderRadius: 999, background: on ? "linear-gradient(90deg,#22d3ee,#e879f9)" : "#334155", position: "relative", transition: "background .2s", flexShrink: 0 }}>
        <span style={{ position: "absolute", top: 3, left: on ? 21 : 3, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left .2s", boxShadow: "0 1px 4px rgba(0,0,0,.4)" }} />
      </span>
    </button>
  );
}

const selectStyle: React.CSSProperties = { width: "100%", padding: "9px 10px", borderRadius: 10, border: "1px solid rgba(148,163,184,.25)", background: "#0b1220", color: "#e2e8f0", fontSize: 13 };
const inputStyle: React.CSSProperties = { ...selectStyle };

export default function StudioPage() {
  const [cfg, setCfg] = useState<OverlayConfig>({ ...DEFAULT_CONFIG, mode: "preview" });
  const [copied, setCopied] = useState(false);
  const [auto, setAuto] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const send = useCallback((msg: unknown) => {
    iframeRef.current?.contentWindow?.postMessage(msg, window.location.origin);
  }, []);

  // Description: ส่งค่าตั้งค่าเข้า iframe ทุกครั้งที่เปลี่ยน → เห็นผลสดไม่ต้อง reload
  useEffect(() => { send({ type: "chattts-config", config: cfg }); }, [cfg, send]);

  // Description: โหมด auto preview เด้งมาสคอตเป็นระยะให้เห็นท่าทางต่อเนื่อง
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => send({ type: "chattts-test" }), 4000);
    return () => clearInterval(t);
  }, [auto, send]);

  const set = <K extends keyof OverlayConfig>(k: K, v: OverlayConfig[K]) => setCfg((c) => ({ ...c, [k]: v }));

  const obsUrl = typeof window !== "undefined" ? buildUrl(window.location.origin, { ...cfg, mode: "live" }) : "";

  const copy = async () => {
    try { await navigator.clipboard.writeText(obsUrl); } catch { /* fallback below */ }
    setCopied(true); setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#070b14", color: "#e2e8f0", position: "relative" }}>
      <style>{STUDIO_CSS}</style>
      {/* พื้นหลัง mesh + grain */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", background: "radial-gradient(60% 50% at 15% 0%, rgba(34,211,238,.14), transparent 60%), radial-gradient(50% 45% at 85% 10%, rgba(232,121,249,.14), transparent 60%), radial-gradient(60% 60% at 50% 100%, rgba(163,230,53,.07), transparent 60%)" }} />
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", opacity: .05, backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='.6'/%3E%3C/svg%3E\")" }} />

      <div style={{ position: "relative", maxWidth: 1280, margin: "0 auto", padding: "28px 20px 60px" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 22, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0, background: "linear-gradient(90deg,#22d3ee,#e879f9,#a3e635)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>Overlay Studio</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#94a3b8" }}>ปรับมาสคอต TTS ให้เข้ากับฉากสตรีมของคุณ — ข้อความแชทปล่อยให้ Streamlabs จัดการ</p>
          </div>
          <a href="/" style={{ padding: "9px 16px", borderRadius: 12, border: "1px solid rgba(34,211,238,.4)", background: "rgba(34,211,238,.1)", color: "#7dd3fc", textDecoration: "none", fontSize: 13, fontWeight: 700 }}>← กลับ Dashboard</a>
        </header>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(300px,380px) 1fr", gap: 20, alignItems: "start" }} className="studio-grid">
          {/* แผงควบคุม: เห็นตลอด ปรับแล้วมีผลทันที */}
          <aside className="studio-scroll" style={{ position: "sticky", top: 20, maxHeight: "calc(100vh - 40px)", overflowY: "auto", padding: 18, borderRadius: 18, border: "1px solid rgba(148,163,184,.18)", background: "rgba(11,18,32,.85)", backdropFilter: "blur(8px)" }}>
            <Field label="ตำแหน่งบนจอ">
              <select style={selectStyle} value={cfg.pos} onChange={(e) => set("pos", e.target.value as OverlayPos)}>
                {POS_OPTIONS.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
              </select>
            </Field>
            <Field label={`ขนาดมาสคอต: ${cfg.size}px`}>
              <input className="studio-range" type="range" min={120} max={420} step={10} value={cfg.size} onChange={(e) => set("size", Number(e.target.value))} style={{ width: "100%" }} />
            </Field>
            <Field label="ท่าเด้งเข้า">
              <select style={selectStyle} value={cfg.anim} onChange={(e) => set("anim", e.target.value as OverlayEntrance)}>
                {ANIM_OPTIONS.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
              </select>
            </Field>
            <Field label="ไฟล์ GIF (วางใน frontend/public/)">
              <input style={inputStyle} value={cfg.gif} onChange={(e) => set("gif", e.target.value)} placeholder="/mascot.gif" />
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button onClick={() => set("gif", "/mascot.gif")} style={{ flex: 1, padding: "7px 8px", borderRadius: 9, border: "1px solid rgba(232,121,249,.4)", background: "rgba(232,121,249,.12)", color: "#f0abfc", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>ใช้ /mascot.gif</button>
                <button onClick={() => set("gif", "builtin")} style={{ flex: 1, padding: "7px 8px", borderRadius: 9, border: "1px solid rgba(163,230,53,.4)", background: "rgba(163,230,53,.12)", color: "#bef264", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>มาสคอตในตัว</button>
              </div>
            </Field>
            <Toggle on={cfg.eq} onChange={(v) => set("eq", v)} label="แถบ Equalizer ตอนพูด" />
            <Toggle on={cfg.glow} onChange={(v) => set("glow", v)} label="เรืองแสง Neon" />
            <Toggle on={cfg.shadow} onChange={(v) => set("shadow", v)} label="เงาพื้นใต้ตัว" />
            <Toggle on={cfg.notes} onChange={(v) => set("notes", v)} label="ตัวโน้ตลอย" />
            <Toggle on={auto} onChange={setAuto} label="Auto Preview (เด้งทุก 4 วิ)" />

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
              <button onClick={() => send({ type: "chattts-test" })} style={{ padding: "10px 8px", borderRadius: 12, border: "none", background: "linear-gradient(90deg,#22d3ee,#818cf8)", color: "#04101c", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>▶ ทดสอบเด้ง</button>
              <button onClick={() => setCfg({ ...DEFAULT_CONFIG, mode: "preview" })} style={{ padding: "10px 8px", borderRadius: 12, border: "1px solid rgba(251,191,36,.45)", background: "rgba(251,191,36,.12)", color: "#fcd34d", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>↺ รีเซ็ต</button>
            </div>
          </aside>

          {/* พื้นที่预览: ฉากสมมติ + iframe overlay โหมด preview */}
          <section>
            <div style={{ position: "relative", aspectRatio: "16/9", borderRadius: 18, overflow: "hidden", border: "1px solid rgba(148,163,184,.22)", background: "linear-gradient(180deg,#1e1b4b 0%,#312e81 45%,#0f172a 100%)" }}>
              {/* ฉากเกมสมมติเพื่อให้เห็นการวางตำแหน่ง */}
              <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                <circle cx="1250" cy="180" r="90" fill="#fbbf24" opacity=".8" />
                <path d="M0 620 L300 420 L560 620 Z" fill="#1e293b" />
                <path d="M420 640 L760 380 L1100 640 Z" fill="#0f172a" />
                <path d="M900 660 L1250 440 L1600 660 Z" fill="#1e293b" />
                <rect y="640" width="1600" height="260" fill="#0b1220" />
                <g stroke="#22d3ee" strokeWidth="2" opacity=".25">
                  {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={0} y1={660 + i * 22} x2={1600} y2={660 + i * 22} />)}
                </g>
              </svg>
              <span style={{ position: "absolute", top: 12, left: 14, fontSize: 11, fontWeight: 800, letterSpacing: ".1em", color: "#7dd3fc", background: "rgba(4,16,28,.6)", padding: "4px 10px", borderRadius: 999, border: "1px solid rgba(34,211,238,.35)" }}>STREAM PREVIEW · 16:9</span>
              <iframe ref={iframeRef} title="Overlay preview" src="/overlay?mode=preview" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0, background: "transparent" }} />
            </div>

            <div style={{ marginTop: 16, padding: 16, borderRadius: 16, border: "1px solid rgba(163,230,53,.3)", background: "rgba(163,230,53,.06)" }}>
              <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 800, letterSpacing: ".08em", color: "#bef264" }}>URL สำหรับ OBS BROWSER SOURCE</p>
              <div style={{ display: "flex", gap: 8 }}>
                <input readOnly value={obsUrl} style={{ ...inputStyle, flex: 1, fontSize: 12, color: "#a5f3fc" }} onFocus={(e) => e.currentTarget.select()} />
                <button onClick={copy} style={{ padding: "9px 18px", borderRadius: 10, border: "none", background: copied ? "linear-gradient(90deg,#a3e635,#22d3ee)" : "linear-gradient(90deg,#e879f9,#818cf8)", color: "#04101c", fontWeight: 800, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>{copied ? "✓ คัดลอกแล้ว" : "คัดลอก URL"}</button>
              </div>
              <p style={{ margin: "10px 0 0", fontSize: 12, color: "#94a3b8", lineHeight: 1.6 }}>
                วาง URL นี้ใน OBS → Sources → Browser แล้วตั้ง Audio Monitoring ของ Browser เป็น <b style={{ color: "#7dd3fc" }}>Monitor Only</b> (Tracks เอาออกทั้งหมด) ตามเดิม · มาสคอตจะเด้งเข้าพร้อมเสียง TTS และหดหายทันทีที่เสียงจบ · ไม่แสดงข้อความแชทซ้ำกับ Streamlabs
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
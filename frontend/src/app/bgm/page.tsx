"use client";

// ============================================================
// Streamy Tool — BGM Library (Card Grid v2)
// Description: คลังเพลงพื้นหลังแบบ card grid — เล่น/หยุด/ปรับเสียง/แก้ไข/ลบ(undo)/อัปโหลด
// เสียงหลักออก Overlay/OBS • ปุ่มหูฟัง = ฟัง monitor บนหน้านี้
// ============================================================

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8100";

type Track = { id: string; name: string; filename: string; volume: number; loop: boolean };
type BgmState = { playing: boolean; current_id: string | null; name: string | null; filename: string | null; volume: number; loop: boolean };
type Toast = { id: number; kind: "success" | "error" | "info"; msg: string; actionLabel?: string; onAction?: () => void };

const HUES = ["#22d3ee", "#818cf8", "#e879f9", "#a3e635", "#fbbf24", "#38bdf8", "#34d399", "#fb7185"];
function hueFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return HUES[h % HUES.length];
}
// Description: แท่ง waveform จำลองแบบ deterministic ต่อเพลง (ตกแต่ง cover)
function barsFor(seed: string, n = 30) {
  let s = 0;
  for (let i = 0; i < seed.length; i++) s = (s * 33 + seed.charCodeAt(i)) >>> 0;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    out.push(0.22 + (s % 1000) / 1000 * 0.78);
  }
  return out;
}

const ICONS: Record<string, React.ReactNode> = {
  play: <path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />,
  pencil: <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z" />,
  trash: <><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /></>,
  upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M17 8l-5-5-5 5M12 3v12" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>,
  x: <path d="M18 6L6 18M6 6l12 12" />,
  check: <path d="M20 6L9 17l-5-5" />,
  headphones: <><path d="M3 18v-6a9 9 0 0 1 18 0v6" /><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" /></>,
  loop: <><path d="M17 2l4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="M7 22l-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" /></>,
  music: <><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>,
  back: <path d="M19 12H5M12 19l-7-7 7-7" />,
  sliders: <><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3" /><path d="M1 14h6M9 8h6M17 16h6" /></>,
};
function Icon({ n, size = 16 }: { n: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[n]}
    </svg>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Anuphan:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap');
:root{--bg:#070d1a;--line:rgba(148,163,184,.14);--cyan:#22d3ee;--indigo:#818cf8;--magenta:#e879f9;--lime:#a3e635;--amber:#fbbf24;--red:#fb7185;--text:#e2e8f0;--muted:#8fa3bf}
.bg-root{min-height:100vh;background:var(--bg);color:var(--text);font-family:'Anuphan','Segoe UI',system-ui,sans-serif;position:relative;padding-bottom:120px}
.bg-root *::-webkit-scrollbar{width:10px;height:10px}
.bg-root *::-webkit-scrollbar-track{background:rgba(15,27,48,.6);border-radius:8px}
.bg-root *::-webkit-scrollbar-thumb{background:linear-gradient(180deg,var(--cyan),var(--indigo));border-radius:8px;border:2px solid #0b1424}
.bg-root *::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,var(--indigo),var(--magenta))}
.bg-root *{scrollbar-width:thin;scrollbar-color:#4f6df5 rgba(15,27,48,.6)}
.bg-mesh{position:fixed;inset:0;pointer-events:none;background:radial-gradient(at 12% -5%,rgba(34,211,238,.15) 0,transparent 46%),radial-gradient(at 88% 8%,rgba(232,121,249,.13) 0,transparent 46%),radial-gradient(at 50% 110%,rgba(163,230,53,.07) 0,transparent 50%)}
.bg-grain{position:fixed;inset:0;pointer-events:none;opacity:.5;background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E")}
@keyframes bg-drift{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(50px,36px) scale(1.12)}}
.bg-aurora{position:fixed;top:-160px;left:-120px;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,rgba(34,211,238,.14),transparent 65%);filter:blur(70px);animation:bg-drift 26s ease-in-out infinite;pointer-events:none}
.font-disp{font-family:'Space Grotesk','Anuphan',sans-serif}
.bg-grad{background:linear-gradient(90deg,var(--cyan),var(--indigo),var(--magenta));background-size:200% auto;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:bg-shift 4s ease infinite}
@keyframes bg-shift{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
.bg-card{background:linear-gradient(165deg,rgba(16,28,49,.88),rgba(11,20,36,.94));border:1px solid var(--line);border-radius:18px;backdrop-filter:blur(12px);box-shadow:0 4px 24px rgba(2,6,17,.45)}
.bg-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:600;border-radius:12px;transition:all .2s;cursor:pointer;border:1px solid transparent;font-size:13px;padding:9px 16px}
.bg-btn:disabled{opacity:.45;cursor:not-allowed;transform:none!important;box-shadow:none!important}
.bg-primary{background:linear-gradient(135deg,var(--cyan),var(--indigo));color:#04101f;position:relative;overflow:hidden}
.bg-primary:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 8px 22px rgba(129,140,248,.35)}
.bg-ghost{background:rgba(148,163,184,.08);border-color:var(--line);color:var(--text)}
.bg-ghost:hover:not(:disabled){background:rgba(148,163,184,.16);border-color:rgba(148,163,184,.3)}
.bg-danger{background:rgba(251,113,133,.12);border-color:rgba(251,113,133,.35);color:#fda4af}
.bg-danger:hover:not(:disabled){background:rgba(251,113,133,.22)}
.bg-icon{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9px;color:var(--muted);transition:all .18s;cursor:pointer;border:1px solid transparent;background:transparent}
.bg-icon:hover{color:var(--text);background:rgba(148,163,184,.12);border-color:var(--line)}
.bg-icon.danger:hover{color:#fda4af;background:rgba(251,113,133,.14);border-color:rgba(251,113,133,.3)}
.bg-input{width:100%;background:rgba(7,13,26,.75);border:1px solid rgba(148,163,184,.2);border-radius:12px;padding:10px 14px;color:var(--text);font-size:14px;transition:all .2s;outline:none}
.bg-input:focus{border-color:var(--cyan);box-shadow:0 0 0 3px rgba(34,211,238,.18)}
.bg-input::placeholder{color:#5b7089}
.bg-range{-webkit-appearance:none;appearance:none;height:6px;border-radius:99px;outline:none;cursor:pointer;width:100%}
.bg-range::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid var(--cyan);box-shadow:0 0 10px rgba(34,211,238,.6);cursor:grab;transition:transform .15s}
.bg-range::-webkit-slider-thumb:hover{transform:scale(1.2)}
.bg-range::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid var(--cyan)}
.bg-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:99px;font-size:11.5px;font-weight:600;border:1px solid var(--line);background:rgba(148,163,184,.07);color:var(--muted);transition:all .18s;cursor:pointer;white-space:nowrap}
.bg-chip:hover{border-color:rgba(148,163,184,.35);color:var(--text)}
.bg-chip.on{background:rgba(34,211,238,.14);border-color:rgba(34,211,238,.5);color:#67e8f9}
.bg-select{appearance:none;background:rgba(7,13,26,.75);border:1px solid rgba(148,163,184,.2);border-radius:11px;padding:9px 32px 9px 12px;color:var(--text);font-size:13px;outline:none;cursor:pointer}
.bg-select:focus{border-color:var(--cyan)}
.bg-select option{background:#0b1424}
.bg-switch{position:relative;width:44px;height:24px;border-radius:99px;background:#26344d;border:1px solid rgba(148,163,184,.25);transition:all .25s;cursor:pointer;flex-shrink:0}
.bg-switch .knob{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#8fa3bf;transition:all .25s cubic-bezier(.34,1.56,.64,1)}
.bg-switch.on{background:linear-gradient(90deg,var(--cyan),var(--indigo));border-color:transparent;box-shadow:0 0 14px rgba(34,211,238,.4)}
.bg-switch.on .knob{left:22px;background:#fff}
@keyframes bg-fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
.bg-in{animation:bg-fadeUp .45s ease both}
@keyframes bg-eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
.bg-eq{transform-origin:bottom;animation:bg-eq .8s ease-in-out infinite;border-radius:2px}
@keyframes bg-pulse{0%,100%{opacity:.55}50%{opacity:1}}
.bg-dot{width:7px;height:7px;border-radius:50%;animation:bg-pulse 1.8s ease-in-out infinite}
@keyframes bg-spin{to{transform:rotate(360deg)}}
.bg-spin{animation:bg-spin .8s linear infinite}
@keyframes bg-toast{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}
.bg-toast{animation:bg-toast .28s cubic-bezier(.34,1.4,.64,1) both}
@keyframes bg-drawer{from{transform:translateX(40px);opacity:0}to{transform:translateX(0);opacity:1}}
.bg-drawer{animation:bg-drawer .28s ease both}
@keyframes bg-modal{from{transform:scale(.94) translateY(8px);opacity:0}to{transform:scale(1) translateY(0);opacity:1}}
.bg-modal{animation:bg-modal .22s cubic-bezier(.34,1.3,.64,1) both}
/* ---- card grid ---- */
.bg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px}
.bg-track{position:relative;border-radius:18px;overflow:hidden;border:1px solid var(--line);background:linear-gradient(165deg,rgba(16,28,49,.9),rgba(11,20,36,.95));transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease}
.bg-track:hover{transform:translateY(-4px);border-color:color-mix(in srgb,var(--hue) 45%,transparent);box-shadow:0 14px 34px color-mix(in srgb,var(--hue) 16%,transparent)}
.bg-track.live{border-color:color-mix(in srgb,var(--hue) 70%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--hue) 55%,transparent),0 14px 40px color-mix(in srgb,var(--hue) 22%,transparent)}
.bg-cover{position:relative;aspect-ratio:16/9;display:flex;align-items:flex-end;justify-content:center;gap:3px;padding:14px 16px 12px;background:radial-gradient(at 30% 20%,color-mix(in srgb,var(--hue) 30%,transparent),transparent 60%),radial-gradient(at 80% 90%,color-mix(in srgb,var(--hue) 18%,transparent),transparent 55%),linear-gradient(160deg,#0d1728,#0a1120)}
.bg-cover .bar{width:5px;border-radius:3px;background:linear-gradient(180deg,var(--hue),color-mix(in srgb,var(--hue) 40%,#0b1220));opacity:.85}
.bg-track.live .bg-cover .bar{animation:bg-eq .9s ease-in-out infinite}
.bg-coverplay{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(4,8,18,.45);opacity:0;transition:opacity .2s;backdrop-filter:blur(2px)}
.bg-track:hover .bg-coverplay,.bg-track.live .bg-coverplay{opacity:1}
.bg-playbtn{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--hue);color:#04101f;border:none;cursor:pointer;box-shadow:0 0 0 6px color-mix(in srgb,var(--hue) 25%,transparent),0 8px 24px color-mix(in srgb,var(--hue) 45%,transparent);transition:transform .18s}
.bg-playbtn:hover{transform:scale(1.08)}
.bg-track.live .bg-playbtn{background:#0b1220;color:var(--hue);box-shadow:0 0 0 2px var(--hue),0 0 26px color-mix(in srgb,var(--hue) 55%,transparent)}
.bg-badge{position:absolute;top:10px;left:10px;display:inline-flex;align-items:center;gap:5px;font-size:10px;font-weight:800;letter-spacing:.4px;padding:4px 9px;border-radius:99px;background:rgba(4,8,18,.6);border:1px solid color-mix(in srgb,var(--hue) 45%,transparent);color:var(--hue);backdrop-filter:blur(6px)}
.bg-preview{position:absolute;top:8px;right:8px;width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(4,8,18,.6);border:1px solid var(--line);color:var(--muted);cursor:pointer;transition:all .18s;backdrop-filter:blur(6px)}
.bg-preview:hover{color:var(--text);border-color:rgba(148,163,184,.4)}
.bg-preview.on{color:var(--lime);border-color:rgba(163,230,53,.5);background:rgba(163,230,53,.12)}
.bg-body{padding:12px 14px 14px}
.bg-name{font-weight:700;font-size:14.5px;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bg-meta{font-size:11px;color:var(--muted);margin:3px 0 10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bg-actions{display:flex;align-items:center;gap:6px}
.bg-vol{flex:1;display:flex;align-items:center;gap:7px;font-size:10.5px;color:var(--muted);font-family:'Space Grotesk'}
.bg-volbar{flex:1;height:4px;border-radius:99px;background:#16233c;overflow:hidden}
.bg-volbar>i{display:block;height:100%;border-radius:99px;background:var(--hue)}
/* ---- now playing bar ---- */
.bg-now{position:fixed;left:0;right:0;bottom:0;z-index:40;background:rgba(7,13,26,.86);backdrop-filter:blur(18px);border-top:1px solid var(--line)}
.bg-now-in{max-width:1280px;margin:0 auto;padding:12px 22px;display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.bg-root :focus-visible{outline:2px solid var(--cyan);outline-offset:2px;border-radius:6px}
@media (prefers-reduced-motion:reduce){.bg-root *,.bg-root *::before,.bg-root *::after{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.001s!important}}
`;

export default function BgmPage() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [st, setSt] = useState<BgmState>({ playing: false, current_id: null, name: null, filename: null, volume: 0.5, loop: true });
  const [loaded, setLoaded] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "loop" | "once" | "live">("all");
  const [sort, setSort] = useState<"added" | "name" | "volume">("added");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [upOpen, setUpOpen] = useState(false);
  const [upName, setUpName] = useState("");
  const [upVol, setUpVol] = useState(0.4);
  const [upLoop, setUpLoop] = useState(true);
  const [upFile, setUpFile] = useState<File | null>(null);
  const [upBusy, setUpBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [drawer, setDrawer] = useState<Track | null>(null);
  const [draft, setDraft] = useState({ name: "", volume: 0.5, loop: true });
  const [previewId, setPreviewId] = useState<string | null>(null);

  const idRef = useRef(1);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLAudioElement | null>(null);
  const pendingDel = useRef<Set<string>>(new Set());
  const volTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useCallback((kind: Toast["kind"], msg: string, actionLabel?: string, onAction?: () => void) => {
    const id = idRef.current++;
    setToasts(t => [...t.slice(-3), { id, kind, msg, actionLabel, onAction }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), onAction ? 8000 : 4200);
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${API}/api/bgm/list`);
      const d = await r.json();
      setTracks((d.tracks as Track[]).filter(t => !pendingDel.current.has(t.id)));
      setSt(d.state);
    } catch {} finally { setLoaded(true); }
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 2500); return () => clearInterval(t); }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setDrawer(null); setUpOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const stopPreview = useCallback(() => {
    previewRef.current?.pause();
    previewRef.current = null;
    setPreviewId(null);
  }, []);

  const preview = useCallback((t: Track) => {
    if (previewId === t.id) { stopPreview(); return; }
    stopPreview();
    const a = new Audio(`${API}/api/bgm/audio/${t.filename}`);
    a.volume = Math.max(0, Math.min(1, t.volume));
    previewRef.current = a;
    a.onended = () => setPreviewId(null);
    a.play().then(() => setPreviewId(t.id)).catch(() => toast("error", "เล่นตัวอย่างไม่สำเร็จ"));
  }, [previewId, stopPreview, toast]);

  const play = useCallback(async (t: Track) => {
    setSt(s => ({ ...s, playing: true, current_id: t.id, name: t.name, volume: t.volume, loop: t.loop }));
    try { await fetch(`${API}/api/bgm/play/${t.id}`, { method: "POST" }); load(); }
    catch { toast("error", `เล่น "${t.name}" ไม่สำเร็จ`); load(); }
  }, [load, toast]);

  const stop = useCallback(async () => {
    setSt(s => ({ ...s, playing: false, current_id: null, name: null }));
    try { await fetch(`${API}/api/bgm/stop`, { method: "POST" }); load(); } catch {}
  }, [load]);

  const setVolume = useCallback((v: number) => {
    setSt(s => ({ ...s, volume: v }));
    if (volTimer.current) clearTimeout(volTimer.current);
    volTimer.current = setTimeout(() => { fetch(`${API}/api/bgm/volume?volume=${v}`, { method: "POST" }).catch(() => {}); }, 150);
  }, []);

  const toggleLoop = useCallback(async (t: Track) => {
    setTracks(list => list.map(x => x.id === t.id ? { ...x, loop: !x.loop } : x));
    try { await fetch(`${API}/api/bgm/${t.id}?loop=${!t.loop}`, { method: "PUT" }); load(); }
    catch { toast("error", "เปลี่ยน loop ไม่สำเร็จ"); load(); }
  }, [load, toast]);

  const remove = useCallback(async (t: Track) => {
    pendingDel.current.add(t.id);
    setTracks(list => list.filter(x => x.id !== t.id));
    let blob: Blob | null = null;
    try { const r = await fetch(`${API}/api/bgm/audio/${t.filename}`); if (r.ok) blob = await r.blob(); } catch {}
    try { await fetch(`${API}/api/bgm/${t.id}`, { method: "DELETE" }); } catch {}
    pendingDel.current.delete(t.id);
    load();
    toast("success", `ลบ "${t.name}" แล้ว`, blob ? "เลิกทำ" : undefined, blob ? async () => {
      const fd = new FormData();
      fd.append("file", new File([blob], t.filename, { type: blob.type || "audio/mpeg" }));
      const qs = new URLSearchParams({ name: t.name, volume: String(t.volume), loop: String(t.loop) });
      try { await fetch(`${API}/api/bgm/upload?${qs}`, { method: "POST", body: fd }); toast("success", `กู้คืน "${t.name}" แล้ว`); } catch {}
      load();
    } : undefined);
  }, [load, toast]);

  const openDrawer = useCallback((t: Track) => { setDrawer(t); setDraft({ name: t.name, volume: t.volume, loop: t.loop }); }, []);

  const saveDrawer = useCallback(async () => {
    if (!drawer || !draft.name.trim()) return;
    const id = drawer.id;
    setTracks(list => list.map(x => x.id === id ? { ...x, name: draft.name.trim(), volume: draft.volume, loop: draft.loop } : x));
    setDrawer(null);
    const qs = new URLSearchParams({ name: draft.name.trim(), volume: String(draft.volume), loop: String(draft.loop) });
    try { await fetch(`${API}/api/bgm/${id}?${qs}`, { method: "PUT" }); toast("success", "บันทึกการแก้ไขแล้ว"); load(); }
    catch { toast("error", "บันทึกไม่สำเร็จ"); load(); }
  }, [drawer, draft, load, toast]);

  const upload = useCallback(async () => {
    if (!upName.trim() || !upFile) return;
    setUpBusy(true);
    try {
      const fd = new FormData(); fd.append("file", upFile);
      const qs = new URLSearchParams({ name: upName.trim(), volume: String(upVol), loop: String(upLoop) });
      const r = await fetch(`${API}/api/bgm/upload?${qs}`, { method: "POST", body: fd });
      if (!r.ok) throw new Error();
      setUpOpen(false); setUpName(""); setUpFile(null);
      toast("success", `อัปโหลด "${upName.trim()}" แล้ว`);
      load();
    } catch { toast("error", "อัปโหลดไม่สำเร็จ"); }
    finally { setUpBusy(false); }
  }, [upName, upFile, upVol, upLoop, load, toast]);

  const visible = useMemo(() => {
    let list = [...tracks];
    if (filter === "loop") list = list.filter(t => t.loop);
    if (filter === "once") list = list.filter(t => !t.loop);
    if (filter === "live") list = list.filter(t => t.id === st.current_id && st.playing);
    if (q.trim()) { const s = q.trim().toLowerCase(); list = list.filter(t => t.name.toLowerCase().includes(s) || t.filename.toLowerCase().includes(s)); }
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "th"));
    if (sort === "volume") list.sort((a, b) => b.volume - a.volume);
    if (sort === "added") list.reverse();
    return list;
  }, [tracks, filter, q, sort, st.current_id, st.playing]);

  const liveTrack = tracks.find(t => t.id === st.current_id) || null;
  const liveHue = hueFor(st.current_id || "bgm");

  return (
    <div className="bg-root">
      <style>{CSS}</style>
      <div className="bg-mesh" /><div className="bg-grain" /><div className="bg-aurora" />

      <div style={{ position: "relative", maxWidth: 1280, margin: "0 auto", padding: "26px 22px 0" }}>
        {/* Header */}
        <header className="bg-in" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", marginBottom: 20 }}>
          <a href="/" className="bg-btn bg-ghost" style={{ textDecoration: "none" }}><Icon n="back" />Dashboard</a>
          <div style={{ minWidth: 0 }}>
            <h1 className="font-disp bg-grad" style={{ margin: 0, fontSize: 26, fontWeight: 700, lineHeight: 1.15 }}>เพลงพื้นหลัง</h1>
            <p style={{ margin: 0, fontSize: 12, color: "var(--muted)" }}>BGM Library • loop ออก Overlay / OBS • แยกอิสระจากเสียงอ่านแชท</p>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 10, alignItems: "center" }}>
            {previewId && (
              <button className="bg-btn bg-ghost" onClick={stopPreview} style={{ color: "var(--lime)", borderColor: "rgba(163,230,53,.4)" }}>
                <Icon n="headphones" />หยุด monitor
              </button>
            )}
            <button className="bg-btn bg-primary" onClick={() => setUpOpen(true)}><Icon n="upload" />อัปโหลดเพลง</button>
          </div>
        </header>

        {/* Toolbar */}
        <div className="bg-card bg-in" style={{ padding: 14, marginBottom: 18, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", animationDelay: "60ms" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#5b7089" }}><Icon n="search" /></span>
            <input className="bg-input" style={{ paddingLeft: 38 }} placeholder="ค้นหาชื่อเพลง / ไฟล์..." value={q} onChange={e => setQ(e.target.value)} aria-label="ค้นหาเพลง" />
            {q && <button className="bg-icon" style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", width: 26, height: 26 }} onClick={() => setQ("")} aria-label="ล้างคำค้นหา"><Icon n="x" size={13} /></button>}
          </div>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {([["all", "ทั้งหมด"], ["loop", "ลูป"], ["once", "ครั้งเดียว"], ["live", "กำลังเล่น"]] as const).map(([k, l]) => (
              <button key={k} className={`bg-chip ${filter === k ? "on" : ""}`} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
          <div style={{ position: "relative" }}>
            <select className="bg-select" value={sort} onChange={e => setSort(e.target.value as typeof sort)} aria-label="จัดเรียง">
              <option value="added">ล่าสุดก่อน</option>
              <option value="name">ก-ฮ ตามชื่อ</option>
              <option value="volume">เสียงมาก → น้อย</option>
            </select>
            <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "var(--muted)" }}><Icon n="sliders" size={13} /></span>
          </div>
          <span className="font-disp" style={{ fontSize: 12, color: "var(--muted)" }}>{visible.length}/{tracks.length} เพลง</span>
        </div>

        {/* Grid */}
        {!loaded ? (
          <div className="bg-grid">
            {[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="bg-card" style={{ height: 210, opacity: .5, animation: "bg-pulse 1.4s ease-in-out infinite", animationDelay: `${i * 90}ms` }} />)}
          </div>
        ) : tracks.length === 0 ? (
          <div className="bg-card bg-in" style={{ padding: 56, textAlign: "center" }}>
            <span style={{ display: "inline-flex", width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center", background: "rgba(34,211,238,.12)", color: "var(--cyan)", marginBottom: 14 }}><Icon n="music" size={30} /></span>
            <h2 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 800 }}>ยังไม่มีเพลงพื้นหลัง</h2>
            <p style={{ margin: "0 0 18px", color: "var(--muted)", fontSize: 13 }}>อัปโหลด mp3 / wav แล้วกดเล่น — เพลงจะ loop ออก OBS ทันที</p>
            <button className="bg-btn bg-primary" onClick={() => setUpOpen(true)}><Icon n="upload" />เพิ่มเพลงแรก</button>
          </div>
        ) : visible.length === 0 ? (
          <div className="bg-card bg-in" style={{ padding: 44, textAlign: "center" }}>
            <p style={{ margin: "0 0 14px", color: "var(--muted)", fontSize: 14 }}>ไม่พบเพลงที่ตรงกับตัวกรอง</p>
            <button className="bg-btn bg-ghost" onClick={() => { setQ(""); setFilter("all"); }}>ล้างตัวกรอง</button>
          </div>
        ) : (
          <div className="bg-grid">
            {visible.map((t, i) => {
              const hue = hueFor(t.id + t.name);
              const live = st.playing && st.current_id === t.id;
              const bars = barsFor(t.id + t.name);
              return (
                <article key={t.id} className={`bg-track bg-in ${live ? "live" : ""}`} style={{ ["--hue" as string]: hue, animationDelay: `${Math.min(i, 10) * 45}ms` }}>
                  <div className="bg-cover">
                    {bars.map((h, bi) => (
                      <span key={bi} className="bar" style={{ height: `${h * 100}%`, animationDelay: `${bi * 0.05}s` }} />
                    ))}
                    <span className="bg-badge">{live ? <><span className="bg-dot" style={{ background: hue }} />LIVE</> : t.loop ? <><Icon n="loop" size={11} />LOOP</> : "ONE-SHOT"}</span>
                    <button className={`bg-preview ${previewId === t.id ? "on" : ""}`} onClick={() => preview(t)} title="ฟัง monitor บนหน้านี้" aria-label={`ฟังตัวอย่าง ${t.name}`}>
                      <Icon n="headphones" size={14} />
                    </button>
                    <div className="bg-coverplay">
                      <button className="bg-playbtn" onClick={() => live ? stop() : play(t)} aria-label={live ? `หยุด ${t.name}` : `เล่น ${t.name}`}>
                        <Icon n={live ? "stop" : "play"} size={22} />
                      </button>
                    </div>
                  </div>
                  <div className="bg-body">
                    <h3 className="bg-name" title={t.name}>{t.name}</h3>
                    <p className="bg-meta font-disp" title={t.filename}>{t.filename}</p>
                    <div className="bg-actions">
                      <button className="bg-icon" onClick={() => openDrawer(t)} title="แก้ไข" aria-label={`แก้ไข ${t.name}`}><Icon n="pencil" size={14} /></button>
                      <button className={`bg-icon ${t.loop ? "" : ""}`} style={t.loop ? { color: hue } : undefined} onClick={() => toggleLoop(t)} title={t.loop ? "ปิด loop" : "เปิด loop"} aria-label="สลับ loop"><Icon n="loop" size={14} /></button>
                      <div className="bg-vol"><span>{Math.round(t.volume * 100)}%</span><span className="bg-volbar"><i style={{ width: `${t.volume * 100}%` }} /></span></div>
                      <button className="bg-icon danger" onClick={() => remove(t)} title="ลบ (เลิกทำได้)" aria-label={`ลบ ${t.name}`}><Icon n="trash" size={14} /></button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Now playing bar */}
      <div className="bg-now">
        <div className="bg-now-in">
          {st.playing ? (
            <span style={{ display: "inline-flex", gap: 3, alignItems: "flex-end", height: 24 }} aria-hidden="true">
              {[0, 1, 2, 3, 4].map(i => <span key={i} className="bg-eq" style={{ width: 4, height: 24, background: i % 2 ? "var(--magenta)" : liveHue, animationDelay: `${i * .1}s` }} />)}
            </span>
          ) : (
            <span style={{ width: 34, height: 34, borderRadius: 10, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "rgba(148,163,184,.1)", color: "var(--muted)" }}><Icon n="music" size={16} /></span>
          )}
          <div style={{ flex: 1, minWidth: 150 }}>
            <p style={{ margin: 0, fontSize: 10, fontWeight: 800, letterSpacing: .6, color: st.playing ? liveHue : "var(--muted)" }}>
              {st.playing ? "กำลังเล่น • ออก OBS" : "พร้อมเล่น"}
            </p>
            <p style={{ margin: 0, fontSize: 14.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {st.playing ? (liveTrack?.name || st.name) : "— ไม่มีเพลง —"}
            </p>
          </div>
          {st.playing && (
            <>
              <span className="bg-chip" style={{ cursor: "default", color: liveHue, borderColor: `color-mix(in srgb, ${liveHue} 45%, transparent)` }}>
                <Icon n="loop" size={11} />{st.loop ? "LOOP" : "ONE-SHOT"}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 180, flex: 1, maxWidth: 300 }}>
                <span className="font-disp" style={{ fontSize: 11, color: "var(--muted)", width: 38, textAlign: "right" }}>{Math.round(st.volume * 100)}%</span>
                <input type="range" min={0} max={1} step={0.05} value={st.volume} className="bg-range" aria-label="ระดับเสียงเพลง"
                  style={{ background: `linear-gradient(90deg, ${liveHue} ${st.volume * 100}%, #16233c ${st.volume * 100}%)` }}
                  onChange={e => setVolume(parseFloat(e.target.value))} />
              </div>
              <button className="bg-btn bg-danger" onClick={stop}><Icon n="stop" size={14} />หยุด</button>
            </>
          )}
        </div>
      </div>

      {/* Upload modal */}
      {upOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} role="dialog" aria-modal="true" aria-label="อัปโหลดเพลง">
          <div style={{ position: "absolute", inset: 0, background: "rgba(2,6,17,.7)", backdropFilter: "blur(6px)" }} onClick={() => !upBusy && setUpOpen(false)} />
          <div className="bg-card bg-modal" style={{ position: "relative", width: "100%", maxWidth: 460, padding: 24 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h3 className="font-disp" style={{ margin: 0, fontSize: 18, fontWeight: 700, display: "flex", gap: 8, alignItems: "center", color: "var(--magenta)" }}><Icon n="upload" size={18} />อัปโหลดเพลงพื้นหลัง</h3>
              <button className="bg-icon" onClick={() => setUpOpen(false)} disabled={upBusy} aria-label="ปิด"><Icon n="x" size={15} /></button>
            </div>
            <div
              style={{ borderRadius: 14, border: `2px dashed ${dragOver ? "var(--cyan)" : upFile ? "rgba(52,211,153,.5)" : "rgba(148,163,184,.3)"}`, background: dragOver ? "rgba(34,211,238,.08)" : upFile ? "rgba(52,211,153,.05)" : "transparent", padding: 22, textAlign: "center", cursor: "pointer", transition: "all .2s", marginBottom: 14 }}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e: DragEvent) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e: DragEvent) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) { setUpFile(f); if (!upName) setUpName(f.name.replace(/\.[^.]+$/, "")); } }}>
              <input ref={fileRef} type="file" accept=".mp3,.wav,.ogg,.m4a,audio/*" style={{ display: "none" }}
                onChange={e => { const f = e.target.files?.[0] ?? null; setUpFile(f); if (f && !upName) setUpName(f.name.replace(/\.[^.]+$/, "")); }} />
              {upFile ? (
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--lime)" }}><Icon n="check" size={14} /> {upFile.name} <span style={{ color: "var(--muted)", fontWeight: 500 }}>({(upFile.size / 1048576).toFixed(2)} MB)</span></p>
              ) : (
                <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}><Icon n="upload" size={22} /><br />ลากไฟล์มาวาง หรือคลิกเพื่อเลือก<br /><span style={{ fontSize: 11 }}>.mp3 / .wav / .ogg / .m4a</span></p>
              )}
            </div>
            <div style={{ display: "grid", gap: 12 }}>
              <input className="bg-input" placeholder="ชื่อเพลง เช่น Lo-fi Chill" value={upName} onChange={e => setUpName(e.target.value)} aria-label="ชื่อเพลง" />
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 12, color: "var(--muted)", width: 74 }}>เสียงเริ่ม {Math.round(upVol * 100)}%</span>
                <input type="range" min={0} max={1} step={0.05} value={upVol} className="bg-range" aria-label="เสียงเริ่มต้น"
                  style={{ background: `linear-gradient(90deg, var(--magenta) ${upVol * 100}%, #16233c ${upVol * 100}%)` }}
                  onChange={e => setUpVol(parseFloat(e.target.value))} />
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>วนลูปต่อเนื่อง</span>
                <button className={`bg-switch ${upLoop ? "on" : ""}`} role="switch" aria-checked={upLoop} aria-label="วนลูป" onClick={() => setUpLoop(v => !v)}><span className="knob" /></button>
              </div>
              <button className="bg-btn bg-primary" style={{ width: "100%", padding: 12 }} disabled={upBusy || !upFile || !upName.trim()} onClick={upload}>
                {upBusy ? <span className="bg-spin" style={{ width: 15, height: 15, border: "2px solid currentColor", borderTopColor: "transparent", borderRadius: "50%", display: "inline-block" }} /> : <Icon n="upload" size={15} />}
                {upBusy ? "กำลังอัปโหลด..." : "อัปโหลดเข้าคลัง"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit drawer */}
      {drawer && (
        <div style={{ position: "fixed", inset: 0, zIndex: 60 }} role="dialog" aria-modal="true" aria-label="แก้ไขเพลง">
          <div style={{ position: "absolute", inset: 0, background: "rgba(2,6,17,.6)", backdropFilter: "blur(4px)" }} onClick={() => setDrawer(null)} />
          <div className="bg-drawer" style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "100%", maxWidth: 380, background: "#0a1322", borderLeft: "1px solid var(--line)", padding: 24, overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <h3 className="font-disp" style={{ margin: 0, fontSize: 17, fontWeight: 700, display: "flex", gap: 8, alignItems: "center", color: "var(--cyan)" }}><Icon n="pencil" size={16} />แก้ไขเพลง</h3>
              <button className="bg-icon" onClick={() => setDrawer(null)} aria-label="ปิด"><Icon n="x" size={15} /></button>
            </div>
            <div style={{ display: "grid", gap: 16 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 6 }}>ชื่อเพลง</label>
                <input className="bg-input" value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} autoFocus />
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 }}>
                  <span style={{ fontWeight: 600, color: "var(--muted)" }}>ระดับเสียง</span>
                  <span className="font-disp" style={{ color: "var(--cyan)", fontWeight: 700 }}>{Math.round(draft.volume * 100)}%</span>
                </div>
                <input type="range" min={0} max={1} step={0.05} value={draft.volume} className="bg-range" aria-label="ระดับเสียง"
                  style={{ background: `linear-gradient(90deg, var(--cyan) ${draft.volume * 100}%, #16233c ${draft.volume * 100}%)` }}
                  onChange={e => setDraft(d => ({ ...d, volume: parseFloat(e.target.value) }))} />
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>วนลูปต่อเนื่อง</span>
                <button className={`bg-switch ${draft.loop ? "on" : ""}`} role="switch" aria-checked={draft.loop} aria-label="วนลูป" onClick={() => setDraft(d => ({ ...d, loop: !d.loop }))}><span className="knob" /></button>
              </div>
              <div className="bg-card" style={{ padding: 12, fontSize: 11, color: "var(--muted)" }}>
                <p className="font-disp" style={{ margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{drawer.filename}</p>
              </div>
              <button className="bg-btn bg-ghost" style={{ width: "100%" }} onClick={() => preview(drawer)}><Icon n="headphones" size={14} />ฟัง monitor บนหน้านี้</button>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <button className="bg-btn bg-danger" onClick={() => { const t = drawer; setDrawer(null); remove(t); }}><Icon n="trash" size={14} />ลบ</button>
                <button className="bg-btn bg-primary" onClick={saveDrawer} disabled={!draft.name.trim()}><Icon n="check" size={14} />บันทึก</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div style={{ position: "fixed", right: 18, bottom: 92, zIndex: 70, display: "grid", gap: 10, width: "min(92vw,340px)" }} aria-live="polite">
        {toasts.map(t => {
          const tone = t.kind === "success" ? "#34d399" : t.kind === "error" ? "#fb7185" : "#38bdf8";
          return (
            <div key={t.id} className="bg-card bg-toast" style={{ padding: 12, display: "flex", alignItems: "center", gap: 10, borderColor: `${tone}55` }}>
              <span style={{ width: 30, height: 30, borderRadius: 9, display: "inline-flex", alignItems: "center", justifyContent: "center", background: `${tone}1c`, color: tone, flexShrink: 0 }}>
                <Icon n={t.kind === "success" ? "check" : t.kind === "error" ? "x" : "music"} size={14} />
              </span>
              <p style={{ margin: 0, fontSize: 13, flex: 1 }}>{t.msg}</p>
              {t.actionLabel && t.onAction && (
                <button className="bg-btn" style={{ padding: "6px 12px", fontSize: 12, background: `${tone}1c`, color: tone, border: `1px solid ${tone}55` }}
                  onClick={() => { t.onAction?.(); setToasts(x => x.filter(y => y.id !== t.id)); }}>{t.actionLabel}</button>
              )}
              <button className="bg-icon" style={{ width: 26, height: 26 }} onClick={() => setToasts(x => x.filter(y => y.id !== t.id))} aria-label="ปิด"><Icon n="x" size={12} /></button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
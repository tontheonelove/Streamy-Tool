// frontend/src/lib/overlayConfig.ts
// Description: ค่าตั้งค่ากลางของ OBS Overlay (ใช้ร่วมกันระหว่างหน้า Overlay และหน้า Studio)

export type OverlayPos =
  | "bottom-left" | "bottom-center" | "bottom-right"
  | "top-left" | "top-center" | "top-right"
  | "middle-left" | "middle-right" | "center";

export type OverlayEntrance = "pop" | "slide" | "flip" | "drop";

export interface OverlayConfig {
  pos: OverlayPos;
  size: number;
  anim: OverlayEntrance;
  gif: string;
  eq: boolean;
  glow: boolean;
  shadow: boolean;
  notes: boolean;
  mode: "live" | "preview";
}

export const DEFAULT_CONFIG: OverlayConfig = {
  pos: "bottom-right",
  size: 220,
  anim: "pop",
  gif: "/mascot.gif",
  eq: true,
  glow: true,
  shadow: true,
  notes: true,
  mode: "live",
};

const POS_LIST: OverlayPos[] = [
  "bottom-left", "bottom-center", "bottom-right",
  "top-left", "top-center", "top-right",
  "middle-left", "middle-right", "center",
];
const ANIM_LIST: OverlayEntrance[] = ["pop", "slide", "flip", "drop"];

// Description: อ่านค่าตั้งค่าจาก query string ของ URL overlay
export function parseConfig(search: string): OverlayConfig {
  const p = new URLSearchParams(search);
  const cfg: OverlayConfig = { ...DEFAULT_CONFIG };
  const pos = p.get("pos") as OverlayPos | null;
  if (pos && POS_LIST.includes(pos)) cfg.pos = pos;
  const anim = p.get("anim") as OverlayEntrance | null;
  if (anim && ANIM_LIST.includes(anim)) cfg.anim = anim;
  const size = Number(p.get("size"));
  if (Number.isFinite(size) && size >= 80 && size <= 600) cfg.size = size;
  const gif = p.get("gif");
  if (gif !== null) cfg.gif = gif;
  const bool = (k: string, d: boolean) => {
    const v = p.get(k);
    return v === null ? d : v === "1" || v === "true";
  };
  cfg.eq = bool("eq", cfg.eq);
  cfg.glow = bool("glow", cfg.glow);
  cfg.shadow = bool("shadow", cfg.shadow);
  cfg.notes = bool("notes", cfg.notes);
  cfg.mode = p.get("mode") === "preview" ? "preview" : "live";
  return cfg;
}

// Description: ประกอบ URL สำหรับใส่ใน OBS Browser Source จากค่าตั้งค่าปัจจุบัน
export function buildUrl(origin: string, cfg: OverlayConfig): string {
  const p = new URLSearchParams();
  p.set("pos", cfg.pos);
  p.set("size", String(cfg.size));
  p.set("anim", cfg.anim);
  p.set("gif", cfg.gif);
  p.set("eq", cfg.eq ? "1" : "0");
  p.set("glow", cfg.glow ? "1" : "0");
  p.set("shadow", cfg.shadow ? "1" : "0");
  p.set("notes", cfg.notes ? "1" : "0");
  if (cfg.mode === "preview") p.set("mode", "preview");
  return `${origin}/overlay?${p.toString()}`;
}
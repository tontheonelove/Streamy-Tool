"use client";

import { useCallback, useEffect, useState, useRef } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8100";

type HealthStatus = "loading" | "success" | "error";

type Features = {
  tts: {
    enabled: boolean;
    default_voice: string;
    rate: number;
    volume: number;
    auto_language?: {
      enabled: boolean;
      voice_th: string;
      voice_en: string;
    };
    voice_per_role?: {
      enabled: boolean;
      superchat: string;
      member: string;
      mod: string;
      normal: string;
    };
  };
  queue: {
    enabled: boolean;
    max_size: number;
    auto_play: boolean;
    cooldown_sec: number;
    dedupe_window_sec: number;
    burst_max: number;
  };
  youtube: {
    enabled: boolean;
    auto_reconnect: boolean;
  };
  overlay: {
    enabled: boolean;
    show_text: boolean;
    animation: string;
  };
  filters: {
    skip_links: boolean;
    strip_emoji: boolean;
    max_length: number;
    bad_words: string[];
  };
};

type Preset = {
  name: string;
  description: string;
  features: Features;
  created_at?: string;
};

type QueueStatus = {
  is_playing: boolean;
  current_text: string | null;
  queue_count: number;
  next_up: string | null;
  max_size: number;
  progress: number;
};

type VoiceInfo = {
  id: string;
  name: string;
  language: string;
  gender: string;
  provider: string;
  description: string;
};

type SFX = {
  id: string;
  name: string;
  filename: string;
  hotkey?: string;
  volume: number;
  category: string;
};

const STYLES = `
@keyframes gradient-shift {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

@keyframes glow-pulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}

@keyframes slide-in {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-10px); }
}

.gradient-text {
  background: linear-gradient(90deg, #22d3ee, #818cf8, #e879f9);
  background-size: 200% auto;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: gradient-shift 3s ease infinite;
}

.gradient-border {
  position: relative;
  background: linear-gradient(135deg, rgba(11, 18, 32, 0.85), rgba(16, 26, 48, 0.85));
}

.gradient-border::before {
  content: '';
  position: absolute;
  inset: 0;
  padding: 1.5px;
  background: linear-gradient(135deg, #22d3ee, #818cf8, #e879f9);
  border-radius: inherit;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}

.btn-gradient {
  background: linear-gradient(135deg, #22d3ee, #818cf8);
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.btn-gradient::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #818cf8, #e879f9);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.btn-gradient:hover::before {
  opacity: 1;
}

.btn-gradient:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(129, 140, 248, 0.4);
}

.btn-gradient > * {
  position: relative;
  z-index: 1;
}

.card-glow {
  box-shadow: 
    0 4px 20px rgba(34, 211, 238, 0.15),
    0 0 40px rgba(129, 140, 248, 0.1);
  transition: all 0.3s ease;
}

.card-glow:hover {
  box-shadow: 
    0 8px 32px rgba(34, 211, 238, 0.25),
    0 0 60px rgba(129, 140, 248, 0.15);
  transform: translateY(-2px);
}

.input-glow:focus {
  box-shadow: 0 0 0 3px rgba(34, 211, 238, 0.3);
  border-color: #22d3ee;
}

.progress-glow {
  background: linear-gradient(90deg, #22d3ee, #818cf8, #e879f9);
  background-size: 200% 100%;
  animation: gradient-shift 2s ease infinite;
  box-shadow: 0 0 12px rgba(34, 211, 238, 0.6);
}

.badge-glow {
  animation: glow-pulse 2s ease-in-out infinite;
}

.float-animation {
  animation: float 3s ease-in-out infinite;
}

.slide-in-animation {
  animation: slide-in 0.5s ease-out;
}

.mesh-bg {
  background: 
    radial-gradient(at 15% 0%, rgba(34, 211, 238, 0.15) 0px, transparent 50%),
    radial-gradient(at 85% 10%, rgba(232, 121, 249, 0.15) 0px, transparent 50%),
    radial-gradient(at 50% 100%, rgba(163, 230, 53, 0.08) 0px, transparent 50%);
}

.grain-overlay {
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.05'/%3E%3C/svg%3E");
}
`;

function VoiceDropdownSelector({ features, updateFeature }: { 
  features: Features; 
  updateFeature: (feature: string, key: string, value: any) => void 
}) {
  const [voices, setVoices] = useState<VoiceInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVoices = async () => {
      try {
        const response = await fetch(`${API_URL}/api/voice/list`);
        if (response.ok) {
          setVoices(await response.json());
        }
      } catch (err) {
        console.error('Failed to fetch voices:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchVoices();
  }, []);

  const thaiVoices = voices.filter(v => v.language.startsWith('th'));
  const englishVoices = voices.filter(v => v.language.startsWith('en'));

  if (loading) {
    return <div className="text-sm text-slate-400">Loading voices...</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-4">
      <div>
        <label className="text-xs text-cyan-300 mb-2 block">Thai Voice</label>
        <select
          value={features.tts?.auto_language?.voice_th || 'th-TH-NiwatNeural'}
          onChange={(e) => updateFeature('tts', 'auto_language', {
            ...features.tts?.auto_language,
            enabled: true,
            voice_th: e.target.value
          })}
          className="w-full rounded-lg bg-zinc-900 border border-zinc-700 p-2 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
        >
          {thaiVoices.map(v => (
            <option key={v.id} value={v.id}>
              {v.name} ({v.provider})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs text-cyan-300 mb-2 block">English Voice</label>
        <select
          value={features.tts?.auto_language?.voice_en || 'en-US-ChristopherNeural'}
          onChange={(e) => updateFeature('tts', 'auto_language', {
            ...features.tts?.auto_language,
            enabled: true,
            voice_en: e.target.value
          })}
          className="w-full rounded-lg bg-zinc-900 border border-zinc-700 p-2 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
        >
          {englishVoices.map(v => (
            <option key={v.id} value={v.id}>
              {v.name} ({v.provider})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function VoicePerRoleDropdownSelector({ features, updateFeature }: { 
  features: Features; 
  updateFeature: (feature: string, key: string, value: any) => void 
}) {
  const [voices, setVoices] = useState<VoiceInfo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVoices = async () => {
      try {
        const response = await fetch(`${API_URL}/api/voice/list`);
        if (response.ok) {
          setVoices(await response.json());
        }
      } catch (err) {
        console.error('Failed to fetch voices:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchVoices();
  }, []);

  const thaiVoices = voices.filter(v => v.language.startsWith('th'));

  if (loading) {
    return <div className="text-sm text-slate-400">Loading voices...</div>;
  }

  const roles = [
    { key: 'superchat', label: 'Super Chat', color: 'amber-300' },
    { key: 'member', label: 'Member', color: 'emerald-300' },
    { key: 'mod', label: 'Mod', color: 'sky-300' },
    { key: 'normal', label: 'Normal', color: 'zinc-300' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-4">
      {roles.map((role) => (
        <div key={role.key}>
          <label className={`text-xs ${role.color} mb-2 block font-semibold`}>{role.label}</label>
          <select
            value={(features.tts?.voice_per_role as any)?.[role.key] || 'th-TH-NiwatNeural'}
            onChange={(e) => updateFeature('tts', 'voice_per_role', {
              ...features.tts?.voice_per_role,
              enabled: true,
              [role.key]: e.target.value
            })}
            className="w-full rounded-lg bg-zinc-900 border border-zinc-700 p-2 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {thaiVoices.map(v => (
              <option key={v.id} value={v.id}>
                {v.name} ({v.provider})
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  const [healthStatus, setHealthStatus] = useState<HealthStatus>("loading");
  const [text, setText] = useState("ข้อความนี้สำหรับทดสอบ");
  const [isGenerating, setIsGenerating] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string>("");
  const [queueStatus, setQueueStatus] = useState<QueueStatus | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [isYoutubeRunning, setIsYoutubeRunning] = useState(false);
  const [features, setFeatures] = useState<Features | null>(null);
  const [presets, setPresets] = useState<Record<string, Preset>>({});
  const [sfxList, setSfxList] = useState<SFX[]>([]);
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const [sfxOpen, setSfxOpen] = useState(false);

  const checkHealth = useCallback(async () => {
    try {
      setHealthStatus("loading");
      const response = await fetch(`${API_URL}/api/health`);
      if (!response.ok) throw new Error("Backend down");
      setHealthStatus("success");
    } catch {
      setHealthStatus("error");
    }
  }, []);

  const fetchFeatures = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/features`);
      if (response.ok) {
        setFeatures(await response.json());
      }
    } catch (err) {}
  }, []);

  const fetchPresets = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/presets`);
      if (response.ok) {
        setPresets(await response.json());
      }
    } catch (err) {}
  }, []);

  const fetchSFX = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/soundboard/list`);
      if (response.ok) {
        setSfxList(await response.json());
      }
    } catch (err) {}
  }, []);

  useEffect(() => {
    checkHealth();
    fetchFeatures();
    fetchPresets();
    fetchSFX();
  }, [checkHealth, fetchFeatures, fetchPresets, fetchSFX]);

  const handleTestVoice = async () => {
    if (!text.trim()) {
      setError("กรุณาใส่ข้อความ");
      return;
    }
    setError("");
    setIsGenerating(true);
    setAudioUrl(null);
    try {
      const response = await fetch(`${API_URL}/api/tts/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      setAudioUrl(`${API_URL}${data.audio_url}`);
    } catch (err: any) {
      setError(`เกิดข้อผิดพลาด: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendToOverlay = async () => {
    if (!text.trim()) {
      setError("กรุณาใส่ข้อความ");
      return;
    }
    setError("");
    setIsGenerating(true);
    try {
      const response = await fetch(`${API_URL}/api/overlay/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setText("");
    } catch (err: any) {
      setError(`เกิดข้อผิดพลาด: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const fetchQueueStatus = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/queue/status`);
      if (response.ok) setQueueStatus(await response.json());
    } catch (err) {}
  }, []);

  useEffect(() => {
    fetchQueueStatus();
    intervalRef.current = setInterval(fetchQueueStatus, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchQueueStatus]);

  const handleSkip = async () => {
    await fetch(`${API_URL}/api/queue/skip`, { method: "POST" });
  };

  const handleClear = async () => {
    await fetch(`${API_URL}/api/queue/clear`, { method: "POST" });
  };

  const fetchYoutubeStatus = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/youtube/status`);
      if (response.ok) {
        const data = await response.json();
        setIsYoutubeRunning(data.is_running);
      }
    } catch (err) {}
  }, []);

  useEffect(() => {
    fetchYoutubeStatus();
    const interval = setInterval(fetchYoutubeStatus, 2000);
    return () => clearInterval(interval);
  }, [fetchYoutubeStatus]);

  const handleStartYoutube = async () => {
    if (!youtubeUrl.trim()) return;
    await fetch(`${API_URL}/api/youtube/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ video_id: youtubeUrl }),
    });
  };

  const handleStopYoutube = async () => {
    await fetch(`${API_URL}/api/youtube/stop`, { method: "POST" });
  };

  const updateFeature = async (feature: string, key: string, value: any) => {
    try {
      await fetch(`${API_URL}/api/features/${feature}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: value }),
      });
      fetchFeatures();
    } catch (err) {}
  };

  const toggleFeature = async (feature: string, enabled: boolean) => {
    try {
      await fetch(`${API_URL}/api/features/${feature}/toggle?enabled=${enabled}`, {
        method: "POST",
      });
      fetchFeatures();
    } catch (err) {}
  };

  const savePreset = async () => {
    const name = prompt("ชื่อ preset:");
    if (!name) return;
    const preset_id = name.toLowerCase().replace(/\s+/g, "_");
    try {
      await fetch(`${API_URL}/api/presets/${preset_id}?name=${encodeURIComponent(name)}&description=`, {
        method: "POST",
      });
      fetchPresets();
    } catch (err) {}
  };

  const loadPreset = async (preset_id: string) => {
    try {
      await fetch(`${API_URL}/api/presets/${preset_id}/load`, {
        method: "PUT",
      });
      fetchFeatures();
    } catch (err) {}
  };

  const deletePreset = async (preset_id: string) => {
    if (!confirm("ลบ preset นี้?")) return;
    try {
      await fetch(`${API_URL}/api/presets/${preset_id}`, {
        method: "DELETE",
      });
      fetchPresets();
    } catch (err) {}
  };

  const playSFX = async (sfx_id: string) => {
    try {
      await fetch(`${API_URL}/api/soundboard/play/${sfx_id}`, {
        method: "POST",
      });
    } catch (err) {}
  };

  const deleteSFX = async (sfx_id: string) => {
    if (!confirm("ลบ SFX นี้?")) return;
    try {
      await fetch(`${API_URL}/api/soundboard/${sfx_id}`, {
        method: "DELETE",
      });
      fetchSFX();
    } catch (err) {}
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      <style>{STYLES}</style>
      <div className="fixed inset-0 mesh-bg" />
      <div className="fixed inset-0 grain-overlay pointer-events-none" />
      
      <div className="relative z-10 flex items-center justify-center p-6 min-h-screen">
        <div className="w-full max-w-4xl space-y-6 slide-in-animation">
          
          <div className="gradient-border rounded-3xl p-8 card-glow backdrop-blur-xl">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-6">
                <div className="float-animation">
                  <svg width="60" height="60" viewBox="0 0 200 200" className="drop-shadow-[0_0_20px_rgba(34,211,238,0.6)]">
                    <defs>
                      <linearGradient id="logoGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#22d3ee" />
                        <stop offset="55%" stopColor="#818cf8" />
                        <stop offset="100%" stopColor="#e879f9" />
                      </linearGradient>
                    </defs>
                    <circle cx="100" cy="112" r="62" fill="url(#logoGrad)" />
                    <circle cx="100" cy="112" r="50" fill="#0b1220" />
                    <ellipse cx="80" cy="104" rx="9" ry="12" fill="#22d3ee" />
                    <ellipse cx="120" cy="104" rx="9" ry="12" fill="#22d3ee" />
                    <path d="M86 130 q14 12 28 0" fill="none" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-4xl font-bold gradient-text mb-2">Streamy Tool</h1>
                  <p className="text-sm text-slate-400">เครื่องมือครบ จบในที่เดียว สำหรับ Streamer</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <a
                  href="/studio"
                  className="btn-gradient rounded-xl px-6 py-3 text-sm font-bold text-white shadow-lg"
                >
                  <span className="flex items-center gap-2">
                    🎨 Overlay Studio
                  </span>
                </a>
                
                <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                  healthStatus === 'success' 
                    ? 'bg-emerald-500/20 border border-emerald-500/50' 
                    : healthStatus === 'error'
                    ? 'bg-red-500/20 border border-red-500/50'
                    : 'bg-slate-500/20 border border-slate-500/50'
                }`}>
                  <span className={`w-2 h-2 rounded-full badge-glow ${
                    healthStatus === 'success' ? 'bg-emerald-400' : 
                    healthStatus === 'error' ? 'bg-red-400' : 'bg-slate-400'
                  }`} />
                  <span className={`text-sm font-semibold ${
                    healthStatus === 'success' ? 'text-emerald-300' : 
                    healthStatus === 'error' ? 'text-red-300' : 'text-slate-300'
                  }`}>
                    {healthStatus === 'success' ? 'Connected' : healthStatus === 'error' ? 'Error' : 'Connecting...'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="gradient-border rounded-2xl overflow-hidden card-glow backdrop-blur-xl">
            <button
              onClick={() => setFeaturesOpen(!featuresOpen)}
              className="w-full px-6 py-5 flex items-center justify-between hover:bg-slate-800/30 transition-all group"
            >
              <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-3">
                <span className="text-3xl">⚙️</span>
                <span>Features Control</span>
              </h2>
              <span className={`text-3xl transform transition-transform duration-300 text-cyan-400 ${featuresOpen ? 'rotate-180' : ''}`}>
                ▼
              </span>
            </button>

            {featuresOpen && features && (
              <div className="px-6 pb-6 space-y-6 slide-in-animation">
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-cyan-300 flex items-center gap-2">
                      <span>📦</span>
                      <span>Presets</span>
                    </h3>
                    <button
                      onClick={savePreset}
                      className="btn-gradient px-4 py-2 text-sm font-bold text-white rounded-lg shadow-lg"
                    >
                      <span className="flex items-center gap-2">
                        💾 Save Current
                      </span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {Object.entries(presets).map(([id, preset]) => (
                      <div key={id} className="gradient-border rounded-xl p-4 bg-slate-900/50 hover:bg-slate-800/50 transition-all">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => loadPreset(id)}
                            className="flex-1 text-left text-sm font-semibold text-slate-200 hover:text-cyan-300 transition-colors"
                          >
                            {preset.name}
                          </button>
                          <button
                            onClick={() => deletePreset(id)}
                            className="text-red-400 hover:text-red-300 text-lg transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 p-5 rounded-xl bg-slate-900/40 border border-slate-700/50">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-purple-300 flex items-center gap-2">
                      <span>🔊</span>
                      <span>TTS</span>
                    </h3>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={features.tts?.enabled || false}
                        onChange={(e) => toggleFeature('tts', e.target.checked)}
                        className="w-5 h-5 rounded accent-cyan-500"
                      />
                      <span className="text-sm font-semibold text-slate-200">Enabled</span>
                    </label>
                  </div>
                  {features.tts?.enabled && (
                    <div className="space-y-4 mt-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-semibold text-cyan-300 mb-2 block">
                            Speed: {features.tts.rate}x
                          </label>
                          <input
                            type="range"
                            min="0.5"
                            max="2"
                            step="0.1"
                            value={features.tts.rate}
                            onChange={(e) => updateFeature('tts', 'rate', parseFloat(e.target.value))}
                            className="w-full accent-cyan-500"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-semibold text-cyan-300 mb-2 block">
                            Volume: {Math.round(features.tts.volume * 100)}%
                          </label>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={features.tts.volume}
                            onChange={(e) => updateFeature('tts', 'volume', parseFloat(e.target.value))}
                            className="w-full accent-cyan-500"
                          />
                        </div>
                      </div>
                      
                      <div className="pt-4 border-t border-slate-700/50">
                        <label className="flex items-center gap-3 cursor-pointer mb-4">
                          <input
                            type="checkbox"
                            checked={features.tts?.auto_language?.enabled || false}
                            onChange={(e) => updateFeature('tts', 'auto_language', {
                              ...features.tts?.auto_language,
                              enabled: e.target.checked
                            })}
                            className="w-5 h-5 rounded accent-cyan-500"
                          />
                          <span className="text-sm font-semibold text-slate-200">Auto Language Detection</span>
                        </label>
                        
                        {features.tts?.auto_language?.enabled && (
                          <VoiceDropdownSelector
                            features={features}
                            updateFeature={updateFeature}
                          />
                        )}
                      </div>

                      <div className="pt-4 border-t border-slate-700/50">
                        <label className="flex items-center gap-3 cursor-pointer mb-4">
                          <input
                            type="checkbox"
                            checked={features.tts?.voice_per_role?.enabled || false}
                            onChange={(e) => updateFeature('tts', 'voice_per_role', {
                              ...features.tts?.voice_per_role,
                              enabled: e.target.checked
                            })}
                            className="w-5 h-5 rounded accent-purple-500"
                          />
                          <span className="text-sm font-semibold text-slate-200">Voice per Role</span>
                        </label>
                        
                        {features.tts?.voice_per_role?.enabled && (
                          <VoicePerRoleDropdownSelector
                            features={features}
                            updateFeature={updateFeature}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4 p-5 rounded-xl bg-slate-900/40 border border-slate-700/50">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-pink-300 flex items-center gap-2">
                      <span>📋</span>
                      <span>Queue</span>
                    </h3>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={features.queue?.enabled || false}
                        onChange={(e) => toggleFeature('queue', e.target.checked)}
                        className="w-5 h-5 rounded accent-pink-500"
                      />
                      <span className="text-sm font-semibold text-slate-200">Enabled</span>
                    </label>
                  </div>
                  {features.queue?.enabled && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <div>
                        <label className="text-sm font-semibold text-pink-300 mb-2 block">
                          Max Size: {features.queue.max_size}
                        </label>
                        <input
                          type="range"
                          min="5"
                          max="50"
                          step="1"
                          value={features.queue.max_size}
                          onChange={(e) => updateFeature('queue', 'max_size', parseInt(e.target.value))}
                          className="w-full accent-pink-500"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-pink-300 mb-2 block">
                          Cooldown: {features.queue.cooldown_sec}s
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="30"
                          step="1"
                          value={features.queue.cooldown_sec}
                          onChange={(e) => updateFeature('queue', 'cooldown_sec', parseFloat(e.target.value))}
                          className="w-full accent-pink-500"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4 p-5 rounded-xl bg-slate-900/40 border border-slate-700/50">
                  <h3 className="text-lg font-bold text-emerald-300 flex items-center gap-2">
                    <span>🚫</span>
                    <span>Filters</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={features.filters?.skip_links || false}
                        onChange={(e) => updateFeature('filters', 'skip_links', e.target.checked)}
                        className="w-5 h-5 rounded accent-emerald-500"
                      />
                      <span className="text-sm font-semibold text-slate-200">Skip Links</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={features.filters?.strip_emoji || false}
                        onChange={(e) => updateFeature('filters', 'strip_emoji', e.target.checked)}
                        className="w-5 h-5 rounded accent-emerald-500"
                      />
                      <span className="text-sm font-semibold text-slate-200">Strip Emoji</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="gradient-border rounded-2xl overflow-hidden card-glow backdrop-blur-xl">
            <button
              onClick={() => setSfxOpen(!sfxOpen)}
              className="w-full px-6 py-5 flex items-center justify-between hover:bg-slate-800/30 transition-all group"
            >
              <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-3">
                <span className="text-3xl">🎵</span>
                <span>Soundboard</span>
              </h2>
              <span className={`text-3xl transform transition-transform duration-300 text-cyan-400 ${sfxOpen ? 'rotate-180' : ''}`}>
                ▼
              </span>
            </button>

            {sfxOpen && (
              <div className="px-6 pb-6 space-y-6 slide-in-animation">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {sfxList.map((sfx) => (
                    <div key={sfx.id} className="gradient-border rounded-xl p-4 bg-slate-900/50 hover:bg-slate-800/50 transition-all">
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => playSFX(sfx.id)}
                          className="btn-gradient rounded-lg px-4 py-3 text-sm font-bold text-white shadow-lg"
                        >
                          <span className="flex items-center justify-center gap-2">
                            ▶️ {sfx.name}
                          </span>
                        </button>
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span>{sfx.hotkey || 'No hotkey'}</span>
                          <button
                            onClick={() => deleteSFX(sfx.id)}
                            className="text-red-400 hover:text-red-300 transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {sfxList.length === 0 && (
                  <p className="text-sm text-slate-400 text-center py-4">
                    ยังไม่มี SFX · ดาวน์โหลดไฟล์เสียง .mp3 แล้ววางใน <code className="text-cyan-300">backend/data/soundboard/</code>
                  </p>
                )}
                <p className="text-xs text-slate-500 italic">
                  💡 คลิกปุ่มเพื่อเล่น SFX · เสียงจะถูกส่งไปยัง Overlay อัตโนมัติ
                </p>
              </div>
            )}
          </div>

          <div className="gradient-border rounded-2xl p-6 card-glow backdrop-blur-xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-3">
                <span className="text-3xl">📺</span>
                <span>YouTube Live Chat</span>
              </h2>
              <span className={`px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2 ${
                isYoutubeRunning 
                  ? 'bg-red-500/20 border border-red-500/50 text-red-300' 
                  : 'bg-slate-700/50 border border-slate-600/50 text-slate-400'
              }`}>
                <span className={`w-2 h-2 rounded-full badge-glow ${isYoutubeRunning ? 'bg-red-400' : 'bg-slate-500'}`} />
                {isYoutubeRunning ? "🔴 LIVE" : "⚪ OFFLINE"}
              </span>
            </div>

            <div className="space-y-4">
              <input
                type="text"
                className="w-full rounded-xl bg-slate-900/80 border-2 border-slate-700/50 p-4 text-slate-100 input-glow focus:outline-none transition-all"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="วาง URL หรือ Video ID ของ YouTube Live..."
                disabled={isYoutubeRunning}
              />

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={handleStartYoutube}
                  disabled={isYoutubeRunning || !youtubeUrl.trim()}
                  className="btn-gradient rounded-xl px-5 py-4 text-sm font-bold text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                >
                  <span className="flex items-center justify-center gap-2">
                    ▶️ เริ่มดึงแชท
                  </span>
                </button>
                <button
                  onClick={handleStopYoutube}
                  disabled={!isYoutubeRunning}
                  className="rounded-xl bg-slate-700 hover:bg-slate-600 px-5 py-4 text-sm font-bold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="flex items-center justify-center gap-2">
                    ⏹️ หยุดดึงแชท
                  </span>
                </button>
              </div>
              <p className="text-xs text-slate-500 italic mt-2">
                💡 ทริค: สามารถวาง URL คลิป VOD ที่มี Chat Replay เพื่อทดสอบระบบได้
              </p>
            </div>
          </div>

          <div className="gradient-border rounded-2xl p-6 card-glow backdrop-blur-xl">
            <h2 className="text-2xl font-bold text-slate-100 mb-6 flex items-center gap-3">
              <span className="text-3xl">🎮</span>
              <span>แผงควบคุมข้อความ</span>
            </h2>
            <div className="space-y-4">
              <textarea
                className="w-full h-28 rounded-xl bg-slate-900/80 border-2 border-slate-700/50 p-4 text-slate-100 input-glow focus:outline-none transition-all resize-none"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="พิมพ์ข้อความเพื่อทดสอบ..."
              />
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={handleTestVoice}
                  disabled={isGenerating}
                  className="rounded-xl bg-slate-700 hover:bg-slate-600 px-5 py-4 text-sm font-bold text-white transition-all disabled:opacity-50"
                >
                  <span className="flex items-center justify-center gap-2">
                    {isGenerating ? "⏳ ..." : "🔊 ทดสอบเสียง"}
                  </span>
                </button>
                <button
                  onClick={handleSendToOverlay}
                  disabled={isGenerating}
                  className="btn-gradient rounded-xl px-5 py-4 text-sm font-bold text-white disabled:opacity-50 shadow-lg"
                >
                  <span className="flex items-center justify-center gap-2">
                    {isGenerating ? "⏳ ..." : "🚀 ส่งไป Overlay"}
                  </span>
                </button>
              </div>
              {error && (
                <div className="p-4 rounded-xl bg-red-500/20 border border-red-500/50">
                  <p className="text-sm text-red-300">{error}</p>
                </div>
              )}
            </div>
          </div>

          <div className="gradient-border rounded-2xl p-6 card-glow backdrop-blur-xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-3">
                <span className="text-3xl">📊</span>
                <span>สถานะระบบคิว</span>
              </h2>
              <span className={`px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2 ${
                queueStatus?.is_playing 
                  ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-300' 
                  : 'bg-slate-700/50 border border-slate-600/50 text-slate-400'
              }`}>
                <span className={`w-2 h-2 rounded-full badge-glow ${queueStatus?.is_playing ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                {queueStatus?.is_playing ? "🟢 กำลังอ่าน" : "⚪ Idle"}
              </span>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex justify-between text-sm font-semibold">
                  <span className="text-slate-300">Progress</span>
                  <span className="text-cyan-300">{queueStatus?.progress ?? 0}%</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-4 overflow-hidden shadow-inner">
                  <div
                    className="progress-glow h-4 rounded-full transition-all duration-500 relative"
                    style={{ width: `${queueStatus?.progress ?? 0}%` }}
                  >
                    <div className="absolute inset-0 bg-white/20 animate-pulse" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-700/50">
                  <p className="text-cyan-300 text-xs font-bold uppercase mb-2">กำลังอ่าน</p>
                  <p className="text-slate-100 font-semibold truncate">{queueStatus?.current_text || "-"}</p>
                </div>
                <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-700/50">
                  <p className="text-pink-300 text-xs font-bold uppercase mb-2">
                    รอคิว ({queueStatus?.queue_count ?? 0}/{queueStatus?.max_size ?? 10})
                  </p>
                  <p className="text-slate-100 font-semibold truncate">{queueStatus?.next_up || "ว่าง"}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <button
                  onClick={handleSkip}
                  disabled={!queueStatus?.is_playing}
                  className="rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-3 text-sm font-bold text-white transition-all disabled:opacity-50 shadow-lg"
                >
                  <span className="flex items-center justify-center gap-2">
                    ⏭️ Skip
                  </span>
                </button>
                <button
                  onClick={handleClear}
                  disabled={(queueStatus?.queue_count ?? 0) === 0 && !queueStatus?.is_playing}
                  className="rounded-xl bg-red-600 hover:bg-red-500 px-4 py-3 text-sm font-bold text-white transition-all disabled:opacity-50 shadow-lg"
                >
                  <span className="flex items-center justify-center gap-2">
                    🗑️ Clear
                  </span>
                </button>
              </div>
            </div>
          </div>

          {audioUrl && (
            <div className="gradient-border rounded-2xl p-6 card-glow backdrop-blur-xl slide-in-animation">
              <h3 className="text-lg font-bold text-emerald-300 mb-4 flex items-center gap-2">
                <span>🎵</span>
                <span>เสียงที่สร้างสำเร็จ</span>
              </h3>
              <audio controls src={audioUrl} className="w-full" autoPlay />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
"use client";

import { useState, useRef, useCallback, useEffect, type CSSProperties } from "react";
import { analyzeImage, getImageUrl, getAudioUrl, type AnalysisResult } from "@/lib/api";
import {
  Upload, AlertTriangle, CheckCircle2, AlertCircle,
  Volume2, ArrowLeft, ArrowRight, ArrowUp, StopCircle,
  Loader2, Eye, Activity, Navigation, RefreshCw, X
} from "lucide-react";

// ── Helpers ────────────────────────────────────────────────────────────────────
const LABEL_CONFIG = {
  Safe:    { color: "text-safe",    bg: "bg-safe/10",    border: "border-safe/30",    glow: "glow-safe",    icon: CheckCircle2 },
  Caution: { color: "text-caution", bg: "bg-caution/10", border: "border-caution/30", glow: "glow-caution", icon: AlertTriangle },
  Danger:  { color: "text-danger",  bg: "bg-danger/10",  border: "border-danger/30",  glow: "glow-danger",  icon: AlertCircle },
};

function DirectionArrow({ direction }: { direction: string }) {
  const d = direction.toLowerCase();
  const cls = "w-10 h-10 text-accent";
  if (d.includes("left"))  return <ArrowLeft  className={cls} />;
  if (d.includes("right")) return <ArrowRight className={cls} />;
  if (d.includes("stop"))  return <StopCircle className="w-10 h-10 text-danger" />;
  return <ArrowUp className={cls} />;
}

function MetricBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs font-mono text-slate-400">
        <span>{label}</span>
        <span>{value.toFixed(1)}%</span>
      </div>
      <div className="h-1.5 bg-border rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full progress-fill`}
          style={{ "--target-w": `${value}%` } as CSSProperties}
        />
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function HomePage() {
  const [dragOver, setDragOver]   = useState(false);
  const [preview, setPreview]     = useState<string | null>(null);
  const [file, setFile]           = useState<File | null>(null);
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState<AnalysisResult | null>(null);
  const [error, setError]         = useState<string | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [loadingMsg, setLoadingMsg]     = useState("Initialising…");
  const [apiOnline, setApiOnline]       = useState<boolean | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef     = useRef<HTMLAudioElement>(null);

  // Loading messages cycle
  const LOADING_MSGS = [
    "Loading DeepLabV3 model…",
    "Running segmentation…",
    "Calculating fuzzy safety score…",
    "Generating directional guidance…",
    "Building audio narration…",
  ];

  useEffect(() => {
    if (!loading) return;
    let i = 0;
    const id = setInterval(() => {
      i = (i + 1) % LOADING_MSGS.length;
      setLoadingMsg(LOADING_MSGS[i]);
    }, 3500);
    return () => clearInterval(id);
  }, [loading]);

  // File handling
  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith("image/")) {
      setError("Please upload an image file (JPG or PNG).");
      return;
    }
    setFile(f);
    setResult(null);
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  };

  // Analyse
  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setLoadingMsg(LOADING_MSGS[0]);
    try {
      const res = await analyzeImage(file);
      setResult(res);
    } catch (e: any) {
      setError(e.message || "Analysis failed. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  // Audio
  const handlePlayAudio = () => {
    if (!result || !audioRef.current) return;
    if (audioPlaying) {
      audioRef.current.pause();
      setAudioPlaying(false);
    } else {
      audioRef.current.src = getAudioUrl(result.audio_url);
      audioRef.current.play();
      setAudioPlaying(true);
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const cfg = result ? LABEL_CONFIG[result.label] : null;

  return (
    <div className="min-h-screen bg-obsidian relative z-10">
      <div className="scanline" />

      {/* Hidden audio element */}
      <audio
        ref={audioRef}
        onEnded={() => setAudioPlaying(false)}
        className="hidden"
      />

      {/* ── Header ── */}
      <header className="border-b border-border/60 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/30 flex items-center justify-center">
            <Eye className="w-4 h-4 text-accent" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">VisionSafe</h1>
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
              AI Navigation Assistant
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-500">
          <Activity className="w-3 h-3 text-accent animate-pulse" />
          <span>DeepLabV3 · Fuzzy Reasoning · gTTS</span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">

        {/* ── Hero ── */}
        {!result && (
          <div className="text-center space-y-3 pt-4">
            <p className="text-xs font-mono text-accent/70 uppercase tracking-[0.2em]">
              Semantic Segmentation · Spatial Awareness · Voice Guidance
            </p>
            <h2 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
              See the path ahead.<br />
              <span className="text-accent">Hear what's safe.</span>
            </h2>
            <p className="text-slate-400 text-base max-w-xl mx-auto leading-relaxed">
              Upload a street scene image. The AI segments it, scores safety with
              fuzzy logic, gives directional guidance, and speaks the result aloud.
            </p>
          </div>
        )}

        {/* ── Upload + Result layout ── */}
        <div className={`grid gap-6 ${result ? "lg:grid-cols-2" : "max-w-2xl mx-auto"} w-full`}>

          {/* Left: Upload panel */}
          <div className="space-y-4">

            {/* Drop Zone */}
            <div
              className={`drop-zone rounded-2xl overflow-hidden cursor-pointer relative ${dragOver ? "dragging" : ""}`}
              style={{ minHeight: 320 }}
              onClick={() => !loading && fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onInputChange}
              />

              {preview ? (
                <>
                  <img
                    src={preview}
                    alt="Preview"
                    className="w-full h-80 object-cover"
                  />
                  {/* Reset button */}
                  <button
                    onClick={(e) => { e.stopPropagation(); reset(); }}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 border border-white/10 flex items-center justify-center hover:bg-black/80 transition-colors"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-80 gap-4 p-8">
                  <div className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center">
                    <Upload className="w-7 h-7 text-accent/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-white font-semibold">Drop a street image here</p>
                    <p className="text-slate-500 text-sm mt-1">or click to browse · JPG, PNG</p>
                  </div>
                  <p className="text-xs font-mono text-slate-600 uppercase tracking-widest">
                    Best results with outdoor scenes
                  </p>
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-start gap-3 bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-sm text-danger">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Analyse button */}
            {file && !loading && !result && (
              <button
                onClick={handleAnalyze}
                className="w-full py-3.5 px-6 rounded-xl bg-accent text-obsidian font-bold text-sm tracking-wide hover:bg-accent/90 active:scale-[0.98] transition-all"
              >
                Analyse Scene →
              </button>
            )}

            {/* Loading */}
            {loading && (
              <div className="result-card px-5 py-4 flex items-center gap-4">
                <Loader2 className="w-5 h-5 text-accent animate-spin flex-shrink-0" />
                <div>
                  <p className="text-sm text-white font-medium">Processing…</p>
                  <p className="text-xs font-mono text-slate-500 mt-0.5">{loadingMsg}</p>
                </div>
              </div>
            )}

            {/* Try again */}
            {result && (
              <button
                onClick={reset}
                className="w-full py-3 px-6 rounded-xl border border-border text-slate-400 text-sm font-medium hover:border-accent/40 hover:text-accent transition-all flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Analyse another image
              </button>
            )}
          </div>

          {/* Right: Results panel */}
          {result && cfg && (
            <div className="space-y-4 animate-fade-up">

              {/* Safety label card */}
              <div className={`result-card ${cfg.border} ${cfg.glow} p-5`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <cfg.icon className={`w-6 h-6 ${cfg.color}`} />
                    <span className={`text-2xl font-extrabold ${cfg.color} tracking-tight`}>
                      {result.label}
                    </span>
                  </div>
                  <span className={`text-xs font-mono px-2.5 py-1 rounded-full ${cfg.bg} ${cfg.color} border ${cfg.border}`}>
                    {result.confidence.toFixed(0)}% confidence
                  </span>
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {result.explanation}
                </p>
              </div>

              {/* Direction + Distance */}
              <div className="grid grid-cols-2 gap-3">
                <div className="result-card p-4 flex flex-col items-center gap-2">
                  <Navigation className="w-4 h-4 text-slate-500" />
                  <DirectionArrow direction={result.direction} />
                  <p className="text-xs font-mono text-slate-400 uppercase tracking-widest">
                    {result.direction}
                  </p>
                </div>
                <div className="result-card p-4 flex flex-col items-center gap-2">
                  <Activity className="w-4 h-4 text-slate-500" />
                  <p className="text-3xl font-extrabold text-white">
                    {result.distance_m}
                    <span className="text-base font-normal text-slate-400 ml-1">m</span>
                  </p>
                  <p className="text-xs font-mono text-slate-400 uppercase tracking-widest">
                    clear path
                  </p>
                </div>
              </div>

              {/* Confidence bar */}
              <div className="result-card p-4 space-y-3">
                <p className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-1">
                  Confidence breakdown
                </p>
                <MetricBar label="Overall confidence" value={result.confidence} color={`bg-${result.label === "Safe" ? "safe" : result.label === "Caution" ? "caution" : "danger"}`} />
              </div>

              {/* Audio narration */}
              <div className="result-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-mono text-slate-500 uppercase tracking-widest">
                    Voice narration
                  </p>
                  <button
                    onClick={handlePlayAudio}
                    className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border transition-all font-medium
                      ${audioPlaying
                        ? "bg-accent/20 border-accent/40 text-accent"
                        : "border-border text-slate-400 hover:border-accent/40 hover:text-accent"
                      }`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    {audioPlaying ? "Playing…" : "Play audio"}
                  </button>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed italic">
                  "{result.narration_text}"
                </p>
              </div>

              {/* Annotated image */}
              <div className="result-card overflow-hidden">
                <div className="px-4 pt-3 pb-2 border-b border-border">
                  <p className="text-xs font-mono text-slate-500 uppercase tracking-widest">
                    Annotated output
                  </p>
                </div>
                <img
                  src={getImageUrl(result.annotated_image_url)}
                  alt="Annotated navigation output"
                  className="w-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>

            </div>
          )}
        </div>

        {/* ── How it works ── (only shown before results) */}
        {!result && !loading && (
          <div className="max-w-2xl mx-auto">
            <p className="text-xs font-mono text-slate-600 uppercase tracking-widest text-center mb-6">
              Pipeline
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { step: "01", label: "Segment", desc: "DeepLabV3 identifies roads, people, vehicles" },
                { step: "02", label: "Score",   desc: "Fuzzy logic computes safety 0–100" },
                { step: "03", label: "Navigate", desc: "L/C/R spatial risk → direction + distance" },
                { step: "04", label: "Narrate", desc: "gTTS converts reasoning to spoken audio" },
              ].map(({ step, label, desc }) => (
                <div key={step} className="result-card p-4 space-y-2">
                  <p className="text-[10px] font-mono text-accent/60">{step}</p>
                  <p className="text-sm font-bold text-white">{label}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border/40 px-6 py-4 mt-10 text-center">
        <p className="text-xs font-mono text-slate-600">
          BML Munjal University · AI Navigation Project · FastAPI + Next.js
        </p>
      </footer>
    </div>
  );
}

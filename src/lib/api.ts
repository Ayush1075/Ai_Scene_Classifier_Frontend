const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface AnalysisResult {
  job_id: string;
  label: "Safe" | "Caution" | "Danger";
  direction: string;
  distance_m: number;
  confidence: number;
  explanation: string;
  narration_text: string;
  annotated_image_url: string;
  audio_url: string;
}

export async function analyzeImage(file: File): Promise<AnalysisResult> {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${API_URL}/analyze`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(err.detail || `Server error: ${res.status}`);
  }

  return res.json();
}

export function getImageUrl(path: string): string {
  return `${API_URL}${path}`;
}

export function getAudioUrl(path: string): string {
  return `${API_URL}${path}`;
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(5000) });
    return res.ok;
  } catch {
    return false;
  }
}

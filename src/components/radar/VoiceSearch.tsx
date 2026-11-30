import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

export function VoiceSearch({ onTranscript, disabled = false }: { onTranscript: (text: string) => void; disabled?: boolean }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const callback = useRef(onTranscript);
  callback.current = onTranscript;
  useEffect(() => {
    const w = window as SpeechWindow;
    setSupported(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
    return () => { const r = recognition.current; if (r) { r.onresult = null; r.onerror = null; r.onend = null; r.abort(); } };
  }, []);
  function toggle() {
    if (listening) { recognition.current?.stop(); return; }
    const w = window as SpeechWindow;
    const Constructor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Constructor) return;
    const r = new Constructor();
    r.lang = "es-CO"; r.continuous = false; r.interimResults = true;
    r.onresult = (e) => { callback.current(Array.from(e.results).map((result) => result[0]?.transcript ?? "").join(" ").trim()); };
    r.onerror = (e) => { setListening(false); setError(e.error === "not-allowed" ? "Permiso de micrófono denegado." : e.error === "no-speech" ? "No se detectó voz." : "No se pudo transcribir el audio. Puedes escribir la consulta."); };
    r.onend = () => setListening(false);
    recognition.current = r;
    setError("");
    try { r.start(); setListening(true); } catch { setError("No se pudo activar el micrófono."); setListening(false); }
  }
  return <div className="flex items-center gap-2">
    <Button type="button" size="icon" variant={listening ? "default" : "outline"} disabled={disabled || !supported} onClick={toggle} title={supported ? listening ? "Detener dictado" : "Dictar consulta; revisar antes de consultar" : "Dictado no disponible en este navegador"} aria-label={listening ? "Detener dictado" : "Dictar consulta"} aria-pressed={listening}>{listening ? <Square className="size-4" /> : <Mic className="size-4" />}</Button>
    {listening && <span role="status" className="text-xs text-primary">Escuchando…</span>}
    {error && <span role="alert" className="max-w-48 text-xs text-destructive">{error}</span>}
  </div>;
}
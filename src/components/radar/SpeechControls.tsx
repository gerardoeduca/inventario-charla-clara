import { useCallback, useEffect, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { speakSpanish, stopSpanish } from "@/lib/speech";

export function useSpeechReader() {
  const [auto, setAuto] = useState(false);
  const [speakingText, setSpeakingText] = useState("");
  const activeSpeech = useRef(0);
  const speak = useCallback((text: string) => {
    const id = ++activeSpeech.current;
    setSpeakingText(text);
    speakSpanish(text, () => {
      if (activeSpeech.current === id) setSpeakingText("");
    });
  }, []);
  const stop = useCallback(() => { activeSpeech.current++; stopSpanish(); setSpeakingText(""); }, []);
  useEffect(() => () => stopSpanish(), []);
  return { auto, setAuto, speaking: Boolean(speakingText), speakingText, speak, stop };
}

export function SpeechControls({ auto, onAuto, speaking, onStop }: { auto: boolean; onAuto: (value: boolean) => void; speaking: boolean; onStop: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Switch id="lectura-automatica" checked={auto} onCheckedChange={onAuto} aria-label="Lectura automática" />
      <Label htmlFor="lectura-automatica" className="text-xs font-normal">Lectura automática</Label>
      {speaking && (
        <Button type="button" size="sm" variant="outline" className="h-8" onClick={onStop} aria-label="Detener la voz">
          <Square className="size-3.5" /> Detener voz
        </Button>
      )}
    </div>
  );
}

export function SpeakButton({ text, speaking, onSpeak, onStop }: { text: string; speaking: boolean; onSpeak: (text: string) => void; onStop: () => void }) {
  return (
    <Button type="button" size="icon" variant="ghost" className="size-7" aria-label={speaking ? "Detener lectura" : "Leer resumen en voz alta"} title={speaking ? "Detener lectura" : "Leer resumen en voz alta"} onClick={speaking ? onStop : () => onSpeak(text)}>
      {speaking ? <Square className="size-4" /> : <Volume2 className="size-4" />}
    </Button>
  );
}

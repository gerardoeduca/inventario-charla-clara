import { useCallback, useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { speakSpanish, stopSpanish } from "@/lib/speech";

export function useSpeechReader() {
  const [auto, setAuto] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const speak = useCallback((text: string) => {
    setSpeaking(true);
    speakSpanish(text, () => setSpeaking(false));
  }, []);
  const stop = useCallback(() => { stopSpanish(); setSpeaking(false); }, []);
  useEffect(() => () => stopSpanish(), []);
  return { auto, setAuto, speaking, speak, stop };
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

export function SpeakButton({ text, onSpeak }: { text: string; onSpeak: (text: string) => void }) {
  return (
    <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="Leer resumen en voz alta" title="Leer resumen en voz alta" onClick={() => onSpeak(text)}>
      <Volume2 className="size-4" />
    </Button>
  );
}

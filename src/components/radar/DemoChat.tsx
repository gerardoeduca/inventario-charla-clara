import { useEffect, useMemo, useState } from "react";
import csv from "@/data/caso4-inventario.csv?raw";
import { answer, isTechnicalLine, validateCsv, type Answer } from "@/lib/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductCard } from "./ProductCard";
import { VoiceSearch } from "./VoiceSearch";
import { FulfillmentPanel } from "./FulfillmentPanel";
import { SpeakButton, SpeechControls, useSpeechReader } from "./SpeechControls";
import { answerSpeech } from "@/lib/speech";

const EXAMPLES = [["Consultar PRD-002-S", "PRD-002-S"], ["Chaqueta ligera en Medellín", "chaqueta ligera en Medellín"], ["Existencias de talla L", "talla L"]] as const;

export function DemoChat() {
  const rows = useMemo(() => validateCsv(csv).rows, []);
  const [msgs, setMsgs] = useState<{ q: string; a: Answer }[]>([]);
  const [q, setQ] = useState("");
  const speech = useSpeechReader();
  useEffect(() => {
    if (!speech.auto || !msgs[0]) return;
    const text = answerSpeech(msgs[0].a);
    if (text) speech.speak(text);
  }, [msgs, speech.auto, speech.speak]);
  const send = (text: string) => {
    const input = text.trim();
    if (!input) return;
    setMsgs((m) => [{ q: input, a: answer(input, { rows, status: "ok" }) }, ...m]);
    setQ("");
  };
  return <section className="space-y-3">
    <p className="text-xs text-muted-foreground">{rows.length} registros de muestra · Solo lectura · Las consultas de la demostración no se guardan.</p>
    <div className="flex flex-wrap gap-1.5" aria-label="Consultas rápidas">{EXAMPLES.map(([label, query]) => <Button key={label} size="sm" variant="outline" className="h-7 rounded-full text-xs" onClick={() => send(query)}>{label}</Button>)}</div>
    <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); send(q); }}>
      <Input value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 basis-64" placeholder="Referencia o producto, talla, color y ciudad" aria-label="Consulta" />
      <VoiceSearch onTranscript={setQ} />
      <SpeechControls auto={speech.auto} onAuto={speech.setAuto} speaking={speech.speaking} onStop={speech.stop} />
      <Button type="submit">Consultar</Button>
    </form>
    <div className="space-y-4">{msgs.map((m, i) => <div key={i} className="space-y-2">
      <div className="ml-auto w-fit max-w-[85%] rounded-xl bg-primary px-3 py-1.5 text-sm text-primary-foreground">{m.q}</div>
      <div className="flex justify-end"><SpeakButton text={answerSpeech(m.a)} speaking={speech.speakingText === answerSpeech(m.a)} onSpeak={speech.speak} onStop={speech.stop} /></div>
      {m.a.lines.filter((l) => !isTechnicalLine(l)).map((l, j) => <p key={j} className="text-sm">{l}</p>)}
      <div className="grid gap-2 sm:grid-cols-2">{m.a.groups.slice(0, 20).map((g) => <ProductCard key={g.sku + g.sucursal} g={g} inventoryRows={rows} />)}</div>
      {m.a.alternatives.map((alternative) => {
        const from = alternative.from.chosen;
        return from ? <FulfillmentPanel key={`plan-${alternative.from.sku}-${alternative.from.sucursal}`} from={from} options={alternative.options.map((option) => ({ sucursal: option.group.sucursal, chosen: option.group.chosen }))} /> : null;
      })}
      <details className="text-xs text-muted-foreground"><summary className="cursor-pointer">Trazabilidad de la consulta</summary>
        <ul className="mt-1 space-y-0.5">{m.a.lines.filter((l) => isTechnicalLine(l)).map((l, j) => <li key={j} className="break-words font-mono">{l}</li>)}</ul>
        <p className="mt-1 break-words font-mono">{m.a.log}</p></details>
    </div>)}</div>
  </section>;
}

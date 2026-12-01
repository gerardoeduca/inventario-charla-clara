import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type { Answer, DatasetState } from "@/lib/inventory";
import { isTechnicalLine } from "@/lib/inventory";
import { queryInventory } from "@/lib/inventory.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EstadoBadge } from "./shared";
import { ProductCard } from "./ProductCard";
import { VoiceSearch } from "./VoiceSearch";
import { FulfillmentPanel } from "./FulfillmentPanel";
import { SpeakButton, SpeechControls, useSpeechReader } from "./SpeechControls";
import { answerSpeech } from "@/lib/speech";
import { fmtBogota } from "@/lib/inventory";

import type { DetailedAudit as HistoryRow } from "@/lib/query-audit";

const EXAMPLES = [["Consultar PRD-002-S", "PRD-002-S"], ["Chaqueta ligera en Medellín", "chaqueta ligera en Medellín"], ["Existencias de talla L", "talla L"]] as const;
type Message = { q: string; answer?: Answer; error?: string };

export function Chat({ ds, history = [] }: { ds: DatasetState; history?: HistoryRow[] }) {
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [q, setQ] = useState("");
  const speech = useSpeechReader();
  const runQuery = useServerFn(queryInventory);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (variables: { data: { input: string } }) => runQuery(variables),
    onSuccess: (result, variables) => {
      if (result.ok) setMsgs((current) => [{ q: variables.data.input, answer: result.answer }, ...current]);
      else setMsgs((current) => [{ q: variables.data.input, error: result.error }, ...current]);
      void queryClient.invalidateQueries({ queryKey: ["inventory-workspace"] });
    },
    onError: (_error, variables) => {
      setMsgs((current) => [{ q: variables.data.input, error: "No se pudo completar la consulta compartida. No se afirma que haya quedado registrada en auditoría." }, ...current]);
    },
  });

  useEffect(() => {
    if (!speech.auto) return;
    const message = msgs[0];
    if (!message) return;
    const text = message.answer ? answerSpeech(message.answer) : message.error ?? "";
    if (text) speech.speak(text);
  }, [msgs, speech.auto, speech.speak]);

  const send = (text: string) => {
    const input = text.trim();
    if (!input || mutation.isPending || ds.status !== "ok") return;
    mutation.mutate({ data: { input } });
    setQ("");
  };

  return (
    <section className="flex flex-col">
      <header className="border-b px-3 py-2">
        <h2 className="font-display text-base font-semibold">Buscar disponibilidad</h2>
        <p className="text-xs text-muted-foreground">Escribe un SKU o describe el producto, talla, color y ciudad. Solo consulta; no reserva.</p>
      </header>
      <div className="flex flex-wrap gap-1.5 pt-3" aria-label="Consultas rápidas">
        {EXAMPLES.map(([label, query]) => <Button key={label} size="sm" variant="outline" className="h-7 rounded-full text-xs" disabled={mutation.isPending} onClick={() => send(query)}>{label}</Button>)}
      </div>
      <form className="flex flex-wrap gap-2 border-b py-3" onSubmit={(event) => { event.preventDefault(); send(q); }}>
        <Input value={q} onChange={(event) => setQ(event.target.value)} className="min-w-0 flex-1 basis-64" placeholder="Referencia o producto, talla, color y ciudad" aria-label="Consulta" />
        <VoiceSearch onTranscript={setQ} disabled={mutation.isPending} />
        <SpeechControls auto={speech.auto} onAuto={speech.setAuto} speaking={speech.speaking} onStop={speech.stop} />
        <Button type="submit" disabled={mutation.isPending}>Consultar</Button>
      </form>
      <div className="min-h-48 space-y-4 py-3">
        {mutation.isPending && <p className="text-xs text-muted-foreground">Completando consulta y guardando auditoría…</p>}
        {msgs.map((message, index) => (
          <div key={index} className="space-y-2">
            <div className="ml-auto w-fit max-w-[85%] rounded-xl bg-primary px-3 py-1.5 text-sm text-primary-foreground">{message.q}</div>
            <div className="space-y-2 py-3 text-sm">
              {(message.answer || message.error) && <div className="flex justify-end"><SpeakButton text={message.answer ? answerSpeech(message.answer) : message.error ?? ""} speaking={speech.speakingText === (message.answer ? answerSpeech(message.answer) : message.error ?? "")} onSpeak={speech.speak} onStop={speech.stop} /></div>}
              {message.error && <p role="alert" className="text-destructive">{message.error}</p>}
              {message.answer?.lines.filter((line) => !isTechnicalLine(line)).map((line, lineIndex) => <p key={lineIndex}>{line}</p>)}
              {message.answer && message.answer.groups.length > 0 && (
                <div className="space-y-1.5">
                  {message.answer.groups.slice(0, 30).map((group) => <ProductCard key={group.sku + group.sucursal} g={group} inventoryRows={ds.rows} />)}
                  {message.answer.groups.length > 30 && <p className="text-xs text-muted-foreground">Mostrando 30 de {message.answer.groups.length}. Afina la consulta o usa la tabla.</p>}
                </div>
              )}
              {message.answer?.alternatives.map((alternative) => {
                const from = alternative.from.chosen;
                return from ? <FulfillmentPanel key={`plan-${alternative.from.sku}-${alternative.from.sucursal}`} from={from} options={alternative.options.map((option) => ({ sucursal: option.group.sucursal, chosen: option.group.chosen }))} canRegister /> : null;
              })}
              {message.answer?.alternatives.map((alternative) => (
                <div key={alternative.from.sku + alternative.from.sucursal} className="rounded border border-dashed bg-card p-2 text-xs">
                  <p className="font-medium">{alternative.from.sku} en {alternative.from.sucursal} está agotado. Opciones parecidas:</p>
                  {alternative.options.length === 0 ? <p>No hay opciones parecidas (mismo producto, cambiando solo talla, color o sucursal) con unidades disponibles.</p> : (
                    <ul className="mt-1 space-y-0.5">
                      {alternative.options.map(({ group: option, diff }) => {
                        const chosen = option.chosen;
                        if (!chosen) return null;
                        return <li key={option.sku + option.sucursal}><span className="font-medium">{chosen.producto} talla {chosen.talla}, {chosen.color}</span> en {option.sucursal}: <span className="font-mono">{chosen.unidades}</span> u. <span className="text-muted-foreground">(cambia {diff.replace(/SKU distinto \([^)]*\), ?/, "")} · {chosen.id_registro})</span> <EstadoBadge unidades={chosen.unidades} />{option.duplicate && " · ⚠ con registros duplicados"}</li>;
                      })}
                    </ul>
                  )}
                </div>
              ))}
              {message.answer && <details className="text-xs text-muted-foreground"><summary className="cursor-pointer">Trazabilidad de la consulta</summary>
                {message.answer.lines.some((line) => isTechnicalLine(line)) && <ul className="mt-1 space-y-0.5">{message.answer.lines.filter((line) => isTechnicalLine(line)).map((line, lineIndex) => <li key={lineIndex} className="break-words font-mono">{line}</li>)}</ul>}
                <p className="mt-1 break-words font-mono">{message.answer.log}</p></details>}
            </div>
          </div>
        ))}
        {history.length > 0 && (
          <div className="space-y-1 border-t pt-3">
            <p className="text-xs font-medium text-muted-foreground">Historial de consultas (más reciente primero)</p>
            <ul className="space-y-1.5">{history.slice(0, 30).map((h) => (
              <li key={h.id} className="rounded-lg border bg-muted/40 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium capitalize">{h.query_text ?? h.intention}</span>
                  <span className="text-muted-foreground">{fmtBogota(new Date(h.occurred_at))}</span>
                </div>
                <p className="mt-1 text-muted-foreground">{h.availability ? `${h.availability} · ` : ""}{h.action}</p>
                {h.response_text && <details className="mt-2"><summary className="cursor-pointer text-primary">Ver respuesta</summary><p className="mt-2 whitespace-pre-wrap break-words">{h.response_text}</p></details>}
                {h.consulted_ids.length > 0 && <p className="mt-0.5 break-words font-mono text-[11px] text-muted-foreground">{h.consulted_ids.slice(0, 8).join(", ")}{h.consulted_ids.length > 8 ? ` +${h.consulted_ids.length - 8}` : ""}</p>}
              </li>
            ))}</ul>
          </div>
        )}
      </div>
    </section>
  );
}


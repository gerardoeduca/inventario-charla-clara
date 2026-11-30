import type { Answer, Row } from "@/lib/inventory";
import { isTechnicalLine } from "@/lib/inventory";

export function cardSpeech(row: Pick<Row, "producto" | "talla" | "color" | "sucursal" | "unidades">) {
  const units = `${row.unidades} ${row.unidades === 1 ? "unidad" : "unidades"}`;
  return `${row.producto}, talla ${row.talla}, color ${row.color}, sucursal ${row.sucursal}: ${units}.`;
}

export function answerSpeech(answer: Answer) {
  const lines = answer.lines.filter((line) => !isTechnicalLine(line));
  const cards = answer.groups.slice(0, 8).map((group) => group.chosen ? cardSpeech(group.chosen) : `${group.sku} en ${group.sucursal}: disponibilidad sin confirmar.`);
  return [...lines, ...cards].join(" ").replace(/\s+/g, " ").trim();
}

function spanishVoice(synth: SpeechSynthesis) {
  const voices = synth.getVoices();
  return voices.find((voice) => voice.lang.toLowerCase().startsWith("es-co"))
    ?? voices.find((voice) => voice.lang.toLowerCase().startsWith("es-es"))
    ?? voices.find((voice) => voice.lang.toLowerCase().startsWith("es"))
    ?? null;
}

export function speakSpanish(text: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !window.speechSynthesis || !text.trim()) { onEnd?.(); return; }
  const synth = window.speechSynthesis;
  const start = () => {
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = spanishVoice(synth);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? "es-CO";
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    synth.speak(utterance);
  };
  if (synth.getVoices().length === 0) {
    const once = () => { synth.removeEventListener("voiceschanged", once); start(); };
    synth.addEventListener("voiceschanged", once);
    synth.getVoices();
    return;
  }
  start();
}

export function stopSpanish() {
  window.speechSynthesis?.cancel();
}

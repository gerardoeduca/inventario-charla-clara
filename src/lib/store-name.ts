import { useEffect, useState } from "react";

const KEY = "aistock-store-name";
const LOGO_KEY = "aistock-store-logo";
const EVENT = "aistock-store-name-change";

export const cleanStoreName = (value: string) => value.replace(/\s+/g, " ").trim().slice(0, 40);

export function isStoreLogo(value: string) {
  return value.startsWith("data:image/png") || value.startsWith("data:image/jpeg") || value.startsWith("data:image/webp");
}

export function useStoreName() {
  const [name, setName] = useState("");
  const [logo, setLogo] = useState("");
  useEffect(() => {
    const read = () => {
      setName(localStorage.getItem(KEY) ?? "");
      const stored = localStorage.getItem(LOGO_KEY) ?? "";
      setLogo(isStoreLogo(stored) ? stored : "");
    };
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  const save = (value: string) => {
    const clean = cleanStoreName(value);
    if (clean) localStorage.setItem(KEY, clean); else localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  };
  const saveLogo = (dataUrl: string) => {
    if (!isStoreLogo(dataUrl) || dataUrl.length > 450_000) return false;
    localStorage.setItem(LOGO_KEY, dataUrl);
    window.dispatchEvent(new Event(EVENT));
    return true;
  };
  const clearLogo = () => {
    localStorage.removeItem(LOGO_KEY);
    window.dispatchEvent(new Event(EVENT));
  };
  return [name, save, logo, saveLogo, clearLogo] as const;
}

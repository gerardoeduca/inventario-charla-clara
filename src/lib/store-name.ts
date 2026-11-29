import { useEffect, useState } from "react";

const KEY = "aistock-store-name";
const EVENT = "aistock-store-name-change";

export const cleanStoreName = (value: string) => value.replace(/\s+/g, " ").trim().slice(0, 40);

export function useStoreName() {
  const [name, setName] = useState("");
  useEffect(() => {
    const read = () => setName(localStorage.getItem(KEY) ?? "");
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  const save = (value: string) => {
    const clean = cleanStoreName(value);
    if (clean) localStorage.setItem(KEY, clean); else localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  };
  return [name, save] as const;
}

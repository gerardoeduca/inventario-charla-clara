import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { useStoreName } from "@/lib/store-name";

export function StoreNameField() {
  const [name, save] = useStoreName();
  const [draft, setDraft] = useState(name);
  useEffect(() => setDraft(name), [name]);
  return <Input value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => save(draft)} onKeyDown={(e) => { if (e.key === "Enter") save(draft); }}
    placeholder="Nombre de tu tienda" aria-label="Nombre de tu tienda" maxLength={40} className="h-8 w-44 text-xs" />;
}

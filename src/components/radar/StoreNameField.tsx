import { useEffect, useState } from "react";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStoreName } from "@/lib/store-name";

export function StoreNameField({ canEdit = false }: { canEdit?: boolean }) {
  const [name, save, logo, saveLogo, clearLogo] = useStoreName();
  const [draft, setDraft] = useState(name);
  useEffect(() => setDraft(name), [name]);
  if (!canEdit) return null;
  const onLogo = (file: File | undefined) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 300_000) {
      toast.error("El logo debe ser PNG, JPG o WebP de menos de 300 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      if (!saveLogo(value)) toast.error("No se pudo guardar el logo.");
      else toast.success("Logo guardado.");
    };
    reader.onerror = () => toast.error("No se pudo leer el archivo de imagen.");
    reader.readAsDataURL(file);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => save(draft)} onKeyDown={(e) => { if (e.key === "Enter") save(draft); }}
        placeholder="Nombre de tu tienda" aria-label="Nombre de tu tienda" maxLength={40} className="h-8 w-44 text-xs" />
      <Button asChild type="button" size="sm" variant="outline" className="h-8 text-xs">
        <label className="cursor-pointer">
          <ImagePlus className="size-4" /> Subir logo
        <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Subir logo de la tienda" onChange={(e) => { onLogo(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </Button>
      {logo && <button type="button" className="text-xs text-muted-foreground underline" onClick={clearLogo}>Quitar logo</button>}
    </div>
  );
}

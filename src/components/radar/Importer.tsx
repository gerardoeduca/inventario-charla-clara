import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { validateCsv, COLUMNS, type ValidationResult } from "@/lib/inventory";
import { importInventory } from "@/lib/inventory.functions";
import { Button } from "@/components/ui/button";
import { RecordsTable } from "./shared";

const MAX = 2_000_000;
type Preview = ValidationResult & { csv: string; name: string };

export function Importer() {
  const [res, setRes] = useState<Preview | null>(null);
  const [err, setErr] = useState("");
  const runImport = useServerFn(importInventory);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: runImport,
    onSuccess: (result) => {
      if (result.ok) {
        setRes(null);
        void queryClient.invalidateQueries({ queryKey: ["inventory-workspace"] });
      }
    },
  });

  const onFile = async (file?: File) => {
    setRes(null);
    setErr("");
    mutation.reset();
    if (!file) return;
    if (file.size > MAX) { setErr("Archivo demasiado grande (máx. 2 MB)."); return; }
    try {
      const csv = await file.text();
      setRes({ ...validateCsv(csv), csv, name: file.name });
    } catch {
      setErr("No se pudo leer el archivo.");
    }
  };

  return (
    <section className="min-w-0 space-y-3 break-words rounded-xl border bg-card p-4 text-sm shadow-soft">
      <h2 className="font-semibold">Importación administrativa de CSV</h2>
      <p className="text-xs text-muted-foreground">Columnas exactas en orden: <span className="font-mono break-all">{COLUMNS.join(", ")}</span>. Unidades enteras ≥ 0; fechas ISO 8601 con zona. El servidor valida de nuevo y reemplaza el conjunto compartido de forma atómica solo si todo el archivo es válido. El CSV original del proyecto no se modifica.</p>
      <input type="file" accept=".csv,text/csv" aria-label="Archivo CSV" className="block w-full text-xs text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-primary-foreground" onChange={(event) => void onFile(event.target.files?.[0])} />
      {err && <p role="alert" className="text-destructive">{err}</p>}
      {mutation.isError && <p role="alert" className="text-destructive">No se pudo completar la importación. No se afirma que el inventario haya cambiado.</p>}
      {mutation.data && !mutation.data.ok && (
        <div className="space-y-1">
          <p role="alert" className="text-destructive">Importación rechazada; el inventario compartido no cambió.</p>
          {mutation.data.auditError && <p role="alert" className="text-xs text-destructive">{mutation.data.auditError}</p>}
        </div>
      )}
      {mutation.data?.ok && <p className="text-sm">Importación completada: {mutation.data.count} filas compartidas.</p>}
      {res && (
        <div className="space-y-2">
          <p>{res.name}: {res.total} filas · {res.errors.length} error(es) · {res.warnings.length} advertencia(s)</p>
          {res.errors.length > 0 && <ul className="max-h-40 list-disc overflow-y-auto pl-5 text-xs text-destructive">{res.errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
          {res.warnings.length > 0 && <ul className="max-h-32 list-disc overflow-y-auto pl-5 text-xs text-warning-foreground">{res.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>}
          {res.rows.length > 0 && <><p className="text-xs text-muted-foreground">Vista previa (primeras 10 de {res.rows.length}):</p><RecordsTable rows={res.rows.slice(0, 10)} /></>}
          <Button size="sm" disabled={res.errors.length > 0 || mutation.isPending} onClick={() => mutation.mutate({ data: { csv: res.csv, name: res.name } })}>
            {mutation.isPending ? "Reemplazando…" : res.errors.length ? "Corrige los errores para importar" : `Reemplazar conjunto compartido (${res.rows.length} filas)`}
          </Button>
        </div>
      )}
    </section>
  );
}

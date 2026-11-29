import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteInventoryItem, saveInventoryItem } from "@/lib/inventory.functions";
import type { Row } from "@/lib/inventory";

type Form = { id_registro: string; sku: string; producto: string; talla: string; color: string; sucursal: string; unidades_disponibles: number; estado_inventario: "disponible" | "bajo" | "agotado" };
const EMPTY: Form = { id_registro: "", sku: "", producto: "", talla: "", color: "", sucursal: "", unidades_disponibles: 0, estado_inventario: "disponible" };
const FIELDS: [keyof Form, string][] = [["id_registro", "ID registro"], ["sku", "SKU"], ["producto", "Producto"], ["talla", "Talla"], ["color", "Color"], ["sucursal", "Sucursal"]];

export function InventoryAdmin({ rows }: { rows: Row[] }) {
  const qc = useQueryClient();
  const save = useServerFn(saveInventoryItem);
  const del = useServerFn(deleteInventoryItem);
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["inventory-workspace"] });

  const saveM = useMutation({
    mutationFn: (f: Form) => save({ data: { item: f, isNew } }),
    onSuccess: async (r) => { if (!r.ok) return setMsg(r.error); setForm(null); setMsg("Cambios guardados."); await refresh(); },
  });
  const delM = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: async (r) => { setMsg(r.ok ? "Registro eliminado." : r.error); await refresh(); },
  });

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? rows.filter((r) => [r.id_registro, r.sku, r.producto, r.sucursal, r.color, r.talla].some((v) => v.toLowerCase().includes(t))) : rows;
  }, [rows, q]);

  const open = (r?: Row) => {
    setMsg(null);
    setIsNew(!r);
    setForm(r ? { id_registro: r.id_registro, sku: r.sku, producto: r.producto, talla: r.talla, color: r.color, sucursal: r.sucursal, unidades_disponibles: r.unidades, estado_inventario: r.estado } : EMPTY);
  };

  return (
    <section className="space-y-4 py-4" aria-labelledby="inv-admin-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="inv-admin-title" className="font-display text-base font-semibold">Administrar inventario</h2>
          <p className="text-xs text-muted-foreground">{rows.length} registros · crea, edita o elimina productos.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Input placeholder="Buscar por SKU, producto, sucursal…" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" aria-label="Buscar en inventario" />
          <Button onClick={() => open()}>Nuevo registro</Button>
        </div>
      </div>
      {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs">
            <tr>{["ID", "SKU", "Producto", "Talla", "Color", "Sucursal", "Unidades", "Estado", ""].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id_registro} className="border-t">
                <td className="px-3 py-2 font-mono text-xs">{r.id_registro}</td>
                <td className="px-3 py-2 font-mono text-xs">{r.sku}</td>
                <td className="px-3 py-2">{r.producto}</td>
                <td className="px-3 py-2">{r.talla}</td>
                <td className="px-3 py-2">{r.color}</td>
                <td className="px-3 py-2">{r.sucursal}</td>
                <td className="px-3 py-2 tabular-nums">{r.unidades}</td>
                <td className="px-3 py-2">{r.estado}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  <Button size="sm" variant="outline" onClick={() => open(r)}>Editar</Button>{" "}
                  <Button size="sm" variant="destructive" disabled={delM.isPending} onClick={() => { if (window.confirm(`¿Eliminar ${r.id_registro} (${r.producto})?`)) delM.mutate(r.id_registro); }}>Eliminar</Button>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={9} className="px-3 py-6 text-center text-muted-foreground">Sin resultados.</td></tr>}
          </tbody>
        </table>
      </div>

      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{isNew ? "Nuevo registro" : `Editar ${form?.id_registro}`}</DialogTitle></DialogHeader>
          {form && (
            <form id="inv-form" className="grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); saveM.mutate(form); }}>
              {FIELDS.map(([k, label]) => (
                <div key={k} className="space-y-1">
                  <Label htmlFor={`f-${k}`}>{label}</Label>
                  <Input id={`f-${k}`} required disabled={k === "id_registro" && !isNew} value={String(form[k])} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                </div>
              ))}
              <div className="space-y-1">
                <Label htmlFor="f-unidades">Unidades</Label>
                <Input id="f-unidades" type="number" min={0} required value={form.unidades_disponibles} onChange={(e) => setForm({ ...form, unidades_disponibles: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="f-estado">Estado</Label>
                <select id="f-estado" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={form.estado_inventario} onChange={(e) => setForm({ ...form, estado_inventario: e.target.value as Form["estado_inventario"] })}>
                  <option value="disponible">disponible</option><option value="bajo">bajo</option><option value="agotado">agotado</option>
                </select>
              </div>
            </form>
          )}
          {msg && form && <p className="text-sm text-destructive">{msg}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>Cancelar</Button>
            <Button type="submit" form="inv-form" disabled={saveM.isPending}>{saveM.isPending ? "Guardando…" : "Guardar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

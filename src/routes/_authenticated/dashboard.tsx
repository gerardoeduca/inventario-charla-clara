import { Suspense } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Chat } from "@/components/radar/Chat";
import { Importer } from "@/components/radar/Importer";
import { InventoryTable } from "@/components/radar/InventoryTable";
import { UsersPanel } from "@/components/admin/UsersPanel";
import { InventoryAdmin } from "@/components/admin/InventoryAdmin";
import { SalesAnalytics, salesQuery } from "@/components/admin/SalesAnalytics";
import { SURVEY_URL } from "@/lib/brand";
import { MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuthUi } from "@/lib/auth-ui";
import { getInventoryWorkspace } from "@/lib/inventory.functions";
import { auditToCsv, type AuditRow } from "@/lib/audit-csv";
import { Brand } from "@/components/radar/Brand";
import { AuditTable } from "@/components/radar/AuditTable";
import { ExecutiveReport } from "@/components/radar/ExecutiveReport";
import { StoreNameField } from "@/components/radar/StoreNameField";
import { useState } from "react";
import { ReservationsPanel } from "@/components/radar/ReservationsPanel";
import { InventoryComparator } from "@/components/radar/InventoryComparator";

const workspaceQuery = queryOptions({
  queryKey: ["inventory-workspace"],
  queryFn: () => getInventoryWorkspace(),
});

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Inventario compartido · ai Stock®" },
      { name: "description", content: "Consulta privada del inventario multisucursal y su auditoría." },
      { property: "og:title", content: "Inventario compartido · ai Stock®" },
      { property: "og:description", content: "Espacio privado de consulta para vendedores y administradores." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    const workspace = await context.queryClient.ensureQueryData(workspaceQuery);
    if (workspace.roles.includes("admin")) await context.queryClient.ensureQueryData(salesQuery);
    return workspace;
  },
  component: Dashboard,
});

function downloadAudit(rows: AuditRow[], emails: Record<string, string>) {
  const blob = new Blob([auditToCsv(rows, emails)], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `auditoria-consultas-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function Dashboard() {
  const { data } = useSuspenseQuery(workspaceQuery);
  const { user } = useAuthUi();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isAdmin = data.roles.includes("admin");
  const [showReport, setShowReport] = useState(false);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  return (
    <main className="mx-auto max-w-7xl space-y-5 p-3 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Brand />
            <h1 className="sr-only">ai Stock® · Inventario compartido</h1>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isAdmin ? "bg-admin text-admin-foreground" : "bg-primary text-primary-foreground"}`}>
              {isAdmin ? "Modo Administrador" : "Terminal de Venta"}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{user?.email} · {data.rows.length} registros</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">{isAdmin && <StoreNameField canEdit />}<Button asChild variant="outline" size="sm"><a href={SURVEY_URL} target="_blank" rel="noopener noreferrer"><MessageSquare className="size-4" /> PQR del vendedor</a></Button><Button variant="outline" size="sm" onClick={() => void signOut()}>Cerrar sesión</Button></div>
      </header>

      <Tabs defaultValue="consulta" className="space-y-4">
        <TabsList className="h-auto w-full flex-wrap justify-start">
          <TabsTrigger value="consulta">Consulta rápida</TabsTrigger>
          <TabsTrigger value="inventario">Catálogo de inventario</TabsTrigger>
          <TabsTrigger value="apartados">Apartados y traslados</TabsTrigger>
          {isAdmin && <TabsTrigger value="comparador">Comparador de inventario</TabsTrigger>}
          {isAdmin && <TabsTrigger value="admin-inventario">Administrar inventario</TabsTrigger>}
          {isAdmin && <TabsTrigger value="usuarios">Gestión de usuarios</TabsTrigger>}
          {isAdmin && <TabsTrigger value="importar">Importar CSV</TabsTrigger>}
          {isAdmin && <TabsTrigger value="auditoria">Auditoría</TabsTrigger>}
          {isAdmin && <TabsTrigger value="ventas">Análisis de Ventas</TabsTrigger>}
        </TabsList>
        <TabsContent value="consulta"><Chat ds={{ rows: data.rows, status: "ok" }} history={data.audit.filter((a) => a.actor_id === user?.id && (a.query_text || a.intention.startsWith("consulta")))} /></TabsContent>
        <TabsContent value="inventario"><InventoryTable rows={data.rows} /></TabsContent>
        <TabsContent value="apartados"><ReservationsPanel /></TabsContent>
        {isAdmin && <TabsContent value="comparador"><InventoryComparator currentRows={data.rows} /></TabsContent>}
        {isAdmin && (
          <>
            <TabsContent value="ventas"><SalesAnalytics /></TabsContent>
            <TabsContent value="admin-inventario"><InventoryAdmin rows={data.rows} /></TabsContent>
            <TabsContent value="usuarios">
              <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando usuarios…</p>}><UsersPanel /></Suspense>
            </TabsContent>
            <TabsContent value="importar"><Importer /></TabsContent>
            <TabsContent value="auditoria">
              <section className="space-y-4 py-4" aria-labelledby="audit-title">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 id="audit-title" className="font-display text-base font-semibold">Auditoría y arqueo de consultas</h2>
                    <p className="text-xs text-muted-foreground">Del más reciente al más antiguo · horas de Colombia.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => void queryClient.invalidateQueries({ queryKey: ["inventory-workspace"] })}>Actualizar</Button>
                    <Button onClick={() => downloadAudit(data.audit, data.emails)} disabled={data.audit.length === 0}>Descargar reporte de consultas (CSV)</Button>
                    <Button variant="secondary" onClick={() => setShowReport((v) => !v)}>{showReport ? "Ocultar reporte gerencial" : "Generar Reporte Gerencial"}</Button>
                  </div>
                </div>
                {showReport && <ExecutiveReport audits={data.audit} rows={data.rows} />}
                <AuditTable rows={data.audit} emails={data.emails} inventory={data.rows} />
              </section>
            </TabsContent>
          </>
        )}
      </Tabs>
    </main>
  );
}

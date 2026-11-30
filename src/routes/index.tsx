import { createFileRoute, Link } from "@tanstack/react-router";
import qrAsset from "@/assets/qr_formulario.png.asset.json";
import { ArrowUpRight, Copy, Check, Store, ShieldCheck, Truck, Network } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/radar/Brand";
import { SURVEY_URL } from "@/lib/brand";
import { Plans, RoiCalculator, RetailSources } from "@/components/radar/Commercial";
import { FaqSection } from "@/components/radar/FaqSection";
import { StoreNameField } from "@/components/radar/StoreNameField";
import { PlayCircle } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "ai Stock® · Inventario multisucursal | Grupo5" },
    { name: "description", content: "Consulta disponibilidad entre sucursales con ai Stock de Grupo5. Acceso autorizado, análisis de ventas simuladas y canal PQR del vendedor." },
    { property: "og:title", content: "ai Stock® · Inventario multisucursal | Grupo5" },
    { property: "og:description", content: "Encuentra disponibilidad en otras sucursales y consulta con información clara, trazabilidad y control de acceso." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Index,
});

function Index() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(SURVEY_URL); setCopied(true); }
    catch { toast.error("No se pudo copiar; abre el formulario PQR con el enlace."); }
  };
  return <main className="mx-auto max-w-6xl px-5 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b py-4"><Brand /><div className="flex flex-wrap items-center gap-2"><StoreNameField /><Button asChild variant="outline"><Link to="/auth">Iniciar sesión <ArrowUpRight className="size-4" /></Link></Button></div></header>
    <section className="space-y-6 py-10 sm:py-14">
      <p className="font-mono text-xs uppercase text-primary">Inventario conectado · Decisiones claras</p>
      <h1 className="font-display text-5xl font-semibold sm:text-6xl">ai Stock<sup className="align-top text-xl">®</sup></h1>
      <h2 className="max-w-3xl font-display text-3xl font-medium sm:text-4xl">¿Y si lo que buscas está en otra sucursal?</h2>
      <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">Consulta referencias, tallas y colores entre tus tiendas. Conoce las unidades disponibles y cuándo se actualizó la información antes de ofrecer un producto.</p>
      <div className="flex flex-wrap gap-3"><Button asChild size="lg"><Link to="/demo"><PlayCircle className="size-4" /> Probar demostración en vivo</Link></Button><Button asChild variant="outline" size="lg"><Link to="/auth" search={{ perfil: "vendedor" }}><Store className="size-4" /> Terminal de Venta</Link></Button><Button asChild variant="outline" size="lg"><Link to="/auth" search={{ perfil: "administrador" }}><ShieldCheck className="size-4" /> Panel de Administración</Link></Button></div>
      <p className="text-xs text-muted-foreground">Demostración comercial con catálogo de muestra · Acceso con cuenta autorizada · Consultas de solo lectura</p>
    </section>
    <section className="grid gap-6 border-y py-7 sm:grid-cols-3">{[
      ["Disponibilidad clara", "Referencia, sucursal, unidades y fecha del dato en una misma respuesta."],
      ["Confirmación responsable", "Con 1 o 2 unidades, confirma con la sucursal antes de prometer al cliente."],
      ["Trazabilidad compartida", "Preguntas y respuestas registradas para revisar consultas y detectar tendencias."],
    ].map(([title, text]) => <div key={title}><h3 className="mb-2 font-display text-lg font-semibold">{title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{text}</p></div>)}</section>
    <section className="grid items-center gap-8 border-b py-10 sm:grid-cols-[1fr_auto]" aria-labelledby="survey-title">
      <div className="space-y-4"><p className="font-mono text-xs uppercase text-primary">Soporte operativo</p><h2 id="survey-title" className="font-display text-2xl font-semibold">Canal de PQR del vendedor</h2><p className="max-w-xl text-sm leading-relaxed text-muted-foreground">Peticiones, quejas y reclamos: reporta fallas en las consultas, diferencias con el inventario físico o solicitudes de la tienda.</p><div className="flex flex-wrap gap-2"><Button asChild><a href={SURVEY_URL} target="_blank" rel="noopener noreferrer">Abrir PQR <ArrowUpRight className="size-4" /></a></Button><Button variant="outline" onClick={() => void copy()}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? "Enlace copiado" : "Copiar enlace"}</Button></div></div>
      <a href={SURVEY_URL} target="_blank" rel="noopener noreferrer" aria-label="Formulario PQR del vendedor, código QR" className="w-fit justify-self-start sm:justify-self-end"><img src={qrAsset.url} width={208} height={208} alt="Código QR del formulario PQR del vendedor" className="survey-qr" /><p className="mt-2 text-center text-xs text-muted-foreground">Peticiones, quejas y reclamos</p></a>
    </section>
    <section className="space-y-5 border-b py-10"><p className="font-mono text-xs uppercase text-primary">Próximas fases · No disponibles todavía</p><h2 className="font-display text-2xl font-semibold">Una operación que puede crecer contigo</h2><div className="grid gap-8 sm:grid-cols-2"><div className="space-y-2"><Network className="size-6 text-primary" /><h3 className="font-semibold">Conexión con tu operación</h3><p className="text-sm text-muted-foreground">Integración con <b>sistemas POS</b> (los programas de caja y facturación electrónica en mostrador, como Siigo POS o Vendty) y <b>sistemas ERP</b> (la gestión contable, de compras e inventario central de la empresa, como Siigo Nube o SAP), además de consulta desde canales de atención.</p></div><div className="space-y-2"><Truck className="size-6 text-primary" /><h3 className="font-semibold">Ventas y entrega local</h3><p className="text-sm text-muted-foreground">Alistamiento, pagos y domicilios como módulos futuros conectados a la misma información central. Requieren configuración y validación de pasarela y transportadora; hoy no se realizan ventas ni reservas.</p></div></div></section>
    <RetailSources />
    <section className="space-y-5 py-10"><p className="font-mono text-xs uppercase text-muted-foreground">Tarifas en fase de validación comercial</p><h2 className="font-display text-2xl font-semibold">Planes propuestos</h2><Plans /><RoiCalculator /></section>
    <FaqSection />
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t py-6"><Brand /><p className="text-xs text-muted-foreground">ai Stock® · Grupo5 Soluciones Informáticas</p></footer>
  </main>;
}

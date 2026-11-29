import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/radar/Brand";
import { DemoChat } from "@/components/radar/DemoChat";

export const Route = createFileRoute("/demo")({
  head: () => ({ meta: [
    { title: "Demostración en vivo · ai Stock®" },
    { name: "description", content: "Prueba ai Stock® sin registro: consulta 100 referencias de ropa de muestra entre sucursales." },
    { property: "og:title", content: "Demostración en vivo · ai Stock®" },
    { property: "og:description", content: "Consulta disponibilidad entre sucursales sin crear usuario." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Demo,
});

function Demo() {
  return <main className="mx-auto max-w-5xl space-y-6 px-5 pb-12 sm:px-8">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b py-4"><Brand /><Button asChild variant="outline"><Link to="/"><ArrowLeft className="size-4" /> Volver</Link></Button></header>
    <div><p className="font-mono text-xs uppercase text-primary">Demostración en vivo · Sin registro</p><h1 className="font-display text-3xl font-semibold">Mostrador de consulta</h1></div>
    <DemoChat />
  </main>;
}

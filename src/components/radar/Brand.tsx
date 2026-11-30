import stock from "@/assets/ai-stock.png.asset.json";
import group from "@/assets/grupo5-transparente.png.asset.json";
import { useStoreName } from "@/lib/store-name";

export function Brand({ large = false }: { large?: boolean }) {
  const [store, , logo] = useStoreName();
  return <div className="flex flex-wrap items-center gap-5">
    <img src={group.url} alt="Grupo5 Soluciones Informáticas" className={large ? "h-24 w-56 object-contain" : "h-12 w-36 object-contain"} />
    <span className="h-10 border-l border-border" aria-hidden />
    <img src={stock.url} alt="ai Stock®" className={large ? "h-40 w-60 object-contain" : "h-16 w-24 object-contain"} />
    {logo && <img src={logo} alt={store ? `Logo de ${store}` : "Logo de la tienda"} className="h-12 w-12 object-contain" />}
    {store && <span className="font-display text-sm font-semibold">ai Stock® para {store}</span>}
  </div>;
}

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FAQ_ITEMS } from "@/lib/faq";

export function FaqSection() {
  return <section className="space-y-4 border-t py-10" aria-labelledby="faq-title">
    <p className="font-mono text-xs uppercase text-primary">Antes de decidir</p>
    <h2 id="faq-title" className="font-display text-2xl font-semibold">Preguntas frecuentes</h2>
    <Accordion type="single" collapsible className="max-w-3xl">
      {FAQ_ITEMS.map((item, i) => <AccordionItem key={item.q} value={`faq-${i}`}><AccordionTrigger className="text-left">{item.q}</AccordionTrigger><AccordionContent className="text-muted-foreground">{item.a}</AccordionContent></AccordionItem>)}
    </Accordion>
  </section>;
}

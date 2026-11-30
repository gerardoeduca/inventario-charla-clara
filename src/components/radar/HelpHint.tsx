import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function HelpHint({ label, text }: { label: string; text: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" size="icon" variant="ghost" className="size-7 shrink-0" aria-label={label} title={label}>
          <CircleHelp className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="text-sm leading-relaxed" align="start">{text}</PopoverContent>
    </Popover>
  );
}

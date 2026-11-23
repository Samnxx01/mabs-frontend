import React from 'react';
import { CircleHelp } from 'lucide-react';
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { PedidosHelpButtonProps } from '../../hooks/pedidosAprobadosCarritoTipos';

export function PedidosHelpButton({ actionId, id, title, description, items, align = 'end' }: PedidosHelpButtonProps): React.ReactElement {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <GovernedButton actionId={actionId} id={id} type="button" variant="outline" size="sm" className="h-9 shrink-0 gap-1.5 px-2.5" aria-label={`Ayuda: ${title}`}>
          <CircleHelp className="h-4 w-4" />
          <span className="hidden sm:inline">Ayuda</span>
        </GovernedButton>
      </PopoverTrigger>
      <PopoverContent align={align} className="w-80 max-w-[calc(100vw-2rem)] bg-card text-card-foreground">
        <PopoverHeader>
          <PopoverTitle className="text-sm">{title}</PopoverTitle>
          <PopoverDescription asChild>
            <div className="space-y-3 pt-1 text-xs leading-relaxed text-muted-foreground">
              <p>{description}</p>
              <ul className="list-disc space-y-1.5 pl-4">
                {items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </PopoverDescription>
        </PopoverHeader>
      </PopoverContent>
    </Popover>
  );
}

/** Botón que abre la configuración del catálogo. Separado del diálogo para que este se cargue bajo demanda. */
import React from 'react';
import { Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GovernedButton } from '@/app/presentation/actions';

export function ConfigCatalogoProductosTrigger({
  onClick,
  className,
  actionId,
}: {
  onClick: () => void;
  className?: string;
  actionId?: string;
}): React.ReactElement {
  if (actionId) {
    return (
      <GovernedButton actionId={actionId} type="button" variant="outline" onClick={onClick} className={className}>
        <Settings2 className="mr-2 h-4 w-4" />
        Config. catálogo
      </GovernedButton>
    );
  }
  return (
    <Button type="button" variant="outline" onClick={onClick} className={className}>
      <Settings2 className="h-4 w-4 mr-2" />
      Config. catálogo
    </Button>
  );
}

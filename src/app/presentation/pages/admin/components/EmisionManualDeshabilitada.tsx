import { useId } from 'react';
import { LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function EmisionManualDeshabilitada({ accion }: { accion: string }) {
  const aviso = useId();
  return (
    <div className="flex flex-col items-start gap-1">
      <Button type="button" size="sm" variant="outline" disabled aria-describedby={aviso}>
        <LockKeyhole className="mr-1 h-4 w-4" aria-hidden="true" />
        {accion}
      </Button>
      <span id={aviso} className="max-w-xs text-xs text-muted-foreground">
        La emisión manual de facturas electrónicas está deshabilitada.
      </span>
    </div>
  );
}

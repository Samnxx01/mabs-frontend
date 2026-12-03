import React from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import type { useSeleccionClaves } from '../hooks/useSeleccionClaves';

interface Props {
  seleccion: ReturnType<typeof useSeleccionClaves>;
  ocupado: boolean;
  onCambiar: (estado: boolean) => void;
}

/** Controles para marcar variables parametrizadas y activarlas o desactivarlas en bloque. Solo props y markup. */
export function BarraSeleccion({ seleccion, ocupado, onCambiar }: Props): React.ReactElement | null {
  const { total, nombres, activas, inactivas } = seleccion;
  if (!total) return null;
  const marcadas = nombres.length;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/30 p-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={marcadas === total ? true : marcadas > 0 ? 'indeterminate' : false}
            disabled={ocupado}
            onCheckedChange={(valor) => seleccion.marcarTodas(valor === true)}
          />
          {marcadas ? `${marcadas} de ${total} seleccionadas` : `Seleccionar todas (${total})`}
        </label>
        <Button size="sm" variant="ghost" onClick={seleccion.marcarInactivas} disabled={ocupado || !inactivas}>
          Solo inactivas ({inactivas})
        </Button>
        <Button size="sm" variant="ghost" onClick={seleccion.marcarActivas} disabled={ocupado || !activas}>
          Solo activas ({activas})
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => onCambiar(true)} disabled={ocupado || !marcadas}>Activar seleccionadas</Button>
        <Button size="sm" variant="outline" onClick={() => onCambiar(false)} disabled={ocupado || !marcadas}>Desactivar seleccionadas</Button>
      </div>
    </div>
  );
}

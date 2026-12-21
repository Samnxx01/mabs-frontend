import React from 'react';
import { Label } from '@/components/ui/label';
import { useDominiosSeleccionables } from '@/app/hooks/gobernanza/useDominiosSeleccionables';
import { alternarIdDominio, filasSelectorDominios } from '@/app/services/gobernanza/formulario/dominiosRegla';

type Props = {
  etiqueta: string;
  /** Ids elegidos, separados por coma. */
  valor: string;
  onChange: (valor: string) => void;
  /** En el formulario de tenant SuperAdmin cambian la ayuda y no se marca el dominio del actor. */
  paraTenant?: boolean;
};

/** Selección múltiple de dominios de una regla o de un tenant SuperAdmin. */
export function SelectorDominiosRegla({ etiqueta, valor, onChange, paraTenant = false }: Props): React.ReactElement {
  const { dominios, cargando, error } = useDominiosSeleccionables();
  const filas = filasSelectorDominios(dominios, valor, paraTenant ? 'Dominio ya relacionado con el tenant' : undefined);

  return (
    <div>
      <Label>{etiqueta}</Label>
      <div className="mt-1 max-h-48 space-y-1 overflow-y-auto rounded-md border border-input bg-background p-2 text-sm text-foreground">
        {cargando ? <p className="text-muted-foreground">Cargando dominios...</p> : null}
        {error ? <p className="text-destructive">{error}</p> : null}
        {!cargando && !error && !filas.length ? <p className="text-muted-foreground">Tu tenant no tiene dominios parametrizados.</p> : null}
        {filas.map((fila) => (
          <label key={fila.id} className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={fila.marcado} onChange={(e) => onChange(alternarIdDominio(valor, fila.id, e.target.checked))} />
            <span>{fila.texto}</span>
            {fila.delTenant && !paraTenant ? <span className="text-xs text-muted-foreground">(dominio del tenant)</span> : null}
          </label>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {paraTenant
          ? 'Puedes marcar varios. El dominio principal (el del inicio de sesión) se conserva mientras siga marcado. Sin marcar ninguno no se cambia.'
          : 'Sin marcar ninguno, la regla conserva sus dominios y el del tenant. Si marcas, incluye el dominio del tenant.'}
      </p>
    </div>
  );
}

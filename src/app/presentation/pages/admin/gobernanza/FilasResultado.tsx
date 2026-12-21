import React from 'react';
import type { FilaResultado } from '@/app/services/gobernanza/resultadoOperacionVista';

/** Lista de campos con uno o varios valores. */
export function FilasResultado({ filas }: { filas: FilaResultado[] }): React.ReactElement {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {filas.map((fila) => (
        <div key={fila.etiqueta} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{fila.etiqueta}</dt>
          <dd className="mt-1 text-sm text-foreground">
            {fila.valores.length === 1 ? (
              <span className="break-words font-medium">{fila.valores[0]}</span>
            ) : (
              <ul className="flex flex-wrap gap-1.5">
                {fila.valores.map((valor, indice) => (
                  <li key={`${valor}-${indice}`} className="max-w-full break-words rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs">{valor}</li>
                ))}
              </ul>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

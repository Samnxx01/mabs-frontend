import React, { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useDominiosSeleccionables } from '@/app/hooks/gobernanza/useDominiosSeleccionables';
import {
  alternarIdDominio, aplicarMarcaAFilas, filasSelectorDominios, filtrarFilasDominios, separarIdsDominios, sufijosParaRepetidos,
} from '@/app/services/gobernanza/formulario/dominiosRegla';

type Props = {
  etiqueta: string;
  /** Ids elegidos, separados por coma. */
  valor: string;
  onChange: (valor: string) => void;
  /** En el formulario de tenant SuperAdmin cambian la ayuda y no se marca el dominio del actor. */
  paraTenant?: boolean;
};

/**
 * Selección múltiple de dominios de una regla o de un tenant SuperAdmin. El formulario muestra solo el resumen;
 * la lista se elige en un modal y se confirma con «Guardar selección» (el formulario conserva el valor hasta que
 * se guarda la regla).
 */
export function SelectorDominiosRegla({ etiqueta, valor, onChange, paraTenant = false }: Props): React.ReactElement {
  const { dominios, cargando, error } = useDominiosSeleccionables();
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState('');
  const [busqueda, setBusqueda] = useState('');

  const textoConservado = paraTenant ? 'Dominio ya relacionado con el tenant' : undefined;
  const guardadas = filasSelectorDominios(dominios, valor, textoConservado);
  const resumen = guardadas.filter((fila) => fila.marcado);

  const filasBorrador = filasSelectorDominios(dominios, borrador, textoConservado);
  const visibles = filtrarFilasDominios(filasBorrador, busqueda);
  const repetidos = sufijosParaRepetidos(filasBorrador);
  const elegidos = separarIdsDominios(borrador).length;

  const abrir = () => { setBorrador(valor); setBusqueda(''); setAbierto(true); };
  const guardar = () => { onChange(borrador); setAbierto(false); };

  return (
    <div>
      <Label>{etiqueta}</Label>
      <div className="mt-1 flex flex-wrap items-center gap-2 rounded-md border border-input bg-background p-2 text-sm text-foreground">
        <Button type="button" size="sm" variant="outline" onClick={abrir} disabled={cargando}>
          {cargando ? 'Cargando dominios...' : 'Elegir dominios'}
        </Button>
        <span className="text-xs text-muted-foreground">
          {resumen.length ? `${resumen.length} dominio(s) seleccionado(s)` : 'Ninguno seleccionado'}
        </span>
        {error ? <span className="text-xs text-destructive">{error}</span> : null}
        {resumen.slice(0, 3).map((fila) => (
          <span key={fila.id} className="max-w-[18rem] truncate rounded bg-muted px-2 py-0.5 text-xs" title={fila.texto}>{fila.texto}</span>
        ))}
        {resumen.length > 3 ? <span className="text-xs text-muted-foreground">+{resumen.length - 3} más</span> : null}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {paraTenant
          ? 'Puedes marcar varios. El dominio principal (el del inicio de sesión) se conserva mientras siga marcado. Sin marcar ninguno no se cambia.'
          : 'Sin marcar ninguno, la regla conserva sus dominios y el del tenant. Si marcas, incluye el dominio del tenant.'}
      </p>

      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{etiqueta}</DialogTitle>
            <DialogDescription>
              Marca los dominios y pulsa «Guardar selección». Los ya guardados en la regla aparecen marcados.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar dominio o URL"
              className="min-w-[12rem] flex-1 rounded-md border border-input bg-background px-2 py-1 text-sm"
            />
            <Button type="button" size="sm" variant="outline" disabled={!visibles.length} onClick={() => setBorrador(aplicarMarcaAFilas(borrador, visibles, true))}>
              Marcar visibles
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={!elegidos} onClick={() => setBorrador(aplicarMarcaAFilas(borrador, visibles, false))}>
              Quitar visibles
            </Button>
          </div>
          <div className="max-h-[50vh] space-y-1 overflow-y-auto rounded-md border border-input bg-background p-2 text-sm">
            {!filasBorrador.length ? <p className="text-muted-foreground">Tu tenant no tiene dominios parametrizados.</p> : null}
            {filasBorrador.length > 0 && !visibles.length ? <p className="text-muted-foreground">Ningún dominio coincide con la búsqueda.</p> : null}
            {visibles.map((fila) => (
              <label key={fila.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 hover:bg-muted/60">
                <input type="checkbox" checked={fila.marcado} onChange={(e) => setBorrador(alternarIdDominio(borrador, fila.id, e.target.checked))} />
                <span className="min-w-0 break-all">{fila.texto}</span>
                {repetidos.has(fila.id) ? <span className="font-mono text-[10px] text-muted-foreground">…{repetidos.get(fila.id)}</span> : null}
                {fila.delTenant && !paraTenant ? <span className="text-xs text-muted-foreground">(dominio del tenant)</span> : null}
              </label>
            ))}
          </div>
          <DialogFooter className="items-center gap-2 sm:justify-between">
            <span className="text-xs text-muted-foreground">{elegidos} seleccionado(s)</span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setAbierto(false)}>Cancelar</Button>
              <Button type="button" onClick={guardar}>Guardar selección</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import React from 'react';
import { Loader2, Plus, RefreshCw } from 'lucide-react';
import { TarjetaSincronizacion } from '@/app/modules/claves-sistema/components/TarjetaSincronizacion';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { usePanelDominios } from '../hooks/usePanelDominios';
import type { VistaDominios } from '../types/parametrizacion.types';
import { useConfirmacion } from './DialogoConfirmacion';
import { FormularioDominio } from './FormularioDominio';
import { ValorEnmascarado } from './ValorEnmascarado';

export type { VistaDominios };

/** Dominios del tenant y URLs parametrizadas (apisdominios): alta, edición, activación y borrado. */
export function PanelDominios({ vista }: { vista: VistaDominios }): React.ReactElement {
  const confirmacion = useConfirmacion();
  const {
    vm, busqueda, setBusqueda, filas, sinFila, vacio, sincronizar, eliminar, usarProduccion,
    puedeActivarDesdeEntorno, crear, guardar, alternarEstado, activarDesdeEntorno,
  } = usePanelDominios(vista, confirmacion.pedir);

  return (
    <div className="space-y-4">
      {confirmacion.dialogo}
      {vm.sincronizacion.estado ? (
        <TarjetaSincronizacion
          titulo="URLs: sincronizar desde el .env"
          estado={vm.sincronizacion.estado}
          sincronizando={vm.sincronizacion.sincronizando}
          onSincronizar={sincronizar}
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Input
          className="min-w-0 flex-1"
          aria-label="Buscar"
          placeholder="Buscar por etiqueta, valor o proveedor"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <Button size="sm" variant="outline" onClick={crear}>
          <Plus className="mr-1 h-4 w-4" /> Crear
        </Button>
        <Button size="sm" variant="ghost" aria-label="Recargar" onClick={() => void vm.recargar()} disabled={vm.cargando}>
          {vm.cargando ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </div>

      {vm.error ? (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar los dominios</AlertTitle>
          <AlertDescription>{vm.error}</AlertDescription>
        </Alert>
      ) : null}

      {vm.edicion ? (
        <FormularioDominio
          edicion={vm.edicion}
          ocupado={vm.ocupado}
          onCambiar={vm.cambiar}
          onGuardar={guardar}
          onCancelar={vm.cancelar}
        />
      ) : null}

      <ul className="divide-y rounded-md border">
        {filas.map((fila, indice) => {
          const activo = fila.estadoDominio === true;
          return (
            <li key={resolveEntityPublicId(fila) || indice} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="break-all text-sm font-medium">{String(fila.etiquetas ?? '-')}</p>
                <ValorEnmascarado valor={String(fila.dominio ?? '-')} bloqueado={fila.valorOculto === true} />
                <p className="text-xs text-muted-foreground">Proveedor: {String(fila.proovedor ?? '-')}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={activo ? 'default' : 'outline'}>{activo ? 'Activo' : 'Inactivo'}</Badge>
                <Button
                  size="sm"
                  variant={activo ? 'ghost' : 'default'}
                  disabled={vm.ocupado}
                  onClick={() => alternarEstado(fila, activo)}
                >
                  {activo ? 'Desactivar' : 'Activar'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => vm.editar(fila)}>Editar</Button>
                {vista === 'dominios' ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={vm.ocupado}
                    onClick={() => usarProduccion(fila)}
                  >
                    Usar URL de producción
                  </Button>
                ) : null}
                <Button size="sm" variant="ghost" className="text-destructive" disabled={vm.ocupado} onClick={() => eliminar(fila)}>
                  Eliminar
                </Button>
              </div>
            </li>
          );
        })}
        {sinFila.map((etiqueta) => (
              <li key={etiqueta} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <p className="break-all text-sm font-medium">{etiqueta}</p>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">Sin parametrizar</Badge>
                  {puedeActivarDesdeEntorno(etiqueta) ? (
                    <Button
                      size="sm"
                      disabled={vm.ocupado}
                      onClick={() => activarDesdeEntorno(etiqueta)}
                    >
                      Activar desde .env
                    </Button>
                  ) : null}
                  <Button size="sm" variant="outline" onClick={() => vm.nuevo(etiqueta)}>Parametrizar</Button>
                </div>
              </li>
            ))}
        {!vm.cargando && vacio ? (
          <li className="p-3 text-center text-sm text-muted-foreground">Sin registros.</li>
        ) : null}
      </ul>
    </div>
  );
}
